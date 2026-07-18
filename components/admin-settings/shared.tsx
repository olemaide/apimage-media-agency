"use client"

import * as React from "react"
import { account, storage, Buckets, ID, Permission, Role } from "@/lib/appwrite"
import { storageFileUrl } from "@/lib/settings-types"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { AppSettings, DeepPartial } from "@/lib/settings-types"

/** Deep-partial patch applied over the current draft (see mergeSettings). */
export type PatchFn = (patch: DeepPartial<AppSettings>) => void

export type SecretStatus = Record<string, { configured: boolean; hint: string }>

export type TabProps = {
  draft: AppSettings
  patch: PatchFn
  secretStatus: SecretStatus
  secretInputs: Record<string, string>
  setSecretInput: (key: string, value: string) => void
}

/** Authenticated fetch against the admin API (JWT header pattern). */
export async function adminFetch(path: string, init?: RequestInit) {
  const jwt = await account.createJWT()
  const res = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "x-appwrite-jwt": jwt.jwt,
      ...(init?.headers || {}),
    },
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error || `Request failed (${res.status})`)
  return body
}

export function FieldRow({
  label,
  description,
  children,
  htmlFor,
}: {
  label: string
  description?: string
  children: React.ReactNode
  htmlFor?: string
}) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {description && <p className="text-xs text-muted-foreground">{description}</p>}
    </div>
  )
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  description,
  type = "text",
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  description?: string
  type?: string
}) {
  const id = React.useId()
  return (
    <FieldRow label={label} description={description} htmlFor={id}>
      <Input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </FieldRow>
  )
}

export function TextAreaField({
  label,
  value,
  onChange,
  placeholder,
  description,
  rows = 4,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  description?: string
  rows?: number
}) {
  const id = React.useId()
  return (
    <FieldRow label={label} description={description} htmlFor={id}>
      <Textarea
        id={id}
        value={value}
        placeholder={placeholder}
        rows={rows}
        onChange={(e) => onChange(e.target.value)}
      />
    </FieldRow>
  )
}

export function SwitchField({
  label,
  description,
  checked,
  onCheckedChange,
}: {
  label: string
  description?: string
  checked: boolean
  onCheckedChange: (v: boolean) => void
}) {
  const id = React.useId()
  return (
    <div className="flex items-start justify-between gap-4 rounded-lg border p-4">
      <div className="grid gap-0.5">
        <Label htmlFor={id}>{label}</Label>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  )
}

export function SelectField({
  label,
  value,
  onChange,
  options,
  description,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  options: { value: string; label: string }[]
  description?: string
}) {
  return (
    <FieldRow label={label} description={description}>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FieldRow>
  )
}

/**
 * Media field: a URL input with an Upload button. Uploaded files go to
 * Appwrite Storage with public read (they must render for logged-out
 * visitors) and the resulting URL is written into the field. Existing
 * public paths ("/gravitas.mov") or external URLs can be typed directly.
 */
export function MediaUploadField({
  label,
  value,
  onChange,
  accept,
  placeholder,
  description,
  maxSizeMB = 100,
}: {
  label: string
  value: string
  onChange: (url: string) => void
  /** e.g. "image/*" or "video/*" */
  accept: string
  placeholder?: string
  description?: string
  maxSizeMB?: number
}) {
  const id = React.useId()
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [busy, setBusy] = React.useState(false)
  const isImage = accept.startsWith("image")

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    if (file.size > maxSizeMB * 1024 * 1024) {
      toast.error(`File must be under ${maxSizeMB} MB`)
      return
    }
    setBusy(true)
    try {
      const created = await storage.createFile(Buckets.customerAssets, ID.unique(), file, [
        Permission.read(Role.any()),
      ])
      onChange(storageFileUrl(Buckets.customerAssets, created.$id))
      toast.success(`${label} uploaded — remember to save`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed")
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  return (
    <FieldRow label={label} description={description} htmlFor={id}>
      <div className="flex items-center gap-2">
        {isImage && value.trim() && (
          // eslint-disable-next-line @next/next/no-img-element -- runtime-configured URL
          <img
            src={value}
            alt={label}
            className="size-9 shrink-0 rounded-md border bg-muted object-contain p-0.5"
          />
        )}
        <Input
          id={id}
          value={value}
          placeholder={placeholder || "https://… or /file-in-public"}
          onChange={(e) => onChange(e.target.value)}
        />
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          {busy ? "Uploading…" : "Upload"}
        </Button>
        {value.trim() && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange("")}>
            Reset
          </Button>
        )}
      </div>
    </FieldRow>
  )
}

/**
 * Secret input: never shows the stored value. Placeholder shows a masked hint
 * when configured; leaving it empty keeps the existing secret.
 */
export function SecretField({
  label,
  secretKey,
  description,
  placeholder,
  status,
  inputs,
  setInput,
}: {
  label: string
  secretKey: string
  description?: string
  placeholder?: string
  status: SecretStatus
  inputs: Record<string, string>
  setInput: (key: string, value: string) => void
}) {
  const id = React.useId()
  const info = status[secretKey]
  const configured = info?.configured
  return (
    <FieldRow
      label={label}
      description={
        description ||
        (configured ? "Configured — enter a new value to replace it." : "Not configured yet.")
      }
      htmlFor={id}
    >
      <Input
        id={id}
        type="password"
        autoComplete="off"
        value={inputs[secretKey] ?? ""}
        placeholder={configured ? `Saved (${info?.hint || "••••"}) — leave blank to keep` : placeholder}
        onChange={(e) => setInput(secretKey, e.target.value)}
      />
    </FieldRow>
  )
}
