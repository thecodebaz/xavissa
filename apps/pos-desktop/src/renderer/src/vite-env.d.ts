/// <reference types="vite/client" />

import type { CatalogProduct } from "../../shared/catalog"
import type {
  CashShiftSummary,
  CloseCashShiftInput,
  OpenCashShiftInput,
} from "../../shared/cash-shifts"
import type { AdjustStockInput } from "../../shared/stock"
import type { CreateSaleInput, Sale } from "../../shared/sales"
import type {
  LocalUser,
  PinAuthenticationResult,
  ProvisioningResult,
} from "../../shared/auth"
import type { SetupConfig } from "../../shared/setup-config"

declare global {
  interface ImportMetaEnv {
    readonly VITE_XAVISSA_API_URL?: string
  }

  interface Window {
    xavissa?: {
      getAppVersion: () => Promise<string>
      getSetupConfig: () => Promise<SetupConfig | null>
      getDeviceId: () => Promise<string>
      getLocalUser: () => Promise<LocalUser | null>
      authenticatePin: (pin: string) => Promise<PinAuthenticationResult>
      provisionLocalSetup: (
        configuration: SetupConfig,
        registration: ProvisioningResult,
        pin: string
      ) => Promise<{ configuration: SetupConfig; user: LocalUser }>
      getProducts: () => Promise<CatalogProduct[]>
      createSale: (input: CreateSaleInput, userId: string) => Promise<Sale>
      getCurrentCashShift: () => Promise<CashShiftSummary | null>
      openCashShift: (
        input: OpenCashShiftInput,
        userId: string
      ) => Promise<CashShiftSummary>
      closeCashShift: (
        input: CloseCashShiftInput,
        userId: string
      ) => Promise<CashShiftSummary>
      adjustStock: (input: AdjustStockInput, userId: string) => Promise<CatalogProduct>
      listRecentSales: (limit?: number) => Promise<Sale[]>
      listClosedCashShifts: (limit?: number) => Promise<CashShiftSummary[]>
    }
  }
}

export {}
