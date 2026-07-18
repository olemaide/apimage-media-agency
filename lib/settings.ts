"use client"

import { databases, DB, Collections } from "@/lib/appwrite"
import {
  type AppSettings,
  DEFAULT_SETTINGS,
  SETTINGS_DOC_ID,
  parseSettingsDoc,
} from "@/lib/settings-types"

export type { AppSettings }
export { DEFAULT_SETTINGS }

let cache: AppSettings | null = null
let inflight: Promise<AppSettings> | null = null

/**
 * Fetch the tenant settings document (client-readable, non-secret).
 * Falls back to DEFAULT_SETTINGS when the collection/doc doesn't exist yet,
 * so the app renders identically before any configuration.
 */
export async function getSettings(force = false): Promise<AppSettings> {
  if (cache && !force) return cache
  if (inflight && !force) return inflight

  inflight = databases
    .getDocument(DB, Collections.appSettings, SETTINGS_DOC_ID)
    .then((doc) => {
      cache = parseSettingsDoc(doc as { data?: string })
      return cache
    })
    .catch(() => {
      cache = DEFAULT_SETTINGS
      return cache
    })
    .finally(() => {
      inflight = null
    })

  return inflight
}

/** Drop the cached settings (call after the admin saves changes). */
export function invalidateSettings() {
  cache = null
}
