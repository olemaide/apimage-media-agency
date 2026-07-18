"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { account } from "@/lib/appwrite"

/**
 * OAuth callback for the token-based login flow.
 *
 * `account.createOAuth2Token` redirects the provider back here with `userId` and
 * `secret` query params. We exchange them for a session client-side via
 * `account.createSession`, which persists the session through the SDK's
 * localStorage fallback — this avoids relying on third-party cookies on the
 * Appwrite Cloud domain, which modern browsers block.
 */
export default function OAuthCallbackPage() {
  const router = useRouter()
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const userId = params.get("userId")
    const secret = params.get("secret")

    if (!userId || !secret) {
      setError("Sign-in was cancelled or failed. Please try again.")
      const t = setTimeout(() => router.replace("/login"), 2000)
      return () => clearTimeout(t)
    }

    account
      .createSession({ userId, secret })
      .then(() => router.replace("/dashboard"))
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Failed to complete sign-in.")
        setTimeout(() => router.replace("/login"), 2500)
      })
  }, [router])

  return (
    <div className="flex min-h-svh items-center justify-center px-6">
      <div className="text-center">
        {error ? (
          <p className="text-sm text-destructive">{error}</p>
        ) : (
          <p className="text-sm text-muted-foreground">Signing you in…</p>
        )}
      </div>
    </div>
  )
}
