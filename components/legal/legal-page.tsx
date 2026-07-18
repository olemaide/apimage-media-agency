import Link from "next/link"
import { Navbar } from "@/components/landing/Navbar"
import { Footer } from "@/components/landing/Footer"
import { LEGAL_CONTENT, LegalBody, type LegalSlug } from "@/components/legal/legal-content"
import { getSettings } from "@/lib/settings-server"

/**
 * Full-page rendering of a legal document, used by the /terms, /privacy and
 * /imprint routes. Text can be overridden per tenant in Admin → Settings →
 * Content; blank overrides fall back to the built-in template text.
 */
export async function LegalPage({ slug }: { slug: LegalSlug }) {
  const settings = await getSettings()
  const override = settings.legal[slug]
  const fallback = LEGAL_CONTENT[slug]
  const title = override.title?.trim() || fallback.title
  const body = override.body?.trim() || fallback.body

  return (
    <div className="bg-background">
      <Navbar />
      <main className="mx-auto max-w-3xl px-6 py-24">
        <Link
          href="/"
          className="mb-8 inline-block text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          ← Back to home
        </Link>
        <h1 className="mb-8 font-heading text-3xl font-semibold text-foreground md:text-4xl">
          {title}
        </h1>
        <LegalBody body={body} size="lg" />
      </main>
      <Footer />
    </div>
  )
}
