import { NextResponse } from "next/server"
import { requireAdmin } from "@/lib/appwrite-server"
import { getSecretsStatus, saveSecrets } from "@/lib/settings-server"
import { SECRET_KEYS, type SecretKey } from "@/lib/settings-types"

const errorResponse = (err: unknown) => {
  const message = err instanceof Error ? err.message : "Server error"
  const status = message === "Unauthenticated" ? 401 : message === "Forbidden" ? 403 : 500
  return NextResponse.json({ error: message }, { status })
}

/** Returns masked status only — raw secret values never leave the server. */
export async function GET(request: Request) {
  try {
    await requireAdmin(request)
    const status = await getSecretsStatus()
    return NextResponse.json({ status })
  } catch (err) {
    return errorResponse(err)
  }
}

/**
 * Write-only secrets update. Empty strings are ignored (keep existing value);
 * the literal "__CLEAR__" removes a stored secret.
 */
export async function PUT(request: Request) {
  try {
    await requireAdmin(request)
    const body = (await request.json()) as Record<string, unknown>
    const patch: Partial<Record<SecretKey, string>> = {}
    for (const key of SECRET_KEYS) {
      const value = body[key]
      if (typeof value === "string") patch[key] = value
    }
    await saveSecrets(patch)
    const status = await getSecretsStatus()
    return NextResponse.json({ ok: true, status })
  } catch (err) {
    return errorResponse(err)
  }
}
