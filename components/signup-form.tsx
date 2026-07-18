"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { account, ID, OAuthProvider } from "@/lib/appwrite"
import { useSettings } from "@/components/settings-provider"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { DiaTextReveal } from "@/components/ui/dia-text-reveal"

export function SignupForm({
  className,
  ...props
}: React.ComponentProps<"form">) {
  const router = useRouter()
  const [error, setError] = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(false)
  // Progressive disclosure: start with just the email / Google choice, and
  // reveal the full form once the user opts into email signup.
  const [expanded, setExpanded] = React.useState(false)
  const emailRef = React.useRef<HTMLInputElement>(null)
  // Admin toggle: Admin → Settings → Auth → Google sign-in
  const { settings } = useSettings()
  const googleEnabled = settings.auth.googleEnabled

  React.useEffect(() => {
    account.get().then(() => router.replace("/dashboard")).catch(() => {})
  }, [router])

  React.useEffect(() => {
    if (expanded) emailRef.current?.focus()
  }, [expanded])

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)

    const form = new FormData(e.currentTarget)
    const name = String(form.get("name"))
    const email = String(form.get("email"))
    const password = String(form.get("password"))
    setLoading(true)
    try {
      await account.create({ userId: ID.unique(), email, password, name })
      await account.createEmailPasswordSession({ email, password })
      // Send the verification email (requires an active session). Don't block
      // signup if delivery fails — the user can request it again later.
      try {
        await account.createVerification({
          url: `${window.location.origin}/verify`,
        })
      } catch {
        // ignore — account is created, verification can be retried
      }
      router.push("/dashboard")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create account.")
    } finally {
      setLoading(false)
    }
  }

  function onGoogle() {
    setError(null)
    // Token flow (not session flow): the callback receives userId + secret and
    // creates the session client-side, so it works without third-party cookies.
    account.createOAuth2Token({
      provider: OAuthProvider.Google,
      success: `${window.location.origin}/auth/oauth`,
      failure: `${window.location.origin}/signup`,
    })
  }

  return (
    <form
      className={cn("flex flex-col gap-6", className)}
      onSubmit={onSubmit}
      {...props}
    >
      <FieldGroup>
        <div className="flex flex-col items-center gap-1 text-center">
          <h1 className="text-2xl font-bold">
            <DiaTextReveal text="Create your account" />
          </h1>
          <p className="text-sm text-balance text-muted-foreground">
            {expanded
              ? "Fill in the form below to create your account"
              : googleEnabled
                ? "Sign up with your email or with Google"
                : "Sign up with your email"}
          </p>
        </div>

        {expanded ? (
          <>
            <Field>
              <FieldLabel htmlFor="name">Full Name</FieldLabel>
              <Input
                id="name"
                name="name"
                type="text"
                placeholder="John Doe"
                required
                className="bg-background"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                ref={emailRef}
                id="email"
                name="email"
                type="email"
                placeholder="m@example.com"
                required
                className="bg-background"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <Input
                id="password"
                name="password"
                type="password"
                required
                minLength={8}
                className="bg-background"
              />
            </Field>
            {error && <FieldError>{error}</FieldError>}
            <Field>
              <Button type="submit" disabled={loading}>
                {loading ? "Creating account..." : "Create Account"}
              </Button>
            </Field>
          </>
        ) : (
          <Field>
            <Button type="button" onClick={() => setExpanded(true)}>
              Continue with email
            </Button>
          </Field>
        )}

        {googleEnabled && (
          <>
            <FieldSeparator>OR</FieldSeparator>
            <Field>
              <Button
                type="button"
                variant="outline"
                onClick={onGoogle}
                disabled={loading}
              >
                <svg
                  className="size-4"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z"
                  />
                </svg>
                Continue with Google
              </Button>
            </Field>
          </>
        )}
        <Field>
          <FieldDescription className="px-6 text-center">
            Already have an account? <a href="/login">Sign in</a>
          </FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  )
}
