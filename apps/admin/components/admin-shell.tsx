"use client"

import type { ReactNode } from "react"
import { usePathname, useRouter } from "next/navigation"

import { Badge } from "@workspace/ui/components/badge"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@workspace/ui/components/breadcrumb"
import { Separator } from "@workspace/ui/components/separator"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@workspace/ui/components/sidebar"

import { AppSidebar } from "@/components/app-sidebar"

const pageTitles: Record<string, string> = {
  "/stores": "Lojas e licenças",
  "/plans": "Planos",
  "/agents": "Agentes",
}

export function AdminShell({
  adminEmail,
  children,
}: {
  adminEmail: string
  children: ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const title = pageTitles[pathname] ?? "Administração"

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" })
    router.replace("/")
    router.refresh()
  }

  return (
    <SidebarProvider>
      <AppSidebar adminEmail={adminEmail} onLogout={() => void logout()} />
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem className="hidden md:block">
                <BreadcrumbLink href="/stores">Administração</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="hidden md:block" />
              <BreadcrumbItem>
                <BreadcrumbPage>{title}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <Badge
            variant="outline"
            className="ml-auto gap-1.5 text-muted-foreground"
          >
            <span className="size-1.5 rounded-full bg-emerald-500" />
            Sessão activa
          </Badge>
        </header>
        <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
