import type { ReactNode } from "react"
import { redirect } from "next/navigation"

import { AdminShell } from "@/components/admin-shell"
import { readAdminSession } from "@/lib/admin-session"

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode
}) {
  const session = await readAdminSession()

  if (!session) {
    redirect("/")
  }

  return <AdminShell adminEmail={session.email}>{children}</AdminShell>
}
