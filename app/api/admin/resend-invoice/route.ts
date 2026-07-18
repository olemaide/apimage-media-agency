import { NextResponse } from "next/server"
import { requireAdmin } from "@/lib/appwrite-server"
import { ds24Call } from "@/lib/digistore"

/**
 * Resends the invoice email for a Digistore24 purchase.
 * Body: { purchaseId }
 */
export async function POST(request: Request) {
  try {
    await requireAdmin(request)
    const { purchaseId } = await request.json()

    if (!purchaseId) {
      return NextResponse.json({ error: "Missing purchaseId" }, { status: 400 })
    }

    const data = await ds24Call("resendInvoiceMail", { purchase_id: purchaseId })
    return NextResponse.json({ ok: true, data })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error"
    const status = message === "Unauthenticated" ? 401 : message === "Forbidden" ? 403 : 500
    return NextResponse.json({ error: message }, { status })
  }
}
