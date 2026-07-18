import { NextResponse } from "next/server"
import { ID, Permission, Role, Query } from "node-appwrite"
import {
  createSessionClient,
  createAdminClient,
  DB,
  Collections,
  MAX_REVISIONS,
  ADMINS_TEAM_ID,
} from "@/lib/appwrite-server"

export async function POST(request: Request) {
  try {
    const { account } = await createSessionClient(request)
    const user = await account.get()

    const { submissionId, customerNotes } = await request.json()
    if (!submissionId || !customerNotes?.trim()) {
      return NextResponse.json({ error: "Missing submissionId or revision notes" }, { status: 400 })
    }

    const admin = createAdminClient()
    const submission = await admin.databases.getDocument(DB, Collections.submissions, submissionId)

    // Only the owner of the project may request a revision
    if (submission.userId !== user.$id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    // Revisions only make sense once at least one video has been delivered
    const delivered = await admin.databases.listDocuments(DB, Collections.deliverables, [
      Query.equal("submissionId", submissionId),
      Query.limit(1),
    ])
    if (delivered.total === 0) {
      return NextResponse.json(
        { error: "You can request a revision once your first video has been delivered." },
        { status: 400 }
      )
    }

    // Enforce the per-project revision allowance
    const existing = await admin.databases.listDocuments(DB, Collections.revisions, [
      Query.equal("submissionId", submissionId),
      Query.limit(MAX_REVISIONS + 1),
    ])
    if (existing.total >= MAX_REVISIONS) {
      return NextResponse.json(
        { error: `You have used all ${MAX_REVISIONS} revisions for this project.` },
        { status: 409 }
      )
    }

    const doc = await admin.databases.createDocument(
      DB,
      Collections.revisions,
      ID.unique(),
      {
        submissionId,
        userId: user.$id,
        requestNumber: existing.total + 1,
        customerNotes: customerNotes.trim(),
        status: "open",
        adminResponse: "",
      },
      [
        Permission.read(Role.user(user.$id)),
        Permission.read(Role.team(ADMINS_TEAM_ID)),
      ]
    )

    // Re-open the project so the admin knows there is work to do again
    await admin.databases.updateDocument(DB, Collections.submissions, submissionId, {
      status: "in_progress",
      lastCustomerMessageAt: new Date().toISOString(),
    })

    return NextResponse.json({ revision: doc, used: existing.total + 1, max: MAX_REVISIONS })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error"
    const status = message === "Unauthenticated" ? 401 : message === "Forbidden" ? 403 : 500
    return NextResponse.json({ error: message }, { status })
  }
}
