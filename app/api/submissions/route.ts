import { NextResponse } from "next/server"
import { ID, Permission, Role } from "node-appwrite"
import { createSessionClient, createAdminClient, DB, Collections, Buckets } from "@/lib/appwrite-server"
import { getSettings } from "@/lib/settings-server"
import { getUploadRules, validateUploadBatch } from "@/lib/settings-types"

export async function POST(request: Request) {
  try {
    const { databases, account } = await createSessionClient(request)
    const user = await account.get()

    const body = await request.json()
    const { videoStyle, customStyle, format, duration, assetFileIds, customerNotes, inspirationUrl, voiceover, music, colorStyle } = body

    if (!videoStyle || !duration) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // The "other" style requires a description of the custom style
    if (videoStyle === "other" && (typeof customStyle !== "string" || customStyle.trim() === "")) {
      return NextResponse.json({ error: "Please describe your custom style." }, { status: 400 })
    }

    // When no assets are uploaded, the brief must describe the request (min 10 chars)
    const hasAssets = Array.isArray(assetFileIds) && assetFileIds.length > 0
    if (!hasAssets && (typeof customerNotes !== "string" || customerNotes.trim().length < 10)) {
      return NextResponse.json(
        { error: "Please upload at least one asset, or describe what you want in at least 10 characters." },
        { status: 400 }
      )
    }

    // Authoritative upload-limit check (the client enforces the same rules,
    // but only this server-side pass can't be bypassed). In auto-generation
    // mode: max 4 photos + 1 mp4, images ≤ 2 MB, video ≤ 12 MB (configurable).
    if (hasAssets) {
      const settings = await getSettings()
      const rules = getUploadRules(settings)
      const admin = createAdminClient()
      const files: { name: string; mimeType: string; sizeBytes: number }[] = []
      for (const fileId of assetFileIds.slice(0, 50)) {
        try {
          const f = await admin.storage.getFile(Buckets.customerAssets, fileId)
          files.push({ name: f.name, mimeType: f.mimeType, sizeBytes: f.sizeOriginal })
        } catch {
          return NextResponse.json({ error: "Unknown uploaded file reference" }, { status: 400 })
        }
      }
      const validationError = validateUploadBatch(rules, [], files)
      if (validationError) {
        return NextResponse.json({ error: validationError }, { status: 400 })
      }
    }

    const FORMAT = ["16:9", "9:16"]
    const VOICEOVER = ["none", "voiceover"]
    const MUSIC = ["music", "none"]
    const COLOR = ["natural", "vibrant", "monochrome", "warm", "cool", "brand"]

    const submission = await databases.createDocument(
      DB,
      Collections.submissions,
      ID.unique(),
      {
        userId: user.$id,
        status: "pending_payment",
        videoStyle,
        customStyle: videoStyle === "other" && typeof customStyle === "string" ? customStyle.trim().slice(0, 50) : "",
        format: FORMAT.includes(format) ? format : "16:9",
        duration: Number(duration),
        assetFileIds: assetFileIds ?? [],
        customerNotes: customerNotes ?? "",
        inspirationUrl: typeof inspirationUrl === "string" ? inspirationUrl.trim().slice(0, 2000) : "",
        voiceover: VOICEOVER.includes(voiceover) ? voiceover : "none",
        music: MUSIC.includes(music) ? music : "music",
        colorStyle: COLOR.includes(colorStyle) ? colorStyle : "natural",
      },
      [
        Permission.read(Role.user(user.$id)),
        Permission.update(Role.user(user.$id)),
        Permission.delete(Role.user(user.$id)),
      ]
    )

    return NextResponse.json({ submissionId: submission.$id })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error"
    if (message === "Unauthenticated") {
      return NextResponse.json({ error: "Unauthenticated" }, { status: 401 })
    }
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
