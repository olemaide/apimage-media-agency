"use client"

import { useState } from "react"
import { useSettings } from "@/components/settings-provider"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { HugeiconsIcon } from "@hugeicons/react"
import { Spinner } from "@/components/ui/spinner"
import { Mail01Icon, SmartPhone01Icon } from "@hugeicons/core-free-icons"

export function Contact() {
  // Contact details from Admin → Settings → Content → Footer; hidden when unset
  const { settings } = useSettings()
  const contactEmail = settings.content.footer.contactEmail?.trim()
  const contactPhone = settings.content.footer.contactPhone?.trim()
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setTimeout(() => {
      setLoading(false)
      setSent(true)
    }, 1500)
  }

  return (
    <section id="contact" className="bg-muted/30 px-6 py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mb-16 text-center">
          <p className="mb-3 text-sm font-medium tracking-widest text-muted-foreground uppercase">
            Get in Touch
          </p>
          <h2 className="font-heading text-4xl font-semibold text-foreground md:text-5xl">
            Start Your Project
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            Tell us about your project and we&apos;ll get back to you within one
            business day.
          </p>
        </div>

        <div className="mx-auto max-w-lg">
          <Card>
            <CardHeader>
              <CardTitle>Send Us a Message</CardTitle>
              <CardDescription>
                Fill in the form and we&apos;ll be in touch shortly.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {sent ? (
                <div className="py-8 text-center">
                  <p className="text-base font-medium text-foreground">
                    Message sent!
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    We&apos;ll get back to you within one business day.
                  </p>
                </div>
              ) : (
                <form id="contact-form" onSubmit={handleSubmit}>
                  <FieldGroup className="gap-4">
                    <Field orientation="vertical">
                      <FieldLabel>Name</FieldLabel>
                      <Input placeholder="Your name" required />
                    </Field>
                    <Field orientation="vertical">
                      <FieldLabel>Email</FieldLabel>
                      <Input
                        type="email"
                        placeholder="you@example.com"
                        required
                      />
                    </Field>
                    <Field orientation="vertical">
                      <FieldLabel>Message</FieldLabel>
                      <Textarea
                        placeholder="Tell us about your project..."
                        rows={4}
                        required
                      />
                    </Field>
                  </FieldGroup>
                </form>
              )}
            </CardContent>
            {!sent && (
              <CardFooter>
                <Button
                  type="submit"
                  form="contact-form"
                  disabled={loading}
                  className="w-full"
                >
                  {loading ? (
                    <>
                      <Spinner className="size-3.5" />
                      Sending…
                    </>
                  ) : (
                    "Send Message"
                  )}
                </Button>
              </CardFooter>
            )}
          </Card>

          {/* Fallback contacts — configured in Admin → Settings → Content → Footer */}
          <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            {contactEmail && (
              <a
                href={`mailto:${contactEmail}`}
                className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                <HugeiconsIcon icon={Mail01Icon} strokeWidth={2} className="size-4" />
                {contactEmail}
              </a>
            )}
            {contactEmail && contactPhone && (
              <span className="hidden text-muted-foreground/40 sm:block">·</span>
            )}
            {contactPhone && (
              <a
                href={`tel:${contactPhone.replace(/[^+\d]/g, "")}`}
                className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                <HugeiconsIcon icon={SmartPhone01Icon} strokeWidth={2} className="size-4" />
                {contactPhone}
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
