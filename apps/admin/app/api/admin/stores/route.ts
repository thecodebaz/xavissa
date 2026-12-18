import { forwardAdminJsonRequest, forwardAdminRequest } from "@/lib/admin-api"

export async function GET() {
  return forwardAdminRequest("stores", "GET")
}

export async function POST(request: Request) {
  return forwardAdminJsonRequest("stores", "POST", request)
}
