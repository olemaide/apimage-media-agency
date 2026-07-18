import type { Metadata } from "next"
import { LegalPage } from "@/components/legal/legal-page"
import { getSettings } from "@/lib/settings-server"

export async function generateMetadata(): Promise<Metadata> {
  const { branding } = await getSettings()
  return { title: `Terms & Conditions — ${branding.siteName || "Acme Studio"}` }
}

export default function TermsPage() {
  return <LegalPage slug="terms" />
}
