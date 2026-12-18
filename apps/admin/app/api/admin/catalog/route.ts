import { forwardAdminRequest } from "@/lib/admin-api"

export async function GET() {
  return forwardAdminRequest("catalog", "GET")
}
