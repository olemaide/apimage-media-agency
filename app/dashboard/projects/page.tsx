"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { EmptyFolderVisual } from "@/components/empty-folder-visual"
import { account, databases, DB, Collections, Query } from "@/lib/appwrite"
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
import { Badge } from "@/components/ui/badge"
import { HugeiconsIcon } from "@hugeicons/react"
import { Add01Icon, ArrowRight01Icon, Loading03Icon } from "@hugeicons/core-free-icons"

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  pending_payment: "Awaiting Payment",
  paid: "Paid",
  in_progress: "In Progress",
  review: "In Review",
  delivered: "Delivered",
  completed: "Completed",
}

const STATUS_VARIANTS: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  draft: "outline",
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

export default function ProjectsPage() {
  const router = useRouter()
  const [submissions, setSubmissions] = React.useState<Submission[]>([])
  const [loading, setLoading] = React.useState(true)
  const [emptyHover, setEmptyHover] = React.useState(false)

  React.useEffect(() => {
    account.get().then((user) => {
      databases.listDocuments(DB, Collections.submissions, [
        Query.equal("userId", user.$id),
        Query.orderDesc("$createdAt"),
      ])
        .then((res) => setSubmissions(res.documents as unknown as Submission[]))
        .catch(() => {})
        .finally(() => setLoading(false))
    }).catch(() => {
      router.replace("/login")
    })
  }, [router])

  const styleLabel = (s: string) =>
    s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())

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
                  <BreadcrumbPage>My Projects</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-6 p-6 pt-0">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold">My Projects</h1>
              <p className="text-sm text-muted-foreground">Track all your video production orders</p>
            </div>
            <Button asChild className="gap-2">
              <Link href="/dashboard/new-project">
                <HugeiconsIcon icon={Add01Icon} strokeWidth={2} className="size-4" />
                Order New Video
              </Link>
            </Button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <HugeiconsIcon icon={Loading03Icon} strokeWidth={2} className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : submissions.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed py-20 text-center">
              <EmptyFolderVisual hovered={emptyHover} />
              <p className="text-muted-foreground">No projects yet</p>
              <Button
                asChild
                className="gap-2"
                onMouseEnter={() => setEmptyHover(true)}
                onMouseLeave={() => setEmptyHover(false)}
              >
                <Link href="/dashboard/new-project">
                  <HugeiconsIcon icon={Add01Icon} strokeWidth={2} className="size-4" />
                  Start your first project
                </Link>
              </Button>
            </div>
          ) : (
            <div className="rounded-xl border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Project</th>
                    <th className="px-4 py-3 font-medium hidden sm:table-cell">Style</th>
                    <th className="px-4 py-3 font-medium hidden md:table-cell">Duration</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium hidden lg:table-cell">Created</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {submissions.map((s) => (
                    <tr key={s.$id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-2">
                          {hasUnread(s) && (
                            <span
                              className="size-2 rounded-full bg-primary"
                              title="New message"
                              aria-label="New message"
                            />
                          )}
                          {s.$id.slice(0, 8)}…
                        </span>
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell">{styleLabel(s.videoStyle)}</td>
                      <td className="px-4 py-3 hidden md:table-cell">{s.duration}s</td>
                      <td className="px-4 py-3">
                        <Badge variant={STATUS_VARIANTS[s.status] ?? "outline"}>
                          {STATUS_LABELS[s.status] ?? s.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground">
                        {new Date(s.$createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/dashboard/projects/${s.$id}`}>
                            <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-4" />
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
