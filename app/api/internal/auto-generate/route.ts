import { NextResponse } from "next/server"
import { getSecrets } from "@/lib/settings-server"
import { startAutoGeneration } from "@/lib/auto-generate"

/**
 * Internal server-to-server trigger, called by the payment webhooks (the
 * Digistore24 Appwrite function, the Stripe webhook) after an order is paid.
 * Protected by a shared secret — set INTERNAL_API_SECRET (or the secrets
 * vault) and pass it as the x-internal-secret header.
 */
export async function POST(request: Request) {
  try {
    const secrets = await getSecrets()
    const expected = secrets.internalApiSecret
    if (!expected) {
      return NextResponse.json(
        { error: "INTERNAL_API_SECRET is not configured" },
        { status: 503 }
      )
    }
    const provided = request.headers.get("x-internal-secret")
    if (provided !== expected) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const { submissionId } = await request.json()
    if (!submissionId) {
      return NextResponse.json({ error: "Missing submissionId" }, { status: 400 })
    }

    const result = await startAutoGeneration(submissionId)
    return NextResponse.json(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
