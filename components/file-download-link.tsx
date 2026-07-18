"use client"

import * as React from "react"
import { account } from "@/lib/appwrite"

/**
 * Opens a private Appwrite file by first requesting a short-lived file token
 * from /api/file-token (so it works without a session cookie, e.g. on
 * localhost). Renders as a button styled however the caller wants.
 */
export function FileDownloadLink({
  bucketId,
  fileId,
  className,
  children,
  download = false,
}: {
  bucketId: string
  fileId: string
  className?: string
  children: React.ReactNode
  /** true = force download, false = open/view in browser */
  download?: boolean
}) {
  const [loading, setLoading] = React.useState(false)

  const open = async () => {
    setLoading(true)
    try {
      const jwt = await account.createJWT()
      const res = await fetch("/api/file-token", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-appwrite-jwt": jwt.jwt },
        body: JSON.stringify({ bucketId, fileId }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      window.open(download ? data.url : data.viewUrl, "_blank", "noopener,noreferrer")
    } catch (err) {
      console.error("File access failed:", err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <button type="button" onClick={open} disabled={loading} className={className}>
      {children}
    </button>
  )
}
