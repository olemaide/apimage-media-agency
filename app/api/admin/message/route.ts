import { NextResponse } from "next/server"
import { ID, Permission, Role } from "node-appwrite"
import { requireAdmin, DB, Collections, ADMINS_TEAM_ID } from "@/lib/appwrite-server"

export async function POST(request: Request) {
  try {
    const { user, admin } = await requireAdmin(request)
    const { submissionId, content } = await request.json()

    if (!submissionId || !content?.trim()) {
      return NextResponse.json({ error: "Missing submissionId or content" }, { status: 400 })
    }

    const submission = await admin.databases.getDocument(DB, Collections.submissions, submissionId)

    const doc = await admin.databases.createDocument(
      DB,
      Collections.messages,
      ID.unique(),
      {
        submissionId,
        senderId: user.$id,
        senderType: "admin",
        content: content.trim(),
        attachmentFileIds: [],
      },
      [
        Permission.read(Role.user(submission.userId)),
        Permission.read(Role.team(ADMINS_TEAM_ID)),
      ]
    )

    // Flag the submission so the customer sees an unread indicator
    await admin.databases.updateDocument(DB, Collections.submissions, submissionId, {
      lastAdminMessageAt: new Date().toISOString(),
    })

    return NextResponse.json({ message: doc })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error"
    const status = message === "Unauthenticated" ? 401 : message === "Forbidden" ? 403 : 500
    return NextResponse.json({ error: message }, { status })
  }
}
