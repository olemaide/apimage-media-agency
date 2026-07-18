import { NextResponse } from "next/server"
import { createHmac, timingSafeEqual } from "node:crypto"
import { getSecrets } from "@/lib/settings-server"
import { completeGeneration } from "@/lib/auto-generate"
import type { ApimageGeneration } from "@/lib/apimage"

/**
 * APImage result webhook. Payloads are signed with HMAC-SHA256 over the raw
 * body using the webhook_secret we sent when creating the task
 * (X-APImage-Signature header).
 *
 * Success: { id, status: "completed", video_url, prompt, model }
 * Failure: { id, status: "failed", error }
 */
export async function POST(request: Request) {
  try {
    const raw = await request.text()

    const secrets = await getSecrets()
    const secret = secrets.apimageWebhookSecret
    if (!secret) {
      // Webhooks are only requested when a secret is configured — reject strays.
      return NextResponse.json({ error: "Webhook not configured" }, { status: 503 })
    }

    const signature = request.headers.get("x-apimage-signature") || ""
    const expected = createHmac("sha256", secret).update(raw).digest("hex")
    const a = Buffer.from(signature)
    const b = Buffer.from(expected)
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 })
    }

    const payload = JSON.parse(raw) as {
      id: string
      status: string
      video_url?: string
      error?: string
    }
    if (!payload.id || !payload.status) {
      return NextResponse.json({ error: "Malformed payload" }, { status: 400 })
    }

    const generation: ApimageGeneration = {
      id: payload.id,
      type: "video",
      status: payload.status as ApimageGeneration["status"],
      video_url: payload.video_url,
      error_message: payload.error ?? null,
    }

    const result = await completeGeneration(generation)
    return NextResponse.json({ ok: true, result })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
