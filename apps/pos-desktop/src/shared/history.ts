import { z } from "zod"

import { cashShiftSummarySchema } from "./cash-shifts"
import { saleSchema } from "./sales"

export const salesHistorySchema = z.array(saleSchema)
export const shiftsHistorySchema = z.array(cashShiftSummarySchema)

export type SalesHistory = z.infer<typeof salesHistorySchema>
export type ShiftsHistory = z.infer<typeof shiftsHistorySchema>
