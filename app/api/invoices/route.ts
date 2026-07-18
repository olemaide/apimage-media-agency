import { NextResponse } from "next/server"
import { Query } from "node-appwrite"
import { createSessionClient, createAdminClient, DB, Collections } from "@/lib/appwrite-server"
import { ds24Call } from "@/lib/digistore"

type InvoiceItem = {
  invoiceUrl: string
  label: string
  invoiceId: string
  submissionId: string
  createdAt: string
}

/**
 * Returns every Digistore24 invoice across all of the authenticated user's
 * orders. Each invoice carries the originating submissionId so the UI can link
 * back to the project. Used by the account settings "Invoices" tab.
 */
export async function GET(request: Request) {
  try {
    const { account } = await createSessionClient(request)
    const user = await account.get()

    const admin = createAdminClient()

    const orders = await admin.databases.listDocuments(DB, Collections.orders, [
      Query.equal("userId", user.$id),
      Query.orderDesc("$createdAt"),
      Query.limit(100),
    ])

    const invoices: InvoiceItem[] = []

    // Digistore has no bulk endpoint, so fetch per order. Run them in parallel
    // but tolerate individual failures so one bad order doesn't break the list.
    await Promise.all(
      orders.documents.map(async (order) => {
        const purchaseId = order.digistoreOrderId as string | undefined
        if (!purchaseId) return
        try {
          const data = await ds24Call("listInvoices", { purchase_id: purchaseId })
          const list = (data.invoice_list ?? []) as Array<{
            invoice_url: string
            invoice_label: string
            invoice_id: string
          }>
          for (const inv of list) {
            invoices.push({
              invoiceUrl: inv.invoice_url,
              label: inv.invoice_label,
              invoiceId: inv.invoice_id,
              submissionId: order.submissionId as string,
              createdAt: order.$createdAt,
            })
          }
        } catch {
          // skip orders whose invoices can't be loaded
        }
      })
    )

    invoices.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    return NextResponse.json({ invoices })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error"
    if (message === "Unauthenticated") {
      return NextResponse.json({ error: "Unauthenticated" }, { status: 401 })
    }
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
