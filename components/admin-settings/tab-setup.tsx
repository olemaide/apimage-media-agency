"use client"

import * as React from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { TextField, adminFetch } from "./shared"

type Step = { name: string; status: "created" | "exists" | "error"; detail?: string }
type SetupResult = {
  steps: Step[]
  ids: Record<string, string>
  envTemplate: string
  checklist: string[]
}

const STEP_VARIANT: Record<Step["status"], "default" | "secondary" | "destructive"> = {
  created: "default",
  exists: "secondary",
  error: "destructive",
}

export function SetupTab() {
  const [endpoint, setEndpoint] = React.useState("https://fra.cloud.appwrite.io/v1")
  const [projectId, setProjectId] = React.useState("")
  const [apiKey, setApiKey] = React.useState("")
  const [storeKey, setStoreKey] = React.useState(true)
  const [running, setRunning] = React.useState(false)
  const [result, setResult] = React.useState<SetupResult | null>(null)

  const runSetup = async () => {
    if (!endpoint || !projectId || !apiKey) {
      toast.error("Endpoint, project ID and API key are required")
      return
    }
    setRunning(true)
    try {
      const res = (await adminFetch("/api/admin/appwrite-setup", {
        method: "POST",
        body: JSON.stringify({ endpoint, projectId, apiKey, storeKey }),
      })) as SetupResult
      setResult(res)
      const errors = res.steps.filter((s) => s.status === "error").length
      if (errors === 0) {
        toast.success("Appwrite provisioning finished")
      } else {
        toast.warning(`Provisioning finished with ${errors} error${errors === 1 ? "" : "s"}`)
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Setup failed")
    } finally {
      setRunning(false)
      setApiKey("")
    }
  }

  const downloadEnv = () => {
    if (!result) return
    const blob = new Blob([result.envTemplate], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "env.template"
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="grid gap-6">
      <Alert>
        <AlertTitle>Set up a new Appwrite project for this app</AlertTitle>
        <AlertDescription>
          For agencies deploying their own instance: create a project at cloud.appwrite.io, add
          an API key with full Database, Storage, Teams and Auth scopes, and enter it below. The
          wizard creates every collection, bucket and team this app needs — safely skipping
          anything that already exists. The key is used server-side only.
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle>Target project</CardTitle>
          <CardDescription>
            Careful: this provisions resources in the project you enter — normally a fresh one.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Appwrite endpoint"
              value={endpoint}
              placeholder="https://<region>.cloud.appwrite.io/v1"
              onChange={setEndpoint}
            />
            <TextField
              label="Project ID"
              value={projectId}
              placeholder="e.g. 6a3b162d00261523c1fd"
              onChange={setProjectId}
            />
          </div>
          <TextField
            label="Admin API key"
            type="password"
            value={apiKey}
            placeholder="standard_… (never leaves the server)"
            description="Appwrite Console → Project Settings → API keys. Needs databases, storage, teams and users scopes."
            onChange={setApiKey}
          />
          <div className="flex items-center gap-2">
            <Checkbox
              id="store-key"
              checked={storeKey}
              onCheckedChange={(v) => setStoreKey(v === true)}
            />
            <Label htmlFor="store-key" className="text-sm font-normal">
              Store this key in the encrypted secrets vault for future maintenance tasks
            </Label>
          </div>
          <div>
            <Button onClick={runSetup} disabled={running}>
              {running ? "Provisioning…" : "Run setup"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {result && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Provisioning report</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="grid gap-2">
                {result.steps.map((step) => (
                  <li key={step.name} className="flex items-center justify-between gap-3 text-sm">
                    <span>{step.name}</span>
                    <span className="flex items-center gap-2">
                      {step.detail && (
                        <span className="max-w-72 truncate text-xs text-muted-foreground" title={step.detail}>
                          {step.detail}
                        </span>
                      )}
                      <Badge variant={STEP_VARIANT[step.status]}>{step.status}</Badge>
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Environment template</CardTitle>
              <CardDescription>
                Paste into .env.local for development and into your hosting provider&apos;s
                environment settings for production, then redeploy.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3">
              <pre className="max-h-72 overflow-auto rounded-lg border bg-muted p-4 text-xs">
                {result.envTemplate}
              </pre>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={downloadEnv}>
                  Download .env template
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    navigator.clipboard.writeText(result.envTemplate)
                    toast.success("Copied to clipboard")
                  }}
                >
                  Copy
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Manual steps checklist</CardTitle>
              <CardDescription>
                These steps can&apos;t be automated via the API — work through them in order.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ol className="grid list-decimal gap-2 pl-4 text-sm">
                {result.checklist.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
