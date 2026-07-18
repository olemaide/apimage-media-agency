import { NextResponse } from "next/server"
import { Query } from "node-appwrite"
import { createSessionClient, createAdminClient, DB, Collections, ADMINS_TEAM_ID } from "@/lib/appwrite-server"
import { ds24Call } from "@/lib/digistore"

/**
 * Returns the Digistore24 invoice(s) for a submission's order. The caller must
 * own the order (or be an admin). Uses the Digistore24 `listInvoices` API.
 */
export async function POST(request: Request) {
  try {
    const { account } = await createSessionClient(request)
    const user = await account.get()

    const { submissionId } = await request.json()
    if (!submissionId) {
      return NextResponse.json({ error: "Missing submissionId" }, { status: 400 })
    }

    const admin = createAdminClient()

    const orders = await admin.databases.listDocuments(DB, Collections.orders, [
      Query.equal("submissionId", submissionId),
      Query.limit(1),
    ])
    const order = orders.documents[0]
    if (!order) {
      return NextResponse.json({ error: "No order found for this project" }, { status: 404 })
    }

    // Authorize: owner or admin
    const memberships = await admin.teams.listMemberships(ADMINS_TEAM_ID)
    const isAdmin = memberships.memberships.some((m) => m.userId === user.$id)
    if (order.userId !== user.$id && !isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    if (!order.digistoreOrderId) {
      return NextResponse.json({ error: "No purchase ID on this order yet" }, { status: 404 })
    }

    const data = await ds24Call("listInvoices", { purchase_id: order.digistoreOrderId as string })
    const invoiceList = (data.invoice_list ?? []) as Array<{ invoice_url: string; invoice_label: string; invoice_id: string }>

    return NextResponse.json({ invoices: invoiceList })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error"
    if (message === "Unauthenticated") {
      return NextResponse.json({ error: "Unauthenticated" }, { status: 401 })
    }
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
