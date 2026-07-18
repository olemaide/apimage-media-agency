import { NextResponse } from "next/server"
import { Query } from "node-appwrite"
import { createSessionClient, createAdminClient, DB, Collections, Buckets } from "@/lib/appwrite-server"

/**
 * Permanently deletes the authenticated user's account and all associated data:
 * projects, messages, deliverables, revisions, orders, notification
 * preferences, uploaded files, and finally the Appwrite user itself.
 *
 * The client should trigger a data export before calling this (see
 * /api/account/export).
 */
export async function POST(request: Request) {
  try {
    const { account } = await createSessionClient(request)
    const user = await account.get()
    const admin = createAdminClient()

    const byUser = [Query.equal("userId", user.$id), Query.limit(1000)]

    const [submissions, orders, prefs] = await Promise.all([
      admin.databases.listDocuments(DB, Collections.submissions, byUser),
      admin.databases.listDocuments(DB, Collections.orders, byUser),
      admin.databases.listDocuments(DB, Collections.notificationPrefs, [
        Query.equal("userId", user.$id),
        Query.limit(10),
      ]),
    ])

    const submissionIds = submissions.documents.map((d) => d.$id)
    const bySubmissions =
      submissionIds.length > 0
        ? [Query.equal("submissionId", submissionIds), Query.limit(5000)]
        : null

    const [messages, deliverables, revisions] = await Promise.all([
      bySubmissions
        ? admin.databases.listDocuments(DB, Collections.messages, bySubmissions)
        : Promise.resolve({ documents: [] as Record<string, unknown>[] }),
      bySubmissions
        ? admin.databases.listDocuments(DB, Collections.deliverables, bySubmissions)
        : Promise.resolve({ documents: [] as Record<string, unknown>[] }),
      bySubmissions
        ? admin.databases.listDocuments(DB, Collections.revisions, bySubmissions)
        : Promise.resolve({ documents: [] as Record<string, unknown>[] }),
    ])

    // Best-effort: ignore individual failures so one missing file/doc doesn't
    // abort the whole deletion.
    const settle = (p: Promise<unknown>) => p.catch(() => {})

    // 1. Uploaded files (customer assets + deliverables)
    const fileDeletes: Promise<unknown>[] = []
    for (const sub of submissions.documents) {
      for (const fileId of (sub.assetFileIds as string[] | undefined) ?? []) {
        fileDeletes.push(settle(admin.storage.deleteFile(Buckets.customerAssets, fileId)))
      }
    }
    for (const del of deliverables.documents) {
      for (const fileId of (del.fileIds as string[] | undefined) ?? []) {
        fileDeletes.push(settle(admin.storage.deleteFile(Buckets.deliverables, fileId)))
      }
    }
    await Promise.all(fileDeletes)

    // 2. Documents — children first, then parents
    const delDocs = (collection: string, docs: { $id: string }[]) =>
      Promise.all(docs.map((d) => settle(admin.databases.deleteDocument(DB, collection, d.$id))))

    await Promise.all([
      delDocs(Collections.messages, messages.documents as { $id: string }[]),
      delDocs(Collections.deliverables, deliverables.documents as { $id: string }[]),
      delDocs(Collections.revisions, revisions.documents as { $id: string }[]),
    ])
    await Promise.all([
      delDocs(Collections.submissions, submissions.documents as { $id: string }[]),
      delDocs(Collections.orders, orders.documents as { $id: string }[]),
      delDocs(Collections.notificationPrefs, prefs.documents as { $id: string }[]),
    ])

    // 3. The Appwrite user account
    await admin.users.delete(user.$id)

    return NextResponse.json({ success: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error"
    if (message === "Unauthenticated") {
      return NextResponse.json({ error: "Unauthenticated" }, { status: 401 })
    }
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
