import {
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from "@nestjs/common"
import { timingSafeEqual } from "node:crypto"

type AdminRequest = {
  headers: Record<string, string | string[] | undefined>
}

@Injectable()
export class AdminApiKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const expectedKey = process.env.XAVISSA_ADMIN_API_KEY
    if (!expectedKey || expectedKey.length < 32) {
      throw new ServiceUnavailableException(
        "Admin API authentication requires a key with at least 32 characters."
      )
    }

    const request = context.switchToHttp().getRequest<AdminRequest>()
    const receivedKey = request.headers["x-xavissa-admin-key"]
    if (
      typeof receivedKey !== "string" ||
      !constantTimeEqual(receivedKey, expectedKey)
    ) {
      throw new UnauthorizedException("Admin authentication is required.")
    }

    return true
  }
}

function constantTimeEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left)
  const rightBuffer = Buffer.from(right)
  return (
    leftBuffer.length === rightBuffer.length &&
    timingSafeEqual(leftBuffer, rightBuffer)
  )
}
