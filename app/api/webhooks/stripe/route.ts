import { NextResponse } from "next/server"
import { ID, Permission, Query, Role } from "node-appwrite"
import { createAdminClient, DB, Collections } from "@/lib/appwrite-server"
import { getSecrets } from "@/lib/settings-server"
import { verifyStripeWebhook, type StripeCheckoutSession } from "@/lib/stripe"
import { startAutoGeneration } from "@/lib/auto-generate"

/**
 * Stripe webhook — point a Stripe endpoint at /api/webhooks/stripe with the
 * `checkout.session.completed` event (plus optionally `charge.refunded`).
 * Mirrors the Digistore24 IPN: creates an `orders` document, marks the
 * submission paid, and kicks off APImage auto-generation when enabled.
 */
export async function POST(request: Request) {
  try {
    const raw = await request.text()
    const secrets = await getSecrets()
    if (!secrets.stripeWebhookSecret) {
      return NextResponse.json({ error: "Stripe webhook secret not configured" }, { status: 503 })
    }

    let event: { type: string; data: { object: Record<string, unknown> } }
    try {
      event = verifyStripeWebhook(raw, request.headers.get("stripe-signature"), secrets.stripeWebhookSecret)
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Invalid signature" },
        { status: 401 }
      )
    }

    const admin = createAdminClient()

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as unknown as StripeCheckoutSession
      const submissionId = session.client_reference_id || session.metadata?.submissionId
      if (!submissionId) {
        return NextResponse.json({ ok: true, note: "no submission reference" })
      }

      const submission = await admin.databases
        .getDocument(DB, Collections.submissions, submissionId)
        .catch(() => null)
      if (!submission) {
        return NextResponse.json({ ok: true, note: "submission not found" })
      }

      // Idempotency: Stripe retries webhooks — skip if this session was processed
      const existing = await admin.databases.listDocuments(DB, Collections.orders, [
        Query.equal("digistoreOrderId", session.id),
        Query.limit(1),
      ])
      if (existing.total === 0) {
        await admin.databases.createDocument(
          DB,
          Collections.orders,
          ID.unique(),
          {
            submissionId,
            userId: submission.userId,
            // Shared "external order id" column (named for the original DS24 integration)
            digistoreOrderId: session.id,
            provider: "stripe",
            buyerEmail: session.customer_details?.email || "",
            buyerName: session.customer_details?.name || "",
            amount: session.amount_total != null ? session.amount_total / 100 : 0,
            currency: (session.currency || "eur").toUpperCase(),
            paymentDate: new Date().toISOString(),
            rawIpnData: raw.slice(0, 10000),
          },
          [Permission.read(Role.user(submission.userId))]
        )
        await admin.databases.updateDocument(DB, Collections.submissions, submissionId, {
          status: "paid",
        })
      }

      // Fire-and-forget auto-generation (no-op when disabled)
      startAutoGeneration(submissionId).catch(() => {})

      return NextResponse.json({ ok: true })
    }

    if (event.type === "charge.refunded" || event.type === "checkout.session.expired") {
      // Refunds: find the order via payment intent / session id when present
      const object = event.data.object as { payment_intent?: string; id?: string }
      const ref = object.payment_intent || object.id
      if (ref && event.type === "charge.refunded") {
        const orders = await admin.databases.listDocuments(DB, Collections.orders, [
          Query.equal("digistoreOrderId", String(ref)),
          Query.limit(1),
        ])
        const order = orders.documents[0]
        if (order) {
          await admin.databases
            .updateDocument(DB, Collections.submissions, order.submissionId as string, {
              status: "refunded",
            })
            .catch(() => {})
        }
      }
      return NextResponse.json({ ok: true })
    }

    return NextResponse.json({ ok: true, note: `ignored ${event.type}` })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
