"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { account } from "@/lib/appwrite"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export function ResetPasswordForm({
  className,
  ...props
}: React.ComponentProps<"form">) {
  const router = useRouter()
  const [error, setError] = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [creds, setCreds] = React.useState<{
    userId: string
    secret: string
  } | null>(null)

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const userId = params.get("userId")
    const secret = params.get("secret")
    if (userId && secret) {
      setCreds({ userId, secret })
    } else {
      setError("Invalid or expired reset link. Please request a new one.")
    }
  }, [])

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)

    if (!creds) {
      setError("Invalid or expired reset link. Please request a new one.")
      return
    }

    const form = new FormData(e.currentTarget)
    const password = String(form.get("password"))
    const confirmPassword = String(form.get("confirm-password"))

    if (password !== confirmPassword) {
      setError("Passwords do not match.")
      return
    }

    setLoading(true)
    try {
      await account.updateRecovery({
        userId: creds.userId,
        secret: creds.secret,
        password,
      })
      router.push("/login")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reset password.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <form
      className={cn("flex flex-col gap-6", className)}
      onSubmit={onSubmit}
      {...props}
    >
      <FieldGroup>
        <div className="flex flex-col items-center gap-1 text-center">
          <h1 className="text-2xl font-bold">Reset your password</h1>
          <p className="text-sm text-balance text-muted-foreground">
            Enter a new password for your account
          </p>
        </div>
        <Field>
          <FieldLabel htmlFor="password">New Password</FieldLabel>
          <Input
            id="password"
            name="password"
            type="password"
            required
            minLength={8}
            className="bg-background"
          />
          <FieldDescription>
            Must be at least 8 characters long.
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="confirm-password">Confirm Password</FieldLabel>
          <Input
            id="confirm-password"
            name="confirm-password"
            type="password"
            required
            minLength={8}
            className="bg-background"
          />
          <FieldDescription>Please confirm your new password.</FieldDescription>
        </Field>
        {error && <FieldError>{error}</FieldError>}
        <Field>
          <Button type="submit" disabled={loading || !creds}>
            {loading ? "Resetting..." : "Reset Password"}
          </Button>
          <FieldDescription className="px-6 text-center">
            Remember your password? <a href="/login">Sign in</a>
          </FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  )
}
