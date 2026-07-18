"use client"

import Link from "next/link"
import { BrandLogo } from "@/components/brand-logo"

/** Tenant logo used on the auth pages (uploaded logo, or the built-in wordmark). */
export function AuthLogo() {
  return (
    <Link href="/" className="flex items-center justify-center">
      <BrandLogo width={120} height={27} />
    </Link>
  )
}
