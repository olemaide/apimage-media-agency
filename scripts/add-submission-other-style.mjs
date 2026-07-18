/**
 * Migration: add an "other" option to the videoStyle enum and a free-text
 * "customStyle" field to capture the user's own style description.
 * Idempotent — safe to re-run.
 *   node --env-file=.env.local scripts/add-submission-other-style.mjs
 */
import { Client, Databases } from "node-appwrite"

const client = new Client()
  .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT)
  .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID)
  .setKey(process.env.APPWRITE_API_KEY)

const databases = new Databases(client)
const DB = process.env.APPWRITE_DATABASE_ID
const subId = process.env.APPWRITE_SUBMISSIONS_COLLECTION_ID

const STYLES = ["cinematic", "ugc", "3d_render", "product_showcase", "lifestyle", "other"]

try {
  // required enum, so xdefault must be null
  await databases.updateEnumAttribute(DB, subId, "videoStyle", STYLES, true, null)
  console.log("✓ Added 'other' to videoStyle enum")
} catch (e) {
  console.log("  videoStyle enum update failed or already current, skipping:", e.message)
}

try {
  await databases.createStringAttribute(DB, subId, "customStyle", 500, false)
  console.log("✓ Added customStyle attribute to submissions")
} catch (e) {
  console.log("  customStyle already exists or failed, skipping:", e.message)
}
