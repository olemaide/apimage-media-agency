"use client"

import * as React from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { TextField, TextAreaField, MediaUploadField, type TabProps } from "./shared"
import type { SectionContent } from "@/lib/settings-types"

function SectionFields({
  section,
  value,
  onPatch,
}: {
  section: string
  value: Partial<SectionContent>
  onPatch: (patch: Partial<SectionContent>) => void
}) {
  return (
    <div className="grid gap-4">
      <TextField
        label="Title"
        value={value.title ?? ""}
        placeholder={`Default ${section} title`}
        onChange={(v) => onPatch({ title: v })}
      />
      <TextField
        label="Subtitle"
        value={value.subtitle ?? ""}
        placeholder={`Default ${section} subtitle`}
        onChange={(v) => onPatch({ subtitle: v })}
      />
      <TextAreaField
        label="Body"
        value={value.body ?? ""}
        placeholder={`Default ${section} text`}
        onChange={(v) => onPatch({ body: v })}
      />
    </div>
  )
}

export function ContentTab({ draft, patch }: TabProps) {
  const c = draft.content
  const l = draft.legal
  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Homepage</CardTitle>
          <CardDescription>
            Override the landing page copy and media. Empty fields keep the built-in defaults,
            so you only need to fill in what you want to change.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Accordion type="multiple" className="w-full">
            <AccordionItem value="hero">
              <AccordionTrigger>Hero</AccordionTrigger>
              <AccordionContent className="grid gap-4 px-1 pt-2">
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField
                    label="Title line 1"
                    value={c.hero.titleLine1 ?? ""}
                    placeholder="Get Product Videos"
                    onChange={(v) => patch({ content: { hero: { titleLine1: v } } })}
                  />
                  <TextField
                    label="Title line 2"
                    value={c.hero.titleLine2 ?? ""}
                    placeholder="That Sell"
                    onChange={(v) => patch({ content: { hero: { titleLine2: v } } })}
                  />
                  <TextField
                    label="Card headline"
                    value={c.hero.cardTitle ?? ""}
                    placeholder="Get +63% more sales."
                    onChange={(v) => patch({ content: { hero: { cardTitle: v } } })}
                  />
                  <TextField
                    label="CTA label"
                    value={c.hero.ctaLabel ?? ""}
                    placeholder="Buy Product Video"
                    onChange={(v) => patch({ content: { hero: { ctaLabel: v } } })}
                  />
                  <TextField
                    label="CTA link"
                    value={c.hero.ctaHref ?? ""}
                    placeholder="/signup"
                    onChange={(v) => patch({ content: { hero: { ctaHref: v } } })}
                  />
                </div>
                <MediaUploadField
                  label="Background video"
                  value={c.hero.videoUrl ?? ""}
                  accept="video/*"
                  placeholder="Default demo video"
                  description="Full-screen looping video behind the hero title."
                  onChange={(v) => patch({ content: { hero: { videoUrl: v } } })}
                />
                <TextAreaField
                  label="Card text"
                  value={c.hero.cardText ?? ""}
                  placeholder="Order your viral product video today. Watch the customers roll in."
                  rows={2}
                  onChange={(v) => patch({ content: { hero: { cardText: v } } })}
                />
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="clients">
              <AccordionTrigger>Client Logos</AccordionTrigger>
              <AccordionContent className="grid gap-4 px-1 pt-2">
                <TextField
                  label="Label"
                  value={c.clients.label ?? ""}
                  placeholder="Trusted by"
                  onChange={(v) => patch({ content: { clients: { label: v } } })}
                />
                <TextAreaField
                  label="Logos"
                  value={c.clients.logos ?? ""}
                  placeholder={"https://…/logo.svg | Client Name\n/logo-in-public.svg | Another Client"}
                  description="One logo per line: URL | Name. Leave empty to hide the whole strip. Upload files below to get URLs."
                  rows={4}
                  onChange={(v) => patch({ content: { clients: { logos: v } } })}
                />
                <MediaUploadField
                  label="Upload a logo"
                  value=""
                  accept="image/*"
                  placeholder="Uploads append a line to the list above"
                  onChange={(url) => {
                    if (!url) return
                    const current = c.clients.logos?.trim()
                    patch({
                      content: {
                        clients: { logos: `${current ? current + "\n" : ""}${url} | Client` },
                      },
                    })
                  }}
                />
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="about">
              <AccordionTrigger>About</AccordionTrigger>
              <AccordionContent className="grid gap-4 px-1 pt-2">
                <SectionFields
                  section="About"
                  value={c.about}
                  onPatch={(p) => patch({ content: { about: p } })}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <MediaUploadField
                    label="Photo 1 (top card)"
                    value={c.about.image1Url ?? ""}
                    accept="image/*"
                    placeholder="Default sample photo"
                    onChange={(v) => patch({ content: { about: { image1Url: v } } })}
                  />
                  <MediaUploadField
                    label="Photo 2 (bottom card)"
                    value={c.about.image2Url ?? ""}
                    accept="image/*"
                    placeholder="Default sample photo"
                    onChange={(v) => patch({ content: { about: { image2Url: v } } })}
                  />
                </div>
              </AccordionContent>
            </AccordionItem>

            {(
              [
                ["services", "Services"],
                ["faq", "FAQ"],
                ["keySellingPoint", "Key Selling Point"],
              ] as const
            ).map(([key, label]) => (
              <AccordionItem key={key} value={key}>
                <AccordionTrigger>{label}</AccordionTrigger>
                <AccordionContent className="px-1 pt-2">
                  <SectionFields
                    section={label}
                    value={c[key]}
                    onPatch={(p) => patch({ content: { [key]: p } })}
                  />
                </AccordionContent>
              </AccordionItem>
            ))}

            {(
              [
                ["portfolio", "Portfolio — Block 1"],
                ["portfolio2", "Portfolio — Block 2"],
              ] as const
            ).map(([key, label]) => (
              <AccordionItem key={key} value={key}>
                <AccordionTrigger>{label}</AccordionTrigger>
                <AccordionContent className="grid gap-4 px-1 pt-2">
                  <SectionFields
                    section={label}
                    value={c[key]}
                    onPatch={(p) => patch({ content: { [key]: p } })}
                  />
                  <MediaUploadField
                    label="Showcase video"
                    value={c[key].videoUrl ?? ""}
                    accept="video/*"
                    placeholder="Default demo video"
                    description="Scroll-scrubbed portrait video next to the text."
                    onChange={(v) => patch({ content: { [key]: { videoUrl: v } } })}
                  />
                </AccordionContent>
              </AccordionItem>
            ))}

            <AccordionItem value="footer">
              <AccordionTrigger>Footer / Contact</AccordionTrigger>
              <AccordionContent className="grid gap-4 px-1 pt-2 sm:grid-cols-2">
                <TextField
                  label="Contact email"
                  value={c.footer.contactEmail ?? ""}
                  placeholder="mail@example.com"
                  description="Shown in the footer, contact section and as the dashboard support address."
                  onChange={(v) => patch({ content: { footer: { contactEmail: v } } })}
                />
                <TextField
                  label="Contact phone"
                  value={c.footer.contactPhone ?? ""}
                  placeholder="+1 555 0100"
                  onChange={(v) => patch({ content: { footer: { contactPhone: v } } })}
                />
                <TextField
                  label="Copyright line"
                  value={c.footer.copyright ?? ""}
                  placeholder="© Acme Studio. All rights reserved."
                  onChange={(v) => patch({ content: { footer: { copyright: v } } })}
                />
                <TextAreaField
                  label="Address"
                  value={c.footer.addressLines ?? ""}
                  placeholder={"123 Example Street\n12345 Sample City"}
                  rows={2}
                  onChange={(v) => patch({ content: { footer: { addressLines: v } } })}
                />
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Legal pages</CardTitle>
          <CardDescription>
            Override Terms, Privacy Policy and Imprint. Supports the same markup as the
            built-in texts: «§ Heading» lines become sections, **bold**, and • bullets.
            Empty fields keep the built-in template text (Acme placeholders) — replace it
            with your own legal information before going live.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Accordion type="multiple" className="w-full">
            {(
              [
                ["terms", "Terms & Conditions"],
                ["privacy", "Privacy Policy"],
                ["imprint", "Imprint"],
              ] as const
            ).map(([key, label]) => (
              <AccordionItem key={key} value={key}>
                <AccordionTrigger>{label}</AccordionTrigger>
                <AccordionContent className="grid gap-4 px-1 pt-2">
                  <TextField
                    label="Title"
                    value={l[key].title ?? ""}
                    placeholder={label}
                    onChange={(v) => patch({ legal: { [key]: { title: v } } })}
                  />
                  <TextAreaField
                    label="Body"
                    value={l[key].body ?? ""}
                    placeholder="Leave blank to use the built-in template text."
                    rows={14}
                    onChange={(v) => patch({ legal: { [key]: { body: v } } })}
                  />
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>
    </div>
  )
}
