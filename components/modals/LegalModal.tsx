"use client"

import * as React from "react"
import { type ReactNode } from "react"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Input } from "@/components/ui/input"
import { HugeiconsIcon } from "@hugeicons/react"
import { Search01Icon, Cancel01Icon } from "@hugeicons/core-free-icons"
import { LEGAL_CONTENT, LegalBody, type LegalSlug } from "@/components/legal/legal-content"
import { useSettings } from "@/components/settings-provider"

interface LegalModalProps {
  slug: LegalSlug
  trigger: ReactNode
}

export function LegalModal({ slug, trigger }: LegalModalProps) {
  // Tenant overrides from Admin → Settings → Content; blank = built-in text
  const { settings } = useSettings()
  const override = settings.legal[slug]
  const title = override.title?.trim() || LEGAL_CONTENT[slug].title
  const body = override.body?.trim() || LEGAL_CONTENT[slug].body
  const [query, setQuery] = React.useState("")

  return (
    <Dialog onOpenChange={(open) => !open && setQuery("")}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-2xl" showCloseButton>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="relative">
          <HugeiconsIcon
            icon={Search01Icon}
            strokeWidth={2}
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${title.toLowerCase()}…`}
            className="pl-9 pr-9"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} className="size-4" />
            </button>
          )}
        </div>
        <ScrollArea className="max-h-[60vh] pr-4">
          <LegalBody body={body} query={query} />
        </ScrollArea>
        <DialogFooter showCloseButton />
      </DialogContent>
    </Dialog>
  )
}
