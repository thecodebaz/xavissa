import { forwardAdminJsonRequest, forwardAdminRequest } from "@/lib/admin-api"

export async function GET() {
  return forwardAdminRequest("agents", "GET")
}

export async function POST(request: Request) {
  return forwardAdminJsonRequest("agents", "POST", request)
}
