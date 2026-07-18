"use client"

import { useSettings } from "@/components/settings-provider"
import { storageFileUrl } from "@/lib/settings-types"
import { Buckets } from "@/lib/appwrite"

/**
 * Tenant-aware logo. Renders the logo uploaded in Admin → Settings → Branding.
 * White-label fallback when nothing is uploaded: a plain text wordmark built
 * from the configured site name (never a specific agency's asset).
 * Custom logos are shown as-is (no dark-mode inversion — agencies may use color).
 */
export function BrandLogo({
  variant = "wordmark",
  width = 111,
  height = 24,
  className = "",
}: {
  /** "wordmark" = wide logo, "icon" = compact square mark. */
  variant?: "wordmark" | "icon"
  width?: number
  height?: number
  className?: string
}) {
  const { settings } = useSettings()
  const { branding } = settings
  const siteName = branding.siteName || "Acme Studio"
  const fileId =
    variant === "icon" ? branding.iconFileId || branding.logoFileId : branding.logoFileId

  if (fileId) {
    const url = storageFileUrl(Buckets.customerAssets, fileId)
    return (
      // eslint-disable-next-line @next/next/no-img-element -- runtime-configured remote URL
      <img
        src={url}
        alt={siteName}
        style={{ maxWidth: width, maxHeight: height, width: "auto", height: "auto" }}
        className={`object-contain ${className}`}
      />
    )
  }

  if (variant === "icon") {
    return (
      <span
        aria-label={siteName}
        className={`flex items-center justify-center rounded-md bg-primary font-heading font-bold text-primary-foreground ${className}`}
        style={{ width: height, height, fontSize: Math.max(10, Math.round(height * 0.55)) }}
      >
        {siteName.charAt(0).toUpperCase()}
      </span>
    )
  }

  return (
    <span
      className={`font-heading font-semibold tracking-tight text-foreground ${className}`}
      style={{ fontSize: Math.max(14, Math.round(height * 0.8)), lineHeight: 1 }}
    >
      {siteName}
    </span>
  )
}
