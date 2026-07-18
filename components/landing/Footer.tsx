import { Button } from "@/components/ui/button"
import { getSettings } from "@/lib/settings-server"

export async function Footer() {
  const settings = await getSettings()
  const siteName = settings.branding.siteName || "Acme Studio"
  const copyright =
    settings.content.footer.copyright?.trim() ||
    `© ${new Date().getFullYear()} ${siteName}. All rights reserved.`
  const contactEmail = settings.content.footer.contactEmail?.trim()

  return (
    <footer className="border-t border-border bg-muted/30">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-6 sm:flex-row">
        <p className="text-xs text-muted-foreground">{copyright}</p>

        <div className="flex items-center gap-4">
          {contactEmail && (
            <Button asChild variant="link" className="h-auto p-0 text-xs text-muted-foreground hover:text-foreground">
              <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
            </Button>
          )}
          <Button asChild variant="link" className="h-auto p-0 text-xs text-muted-foreground hover:text-foreground">
            <a href="/terms">Terms & Conditions</a>
          </Button>
          <Button asChild variant="link" className="h-auto p-0 text-xs text-muted-foreground hover:text-foreground">
            <a href="/privacy">Privacy Policy</a>
          </Button>
          <Button asChild variant="link" className="h-auto p-0 text-xs text-muted-foreground hover:text-foreground">
            <a href="/imprint">Imprint</a>
          </Button>
        </div>
      </div>
    </footer>
  )
}
