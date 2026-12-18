"use client"

import { BookOpenIcon, LayersIcon, StoreIcon, UsersIcon } from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@workspace/ui/components/sidebar"

import { NavMain, type NavMainItem } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import { TeamSwitcher } from "@/components/team-switcher"

const managementNav: NavMainItem[] = [
  {
    title: "Lojas e licenças",
    url: "/stores",
    icon: <StoreIcon />,
  },
]

const catalogNav: NavMainItem[] = [
  {
    title: "Planos",
    url: "/plans",
    icon: <LayersIcon />,
  },
  {
    title: "Agentes",
    url: "/agents",
    icon: <UsersIcon />,
  },
]

export function AppSidebar({
  adminEmail,
  onLogout,
}: {
  adminEmail: string
  onLogout: () => void
}) {
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <TeamSwitcher name="Xavissa" plan="Administração global" />
      </SidebarHeader>
      <SidebarContent>
        <NavMain label="Gestão" items={managementNav} />
        <NavMain label="Catálogo" items={catalogNav} />
        <SidebarGroupInfo />
      </SidebarContent>
      <SidebarFooter>
        <NavUser email={adminEmail} onLogout={onLogout} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}

function SidebarGroupInfo() {
  return (
    <div className="mx-2 mt-auto rounded-xl border border-sidebar-border bg-sidebar-accent/40 p-3 text-xs text-sidebar-foreground/70 group-data-[collapsible=icon]:hidden">
      <div className="flex items-start gap-2">
        <BookOpenIcon className="mt-0.5 size-4 shrink-0" />
        <p>
          As licenças são emitidas pela API e associadas à loja no momento do
          registo.
        </p>
      </div>
    </div>
  )
}
