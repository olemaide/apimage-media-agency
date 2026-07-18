// Bunny.net Stream API helpers. Server-side only — the API key must never
// reach the client (even a read-only key can list every video in the library).

const LIBRARY_ID = process.env.BUNNY_STREAM_LIBRARY_ID!
const API_KEY = process.env.BUNNY_STREAM_API_KEY!
const CDN_HOSTNAME = process.env.BUNNY_STREAM_CDN_HOSTNAME!

const GUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export interface BunnyVideo {
  guid: string
  title: string
  /** Duration in seconds */
  length: number
  width: number
  height: number
  dateUploaded: string
  thumbnailFileName: string
  status: number
  encodeProgress: number
}

/**
 * Fetches video metadata from the Bunny Stream API.
 * Returns null for invalid IDs or videos that don't exist in the library.
 */
export async function getBunnyVideo(videoId: string): Promise<BunnyVideo | null> {
  if (!GUID_RE.test(videoId)) return null

  const res = await fetch(
    `https://video.bunnycdn.com/library/${LIBRARY_ID}/videos/${videoId}`,
    {
      headers: { AccessKey: API_KEY, accept: "application/json" },
      next: { revalidate: 60 },
    },
  )
  if (!res.ok) return null
  return (await res.json()) as BunnyVideo
}

/** Bunny's hosted player for a video (handles HLS, quality switching, captions). */
export function bunnyEmbedUrl(videoId: string): string {
  return `https://iframe.mediadelivery.net/embed/${LIBRARY_ID}/${videoId}?autoplay=false&preload=true`
}

/** Poster/thumbnail served from the library's CDN pull zone. */
export function bunnyThumbnailUrl(video: BunnyVideo): string {
  return `https://${CDN_HOSTNAME}/${video.guid}/${video.thumbnailFileName}`
}
