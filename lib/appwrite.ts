import { Client, Account, Databases, Storage, Teams, ID, Query, Permission, Role, OAuthProvider } from "appwrite"

const endpoint = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT
const projectId = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID

if (!endpoint || !projectId) {
  throw new Error(
    "Missing Appwrite config. Set NEXT_PUBLIC_APPWRITE_ENDPOINT and NEXT_PUBLIC_APPWRITE_PROJECT_ID in .env.local"
  )
}

export const client = new Client().setEndpoint(endpoint).setProject(projectId)

export const account = new Account(client)
export const databases = new Databases(client)
export const storage = new Storage(client)
export const teams = new Teams(client)

export const ADMINS_TEAM_ID = process.env.NEXT_PUBLIC_APPWRITE_ADMINS_TEAM_ID!

export const DB = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID!
export const Collections = {
  submissions: process.env.NEXT_PUBLIC_APPWRITE_SUBMISSIONS_COLLECTION_ID!,
  orders: process.env.NEXT_PUBLIC_APPWRITE_ORDERS_COLLECTION_ID!,
  messages: process.env.NEXT_PUBLIC_APPWRITE_MESSAGES_COLLECTION_ID!,
  deliverables: process.env.NEXT_PUBLIC_APPWRITE_DELIVERABLES_COLLECTION_ID!,
  revisions: process.env.NEXT_PUBLIC_APPWRITE_REVISIONS_COLLECTION_ID!,
  notificationPrefs: process.env.NEXT_PUBLIC_APPWRITE_NOTIFICATION_PREFS_COLLECTION_ID!,
  // White-label settings store — fixed ids by default so fresh deploys need no extra env vars
  appSettings: process.env.NEXT_PUBLIC_APPWRITE_APP_SETTINGS_COLLECTION_ID || "app_settings",
}
export const Buckets = {
  customerAssets: process.env.NEXT_PUBLIC_APPWRITE_CUSTOMER_ASSETS_BUCKET_ID!,
  deliverables: process.env.NEXT_PUBLIC_APPWRITE_DELIVERABLES_BUCKET_ID!,
}

// "Open" = paid orders still being worked on (needs admin attention)
export const OPEN_STATUSES = ["paid", "in_progress", "review", "delivered"]

// Each project includes up to two free revision rounds
export const MAX_REVISIONS = 2

export const REVISION_STATUS_LABELS: Record<string, string> = {
  open: "Requested",
  in_progress: "In Progress",
  resolved: "Resolved",
}

export const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  pending_payment: "Awaiting Payment",
  paid: "Paid",
  in_progress: "In Progress",
  review: "In Review",
  delivered: "Delivered",
  completed: "Completed",
  refunded: "Refunded",
}

export { ID, Query, Permission, Role, OAuthProvider }
