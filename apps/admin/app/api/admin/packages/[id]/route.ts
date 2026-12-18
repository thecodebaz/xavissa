import { forwardAdminJsonRequest, forwardAdminRequest } from "@/lib/admin-api"

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params
  return forwardAdminJsonRequest(
    `packages/${encodeURIComponent(id)}`,
    "PATCH",
    request
  )
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params
  return forwardAdminRequest(`packages/${encodeURIComponent(id)}`, "DELETE")
}
