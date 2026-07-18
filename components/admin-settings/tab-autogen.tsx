"use client"

import * as React from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import {
  TextField,
  SelectField,
  SwitchField,
  SecretField,
  FieldRow,
  adminFetch,
  type TabProps,
} from "./shared"

export function AutoGenTab({ draft, patch, secretStatus, secretInputs, setSecretInput }: TabProps) {
  const a = draft.autoGen
  const u = draft.uploads
  const [testing, setTesting] = React.useState(false)
  const [testResult, setTestResult] = React.useState<string | null>(null)

  const testConnection = async () => {
    setTesting(true)
    setTestResult(null)
    try {
      // Uses the unsaved key from the input when present, otherwise the stored one
      const body = await adminFetch("/api/admin/apimage-test", {
        method: "POST",
        body: JSON.stringify({ apiKey: secretInputs.apimageApiKey || undefined }),
      })
      setTestResult(body.message)
      toast.success("APImage connection works")
    } catch (err) {
      const message = err instanceof Error ? err.message : "Connection failed"
      setTestResult(message)
      toast.error(message)
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="grid gap-6">
      <Alert>
        <AlertTitle>How APImage auto-generation works</AlertTitle>
        <AlertDescription>
          <p>
            When enabled, every submission that gets paid is automatically sent to{" "}
            <a href="https://apimage.org" target="_blank" rel="noreferrer" className="underline">
              APImage
            </a>{" "}
            (Seedance&nbsp;2.0 video model): uploaded photos run as image-to-video, an uploaded
            mp4 runs as video-to-video, and the customer&apos;s brief becomes the motion prompt.
            The finished mp4 comes back via webhook/polling and is attached to the order as a
            deliverable — either delivered instantly or held for your approval, depending on the
            delivery mode below. Video generation needs a paid APImage plan and credits
            (≈38 credits per 5s 720p clip).
          </p>
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle>APImage account</CardTitle>
          <CardDescription>
            Create an API key at apimage.org → Dashboard → API Keys (starts with sk_).
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <SecretField
            label="APImage API key"
            secretKey="apimageApiKey"
            placeholder="sk_…"
            status={secretStatus}
            inputs={secretInputs}
            setInput={setSecretInput}
          />
          <SecretField
            label="Webhook secret"
            secretKey="apimageWebhookSecret"
            description="Any random string — used to verify APImage result webhooks (X-APImage-Signature). Optional; polling is used as fallback."
            placeholder="generate any long random string"
            status={secretStatus}
            inputs={secretInputs}
            setInput={setSecretInput}
          />
          <div className="flex items-center gap-3">
            <Button type="button" variant="outline" size="sm" disabled={testing} onClick={testConnection}>
              {testing ? "Testing…" : "Test connection"}
            </Button>
            {testResult && <p className="text-xs text-muted-foreground">{testResult}</p>}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Automatic generation</CardTitle>
          <CardDescription>
            Runs when an order is paid. Enabling this also switches customer uploads to the
            strict auto-generation limits below.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <SwitchField
            label="Auto-generate videos for paid orders"
            description="Send the customer's media and brief to APImage automatically after payment."
            checked={a.enabled}
            onCheckedChange={(v) => patch({ autoGen: { enabled: v } })}
          />
          <SelectField
            label="Result delivery"
            value={a.delivery}
            description="Approval keeps generated videos hidden until you approve them on the order page."
            onChange={(v) => patch({ autoGen: { delivery: v as "auto" | "approval" } })}
            options={[
              { value: "approval", label: "Require admin approval before delivery" },
              { value: "auto", label: "Deliver to customer automatically" },
            ]}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label="Model"
              value={a.model}
              onChange={(v) => patch({ autoGen: { model: v as typeof a.model } })}
              options={[
                { value: "seedance-2-0", label: "Seedance 2.0 (best quality)" },
                { value: "seedance-2-0-fast", label: "Seedance 2.0 Fast (cheaper, max 720p)" },
              ]}
            />
            <SelectField
              label="Resolution"
              value={a.resolution}
              onChange={(v) => patch({ autoGen: { resolution: v as typeof a.resolution } })}
              options={[
                { value: "480p", label: "480p" },
                { value: "720p", label: "720p" },
                { value: "1080p", label: "1080p (Seedance 2.0 only)" },
              ]}
            />
            <SelectField
              label="Aspect ratio"
              value={a.ratio}
              onChange={(v) => patch({ autoGen: { ratio: v as typeof a.ratio } })}
              options={["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"].map((r) => ({
                value: r,
                label: r,
              }))}
            />
            <FieldRow
              label="Default duration (seconds)"
              description="4–15s. Used when the order itself doesn't specify a duration in range."
            >
              <Input
                type="number"
                min={4}
                max={15}
                value={a.duration}
                onChange={(e) => {
                  const n = Number(e.target.value)
                  if (Number.isFinite(n)) patch({ autoGen: { duration: n } })
                }}
              />
            </FieldRow>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Upload limits</CardTitle>
          <CardDescription>
            Auto-generation mode enforces strict limits so media fits APImage inputs; standard
            mode applies when auto-generation is off.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 sm:grid-cols-2">
          <div className="grid gap-4">
            <p className="text-sm font-medium">Auto-generation mode {a.enabled && <span className="text-xs text-muted-foreground">(currently active)</span>}</p>
            <div className="grid grid-cols-2 gap-4">
              <TextField
                label="Max photos"
                value={String(u.autoGenMaxImages)}
                type="number"
                onChange={(v) => patch({ uploads: { autoGenMaxImages: Number(v) || 0 } })}
              />
              <TextField
                label="Max videos (mp4)"
                value={String(u.autoGenMaxVideos)}
                type="number"
                onChange={(v) => patch({ uploads: { autoGenMaxVideos: Number(v) || 0 } })}
              />
              <TextField
                label="Image size (MB)"
                value={String(u.autoGenImageMaxMB)}
                type="number"
                onChange={(v) => patch({ uploads: { autoGenImageMaxMB: Number(v) || 0 } })}
              />
              <TextField
                label="Video size (MB)"
                value={String(u.autoGenVideoMaxMB)}
                type="number"
                onChange={(v) => patch({ uploads: { autoGenVideoMaxMB: Number(v) || 0 } })}
              />
            </div>
          </div>
          <div className="grid gap-4">
            <p className="text-sm font-medium">Standard mode {!a.enabled && <span className="text-xs text-muted-foreground">(currently active)</span>}</p>
            <div className="grid grid-cols-2 gap-4">
              <TextField
                label="Max files"
                value={String(u.maxFiles)}
                type="number"
                onChange={(v) => patch({ uploads: { maxFiles: Number(v) || 0 } })}
              />
              <TextField
                label="File size (MB)"
                value={String(u.maxFileSizeMB)}
                type="number"
                onChange={(v) => patch({ uploads: { maxFileSizeMB: Number(v) || 0 } })}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
