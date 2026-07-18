import { createAdminClient, DB, Collections } from "@/lib/appwrite-server"
import {
  type AppSettings,
  type AppSecrets,
  type SecretKey,
  SECRET_KEYS,
  SETTINGS_DOC_ID,
  DEFAULT_SETTINGS,
  mergeSettings,
  parseSettingsDoc,
} from "@/lib/settings-types"

export type { AppSettings, AppSecrets }

const DEFAULT_SECRETS: AppSecrets = {
  tenantId: SETTINGS_DOC_ID,
  apimageApiKey: "",
  apimageWebhookSecret: "",
  digistoreApiKey: "",
  digistoreIpnPassphrase: "",
  stripeSecretKey: "",
  stripeWebhookSecret: "",
  appwriteAdminApiKey: "",
  internalApiSecret: "",
}

/** Server-side settings read (no client caching — Next caches per request). */
export async function getSettings(tenantId = SETTINGS_DOC_ID): Promise<AppSettings> {
  const { databases } = createAdminClient()
  try {
    const doc = await databases.getDocument(DB, Collections.appSettings, tenantId)
    return parseSettingsDoc(doc as { data?: string })
  } catch {
    return DEFAULT_SETTINGS
  }
}

/** Merge + persist a partial settings update. Returns the merged settings. */
export async function saveSettings(
  patch: Partial<AppSettings>,
  tenantId = SETTINGS_DOC_ID
): Promise<AppSettings> {
  const { databases } = createAdminClient()
  const current = await getSettings(tenantId)
  const merged = mergeSettings(current, patch)
  merged.tenantId = tenantId
  const data = JSON.stringify(merged)
  try {
    await databases.updateDocument(DB, Collections.appSettings, tenantId, { tenantId, data })
  } catch {
    // Doc doesn't exist yet — create it (client-readable; writes stay server-side)
    await databases.createDocument(DB, Collections.appSettings, tenantId, { tenantId, data })
  }
  return merged
}

/**
 * Secrets: stored in the `app_secrets` collection which has NO client
 * permissions — only the server API key can read/write. Values from env vars
 * act as fallback so existing deploys keep working before configuration.
 */
export async function getSecrets(tenantId = SETTINGS_DOC_ID): Promise<AppSecrets> {
  const { databases } = createAdminClient()
  let stored: Partial<AppSecrets> = {}
  try {
    const doc = await databases.getDocument(DB, Collections.appSecrets, tenantId)
    stored = JSON.parse((doc as { data?: string }).data || "{}")
  } catch {
    // collection/doc missing — fall through to env fallbacks
  }

  const envFallbacks: Partial<AppSecrets> = {
    apimageApiKey: process.env.APIMAGE_API_KEY || "",
    apimageWebhookSecret: process.env.APIMAGE_WEBHOOK_SECRET || "",
    digistoreApiKey: process.env.DIGISTORE24_API_KEY || "",
    digistoreIpnPassphrase: process.env.DIGISTORE24_IPN_PASSPHRASE || "",
    stripeSecretKey: process.env.STRIPE_SECRET_KEY || "",
    stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || "",
    appwriteAdminApiKey: process.env.APPWRITE_API_KEY || "",
    internalApiSecret: process.env.INTERNAL_API_SECRET || "",
  }

  const out = { ...DEFAULT_SECRETS, ...envFallbacks, tenantId }
  for (const key of SECRET_KEYS) {
    const value = stored[key]
    if (typeof value === "string" && value.length > 0) out[key] = value
  }
  return out
}

/** Merge + persist secrets. Empty-string values in the patch are ignored (no accidental wipes). */
export async function saveSecrets(
  patch: Partial<Record<SecretKey, string>>,
  tenantId = SETTINGS_DOC_ID
): Promise<void> {
  const { databases } = createAdminClient()
  let stored: Partial<AppSecrets> = {}
  try {
    const doc = await databases.getDocument(DB, Collections.appSecrets, tenantId)
    stored = JSON.parse((doc as { data?: string }).data || "{}")
  } catch {
    // no existing doc
  }

  for (const key of SECRET_KEYS) {
    const value = patch[key]
    if (typeof value !== "string") continue
    if (value === "") continue // keep existing
    if (value === "__CLEAR__") {
      delete stored[key]
    } else {
      stored[key] = value
    }
  }

  const data = JSON.stringify({ ...stored, tenantId })
  try {
    await databases.updateDocument(DB, Collections.appSecrets, tenantId, { tenantId, data })
  } catch {
    await databases.createDocument(DB, Collections.appSecrets, tenantId, { tenantId, data })
  }
}

/** Masked view for the admin UI: never returns raw secret values. */
export async function getSecretsStatus(tenantId = SETTINGS_DOC_ID) {
  const secrets = await getSecrets(tenantId)
  const status: Record<string, { configured: boolean; hint: string }> = {}
  for (const key of SECRET_KEYS) {
    const value = secrets[key]
    status[key] = {
      configured: value.length > 0,
      hint: value.length > 8 ? `••••${value.slice(-4)}` : value.length > 0 ? "••••" : "",
    }
  }
  return status
}
