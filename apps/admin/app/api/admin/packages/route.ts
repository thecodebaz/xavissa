import { forwardAdminJsonRequest, forwardAdminRequest } from "@/lib/admin-api"

export async function GET() {
  return forwardAdminRequest("packages", "GET")
}

export async function POST(request: Request) {
  return forwardAdminJsonRequest("packages", "POST", request)
}
