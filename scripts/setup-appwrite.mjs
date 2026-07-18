/**
 * One-time Appwrite resource setup script.
 * Run after adding APPWRITE_API_KEY to .env.local:
 *   node --env-file=.env.local scripts/setup-appwrite.mjs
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

const client = new Client()
  .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT)
  .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID)
  .setKey(process.env.APPWRITE_API_KEY)

const databases = new Databases(client)
const storage = new Storage(client)
const teams = new Teams(client)

const DB = process.env.APPWRITE_DATABASE_ID
const adminTeamId = process.env.APPWRITE_ADMINS_TEAM_ID

async function setup() {
  console.log("Setting up Appwrite resources…")

  // 1. Admins team
  try {
    await teams.create(adminTeamId, "Admins")
    console.log("✓ Created admins team")
  } catch (e) {
    console.log("  Admins team already exists, skipping")
  }

  // 2. Database
  try {
    await databases.create(DB, "App DB")
    console.log("✓ Created database:", DB)
  } catch (e) {
    console.log("  Database already exists, skipping")
  }

  const adminRead = Permission.read(Role.team(adminTeamId))
  const adminWrite = Permission.write(Role.team(adminTeamId))

  // 3. Submissions collection
  const subId = process.env.APPWRITE_SUBMISSIONS_COLLECTION_ID
  try {
    await databases.createCollection(DB, subId, "Submissions", [adminRead, adminWrite])
    await databases.createStringAttribute(DB, subId, "userId", 36, true)
    await databases.createEnumAttribute(DB, subId, "status", ["draft","pending_payment","paid","in_progress","review","delivered","completed"], true, "pending_payment")
    await databases.createEnumAttribute(DB, subId, "videoStyle", ["cinematic","ugc","3d_render","product_showcase","lifestyle"], true)
    await databases.createIntegerAttribute(DB, subId, "duration", true, 4, 4, 20)
    await databases.createStringAttribute(DB, subId, "assetFileIds", 36, false, null, true)
    await databases.createStringAttribute(DB, subId, "customerNotes", 5000, false)
    await databases.createStringAttribute(DB, subId, "inspirationUrl", 2000, false)
    await databases.createEnumAttribute(DB, subId, "voiceover", ["none","voiceover"], false, "none")
    await databases.createEnumAttribute(DB, subId, "music", ["music","none"], false, "music")
    await databases.createEnumAttribute(DB, subId, "colorStyle", ["natural","vibrant","monochrome","warm","cool","brand"], false, "natural")
    await databases.createIndex(DB, subId, "by_user", IndexType.Key, ["userId"])
    await databases.createIndex(DB, subId, "by_status", IndexType.Key, ["status"])
    console.log("✓ Created submissions collection")
  } catch (e) {
    console.log("  Submissions collection already exists, skipping:", e.message)
  }

  // 4. Orders collection
  const ordId = process.env.APPWRITE_ORDERS_COLLECTION_ID
  try {
    await databases.createCollection(DB, ordId, "Orders", [adminRead, adminWrite])
    await databases.createStringAttribute(DB, ordId, "submissionId", 36, true)
    await databases.createStringAttribute(DB, ordId, "userId", 36, true)
    await databases.createStringAttribute(DB, ordId, "digistoreOrderId", 64, false)
    await databases.createStringAttribute(DB, ordId, "buyerEmail", 255, false)
    await databases.createStringAttribute(DB, ordId, "buyerName", 255, false)
    await databases.createFloatAttribute(DB, ordId, "amount", false)
    await databases.createStringAttribute(DB, ordId, "currency", 8, false)
    await databases.createDatetimeAttribute(DB, ordId, "paymentDate", false)
    await databases.createStringAttribute(DB, ordId, "rawIpnData", 10000, false)
    await databases.createFloatAttribute(DB, ordId, "refundedAmount", false, null, null, 0)
    await databases.createEnumAttribute(DB, ordId, "refundStatus", ["none", "partial", "full"], false, "none")
    await databases.createIndex(DB, ordId, "by_submission", IndexType.Key, ["submissionId"])
    await databases.createIndex(DB, ordId, "by_user", IndexType.Key, ["userId"])
    console.log("✓ Created orders collection")
  } catch (e) {
    console.log("  Orders collection already exists, skipping:", e.message)
  }

  // 5. Project messages collection
  const msgId = process.env.APPWRITE_MESSAGES_COLLECTION_ID
  try {
    await databases.createCollection(DB, msgId, "Project Messages", [adminRead, adminWrite])
    await databases.createStringAttribute(DB, msgId, "submissionId", 36, true)
    await databases.createStringAttribute(DB, msgId, "senderId", 64, true)
    await databases.createEnumAttribute(DB, msgId, "senderType", ["admin","customer"], true)
    await databases.createStringAttribute(DB, msgId, "content", 10000, true)
    await databases.createStringAttribute(DB, msgId, "attachmentFileIds", 36, false, null, true)
    await databases.createIndex(DB, msgId, "by_submission", IndexType.Key, ["submissionId"])
    console.log("✓ Created project-messages collection")
  } catch (e) {
    console.log("  Messages collection already exists, skipping:", e.message)
  }

  // 6. Deliverables collection
  const delId = process.env.APPWRITE_DELIVERABLES_COLLECTION_ID
  try {
    await databases.createCollection(DB, delId, "Deliverables", [adminRead, adminWrite])
    await databases.createStringAttribute(DB, delId, "submissionId", 36, true)
    await databases.createStringAttribute(DB, delId, "userId", 36, true)
    await databases.createStringAttribute(DB, delId, "fileIds", 36, false, null, true)
    await databases.createStringAttribute(DB, delId, "fileNames", 255, false, null, true)
    await databases.createStringAttribute(DB, delId, "adminNotes", 5000, false)
    await databases.createIndex(DB, delId, "by_submission", IndexType.Key, ["submissionId"])
    await databases.createIndex(DB, delId, "by_user", IndexType.Key, ["userId"])
    console.log("✓ Created deliverables collection")
  } catch (e) {
    console.log("  Deliverables collection already exists, skipping:", e.message)
  }

  // 6b. Revisions collection
  const revId = process.env.APPWRITE_REVISIONS_COLLECTION_ID
  try {
    // documentSecurity: true so the per-document customer read grant applies
    await databases.createCollection(DB, revId, "Revisions", [adminRead, adminWrite], true)
    await databases.createStringAttribute(DB, revId, "submissionId", 36, true)
    await databases.createStringAttribute(DB, revId, "userId", 36, true)
    await databases.createIntegerAttribute(DB, revId, "requestNumber", true, 1, 2)
    await databases.createStringAttribute(DB, revId, "customerNotes", 5000, true)
    await databases.createEnumAttribute(DB, revId, "status", ["open","in_progress","resolved"], false, "open")
    await databases.createStringAttribute(DB, revId, "adminResponse", 5000, false)
    await databases.createIndex(DB, revId, "by_submission", IndexType.Key, ["submissionId"])
    await databases.createIndex(DB, revId, "by_user", IndexType.Key, ["userId"])
    console.log("✓ Created revisions collection")
  } catch (e) {
    console.log("  Revisions collection already exists, skipping:", e.message)
  }

  // 7. Customer assets bucket
  const assetsBucketId = process.env.APPWRITE_CUSTOMER_ASSETS_BUCKET_ID
  try {
    await storage.createBucket({
      bucketId: assetsBucketId,
      name: "Customer Assets",
      permissions: [adminRead, adminWrite],
      fileSecurity: true,
      enabled: true,
      maximumFileSize: 500 * 1024 * 1024,
      allowedFileExtensions: ["mp4","mov","jpg","jpeg","png","webp","gif","heic","pdf"],
    })
    console.log("✓ Created customer-assets bucket")
  } catch (e) {
    console.log("  Customer assets bucket already exists, skipping:", e.message)
  }

  // 8. Deliverables bucket
  const delBucketId = process.env.APPWRITE_DELIVERABLES_BUCKET_ID
  try {
    await storage.createBucket({
      bucketId: delBucketId,
      name: "Deliverables",
      permissions: [adminRead, adminWrite],
      fileSecurity: true,
      enabled: true,
      maximumFileSize: 2 * 1024 * 1024 * 1024,
      allowedFileExtensions: ["mp4","mov","zip"],
    })
    console.log("✓ Created deliverables-bucket")
  } catch (e) {
    console.log("  Deliverables bucket already exists, skipping:", e.message)
  }

  console.log("\nSetup complete! Fill in your .env.local with the IDs above.")
  console.log("Database ID:", DB)
  console.log("Submissions:", subId)
  console.log("Orders:", ordId)
  console.log("Messages:", msgId)
  console.log("Deliverables:", delId)
  console.log("Revisions:", revId)
  console.log("Customer Assets Bucket:", assetsBucketId)
  console.log("Deliverables Bucket:", delBucketId)
}

setup().catch(console.error)
