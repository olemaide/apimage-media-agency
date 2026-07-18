/**
 * APImage API client (server-side only — uses the tenant's secret API key).
 *
 * Video generation is asynchronous: POST /ai-video-generate returns a task id,
 * results arrive via webhook (X-APImage-Signature, HMAC-SHA256) and/or by
 * polling GET /generations?type=video&id=<uuid>.
 * Docs: https://apimage.org/docs/api
 */

export const APIMAGE_BASE_URL =
  process.env.APIMAGE_BASE_URL || "https://app.apimage.org/api/v1"

export type ApimageVideoMode = "text-to-video" | "image-to-video" | "video-to-video"

export interface ApimageVideoRequest {
  model: string
  mode: ApimageVideoMode
  prompt?: string
  resolution?: string
  ratio?: string
  /** Output length in seconds (4–15). */
  duration?: number
  seed?: number
  /** First-frame image for image-to-video. */
  input_image_url?: string
  /** Optional last-frame image for image-to-video. */
  input_image_url_last?: string
  /** Source video for video-to-video. */
  input_video_url?: string
  /** Source video length in seconds (1–60) — required for video-to-video. */
  input_video_length?: number
  webhook_url?: string
  webhook_secret?: string
}

export interface ApimageCreateResponse {
  id: string
  status: string
  cost?: number
  message?: string
}

export interface ApimageGeneration {
  id: string
  type: string
  status: "pending" | "processing" | "completed" | "failed"
  prompt?: string
  model?: string
  mode?: string
  duration?: number
  resolution?: string
  video_url?: string
  download_url?: string
  error_message?: string | null
  cost_charged?: number
  created_at?: string
}

class ApimageError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = "ApimageError"
    this.status = status
  }
}

async function apimageFetch(path: string, apiKey: string, init?: RequestInit) {
  const res = await fetch(`${APIMAGE_BASE_URL}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    const detail =
      body.error || body.message ||
      (res.status === 402
        ? "Insufficient APImage credits"
        : res.status === 403
          ? "APImage plan does not allow video generation"
          : res.status === 429
            ? "APImage rate limit / concurrency cap reached"
            : `APImage error ${res.status}`)
    throw new ApimageError(detail, res.status)
  }
  return body
}

/** Start an async video generation. Credits are reserved up-front by APImage. */
export async function createVideoGeneration(
  apiKey: string,
  params: ApimageVideoRequest
): Promise<ApimageCreateResponse> {
  return apimageFetch("/ai-video-generate", apiKey, {
    method: "POST",
    body: JSON.stringify(params),
  }) as Promise<ApimageCreateResponse>
}

/** Fetch a single video generation's stored state (free, no credits). */
export async function getVideoGeneration(
  apiKey: string,
  id: string
): Promise<ApimageGeneration> {
  return apimageFetch(
    `/generations?type=video&id=${encodeURIComponent(id)}`,
    apiKey
  ) as Promise<ApimageGeneration>
}

/** Clamp a requested duration into APImage's supported 4–15s window. */
export function clampVideoDuration(seconds: number | undefined, fallback: number): number {
  const value = Number.isFinite(seconds) && seconds ? seconds : fallback
  return Math.min(15, Math.max(4, Math.round(value)))
}
