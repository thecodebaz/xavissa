import { contextBridge, ipcRenderer } from "electron"

import type {
  LocalUser,
  PinAuthenticationResult,
  ProvisioningResult,
} from "../shared/auth"
import type { CatalogProduct } from "../shared/catalog"
import type {
  CashShiftSummary,
  CloseCashShiftInput,
  OpenCashShiftInput,
} from "../shared/cash-shifts"
import type { AdjustStockInput } from "../shared/stock"
import type { CreateSaleInput, Sale } from "../shared/sales"
import type { SetupConfig } from "../shared/setup-config"

contextBridge.exposeInMainWorld("xavissa", {
  getAppVersion: () =>
    ipcRenderer.invoke("xavissa:app-version") as Promise<string>,
  getSetupConfig: () =>
    ipcRenderer.invoke("xavissa:setup:get") as Promise<SetupConfig | null>,
  getDeviceId: () =>
    ipcRenderer.invoke("xavissa:device:get-id") as Promise<string>,
  getLocalUser: () =>
    ipcRenderer.invoke("xavissa:auth:get-user") as Promise<LocalUser | null>,
  authenticatePin: (pin: string) =>
    ipcRenderer.invoke(
      "xavissa:auth:authenticate-pin",
      pin
    ) as Promise<PinAuthenticationResult>,
  provisionLocalSetup: (
    configuration: SetupConfig,
    registration: ProvisioningResult,
    pin: string
  ) =>
    ipcRenderer.invoke(
      "xavissa:setup:provision-local",
      configuration,
      registration,
      pin
    ) as Promise<{ configuration: SetupConfig; user: LocalUser }>,
  getProducts: () =>
    ipcRenderer.invoke("xavissa:catalog:get") as Promise<CatalogProduct[]>,
  createSale: (input: CreateSaleInput, userId: string) =>
    ipcRenderer.invoke("xavissa:sales:create", input, userId) as Promise<Sale>,
  getCurrentCashShift: () =>
    ipcRenderer.invoke(
      "xavissa:cash-shifts:get-current"
    ) as Promise<CashShiftSummary | null>,
  openCashShift: (input: OpenCashShiftInput, userId: string) =>
    ipcRenderer.invoke(
      "xavissa:cash-shifts:open",
      input,
      userId
    ) as Promise<CashShiftSummary>,
  closeCashShift: (input: CloseCashShiftInput, userId: string) =>
    ipcRenderer.invoke(
      "xavissa:cash-shifts:close",
      input,
      userId
    ) as Promise<CashShiftSummary>,
  adjustStock: (input: AdjustStockInput, userId: string) =>
    ipcRenderer.invoke(
      "xavissa:stock:adjust",
      input,
      userId
    ) as Promise<CatalogProduct>,
  listRecentSales: (limit?: number) =>
    ipcRenderer.invoke("xavissa:history:sales", limit) as Promise<Sale[]>,
  listClosedCashShifts: (limit?: number) =>
    ipcRenderer.invoke("xavissa:history:shifts", limit) as Promise<CashShiftSummary[]>,
})
