/**
 * Migration: add the optional `fileNames` array attribute to the deliverables
 * collection so the delivery history can show original file names.
 * Idempotent — safe to re-run.
 *   node --env-file=.env.local scripts/add-deliverable-filenames.mjs
 */
import { Client, Databases } from "node-appwrite"

const client = new Client()
  .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT)
  .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID)
  .setKey(process.env.APPWRITE_API_KEY)

const databases = new Databases(client)
const DB = process.env.APPWRITE_DATABASE_ID
const delId = process.env.APPWRITE_DELIVERABLES_COLLECTION_ID

try {
  await databases.createStringAttribute(DB, delId, "fileNames", 255, false, null, true)
  console.log("✓ Added fileNames attribute to deliverables")
} catch (e) {
  console.log("  fileNames already exists or failed, skipping:", e.message)
}
