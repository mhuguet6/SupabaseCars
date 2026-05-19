"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Car, Flag, Lightbulb, Settings, Trophy } from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { NavUser } from "./nav-user"

const nav = [
  { href: "/garage", label: "Garage", icon: Car },
  { href: "/sessions", label: "Sessions", icon: Flag },
  { href: "/records", label: "Records", icon: Trophy },
  { href: "/tracks", label: "Track insights", icon: Lightbulb },
  { href: "/settings", label: "Settings", icon: Settings },
]

export function AppSidebar({
  user,
}: {
  user: { email: string; displayName: string | null }
}) {
  const pathname = usePathname()

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <Link
          href="/garage"
          className="flex items-center gap-2 px-2 py-3 font-semibold tracking-tight"
        >
          <Flag className="size-5" />
          <span className="group-data-[collapsible=icon]:hidden">
            Race Telemetry Garage
          </span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {nav.map((item) => {
                const isActive =
                  pathname === item.href || pathname.startsWith(item.href + "/")
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      isActive={isActive}
                      render={<Link href={item.href} />}
                    >
                      <item.icon />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
    </Sidebar>
  )
}
