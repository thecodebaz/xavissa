import {
  adminCredentialsConfigured,
  createAdminSession,
  verifyAdminCredentials,
} from "@/lib/admin-session"

export async function POST(request: Request) {
  if (!adminCredentialsConfigured()) {
    return Response.json(
      { message: "Configure as credenciais do administrador no ambiente." },
      { status: 503 }
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ message: "Pedido de login inválido." }, { status: 400 })
  }

  if (
    typeof body !== "object" ||
    body === null ||
    !("email" in body) ||
    typeof body.email !== "string" ||
    !("password" in body) ||
    typeof body.password !== "string" ||
    body.email.length > 254 ||
    body.password.length > 256
  ) {
    return Response.json({ message: "Pedido de login inválido." }, { status: 400 })
  }

  if (!verifyAdminCredentials(body.email, body.password)) {
    return Response.json(
      { message: "Email ou palavra-passe incorrectos." },
      { status: 401 }
    )
  }

  await createAdminSession(body.email.trim())
  return Response.json({ email: body.email.trim() })
}
