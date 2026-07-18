import { NextResponse } from "next/server"
import { Query } from "node-appwrite"
import { createSessionClient, createAdminClient, DB, Collections } from "@/lib/appwrite-server"

/**
 * Returns a full export of the authenticated user's personal data as JSON:
 * profile, projects (submissions), orders, messages, deliverables, revisions,
 * and notification preferences. Used by the account settings "Export my data"
 * action and automatically before account deletion.
 */
export async function GET(request: Request) {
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
        : Promise.resolve({ documents: [] }),
      bySubmissions
        ? admin.databases.listDocuments(DB, Collections.deliverables, bySubmissions)
        : Promise.resolve({ documents: [] }),
      bySubmissions
        ? admin.databases.listDocuments(DB, Collections.revisions, bySubmissions)
        : Promise.resolve({ documents: [] }),
    ])

    const exportData = {
      exportedAt: new Date().toISOString(),
      account: {
        id: user.$id,
        name: user.name,
        email: user.email,
        emailVerification: user.emailVerification,
        registration: user.registration,
        prefs: user.prefs,
      },
      notificationPreferences: prefs.documents,
      projects: submissions.documents,
      orders: orders.documents,
      messages: messages.documents,
      deliverables: deliverables.documents,
      revisions: revisions.documents,
    }

    return NextResponse.json(exportData)
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error"
    if (message === "Unauthenticated") {
      return NextResponse.json({ error: "Unauthenticated" }, { status: 401 })
    }
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
