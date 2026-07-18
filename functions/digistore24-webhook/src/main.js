import { Client, Databases, ID, Permission, Role } from "node-appwrite"
import crypto from "node:crypto"

/**
 * Digistore24 IPN webhook.
 *
 * Triggered via HTTP POST by Digistore24's IPN after a payment/refund/chargeback.
 * The checkout URL was created with `custom=<submissionId>`, so the IPN payload
 * carries that id back to us.
 *
 * Required function variables:
 *   APPWRITE_API_KEY                   — server API key with database write scope
 *   APPWRITE_DATABASE_ID
 *   APPWRITE_SUBMISSIONS_COLLECTION_ID
 *   APPWRITE_ORDERS_COLLECTION_ID
 *   DIGISTORE24_IPN_PASSPHRASE         — same value set in Digistore24 IPN settings
 *
 * Optional (APImage auto video generation):
 *   SITE_URL             — public base URL of the Next.js app
 *   INTERNAL_API_SECRET  — shared secret for /api/internal/auto-generate
 *
 * APPWRITE_FUNCTION_API_ENDPOINT and APPWRITE_FUNCTION_PROJECT_ID are injected
 * automatically by the Appwrite runtime.
 */

/**
 * Recreate Digistore24's SHA512 signature and compare to the received sha_sign.
 *  1. drop sha_sign / SHASIGN
 *  2. sort keys case-insensitively
 *  3. concat "key=value" + passphrase for each non-empty value
 *  4. SHA512, uppercase hex
 */
function isValidSignature(params, passphrase) {
  const received = params.sha_sign || params.SHASIGN
  if (!received) return false

  const keys = Object.keys(params)
    .filter((k) => k !== "sha_sign" && k !== "SHASIGN")
    .sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()))

  let str = ""
  for (const k of keys) {
    const v = params[k]
    if (v === "" || v === null || v === undefined) continue
    str += `${k}=${v}${passphrase}`
  }

  const expected = crypto.createHash("sha512").update(str, "utf8").digest("hex").toUpperCase()
  return expected === String(received).toUpperCase()
}

export default async ({ req, res, log, error }) => {
  if (req.method !== "POST") {
    return res.text("OK")
  }

  // Parse body — Digistore24 IPN sends application/x-www-form-urlencoded
  let body = {}
  try {
    const contentType = (req.headers["content-type"] || "").toLowerCase()
    if (contentType.includes("application/json")) {
      body = typeof req.body === "object" && req.body ? req.body : JSON.parse(req.bodyRaw || "{}")
    } else {
      body = Object.fromEntries(new URLSearchParams(req.bodyRaw || ""))
    }
  } catch (e) {
    error("Failed to parse body: " + e.message)
    return res.text("OK")
  }

  const event = body.event || body.event_type
  log(`IPN received — event=${event} keys=[${Object.keys(body).join(",")}] order_id=${body.order_id || ""} custom=${body.custom || ""}`)

  // Connection test fired when saving the IPN URL — must answer OK
  if (event === "connection_test" || event === "test") {
    log("Digistore24 connection test received")
    return res.text("OK")
  }

  // Verify the request really came from Digistore24
  const passphrase = process.env.DIGISTORE24_IPN_PASSPHRASE
  if (!passphrase) {
    error("DIGISTORE24_IPN_PASSPHRASE not configured")
    return res.text("OK")
  }
  if (!isValidSignature(body, passphrase)) {
    error("Invalid sha_sign — rejecting request")
    return res.text("OK")
  }

  const submissionId = body.custom
  if (!submissionId) {
    error("Missing custom field (submissionId) in IPN payload")
    return res.text("OK")
  }

  const client = new Client()
    .setEndpoint(process.env.APPWRITE_FUNCTION_API_ENDPOINT)
    .setProject(process.env.APPWRITE_FUNCTION_PROJECT_ID)
    .setKey(process.env.APPWRITE_API_KEY)

  const databases = new Databases(client)
  const DB = process.env.APPWRITE_DATABASE_ID
  const submissionsCol = process.env.APPWRITE_SUBMISSIONS_COLLECTION_ID
  const ordersCol = process.env.APPWRITE_ORDERS_COLLECTION_ID

  // Look up the submission to get its owning user
  let submission
  try {
    submission = await databases.getDocument(DB, submissionsCol, submissionId)
  } catch (e) {
    error("Submission not found: " + submissionId)
    return res.text("OK")
  }

  // Refund / chargeback — revoke and mark refunded
  if (event === "on_refund" || event === "on_chargeback") {
    try {
      await databases.updateDocument(DB, submissionsCol, submissionId, { status: "refunded" })
      log(`${event} processed — submission marked refunded: ${submissionId}`)
    } catch (e) {
      error("Failed to mark refunded: " + e.message)
    }
    return res.text("OK")
  }

  // Only create an order on a successful payment
  if (event !== "on_payment") {
    log("Ignoring event: " + event)
    return res.text("OK")
  }

  const buyerName =
    [body.address_first_name, body.address_last_name].filter(Boolean).join(" ") ||
    [body.first_name, body.last_name].filter(Boolean).join(" ")

  const paymentDate = body.order_date || body.transaction_date || new Date().toISOString()
  const amount = parseFloat(body.amount || body.amount_brutto || body.amount_paid || "0")

  try {
    await databases.createDocument(
      DB,
      ordersCol,
      ID.unique(),
      {
        submissionId,
        userId: submission.userId,
        digistoreOrderId: body.order_id || "",
        buyerEmail: body.email || body.buyer_email || "",
        buyerName,
        amount: isNaN(amount) ? 0 : amount,
        currency: body.currency || "EUR",
        paymentDate,
        rawIpnData: JSON.stringify(body),
      },
      [Permission.read(Role.user(submission.userId))]
    )

    await databases.updateDocument(DB, submissionsCol, submissionId, { status: "paid" })
    log("Order created and submission marked paid: " + submissionId)
  } catch (e) {
    error("Failed to persist order: " + e.message)
  }

  // Kick off APImage auto video generation (no-op when the feature is disabled)
  const siteUrl = process.env.SITE_URL
  const internalSecret = process.env.INTERNAL_API_SECRET
  if (siteUrl && internalSecret) {
    try {
      const r = await fetch(`${siteUrl.replace(/\/$/, "")}/api/internal/auto-generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-internal-secret": internalSecret },
        body: JSON.stringify({ submissionId }),
      })
      const data = await r.json().catch(() => ({}))
      log(`Auto-generate trigger → ${r.status} ${JSON.stringify(data)}`)
    } catch (e) {
      error("Auto-generate trigger failed: " + e.message)
    }
  }

  return res.text("OK")
}
