/**
 * Migration: add a `provider` field to orders ("digistore24" | "stripe") so
 * orders created by either payment provider are distinguishable.
 * Idempotent — safe to re-run.
 *   node --env-file=.env.local scripts/add-order-provider.mjs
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
  await databases.createStringAttribute(DB, ordId, "provider", 16, false, "digistore24")
  console.log("✓ Added provider attribute to orders")
} catch (e) {
  console.log("  provider already exists or failed, skipping:", e.message)
}
