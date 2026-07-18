/**
 * Migration: add creative-direction fields to the submissions collection — an
 * inspiration video link plus voiceover / music / colour-style preferences.
 * Idempotent — safe to re-run.
 *   node --env-file=.env.local scripts/add-submission-preferences.mjs
 */
import { Client, Databases } from "node-appwrite"

const client = new Client()
  .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT)
  .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID)
  .setKey(process.env.APPWRITE_API_KEY)

const databases = new Databases(client)
const DB = process.env.APPWRITE_DATABASE_ID
const subId = process.env.APPWRITE_SUBMISSIONS_COLLECTION_ID

const attrs = [
  () => databases.createStringAttribute(DB, subId, "inspirationUrl", 2000, false),
  () => databases.createEnumAttribute(DB, subId, "voiceover", ["none", "voiceover"], false, "none"),
  () => databases.createEnumAttribute(DB, subId, "music", ["music", "none"], false, "music"),
  () => databases.createEnumAttribute(DB, subId, "colorStyle", ["natural", "vibrant", "monochrome", "warm", "cool", "brand"], false, "natural"),
]

const names = ["inspirationUrl", "voiceover", "music", "colorStyle"]

for (let i = 0; i < attrs.length; i++) {
  try {
    await attrs[i]()
    console.log(`✓ Added ${names[i]} attribute to submissions`)
  } catch (e) {
    console.log(`  ${names[i]} already exists or failed, skipping:`, e.message)
  }
}
