import { Client, Databases, Storage, Users, Teams, Account, Tokens } from "node-appwrite"
import { cookies } from "next/headers"

export const createAdminClient = () => {
  const client = new Client()
    .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT!)
    .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID!)
    .setKey(process.env.APPWRITE_API_KEY!)

  return {
    databases: new Databases(client),
    storage: new Storage(client),
    users: new Users(client),
    teams: new Teams(client),
    account: new Account(client),
    tokens: new Tokens(client),
  }
}

export const ADMINS_TEAM_ID = process.env.APPWRITE_ADMINS_TEAM_ID!

/**
 * Verifies the request comes from an authenticated user who is a member of the
 * admins team. Returns the admin user and a server (API-key) client for
 * privileged writes. Throws "Unauthenticated" or "Forbidden" otherwise.
 */
export const requireAdmin = async (request: Request) => {
  const { account } = await createSessionClient(request)
  const user = await account.get()

  const admin = createAdminClient()
  const memberships = await admin.teams.listMemberships(ADMINS_TEAM_ID)
  const isMember = memberships.memberships.some((m) => m.userId === user.$id)
  if (!isMember) {
    throw new Error("Forbidden")
  }

  return { user, admin }
}

export const createSessionClient = async (request?: Request) => {
  const projectId = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID!
  const endpoint = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT!

  const client = new Client().setEndpoint(endpoint).setProject(projectId)

  // JWT sent by client (works on localhost where Appwrite uses localStorage)
  const jwt = request?.headers.get("x-appwrite-jwt")
  if (jwt) {
    client.setJWT(jwt)
    return {
      databases: new Databases(client),
      storage: new Storage(client),
      account: new Account(client),
      tokens: new Tokens(client),
    }
  }

  // Cookie-based session (works on custom domain / production)
  const cookieStore = await cookies()
  const sessionCookie = cookieStore.get(`a_session_${projectId}`)
  if (sessionCookie?.value) {
    client.setSession(sessionCookie.value)
    return {
      databases: new Databases(client),
      storage: new Storage(client),
      account: new Account(client),
      tokens: new Tokens(client),
    }
  }

  throw new Error("Unauthenticated")
}

export const DB = process.env.APPWRITE_DATABASE_ID!

export const Collections = {
  submissions: process.env.APPWRITE_SUBMISSIONS_COLLECTION_ID!,
  orders: process.env.APPWRITE_ORDERS_COLLECTION_ID!,
  messages: process.env.APPWRITE_MESSAGES_COLLECTION_ID!,
  deliverables: process.env.APPWRITE_DELIVERABLES_COLLECTION_ID!,
  revisions: process.env.APPWRITE_REVISIONS_COLLECTION_ID!,
  notificationPrefs: process.env.APPWRITE_NOTIFICATION_PREFS_COLLECTION_ID!,
  // White-label settings store — fixed ids by default so fresh deploys need no extra env vars
  appSettings: process.env.APPWRITE_APP_SETTINGS_COLLECTION_ID || "app_settings",
  appSecrets: process.env.APPWRITE_APP_SECRETS_COLLECTION_ID || "app_secrets",
}

// Each project includes up to two free revision rounds
export const MAX_REVISIONS = 2

export const Buckets = {
  customerAssets: process.env.APPWRITE_CUSTOMER_ASSETS_BUCKET_ID!,
  deliverables: process.env.APPWRITE_DELIVERABLES_BUCKET_ID!,
}
