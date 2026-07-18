"use client"

import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { useSettings } from "@/components/settings-provider"
import { mergeSettings, type AppSettings, type DeepPartial } from "@/lib/settings-types"
import { adminFetch, type SecretStatus } from "./shared"
import { BrandingTab } from "./tab-branding"
import { ContentTab } from "./tab-content"
import { PaymentsTab } from "./tab-payments"
import { AutoGenTab } from "./tab-autogen"
import { AuthTab } from "./tab-auth"
import { SetupTab } from "./tab-setup"

/**
 * Administration Center as a dialog — opened from the admin sidebar.
 * Loads settings + masked secret status when opened; a single Save button
 * persists both and refreshes the app-wide settings context.
 */
export function AdminSettingsDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { refresh } = useSettings()
  const [draft, setDraft] = React.useState<AppSettings | null>(null)
  const [secretStatus, setSecretStatus] = React.useState<SecretStatus>({})
  const [secretInputs, setSecretInputs] = React.useState<Record<string, string>>({})
  const [dirty, setDirty] = React.useState(false)
  const [saving, setSaving] = React.useState(false)

  // (Re)load fresh state every time the dialog opens
  React.useEffect(() => {
    if (!open) return
    let cancelled = false
    Promise.all([adminFetch("/api/admin/settings"), adminFetch("/api/admin/secrets")])
      .then(([settingsRes, secretsRes]) => {
        if (cancelled) return
        setDraft(settingsRes.settings as AppSettings)
        setSecretStatus(secretsRes.status as SecretStatus)
        setSecretInputs({})
        setDirty(false)
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : "Failed to load settings"))
    return () => {
      cancelled = true
    }
  }, [open])

  const patch = React.useCallback((p: DeepPartial<AppSettings>) => {
    setDraft((prev) => (prev ? mergeSettings(prev, p) : prev))
    setDirty(true)
  }, [])

  const setSecretInput = React.useCallback((key: string, value: string) => {
    setSecretInputs((prev) => ({ ...prev, [key]: value }))
    setDirty(true)
  }, [])

  const save = async () => {
    if (!draft) return
    setSaving(true)
    try {
      await adminFetch("/api/admin/settings", {
        method: "PUT",
        body: JSON.stringify(draft),
      })
      const changedSecrets = Object.fromEntries(
        Object.entries(secretInputs).filter(([, v]) => v.trim().length > 0)
      )
      if (Object.keys(changedSecrets).length > 0) {
        const res = await adminFetch("/api/admin/secrets", {
          method: "PUT",
          body: JSON.stringify(changedSecrets),
        })
        setSecretStatus(res.status as SecretStatus)
        setSecretInputs({})
      }
      setDirty(false)
      await refresh()
      toast.success("Settings saved")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed")
    } finally {
      setSaving(false)
    }
  }

  const handleOpenChange = (next: boolean) => {
    if (!next && dirty && !confirm("You have unsaved changes. Close anyway?")) return
    onOpenChange(next)
  }

  const tabProps = draft
    ? { draft, patch, secretStatus, secretInputs, setSecretInput }
    : null

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 p-0 sm:max-w-4xl" showCloseButton>
        <DialogHeader className="flex-row items-center justify-between space-y-0 border-b px-6 py-4 pr-14">
          <div>
            <DialogTitle>Administration Center</DialogTitle>
            <DialogDescription className="mt-1">
              Branding, content, payments, AI generation and setup for this deployment.
            </DialogDescription>
          </div>
          <Button onClick={save} disabled={!dirty || saving || !draft} size="sm">
            {saving ? "Saving…" : dirty ? "Save changes" : "Saved"}
          </Button>
        </DialogHeader>

        {!tabProps ? (
          <p className="p-10 text-center text-sm text-muted-foreground">Loading settings…</p>
        ) : (
          <Tabs defaultValue="branding" className="flex min-h-0 flex-1 flex-col">
            <div className="border-b px-6 pt-3">
              <TabsList className="flex h-auto w-full flex-wrap justify-start">
                <TabsTrigger value="branding">Branding</TabsTrigger>
                <TabsTrigger value="content">Content</TabsTrigger>
                <TabsTrigger value="payments">Payments</TabsTrigger>
                <TabsTrigger value="autogen">AI Auto-Generation</TabsTrigger>
                <TabsTrigger value="auth">Auth</TabsTrigger>
                <TabsTrigger value="setup">Appwrite Setup</TabsTrigger>
              </TabsList>
            </div>
            <ScrollArea className="min-h-0 flex-1">
              <div className="px-6 py-5">
                <TabsContent value="branding" className="mt-0">
                  <BrandingTab {...tabProps} />
                </TabsContent>
                <TabsContent value="content" className="mt-0">
                  <ContentTab {...tabProps} />
                </TabsContent>
                <TabsContent value="payments" className="mt-0">
                  <PaymentsTab {...tabProps} />
                </TabsContent>
                <TabsContent value="autogen" className="mt-0">
                  <AutoGenTab {...tabProps} />
                </TabsContent>
                <TabsContent value="auth" className="mt-0">
                  <AuthTab {...tabProps} />
                </TabsContent>
                <TabsContent value="setup" className="mt-0">
                  <SetupTab />
                </TabsContent>
              </div>
            </ScrollArea>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  )
}
