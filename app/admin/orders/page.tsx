"use client"

import * as React from "react"
import Link from "next/link"
import { databases, DB, Collections, Query, STATUS_LABELS } from "@/lib/appwrite"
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
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowRight01Icon, Loading03Icon } from "@hugeicons/core-free-icons"

type Submission = {
  $id: string
  $createdAt: string
  status: string
  videoStyle: string
  duration: number
  userId: string
  lastCustomerMessageAt?: string
  adminLastReadAt?: string
}

function hasUnread(s: Submission) {
  if (!s.lastCustomerMessageAt) return false
  if (!s.adminLastReadAt) return true
  return new Date(s.lastCustomerMessageAt).getTime() > new Date(s.adminLastReadAt).getTime()
}

type Order = {
  $id: string
  submissionId: string
  buyerEmail: string
  buyerName: string
  amount: number
  currency: string
  digistoreOrderId: string
}

const STATUS_VARIANTS: Record<string, "default" | "secondary" | "outline"> = {
  pending_payment: "secondary",
  paid: "secondary",
  in_progress: "default",
  review: "default",
  delivered: "default",
  completed: "outline",
}

const STATUS_FILTERS = ["all", "paid", "in_progress", "review", "delivered", "completed", "pending_payment"]

export default function AdminOrdersPage() {
  const [submissions, setSubmissions] = React.useState<Submission[]>([])
  const [orders, setOrders] = React.useState<Record<string, Order>>({})
  const [loading, setLoading] = React.useState(true)
  const [filter, setFilter] = React.useState("all")
  const [search, setSearch] = React.useState("")

  React.useEffect(() => {
    Promise.all([
      databases.listDocuments(DB, Collections.submissions, [Query.orderDesc("$createdAt"), Query.limit(500)]),
      databases.listDocuments(DB, Collections.orders, [Query.limit(500)]),
    ])
      .then(([subs, ords]) => {
        setSubmissions(subs.documents as unknown as Submission[])
        const map: Record<string, Order> = {}
        for (const o of ords.documents as unknown as Order[]) {
          map[o.submissionId] = o
        }
        setOrders(map)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const styleLabel = (s: string) =>
    s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())

  const filtered = submissions.filter((s) => {
    if (filter !== "all" && s.status !== filter) return false
    if (search) {
      const order = orders[s.$id]
      const haystack = `${s.$id} ${order?.buyerEmail ?? ""} ${order?.digistoreOrderId ?? ""}`.toLowerCase()
      if (!haystack.includes(search.toLowerCase())) return false
    }
    return true
  })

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
                  <BreadcrumbPage>Orders</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-4 p-6 pt-0">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Input
              placeholder="Search by email, order ID, project ID…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-xs"
            />
            <div className="flex flex-wrap gap-1">
              {STATUS_FILTERS.map((f) => (
                <Button
                  key={f}
                  variant={filter === f ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFilter(f)}
                  className="text-xs"
                >
                  {f === "all" ? "All" : STATUS_LABELS[f] ?? f}
                </Button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed py-20 text-center text-muted-foreground">
              No matching projects
            </div>
          ) : (
            <div className="rounded-xl border overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Customer</th>
                    <th className="px-4 py-3 font-medium hidden md:table-cell">Style</th>
                    <th className="px-4 py-3 font-medium hidden lg:table-cell">Duration</th>
                    <th className="px-4 py-3 font-medium hidden lg:table-cell">Amount</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((s) => {
                    const order = orders[s.$id]
                    return (
                      <tr key={s.$id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                          <span className="inline-flex items-center gap-2">
                            {hasUnread(s) && (
                              <span
                                className="size-2 rounded-full bg-primary"
                                title="New customer message"
                                aria-label="New customer message"
                              />
                            )}
                            {new Date(s.$createdAt).toLocaleDateString()}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {order ? (
                            <div>
                              <p className="font-medium">{order.buyerName || "—"}</p>
                              <p className="text-xs text-muted-foreground">{order.buyerEmail}</p>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">No payment yet</span>
                          )}
                        </td>
                        <td className="px-4 py-3 hidden md:table-cell">{styleLabel(s.videoStyle)}</td>
                        <td className="px-4 py-3 hidden lg:table-cell">{s.duration}s</td>
                        <td className="px-4 py-3 hidden lg:table-cell">
                          {order ? `${order.amount} ${order.currency}` : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={STATUS_VARIANTS[s.status] ?? "outline"}>
                            {STATUS_LABELS[s.status] ?? s.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button variant="ghost" size="sm" asChild>
                            <Link href={`/admin/orders/${s.$id}`}>
                              <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-4" />
                            </Link>
                          </Button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
