import { readAdminSession } from "./admin-session"

export type AdminRequestMethod = "GET" | "POST" | "PATCH" | "DELETE"

export async function forwardAdminRequest(
  path: string,
  method: AdminRequestMethod,
  body?: unknown
): Promise<Response> {
  const session = await readAdminSession()
  if (!session) {
    return Response.json({ message: "Sessão administrativa inválida." }, { status: 401 })
  }

  const apiKey = process.env.XAVISSA_ADMIN_API_KEY
  if (!apiKey || apiKey.length < 32) {
    return Response.json(
      {
        message:
          "Configure uma chave interna de acesso à API com pelo menos 32 caracteres.",
      },
      { status: 503 }
    )
  }

  const apiBaseUrl = process.env.XAVISSA_API_URL || "http://localhost:3001"
  let response: Response
  try {
    response = await fetch(`${apiBaseUrl}/admin/${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        "X-Xavissa-Admin-Key": apiKey,
      },
      ...(method !== "GET" ? { body: JSON.stringify(body) } : {}),
      cache: "no-store",
    })
  } catch {
    return Response.json(
      { message: "Não foi possível contactar a API. Verifique se está activa." },
      { status: 502 }
    )
  }

  const responseBody = await response.text()
  return new Response(responseBody, {
    status: response.status,
    headers: {
      "Content-Type":
        response.headers.get("content-type") || "application/json",
      "Cache-Control": "no-store",
    },
  })
}

export async function forwardAdminJsonRequest(
  path: string,
  method: "POST" | "PATCH",
  request: Request
): Promise<Response> {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json(
      { message: "Os dados enviados não são um JSON válido." },
      { status: 400 }
    )
  }

  return forwardAdminRequest(path, method, body)
}
