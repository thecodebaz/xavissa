import { redirect } from "next/navigation"

import { AdminLogin } from "@/components/admin-login"
import { readAdminSession } from "@/lib/admin-session"

export default async function Page() {
  const session = await readAdminSession()

  if (session) {
    redirect("/stores")
  }

  return <AdminLogin />
}
