import { z } from "zod"

export const businessTypeSchema = z.enum([
  "retail",
  "boutique",
  "pharmacy",
  "restaurant",
])

export const businessTypeValues = businessTypeSchema.options

export type BusinessTypeValue = z.infer<typeof businessTypeSchema>

export const businessTypeNames: Record<BusinessTypeValue, string> = {
  retail: "Mercearia / retalho",
  boutique: "Boutique",
  pharmacy: "Farmácia",
  restaurant: "Restaurante / bar",
}

export const packageRowSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  name: z.string(),
  businessTypes: z.array(businessTypeSchema),
  maxUsers: z.number(),
  maxBranches: z.number(),
  maxDevices: z.number(),
  createdAt: z.string(),
  licenseCount: z.number(),
})

export type PackageRow = z.infer<typeof packageRowSchema>

export const agentStatusValues = ["active", "inactive"] as const

export type AgentStatusValue = (typeof agentStatusValues)[number]

export const agentStatusNames: Record<AgentStatusValue, string> = {
  active: "Activo",
  inactive: "Inactivo",
}

export const agentTypeNames: Record<string, string> = {
  technician: "Técnico",
  reseller: "Revendedor",
  partner: "Parceiro",
  demo: "Demonstração",
}

export const agentTypeValues = Object.keys(agentTypeNames)

export const agentRowSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  name: z.string(),
  type: z.string(),
  status: z.string(),
  createdAt: z.string(),
  licenseCount: z.number(),
})

export type AgentRow = z.infer<typeof agentRowSchema>

export const apiErrorSchema = z.object({
  message: z.union([z.string(), z.array(z.string())]),
})

export async function requestJson<T>(
  path: string,
  schema: z.ZodType<T>,
  init?: RequestInit
): Promise<T> {
  const response = await fetch(path, { cache: "no-store", ...init })
  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(readApiError(payload, "A operação não foi concluída."))
  }

  const parsed = schema.safeParse(payload)
  if (!parsed.success) {
    throw new Error("A API devolveu dados inválidos.")
  }

  return parsed.data
}

export function readApiError(payload: unknown, fallback: string): string {
  const parsed = apiErrorSchema.safeParse(payload)
  if (!parsed.success) {
    return fallback
  }

  return Array.isArray(parsed.data.message)
    ? parsed.data.message.join(" ")
    : parsed.data.message
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-MZ", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value))
}

export function agentTypeLabel(type: string) {
  return agentTypeNames[type] ?? type
}

export function agentStatusLabel(status: string) {
  return status in agentStatusNames
    ? agentStatusNames[status as AgentStatusValue]
    : status
}
