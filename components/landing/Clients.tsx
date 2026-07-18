import { Fragment } from "react"
import { getSettings } from "@/lib/settings-server"

/**
 * Client-logo strip. Logos come from Admin → Settings → Content → Clients
 * (one per line: "url | name"). White-label default: no logos configured →
 * the whole section is hidden, so fresh deployments never show another
 * agency's clients.
 */
export async function Clients() {
  const { content } = await getSettings()
  const label = content.clients.label?.trim() || "Trusted by"
  const logos = (content.clients.logos || "")
    .split("\n")
    .map((line) => {
      const [url, alt] = line.split("|").map((s) => s.trim())
      return url ? { url, alt: alt || "Client logo" } : null
    })
    .filter((l): l is { url: string; alt: string } => l !== null)

  if (logos.length === 0) return null

  return (
    <section className="border-b border-border/40 bg-background px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
          <span className="text-xs font-medium tracking-widest text-muted-foreground/50 uppercase">
            {label}
          </span>
          <span className="hidden h-3 w-px bg-border/60 sm:block" />
          <span className="flex flex-wrap items-center justify-center gap-x-6 gap-y-4 sm:gap-8">
            {logos.map((logo, i) => (
              <Fragment key={`${logo.url}-${i}`}>
                {i > 0 && <span className="hidden h-3 w-px bg-border/60 sm:block" />}
                {/* eslint-disable-next-line @next/next/no-img-element -- runtime-configured URLs */}
                <img
                  src={logo.url}
                  alt={logo.alt}
                  className="h-7 w-auto opacity-50 transition-opacity hover:opacity-100 sm:h-9 dark:invert"
                />
              </Fragment>
            ))}
          </span>
        </div>
      </div>
    </section>
  )
}
