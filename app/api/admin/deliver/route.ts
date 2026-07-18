import { NextResponse } from "next/server"
import { ID, Permission, Role } from "node-appwrite"
import { requireAdmin, DB, Collections } from "@/lib/appwrite-server"

export async function POST(request: Request) {
  try {
    const { admin } = await requireAdmin(request)
    const { submissionId, fileIds, fileNames, adminNotes } = await request.json()

    if (!submissionId || !Array.isArray(fileIds) || fileIds.length === 0) {
      return NextResponse.json({ error: "Missing submissionId or fileIds" }, { status: 400 })
    }

    const submission = await admin.databases.getDocument(DB, Collections.submissions, submissionId)

    const doc = await admin.databases.createDocument(
      DB,
      Collections.deliverables,
      ID.unique(),
      {
        submissionId,
        userId: submission.userId,
        fileIds,
        fileNames: Array.isArray(fileNames) ? fileNames : [],
        adminNotes: adminNotes ?? "",
      },
      [Permission.read(Role.user(submission.userId))]
    )

    await admin.databases.updateDocument(DB, Collections.submissions, submissionId, {
      status: "delivered",
    })

    return NextResponse.json({ deliverable: doc })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error"
    const status = message === "Unauthenticated" ? 401 : message === "Forbidden" ? 403 : 500
    return NextResponse.json({ error: message }, { status })
  }
}
