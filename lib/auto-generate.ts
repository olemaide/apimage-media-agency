/**
 * APImage auto video generation pipeline (server-side only).
 *
 * Trigger:  startAutoGeneration(submissionId) — called when an order is paid
 *           (payment webhooks) or manually from the admin order page.
 * Result:   completeGeneration(...) — via the APImage webhook receiver or the
 *           polling fallback (pollPendingGenerations / admin "check" button).
 *
 * Delivery mode (settings.autoGen.delivery):
 *   "auto"     → generated video becomes a customer-visible deliverable instantly.
 *   "approval" → video is stored admin-only on the submission (autoGenFileId);
 *                the admin approves it on the order page, which creates the
 *                deliverable exactly like the manual deliver flow.
 */
import { ID, Permission, Query, Role } from "node-appwrite"
import { InputFile } from "node-appwrite/file"
import { createAdminClient, DB, Collections, Buckets } from "@/lib/appwrite-server"
import { getSettings, getSecrets } from "@/lib/settings-server"
import {
  createVideoGeneration,
  getVideoGeneration,
  clampVideoDuration,
  type ApimageVideoRequest,
  type ApimageGeneration,
} from "@/lib/apimage"

const ENDPOINT = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT!
const PROJECT_ID = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID!

export type AutoGenStatus =
  | "generating"
  | "pending_review"
  | "delivered"
  | "failed"
  | "skipped"

interface SubmissionDoc {
  $id: string
  userId: string
  status: string
  videoStyle?: string
  customStyle?: string
  duration?: number
  format?: string
  assetFileIds?: string[]
  customerNotes?: string
  voiceover?: string
  music?: string
  colorStyle?: string
  apimageTaskId?: string
  autoGenStatus?: string
  autoGenError?: string
  autoGenFileId?: string
}

const IMAGE_MIME = /^image\//
const VIDEO_MIME = /^video\//

/** Signed, time-limited view URL APImage can fetch a private file from. */
async function signedFileUrl(
  admin: ReturnType<typeof createAdminClient>,
  bucketId: string,
  fileId: string
): Promise<string> {
  const expire = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
  const token = await admin.tokens.createFileToken(bucketId, fileId, expire)
  return `${ENDPOINT}/storage/buckets/${bucketId}/files/${fileId}/view?project=${PROJECT_ID}&token=${token.secret}`
}

/** Best-effort mp4/mov duration (seconds) from the moov→mvhd box. */
export function parseMp4DurationSeconds(buffer: ArrayBuffer): number | undefined {
  const bytes = new Uint8Array(buffer)
  const view = new DataView(buffer)
  // Scan for the 'mvhd' fourcc; its box starts 4 bytes earlier
  for (let i = 4; i < bytes.length - 20; i++) {
    if (bytes[i] === 0x6d && bytes[i + 1] === 0x76 && bytes[i + 2] === 0x68 && bytes[i + 3] === 0x64) {
      const version = bytes[i + 4]
      try {
        if (version === 0) {
          const timescale = view.getUint32(i + 16)
          const duration = view.getUint32(i + 20)
          if (timescale > 0) return duration / timescale
        } else if (version === 1) {
          const timescale = view.getUint32(i + 24)
          const duration = Number(view.getBigUint64(i + 28))
          if (timescale > 0) return duration / timescale
        }
      } catch {
        return undefined
      }
    }
  }
  return undefined
}

/** Compose the motion prompt from the customer's brief and preferences. */
function buildPrompt(sub: SubmissionDoc): string {
  const parts: string[] = []
  const style = sub.videoStyle === "other" ? sub.customStyle : sub.videoStyle?.replace(/_/g, " ")
  if (style) parts.push(`${style} style product video`)
  if (sub.colorStyle && sub.colorStyle !== "natural") parts.push(`${sub.colorStyle} color grading`)
  if (sub.customerNotes?.trim()) parts.push(sub.customerNotes.trim())
  if (parts.length === 0) parts.push("cinematic product showcase video, smooth camera motion")
  return parts.join(". ").slice(0, 2000)
}

async function setAutoGen(
  admin: ReturnType<typeof createAdminClient>,
  submissionId: string,
  fields: Partial<Record<"apimageTaskId" | "autoGenStatus" | "autoGenError" | "autoGenFileId" | "status", string>>
) {
  await admin.databases.updateDocument(DB, Collections.submissions, submissionId, fields)
}

/**
 * Kick off generation for a paid submission. Idempotent: an existing task or a
 * finished run is never restarted unless `force` is set (admin retry).
 */
export async function startAutoGeneration(
  submissionId: string,
  opts: { force?: boolean } = {}
): Promise<{ status: AutoGenStatus | "already_running"; detail?: string }> {
  const settings = await getSettings()
  if (!settings.autoGen.enabled && !opts.force) {
    return { status: "skipped", detail: "Auto-generation is disabled" }
  }

  const secrets = await getSecrets()
  const admin = createAdminClient()
  const sub = (await admin.databases.getDocument(
    DB,
    Collections.submissions,
    submissionId
  )) as unknown as SubmissionDoc

  if (!opts.force && sub.apimageTaskId && sub.autoGenStatus !== "failed") {
    return { status: "already_running", detail: `Task ${sub.apimageTaskId} already exists` }
  }

  if (!secrets.apimageApiKey) {
    await setAutoGen(admin, submissionId, {
      autoGenStatus: "failed",
      autoGenError: "No APImage API key configured (Admin → Settings → AI Auto-Generation)",
    })
    return { status: "failed", detail: "No APImage API key configured" }
  }

  try {
    // Classify the uploaded assets
    const images: string[] = []
    let videoFileId: string | undefined
    for (const fileId of sub.assetFileIds ?? []) {
      try {
        const file = await admin.storage.getFile(Buckets.customerAssets, fileId)
        if (VIDEO_MIME.test(file.mimeType) && !videoFileId) videoFileId = fileId
        else if (IMAGE_MIME.test(file.mimeType)) images.push(fileId)
      } catch {
        // missing file — ignore
      }
    }

    const { autoGen } = settings
    const ratio = /^\d+:\d+$/.test(sub.format ?? "") ? (sub.format as string) : autoGen.ratio
    const params: ApimageVideoRequest = {
      model: autoGen.model,
      mode: "text-to-video",
      prompt: buildPrompt(sub),
      resolution: autoGen.resolution,
      ratio,
      duration: clampVideoDuration(sub.duration, autoGen.duration),
    }

    if (videoFileId) {
      // video-to-video: restyle/extend the customer's own footage
      params.mode = "video-to-video"
      params.input_video_url = await signedFileUrl(admin, Buckets.customerAssets, videoFileId)
      let sourceLength: number | undefined
      try {
        const bytes = await admin.storage.getFileDownload(Buckets.customerAssets, videoFileId)
        sourceLength = parseMp4DurationSeconds(bytes as ArrayBuffer)
      } catch {
        // fall through to default below
      }
      params.input_video_length = Math.min(60, Math.max(1, Math.round(sourceLength ?? 15)))
    } else if (images.length > 0) {
      // image-to-video: first photo as first frame (second photo as last frame)
      params.mode = "image-to-video"
      params.input_image_url = await signedFileUrl(admin, Buckets.customerAssets, images[0])
      if (images.length > 1) {
        params.input_image_url_last = await signedFileUrl(admin, Buckets.customerAssets, images[1])
      }
    }

    // Webhook delivery when the site has a public URL + a shared secret
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
    if (siteUrl && secrets.apimageWebhookSecret) {
      params.webhook_url = `${siteUrl.replace(/\/$/, "")}/api/webhooks/apimage`
      params.webhook_secret = secrets.apimageWebhookSecret
    }

    const created = await createVideoGeneration(secrets.apimageApiKey, params)
    await setAutoGen(admin, submissionId, {
      apimageTaskId: created.id,
      autoGenStatus: "generating",
      autoGenError: "",
    })
    return { status: "generating", detail: `Task ${created.id} started (cost ${created.cost ?? "?"} credits)` }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown APImage error"
    await setAutoGen(admin, submissionId, {
      autoGenStatus: "failed",
      autoGenError: message.slice(0, 1000),
    })
    return { status: "failed", detail: message }
  }
}

/**
 * Handle a finished (completed/failed) generation. Downloads the mp4 into the
 * deliverables bucket and either delivers it or parks it for admin approval.
 * Idempotent per submission.
 */
export async function completeGeneration(generation: ApimageGeneration): Promise<string> {
  const admin = createAdminClient()
  const subs = await admin.databases.listDocuments(DB, Collections.submissions, [
    Query.equal("apimageTaskId", generation.id),
    Query.limit(1),
  ])
  if (subs.documents.length === 0) return "no matching submission"
  const sub = subs.documents[0] as unknown as SubmissionDoc

  if (sub.autoGenStatus === "delivered" || sub.autoGenStatus === "pending_review") {
    return "already processed"
  }

  if (generation.status === "failed") {
    await setAutoGen(admin, sub.$id, {
      autoGenStatus: "failed",
      autoGenError: (generation.error_message || "APImage generation failed").slice(0, 1000),
    })
    return "marked failed"
  }
  if (generation.status !== "completed") return `still ${generation.status}`

  const videoUrl = generation.download_url || generation.video_url
  if (!videoUrl) {
    await setAutoGen(admin, sub.$id, {
      autoGenStatus: "failed",
      autoGenError: "APImage reported completion without a video URL",
    })
    return "missing video url"
  }

  // Pull the mp4 from APImage's CDN into our own storage (their URL is temporary)
  const res = await fetch(videoUrl)
  if (!res.ok) throw new Error(`Could not download generated video (${res.status})`)
  const buffer = await res.arrayBuffer()
  const fileName = `ai-video-${sub.$id.slice(0, 8)}-${Date.now()}.mp4`
  const file = await admin.storage.createFile(
    Buckets.deliverables,
    ID.unique(),
    InputFile.fromBuffer(new Uint8Array(buffer), fileName)
  )

  const settings = await getSettings()
  if (settings.autoGen.delivery === "auto") {
    await deliverAutoGenerated(sub.$id, file.$id, fileName)
    return "delivered"
  }

  await setAutoGen(admin, sub.$id, {
    autoGenFileId: file.$id,
    autoGenStatus: "pending_review",
  })
  return "pending review"
}

/**
 * Create the customer-visible deliverable for a generated video — used by
 * "auto" delivery immediately, or by the admin Approve button.
 */
export async function deliverAutoGenerated(
  submissionId: string,
  fileId: string,
  fileName?: string
): Promise<void> {
  const admin = createAdminClient()
  const sub = (await admin.databases.getDocument(
    DB,
    Collections.submissions,
    submissionId
  )) as unknown as SubmissionDoc

  await admin.databases.createDocument(
    DB,
    Collections.deliverables,
    ID.unique(),
    {
      submissionId,
      userId: sub.userId,
      fileIds: [fileId],
      fileNames: [fileName || `ai-video-${submissionId.slice(0, 8)}.mp4`],
      adminNotes: "AI-generated video",
      source: "apimage",
    },
    [Permission.read(Role.user(sub.userId))]
  )

  await setAutoGen(admin, submissionId, {
    status: "delivered",
    autoGenStatus: "delivered",
    autoGenFileId: fileId,
    autoGenError: "",
  })
}

/** Polling fallback for deployments without a public webhook URL. */
export async function pollPendingGenerations(): Promise<
  { submissionId: string; result: string }[]
> {
  const secrets = await getSecrets()
  if (!secrets.apimageApiKey) return []

  const admin = createAdminClient()
  const pending = await admin.databases.listDocuments(DB, Collections.submissions, [
    Query.equal("autoGenStatus", "generating"),
    Query.limit(25),
  ])

  const results: { submissionId: string; result: string }[] = []
  for (const doc of pending.documents) {
    const sub = doc as unknown as SubmissionDoc
    if (!sub.apimageTaskId) continue
    try {
      const generation = await getVideoGeneration(secrets.apimageApiKey, sub.apimageTaskId)
      const result = await completeGeneration(generation)
      results.push({ submissionId: sub.$id, result })
    } catch (err) {
      results.push({
        submissionId: sub.$id,
        result: err instanceof Error ? err.message : "poll failed",
      })
    }
  }
  return results
}
