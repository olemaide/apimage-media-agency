import { NextResponse } from "next/server"
import { requireAdmin } from "@/lib/appwrite-server"
import { getSecrets } from "@/lib/settings-server"
import { APIMAGE_BASE_URL } from "@/lib/apimage"

/**
 * Validates an APImage API key by hitting the free, read-only /generations
 * endpoint. Accepts an unsaved key in the body (so the admin can test before
 * saving); otherwise uses the stored secret.
 */
export async function POST(request: Request) {
  try {
    await requireAdmin(request)
    const body = await request.json().catch(() => ({}))
    const key: string = body.apiKey || (await getSecrets()).apimageApiKey

    if (!key) {
      return NextResponse.json({ error: "No APImage API key configured" }, { status: 400 })
    }

    const res = await fetch(`${APIMAGE_BASE_URL}/generations?type=video&limit=1`, {
      headers: { Authorization: `Bearer ${key}` },
      cache: "no-store",
    })

    if (res.status === 401 || res.status === 403) {
      return NextResponse.json(
        { error: "APImage rejected the key (401/403). Check the key and your plan — video generation needs a paid plan." },
        { status: 400 }
      )
    }
    if (!res.ok) {
      return NextResponse.json(
        { error: `APImage responded with ${res.status}` },
        { status: 502 }
      )
    }

    const data = await res.json().catch(() => ({}))
    const total = typeof data.total === "number" ? data.total : 0
    return NextResponse.json({
      ok: true,
      message: `Key accepted — ${total} video generation${total === 1 ? "" : "s"} on this account.`,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error"
    const status = message === "Unauthenticated" ? 401 : message === "Forbidden" ? 403 : 500
    return NextResponse.json({ error: message }, { status })
  }
}
