import { z } from "zod"

export const pinSchema = z.string().regex(/^\d{4}$/)

export const provisioningResultSchema = z.object({
  accountId: z.uuid(),
  storeId: z.uuid(),
  branchId: z.uuid(),
  userId: z.uuid(),
  deviceId: z.uuid(),
})

export const localUserSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  role: z.enum(["owner", "manager", "cashier", "stock", "finance", "agent"]),
})

export type ProvisioningResult = z.infer<typeof provisioningResultSchema>
export type LocalUser = z.infer<typeof localUserSchema>
export type PinAuthenticationResult =
  | { success: true; user: LocalUser }
  | { success: false; retryAfterMs?: number }
