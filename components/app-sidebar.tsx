"use client"

import * as React from "react"
import Link from "next/link"
import { BrandLogo } from "@/components/brand-logo"
import { useSettings } from "@/components/settings-provider"
import { useRouter, usePathname } from "next/navigation"
import { useTheme } from "next-themes"
import { account } from "@/lib/appwrite"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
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
import { AccountSettingsDialog } from "@/components/modals/account-settings-dialog"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Home01Icon,
  Add01Icon,
  Folder01Icon,
  UnfoldMoreIcon,
  LogoutIcon,
  CheckmarkBadgeIcon,
  Sun03Icon,
  Moon02Icon,
  HelpCircleIcon,
} from "@hugeicons/core-free-icons"

const NAV_ITEMS = [
  { title: "Dashboard", href: "/dashboard", icon: Home01Icon },
  { title: "Order New Video", href: "/dashboard/new-project", icon: Add01Icon },
  { title: "My Projects", href: "/dashboard/projects", icon: Folder01Icon },
]

function NavUser({
  userId,
  name,
  email,
  onNameEmailChange,
}: {
  userId: string
  name: string
  email: string
  onNameEmailChange?: (next: { name: string; email: string }) => void
}) {
  const router = useRouter()
  // Support contact from Admin → Settings → Content → Footer
  const { settings } = useSettings()
  const supportEmail = settings.content.footer.contactEmail?.trim() || "mail@example.com"
  const { isMobile } = useSidebar()
  const { resolvedTheme, setTheme } = useTheme()
  const isDark = resolvedTheme === "dark"
  const [settingsOpen, setSettingsOpen] = React.useState(false)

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
            <DropdownMenuItem
              onSelect={(e) => {
                e.preventDefault()
                setSettingsOpen(true)
              }}
            >
              <HugeiconsIcon icon={CheckmarkBadgeIcon} strokeWidth={2} />
              Account
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={(e) => {
                e.preventDefault()
                setTheme(isDark ? "light" : "dark")
              }}
            >
              <HugeiconsIcon icon={isDark ? Sun03Icon : Moon02Icon} strokeWidth={2} />
              {isDark ? "Light mode" : "Dark mode"}
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <a href={`mailto:${supportEmail}`}>
                <HugeiconsIcon icon={HelpCircleIcon} strokeWidth={2} />
                Get help
              </a>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive">
              <HugeiconsIcon icon={LogoutIcon} strokeWidth={2} />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>

      <AccountSettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        user={{ id: userId, name, email }}
        onUserUpdate={onNameEmailChange}
      />
    </SidebarMenu>
  )
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname()
  const [user, setUser] = React.useState<{ id: string; name: string; email: string } | null>(null)

  React.useEffect(() => {
    account.get().then((u) => setUser({ id: u.$id, name: u.name, email: u.email })).catch(() => {})
  }, [])

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <div className="flex h-12 items-center px-3 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
          <Link href="/" className="flex items-center">
            <span className="group-data-[collapsible=icon]:hidden">
              <BrandLogo width={100} height={22} />
            </span>
            <span className="hidden group-data-[collapsible=icon]:block">
              <BrandLogo variant="icon" width={24} height={24} />
            </span>
          </Link>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarMenu>
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(item.href)
              return (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton asChild isActive={active} tooltip={item.title}>
                    <Link href={item.href}>
                      <HugeiconsIcon icon={item.icon} strokeWidth={2} />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        {user && (
          <NavUser
            userId={user.id}
            name={user.name}
            email={user.email}
            onNameEmailChange={(next) => setUser((u) => (u ? { ...u, ...next } : u))}
          />
        )}
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  )
}
