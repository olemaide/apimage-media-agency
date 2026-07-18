/**
 * Programmatic Appwrite provisioning for the white-label setup wizard.
 *
 * Given an endpoint + project id + admin API key, creates the full resource
 * set this app needs (team, database, collections incl. the settings store,
 * buckets). Every step is idempotent — existing resources are reported as
 * "exists" and skipped. Returns a step report, a ready-to-paste .env template
 * and a checklist of the manual steps Appwrite doesn't allow us to automate.
 */
import {
  Client,
  Databases,
  Storage,
  Teams,
  Permission,
  Role,
  DatabasesIndexType as IndexType,
} from "node-appwrite"

export interface ProvisionInput {
  endpoint: string
  projectId: string
  apiKey: string
  /** Optional overrides — defaults are readable fixed ids for fresh projects. */
  databaseId?: string
  adminTeamId?: string
  assetsBucketId?: string
  deliverablesBucketId?: string
}

export interface ProvisionStep {
  name: string
  status: "created" | "exists" | "error"
  detail?: string
}

export interface ProvisionResult {
  steps: ProvisionStep[]
  ids: Record<string, string>
  envTemplate: string
  checklist: string[]
}

const SUBMISSION_STATUSES = [
  "draft",
  "pending_payment",
  "paid",
  "in_progress",
  "review",
  "delivered",
  "completed",
  "refunded",
]

export async function provisionAppwrite(input: ProvisionInput): Promise<ProvisionResult> {
  const client = new Client()
    .setEndpoint(input.endpoint)
    .setProject(input.projectId)
    .setKey(input.apiKey)

  const databases = new Databases(client)
  const storage = new Storage(client)
  const teams = new Teams(client)

  const DB = input.databaseId || "main"
  const teamId = input.adminTeamId || "admins"
  const assetsBucket = input.assetsBucketId || "customer-assets"
  const deliverablesBucket = input.deliverablesBucketId || assetsBucket

  const ids: Record<string, string> = {
    databaseId: DB,
    adminTeamId: teamId,
    assetsBucketId: assetsBucket,
    deliverablesBucketId: deliverablesBucket,
    submissions: "submissions",
    orders: "orders",
    messages: "project-messages",
    deliverables: "deliverables",
    revisions: "revisions",
    notificationPrefs: "notification_preferences",
    appSettings: "app_settings",
    appSecrets: "app_secrets",
  }

  const steps: ProvisionStep[] = []
  const run = async (name: string, fn: () => Promise<unknown>) => {
    try {
      await fn()
      steps.push({ name, status: "created" })
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      const exists = /already exists|duplicate/i.test(message)
      steps.push({ name, status: exists ? "exists" : "error", detail: exists ? undefined : message })
    }
  }

  const adminRead = Permission.read(Role.team(teamId))
  const adminWrite = Permission.write(Role.team(teamId))

  await run("Admins team", () => teams.create(teamId, "Admins"))
  await run("Database", () => databases.create(DB, "App DB"))

  // — Submissions —
  await run("Submissions collection", async () => {
    await databases.createCollection(DB, ids.submissions, "Submissions", [adminRead, adminWrite], true)
    await databases.createStringAttribute(DB, ids.submissions, "userId", 36, true)
    await databases.createEnumAttribute(DB, ids.submissions, "status", SUBMISSION_STATUSES, true)
    await databases.createEnumAttribute(DB, ids.submissions, "videoStyle", ["cinematic", "ugc", "3d_render", "product_showcase", "lifestyle", "other"], true)
    await databases.createStringAttribute(DB, ids.submissions, "customStyle", 500, false)
    await databases.createIntegerAttribute(DB, ids.submissions, "duration", true, 4, 60)
    await databases.createStringAttribute(DB, ids.submissions, "format", 10, false, "16:9")
    await databases.createStringAttribute(DB, ids.submissions, "assetFileIds", 36, false, undefined, true)
    await databases.createStringAttribute(DB, ids.submissions, "customerNotes", 5000, false)
    await databases.createStringAttribute(DB, ids.submissions, "inspirationUrl", 2000, false)
    await databases.createEnumAttribute(DB, ids.submissions, "voiceover", ["none", "voiceover"], false, "none")
    await databases.createEnumAttribute(DB, ids.submissions, "music", ["music", "none"], false, "music")
    await databases.createEnumAttribute(DB, ids.submissions, "colorStyle", ["natural", "vibrant", "monochrome", "warm", "cool", "brand"], false, "natural")
    await databases.createDatetimeAttribute(DB, ids.submissions, "lastAdminMessageAt", false)
    await databases.createDatetimeAttribute(DB, ids.submissions, "lastCustomerMessageAt", false)
    await databases.createDatetimeAttribute(DB, ids.submissions, "adminLastReadAt", false)
    // Auto-generation (APImage) tracking
    await databases.createStringAttribute(DB, ids.submissions, "apimageTaskId", 64, false)
    await databases.createStringAttribute(DB, ids.submissions, "autoGenStatus", 32, false)
    await databases.createStringAttribute(DB, ids.submissions, "autoGenError", 1000, false)
    await databases.createIndex(DB, ids.submissions, "by_user", IndexType.Key, ["userId"])
    await databases.createIndex(DB, ids.submissions, "by_status", IndexType.Key, ["status"])
  })

  // — Orders —
  await run("Orders collection", async () => {
    await databases.createCollection(DB, ids.orders, "Orders", [adminRead, adminWrite], true)
    await databases.createStringAttribute(DB, ids.orders, "submissionId", 36, true)
    await databases.createStringAttribute(DB, ids.orders, "userId", 36, true)
    await databases.createStringAttribute(DB, ids.orders, "digistoreOrderId", 64, false)
    await databases.createStringAttribute(DB, ids.orders, "provider", 16, false, "digistore24")
    await databases.createStringAttribute(DB, ids.orders, "buyerEmail", 255, false)
    await databases.createStringAttribute(DB, ids.orders, "buyerName", 255, false)
    await databases.createFloatAttribute(DB, ids.orders, "amount", false)
    await databases.createStringAttribute(DB, ids.orders, "currency", 8, false)
    await databases.createDatetimeAttribute(DB, ids.orders, "paymentDate", false)
    await databases.createStringAttribute(DB, ids.orders, "rawIpnData", 10000, false)
    await databases.createFloatAttribute(DB, ids.orders, "refundedAmount", false, undefined, undefined, 0)
    await databases.createEnumAttribute(DB, ids.orders, "refundStatus", ["none", "partial", "full"], false, "none")
    await databases.createIndex(DB, ids.orders, "by_submission", IndexType.Key, ["submissionId"])
    await databases.createIndex(DB, ids.orders, "by_user", IndexType.Key, ["userId"])
  })

  // — Project messages —
  await run("Messages collection", async () => {
    await databases.createCollection(DB, ids.messages, "Project Messages", [adminRead, adminWrite], true)
    await databases.createStringAttribute(DB, ids.messages, "submissionId", 36, true)
    await databases.createStringAttribute(DB, ids.messages, "senderId", 64, true)
    await databases.createEnumAttribute(DB, ids.messages, "senderType", ["admin", "customer"], true)
    await databases.createStringAttribute(DB, ids.messages, "content", 10000, true)
    await databases.createStringAttribute(DB, ids.messages, "attachmentFileIds", 36, false, undefined, true)
    await databases.createIndex(DB, ids.messages, "by_submission", IndexType.Key, ["submissionId"])
  })

  // — Deliverables —
  await run("Deliverables collection", async () => {
    await databases.createCollection(DB, ids.deliverables, "Deliverables", [adminRead, adminWrite], true)
    await databases.createStringAttribute(DB, ids.deliverables, "submissionId", 36, true)
    await databases.createStringAttribute(DB, ids.deliverables, "userId", 36, true)
    await databases.createStringAttribute(DB, ids.deliverables, "fileIds", 36, false, undefined, true)
    await databases.createStringAttribute(DB, ids.deliverables, "fileNames", 255, false, undefined, true)
    await databases.createStringAttribute(DB, ids.deliverables, "adminNotes", 5000, false)
    await databases.createStringAttribute(DB, ids.deliverables, "source", 16, false, "manual")
    await databases.createIndex(DB, ids.deliverables, "by_submission", IndexType.Key, ["submissionId"])
    await databases.createIndex(DB, ids.deliverables, "by_user", IndexType.Key, ["userId"])
  })

  // — Revisions —
  await run("Revisions collection", async () => {
    await databases.createCollection(DB, ids.revisions, "Revisions", [adminRead, adminWrite], true)
    await databases.createStringAttribute(DB, ids.revisions, "submissionId", 36, true)
    await databases.createStringAttribute(DB, ids.revisions, "userId", 36, true)
    await databases.createIntegerAttribute(DB, ids.revisions, "requestNumber", true, 1, 10)
    await databases.createStringAttribute(DB, ids.revisions, "customerNotes", 5000, true)
    await databases.createEnumAttribute(DB, ids.revisions, "status", ["open", "in_progress", "resolved"], false, "open")
    await databases.createStringAttribute(DB, ids.revisions, "adminResponse", 5000, false)
    await databases.createIndex(DB, ids.revisions, "by_submission", IndexType.Key, ["submissionId"])
    await databases.createIndex(DB, ids.revisions, "by_user", IndexType.Key, ["userId"])
  })

  // — Notification preferences (per-user consent rows) —
  await run("Notification preferences collection", async () => {
    await databases.createCollection(
      DB,
      ids.notificationPrefs,
      "Notification Preferences",
      [adminRead, adminWrite, Permission.create(Role.users())],
      true
    )
    await databases.createStringAttribute(DB, ids.notificationPrefs, "userId", 36, true)
    await databases.createBooleanAttribute(DB, ids.notificationPrefs, "emailMarketing", false, false)
    await databases.createBooleanAttribute(DB, ids.notificationPrefs, "projectNotifications", false, true)
    await databases.createIndex(DB, ids.notificationPrefs, "by_user", IndexType.Key, ["userId"])
  })

  // — Settings store —
  await run("App settings collection", async () => {
    await databases.createCollection(DB, ids.appSettings, "App Settings", [Permission.read(Role.any())])
    await databases.createStringAttribute(DB, ids.appSettings, "tenantId", 64, true)
    await databases.createStringAttribute(DB, ids.appSettings, "data", 1000000, false)
  })
  await run("App secrets collection", async () => {
    await databases.createCollection(DB, ids.appSecrets, "App Secrets", [])
    await databases.createStringAttribute(DB, ids.appSecrets, "tenantId", 64, true)
    await databases.createStringAttribute(DB, ids.appSecrets, "data", 100000, false)
  })
  await run("Default settings document", async () => {
    // Attributes need a moment to become available on fresh collections
    await new Promise((r) => setTimeout(r, 2000))
    await databases.createDocument(DB, ids.appSettings, "default", {
      tenantId: "default",
      data: JSON.stringify({ tenantId: "default" }),
    })
  })

  // — Buckets —
  await run("Customer assets bucket", () =>
    storage.createBucket({
      bucketId: assetsBucket,
      name: "Customer Assets",
      permissions: [adminRead, adminWrite, Permission.create(Role.users())],
      fileSecurity: true,
      enabled: true,
      maximumFileSize: 500 * 1024 * 1024,
      allowedFileExtensions: ["mp4", "mov", "jpg", "jpeg", "png", "webp", "gif", "heic", "pdf", "svg", "ico"],
    })
  )
  if (deliverablesBucket !== assetsBucket) {
    await run("Deliverables bucket", () =>
      storage.createBucket({
        bucketId: deliverablesBucket,
        name: "Deliverables",
        permissions: [adminRead, adminWrite],
        fileSecurity: true,
        enabled: true,
        maximumFileSize: 2 * 1024 * 1024 * 1024,
        allowedFileExtensions: ["mp4", "mov", "zip"],
      })
    )
  }

  const envTemplate = buildEnvTemplate(input, ids)
  const checklist = buildChecklist(input)

  return { steps, ids, envTemplate, checklist }
}

function buildEnvTemplate(input: ProvisionInput, ids: Record<string, string>): string {
  return `# ── Appwrite (public) ─────────────────────────────
NEXT_PUBLIC_APPWRITE_ENDPOINT=${input.endpoint}
NEXT_PUBLIC_APPWRITE_PROJECT_ID=${input.projectId}
NEXT_PUBLIC_APPWRITE_ADMINS_TEAM_ID=${ids.adminTeamId}
NEXT_PUBLIC_APPWRITE_DATABASE_ID=${ids.databaseId}
NEXT_PUBLIC_APPWRITE_SUBMISSIONS_COLLECTION_ID=${ids.submissions}
NEXT_PUBLIC_APPWRITE_ORDERS_COLLECTION_ID=${ids.orders}
NEXT_PUBLIC_APPWRITE_MESSAGES_COLLECTION_ID=${ids.messages}
NEXT_PUBLIC_APPWRITE_DELIVERABLES_COLLECTION_ID=${ids.deliverables}
NEXT_PUBLIC_APPWRITE_REVISIONS_COLLECTION_ID=${ids.revisions}
NEXT_PUBLIC_APPWRITE_NOTIFICATION_PREFS_COLLECTION_ID=${ids.notificationPrefs}
NEXT_PUBLIC_APPWRITE_CUSTOMER_ASSETS_BUCKET_ID=${ids.assetsBucketId}
NEXT_PUBLIC_APPWRITE_DELIVERABLES_BUCKET_ID=${ids.deliverablesBucketId}

# ── Appwrite (server-only — keep secret) ──────────
APPWRITE_API_KEY=<your admin API key>
APPWRITE_ADMINS_TEAM_ID=${ids.adminTeamId}
APPWRITE_DATABASE_ID=${ids.databaseId}
APPWRITE_SUBMISSIONS_COLLECTION_ID=${ids.submissions}
APPWRITE_ORDERS_COLLECTION_ID=${ids.orders}
APPWRITE_MESSAGES_COLLECTION_ID=${ids.messages}
APPWRITE_DELIVERABLES_COLLECTION_ID=${ids.deliverables}
APPWRITE_REVISIONS_COLLECTION_ID=${ids.revisions}
APPWRITE_NOTIFICATION_PREFS_COLLECTION_ID=${ids.notificationPrefs}
APPWRITE_CUSTOMER_ASSETS_BUCKET_ID=${ids.assetsBucketId}
APPWRITE_DELIVERABLES_BUCKET_ID=${ids.deliverablesBucketId}

# ── App base URL (webhooks, checkout redirects) ───
NEXT_PUBLIC_SITE_URL=https://your-domain.com

# Payments, APImage and other integration secrets are managed in
# Admin → Settings and stored server-side in the app_secrets collection.
# Optional env fallbacks: DIGISTORE24_API_KEY, DIGISTORE24_PRODUCT_ID,
# STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, APIMAGE_API_KEY, INTERNAL_API_SECRET.

# ── Bunny.net Stream (optional video hosting) ─────
BUNNY_STREAM_LIBRARY_ID=
BUNNY_STREAM_API_KEY=
BUNNY_STREAM_CDN_HOSTNAME=
`
}

function buildChecklist(input: ProvisionInput): string[] {
  const console = `${input.endpoint.replace(/\/v1\/?$/, "")}/console/project-${input.projectId}`
  return [
    `Add your first admin: create your user account in the app, then in the Appwrite Console (${console}) open Auth → Teams → Admins and add the user as a member.`,
    "Enable Email/Password auth: Appwrite Console → Auth → Settings → Email/Password.",
    "Optional — Google sign-in: create OAuth credentials in Google Cloud Console, then enable the Google provider under Auth → Settings → OAuth2 Providers and paste Client ID + Secret. Add Appwrite's redirect URI to the Google client.",
    "Add your web platform: Appwrite Console → Overview → Platforms → Add Web App with your production domain (and localhost for development) so browser requests are allowed.",
    "Deploy the Digistore24 IPN function (functions/digistore24-webhook) with `appwrite deploy function`, then point the Digistore24 IPN URL at it and set the IPN passphrase in Admin → Settings → Payments.",
    "If using Stripe: create a webhook endpoint for checkout.session.completed pointing at https://your-domain.com/api/webhooks/stripe and save the signing secret in Admin → Settings → Payments.",
    "If using APImage auto-generation: create an API key at apimage.org and save it in Admin → Settings → AI Auto-Generation (paid APImage plan required for video).",
    "Production auth: once on a custom domain, re-enable the session-cookie redirect logic in middleware.ts (see comment in that file).",
    "Copy the generated .env template into .env.local (dev) and your hosting provider's environment settings (production), then redeploy.",
  ]
}
