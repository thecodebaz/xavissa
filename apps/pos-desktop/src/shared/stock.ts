import { z } from "zod"

export const adjustStockInputSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().min(1).optional(),
  newQuantity: z.number().nonnegative(),
})

export type AdjustStockInput = z.infer<typeof adjustStockInputSchema>
