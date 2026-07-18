"use client"

import * as React from "react"
import Link from "next/link"
import { databases, DB, Collections, Query, STATUS_LABELS } from "@/lib/appwrite"
import { AdminSidebar } from "@/components/admin-sidebar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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

const STATUS_VARIANTS: Record<string, "default" | "secondary" | "outline"> = {
  pending_payment: "secondary",
  paid: "secondary",
  in_progress: "default",
  review: "default",
  delivered: "default",
  completed: "outline",
}

export default function AdminOverviewPage() {
  const [submissions, setSubmissions] = React.useState<Submission[]>([])
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    databases
      .listDocuments(DB, Collections.submissions, [Query.orderDesc("$createdAt"), Query.limit(100)])
      .then((res) => setSubmissions(res.documents as unknown as Submission[]))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const counts = React.useMemo(() => {
    const paid = submissions.filter((s) => s.status === "paid").length
    const active = submissions.filter((s) => ["in_progress", "review"].includes(s.status)).length
    const completed = submissions.filter((s) => ["delivered", "completed"].includes(s.status)).length
    return { total: submissions.length, paid, active, completed }
  }, [submissions])

  const styleLabel = (s: string) =>
    s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())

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
                  <BreadcrumbPage>Admin Overview</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-6 p-6 pt-0">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Total Projects</CardTitle>
                  </CardHeader>
                  <CardContent><p className="text-3xl font-bold">{counts.total}</p></CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">New (Paid)</CardTitle>
                  </CardHeader>
                  <CardContent><p className="text-3xl font-bold">{counts.paid}</p></CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">In Production</CardTitle>
                  </CardHeader>
                  <CardContent><p className="text-3xl font-bold">{counts.active}</p></CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Completed</CardTitle>
                  </CardHeader>
                  <CardContent><p className="text-3xl font-bold">{counts.completed}</p></CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Recent Projects</CardTitle>
                  <Button variant="ghost" size="sm" asChild>
                    <Link href="/admin/orders" className="gap-1 text-sm">
                      View all <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-3" />
                    </Link>
                  </Button>
                </CardHeader>
                <CardContent>
                  {submissions.length === 0 ? (
                    <p className="py-10 text-center text-sm text-muted-foreground">No projects yet</p>
                  ) : (
                    <div className="flex flex-col divide-y">
                      {submissions.slice(0, 8).map((s) => (
                        <Link
                          key={s.$id}
                          href={`/admin/orders/${s.$id}`}
                          className="flex items-center justify-between py-3 hover:opacity-70 transition-opacity"
                        >
                          <div>
                            <p className="text-sm font-medium flex items-center gap-2">
                              {hasUnread(s) && (
                                <span className="size-2 rounded-full bg-primary" title="New customer message" />
                              )}
                              {styleLabel(s.videoStyle)} · {s.duration}s
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(s.$createdAt).toLocaleString()} · {s.$id.slice(0, 8)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={STATUS_VARIANTS[s.status] ?? "outline"}>
                              {STATUS_LABELS[s.status] ?? s.status}
                            </Badge>
                            <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-4 text-muted-foreground" />
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
