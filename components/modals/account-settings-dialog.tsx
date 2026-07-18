"use client"

import * as React from "react"
import Link from "next/link"
import {
  account,
  databases,
  DB,
  Collections,
  ID,
  Permission,
  Role,
  Query,
} from "@/lib/appwrite"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Skeleton } from "@/components/ui/skeleton"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Loading03Icon,
  InvoiceIcon,
  ArrowRight01Icon,
  Download04Icon,
  Delete02Icon,
} from "@hugeicons/core-free-icons"

/** Downloads a JSON export of the user's data. Throws on failure. */
async function downloadDataExport() {
  const jwt = await account.createJWT()
  const res = await fetch("/api/account/export", { headers: { "x-appwrite-jwt": jwt.jwt } })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || "Export failed")
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `account-data-export-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

type SettingsUser = { id: string; name: string; email: string }

type InvoiceItem = {
  invoiceUrl: string
  label: string
  invoiceId: string
  submissionId: string
  createdAt: string
}

type Prefs = {
  $id: string
  emailMarketing: boolean
  projectNotifications: boolean
}

export function AccountSettingsDialog({
  open,
  onOpenChange,
  user,
  onUserUpdate,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: SettingsUser
  onUserUpdate?: (next: { name: string; email: string }) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl" showCloseButton>
        <DialogHeader>
          <DialogTitle>Account settings</DialogTitle>
          <DialogDescription>
            Manage your profile, invoices, and notification preferences.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="account" className="mt-2">
          <TabsList className="w-full">
            <TabsTrigger value="account">Account</TabsTrigger>
            <TabsTrigger value="invoices">Invoices</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
          </TabsList>

          <TabsContent value="account" className="mt-4">
            <AccountTab user={user} onUserUpdate={onUserUpdate} />
          </TabsContent>

          <TabsContent value="invoices" className="mt-4">
            <InvoicesTab open={open} />
          </TabsContent>

          <TabsContent value="notifications" className="mt-4">
            <NotificationsTab userId={user.id} open={open} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}

/* ------------------------------------------------------------------ Account */

function StatusText({ state }: { state: { type: "ok" | "err"; msg: string } | null }) {
  if (!state) return null
  return (
    <p className={`text-xs ${state.type === "ok" ? "text-green-600" : "text-destructive"}`}>
      {state.msg}
    </p>
  )
}

function AccountTab({
  user,
  onUserUpdate,
}: {
  user: SettingsUser
  onUserUpdate?: (next: { name: string; email: string }) => void
}) {
  const [name, setName] = React.useState(user.name)
  const [email, setEmail] = React.useState(user.email)
  const [emailPassword, setEmailPassword] = React.useState("")
  const [newPassword, setNewPassword] = React.useState("")
  const [oldPassword, setOldPassword] = React.useState("")

  const [savingName, setSavingName] = React.useState(false)
  const [savingEmail, setSavingEmail] = React.useState(false)
  const [savingPassword, setSavingPassword] = React.useState(false)

  const [nameStatus, setNameStatus] = React.useState<{ type: "ok" | "err"; msg: string } | null>(null)
  const [emailStatus, setEmailStatus] = React.useState<{ type: "ok" | "err"; msg: string } | null>(null)
  const [passwordStatus, setPasswordStatus] = React.useState<{ type: "ok" | "err"; msg: string } | null>(null)

  const saveName = async () => {
    if (!name.trim() || name === user.name) return
    setSavingName(true)
    setNameStatus(null)
    try {
      await account.updateName({ name: name.trim() })
      onUserUpdate?.({ name: name.trim(), email })
      setNameStatus({ type: "ok", msg: "Name updated." })
    } catch (err) {
      setNameStatus({ type: "err", msg: err instanceof Error ? err.message : "Could not update name." })
    } finally {
      setSavingName(false)
    }
  }

  const saveEmail = async () => {
    if (!email.trim() || !emailPassword) return
    setSavingEmail(true)
    setEmailStatus(null)
    try {
      await account.updateEmail({ email: email.trim(), password: emailPassword })
      onUserUpdate?.({ name, email: email.trim() })
      setEmailPassword("")
      setEmailStatus({ type: "ok", msg: "Email updated." })
    } catch (err) {
      setEmailStatus({ type: "err", msg: err instanceof Error ? err.message : "Could not update email." })
    } finally {
      setSavingEmail(false)
    }
  }

  const savePassword = async () => {
    if (newPassword.length < 8) {
      setPasswordStatus({ type: "err", msg: "Password must be at least 8 characters." })
      return
    }
    setSavingPassword(true)
    setPasswordStatus(null)
    try {
      // oldPassword is optional — users who signed up via Google have no
      // existing password and are setting one for the first time.
      await account.updatePassword(
        oldPassword ? { password: newPassword, oldPassword } : { password: newPassword }
      )
      setNewPassword("")
      setOldPassword("")
      setPasswordStatus({ type: "ok", msg: "Password updated." })
    } catch (err) {
      setPasswordStatus({ type: "err", msg: err instanceof Error ? err.message : "Could not update password." })
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Name */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="settings-name">Full name</Label>
        <div className="flex gap-2">
          <Input
            id="settings-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="bg-background"
          />
          <Button onClick={saveName} disabled={savingName || !name.trim() || name === user.name}>
            {savingName ? <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-4 animate-spin" /> : "Save"}
          </Button>
        </div>
        <StatusText state={nameStatus} />
      </div>

      {/* Email */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="settings-email">Email</Label>
        <Input
          id="settings-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="bg-background"
        />
        <div className="flex gap-2">
          <Input
            type="password"
            placeholder="Current password"
            value={emailPassword}
            onChange={(e) => setEmailPassword(e.target.value)}
            className="bg-background"
            autoComplete="current-password"
          />
          <Button onClick={saveEmail} disabled={savingEmail || !email.trim() || email === user.email || !emailPassword}>
            {savingEmail ? <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-4 animate-spin" /> : "Save"}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">Changing your email requires your current password.</p>
        <StatusText state={emailStatus} />
      </div>

      {/* Password */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="settings-new-password">Password</Label>
        <Input
          id="settings-new-password"
          type="password"
          placeholder="New password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="bg-background"
          autoComplete="new-password"
        />
        <div className="flex gap-2">
          <Input
            type="password"
            placeholder="Current password (leave blank if signed up with Google)"
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
            className="bg-background"
            autoComplete="current-password"
          />
          <Button onClick={savePassword} disabled={savingPassword || newPassword.length < 8}>
            {savingPassword ? <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-4 animate-spin" /> : "Save"}
          </Button>
        </div>
        <StatusText state={passwordStatus} />
      </div>

      {/* Data & account */}
      <DangerZone />
    </div>
  )
}

/* -------------------------------------------------------------- Danger zone */

function DangerZone() {
  const [exporting, setExporting] = React.useState(false)
  const [deleting, setDeleting] = React.useState(false)
  const [status, setStatus] = React.useState<{ type: "ok" | "err"; msg: string } | null>(null)

  const exportData = async () => {
    setExporting(true)
    setStatus(null)
    try {
      await downloadDataExport()
      setStatus({ type: "ok", msg: "Your data export has been downloaded." })
    } catch (err) {
      setStatus({ type: "err", msg: err instanceof Error ? err.message : "Could not export your data." })
    } finally {
      setExporting(false)
    }
  }

  const deleteAccount = async () => {
    setDeleting(true)
    setStatus(null)
    try {
      // Always hand the user their data before it's gone.
      await downloadDataExport().catch(() => {})
      const jwt = await account.createJWT()
      const res = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "x-appwrite-jwt": jwt.jwt },
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || "Could not delete your account.")
      }
      // The account is gone — clear any local session and leave the app.
      await account.deleteSession("current").catch(() => {})
      window.location.href = "/"
    } catch (err) {
      setStatus({ type: "err", msg: err instanceof Error ? err.message : "Could not delete your account." })
      setDeleting(false)
    }
  }

  return (
    <div className="mt-2 flex flex-col gap-3 rounded-lg border border-destructive/30 p-4">
      <div>
        <p className="text-sm font-medium">Data &amp; account</p>
        <p className="text-xs text-muted-foreground">
          Download a copy of your data, or permanently delete your account.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={exportData} disabled={exporting || deleting} className="gap-2">
          {exporting ? (
            <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-4 animate-spin" />
          ) : (
            <HugeiconsIcon icon={Download04Icon} strokeWidth={2} className="size-4" />
          )}
          Export my data
        </Button>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" size="sm" disabled={deleting} className="gap-2">
              {deleting ? (
                <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-4 animate-spin" />
              ) : (
                <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} className="size-4" />
              )}
              Delete account
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account?</AlertDialogTitle>
              <AlertDialogDescription>
                This permanently deletes your account, projects, messages, and uploaded files.
                A copy of your data will be downloaded automatically before deletion. This action
                cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={deleteAccount}
                className="bg-destructive text-white hover:bg-destructive/90"
              >
                Download &amp; delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <StatusText state={status} />
    </div>
  )
}

/* ----------------------------------------------------------------- Invoices */

function InvoicesTab({ open }: { open: boolean }) {
  const [invoices, setInvoices] = React.useState<InvoiceItem[] | null>(null)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!open || invoices !== null) return
    let cancelled = false
    ;(async () => {
      try {
        const jwt = await account.createJWT()
        const res = await fetch("/api/invoices", {
          headers: { "x-appwrite-jwt": jwt.jwt },
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error)
        if (!cancelled) setInvoices(data.invoices as InvoiceItem[])
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load invoices.")
          setInvoices([])
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [open, invoices])

  if (invoices === null) {
    return (
      <div className="flex flex-col gap-2">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
    )
  }

  if (error && invoices.length === 0) {
    return <p className="py-8 text-center text-sm text-destructive">{error}</p>
  }

  if (invoices.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-10 text-center">
        <HugeiconsIcon icon={InvoiceIcon} strokeWidth={1.5} className="size-8 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">No invoices yet.</p>
        <p className="text-xs text-muted-foreground">Invoices appear here once you place an order.</p>
      </div>
    )
  }

  return (
    <div className="flex max-h-[50vh] flex-col gap-2 overflow-y-auto overflow-x-hidden">
      {invoices.map((inv) => (
        <div
          key={inv.invoiceId}
          className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{inv.label || `Invoice ${inv.invoiceId}`}</p>
            <p className="truncate text-xs text-muted-foreground">
              {new Date(inv.createdAt).toLocaleDateString()} · Project {inv.submissionId.slice(0, 8)}…
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button variant="outline" size="sm" asChild className="flex-1 gap-2 sm:flex-none">
              <a href={inv.invoiceUrl} target="_blank" rel="noopener noreferrer">
                <HugeiconsIcon icon={Download04Icon} strokeWidth={2} className="size-4" />
                Invoice
              </a>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link href={`/dashboard/projects/${inv.submissionId}`}>
                <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-4" />
                <span className="sm:hidden">Open project</span>
              </Link>
            </Button>
          </div>
        </div>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------ Notifications */

function NotificationsTab({ userId, open }: { userId: string; open: boolean }) {
  const [prefs, setPrefs] = React.useState<Prefs | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [saving, setSaving] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!open || prefs !== null) return
    let cancelled = false
    ;(async () => {
      try {
        const res = await databases.listDocuments(DB, Collections.notificationPrefs, [
          Query.equal("userId", userId),
          Query.limit(1),
        ])
        if (cancelled) return
        const existing = res.documents[0] as unknown as Prefs | undefined
        if (existing) {
          setPrefs(existing)
        } else {
          // Create the row with defaults so consent is stored from first visit.
          // Project notifications default ON, marketing OFF.
          const created = await databases.createDocument(
            DB,
            Collections.notificationPrefs,
            ID.unique(),
            { userId, emailMarketing: false, projectNotifications: true },
            [
              Permission.read(Role.user(userId)),
              Permission.update(Role.user(userId)),
              Permission.delete(Role.user(userId)),
            ]
          )
          if (!cancelled) setPrefs(created as unknown as Prefs)
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load preferences.")
      }
    })()
    return () => {
      cancelled = true
    }
  }, [open, prefs, userId])

  const toggle = async (key: "emailMarketing" | "projectNotifications", value: boolean) => {
    if (!prefs) return
    const previous = prefs
    setPrefs({ ...prefs, [key]: value })
    setSaving(key)
    setError(null)
    try {
      await databases.updateDocument(DB, Collections.notificationPrefs, prefs.$id, { [key]: value })
    } catch (err) {
      setPrefs(previous) // revert on failure
      setError(err instanceof Error ? err.message : "Could not save preference.")
    } finally {
      setSaving(null)
    }
  }

  if (prefs === null && !error) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <Row
        title="Project notifications"
        description="Emails about your orders — status changes, deliveries, and replies."
        checked={prefs?.projectNotifications ?? true}
        busy={saving === "projectNotifications"}
        onCheckedChange={(v) => toggle("projectNotifications", v)}
      />
      <Row
        title="Marketing emails"
        description="Occasional product news, tips, and special offers."
        checked={prefs?.emailMarketing ?? false}
        busy={saving === "emailMarketing"}
        onCheckedChange={(v) => toggle("emailMarketing", v)}
      />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}

function Row({
  title,
  description,
  checked,
  busy,
  onCheckedChange,
}: {
  title: string
  description: string
  checked: boolean
  busy: boolean
  onCheckedChange: (value: boolean) => void
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-lg border p-4">
      <div className="space-y-0.5">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <div className="flex items-center gap-2 pt-0.5">
        {busy && <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-4 animate-spin text-muted-foreground" />}
        <Switch checked={checked} onCheckedChange={onCheckedChange} disabled={busy} />
      </div>
    </div>
  )
}
