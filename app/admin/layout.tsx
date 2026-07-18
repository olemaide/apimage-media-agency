"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { account, teams, ADMINS_TEAM_ID } from "@/lib/appwrite"

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [status, setStatus] = React.useState<"loading" | "authed" | "forbidden">("loading")

  React.useEffect(() => {
    account
      .get()
      .then(() => teams.list())
      .then((res) => {
        const isAdmin = res.teams.some((t) => t.$id === ADMINS_TEAM_ID)
        if (isAdmin) {
          setStatus("authed")
        } else {
          setStatus("forbidden")
        }
      })
      .catch(() => router.replace("/login"))
  }, [router])

  if (status === "loading") {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <p className="text-sm text-muted-foreground">Loading…</p>
      </div>
    )
  }

  if (status === "forbidden") {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-xl font-semibold">Access denied</h1>
        <p className="text-sm text-muted-foreground">
          This area is restricted to administrators.
        </p>
        <button
          onClick={() => router.replace("/dashboard")}
          className="text-sm underline underline-offset-4"
        >
          Go to your dashboard
        </button>
      </div>
    )
  }

  return <>{children}</>
}
