"use client"

import { LegalModal } from "@/components/modals/LegalModal"
import { useSettings } from "@/components/settings-provider"

/** Small legal notice pinned to the bottom of the auth pages. Terms and Privacy
 *  open in a dialog rather than navigating away from the form. */
export function AuthLegalFooter() {
  const { settings } = useSettings()
  const siteName = settings.branding.siteName || "Acme Studio"
  const linkClass =
    "underline underline-offset-4 hover:text-foreground cursor-pointer"
  return (
    <p className="absolute inset-x-0 bottom-6 px-6 text-center text-xs text-muted-foreground/50">
      By using {siteName},{" "}
      <LegalModal
        slug="terms"
        trigger={
          <button type="button" className={linkClass}>
            Terms
          </button>
        }
      />{" "}
      and{" "}
      <LegalModal
        slug="privacy"
        trigger={
          <button type="button" className={linkClass}>
            Privacy Policy
          </button>
        }
      />{" "}
      apply.
    </p>
  )
}
