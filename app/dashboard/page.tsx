"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { account, databases, DB, Collections, Query } from "@/lib/appwrite"
import { AppSidebar } from "@/components/app-sidebar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { EmptyFolderVisual } from "@/components/empty-folder-visual"
import { HugeiconsIcon } from "@hugeicons/react"
import { Add01Icon, ArrowRight01Icon, Loading03Icon } from "@hugeicons/core-free-icons"

const STATUS_LABELS: Record<string, string> = {
  pending_payment: "Awaiting Payment",
  paid: "Paid",
  in_progress: "In Progress",
  review: "In Review",
  delivered: "Delivered",
  completed: "Completed",
}

const STATUS_VARIANTS: Record<string, "default" | "secondary" | "outline"> = {
  pending_payment: "secondary",
  paid: "secondary",
  in_progress: "default",
  review: "default",
  delivered: "default",
  completed: "outline",
}

type Submission = {
  $id: string
  $createdAt: string
  status: string
  videoStyle: string
  duration: number
  lastAdminMessageAt?: string
  customerLastReadAt?: string
}

function hasUnread(s: Submission) {
  if (!s.lastAdminMessageAt) return false
  if (!s.customerLastReadAt) return true
  return new Date(s.lastAdminMessageAt).getTime() > new Date(s.customerLastReadAt).getTime()
}

export default function DashboardPage() {
  const router = useRouter()
  const [userName, setUserName] = React.useState("")
  const [submissions, setSubmissions] = React.useState<Submission[]>([])
  const [loading, setLoading] = React.useState(true)
  const [emptyHover, setEmptyHover] = React.useState(false)

  React.useEffect(() => {
    account.get().then((user) => {
      setUserName(user.name)
      databases.listDocuments(DB, Collections.submissions, [
        Query.equal("userId", user.$id),
        Query.orderDesc("$createdAt"),
        Query.limit(5),
      ])
        .then((res) => setSubmissions(res.documents as unknown as Submission[]))
        .catch(() => {}) // DB not set up yet — show empty state
        .finally(() => setLoading(false))
    }).catch(() => {
      router.replace("/login") // Only redirect on auth failure
    })
  }, [router])

  const counts = React.useMemo(() => {
    const active = submissions.filter((s) =>
      ["paid", "in_progress", "review"].includes(s.status)
    ).length
    const delivered = submissions.filter((s) =>
      ["delivered", "completed"].includes(s.status)
    ).length
    return { total: submissions.length, active, delivered }
  }, [submissions])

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
                  <BreadcrumbPage>Dashboard</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-6 p-6 pt-0">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold">
                {userName ? `Welcome back, ${userName.split(" ")[0]}` : "Welcome back"}
              </h1>
              <p className="text-sm text-muted-foreground">Here's an overview of your projects</p>
            </div>
            <Button asChild className="gap-2">
              <Link href="/dashboard/new-project">
                <HugeiconsIcon icon={Add01Icon} strokeWidth={2} className="size-4" />
                Order New Video
              </Link>
            </Button>
          </div>

          {/* Stats */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Projects</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{counts.total}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">In Production</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{counts.active}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Delivered</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{counts.delivered}</p>
              </CardContent>
            </Card>
          </div>

          {/* Recent projects */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Recent Projects</CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/dashboard/projects" className="gap-1 text-sm">
                  View all <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-3" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {submissions.length === 0 ? (
                <div className="flex flex-col items-center gap-4 py-10 text-center">
                  <EmptyFolderVisual hovered={emptyHover} />
                  <div>
                    <p className="font-medium">No videos yet</p>
                    <p className="text-sm text-muted-foreground">Order your first product video</p>
                  </div>
                  <Button
                    asChild
                    className="gap-2"
                    onMouseEnter={() => setEmptyHover(true)}
                    onMouseLeave={() => setEmptyHover(false)}
                  >
                    <Link href="/dashboard/new-project">
                      <HugeiconsIcon icon={Add01Icon} strokeWidth={2} className="size-4" />
                      Order New Video
                    </Link>
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col divide-y">
                  {submissions.map((s) => (
                    <Link
                      key={s.$id}
                      href={`/dashboard/projects/${s.$id}`}
                      className="flex items-center justify-between py-3 hover:opacity-70 transition-opacity"
                    >
                      <div>
                        <p className="text-sm font-medium flex items-center gap-2">
                          {hasUnread(s) && (
                            <span className="size-2 rounded-full bg-primary" title="New message" />
                          )}
                          {styleLabel(s.videoStyle)} · {s.duration}s
                        </p>
                        <p className="text-xs text-muted-foreground">{new Date(s.$createdAt).toLocaleDateString()}</p>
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
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
