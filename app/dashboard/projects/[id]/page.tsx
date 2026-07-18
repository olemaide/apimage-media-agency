"use client"

import * as React from "react"
import { useRouter, useParams } from "next/navigation"
import { account, client, databases, DB, Collections, Buckets, ID, Permission, Role, Query, MAX_REVISIONS, REVISION_STATUS_LABELS } from "@/lib/appwrite"
import { AppSidebar } from "@/components/app-sidebar"
import { useSettings } from "@/components/settings-provider"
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
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { FileDownloadLink } from "@/components/file-download-link"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Loading03Icon,
  CheckmarkCircle02Icon,
  MailSendIcon,
  Download04Icon,
  FileVideoIcon,
  InvoiceIcon,
  RepeatIcon,
} from "@hugeicons/core-free-icons"

const STATUSES = ["pending_payment", "paid", "in_progress", "review", "delivered", "completed"]
const STATUS_LABELS: Record<string, string> = {
  pending_payment: "Awaiting Payment",
  paid: "Paid",
  in_progress: "In Progress",
  review: "In Review",
  delivered: "Delivered",
  completed: "Completed",
}


type Submission = {
  $id: string
  $createdAt: string
  status: string
  videoStyle: string
  customStyle?: string
  duration: number
  assetFileIds: string[]
  customerNotes: string
  userId: string
  inspirationUrl?: string
  voiceover?: string
  music?: string
  colorStyle?: string
}

const PREF_LABELS: Record<string, string> = {
  none: "None",
  voiceover: "Voiceover / speaker",
  music: "With music",
  natural: "Natural",
  vibrant: "Vibrant",
  monochrome: "Black & white",
  warm: "Warm tones",
  cool: "Cool tones",
  brand: "Brand colours",
}

type Message = {
  $id: string
  $createdAt: string
  $updatedAt: string
  senderType: "admin" | "customer"
  content: string
  attachmentFileIds: string[]
}

type Deliverable = {
  $id: string
  $createdAt: string
  fileIds: string[]
  fileNames: string[]
  adminNotes: string
}

type Order = {
  $id: string
  digistoreOrderId: string
}

type Revision = {
  $id: string
  $createdAt: string
  requestNumber: number
  customerNotes: string
  status: "open" | "in_progress" | "resolved"
  adminResponse: string
}

export default function ProjectDetailPage() {
  const router = useRouter()
  const { id } = useParams<{ id: string }>()
  const { settings } = useSettings()
  const teamLabel = `${settings.branding.siteName || "Acme Studio"} Team`

  const [userId, setUserId] = React.useState<string | null>(null)
  const [submission, setSubmission] = React.useState<Submission | null>(null)
  const [order, setOrder] = React.useState<Order | null>(null)
  const [messages, setMessages] = React.useState<Message[]>([])
  const [deliverables, setDeliverables] = React.useState<Deliverable[]>([])
  const [revisions, setRevisions] = React.useState<Revision[]>([])
  const [loading, setLoading] = React.useState(true)

  const [messageText, setMessageText] = React.useState("")
  const [sending, setSending] = React.useState(false)
  const [loadingInvoice, setLoadingInvoice] = React.useState(false)

  const [revisionText, setRevisionText] = React.useState("")
  const [requestingRevision, setRequestingRevision] = React.useState(false)
  const [revisionError, setRevisionError] = React.useState<string | null>(null)

  React.useEffect(() => {
    account.get().then((u) => {
      setUserId(u.$id)
      Promise.all([
        databases.getDocument(DB, Collections.submissions, id),
        databases.listDocuments(DB, Collections.messages, [
          Query.equal("submissionId", id),
          Query.orderAsc("$createdAt"),
        ]),
        databases.listDocuments(DB, Collections.deliverables, [
          Query.equal("submissionId", id),
        ]),
        databases.listDocuments(DB, Collections.orders, [
          Query.equal("submissionId", id),
          Query.limit(1),
        ]),
        databases.listDocuments(DB, Collections.revisions, [
          Query.equal("submissionId", id),
          Query.orderAsc("$createdAt"),
        ]),
      ])
        .then(([sub, msgs, dels, ords, revs]) => {
          setSubmission(sub as unknown as Submission)
          setMessages(msgs.documents as unknown as Message[])
          setDeliverables(dels.documents as unknown as Deliverable[])
          setOrder((ords.documents[0] as unknown as Order) ?? null)
          setRevisions(revs.documents as unknown as Revision[])
          // Mark the thread as read by the customer
          databases
            .updateDocument(DB, Collections.submissions, id, {
              customerLastReadAt: new Date().toISOString(),
            })
            .catch(() => {})
        })
        .catch(() => {})
        .finally(() => setLoading(false))
    }).catch(() => {
      router.replace("/login")
    })
  }, [id, router])

  // Live updates: new messages, deliveries, and status changes appear instantly
  React.useEffect(() => {
    const unsub = client.subscribe(
      [
        `databases.${DB}.collections.${Collections.messages}.documents`,
        `databases.${DB}.collections.${Collections.deliverables}.documents`,
        `databases.${DB}.collections.${Collections.revisions}.documents`,
        `databases.${DB}.collections.${Collections.submissions}.documents.${id}`,
      ],
      (response) => {
        const events = response.events as string[]
        const payload = response.payload as Record<string, unknown>
        const isCreate = events.some((e) => e.endsWith(".create"))
        const isUpdate = events.some((e) => e.endsWith(".update"))

        if (payload.$collectionId === Collections.messages && payload.submissionId === id) {
          if (isCreate) {
            setMessages((prev) =>
              prev.some((m) => m.$id === payload.$id) ? prev : [...prev, payload as unknown as Message]
            )
          } else if (isUpdate) {
            setMessages((prev) =>
              prev.map((m) => (m.$id === payload.$id ? (payload as unknown as Message) : m))
            )
          }
        } else if (payload.$collectionId === Collections.deliverables && payload.submissionId === id && isCreate) {
          setDeliverables((prev) =>
            prev.some((d) => d.$id === payload.$id) ? prev : [...prev, payload as unknown as Deliverable]
          )
        } else if (payload.$collectionId === Collections.revisions && payload.submissionId === id) {
          if (isCreate) {
            setRevisions((prev) =>
              prev.some((r) => r.$id === payload.$id) ? prev : [...prev, payload as unknown as Revision]
            )
          } else if (isUpdate) {
            setRevisions((prev) =>
              prev.map((r) => (r.$id === payload.$id ? (payload as unknown as Revision) : r))
            )
          }
        } else if (payload.$collectionId === Collections.submissions && payload.$id === id) {
          setSubmission(payload as unknown as Submission)
        }
      }
    )
    return () => unsub()
  }, [id])

  const sendMessage = async () => {
    if (!messageText.trim() || !userId) return
    setSending(true)
    try {
      const doc = await databases.createDocument(
        DB,
        Collections.messages,
        ID.unique(),
        {
          submissionId: id,
          senderId: userId,
          senderType: "customer",
          content: messageText.trim(),
          attachmentFileIds: [],
        },
        [Permission.read(Role.user(userId))]
      )
      setMessages((prev) => [...prev, doc as unknown as Message])
      setMessageText("")
      // Flag the submission so the admin sees an unread indicator
      databases
        .updateDocument(DB, Collections.submissions, id, {
          lastCustomerMessageAt: new Date().toISOString(),
        })
        .catch(() => {})
    } finally {
      setSending(false)
    }
  }

  const requestRevision = async () => {
    if (!revisionText.trim()) return
    setRequestingRevision(true)
    setRevisionError(null)
    try {
      const jwt = await account.createJWT()
      const res = await fetch("/api/revisions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-appwrite-jwt": jwt.jwt },
        body: JSON.stringify({ submissionId: id, customerNotes: revisionText.trim() }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setRevisions((prev) =>
        prev.some((r) => r.$id === data.revision.$id) ? prev : [...prev, data.revision as Revision]
      )
      setRevisionText("")
    } catch (err) {
      setRevisionError(err instanceof Error ? err.message : "Could not submit your revision request.")
    } finally {
      setRequestingRevision(false)
    }
  }

  const getInvoice = async () => {
    setLoadingInvoice(true)
    try {
      const jwt = await account.createJWT()
      const res = await fetch("/api/invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-appwrite-jwt": jwt.jwt },
        body: JSON.stringify({ submissionId: id }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      const invoices = (data.invoices ?? []) as Array<{ invoice_url: string }>
      if (invoices.length === 0) {
        alert("No invoice is available yet for this order.")
        return
      }
      invoices.forEach((inv) => window.open(inv.invoice_url, "_blank", "noopener,noreferrer"))
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not load the invoice.")
    } finally {
      setLoadingInvoice(false)
    }
  }

  const styleLabel = (s: string) =>
    s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())

  if (loading) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <div className="flex flex-1 items-center justify-center">
            <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-6 animate-spin text-muted-foreground" />
          </div>
        </SidebarInset>
      </SidebarProvider>
    )
  }

  if (!submission) return null

  const currentStep = STATUSES.indexOf(submission.status)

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
                  <BreadcrumbLink href="/dashboard/projects">Projects</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>{id.slice(0, 8)}…</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-6 p-6 pt-0 max-w-3xl mx-auto w-full">
          {/* Status timeline */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Project Status</span>
                <Badge>{STATUS_LABELS[submission.status] ?? submission.status}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-1 overflow-x-auto pb-2">
                {STATUSES.map((s, i) => {
                  const done = i < currentStep
                  const active = i === currentStep
                  return (
                    <React.Fragment key={s}>
                      <div className="flex flex-col items-center gap-1 min-w-[60px]">
                        <div className={`flex h-7 w-7 items-center justify-center rounded-full text-xs ${done ? "bg-primary text-primary-foreground" : active ? "border-2 border-primary text-primary" : "border border-muted-foreground/30 text-muted-foreground"}`}>
                          {done ? <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={2} className="size-4" /> : i + 1}
                        </div>
                        <span className={`text-[10px] text-center leading-tight ${active ? "font-medium" : "text-muted-foreground"}`}>
                          {STATUS_LABELS[s]}
                        </span>
                      </div>
                      {i < STATUSES.length - 1 && <div className="flex-1 h-px bg-border min-w-[8px]" />}
                    </React.Fragment>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          {/* Project details */}
          <Card>
            <CardHeader>
              <CardTitle>Project Details</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-muted-foreground">Style</p>
                <p className="font-medium">{submission.videoStyle === "other" && submission.customStyle ? submission.customStyle : styleLabel(submission.videoStyle)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Duration</p>
                <p className="font-medium">{submission.duration} seconds</p>
              </div>
              <div>
                <p className="text-muted-foreground">Submitted</p>
                <p className="font-medium">{new Date(submission.$createdAt).toLocaleDateString()}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Assets</p>
                <p className="font-medium">{submission.assetFileIds?.length ?? 0} files</p>
              </div>
              <div>
                <p className="text-muted-foreground">Voiceover</p>
                <p className="font-medium">{PREF_LABELS[submission.voiceover ?? "none"] ?? "—"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Music</p>
                <p className="font-medium">{PREF_LABELS[submission.music ?? "music"] ?? "—"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Colour style</p>
                <p className="font-medium">{PREF_LABELS[submission.colorStyle ?? "natural"] ?? "—"}</p>
              </div>
              {submission.inspirationUrl && (
                <div className="col-span-2">
                  <p className="text-muted-foreground">Inspiration video{submission.inspirationUrl.includes("\n") ? "s" : ""}</p>
                  <div className="flex flex-col gap-1">
                    {submission.inspirationUrl.split("\n").filter(Boolean).map((url) => (
                      <a
                        key={url}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-primary underline break-all"
                      >
                        {url}
                      </a>
                    ))}
                  </div>
                </div>
              )}
              {submission.customerNotes && (
                <div className="col-span-2">
                  <p className="text-muted-foreground">Your brief</p>
                  <p className="mt-1 rounded-lg bg-muted/50 p-3 text-sm">{submission.customerNotes}</p>
                </div>
              )}
              {submission.assetFileIds?.length > 0 && (
                <div className="col-span-2">
                  <p className="text-muted-foreground mb-2">Uploaded assets</p>
                  <div className="flex flex-wrap gap-2">
                    {submission.assetFileIds.map((fId) => (
                      <FileDownloadLink
                        key={fId}
                        bucketId={Buckets.customerAssets}
                        fileId={fId}
                        className="flex items-center gap-2 rounded border px-3 py-1.5 text-xs hover:bg-muted transition-colors disabled:opacity-50"
                      >
                        <HugeiconsIcon icon={Download04Icon} strokeWidth={2} className="size-3" />
                        {fId.slice(0, 8)}
                      </FileDownloadLink>
                    ))}
                  </div>
                </div>
              )}
              {order && (
                <div className="col-span-2 border-t pt-3">
                  <Button variant="outline" size="sm" onClick={getInvoice} disabled={loadingInvoice} className="gap-2">
                    {loadingInvoice ? (
                      <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-4 animate-spin" />
                    ) : (
                      <HugeiconsIcon icon={InvoiceIcon} strokeWidth={2} className="size-4" />
                    )}
                    Get Invoice
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Deliverables */}
          {deliverables.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Your Videos</span>
                  <Badge variant="secondary">
                    {deliverables.reduce((n, d) => n + d.fileIds.length, 0)} delivered
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {[...deliverables]
                  .sort((a, b) => new Date(b.$createdAt).getTime() - new Date(a.$createdAt).getTime())
                  .map((d) => (
                    <div key={d.$id} className="rounded-lg border p-4">
                      <div className="flex items-center gap-2 mb-2 text-xs text-muted-foreground">
                        <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={2} className="size-3.5 text-green-600" />
                        <span>Delivered {new Date(d.$createdAt).toLocaleString()}</span>
                      </div>
                      {d.adminNotes && <p className="text-sm mb-3 text-muted-foreground">{d.adminNotes}</p>}
                      <div className="flex flex-wrap gap-2">
                        {d.fileIds.map((fId, i) => (
                          <FileDownloadLink
                            key={fId}
                            bucketId={Buckets.deliverables}
                            fileId={fId}
                            download
                            className="flex items-center gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-sm font-medium hover:bg-muted transition-colors disabled:opacity-50"
                          >
                            <HugeiconsIcon icon={FileVideoIcon} strokeWidth={2} className="size-4" />
                            <span className="max-w-[200px] truncate">{d.fileNames?.[i] || "Download Video"}</span>
                          </FileDownloadLink>
                        ))}
                      </div>
                    </div>
                  ))}
              </CardContent>
            </Card>
          )}

          {/* Revisions — available once the first video is delivered */}
          {deliverables.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Revisions</span>
                  <Badge variant="secondary">{revisions.length} of {MAX_REVISIONS} used</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <p className="text-sm text-muted-foreground">
                  Your project includes up to {MAX_REVISIONS} rounds of revisions. Describe the
                  changes you&apos;d like and the team will update your video.
                </p>

                {revisions.length > 0 && (
                  <div className="flex flex-col gap-3">
                    {[...revisions]
                      .sort((a, b) => a.requestNumber - b.requestNumber)
                      .map((r) => (
                        <div key={r.$id} className="rounded-lg border p-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium">Revision {r.requestNumber}</span>
                            <Badge
                              variant={r.status === "resolved" ? "default" : "secondary"}
                              className={r.status === "resolved" ? "bg-green-600 hover:bg-green-600" : ""}
                            >
                              {REVISION_STATUS_LABELS[r.status] ?? r.status}
                            </Badge>
                          </div>
                          <p className="text-sm whitespace-pre-wrap">{r.customerNotes}</p>
                          <p className="text-[10px] text-muted-foreground mt-1">
                            Requested {new Date(r.$createdAt).toLocaleString()}
                          </p>
                          {r.adminResponse && (
                            <div className="mt-3 rounded-lg bg-muted/50 p-3">
                              <p className="text-xs font-semibold mb-1 text-muted-foreground">{teamLabel}</p>
                              <p className="text-sm whitespace-pre-wrap">{r.adminResponse}</p>
                            </div>
                          )}
                        </div>
                      ))}
                  </div>
                )}

                {revisions.length < MAX_REVISIONS ? (
                  <div className="flex flex-col gap-2 border-t pt-4">
                    <textarea
                      value={revisionText}
                      onChange={(e) => setRevisionText(e.target.value)}
                      placeholder="What would you like us to change?"
                      rows={3}
                      className="w-full rounded-lg border bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                    {revisionError && <p className="text-xs text-destructive">{revisionError}</p>}
                    <Button
                      onClick={requestRevision}
                      disabled={requestingRevision || !revisionText.trim()}
                      className="gap-2 self-start"
                    >
                      {requestingRevision ? (
                        <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-4 animate-spin" />
                      ) : (
                        <HugeiconsIcon icon={RepeatIcon} strokeWidth={2} className="size-4" />
                      )}
                      Request Revision ({MAX_REVISIONS - revisions.length} left)
                    </Button>
                  </div>
                ) : (
                  <p className="rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground border-t">
                    You&apos;ve used all {MAX_REVISIONS} revisions for this project. Need more
                    changes? Send us a message below.
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {/* Message thread */}
          <Card>
            <CardHeader>
              <CardTitle>Messages</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {messages.length === 0 && (
                <p className="text-sm text-muted-foreground">No messages yet. Ask a question or share more details.</p>
              )}
              <div className="flex flex-col gap-3 max-h-96 overflow-y-auto">
                {messages.map((m) => (
                  <div key={m.$id} className={`flex ${m.senderType === "customer" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${m.senderType === "customer" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                      {m.senderType === "admin" && (
                        <p className="text-xs font-semibold mb-1 opacity-70">{teamLabel}</p>
                      )}
                      <p>{m.content}</p>
                      <p className={`text-[10px] mt-1 ${m.senderType === "customer" ? "opacity-70" : "text-muted-foreground"}`}>
                        {new Date(m.$createdAt).toLocaleString()}
                        {new Date(m.$updatedAt).getTime() - new Date(m.$createdAt).getTime() > 2000 && " · edited"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex gap-2 pt-2 border-t">
                <textarea
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder="Send a message to the team…"
                  rows={2}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault()
                      sendMessage()
                    }
                  }}
                  className="flex-1 rounded-lg border bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
                <Button onClick={sendMessage} disabled={sending || !messageText.trim()} size="sm" className="self-end">
                  <HugeiconsIcon icon={MailSendIcon} strokeWidth={2} className="size-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
