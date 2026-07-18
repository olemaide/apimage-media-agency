/**
 * Migration: add APImage auto-generation tracking fields to submissions and a
 * `source` label to deliverables. Idempotent — safe to re-run.
 *   node --env-file=.env.local scripts/add-autogen-fields.mjs
 */
import { Client, Databases } from "node-appwrite"

const client = new Client()
  .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT)
  .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID)
  .setKey(process.env.APPWRITE_API_KEY)

const databases = new Databases(client)
const DB = process.env.APPWRITE_DATABASE_ID
const subId = process.env.APPWRITE_SUBMISSIONS_COLLECTION_ID
const delId = process.env.APPWRITE_DELIVERABLES_COLLECTION_ID

const attrs = [
  ["submissions.apimageTaskId", () => databases.createStringAttribute(DB, subId, "apimageTaskId", 64, false)],
  ["submissions.autoGenStatus", () => databases.createStringAttribute(DB, subId, "autoGenStatus", 32, false)],
  ["submissions.autoGenError", () => databases.createStringAttribute(DB, subId, "autoGenError", 1000, false)],
  ["submissions.autoGenFileId", () => databases.createStringAttribute(DB, subId, "autoGenFileId", 36, false)],
  ["deliverables.source", () => databases.createStringAttribute(DB, delId, "source", 16, false, "manual")],
]

for (const [name, fn] of attrs) {
  try {
    await fn()
    console.log(`✓ Added ${name}`)
  } catch (e) {
    console.log(`  ${name} already exists or failed, skipping:`, e.message)
  }
}
