"use client"

import * as React from "react"
import { storage, Buckets, ID, Permission, Role } from "@/lib/appwrite"
import { storageFileUrl } from "@/lib/settings-types"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { TextField, FieldRow, type TabProps } from "./shared"

function BrandFileUpload({
  label,
  description,
  fileId,
  onUploaded,
  accept,
  previewSize = 48,
}: {
  label: string
  description: string
  fileId: string
  onUploaded: (fileId: string) => void
  accept: string
  previewSize?: number
}) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [busy, setBusy] = React.useState(false)
  const url = fileId ? storageFileUrl(Buckets.customerAssets, fileId) : ""

  const handleFile = async (file: File | undefined) => {
    if (!file) return
    if (file.size > 4 * 1024 * 1024) {
      toast.error("Branding files must be under 4 MB")
      return
    }
    setBusy(true)
    try {
      // Publicly readable — branding must render for logged-out visitors
      const created = await storage.createFile(Buckets.customerAssets, ID.unique(), file, [
        Permission.read(Role.any()),
      ])
      onUploaded(created.$id)
      toast.success(`${label} uploaded — remember to save`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed")
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  return (
    <FieldRow label={label} description={description}>
      <div className="flex items-center gap-3">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element -- remote Appwrite URL, unconfigured domain
          <img
            src={url}
            alt={label}
            width={previewSize}
            height={previewSize}
            className="rounded-md border bg-muted object-contain p-1"
            style={{ width: previewSize, height: previewSize }}
          />
        ) : (
          <div
            className="flex items-center justify-center rounded-md border border-dashed text-[10px] text-muted-foreground"
            style={{ width: previewSize, height: previewSize }}
          >
            none
          </div>
        )}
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
        {fileId && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onUploaded("")}>
            Reset to default
          </Button>
        )}
      </div>
    </FieldRow>
  )
}

export function BrandingTab({ draft, patch }: TabProps) {
  const b = draft.branding
  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Identity</CardTitle>
          <CardDescription>
            Agency name and tagline used across the site, metadata, and dashboard.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Site / agency name"
            value={b.siteName}
            placeholder="Acme Studio"
            onChange={(v) => patch({ branding: { siteName: v } })}
          />
          <TextField
            label="Tagline"
            value={b.tagline}
            placeholder="Product videos that sell."
            onChange={(v) => patch({ branding: { tagline: v } })}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Logo & favicon</CardTitle>
          <CardDescription>
            Uploaded files replace the default text wordmark everywhere (navbar, sidebars,
            auth pages, browser tab).
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 sm:grid-cols-3">
          <BrandFileUpload
            label="Logo (wide)"
            description="Shown in the navbar and sidebars. SVG/PNG/WebP."
            accept="image/*"
            fileId={b.logoFileId}
            onUploaded={(id) => patch({ branding: { logoFileId: id } })}
          />
          <BrandFileUpload
            label="Icon (square)"
            description="Compact logo for collapsed sidebars."
            accept="image/*"
            fileId={b.iconFileId}
            onUploaded={(id) => patch({ branding: { iconFileId: id } })}
          />
          <BrandFileUpload
            label="Favicon"
            description="Browser tab icon. SVG/PNG, square."
            accept="image/*"
            fileId={b.faviconFileId}
            onUploaded={(id) => patch({ branding: { faviconFileId: id } })}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Theme</CardTitle>
          <CardDescription>
            CSS color overrides applied on top of the default theme. Accepts any CSS color
            (hex, oklch, hsl). Leave blank to keep the default look.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Primary color"
            value={b.primaryColor}
            placeholder="e.g. #4f46e5 or oklch(0.6 0.2 280)"
            onChange={(v) => patch({ branding: { primaryColor: v } })}
          />
          <TextField
            label="Primary foreground"
            value={b.primaryForegroundColor}
            placeholder="Text color on primary, e.g. #ffffff"
            onChange={(v) => patch({ branding: { primaryForegroundColor: v } })}
          />
          <TextField
            label="Accent color"
            value={b.accentColor}
            placeholder="e.g. #e8ff4f"
            onChange={(v) => patch({ branding: { accentColor: v } })}
          />
          <TextField
            label="Corner radius"
            value={b.radius}
            placeholder="e.g. 0.875rem"
            onChange={(v) => patch({ branding: { radius: v } })}
          />
        </CardContent>
      </Card>
    </div>
  )
}
