/**
 * Provisions the white-label settings store:
 *   - `app_settings`  (client-readable, admin-writable) — non-secret config
 *   - `app_secrets`   (NO client permissions)           — API keys etc.
 *
 * Run after adding APPWRITE_API_KEY to .env.local:
 *   node --env-file=.env.local scripts/setup-settings.mjs
 */
import { Client, Databases, Permission, Role } from "node-appwrite"

const client = new Client()
  .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT)
  .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID)
  .setKey(process.env.APPWRITE_API_KEY)

const databases = new Databases(client)

const DB = process.env.APPWRITE_DATABASE_ID
const SETTINGS_ID = process.env.APPWRITE_APP_SETTINGS_COLLECTION_ID || "app_settings"
const SECRETS_ID = process.env.APPWRITE_APP_SECRETS_COLLECTION_ID || "app_secrets"

// Wait for attributes to become available before creating documents
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function setup() {
  console.log("Setting up settings store…")

  // 1. app_settings — anyone can read (branding/content must render publicly),
  //    writes only via the server API key (no client write permission granted).
  try {
    await databases.createCollection(DB, SETTINGS_ID, "App Settings", [
      Permission.read(Role.any()),
    ])
    await databases.createStringAttribute(DB, SETTINGS_ID, "tenantId", 64, true)
    await databases.createStringAttribute(DB, SETTINGS_ID, "data", 1000000, false)
    console.log("✓ Created app_settings collection")
  } catch (e) {
    console.log("  app_settings already exists, skipping:", e.message)
  }

  // 2. app_secrets — NO permissions at all: only the server API key can access.
  try {
    await databases.createCollection(DB, SECRETS_ID, "App Secrets", [])
    await databases.createStringAttribute(DB, SECRETS_ID, "tenantId", 64, true)
    await databases.createStringAttribute(DB, SECRETS_ID, "data", 100000, false)
    console.log("✓ Created app_secrets collection")
  } catch (e) {
    console.log("  app_secrets already exists, skipping:", e.message)
  }

  // 3. Seed the default settings document (empty = all built-in defaults apply)
  await sleep(2000)
  try {
    await databases.createDocument(DB, SETTINGS_ID, "default", {
      tenantId: "default",
      data: JSON.stringify({ tenantId: "default" }),
    })
    console.log("✓ Seeded default settings document")
  } catch (e) {
    console.log("  Default settings document already exists, skipping:", e.message)
  }

  console.log("\nSettings store ready.")
  console.log("app_settings:", SETTINGS_ID)
  console.log("app_secrets:", SECRETS_ID)
}

setup().catch(console.error)
