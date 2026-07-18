import * as React from "react"
import type { Metadata } from "next"
import { Geist, Geist_Mono, Inter } from "next/font/google"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { SettingsProvider } from "@/components/settings-provider"
import { TooltipProvider } from "@/components/ui/tooltip"
import { getSettings } from "@/lib/settings-server"
import { Buckets } from "@/lib/appwrite-server"
import { storageFileUrl } from "@/lib/settings-types"
import { cn } from "@/lib/utils"

// Re-render statically generated pages at most every 60s so settings changes
// made in Admin → Settings show up without a redeploy.
export const revalidate = 60

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings()
  const { branding } = settings
  const favicon = branding.faviconFileId
    ? storageFileUrl(Buckets.customerAssets, branding.faviconFileId)
    : "/placeholder-favicon.svg"
  return {
    title: branding.siteName || "Acme Studio",
    description: branding.tagline || "Product videos that sell.",
    icons: { icon: favicon },
  }
}

const geistHeading = Geist({subsets:['latin'],variable:'--font-heading'});

const inter = Inter({subsets:['latin'],variable:'--font-sans'})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const settings = await getSettings()
  const { branding } = settings

  // Brand overrides injected over globals.css tokens (empty = keep theme default)
  const brandVars = [
    branding.primaryColor && `--primary: ${branding.primaryColor};`,
    branding.primaryForegroundColor && `--primary-foreground: ${branding.primaryForegroundColor};`,
    branding.accentColor && `--accent: ${branding.accentColor};`,
    branding.radius && `--radius: ${branding.radius};`,
  ]
    .filter(Boolean)
    .join(" ")

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("antialiased", fontMono.variable, "font-sans", inter.variable, geistHeading.variable)}
    >
      <body>
        {brandVars ? <style>{`:root { ${brandVars} } .dark { ${brandVars} }`}</style> : null}
        <SettingsProvider initialSettings={settings}>
          <ThemeProvider>
            <TooltipProvider>{children}</TooltipProvider>
          </ThemeProvider>
        </SettingsProvider>
      </body>
    </html>
  )
}
