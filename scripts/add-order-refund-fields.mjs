/**
 * Migration: add refund-tracking fields to the orders collection so refunds
 * can be capped (no double full refund, partials limited to the remaining
 * amount). Idempotent — safe to re-run.
 *   node --env-file=.env.local scripts/add-order-refund-fields.mjs
 */
import { Client, Databases } from "node-appwrite"

const client = new Client()
  .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT)
  .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID)
  .setKey(process.env.APPWRITE_API_KEY)

const databases = new Databases(client)
const DB = process.env.APPWRITE_DATABASE_ID
const ordId = process.env.APPWRITE_ORDERS_COLLECTION_ID

try {
  await databases.createFloatAttribute(DB, ordId, "refundedAmount", false, null, null, 0)
  console.log("✓ Added refundedAmount attribute to orders")
} catch (e) {
  console.log("  refundedAmount already exists or failed, skipping:", e.message)
}

try {
  await databases.createEnumAttribute(DB, ordId, "refundStatus", ["none", "partial", "full"], false, "none")
  console.log("✓ Added refundStatus attribute to orders")
} catch (e) {
  console.log("  refundStatus already exists or failed, skipping:", e.message)
}
