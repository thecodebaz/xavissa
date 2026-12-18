import { z } from "zod"

export const businessTypeValues = [
  "retail",
  "boutique",
  "pharmacy",
  "restaurant",
] as const

export const businessTypeSchema = z.enum(businessTypeValues)
export type BusinessType = z.infer<typeof businessTypeSchema>

export const releaseOneBusinessTypes = [
  "retail",
  "boutique",
] as const satisfies readonly BusinessType[]

export const businessTypeLabels: Record<BusinessType, string> = {
  retail: "Mercearia / retalho",
  boutique: "Boutique",
  pharmacy: "Farmácia",
  restaurant: "Restaurante / bar",
}

const activationResponseBaseSchema = z.object({
  agentName: z.string(),
  packageName: z.string(),
  licenseStatus: z.enum(["active", "trial"]),
  expiresAt: z.string(),
  allowedBusinessTypes: z.array(businessTypeSchema),
})

const activationLimitsSchema = z.object({
  maxUsers: z.number().int().positive(),
  maxBranches: z.number().int().positive(),
  maxDevices: z.number().int().positive(),
})

const activationStoreSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  nuit: z.string(),
  address: z.string(),
  contact: z.string(),
  defaultCurrency: z.string().regex(/^[A-Z]{3}$/),
})

export const activationResponseSchema = activationResponseBaseSchema.extend({
  limits: activationLimitsSchema.optional(),
  store: activationStoreSchema.optional(),
})

export const activationLookupResponseSchema =
  activationResponseBaseSchema.extend({
    limits: activationLimitsSchema,
    store: activationStoreSchema,
  })

const setupConfigFieldsSchema = z.object({
  businessTypes: z
    .array(businessTypeSchema)
    .min(1)
    .refine(
      (businessTypes) => new Set(businessTypes).size === businessTypes.length,
      "Business types must not contain duplicates."
    ),
  storeName: z.string().min(1),
  nuit: z.string(),
  address: z.string(),
  contact: z.string(),
  branchName: z.string().min(1),
  terminalName: z.string().min(1),
  managerName: z.string().min(1),
  activation: activationResponseSchema,
})

export const setupConfigSchema = z.preprocess(
  normalizeLegacyBusinessType,
  setupConfigFieldsSchema.refine(
    (configuration) =>
      configuration.businessTypes.every((businessType) =>
        configuration.activation.allowedBusinessTypes.includes(businessType)
      ),
    {
      message: "Selected business types are not allowed by the activation.",
      path: ["businessTypes"],
    }
  )
)

export const setupConfigFileSchema = z.object({
  version: z.literal(1),
  config: setupConfigSchema,
})

export type ActivationResult = z.infer<typeof activationLookupResponseSchema>
export type SetupConfig = z.infer<typeof setupConfigSchema>

function normalizeLegacyBusinessType(value: unknown): unknown {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value) ||
    "businessTypes" in value ||
    !("businessType" in value)
  ) {
    return value
  }

  return {
    ...value,
    businessTypes: [value.businessType],
  }
}
