import { NextResponse } from "next/server"
import { requireAdmin, DB, Collections } from "@/lib/appwrite-server"

const VALID_STATUSES = ["open", "in_progress", "resolved"]

export async function POST(request: Request) {
  try {
    const { admin } = await requireAdmin(request)
    const { revisionId, status, adminResponse } = await request.json()

    if (!revisionId) {
      return NextResponse.json({ error: "Missing revisionId" }, { status: 400 })
    }
    if (status && !VALID_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 })
    }

    const data: Record<string, unknown> = {}
    if (status) data.status = status
    if (adminResponse !== undefined) data.adminResponse = adminResponse

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: "Nothing to update" }, { status: 400 })
    }

    const doc = await admin.databases.updateDocument(DB, Collections.revisions, revisionId, data)

    return NextResponse.json({ revision: doc })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error"
    const status = message === "Unauthenticated" ? 401 : message === "Forbidden" ? 403 : 500
    return NextResponse.json({ error: message }, { status })
  }
}
