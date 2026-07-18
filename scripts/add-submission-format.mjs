/**
 * Migration: add the aspect-ratio "format" field to the submissions collection
 * (e.g. "16:9" landscape or "9:16" vertical). Stored as a string because the
 * colon makes the values invalid Appwrite enum keys. Idempotent — safe to re-run.
 *   node --env-file=.env.local scripts/add-submission-format.mjs
 */
import { Client, Databases } from "node-appwrite"

const client = new Client()
  .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT)
  .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID)
  .setKey(process.env.APPWRITE_API_KEY)

const databases = new Databases(client)
const DB = process.env.APPWRITE_DATABASE_ID
const subId = process.env.APPWRITE_SUBMISSIONS_COLLECTION_ID

try {
  await databases.createStringAttribute(DB, subId, "format", 10, false, "16:9")
  console.log("✓ Added format attribute to submissions")
} catch (e) {
  console.log("  format already exists or failed, skipping:", e.message)
}
