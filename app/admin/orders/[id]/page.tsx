"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import {
  databases,
  storage,
  client,
  DB,
  Collections,
  Buckets,
  ID,
  Query,
  Permission,
  Role,
  account,
  ADMINS_TEAM_ID,
  STATUS_LABELS,
  MAX_REVISIONS,
  REVISION_STATUS_LABELS,
} from "@/lib/appwrite"
import { AdminSidebar } from "@/components/admin-sidebar"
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { FileDownloadLink } from "@/components/file-download-link"
import { AutoGenPanel } from "@/components/admin-autogen-panel"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Loading03Icon,
  MailSendIcon,
  Download04Icon,
  Upload01Icon,
  CheckmarkCircle02Icon,
  Delete02Icon,
  FileVideoIcon,
  Edit02Icon,
  RepeatIcon,
  Alert02Icon,
} from "@hugeicons/core-free-icons"

const STATUS_OPTIONS = ["pending_payment", "paid", "in_progress", "review", "delivered", "completed"]

type Submission = {
  $id: string
  $createdAt: string
  status: string
  videoStyle: string
  customStyle?: string
  format?: string
  duration: number
  assetFileIds: string[]
  customerNotes: string
  userId: string
  customerLastReadAt?: string
  inspirationUrl?: string
  voiceover?: string
  music?: string
  colorStyle?: string
  apimageTaskId?: string
  autoGenStatus?: string
  autoGenError?: string
  autoGenFileId?: string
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
type Order = {
  $id: string
  buyerEmail: string
  buyerName: string
  amount: number
  currency: string
  digistoreOrderId: string
  paymentDate: string
  refundedAmount?: number
  refundStatus?: "none" | "partial" | "full"
}
type Message = {
  $id: string
  $createdAt: string
  $updatedAt: string
  senderType: "admin" | "customer"
  content: string
}
type Deliverable = {
  $id: string
  $createdAt: string
  fileIds: string[]
  fileNames: string[]
  adminNotes: string
}
type Revision = {
  $id: string
  $createdAt: string
  requestNumber: number
  customerNotes: string
  status: "open" | "in_progress" | "resolved"
  adminResponse: string
}

export default function AdminOrderDetailPage() {
  const { id } = useParams<{ id: string }>()

  const [adminId, setAdminId] = React.useState<string | null>(null)
  const [submission, setSubmission] = React.useState<Submission | null>(null)
  const [order, setOrder] = React.useState<Order | null>(null)
  const [messages, setMessages] = React.useState<Message[]>([])
  const [deliverables, setDeliverables] = React.useState<Deliverable[]>([])
  const [revisions, setRevisions] = React.useState<Revision[]>([])
  const [loading, setLoading] = React.useState(true)

  const [revisionDrafts, setRevisionDrafts] = React.useState<Record<string, string>>({})
  const [savingRevisionId, setSavingRevisionId] = React.useState<string | null>(null)

  const [messageText, setMessageText] = React.useState("")
  const [sending, setSending] = React.useState(false)
  const [savingStatus, setSavingStatus] = React.useState(false)
  const [editingId, setEditingId] = React.useState<string | null>(null)
  const [editText, setEditText] = React.useState("")

  const [deliveryFiles, setDeliveryFiles] = React.useState<{ file: File; fileId: string }[]>([])
  const [deliveryNotes, setDeliveryNotes] = React.useState("")
  const [uploading, setUploading] = React.useState(false)
  const [delivering, setDelivering] = React.useState(false)

  const [refundAmount, setRefundAmount] = React.useState("")
  const [paymentAction, setPaymentAction] = React.useState<null | "resend" | "partial" | "full">(null)
  const [refundOpen, setRefundOpen] = React.useState(false)
  const [refundMode, setRefundMode] = React.useState<"partial" | "full">("full")
  const [refundStep, setRefundStep] = React.useState<"choose" | "confirm">("choose")

  const load = React.useCallback(() => {
    Promise.all([
      databases.getDocument(DB, Collections.submissions, id),
      databases.listDocuments(DB, Collections.orders, [Query.equal("submissionId", id)]),
      databases.listDocuments(DB, Collections.messages, [Query.equal("submissionId", id), Query.orderAsc("$createdAt")]),
      databases.listDocuments(DB, Collections.deliverables, [Query.equal("submissionId", id)]),
      databases.listDocuments(DB, Collections.revisions, [Query.equal("submissionId", id), Query.orderAsc("$createdAt")]),
    ]).then(([sub, ords, msgs, dels, revs]) => {
      setSubmission(sub as unknown as Submission)
      setOrder((ords.documents[0] as unknown as Order) ?? null)
      setMessages(msgs.documents as unknown as Message[])
      setDeliverables(dels.documents as unknown as Deliverable[])
      setRevisions(revs.documents as unknown as Revision[])
      // Mark the thread as read by the admin team
      databases
        .updateDocument(DB, Collections.submissions, id, {
          adminLastReadAt: new Date().toISOString(),
        })
        .catch(() => {})
    }).catch(() => {}).finally(() => setLoading(false))
  }, [id])

  React.useEffect(() => {
    account.get().then((u) => setAdminId(u.$id)).catch(() => {})
    load()
  }, [load])

  // Live updates: customer messages and status changes appear instantly
  React.useEffect(() => {
    const unsub = client.subscribe(
      [
        `databases.${DB}.collections.${Collections.messages}.documents`,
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

  const round2 = (n: number) => Math.round(n * 100) / 100

  const styleLabel = (s: string) =>
    s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())

  const updateStatus = async (status: string) => {
    if (!submission) return
    setSavingStatus(true)
    try {
      await databases.updateDocument(DB, Collections.submissions, submission.$id, { status })
      setSubmission({ ...submission, status })
    } finally {
      setSavingStatus(false)
    }
  }

  const sendMessage = async () => {
    if (!messageText.trim() || !submission) return
    setSending(true)
    try {
      const jwt = await account.createJWT()
      const res = await fetch("/api/admin/message", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-appwrite-jwt": jwt.jwt },
        body: JSON.stringify({ submissionId: id, content: messageText.trim() }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setMessages((prev) =>
        prev.some((m) => m.$id === data.message.$id) ? prev : [...prev, data.message as Message]
      )
      setMessageText("")
    } catch (err) {
      console.error("Send message failed:", err)
    } finally {
      setSending(false)
    }
  }

  const startEdit = (m: Message) => {
    setEditingId(m.$id)
    setEditText(m.content)
  }

  const saveEdit = async () => {
    if (!editingId || !editText.trim()) return
    const id_ = editingId
    const newContent = editText.trim()
    try {
      // Admin can update message rows via the admins team's table permission
      const doc = await databases.updateDocument(DB, Collections.messages, id_, {
        content: newContent,
      })
      setMessages((prev) => prev.map((m) => (m.$id === id_ ? (doc as unknown as Message) : m)))
    } catch (err) {
      console.error("Edit failed:", err)
    } finally {
      setEditingId(null)
      setEditText("")
    }
  }

  const adminPost = async (url: string, body: Record<string, unknown>) => {
    const jwt = await account.createJWT()
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-appwrite-jwt": jwt.jwt },
      body: JSON.stringify(body),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error)
    return data
  }

  const updateRevision = async (
    revisionId: string,
    changes: { status?: string; adminResponse?: string }
  ) => {
    setSavingRevisionId(revisionId)
    try {
      const data = await adminPost("/api/admin/revision", { revisionId, ...changes })
      setRevisions((prev) => prev.map((r) => (r.$id === revisionId ? (data.revision as Revision) : r)))
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not update the revision.")
    } finally {
      setSavingRevisionId(null)
    }
  }

  const resendInvoice = async () => {
    if (!order?.digistoreOrderId) return
    setPaymentAction("resend")
    try {
      await adminPost("/api/admin/resend-invoice", { purchaseId: order.digistoreOrderId })
      alert("Invoice email resent to the customer.")
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to resend invoice.")
    } finally {
      setPaymentAction(null)
    }
  }

  const openRefundDialog = () => {
    // If a partial refund was already made, a full refund is no longer allowed.
    const partialOnly = (order?.refundedAmount ?? 0) > 0
    setRefundMode(partialOnly ? "partial" : "full")
    setRefundAmount("")
    setRefundStep("choose")
    setRefundOpen(true)
  }

  const refund = async () => {
    if (!order?.digistoreOrderId) return
    const mode = refundMode
    const remaining = round2(order.amount - (order.refundedAmount ?? 0))
    if (mode === "full" && (order.refundedAmount ?? 0) > 0) {
      alert("A partial refund was already made — only a further partial refund is allowed.")
      setRefundStep("choose")
      return
    }
    if (mode === "partial" && (Number(refundAmount) <= 0 || round2(Number(refundAmount)) > remaining)) {
      alert(`Refund amount must be between 0 and ${remaining} ${order.currency}.`)
      setRefundStep("choose")
      return
    }
    setPaymentAction(mode)
    try {
      await adminPost("/api/admin/refund", {
        orderId: order.$id,
        purchaseId: order.digistoreOrderId,
        mode,
        amount: mode === "partial" ? refundAmount : undefined,
      })
      alert(mode === "partial" ? "Partial refund processed." : "Purchase refunded.")
      setRefundAmount("")
      setRefundOpen(false)
      load()
    } catch (err) {
      alert(err instanceof Error ? err.message : "Refund failed.")
    } finally {
      setPaymentAction(null)
    }
  }

  const handleDeliveryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    if (!files.length || !submission) return
    setUploading(true)
    try {
      const results: { file: File; fileId: string }[] = []
      for (const file of files) {
        // Admin uploads with team permissions (a session can't grant another
        // user's permission). Customers download via the /api/file-token route,
        // which authorizes by deliverable ownership server-side.
        const res = await storage.createFile(
          Buckets.deliverables,
          ID.unique(),
          file,
          [
            Permission.read(Role.team(ADMINS_TEAM_ID)),
            Permission.update(Role.team(ADMINS_TEAM_ID)),
            Permission.delete(Role.team(ADMINS_TEAM_ID)),
          ]
        )
        results.push({ file, fileId: res.$id })
      }
      setDeliveryFiles((prev) => [...prev, ...results])
    } finally {
      setUploading(false)
      e.target.value = ""
    }
  }

  const removeDeliveryFile = (fileId: string) => {
    storage.deleteFile(Buckets.deliverables, fileId).catch(() => {})
    setDeliveryFiles((prev) => prev.filter((f) => f.fileId !== fileId))
  }

  const submitDelivery = async () => {
    if (!submission || deliveryFiles.length === 0) return
    setDelivering(true)
    try {
      const jwt = await account.createJWT()
      const res = await fetch("/api/admin/deliver", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-appwrite-jwt": jwt.jwt },
        body: JSON.stringify({
          submissionId: id,
          fileIds: deliveryFiles.map((f) => f.fileId),
          fileNames: deliveryFiles.map((f) => f.file.name),
          adminNotes: deliveryNotes,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setDeliveryFiles([])
      setDeliveryNotes("")
      load()
    } catch (err) {
      console.error("Delivery failed:", err)
    } finally {
      setDelivering(false)
    }
  }

  if (loading) {
    return (
      <SidebarProvider>
        <AdminSidebar />
        <SidebarInset>
          <div className="flex flex-1 items-center justify-center">
            <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-6 animate-spin text-muted-foreground" />
          </div>
        </SidebarInset>
      </SidebarProvider>
    )
  }
  if (!submission) return null

  const refundedAmount = order?.refundedAmount ?? 0
  const refundRemaining = order ? round2(order.amount - refundedAmount) : 0
  const fullyRefunded = order?.refundStatus === "full" || (order != null && refundRemaining <= 0)
  const partialOnly = refundedAmount > 0 && !fullyRefunded
  const refundExceedsTotal =
    refundMode === "partial" &&
    !!order &&
    !!refundAmount &&
    round2(Number(refundAmount)) > refundRemaining

  return (
    <SidebarProvider>
      <AdminSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 data-vertical:h-4 data-vertical:self-auto" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href="/admin">Admin</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink href="/admin/orders">Orders</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>{id.slice(0, 8)}…</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        <div className="grid flex-1 gap-6 p-6 pt-0 lg:grid-cols-2">
          {/* LEFT: submission + order info */}
          <div className="flex flex-col gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Project Brief</CardTitle>
                <Badge>{STATUS_LABELS[submission.status] ?? submission.status}</Badge>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-muted-foreground">Style</p>
                  <p className="font-medium">{submission.videoStyle === "other" && submission.customStyle ? submission.customStyle : styleLabel(submission.videoStyle)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Format</p>
                  <p className="font-medium">{submission.format === "9:16" ? "Vertical (9:16)" : "Landscape (16:9)"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Duration</p>
                  <p className="font-medium">{submission.duration} seconds</p>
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
                <div>
                  <p className="text-muted-foreground">Submitted</p>
                  <p className="font-medium">{new Date(submission.$createdAt).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Customer ID</p>
                  <p className="font-mono text-xs">{submission.userId.slice(0, 12)}…</p>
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
                    <p className="text-muted-foreground">Brief</p>
                    <p className="mt-1 rounded-lg bg-muted/50 p-3">{submission.customerNotes}</p>
                  </div>
                )}
                {submission.assetFileIds?.length > 0 && (
                  <div className="col-span-2">
                    <p className="text-muted-foreground mb-2">Customer assets ({submission.assetFileIds.length})</p>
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
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Payment</CardTitle></CardHeader>
              <CardContent className="text-sm">
                {order ? (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-muted-foreground">Customer</p>
                      <p className="font-medium">{order.buyerName || "—"}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Email</p>
                      <p className="font-medium break-all">{order.buyerEmail}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Amount</p>
                      <p className="font-medium">{order.amount} {order.currency}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">DS24 Order</p>
                      <p className="font-mono text-xs">{order.digistoreOrderId || "—"}</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-muted-foreground">No payment received yet.</p>
                )}

                {order?.digistoreOrderId && (refundedAmount > 0 || fullyRefunded) && (
                  <div className="mt-4 flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-2 text-xs">
                    <HugeiconsIcon
                      icon={fullyRefunded ? CheckmarkCircle02Icon : Alert02Icon}
                      strokeWidth={2}
                      className={`size-4 ${fullyRefunded ? "text-green-600" : "text-amber-600"}`}
                    />
                    <span className="text-muted-foreground">
                      {fullyRefunded
                        ? `Fully refunded (${round2(refundedAmount)} ${order.currency}).`
                        : `Partially refunded ${round2(refundedAmount)} of ${order.amount} ${order.currency} — ${refundRemaining} ${order.currency} remaining.`}
                    </span>
                  </div>
                )}

                {order?.digistoreOrderId && (
                  <div className="mt-4 grid grid-cols-2 gap-2 border-t pt-4">
                    {/* Resend invoice — single button, confirm step */}
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={paymentAction !== null}
                          className="gap-2"
                        >
                          {paymentAction === "resend" ? (
                            <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-4 animate-spin" />
                          ) : (
                            <HugeiconsIcon icon={MailSendIcon} strokeWidth={2} className="size-4" />
                          )}
                          Resend Invoice
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Resend invoice email?</AlertDialogTitle>
                          <AlertDialogDescription>
                            The invoice for this purchase will be re-sent to{" "}
                            <span className="font-medium text-foreground">{order.buyerEmail}</span>.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={resendInvoice}>
                            Resend invoice
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>

                    {/* Refund — opens dialog to choose full/partial then confirm */}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={openRefundDialog}
                      disabled={paymentAction !== null || fullyRefunded}
                      className="gap-2 text-destructive hover:text-destructive"
                    >
                      {paymentAction !== null && paymentAction !== "resend" ? (
                        <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-4 animate-spin" />
                      ) : (
                        <HugeiconsIcon icon={RepeatIcon} strokeWidth={2} className="size-4" />
                      )}
                      {fullyRefunded ? "Refunded" : partialOnly ? "Refund More" : "Refund"}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* RIGHT: actions */}
          <div className="flex flex-col gap-6">
            {/* Status control */}
            <Card>
              <CardHeader><CardTitle>Update Status</CardTitle></CardHeader>
              <CardContent className="flex items-center gap-3">
                <Select value={submission.status} onValueChange={updateStatus} disabled={savingStatus}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((s) => (
                      <SelectItem key={s} value={s}>{STATUS_LABELS[s] ?? s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {submission.status !== "completed" && (
                  <Button variant="outline" onClick={() => updateStatus("completed")} disabled={savingStatus} className="gap-2 whitespace-nowrap">
                    <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={2} className="size-4" />
                    Mark Complete
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* AI auto-generation */}
            <AutoGenPanel submission={submission} onChanged={load} />

            {/* Delivery history */}
            {deliverables.length > 0 && (
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Delivery History</CardTitle>
                  <Badge variant="secondary">
                    {deliverables.reduce((n, d) => n + d.fileIds.length, 0)} file(s)
                  </Badge>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  {[...deliverables]
                    .sort((a, b) => new Date(b.$createdAt).getTime() - new Date(a.$createdAt).getTime())
                    .map((d) => (
                      <div key={d.$id} className="rounded-lg border p-3">
                        <div className="flex items-center gap-2 mb-2 text-xs text-muted-foreground">
                          <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={2} className="size-3.5 text-green-600" />
                          <span>Delivered {new Date(d.$createdAt).toLocaleString()}</span>
                        </div>
                        {d.adminNotes && <p className="text-sm mb-2">{d.adminNotes}</p>}
                        <div className="flex flex-wrap gap-2">
                          {d.fileIds.map((fId, i) => (
                            <FileDownloadLink
                              key={fId}
                              bucketId={Buckets.deliverables}
                              fileId={fId}
                              download
                              className="flex items-center gap-2 rounded border px-3 py-1.5 text-xs hover:bg-muted transition-colors disabled:opacity-50"
                            >
                              <HugeiconsIcon icon={FileVideoIcon} strokeWidth={2} className="size-3.5" />
                              <span className="max-w-[180px] truncate">{d.fileNames?.[i] || `File ${i + 1}`}</span>
                            </FileDownloadLink>
                          ))}
                        </div>
                      </div>
                    ))}
                </CardContent>
              </Card>
            )}

            {/* Deliver */}
            <Card>
              <CardHeader><CardTitle>Deliver Videos</CardTitle></CardHeader>
              <CardContent className="flex flex-col gap-3">
                <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-muted-foreground/30 p-6 text-center cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition-colors">
                  <HugeiconsIcon icon={Upload01Icon} strokeWidth={1.5} className="size-8 text-muted-foreground" />
                  <span className="text-sm font-medium">Upload finished videos</span>
                  <span className="text-xs text-muted-foreground">MP4, MOV, ZIP</span>
                  <input type="file" multiple className="hidden" accept="video/*,.zip" onChange={handleDeliveryUpload} disabled={uploading} />
                  {uploading && (
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">
                      <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-3 animate-spin" /> Uploading…
                    </span>
                  )}
                </label>

                {deliveryFiles.map((f) => (
                  <div key={f.fileId} className="flex items-center gap-3 rounded-lg border p-2.5">
                    <HugeiconsIcon icon={FileVideoIcon} strokeWidth={2} className="size-4 text-muted-foreground" />
                    <span className="flex-1 truncate text-sm">{f.file.name}</span>
                    <button onClick={() => removeDeliveryFile(f.fileId)} className="text-muted-foreground hover:text-destructive">
                      <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} className="size-4" />
                    </button>
                  </div>
                ))}

                <textarea
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  placeholder="Message to the customer about this delivery (optional)…"
                  rows={2}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
                <Button onClick={submitDelivery} disabled={delivering || deliveryFiles.length === 0} className="gap-2">
                  {delivering ? (
                    <><HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-4 animate-spin" /> Delivering…</>
                  ) : (
                    <>Send {deliveryFiles.length || ""} to customer</>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Revisions */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Revisions</CardTitle>
                <Badge variant="secondary">{revisions.length} of {MAX_REVISIONS} used</Badge>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {revisions.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    The customer hasn&apos;t requested any revisions yet.
                  </p>
                )}
                {[...revisions]
                  .sort((a, b) => a.requestNumber - b.requestNumber)
                  .map((r) => {
                    const draft = revisionDrafts[r.$id] ?? r.adminResponse ?? ""
                    return (
                      <div key={r.$id} className="rounded-lg border p-4 flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">Revision {r.requestNumber}</span>
                          <Badge
                            variant={r.status === "resolved" ? "default" : "secondary"}
                            className={r.status === "resolved" ? "bg-green-600 hover:bg-green-600" : ""}
                          >
                            {REVISION_STATUS_LABELS[r.status] ?? r.status}
                          </Badge>
                        </div>
                        <p className="rounded-lg bg-muted/50 p-3 text-sm whitespace-pre-wrap">{r.customerNotes}</p>
                        <p className="text-[10px] text-muted-foreground -mt-1">
                          Requested {new Date(r.$createdAt).toLocaleString()}
                        </p>

                        <textarea
                          value={draft}
                          onChange={(e) =>
                            setRevisionDrafts((prev) => ({ ...prev, [r.$id]: e.target.value }))
                          }
                          placeholder="Reply to the customer about this revision (optional)…"
                          rows={2}
                          className="w-full rounded-lg border bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/50"
                        />

                        <div className="flex flex-wrap items-center gap-2">
                          <Select
                            value={r.status}
                            onValueChange={(status) => updateRevision(r.$id, { status })}
                            disabled={savingRevisionId === r.$id}
                          >
                            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {Object.entries(REVISION_STATUS_LABELS).map(([value, label]) => (
                                <SelectItem key={value} value={value}>{label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateRevision(r.$id, { adminResponse: draft })}
                            disabled={savingRevisionId === r.$id || draft === (r.adminResponse ?? "")}
                            className="gap-2"
                          >
                            {savingRevisionId === r.$id && (
                              <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-4 animate-spin" />
                            )}
                            Save Reply
                          </Button>
                        </div>
                      </div>
                    )
                  })}
              </CardContent>
            </Card>

            {/* Messages */}
            <Card>
              <CardHeader><CardTitle>Messages</CardTitle></CardHeader>
              <CardContent className="flex flex-col gap-4">
                {messages.length === 0 && (
                  <p className="text-sm text-muted-foreground">No messages yet.</p>
                )}
                <div className="flex flex-col gap-3 max-h-72 overflow-y-auto">
                  {messages.map((m) => {
                    const isAdmin = m.senderType === "admin"
                    const edited =
                      new Date(m.$updatedAt).getTime() - new Date(m.$createdAt).getTime() > 2000
                    const seen =
                      isAdmin &&
                      submission.customerLastReadAt &&
                      new Date(submission.customerLastReadAt).getTime() >= new Date(m.$createdAt).getTime()
                    return (
                      <div key={m.$id} className={`group flex ${isAdmin ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${isAdmin ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                          {!isAdmin && <p className="text-xs font-semibold mb-1 opacity-70">Customer</p>}
                          {editingId === m.$id ? (
                            <div className="flex flex-col gap-2">
                              <textarea
                                value={editText}
                                onChange={(e) => setEditText(e.target.value)}
                                rows={2}
                                className="w-56 rounded-md border bg-background px-2 py-1 text-sm text-foreground resize-none focus:outline-none"
                              />
                              <div className="flex gap-2">
                                <button onClick={saveEdit} className="text-xs underline">Save</button>
                                <button onClick={() => setEditingId(null)} className="text-xs underline opacity-70">Cancel</button>
                              </div>
                            </div>
                          ) : (
                            <p>{m.content}</p>
                          )}
                          <div className="flex items-center gap-1.5 mt-1">
                            <span className={`text-[10px] ${isAdmin ? "opacity-70" : "text-muted-foreground"}`}>
                              {new Date(m.$createdAt).toLocaleString()}
                              {edited && " · edited"}
                            </span>
                            {isAdmin && (
                              <span className="text-[10px] opacity-70">· {seen ? "Seen" : "Sent"}</span>
                            )}
                            {isAdmin && editingId !== m.$id && (
                              <button
                                onClick={() => startEdit(m)}
                                className="ml-1 opacity-0 group-hover:opacity-70 hover:!opacity-100 transition-opacity"
                                title="Edit message"
                              >
                                <HugeiconsIcon icon={Edit02Icon} strokeWidth={2} className="size-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
                <div className="flex gap-2 pt-2 border-t">
                  <textarea
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Reply to the customer…"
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
        </div>

        {/* Refund dialog: choose full/partial, then confirm (double confirmation) */}
        <Dialog open={refundOpen} onOpenChange={(o) => paymentAction === null && setRefundOpen(o)}>
          <DialogContent className="sm:max-w-md">
            {refundStep === "choose" ? (
              <>
                <DialogHeader>
                  <DialogTitle>Refund purchase</DialogTitle>
                  <DialogDescription>
                    {partialOnly
                      ? `${round2(refundedAmount)} ${order?.currency ?? ""} already refunded — ${refundRemaining} ${order?.currency ?? ""} remaining to refund.`
                      : `Choose how much to refund${order ? ` of ${order.amount} ${order.currency}` : ""}.`}
                  </DialogDescription>
                </DialogHeader>
                <div className="flex flex-col gap-3 py-2">
                  <button
                    type="button"
                    onClick={() => !partialOnly && setRefundMode("full")}
                    disabled={partialOnly}
                    className={`rounded-lg border p-3 text-left text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${refundMode === "full" ? "border-primary bg-primary/5 ring-1 ring-primary" : "enabled:hover:bg-muted/50"}`}
                  >
                    <span className="font-medium">Full refund</span>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {partialOnly
                        ? "Not available — a partial refund was already made."
                        : `Refund the entire purchase amount${order ? ` (${order.amount} ${order.currency})` : ""}.`}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRefundMode("partial")}
                    className={`rounded-lg border p-3 text-left text-sm transition-colors ${refundMode === "partial" ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-muted/50"}`}
                  >
                    <span className="font-medium">Partial refund</span>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Refund a specific amount (up to {refundRemaining} {order?.currency ?? ""}).
                    </p>
                    {refundMode === "partial" && (
                      <div className="mt-2 flex flex-col gap-1" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            max={refundRemaining}
                            step="0.01"
                            autoFocus
                            value={refundAmount}
                            onChange={(e) => setRefundAmount(e.target.value)}
                            placeholder="Amount"
                            className={`w-32 rounded-md border bg-background px-2 py-1.5 text-sm focus:outline-none focus:ring-2 ${refundExceedsTotal ? "border-destructive focus:ring-destructive/50" : "focus:ring-primary/50"}`}
                          />
                          <span className="text-xs text-muted-foreground">{order?.currency}</span>
                        </div>
                        {refundExceedsTotal && (
                          <p className="text-xs text-destructive">
                            Cannot exceed the remaining {refundRemaining} {order?.currency ?? ""}.
                          </p>
                        )}
                      </div>
                    )}
                  </button>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setRefundOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    onClick={() => setRefundStep("confirm")}
                    disabled={
                      refundMode === "partial" &&
                      (!refundAmount || Number(refundAmount) <= 0 || refundExceedsTotal)
                    }
                  >
                    Continue
                  </Button>
                </DialogFooter>
              </>
            ) : (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2 text-destructive">
                    <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} className="size-5" />
                    Confirm refund
                  </DialogTitle>
                  <DialogDescription>
                    {refundMode === "full"
                      ? `You are about to fully refund this purchase${order ? ` (${order.amount} ${order.currency})` : ""}. This cannot be undone.`
                      : `You are about to refund ${refundAmount} ${order?.currency ?? ""} of this purchase. This cannot be undone.`}
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setRefundStep("choose")}
                    disabled={paymentAction !== null}
                  >
                    Back
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={refund}
                    disabled={paymentAction !== null}
                    className="gap-2"
                  >
                    {paymentAction !== null && paymentAction !== "resend" && (
                      <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-4 animate-spin" />
                    )}
                    {refundMode === "full" ? "Refund fully" : `Refund ${refundAmount} ${order?.currency ?? ""}`}
                  </Button>
                </DialogFooter>
              </>
            )}
          </DialogContent>
        </Dialog>
      </SidebarInset>
    </SidebarProvider>
  )
}
