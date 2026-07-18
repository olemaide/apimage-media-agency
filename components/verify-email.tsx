"use client"

import * as React from "react"
import { account } from "@/lib/appwrite"
import { Button } from "@/components/ui/button"
import { FieldDescription } from "@/components/ui/field"

type Status = "verifying" | "success" | "error"

export function VerifyEmail() {
  const [status, setStatus] = React.useState<Status>("verifying")
  const [message, setMessage] = React.useState<string | null>(null)

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const userId = params.get("userId")
    const secret = params.get("secret")

    if (!userId || !secret) {
      setStatus("error")
      setMessage("Invalid or missing verification link.")
      return
    }

    account
      .updateVerification({ userId, secret })
      .then(() => setStatus("success"))
      .catch((err) => {
        setStatus("error")
        setMessage(
          err instanceof Error
            ? err.message
            : "This verification link is invalid or has expired."
        )
      })
  }, [])

  return (
    <div className="flex flex-col gap-6 text-center">
      <div className="flex flex-col items-center gap-1">
        <h1 className="text-2xl font-bold">
          {status === "verifying" && "Verifying your email…"}
          {status === "success" && "Email verified"}
          {status === "error" && "Verification failed"}
        </h1>
        <p className="text-sm text-balance text-muted-foreground">
          {status === "verifying" &&
            "Please wait while we confirm your email address."}
          {status === "success" &&
            "Your email address has been successfully verified."}
          {status === "error" && message}
        </p>
      </div>

      {status === "success" && (
        <Button asChild>
          <a href="/dashboard">Go to dashboard</a>
        </Button>
      )}

      {status === "error" && (
        <FieldDescription className="px-6 text-center">
          Back to <a href="/login">Sign in</a>
        </FieldDescription>
      )}
    </div>
  )
}
