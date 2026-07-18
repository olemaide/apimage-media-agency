"use client"

import * as React from "react"
import Link from "next/link"
import { BrandLogo } from "@/components/brand-logo"
import { AdminSettingsDialog } from "@/components/admin-settings/admin-settings-dialog"
import { useRouter, usePathname } from "next/navigation"
import { account, client, databases, DB, Collections, Query, OPEN_STATUSES } from "@/lib/appwrite"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuBadge,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  DashboardSquare01Icon,
  PackageIcon,
  UnfoldMoreIcon,
  LogoutIcon,
  Home01Icon,
  Settings02Icon,
} from "@hugeicons/core-free-icons"

const NAV_ITEMS = [
  { title: "Overview", href: "/admin", icon: DashboardSquare01Icon },
  { title: "Orders", href: "/admin/orders", icon: PackageIcon },
]

function AdminUser({ name, email }: { name: string; email: string }) {
  const router = useRouter()
  const { isMobile } = useSidebar()

  const initials = name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()

  const handleLogout = async () => {
    try {
      await account.deleteSession("current")
    } finally {
      router.replace("/login")
    }
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <Avatar className="h-8 w-8 rounded-lg">
                <AvatarFallback className="rounded-lg text-xs">{initials || "?"}</AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{name}</span>
                <span className="truncate text-xs text-muted-foreground">{email}</span>
              </div>
              <HugeiconsIcon icon={UnfoldMoreIcon} strokeWidth={2} className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-56"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-sm">
                <Avatar className="h-8 w-8 rounded-lg">
                  <AvatarFallback className="rounded-lg text-xs">{initials || "?"}</AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left leading-tight">
                  <span className="truncate font-medium">{name}</span>
                  <span className="truncate text-xs text-muted-foreground">{email}</span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/dashboard">
                <HugeiconsIcon icon={Home01Icon} strokeWidth={2} />
                Customer view
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive">
              <HugeiconsIcon icon={LogoutIcon} strokeWidth={2} />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

export function AdminSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname()
  const [user, setUser] = React.useState<{ name: string; email: string } | null>(null)
  const [openCount, setOpenCount] = React.useState(0)
  const [settingsOpen, setSettingsOpen] = React.useState(false)

  React.useEffect(() => {
    account.get().then((u) => setUser({ name: u.name, email: u.email })).catch(() => {})
  }, [])

  React.useEffect(() => {
    const refresh = () => {
      databases
        .listDocuments(DB, Collections.submissions, [
          Query.equal("status", OPEN_STATUSES),
          Query.limit(1),
        ])
        .then((res) => setOpenCount(res.total))
        .catch(() => {})
    }
    refresh()
    // Keep the count live as orders change status
    const unsub = client.subscribe(
      `databases.${DB}.collections.${Collections.submissions}.documents`,
      () => refresh()
    )
    return () => unsub()
  }, [])

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <div className="flex h-12 items-center justify-between px-3 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
          <Link href="/admin" className="flex items-center">
            <span className="group-data-[collapsible=icon]:hidden">
              <BrandLogo width={100} height={22} />
            </span>
            <span className="hidden group-data-[collapsible=icon]:block">
              <BrandLogo variant="icon" width={24} height={24} />
            </span>
          </Link>
          <Badge variant="secondary" className="text-[10px] group-data-[collapsible=icon]:hidden">Admin</Badge>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Management</SidebarGroupLabel>
          <SidebarMenu>
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href)
              return (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton asChild isActive={active} tooltip={item.title}>
                    <Link href={item.href}>
                      <HugeiconsIcon icon={item.icon} strokeWidth={2} />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                  {item.href === "/admin/orders" && openCount > 0 && (
                    <SidebarMenuBadge className="bg-primary/20 text-primary rounded-full min-w-5 h-5 justify-center px-1.5 pointer-events-none">
                      {openCount}
                    </SidebarMenuBadge>
                  )}
                </SidebarMenuItem>
              )
            })}
            {/* Administration Center opens as a dialog instead of a route */}
            <SidebarMenuItem>
              <SidebarMenuButton
                onClick={() => setSettingsOpen(true)}
                isActive={settingsOpen}
                tooltip="Settings"
              >
                <HugeiconsIcon icon={Settings02Icon} strokeWidth={2} />
                <span>Settings</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <AdminSettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />

      <SidebarFooter>{user && <AdminUser name={user.name} email={user.email} />}</SidebarFooter>

      <SidebarRail />
    </Sidebar>
  )
}
