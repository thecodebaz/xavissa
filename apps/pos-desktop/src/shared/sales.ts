import { z } from "zod"

import { productSaleModeSchema } from "./catalog"
import { businessTypeSchema } from "./setup-config"

export const paymentMethodSchema = z.enum(["cash"])

export const cartLineInputSchema = z.object({
  productId: z.string().min(1),
  name: z.string().min(1),
  code: z.string().min(1),
  category: z.string().min(1),
  unitLabel: z.string().min(1),
  saleMode: productSaleModeSchema,
  quantity: z.number().positive(),
  unitPriceMinor: z.number().int().nonnegative(),
  variant: z
    .object({
      id: z.string().min(1),
      label: z.string().min(1),
    })
    .optional(),
})

export const createSaleInputSchema = z.object({
  businessType: businessTypeSchema,
  paymentMethod: paymentMethodSchema,
  amountTenderedMinor: z.number().int().nonnegative(),
  lines: z.array(cartLineInputSchema).min(1),
})

export const saleLineSchema = z.object({
  id: z.string().min(1),
  productId: z.string().min(1),
  name: z.string().min(1),
  code: z.string().min(1),
  category: z.string().min(1),
  unitLabel: z.string().min(1),
  saleMode: productSaleModeSchema,
  variantLabel: z.string().nullable(),
  quantity: z.number().positive(),
  unitPriceMinor: z.number().int().nonnegative(),
  lineTotalMinor: z.number().int().nonnegative(),
})

export const saleSchema = z.object({
  id: z.string().min(1),
  saleNumber: z.number().int().positive(),
  status: z.literal("completed"),
  businessType: businessTypeSchema,
  currency: z.string().min(1),
  totalMinor: z.number().int().nonnegative(),
  paymentMethod: paymentMethodSchema,
  amountTenderedMinor: z.number().int().nonnegative(),
  changeMinor: z.number().int().nonnegative(),
  createdAt: z.string().min(1),
  createdByUserId: z.string().min(1),
  lines: z.array(saleLineSchema),
})

export type CartLineInput = z.infer<typeof cartLineInputSchema>
export type CreateSaleInput = z.infer<typeof createSaleInputSchema>
export type Sale = z.infer<typeof saleSchema>
export type PaymentMethod = z.infer<typeof paymentMethodSchema>
