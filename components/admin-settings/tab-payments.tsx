"use client"

import * as React from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { TextField, SelectField, SecretField, type TabProps } from "./shared"

export function PaymentsTab({ draft, patch, secretStatus, secretInputs, setSecretInput }: TabProps) {
  const p = draft.payment
  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Payment provider</CardTitle>
          <CardDescription>
            Checkout is routed through the selected provider. Webhooks for both providers stay
            active, so already-started checkouts complete safely after switching.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SelectField
            label="Active provider"
            value={p.provider}
            onChange={(v) => patch({ payment: { provider: v as "digistore24" | "stripe" } })}
            options={[
              { value: "digistore24", label: "Digistore24 (merchant of record)" },
              { value: "stripe", label: "Stripe Checkout" },
            ]}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Digistore24
            {p.provider === "digistore24" && <Badge variant="secondary">active</Badge>}
          </CardTitle>
          <CardDescription>
            Product, voucher and checkout language are applied when building the Digistore24
            buy URL. The IPN webhook must point to your deployed Appwrite function.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Product ID"
            value={p.digistore.productId}
            placeholder="e.g. 442729 (falls back to DIGISTORE24_PRODUCT_ID env)"
            onChange={(v) => patch({ payment: { digistore: { productId: v } } })}
          />
          <TextField
            label="Voucher code"
            value={p.digistore.voucherCode}
            placeholder="e.g. EASY10 — blank disables the voucher"
            onChange={(v) => patch({ payment: { digistore: { voucherCode: v } } })}
          />
          <SelectField
            label="Checkout language"
            value={p.digistore.language || "en"}
            onChange={(v) => patch({ payment: { digistore: { language: v } } })}
            options={[
              { value: "en", label: "English" },
              { value: "de", label: "German" },
              { value: "es", label: "Spanish" },
              { value: "fr", label: "French" },
              { value: "it", label: "Italian" },
              { value: "nl", label: "Dutch" },
            ]}
          />
          <SecretField
            label="API key"
            secretKey="digistoreApiKey"
            placeholder="Digistore24 → Settings → API keys"
            status={secretStatus}
            inputs={secretInputs}
            setInput={setSecretInput}
          />
          <SecretField
            label="IPN passphrase"
            secretKey="digistoreIpnPassphrase"
            placeholder="Digistore24 → IPN settings → SHA passphrase"
            status={secretStatus}
            inputs={secretInputs}
            setInput={setSecretInput}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Stripe
            {p.provider === "stripe" && <Badge variant="secondary">active</Badge>}
          </CardTitle>
          <CardDescription>
            Uses Stripe Checkout with a fixed Price. Point a Stripe webhook (checkout.session.completed)
            at <code className="text-xs">/api/webhooks/stripe</code> on your domain.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Price ID"
            value={p.stripe.priceId}
            placeholder="price_…"
            description="Stripe Dashboard → Products → your product → Price ID."
            onChange={(v) => patch({ payment: { stripe: { priceId: v } } })}
          />
          <TextField
            label="Publishable key"
            value={p.stripe.publishableKey}
            placeholder="pk_live_… (optional, for future client features)"
            onChange={(v) => patch({ payment: { stripe: { publishableKey: v } } })}
          />
          <SecretField
            label="Secret key"
            secretKey="stripeSecretKey"
            placeholder="sk_live_…"
            status={secretStatus}
            inputs={secretInputs}
            setInput={setSecretInput}
          />
          <SecretField
            label="Webhook signing secret"
            secretKey="stripeWebhookSecret"
            placeholder="whsec_…"
            status={secretStatus}
            inputs={secretInputs}
            setInput={setSecretInput}
          />
        </CardContent>
      </Card>
    </div>
  )
}
