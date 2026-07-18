import { NextResponse } from "next/server"
import { requireAdmin } from "@/lib/appwrite-server"
import { saveSecrets } from "@/lib/settings-server"
import { provisionAppwrite } from "@/lib/appwrite-provision"

/**
 * Setup wizard: provisions a (usually fresh) Appwrite project server-side.
 * The admin API key entered in the wizard is used for provisioning and can
 * optionally be stored in the secrets vault — it is never sent to the browser.
 */
export async function POST(request: Request) {
  try {
    await requireAdmin(request)
    const body = await request.json()
    const { endpoint, projectId, apiKey, databaseId, adminTeamId, assetsBucketId, storeKey } = body || {}

    if (!endpoint || !projectId || !apiKey) {
      return NextResponse.json(
        { error: "endpoint, projectId and apiKey are required" },
        { status: 400 }
      )
    }
    if (!/^https?:\/\//.test(endpoint)) {
      return NextResponse.json({ error: "Endpoint must be a URL (…/v1)" }, { status: 400 })
    }

    const result = await provisionAppwrite({
      endpoint,
      projectId,
      apiKey,
      databaseId: databaseId || undefined,
      adminTeamId: adminTeamId || undefined,
      assetsBucketId: assetsBucketId || undefined,
    })

    if (storeKey) {
      await saveSecrets({ appwriteAdminApiKey: apiKey })
    }

    return NextResponse.json(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error"
    const status = message === "Unauthenticated" ? 401 : message === "Forbidden" ? 403 : 500
    return NextResponse.json({ error: message }, { status })
  }
}
