import { NextResponse } from "next/server"
import { requireAdmin, DB, Collections } from "@/lib/appwrite-server"
import { ds24Call } from "@/lib/digistore"

const round2 = (n: number) => Math.round(n * 100) / 100

/**
 * Refund a Digistore24 purchase, either partially (an amount) or fully.
 * Body: { orderId, purchaseId, mode: "partial" | "full", amount?, force? }
 *
 * Refund state is tracked on the order document so refunds can't exceed the
 * purchase value: once fully refunded nothing more is allowed, once partially
 * refunded only further partials within the remaining amount are allowed.
 */
export async function POST(request: Request) {
  try {
    const { admin } = await requireAdmin(request)
    const { orderId, purchaseId, mode, amount, force } = await request.json()

    if (!purchaseId) {
      return NextResponse.json({ error: "Missing purchaseId" }, { status: 400 })
    }
    if (!orderId) {
      return NextResponse.json({ error: "Missing orderId" }, { status: 400 })
    }

    const order = await admin.databases.getDocument(DB, Collections.orders, orderId)
    const total = Number(order.amount) || 0
    const alreadyRefunded = Number(order.refundedAmount) || 0
    const refundStatus = (order.refundStatus as string) || "none"
    const remaining = round2(total - alreadyRefunded)

    // Already fully refunded — nothing more is allowed.
    if (refundStatus === "full" || remaining <= 0) {
      return NextResponse.json({ error: "This purchase has already been fully refunded." }, { status: 409 })
    }

    if (mode === "full") {
      // Once any partial refund has been made, a full refund is no longer allowed.
      if (alreadyRefunded > 0) {
        return NextResponse.json(
          { error: "A partial refund was already made. Only a further partial refund (within the remaining amount) is allowed." },
          { status: 409 }
        )
      }
    } else if (mode === "partial") {
      if (!amount || Number(amount) <= 0) {
        return NextResponse.json({ error: "A positive amount is required" }, { status: 400 })
      }
      if (round2(Number(amount)) > remaining) {
        return NextResponse.json(
          { error: `Refund amount exceeds the remaining ${remaining} ${order.currency ?? ""}.` },
          { status: 400 }
        )
      }
    } else {
      return NextResponse.json({ error: "Invalid refund mode" }, { status: 400 })
    }

    let data: Record<string, unknown>
    if (mode === "partial") {
      data = await ds24Call("refundPartially", {
        purchase_id: purchaseId,
        amount: String(amount),
      })
    } else {
      data = await ds24Call("refundPurchase", {
        purchase_id: purchaseId,
        force: force ? "1" : "0",
      })
    }

    // Persist the new refund state once the gateway call succeeds.
    const newRefunded = mode === "full" ? total : round2(alreadyRefunded + Number(amount))
    const newStatus = mode === "full" || newRefunded >= total ? "full" : "partial"
    await admin.databases
      .updateDocument(DB, Collections.orders, orderId, {
        refundedAmount: newRefunded,
        refundStatus: newStatus,
      })
      .catch(() => {})

    return NextResponse.json({ ok: true, data, refundedAmount: newRefunded, refundStatus: newStatus })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error"
    const status = message === "Unauthenticated" ? 401 : message === "Forbidden" ? 403 : 500
    return NextResponse.json({ error: message }, { status })
  }
}
