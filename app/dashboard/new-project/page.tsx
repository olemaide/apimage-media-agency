"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { account, storage, databases, DB, Collections, Buckets, ID, Permission, Role, Query } from "@/lib/appwrite"
import { useSettings } from "@/components/settings-provider"
import { getUploadRules, validateUploadBatch } from "@/lib/settings-types"
import { AppSidebar } from "@/components/app-sidebar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ShineBorder } from "@/components/ui/shine-border"
import { DiaTextReveal } from "@/components/ui/dia-text-reveal"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Delete02Icon,
  CheckmarkCircle02Icon,
  Loading03Icon,
  ArrowRight01Icon,
  ArrowLeft01Icon,
  VideoReplayIcon,
  FileVideoIcon,
  Image01Icon,
} from "@hugeicons/core-free-icons"

// Upload limits come from Admin → Settings (getUploadRules); when AI
// auto-generation is enabled they switch to the strict photo/video limits.
const MIN_DESCRIPTION = 10 // min chars for the brief when no assets are uploaded
const MAX_INSPIRATIONS = 3 // max inspiration links per submission
const MIN_DURATION = 4 // shortest video length in seconds
const MAX_DURATION = 15 // longest video length in seconds

const VIDEO_STYLES = [
  { id: "cinematic", label: "Cinematic", description: "High-end production with dramatic angles and lighting" },
  { id: "ugc", label: "UGC Style", description: "Authentic user-generated content feel" },
  { id: "3d_render", label: "3D Render", description: "CGI product visualisation" },
  { id: "product_showcase", label: "Product Showcase", description: "Clean, minimal product focus" },
  { id: "lifestyle", label: "Lifestyle", description: "Product in real-life context" },
  { id: "other", label: "Other", description: "Describe your own style" },
]

const VOICEOVER_OPTIONS = [
  { id: "none", label: "No voiceover", description: "Visuals only, no spoken narration" },
  { id: "voiceover", label: "Voiceover / speaker", description: "Include a narrated voiceover" },
]

const MUSIC_OPTIONS = [
  { id: "music", label: "With music", description: "Background music / soundtrack" },
  { id: "none", label: "No music", description: "Silent or natural sound only" },
]

const COLOR_STYLES = [
  { id: "natural", label: "Natural", description: "True-to-life colours" },
  { id: "vibrant", label: "Vibrant", description: "Bold, saturated and punchy" },
  { id: "monochrome", label: "Black & white", description: "Monochrome / greyscale" },
  { id: "warm", label: "Warm tones", description: "Cosy, golden, warm palette" },
  { id: "cool", label: "Cool tones", description: "Crisp, blue, modern palette" },
  { id: "brand", label: "Brand colours", description: "Match my brand palette" },
]

const FORMAT_OPTIONS = [
  { id: "16:9", label: "Landscape", description: "16:9 · YouTube, websites, TV", box: "h-[23px] w-10" },
  { id: "9:16", label: "Vertical", description: "9:16 · Reels, TikTok, Stories", box: "h-10 w-[23px]" },
]

function faviconFor(url: string): string | null {
  const trimmed = url.trim()
  if (!trimmed) return null
  try {
    const u = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`)
    if (!u.hostname.includes(".")) return null
    return `https://www.google.com/s2/favicons?domain=${u.hostname}&sz=64`
  } catch {
    return null
  }
}

const HOW_IT_WORKS = [
  {
    title: "Upload your stuff",
    description: "Add your photos and clips, or just describe your product.",
    image: "/compressed/phase-1.webp",
  },
  {
    title: "We make your video",
    description: "We turn your assets into a polished, ready-to-post video.",
    image: "/compressed/phase-2.webp",
  },
  {
    title: "Download & share",
    description: "Your finished video lands in your dashboard, ready to get you customers.",
    image: "/compressed/phase-3.webp",
  },
]

type UploadedFile = {
  file: File
  fileId: string
  previewUrl?: string
}

export default function NewProjectPage() {
  const router = useRouter()
  const { settings } = useSettings()
  const rules = React.useMemo(() => getUploadRules(settings), [settings])
  const [step, setStep] = React.useState(1)
  const [userId, setUserId] = React.useState<string | null>(null)

  // Step 1 – assets
  const [uploads, setUploads] = React.useState<UploadedFile[]>([])
  const [uploading, setUploading] = React.useState(false)
  const [uploadError, setUploadError] = React.useState<string | null>(null)
  const [dragging, setDragging] = React.useState(false)

  // Step 2 – optional inspiration links (up to 3, new field appears as you fill them)
  const [inspirationUrls, setInspirationUrls] = React.useState<string[]>([""])

  const updateInspiration = (index: number, value: string) => {
    setInspirationUrls((prev) => {
      const next = [...prev]
      next[index] = value
      // Drop extra trailing empty fields (keep at least one)
      while (next.length > 1 && next[next.length - 1].trim() === "" && next[next.length - 2].trim() === "") {
        next.pop()
      }
      // Reveal a fresh field once the last one is filled (cap at 3)
      if (next.length < MAX_INSPIRATIONS && next[next.length - 1].trim() !== "") {
        next.push("")
      }
      return next
    })
  }

  // Step 2 – style & duration & creative direction
  const [styleSubStep, setStyleSubStep] = React.useState(1)
  const [videoStyle, setVideoStyle] = React.useState<string | null>(null)
  const [customStyle, setCustomStyle] = React.useState("")
  const [format, setFormat] = React.useState("16:9")
  const [duration, setDuration] = React.useState(8)
  const [voiceover, setVoiceover] = React.useState("none")
  const [music, setMusic] = React.useState("music")
  const [colorStyle, setColorStyle] = React.useState("natural")

  // Step 3 – notes & submit
  const [customerNotes, setCustomerNotes] = React.useState("")
  const [submitting, setSubmitting] = React.useState(false)
  const [submitError, setSubmitError] = React.useState<string | null>(null)

  React.useEffect(() => {
    account.get().then((u) => setUserId(u.$id)).catch(() => router.replace("/login"))
  }, [router])

  const uploadFiles = async (files: File[]) => {
    if (!files.length || !userId) return
    setUploadError(null)

    // Enforce count/type/size limits (strict photo+mp4 rules in auto-gen mode)
    const validationError = validateUploadBatch(
      rules,
      uploads.map((u) => ({ mimeType: u.file.type, sizeBytes: u.file.size })),
      files.map((f) => ({ name: f.name, mimeType: f.type, sizeBytes: f.size }))
    )
    if (validationError) {
      setUploadError(validationError)
      return
    }

    setUploading(true)
    try {
      const results: UploadedFile[] = []
      for (const file of files) {
        const result = await storage.createFile(
          Buckets.customerAssets,
          ID.unique(),
          file,
          [Permission.read(Role.user(userId)), Permission.delete(Role.user(userId))]
        )
        const previewUrl = file.type.startsWith("image/")
          ? URL.createObjectURL(file)
          : undefined
        results.push({ file, fileId: result.$id, previewUrl })
      }
      setUploads((prev) => [...prev, ...results])
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed")
    } finally {
      setUploading(false)
    }
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    await uploadFiles(Array.from(e.target.files ?? []))
    e.target.value = ""
  }

  const handleDrop = async (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault()
    setDragging(false)
    if (uploading || uploads.length >= rules.maxFiles) return
    await uploadFiles(Array.from(e.dataTransfer.files ?? []))
  }

  const removeFile = (fileId: string) => {
    storage.deleteFile(Buckets.customerAssets, fileId).catch(() => {})
    setUploads((prev) => prev.filter((u) => u.fileId !== fileId))
  }

  const styleIncomplete = !videoStyle || (videoStyle === "other" && customStyle.trim() === "")

  const needsDescription = uploads.length === 0 && customerNotes.trim().length < MIN_DESCRIPTION

  const handleSubmit = async () => {
    if (styleIncomplete) return
    if (needsDescription) {
      setSubmitError(
        `Please upload at least one asset, or describe what you want in at least ${MIN_DESCRIPTION} characters.`
      )
      return
    }
    setSubmitting(true)
    setSubmitError(null)
    try {
      // Create a short-lived JWT so server routes can authenticate the user
      // (required on localhost where Appwrite uses localStorage, not cookies)
      const jwt = await account.createJWT()

      const authHeader = { "x-appwrite-jwt": jwt.jwt }

      // Create submission document
      const subRes = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeader },
        body: JSON.stringify({
          videoStyle,
          customStyle: videoStyle === "other" ? customStyle.trim() : "",
          format,
          duration,
          assetFileIds: uploads.map((u) => u.fileId),
          customerNotes,
          inspirationUrl: inspirationUrls.map((u) => u.trim()).filter(Boolean).join("\n"),
          voiceover,
          music,
          colorStyle,
        }),
      })
      const subData = await subRes.json()
      if (!subRes.ok) throw new Error(subData.error)

      // Generate DS24 checkout URL
      const checkRes = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeader },
        body: JSON.stringify({ submissionId: subData.submissionId }),
      })
      const checkData = await checkRes.json()
      if (!checkRes.ok) throw new Error(checkData.error)

      // Redirect to checkout
      window.location.href = checkData.checkoutUrl
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Something went wrong")
      setSubmitting(false)
    }
  }

  const steps = ["Add files", "Choose style", "Final details"]

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 data-vertical:h-4 data-vertical:self-auto" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href="/dashboard">Dashboard</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>Order New Video</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-6 p-6 pt-0 max-w-2xl mx-auto w-full">
          {/* Step indicator */}
          <div className="flex items-center gap-2">
            {steps.map((label, i) => {
              const n = i + 1
              const active = step === n
              const done = step > n
              return (
                <React.Fragment key={label}>
                  <div className="flex items-center gap-2">
                    <div className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${done ? "bg-primary text-primary-foreground" : active ? "border-2 border-primary text-primary" : "border border-muted-foreground/30 text-muted-foreground"}`}>
                      {done ? <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={2} className="size-4" /> : n}
                    </div>
                    <span className={`text-sm ${active ? "font-medium" : "text-muted-foreground"}`}>{label}</span>
                  </div>
                  {i < steps.length - 1 && <div className="flex-1 h-px bg-border" />}
                </React.Fragment>
              )
            })}
          </div>

          {/* Step 1: Upload Assets */}
          {step === 1 && (
            <Card>
              <CardHeader>
                <CardTitle>Upload a Product Photo</CardTitle>
                <CardDescription>
                  Got any product photos or logos you want in the video? Add them here.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <label
                  onDragOver={(e) => {
                    e.preventDefault()
                    if (uploading || uploads.length >= rules.maxFiles) return
                    setDragging(true)
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault()
                    setDragging(false)
                  }}
                  onDrop={handleDrop}
                  className={`group relative flex flex-col items-center justify-center gap-4 overflow-hidden rounded-2xl p-10 text-center transition-all duration-200 ${
                    uploads.length >= rules.maxFiles
                      ? "cursor-not-allowed bg-muted/30 opacity-50"
                      : dragging
                        ? "scale-[1.01] cursor-copy bg-primary/10 shadow-lg shadow-primary/10"
                        : "cursor-pointer bg-gradient-to-b from-muted/30 to-muted/10 hover:from-primary/[0.06] hover:to-primary/[0.02]"
                  }`}
                >
                  {uploads.length === 0 && (
                    <ShineBorder
                      borderWidth={2}
                      duration={10}
                      shineColor={["#e8ff4f", "#ba8cf3", "#61e2ff"]}
                      className="rounded-2xl"
                    />
                  )}
                  <div
                    className={`pointer-events-none transition-transform duration-200 ${
                      dragging ? "scale-110 -translate-y-1" : "group-hover:scale-105 group-hover:-translate-y-0.5"
                    }`}
                  >
                    <Image
                      src="/glass-blue-folder.webp"
                      alt=""
                      width={550}
                      height={407}
                      className="h-20 w-auto drop-shadow-md"
                      priority
                    />
                  </div>
                  <div>
                    <p className="font-medium">
                      {uploads.length >= rules.maxFiles
                        ? "You've reached the file limit"
                        : dragging
                          ? "Release to upload your files"
                          : "Click here to add files"}
                    </p>
                    {uploads.length < rules.maxFiles && !dragging && (
                      <p className="text-sm text-muted-foreground">
                        or drag &amp; drop them
                      </p>
                    )}
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      {rules.helpText} ({uploads.length}/{rules.maxFiles} added)
                    </p>
                  </div>
                  <input
                    type="file"
                    multiple
                    className="hidden"
                    accept={rules.accept}
                    onChange={handleFileChange}
                    disabled={uploading || uploads.length >= rules.maxFiles}
                  />
                  {uploading && (
                    <span className="flex items-center gap-2 text-sm text-muted-foreground">
                      <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-4 animate-spin" />
                      Uploading…
                    </span>
                  )}
                </label>

                {uploadError && <p className="text-sm text-destructive">{uploadError}</p>}

                {uploads.length > 0 && (
                  <div className="flex flex-col gap-2">
                    {uploads.map((u) => (
                      <div key={u.fileId} className="flex items-center gap-3 rounded-lg border p-3">
                        {u.previewUrl ? (
                          <Image src={u.previewUrl} alt={u.file.name} width={40} height={40} className="rounded object-cover size-10" />
                        ) : (
                          <div className="flex size-10 items-center justify-center rounded bg-muted">
                            <HugeiconsIcon icon={FileVideoIcon} strokeWidth={2} className="size-5 text-muted-foreground" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{u.file.name}</p>
                          <p className="text-xs text-muted-foreground">{(u.file.size / 1024 / 1024).toFixed(1)} MB</p>
                        </div>
                        <button onClick={() => removeFile(u.fileId)} className="text-muted-foreground hover:text-destructive transition-colors">
                          <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} className="size-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <Button onClick={() => setStep(2)} className="self-end gap-2">
                  Continue <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-4" />
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Step 2: Style & Duration */}
          {step === 2 && (
            <Card>
              <CardHeader>
                <CardTitle>Choose how it looks</CardTitle>
                <CardDescription>
                  {styleSubStep === 1
                    ? "Pick the look of your video. • Step 1/5"
                    : styleSubStep === 2
                      ? "Set the length and shape. • Step 2/5"
                      : styleSubStep === 3
                        ? "Choose your audio. • Step 3/5"
                        : styleSubStep === 4
                          ? "Pick a colour mood. • Step 4/5"
                          : "Got a video you love? Add inspiration below. • Step 5/5 • Optional"}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-6">
                {/* Sub-step 1: style + length */}
                {styleSubStep === 1 && (
                  <>
                    <div>
                      <p className="text-sm font-medium mb-3">What style do you want?</p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {VIDEO_STYLES.map((s) =>
                          s.id === "other" && videoStyle === "other" ? (
                            // Selected "Other" turns the card into an input field
                            <div
                              key={s.id}
                              className="rounded-xl border border-primary bg-primary/5 p-4 text-left transition-colors"
                            >
                              <div className="relative">
                                <input
                                  type="text"
                                  value={customStyle}
                                  onChange={(e) => setCustomStyle(e.target.value)}
                                  maxLength={50}
                                  autoFocus
                                  className="w-full bg-transparent text-sm font-medium focus:outline-none"
                                />
                                {customStyle === "" && (
                                  <div className="pointer-events-none absolute inset-0 flex items-center">
                                    <DiaTextReveal
                                      text="Describe your own style…"
                                      textColor="var(--muted-foreground)"
                                      className="text-sm font-medium"
                                      repeat
                                      keepVisible
                                      startOnView={false}
                                    />
                                  </div>
                                )}
                              </div>
                              {customStyle !== "" && (
                                <p className={`mt-1 text-right text-xs tabular-nums ${customStyle.length >= 50 ? "text-destructive" : "text-muted-foreground"}`}>
                                  {customStyle.length}/50
                                </p>
                              )}
                            </div>
                          ) : (
                            <button
                              key={s.id}
                              onClick={() => setVideoStyle(s.id)}
                              className={`rounded-xl border p-4 text-left transition-colors ${videoStyle === s.id ? "border-primary bg-primary/5" : "border-muted hover:border-muted-foreground/50"}`}
                            >
                              <p className="font-medium text-sm">{s.label}</p>
                              <p className="text-xs text-muted-foreground mt-0.5">{s.description}</p>
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2 justify-between">
                      <Button variant="outline" onClick={() => setStep(1)} className="gap-2">
                        <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} className="size-4" /> Back
                      </Button>
                      <Button onClick={() => setStyleSubStep(2)} disabled={styleIncomplete} className="gap-2">
                        Next <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-4" />
                      </Button>
                    </div>
                  </>
                )}

                {/* Sub-step 2: length + format */}
                {styleSubStep === 2 && (
                  <>
                    <div>
                      <p className="text-sm font-medium mb-2">How long should it be?</p>
                      <div className="relative h-11 w-full overflow-hidden rounded-lg border bg-muted/40">
                        <div
                          className="absolute inset-y-0 left-0 bg-primary/20"
                          style={{ width: `${((duration - MIN_DURATION) / (MAX_DURATION - MIN_DURATION)) * 100}%` }}
                        />
                        <div
                          className="absolute inset-y-1.5 w-1 -translate-x-1/2 rounded-full bg-primary"
                          style={{ left: `${((duration - MIN_DURATION) / (MAX_DURATION - MIN_DURATION)) * 100}%` }}
                        />
                        <div className="pointer-events-none absolute inset-0 flex items-center px-3">
                          <span className="text-sm font-semibold tabular-nums">{duration}s</span>
                        </div>
                        <input
                          type="range"
                          min={MIN_DURATION}
                          max={MAX_DURATION}
                          step={1}
                          value={duration}
                          onChange={(e) => setDuration(Number(e.target.value))}
                          aria-label="Video length in seconds"
                          className="absolute inset-0 size-full cursor-pointer opacity-0"
                        />
                      </div>
                      <div className="flex justify-between text-xs text-muted-foreground mt-1.5">
                        <span>{MIN_DURATION}s</span>
                        <span>{MAX_DURATION}s</span>
                      </div>
                    </div>

                    <div>
                      <p className="text-sm font-medium mb-3">What shape should it be?</p>
                      <div className="grid grid-cols-2 gap-2">
                        {FORMAT_OPTIONS.map((o) => (
                          <button
                            key={o.id}
                            onClick={() => setFormat(o.id)}
                            className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-colors ${format === o.id ? "border-primary bg-primary/5" : "border-muted hover:border-muted-foreground/50"}`}
                          >
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center">
                              <div className={`${o.box} rounded border-2 ${format === o.id ? "border-primary" : "border-muted-foreground/40"}`} />
                            </div>
                            <div>
                              <p className="font-medium text-sm">{o.label}</p>
                              <p className="text-xs text-muted-foreground mt-0.5">{o.description}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex gap-2 justify-between">
                      <Button variant="outline" onClick={() => setStyleSubStep(1)} className="gap-2">
                        <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} className="size-4" /> Back
                      </Button>
                      <Button onClick={() => setStyleSubStep(3)} disabled={styleIncomplete} className="gap-2">
                        Next <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-4" />
                      </Button>
                    </div>
                  </>
                )}

                {/* Sub-step 3: audio (voiceover + music) */}
                {styleSubStep === 3 && (
                  <>
                    <div>
                      <p className="text-sm font-medium mb-3">Do you want someone talking?</p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {VOICEOVER_OPTIONS.map((o) => (
                          <button
                            key={o.id}
                            onClick={() => setVoiceover(o.id)}
                            className={`rounded-xl border p-4 text-left transition-colors ${voiceover === o.id ? "border-primary bg-primary/5" : "border-muted hover:border-muted-foreground/50"}`}
                          >
                            <p className="font-medium text-sm">{o.label}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{o.description}</p>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-sm font-medium mb-3">Add background music?</p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {MUSIC_OPTIONS.map((o) => (
                          <button
                            key={o.id}
                            onClick={() => setMusic(o.id)}
                            className={`rounded-xl border p-4 text-left transition-colors ${music === o.id ? "border-primary bg-primary/5" : "border-muted hover:border-muted-foreground/50"}`}
                          >
                            <p className="font-medium text-sm">{o.label}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{o.description}</p>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex gap-2 justify-between">
                      <Button variant="outline" onClick={() => setStyleSubStep(2)} className="gap-2">
                        <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} className="size-4" /> Back
                      </Button>
                      <Button onClick={() => setStyleSubStep(4)} disabled={styleIncomplete} className="gap-2">
                        Next <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-4" />
                      </Button>
                    </div>
                  </>
                )}

                {/* Sub-step 4: colour mood */}
                {styleSubStep === 4 && (
                  <>
                    <div>
                      <p className="text-sm font-medium mb-3">Pick a colour mood</p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {COLOR_STYLES.map((o) => (
                          <button
                            key={o.id}
                            onClick={() => setColorStyle(o.id)}
                            className={`rounded-xl border p-4 text-left transition-colors ${colorStyle === o.id ? "border-primary bg-primary/5" : "border-muted hover:border-muted-foreground/50"}`}
                          >
                            <p className="font-medium text-sm">{o.label}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{o.description}</p>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex gap-2 justify-between">
                      <Button variant="outline" onClick={() => setStyleSubStep(3)} className="gap-2">
                        <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} className="size-4" /> Back
                      </Button>
                      <Button onClick={() => setStyleSubStep(5)} disabled={styleIncomplete} className="gap-2">
                        Next <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-4" />
                      </Button>
                    </div>
                  </>
                )}

                {/* Sub-step 5: inspiration links (up to 3) */}
                {styleSubStep === 5 && (
                  <>
                    <div className="flex flex-col gap-2">
                      {inspirationUrls.map((url, i) => (
                        <div key={i} className="relative">
                          <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 flex size-5 items-center justify-center">
                            {faviconFor(url) ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={faviconFor(url)!}
                                alt=""
                                width={20}
                                height={20}
                                className="size-5 rounded-sm"
                              />
                            ) : (
                              <HugeiconsIcon icon={VideoReplayIcon} strokeWidth={2} className="size-5 text-muted-foreground" />
                            )}
                          </div>
                          <input
                            type="url"
                            inputMode="url"
                            value={url}
                            onChange={(e) => updateInspiration(i, e.target.value)}
                            placeholder={i === 0 ? "https://…" : "Add another link"}
                            className="w-full rounded-lg border bg-background py-2 pl-10 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                          />
                        </div>
                      ))}
                      <p className="text-xs text-muted-foreground">
                        Add up to {MAX_INSPIRATIONS} links. A new field appears as you fill each one.
                      </p>
                    </div>

                    <div className="flex gap-2 justify-between">
                      <Button variant="outline" onClick={() => setStyleSubStep(4)} className="gap-2">
                        <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} className="size-4" /> Back
                      </Button>
                      <Button onClick={() => setStep(3)} disabled={styleIncomplete} className="gap-2">
                        {inspirationUrls.some((u) => u.trim()) ? "Continue" : "Skip"}
                        <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-4" />
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          )}

          {/* Step 3: Notes & Checkout */}
          {step === 3 && (
            <Card>
              <CardHeader>
                <CardTitle>Tell us what you want</CardTitle>
                <CardDescription>
                  Here&apos;s a recap. Add any details about your product or how the video should feel. The more you tell us, the better.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-6">
                <div className="rounded-lg border bg-muted/30 p-4 text-sm space-y-1">
                  <div className="flex justify-between gap-3">
                    <span className="text-muted-foreground">Style</span>
                    <span className="font-medium capitalize text-right">
                      {videoStyle === "other" ? customStyle.trim() : VIDEO_STYLES.find((s) => s.id === videoStyle)?.label}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Format</span>
                    <span className="font-medium">{FORMAT_OPTIONS.find((o) => o.id === format)?.label} ({format})</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Duration</span>
                    <span className="font-medium">{duration} seconds</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Voiceover</span>
                    <span className="font-medium">{VOICEOVER_OPTIONS.find((o) => o.id === voiceover)?.label}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Music</span>
                    <span className="font-medium">{MUSIC_OPTIONS.find((o) => o.id === music)?.label}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Colour style</span>
                    <span className="font-medium">{COLOR_STYLES.find((o) => o.id === colorStyle)?.label}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Files uploaded</span>
                    <span className="font-medium">{uploads.length}</span>
                  </div>
                  {inspirationUrls.some((u) => u.trim()) && (
                    <div className="flex justify-between gap-3">
                      <span className="text-muted-foreground">Inspiration</span>
                      <span className="font-medium">
                        {inspirationUrls.filter((u) => u.trim()).length} link{inspirationUrls.filter((u) => u.trim()).length > 1 ? "s" : ""}
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-sm font-medium">
                    Tell us about your product
                    {needsDescription ? (
                      <span className="text-destructive"> *</span>
                    ) : (
                      <span className="text-muted-foreground font-normal"> (optional)</span>
                    )}
                  </label>
                  <textarea
                    value={customerNotes}
                    onChange={(e) => setCustomerNotes(e.target.value)}
                    placeholder="e.g. What is your product? What makes it special? Who is it for? Any must-have shots, wording, or colours we should know about?"
                    rows={6}
                    className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                  {uploads.length === 0 && (
                    <p className={`mt-1.5 text-xs ${needsDescription ? "text-destructive" : "text-muted-foreground"}`}>
                      No files added, so please describe what you want here (at least {MIN_DESCRIPTION} characters).
                    </p>
                  )}
                </div>

                {submitError && <p className="text-sm text-destructive">{submitError}</p>}

                <div className="flex gap-2 justify-between">
                  <Button variant="outline" onClick={() => setStep(2)} className="gap-2">
                    <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} className="size-4" /> Back
                  </Button>
                  <Button onClick={handleSubmit} disabled={submitting || needsDescription} className="gap-2">
                    {submitting ? (
                      <>
                        <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-4 animate-spin" />
                        Processing…
                      </>
                    ) : (
                      <>
                        Continue to payment <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-4" />
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* How it works – simple 3-step overview */}
          <div className="mt-4 border-t pt-8">
            <div className="mb-6 text-center">
              <h2 className="text-lg font-semibold">How it works</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {HOW_IT_WORKS.map((s, i) => (
                <div
                  key={s.title}
                  className={`flex flex-col gap-3 rounded-2xl border bg-card p-3 transition-all duration-300 sm:hover:rotate-0 hover:border-primary/40 ${
                    i === 0 ? "sm:-rotate-3" : i === 1 ? "sm:rotate-1" : "sm:rotate-3"
                  }`}
                >
                  <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-muted">
                    <Image src={s.image} alt={s.title} fill className="object-cover" />
                    <span className="absolute left-2 top-2 flex size-6 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground shadow">
                      {i + 1}
                    </span>
                  </div>
                  <div className="px-1 pb-1">
                    <p className="text-sm font-medium">{s.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{s.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
