/**
 * Central white-label settings model.
 *
 * All tenant-configurable, NON-SECRET config lives in one Appwrite document
 * (collection `app_settings`, doc id = tenantId, default "default") as a JSON
 * blob in its `data` attribute. Secrets live in a separate `app_secrets`
 * collection that has no client read permissions (see lib/settings-server.ts).
 *
 * Content fields are OVERRIDES: components keep their current hardcoded copy
 * as fallback, so an empty/missing field means "use the built-in default".
 */

export const SETTINGS_DOC_ID = "default" // tenantId — single-tenant deploys use "default"

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K]
}

export type PaymentProvider = "digistore24" | "stripe"
export type AutoGenDelivery = "auto" | "approval"
export type ApimageVideoModel = "seedance-2-0" | "seedance-2-0-fast"
export type ApimageResolution = "480p" | "720p" | "1080p"
export type ApimageRatio = "16:9" | "9:16" | "1:1" | "4:3" | "3:4" | "21:9"

export interface BrandingSettings {
  /** Site / agency name used in metadata, sidebars, legal fallbacks. */
  siteName: string
  /** Short tagline (metadata description). */
  tagline: string
  /** Appwrite Storage file id of the uploaded logo (branding bucket = customer assets). */
  logoFileId: string
  /** Appwrite Storage file id of an alternate (square/icon) logo. */
  iconFileId: string
  /** Appwrite Storage file id of the favicon. */
  faviconFileId: string
  /** CSS color override for the primary brand color (any CSS color, e.g. oklch/hex). */
  primaryColor: string
  /** CSS color override for the primary foreground (text on primary). */
  primaryForegroundColor: string
  /** Accent color override. */
  accentColor: string
  /** Border radius override, e.g. "0.875rem". */
  radius: string
}

export interface HeroContent {
  /** First title line (desktop stepped cutout line 1). */
  titleLine1: string
  /** Second title line. */
  titleLine2: string
  /** Info-card headline (bottom right). */
  cardTitle: string
  /** Info-card body text. */
  cardText: string
  /** CTA button label. */
  ctaLabel: string
  /** CTA link target. */
  ctaHref: string
  /** Background video URL ("/gravitas.mov" or an uploaded file URL). */
  videoUrl: string
}

export interface SectionContent {
  title: string
  subtitle: string
  body: string
}

/** A portfolio showcase block: copy + its video. */
export interface ShowcaseContent extends SectionContent {
  videoUrl: string
}

export interface ContentSettings {
  hero: Partial<HeroContent>
  about: Partial<
    SectionContent & {
      /** Team/agency photos (stacked cards). URLs — upload via the admin editor. */
      image1Url: string
      image2Url: string
    }
  >
  services: Partial<SectionContent>
  /** First portfolio showcase block (copy + video). */
  portfolio: Partial<ShowcaseContent>
  /** Second portfolio showcase block (copy + video). */
  portfolio2: Partial<ShowcaseContent>
  faq: Partial<SectionContent>
  keySellingPoint: Partial<SectionContent>
  clients: Partial<{
    /** Kicker label, e.g. "Trusted by". */
    label: string
    /** One logo per line: "https://…/logo.svg | Client Name". Empty hides the strip. */
    logos: string
  }>
  footer: Partial<{
    contactEmail: string
    contactPhone: string
    addressLines: string // newline-separated
    copyright: string
  }>
}

export interface LegalDoc {
  title: string
  body: string
}

export interface LegalSettings {
  terms: Partial<LegalDoc>
  privacy: Partial<LegalDoc>
  imprint: Partial<LegalDoc>
}

export interface AuthSettings {
  /** Show/hide the "Continue with Google" button on login & signup. */
  googleEnabled: boolean
}

export interface AutoGenSettings {
  /** Master switch: auto-send paid submissions to APImage for video generation. */
  enabled: boolean
  /** "auto" = deliver result to customer immediately; "approval" = admin must approve. */
  delivery: AutoGenDelivery
  model: ApimageVideoModel
  resolution: ApimageResolution
  ratio: ApimageRatio
  /** Default output duration in seconds (4–15). Used when the submission has none. */
  duration: number
}

export interface PaymentSettings {
  provider: PaymentProvider
  digistore: {
    productId: string
    voucherCode: string
    /** Checkout page language passed to Digistore24 (e.g. "en", "de"). */
    language: string
  }
  stripe: {
    /** Stripe Price id (price_...) used for checkout. */
    priceId: string
    /** Publishable key is non-secret and may be rendered client-side. */
    publishableKey: string
  }
}

export interface UploadSettings {
  /** Standard mode (auto-gen disabled): max files per submission. */
  maxFiles: number
  /** Standard mode: max size per file in MB. */
  maxFileSizeMB: number
  /** Auto-gen mode: max number of photos. */
  autoGenMaxImages: number
  /** Auto-gen mode: max number of videos (mp4). */
  autoGenMaxVideos: number
  /** Auto-gen mode: max image size in MB. */
  autoGenImageMaxMB: number
  /** Auto-gen mode: max video size in MB. */
  autoGenVideoMaxMB: number
}

export interface AppSettings {
  tenantId: string
  branding: BrandingSettings
  content: ContentSettings
  legal: LegalSettings
  auth: AuthSettings
  autoGen: AutoGenSettings
  payment: PaymentSettings
  uploads: UploadSettings
}

/** Secret values — server-side only, never sent to the browser. */
export interface AppSecrets {
  tenantId: string
  /** APImage API key (sk_... or legacy apimg_...). */
  apimageApiKey: string
  /** Secret used to sign/verify APImage webhooks (X-APImage-Signature). */
  apimageWebhookSecret: string
  digistoreApiKey: string
  digistoreIpnPassphrase: string
  stripeSecretKey: string
  stripeWebhookSecret: string
  /** Appwrite admin API key captured by the setup wizard. */
  appwriteAdminApiKey: string
  /** Shared secret protecting internal server-to-server routes (auto-generate). */
  internalApiSecret: string
}

export const SECRET_KEYS = [
  "apimageApiKey",
  "apimageWebhookSecret",
  "digistoreApiKey",
  "digistoreIpnPassphrase",
  "stripeSecretKey",
  "stripeWebhookSecret",
  "appwriteAdminApiKey",
  "internalApiSecret",
] as const satisfies readonly (keyof AppSecrets)[]

export type SecretKey = (typeof SECRET_KEYS)[number]

/**
 * Defaults mirror today's hardcoded behavior so a deploy without any
 * configuration renders and behaves exactly like the current app.
 */
export const DEFAULT_SETTINGS: AppSettings = {
  tenantId: SETTINGS_DOC_ID,
  branding: {
    // Neutral white-label placeholders — every deployment sets its own
    // identity in Admin → Settings. Never put a real agency's data here.
    siteName: "Acme Studio",
    tagline: "Product videos that sell.",
    logoFileId: "",
    iconFileId: "",
    faviconFileId: "",
    primaryColor: "",
    primaryForegroundColor: "",
    accentColor: "",
    radius: "",
  },
  content: {
    hero: {},
    about: {},
    services: {},
    portfolio: {},
    portfolio2: {},
    faq: {},
    keySellingPoint: {},
    clients: {},
    footer: {},
  },
  legal: {
    terms: {},
    privacy: {},
    imprint: {},
  },
  auth: {
    googleEnabled: true,
  },
  autoGen: {
    enabled: false,
    delivery: "approval",
    model: "seedance-2-0",
    resolution: "720p",
    ratio: "16:9",
    duration: 8,
  },
  payment: {
    provider: "digistore24",
    digistore: {
      productId: "",
      voucherCode: "EASY10",
      language: "en",
    },
    stripe: {
      priceId: "",
      publishableKey: "",
    },
  },
  uploads: {
    maxFiles: 10,
    maxFileSizeMB: 8,
    autoGenMaxImages: 4,
    autoGenMaxVideos: 1,
    autoGenImageMaxMB: 2,
    autoGenVideoMaxMB: 12,
  },
}

// ── Upload rules ────────────────────────────────────────────────────────────

export interface UploadRules {
  /** True when auto-generation limits apply (4 photos + 1 mp4, 2/12 MB). */
  autoGenMode: boolean
  maxFiles: number
  maxImages: number
  maxVideos: number
  maxImageBytes: number
  maxVideoBytes: number
  /** Value for the file input's `accept` attribute. */
  accept: string
  /** Human-readable helper line shown under the dropzone. */
  helpText: string
}

/** Resolve the active upload rules from the tenant settings. */
export function getUploadRules(settings: AppSettings): UploadRules {
  const u = settings.uploads
  if (settings.autoGen.enabled) {
    return {
      autoGenMode: true,
      maxFiles: u.autoGenMaxImages + u.autoGenMaxVideos,
      maxImages: u.autoGenMaxImages,
      maxVideos: u.autoGenMaxVideos,
      maxImageBytes: u.autoGenImageMaxMB * 1024 * 1024,
      maxVideoBytes: u.autoGenVideoMaxMB * 1024 * 1024,
      accept: "image/jpeg,image/png,image/webp,video/mp4",
      helpText: `Up to ${u.autoGenMaxImages} photos (max ${u.autoGenImageMaxMB} MB each) and ${u.autoGenMaxVideos} mp4 video (max ${u.autoGenVideoMaxMB} MB)`,
    }
  }
  return {
    autoGenMode: false,
    maxFiles: u.maxFiles,
    maxImages: u.maxFiles,
    maxVideos: u.maxFiles,
    maxImageBytes: u.maxFileSizeMB * 1024 * 1024,
    maxVideoBytes: u.maxFileSizeMB * 1024 * 1024,
    accept: "video/*,image/*,.pdf",
    helpText: `Add up to ${u.maxFiles} files — max ${u.maxFileSizeMB} MB each`,
  }
}

const isImageType = (mime: string) => mime.startsWith("image/")
const isVideoType = (mime: string) => mime.startsWith("video/")

/**
 * Validate a batch of incoming files against the rules, considering files
 * already attached. Returns an error message, or null when everything fits.
 * Used identically on the client (dropzone) and the server (/api/submissions).
 */
export function validateUploadBatch(
  rules: UploadRules,
  existing: { mimeType: string; sizeBytes: number }[],
  incoming: { name: string; mimeType: string; sizeBytes: number }[]
): string | null {
  const all = [...existing.map((f) => ({ name: "", ...f })), ...incoming]

  if (all.length > rules.maxFiles) {
    return `You can upload a maximum of ${rules.maxFiles} files (${existing.length} already added).`
  }

  if (rules.autoGenMode) {
    for (const f of incoming) {
      if (!isImageType(f.mimeType) && f.mimeType !== "video/mp4") {
        return `"${f.name || "File"}" is not allowed — only photos (JPG/PNG/WebP) and one MP4 video are accepted while AI generation is enabled.`
      }
    }
  }

  const images = all.filter((f) => isImageType(f.mimeType))
  const videos = all.filter((f) => isVideoType(f.mimeType))
  if (images.length > rules.maxImages) {
    return `You can upload at most ${rules.maxImages} photo${rules.maxImages === 1 ? "" : "s"}.`
  }
  if (videos.length > rules.maxVideos) {
    return `You can upload at most ${rules.maxVideos} video${rules.maxVideos === 1 ? "" : "s"}.`
  }

  const oversizedImages = incoming.filter(
    (f) => isImageType(f.mimeType) && f.sizeBytes > rules.maxImageBytes
  )
  if (oversizedImages.length > 0) {
    return `Photos must be ${Math.round(rules.maxImageBytes / 1024 / 1024)} MB or smaller. Too large: ${oversizedImages.map((f) => f.name).join(", ")}`
  }
  const oversizedVideos = incoming.filter(
    (f) => !isImageType(f.mimeType) && f.sizeBytes > rules.maxVideoBytes
  )
  if (oversizedVideos.length > 0) {
    return `Videos must be ${Math.round(rules.maxVideoBytes / 1024 / 1024)} MB or smaller. Too large: ${oversizedVideos.map((f) => f.name).join(", ")}`
  }

  return null
}

/** Public view URL for an Appwrite Storage file (works client & server). */
export function storageFileUrl(bucketId: string, fileId: string): string {
  const endpoint = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT
  const project = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID
  if (!endpoint || !project || !bucketId || !fileId) return ""
  return `${endpoint}/storage/buckets/${bucketId}/files/${fileId}/view?project=${project}`
}

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v)

/** Deep-merge a stored partial settings blob over the defaults. */
export function mergeSettings<T>(defaults: T, stored: unknown): T {
  if (!isPlainObject(stored)) return defaults
  if (!isPlainObject(defaults)) return stored as T
  const out: Record<string, unknown> = { ...defaults }
  for (const [key, value] of Object.entries(stored)) {
    const base = (defaults as Record<string, unknown>)[key]
    if (isPlainObject(base) && isPlainObject(value)) {
      out[key] = mergeSettings(base, value)
    } else if (value !== undefined && value !== null) {
      out[key] = value
    }
  }
  return out as T
}

/** Parse the JSON `data` attribute of a settings document, merged over defaults. */
export function parseSettingsDoc(doc: { data?: string } | null | undefined): AppSettings {
  if (!doc?.data) return DEFAULT_SETTINGS
  try {
    return mergeSettings(DEFAULT_SETTINGS, JSON.parse(doc.data))
  } catch {
    return DEFAULT_SETTINGS
  }
}
