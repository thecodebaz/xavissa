import { createHash, createHmac, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"

const cookieName = "xavissa-admin-session"
const sessionLifetimeSeconds = 8 * 60 * 60

type AdminSession = {
  email: string
  expiresAt: number
}

export function adminCredentialsConfigured(): boolean {
  const sessionSecret = process.env.XAVISSA_ADMIN_SESSION_SECRET
  return Boolean(
    process.env.XAVISSA_ADMIN_EMAIL &&
      process.env.XAVISSA_ADMIN_PASSWORD &&
      sessionSecret &&
      sessionSecret.length >= 32
  )
}

export function verifyAdminCredentials(email: string, password: string) {
  const expectedEmail = process.env.XAVISSA_ADMIN_EMAIL
  const expectedPassword = process.env.XAVISSA_ADMIN_PASSWORD
  if (!expectedEmail || !expectedPassword) {
    return false
  }

  return (
    constantTimeStringEqual(
      email.trim().toLocaleLowerCase(),
      expectedEmail.trim().toLocaleLowerCase()
    ) &&
    constantTimeStringEqual(password, expectedPassword)
  )
}

export async function readAdminSession(): Promise<AdminSession | null> {
  const token = (await cookies()).get(cookieName)?.value
  if (!token) {
    return null
  }

  return verifySessionToken(token)
}

export async function createAdminSession(email: string): Promise<void> {
  const secret = process.env.XAVISSA_ADMIN_SESSION_SECRET
  if (!secret || secret.length < 32) {
    throw new Error(
      "XAVISSA_ADMIN_SESSION_SECRET must contain at least 32 characters."
    )
  }

  const expiresAt = Date.now() + sessionLifetimeSeconds * 1000
  const encodedPayload = Buffer.from(
    JSON.stringify({ email, expiresAt })
  ).toString("base64url")
  const signature = createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url")

  const cookieStore = await cookies()
  cookieStore.set(cookieName, `${encodedPayload}.${signature}`, {
    httpOnly: true,
    maxAge: sessionLifetimeSeconds,
    path: "/",
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
  })
}

export async function deleteAdminSession(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete(cookieName)
}

function verifySessionToken(token: string): AdminSession | null {
  const secret = process.env.XAVISSA_ADMIN_SESSION_SECRET
  const expectedEmail = process.env.XAVISSA_ADMIN_EMAIL
  if (!secret || secret.length < 32 || !expectedEmail) {
    return null
  }

  const [encodedPayload, receivedSignature, extra] = token.split(".")
  if (!encodedPayload || !receivedSignature || extra !== undefined) {
    return null
  }

  const expectedSignature = createHmac("sha256", secret)
    .update(encodedPayload)
    .digest()
  const actualSignature = Buffer.from(receivedSignature, "base64url")
  if (
    actualSignature.length !== expectedSignature.length ||
    !timingSafeEqual(actualSignature, expectedSignature)
  ) {
    return null
  }

  let payload: unknown
  try {
    payload = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    )
  } catch {
    return null
  }

  if (
    typeof payload !== "object" ||
    payload === null ||
    !("email" in payload) ||
    typeof payload.email !== "string" ||
    !("expiresAt" in payload) ||
    typeof payload.expiresAt !== "number" ||
    payload.expiresAt <= Date.now() ||
    !constantTimeStringEqual(
      payload.email.toLocaleLowerCase(),
      expectedEmail.trim().toLocaleLowerCase()
    )
  ) {
    return null
  }

  return { email: payload.email, expiresAt: payload.expiresAt }
}

function constantTimeStringEqual(left: string, right: string): boolean {
  const leftHash = createHash("sha256").update(left).digest()
  const rightHash = createHash("sha256").update(right).digest()
  return timingSafeEqual(leftHash, rightHash)
}
