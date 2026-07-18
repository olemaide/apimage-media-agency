import { NextResponse } from "next/server"
import { Query } from "node-appwrite"
import {
  createSessionClient,
  createAdminClient,
  DB,
  Collections,
  Buckets,
  ADMINS_TEAM_ID,
} from "@/lib/appwrite-server"

const ENDPOINT = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT!
const PROJECT_ID = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID!

/**
 * Issues a short-lived file token so the browser can download a private file
 * directly from Appwrite's CDN (works without a session cookie, e.g. localhost).
 *
 * Authorization is enforced here in our own code (not via Appwrite file ACLs),
 * then the token is minted with the API key:
 *   - Admins (members of the admins team) can access any file.
 *   - Customers can access a customer-asset file referenced by one of their
 *     submissions, or a deliverable file referenced by one of their deliverables.
 */
export async function POST(request: Request) {
  try {
    const { account } = await createSessionClient(request)
    const user = await account.get()

    const { bucketId, fileId } = await request.json()
    if (!bucketId || !fileId) {
      return NextResponse.json({ error: "Missing bucketId or fileId" }, { status: 400 })
    }

    const admin = createAdminClient()

    // Is the caller an admin?
    const memberships = await admin.teams.listMemberships(ADMINS_TEAM_ID)
    const isAdmin = memberships.memberships.some((m) => m.userId === user.$id)

    let allowed = isAdmin

    if (!allowed && bucketId === Buckets.customerAssets) {
      const subs = await admin.databases.listDocuments(DB, Collections.submissions, [
        Query.equal("userId", user.$id),
        Query.limit(500),
      ])
      allowed = subs.documents.some((s) => (s.assetFileIds ?? []).includes(fileId))
    }

    if (!allowed && bucketId === Buckets.deliverables) {
      const dels = await admin.databases.listDocuments(DB, Collections.deliverables, [
        Query.equal("userId", user.$id),
        Query.limit(500),
      ])
      allowed = dels.documents.some((d) => (d.fileIds ?? []).includes(fileId))
    }

    if (!allowed) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const expire = new Date(Date.now() + 60 * 60 * 1000).toISOString()
    const token = await admin.tokens.createFileToken(bucketId, fileId, expire)

    const base = `${ENDPOINT}/storage/buckets/${bucketId}/files/${fileId}`
    return NextResponse.json({
      url: `${base}/download?project=${PROJECT_ID}&token=${token.secret}`,
      viewUrl: `${base}/view?project=${PROJECT_ID}&token=${token.secret}`,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error"
    if (message === "Unauthenticated") {
      return NextResponse.json({ error: "Unauthenticated" }, { status: 401 })
    }
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
