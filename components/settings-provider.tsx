"use client"

import * as React from "react"
import { getSettings, invalidateSettings } from "@/lib/settings"
import { type AppSettings, DEFAULT_SETTINGS } from "@/lib/settings-types"

type SettingsContextValue = {
  settings: AppSettings
  /** True once the settings document has been fetched (or fallback resolved). */
  loaded: boolean
  /** Re-fetch settings (e.g. after the admin saves changes). */
  refresh: () => Promise<void>
}

const SettingsContext = React.createContext<SettingsContextValue>({
  settings: DEFAULT_SETTINGS,
  loaded: false,
  refresh: async () => {},
})

export function SettingsProvider({
  children,
  initialSettings,
}: {
  children: React.ReactNode
  /** Optional server-fetched settings to avoid a client fetch flash. */
  initialSettings?: AppSettings
}) {
  const [settings, setSettings] = React.useState<AppSettings>(initialSettings ?? DEFAULT_SETTINGS)
  const [loaded, setLoaded] = React.useState(Boolean(initialSettings))

  React.useEffect(() => {
    // Always fetch fresh settings after mount — server-provided initialSettings
    // may come from a statically generated page and be minutes old.
    let cancelled = false
    getSettings(Boolean(initialSettings)).then((s) => {
      if (!cancelled) {
        setSettings(s)
        setLoaded(true)
      }
    })
    return () => {
      cancelled = true
    }
  }, [initialSettings])

  const refresh = React.useCallback(async () => {
    invalidateSettings()
    const s = await getSettings(true)
    setSettings(s)
    setLoaded(true)
  }, [])

  const value = React.useMemo(() => ({ settings, loaded, refresh }), [settings, loaded, refresh])

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export function useSettings() {
  return React.useContext(SettingsContext)
}

/** Convenience: returns a content override or the built-in fallback. */
export function useContentValue(override: string | undefined, fallback: string) {
  return override && override.trim().length > 0 ? override : fallback
}
