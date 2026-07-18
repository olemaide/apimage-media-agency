import { NextResponse } from "next/server"
import { createSessionClient, DB, Collections } from "@/lib/appwrite-server"
import { getSettings, getSecrets } from "@/lib/settings-server"
import { createStripeCheckoutSession } from "@/lib/stripe"

/** Public base URL for redirects — env first, request origin as fallback. */
function siteUrl(request: Request): string {
  const env = process.env.NEXT_PUBLIC_SITE_URL
  if (env) return env.replace(/\/$/, "")
  const url = new URL(request.url)
  return `${url.protocol}//${url.host}`
}

export async function POST(request: Request) {
  try {
    const { account, databases } = await createSessionClient(request)
    const user = await account.get()

    const { submissionId } = await request.json()
    if (!submissionId) {
      return NextResponse.json({ error: "Missing submissionId" }, { status: 400 })
    }

    // Verify the submission exists (will throw if not found or no permission)
    await databases.getDocument(DB, Collections.submissions, submissionId)

    const settings = await getSettings()
    const secrets = await getSecrets()

    // ── Stripe Checkout ────────────────────────────────────────────────────
    if (settings.payment.provider === "stripe") {
      const { priceId } = settings.payment.stripe
      if (!secrets.stripeSecretKey || !priceId) {
        return NextResponse.json(
          { error: "Stripe is not fully configured (Admin → Settings → Payments: secret key + price ID)" },
          { status: 503 }
        )
      }
      const base = siteUrl(request)
      const session = await createStripeCheckoutSession({
        secretKey: secrets.stripeSecretKey,
        priceId,
        submissionId,
        successUrl: `${base}/dashboard/projects/${submissionId}?checkout=success`,
        cancelUrl: `${base}/dashboard/new-project?checkout=cancelled`,
        customerEmail: user.email || undefined,
      })
      return NextResponse.json({ checkoutUrl: session.url })
    }

    // ── Digistore24 (default) ──────────────────────────────────────────────
    if (!secrets.digistoreApiKey) {
      return NextResponse.json(
        { error: "Digistore24 API key is not configured (Admin → Settings → Payments)" },
        { status: 503 }
      )
    }
    const dsConfig = settings.payment.digistore
    const productId = dsConfig.productId || process.env.DIGISTORE24_PRODUCT_ID
    if (!productId) {
      return NextResponse.json(
        { error: "Digistore24 product ID is not configured (Admin → Settings → Payments)" },
        { status: 503 }
      )
    }

    const params = new URLSearchParams({
      product_id: productId,
      // Digistore24's createBuyUrl expects the custom value under `tracking[custom]`.
      // It is then looped through and delivered as `custom` in the IPN.
      "tracking[custom]": submissionId,
    })
    // Apply the configured discount voucher on the checkout (blank = none)
    if (dsConfig.voucherCode.trim()) {
      params.set("settings[voucher_code]", dsConfig.voucherCode.trim())
    }

    // Prefill the checkout form with the logged-in user's details (buyer object)
    if (user.email) params.set("buyer[email]", user.email)
    if (user.name) {
      const parts = user.name.trim().split(/\s+/)
      params.set("buyer[first_name]", parts[0])
      if (parts.length > 1) params.set("buyer[last_name]", parts.slice(1).join(" "))
    }

    // Digistore24 authenticates via the X-DS-API-KEY header, not a query param
    const ds24Res = await fetch(
      `https://www.digistore24.com/api/call/createBuyUrl?${params.toString()}`,
      {
        method: "GET",
        headers: {
          "X-DS-API-KEY": secrets.digistoreApiKey,
          Accept: "application/json",
        },
      }
    )

    if (!ds24Res.ok) {
      throw new Error(`Digistore24 API error: ${ds24Res.status}`)
    }

    const ds24Data = await ds24Res.json()

    if (ds24Data.result !== "success" || !ds24Data.data?.url) {
      throw new Error(ds24Data.message ?? "Failed to create checkout URL")
    }

    // The createBuyUrl `custom` body param does NOT reliably attach to the order,
    // so append it to the checkout URL itself — Digistore24 forwards a `custom`
    // GET param straight through to the IPN. This is the documented method.
    const checkoutUrl = new URL(ds24Data.data.url)
    checkoutUrl.searchParams.set("custom", submissionId)
    // Order-form language: configurable per tenant (Digistore24 otherwise
    // auto-detects the buyer's browser/location language).
    checkoutUrl.searchParams.set("language", dsConfig.language || "en")

    return NextResponse.json({ checkoutUrl: checkoutUrl.toString() })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error"
    if (message === "Unauthenticated") {
      return NextResponse.json({ error: "Unauthenticated" }, { status: 401 })
    }
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
