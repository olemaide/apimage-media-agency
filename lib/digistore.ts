/**
 * Server-side helper for Digistore24 API calls.
 * Auth is via the X-DS-API-KEY header. All functions go through the
 * /api/call/<function> gateway and return a { result, data } envelope.
 * The API key comes from the admin-managed secrets vault (env fallback:
 * DIGISTORE24_API_KEY).
 */
import { getSecrets } from "@/lib/settings-server"

export async function ds24Call(
  fn: string,
  params: Record<string, string> = {}
): Promise<Record<string, unknown>> {
  const { digistoreApiKey } = await getSecrets()
  if (!digistoreApiKey) {
    throw new Error("Digistore24 API key is not configured (Admin → Settings → Payments)")
  }

  const qs = new URLSearchParams(params).toString()
  const res = await fetch(`https://www.digistore24.com/api/call/${fn}?${qs}`, {
    method: "GET",
    headers: {
      "X-DS-API-KEY": digistoreApiKey,
      Accept: "application/json",
    },
  })

  if (!res.ok) {
    throw new Error(`Digistore24 ${fn} HTTP ${res.status}`)
  }

  const json = await res.json()
  if (json.result !== "success") {
    throw new Error(json.message ?? `Digistore24 ${fn} failed`)
  }
  return json.data ?? {}
}
