"use client"

import * as React from "react"
import { account, Buckets } from "@/lib/appwrite"
import { useSettings } from "@/components/settings-provider"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { FileDownloadLink } from "@/components/file-download-link"
import { toast } from "sonner"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Loading03Icon,
  CheckmarkCircle02Icon,
  Alert02Icon,
  FileVideoIcon,
  SparklesIcon,
  RepeatIcon,
} from "@hugeicons/core-free-icons"

type AutoGenSubmission = {
  $id: string
  status: string
  apimageTaskId?: string
  autoGenStatus?: string
  autoGenError?: string
  autoGenFileId?: string
}

/**
 * Admin-side control panel for APImage auto video generation on one order:
 * start/retry generation, check progress, preview the result and approve it
 * for delivery when the delivery mode requires approval.
 */
export function AutoGenPanel({
  submission,
  onChanged,
}: {
  submission: AutoGenSubmission
  onChanged: () => void
}) {
  const { settings } = useSettings()
  const [busy, setBusy] = React.useState<string | null>(null)

  const call = async (body: Record<string, unknown>, success: string) => {
    setBusy(String(body.action))
    try {
      const jwt = await account.createJWT()
      const res = await fetch("/api/admin/autogen", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-appwrite-jwt": jwt.jwt },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Request failed")
      toast.success(success)
      onChanged()
      return data
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed")
    } finally {
      setBusy(null)
    }
  }

  const state = submission.autoGenStatus || ""

  // Hide the panel entirely when the feature was never enabled and never used
  if (!settings.autoGen.enabled && !state && !submission.apimageTaskId) return null

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <HugeiconsIcon icon={SparklesIcon} strokeWidth={2} className="size-4" />
          AI Video Generation
        </CardTitle>
        {state === "generating" && <Badge variant="secondary">generating…</Badge>}
        {state === "pending_review" && <Badge>needs approval</Badge>}
        {state === "delivered" && (
          <Badge variant="secondary" className="bg-green-600/15 text-green-700 dark:text-green-400">
            delivered
          </Badge>
        )}
        {state === "failed" && <Badge variant="destructive">failed</Badge>}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {state === "" && (
          <>
            <p className="text-sm text-muted-foreground">
              Generate a video from the customer&apos;s uploads and brief with APImage
              ({settings.autoGen.model}, {settings.autoGen.resolution}).
            </p>
            <Button
              onClick={() => call({ action: "generate", submissionId: submission.$id }, "Generation started")}
              disabled={busy !== null}
              className="gap-2"
            >
              {busy === "generate" ? (
                <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-4 animate-spin" />
              ) : (
                <HugeiconsIcon icon={SparklesIcon} strokeWidth={2} className="size-4" />
              )}
              Generate video now
            </Button>
          </>
        )}

        {state === "generating" && (
          <>
            <p className="text-sm text-muted-foreground">
              APImage is rendering (task <code className="text-xs">{submission.apimageTaskId}</code>).
              This usually takes a few minutes.
            </p>
            <Button
              variant="outline"
              onClick={async () => {
                const data = await call(
                  { action: "check", submissionId: submission.$id, taskId: submission.apimageTaskId },
                  "Status checked"
                )
                if (data?.status && data.status !== "completed" && data.status !== "failed") {
                  toast.info(`Still ${data.status}…`)
                }
              }}
              disabled={busy !== null}
              className="gap-2"
            >
              {busy === "check" ? (
                <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-4 animate-spin" />
              ) : (
                <HugeiconsIcon icon={RepeatIcon} strokeWidth={2} className="size-4" />
              )}
              Check progress
            </Button>
          </>
        )}

        {state === "pending_review" && submission.autoGenFileId && (
          <>
            <p className="text-sm text-muted-foreground">
              The AI video is ready. Review it, then approve to send it to the customer — or
              regenerate if it isn&apos;t right yet.
            </p>
            <FileDownloadLink
              bucketId={Buckets.deliverables}
              fileId={submission.autoGenFileId}
              className="flex items-center gap-2 rounded border px-3 py-2 text-sm hover:bg-muted transition-colors"
            >
              <HugeiconsIcon icon={FileVideoIcon} strokeWidth={2} className="size-4" />
              Preview generated video
            </FileDownloadLink>
            <div className="flex gap-2">
              <Button
                onClick={() =>
                  call(
                    { action: "approve", submissionId: submission.$id, fileId: submission.autoGenFileId },
                    "Approved and delivered to customer"
                  )
                }
                disabled={busy !== null}
                className="flex-1 gap-2"
              >
                {busy === "approve" ? (
                  <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-4 animate-spin" />
                ) : (
                  <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={2} className="size-4" />
                )}
                Approve & deliver
              </Button>
              <Button
                variant="outline"
                onClick={() => call({ action: "generate", submissionId: submission.$id }, "Regenerating")}
                disabled={busy !== null}
                className="gap-2"
              >
                <HugeiconsIcon icon={RepeatIcon} strokeWidth={2} className="size-4" />
                Regenerate
              </Button>
            </div>
          </>
        )}

        {state === "delivered" && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={2} className="size-4 text-green-600" />
            AI-generated video was delivered — see Delivery History.
          </p>
        )}

        {state === "failed" && (
          <>
            <p className="flex items-start gap-2 text-sm text-destructive">
              <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} className="mt-0.5 size-4 shrink-0" />
              {submission.autoGenError || "Generation failed."}
            </p>
            <Button
              variant="outline"
              onClick={() => call({ action: "generate", submissionId: submission.$id }, "Retrying generation")}
              disabled={busy !== null}
              className="gap-2"
            >
              {busy === "generate" ? (
                <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-4 animate-spin" />
              ) : (
                <HugeiconsIcon icon={RepeatIcon} strokeWidth={2} className="size-4" />
              )}
              Retry
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  )
}
