import { readAdminSession } from "@/lib/admin-session"

export async function GET() {
  const session = await readAdminSession()
  if (!session) {
    return Response.json({ message: "Sessão administrativa inválida." }, { status: 401 })
  }

  return Response.json({ email: session.email })
}
