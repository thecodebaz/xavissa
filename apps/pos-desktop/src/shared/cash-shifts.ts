import { z } from "zod"

export const cashShiftStatusSchema = z.enum(["open", "closed"])

export const openCashShiftInputSchema = z.object({
  openingFloatMinor: z.number().int().nonnegative(),
})

export const closeCashShiftInputSchema = z.object({
  countedCashMinor: z.number().int().nonnegative(),
  closingNote: z.string().trim().max(280).optional(),
})

export const cashShiftSchema = z.object({
  id: z.string().min(1),
  status: cashShiftStatusSchema,
  openedAt: z.string().min(1),
  openedByUserId: z.string().min(1),
  openedByUserName: z.string().min(1),
  openingFloatMinor: z.number().int().nonnegative(),
  closedAt: z.string().nullable(),
  closedByUserId: z.string().nullable(),
  closedByUserName: z.string().nullable(),
  countedCashMinor: z.number().int().nullable(),
  expectedCashMinor: z.number().int().nullable(),
  differenceMinor: z.number().int().nullable(),
  closingNote: z.string().nullable(),
})

export const cashShiftSummarySchema = cashShiftSchema.extend({
  cashSalesTotalMinor: z.number().int().nonnegative(),
  cashSalesCount: z.number().int().nonnegative(),
  expectedCashMinor: z.number().int().nonnegative(),
})

export type OpenCashShiftInput = z.infer<typeof openCashShiftInputSchema>
export type CloseCashShiftInput = z.infer<typeof closeCashShiftInputSchema>
export type CashShift = z.infer<typeof cashShiftSchema>
export type CashShiftSummary = z.infer<typeof cashShiftSummarySchema>
