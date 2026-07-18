/**
 * Minimal Stripe integration over the REST API (no SDK dependency).
 * Server-side only — the secret key comes from the secrets vault
 * (env fallback: STRIPE_SECRET_KEY).
 */
import { createHmac, timingSafeEqual } from "node:crypto"

const STRIPE_API = "https://api.stripe.com/v1"

export interface StripeCheckoutSession {
  id: string
  url: string
  amount_total: number | null
  currency: string | null
  client_reference_id: string | null
  payment_intent: string | null
  payment_status: string
  customer_details?: { email?: string | null; name?: string | null } | null
  metadata?: Record<string, string>
}

/** Flatten nested params into Stripe's form encoding (a[b]=c). */
function formEncode(params: Record<string, unknown>, prefix = ""): string[] {
  const pairs: string[] = []
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue
    const name = prefix ? `${prefix}[${key}]` : key
    if (typeof value === "object" && !Array.isArray(value)) {
      pairs.push(...formEncode(value as Record<string, unknown>, name))
    } else if (Array.isArray(value)) {
      value.forEach((item, i) => {
        if (typeof item === "object" && item !== null) {
          pairs.push(...formEncode(item as Record<string, unknown>, `${name}[${i}]`))
        } else {
          pairs.push(`${encodeURIComponent(`${name}[${i}]`)}=${encodeURIComponent(String(item))}`)
        }
      })
    } else {
      pairs.push(`${encodeURIComponent(name)}=${encodeURIComponent(String(value))}`)
    }
  }
  return pairs
}

async function stripeRequest<T>(
  secretKey: string,
  method: "GET" | "POST",
  path: string,
  params?: Record<string, unknown>
): Promise<T> {
  const body = params ? formEncode(params).join("&") : undefined
  const res = await fetch(`${STRIPE_API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${secretKey}`,
      ...(body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
    },
    body,
    cache: "no-store",
  })
  const json = await res.json()
  if (!res.ok) {
    throw new Error(json?.error?.message || `Stripe error ${res.status}`)
  }
  return json as T
}

/** Create a hosted Stripe Checkout session for the configured Price. */
export async function createStripeCheckoutSession(opts: {
  secretKey: string
  priceId: string
  submissionId: string
  successUrl: string
  cancelUrl: string
  customerEmail?: string
}): Promise<StripeCheckoutSession> {
  return stripeRequest<StripeCheckoutSession>(opts.secretKey, "POST", "/checkout/sessions", {
    mode: "payment",
    line_items: [{ price: opts.priceId, quantity: 1 }],
    success_url: opts.successUrl,
    cancel_url: opts.cancelUrl,
    client_reference_id: opts.submissionId,
    customer_email: opts.customerEmail || undefined,
    metadata: { submissionId: opts.submissionId },
  })
}

/**
 * Verify a Stripe webhook signature (Stripe-Signature: t=...,v1=...).
 * Returns the parsed event on success, throws on failure.
 */
export function verifyStripeWebhook(
  rawBody: string,
  signatureHeader: string | null,
  webhookSecret: string,
  toleranceSeconds = 300
): { type: string; data: { object: Record<string, unknown> } } {
  if (!signatureHeader) throw new Error("Missing Stripe-Signature header")

  const parts = Object.fromEntries(
    signatureHeader.split(",").map((kv) => {
      const idx = kv.indexOf("=")
      return [kv.slice(0, idx), kv.slice(idx + 1)]
    })
  ) as Record<string, string>

  const timestamp = Number(parts.t)
  const signature = parts.v1
  if (!timestamp || !signature) throw new Error("Malformed Stripe-Signature header")
  if (Math.abs(Date.now() / 1000 - timestamp) > toleranceSeconds) {
    throw new Error("Stripe webhook timestamp outside tolerance")
  }

  const expected = createHmac("sha256", webhookSecret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex")
  const a = Buffer.from(signature)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    throw new Error("Invalid Stripe webhook signature")
  }

  return JSON.parse(rawBody)
}
