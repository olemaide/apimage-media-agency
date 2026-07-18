"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { account } from "@/lib/appwrite"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const { setTheme } = useTheme()
  const [status, setStatus] = React.useState<"loading" | "authed">("loading")

  React.useEffect(() => {
    account
      .get()
      .then(() => setStatus("authed"))
      .catch(() => router.replace("/login"))
  }, [router])

  // Default the dashboard to dark mode, but only seed it when the user hasn't
  // made an explicit theme choice yet. Once they toggle in the user menu, that
  // preference is persisted by next-themes and we leave it alone.
  React.useEffect(() => {
    try {
      if (!window.localStorage.getItem("theme")) {
        setTheme("dark")
      }
    } catch {
      setTheme("dark")
    }
  }, [setTheme])

  if (status === "loading") {
    return (
      <div className="flex min-h-svh items-center justify-center bg-background text-foreground">
        <p className="text-sm text-muted-foreground">Loading…</p>
      </div>
    )
  }

  return <>{children}</>
}
