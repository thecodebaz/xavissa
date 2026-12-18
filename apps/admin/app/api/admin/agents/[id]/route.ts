import { forwardAdminJsonRequest, forwardAdminRequest } from "@/lib/admin-api"

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params
  return forwardAdminJsonRequest(
    `agents/${encodeURIComponent(id)}`,
    "PATCH",
    request
  )
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params
  return forwardAdminRequest(`agents/${encodeURIComponent(id)}`, "DELETE")
}
