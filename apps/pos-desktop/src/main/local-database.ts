import { existsSync, mkdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import {
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from "node:crypto"
import { DatabaseSync } from "node:sqlite"

import {
  localUserSchema,
  pinSchema,
  provisioningResultSchema,
  type LocalUser,
  type PinAuthenticationResult,
  type ProvisioningResult,
} from "../shared/auth"
import {
  catalogProductSchema,
  demoCatalog,
  type CatalogProduct,
} from "../shared/catalog"
import {
  createSaleInputSchema,
  saleSchema,
  type CreateSaleInput,
  type Sale,
} from "../shared/sales"
import {
  cashShiftSummarySchema,
  closeCashShiftInputSchema,
  openCashShiftInputSchema,
  type CashShiftSummary,
  type CloseCashShiftInput,
  type OpenCashShiftInput,
} from "../shared/cash-shifts"
import {
  adjustStockInputSchema,
  type AdjustStockInput,
} from "../shared/stock"
import {
  setupConfigFileSchema,
  setupConfigSchema,
  type SetupConfig,
} from "../shared/setup-config"

const currentSchemaVersion = 6
const databaseFileName = "xavissa.sqlite3"
const legacySetupFileName = "setup-config.json"
const pinHashLength = 64
const pinAttemptLimit = 5
const pinLockDurationMs = 5 * 60 * 1000

export class LocalDatabase {
  private readonly database: DatabaseSync

  constructor(userDataDirectory: string) {
    mkdirSync(userDataDirectory, { recursive: true })
    this.database = new DatabaseSync(join(userDataDirectory, databaseFileName))

    try {
      this.database.exec(`
        PRAGMA foreign_keys = ON;
        PRAGMA journal_mode = WAL;
        PRAGMA synchronous = FULL;
        PRAGMA busy_timeout = 5000;
      `)
      this.migrate()
      this.importLegacySetup(userDataDirectory)
      this.seedDemoCatalog()
    } catch (error) {
      this.database.close()
      throw error
    }
  }

  getSetupConfig(): SetupConfig | null {
    const row = this.database
      .prepare("SELECT config_json FROM setup_config WHERE singleton_id = 1")
      .get()

    if (!row) {
      return null
    }

    if (typeof row.config_json !== "string") {
      throw new Error("The local setup configuration is invalid.")
    }

    return parseSetupConfig(row.config_json)
  }

  private saveSetupConfig(input: unknown): SetupConfig {
    const parsedConfig = setupConfigSchema.safeParse(input)

    if (!parsedConfig.success) {
      throw new Error("The setup configuration is invalid and was not saved.")
    }

    this.writeSetupConfig(parsedConfig.data, new Date().toISOString())
    return parsedConfig.data
  }

  getDeviceId(): string {
    const row = this.database
      .prepare("SELECT device_id FROM device_identity WHERE singleton_id = 1")
      .get()

    if (row && typeof row.device_id === "string") {
      return row.device_id
    }

    const deviceId = randomUUID()
    this.database
      .prepare(
        `INSERT INTO device_identity (singleton_id, device_id, created_at)
         VALUES (1, ?, ?)`
      )
      .run(deviceId, new Date().toISOString())

    return deviceId
  }

  getLocalUser(): LocalUser | null {
    const row = this.database
      .prepare("SELECT id, name, role FROM local_users ORDER BY created_at LIMIT 1")
      .get()

    return row ? localUserSchema.parse(row) : null
  }

  provisionSetup(
    configurationInput: unknown,
    registrationInput: unknown,
    pinInput: unknown
  ): { configuration: SetupConfig; user: LocalUser } {
    const parsedConfiguration = setupConfigSchema.safeParse(configurationInput)
    const parsedRegistration =
      provisioningResultSchema.safeParse(registrationInput)
    const parsedPin = pinSchema.safeParse(pinInput)

    if (
      !parsedConfiguration.success ||
      !parsedRegistration.success ||
      !parsedPin.success
    ) {
      throw new Error("The setup provisioning data is invalid.")
    }

    const configuration = parsedConfiguration.data
    const registration: ProvisioningResult = parsedRegistration.data
    if (registration.deviceId !== this.getDeviceId()) {
      throw new Error("The registered device does not match this computer.")
    }

    const existingUser = this.getLocalUser()
    if (existingUser && existingUser.id !== registration.userId) {
      throw new Error("A different local owner is already registered.")
    }

    const user = localUserSchema.parse({
      id: registration.userId,
      name: configuration.managerName,
      role: "owner",
    })
    const pinSalt = randomBytes(16)
    const pinHash = derivePinHash(parsedPin.data, pinSalt)
    const now = new Date().toISOString()

    this.runTransaction(() => {
      this.database
        .prepare(
          `INSERT INTO local_provisioning (
            singleton_id, account_id, store_id, branch_id, device_id, updated_at
          ) VALUES (1, ?, ?, ?, ?, ?)
          ON CONFLICT(singleton_id) DO UPDATE SET
            account_id = excluded.account_id,
            store_id = excluded.store_id,
            branch_id = excluded.branch_id,
            device_id = excluded.device_id,
            updated_at = excluded.updated_at`
        )
        .run(
          registration.accountId,
          registration.storeId,
          registration.branchId,
          registration.deviceId,
          now
        )
      this.writeSetupConfig(configuration, now)
      this.database
        .prepare(
          `INSERT INTO local_users (
            id, name, role, pin_salt, pin_hash, failed_attempts, locked_until, created_at
          ) VALUES (?, ?, 'owner', ?, ?, 0, NULL, ?)
          ON CONFLICT(id) DO UPDATE SET
            name = excluded.name,
            pin_salt = excluded.pin_salt,
            pin_hash = excluded.pin_hash,
            failed_attempts = 0,
            locked_until = NULL`
        )
        .run(user.id, user.name, pinSalt, pinHash, now)
    })

    return { configuration, user }
  }

  authenticatePin(pinInput: unknown): PinAuthenticationResult {
    const parsedPin = pinSchema.safeParse(pinInput)
    if (!parsedPin.success) {
      return { success: false }
    }

    const row = this.database
      .prepare(
        `SELECT id, name, role, pin_salt, pin_hash, failed_attempts, locked_until
         FROM local_users
         ORDER BY created_at
         LIMIT 1`
      )
      .get()
    if (!row) {
      return { success: false }
    }
    const user = localUserSchema.parse(row)

    const now = Date.now()
    const lockedUntil =
      typeof row.locked_until === "string"
        ? Date.parse(row.locked_until)
        : Number.NaN
    if (Number.isFinite(lockedUntil) && lockedUntil > now) {
      return { success: false, retryAfterMs: lockedUntil - now }
    }
    const lockHasExpired = Number.isFinite(lockedUntil) && lockedUntil <= now

    const salt = readBinaryValue(row.pin_salt, "PIN salt")
    const expectedHash = readBinaryValue(row.pin_hash, "PIN hash")
    const actualHash = derivePinHash(parsedPin.data, salt)

    if (expectedHash.length !== actualHash.length) {
      throw new Error("The local PIN hash has an invalid length.")
    }

    if (timingSafeEqual(expectedHash, actualHash)) {
      this.database
        .prepare(
          `UPDATE local_users
           SET failed_attempts = 0, locked_until = NULL
           WHERE id = ?`
        )
        .run(user.id)
      return { success: true, user }
    }

    const failedAttempts =
      (lockHasExpired
        ? 0
        : typeof row.failed_attempts === "number"
          ? row.failed_attempts
          : 0) + 1
    const nextLockedUntil =
      failedAttempts >= pinAttemptLimit
        ? new Date(now + pinLockDurationMs).toISOString()
        : null
    this.database
      .prepare(
        `UPDATE local_users
         SET failed_attempts = ?, locked_until = ?
         WHERE id = ?`
      )
      .run(failedAttempts, nextLockedUntil, user.id)

    return {
      success: false,
      ...(nextLockedUntil
        ? { retryAfterMs: pinLockDurationMs }
        : {}),
    }
  }

  getProducts(): CatalogProduct[] {
    const rows = this.database
      .prepare(
        `SELECT id, name, business_type, category, code, price_minor, sale_mode,
                unit_label, stock_quantity, variants_json, collection, short_label, color, is_demo
         FROM products
         ORDER BY name COLLATE NOCASE`
      )
      .all()

    return rows.map((row) => {
      if (typeof row.variants_json !== "string") {
        throw new Error(`Product ${String(row.id)} has invalid variants data.`)
      }

      let variants: unknown
      try {
        variants = JSON.parse(row.variants_json)
      } catch (error) {
        throw new Error(
          `Product ${String(row.id)} has corrupted variants data.`,
          { cause: error }
        )
      }

      return catalogProductSchema.parse({
        id: row.id,
        name: row.name,
        businessType: row.business_type,
        category: row.category,
        code: row.code,
        priceMinor: row.price_minor,
        saleMode: row.sale_mode,
        unitLabel: row.unit_label,
        stockQuantity: row.stock_quantity,
        variants,
        collection: row.collection,
        shortLabel: row.short_label,
        color: row.color,
        isDemo: row.is_demo === 1,
      })
    })
  }

  adjustStock(input: unknown, userId: unknown): CatalogProduct {
    const parsed = adjustStockInputSchema.safeParse(input)
    if (!parsed.success) {
      throw new Error("Os dados de ajuste de stock são inválidos.")
    }

    const localUser = this.requireLocalUser(userId)
    const now = new Date().toISOString()

    const productRow = this.database
      .prepare(
        `SELECT id, name, sale_mode, stock_quantity, variants_json
         FROM products
         WHERE id = ?`
      )
      .get(parsed.data.productId)

    if (!productRow || typeof productRow.id !== "string") {
      throw new Error("Produto não encontrado.")
    }

    const isVariant = productRow.sale_mode === "variant"
    let delta = 0
    let variantId: string | null = null

    if (isVariant) {
      if (!parsed.data.variantId || typeof productRow.variants_json !== "string") {
        throw new Error("Seleccione a variante para ajustar o stock.")
      }
      variantId = parsed.data.variantId
      let variants: Array<Record<string, unknown>>
      try {
        const raw = JSON.parse(productRow.variants_json) as unknown
        variants = Array.isArray(raw) ? (raw as Array<Record<string, unknown>>) : []
      } catch {
        throw new Error("Dados de variantes inválidos.")
      }
      const index = variants.findIndex((v) => v.id === variantId)
      if (index < 0) {
        throw new Error("Variante não encontrada.")
      }
      const current = Number(variants[index]?.stockQuantity ?? 0)
      const next = Math.max(0, Math.round(parsed.data.newQuantity))
      delta = next - current
      variants[index] = { ...variants[index], stockQuantity: next }

      this.runTransaction(() => {
        this.database
          .prepare("UPDATE products SET variants_json = ?, updated_at = ? WHERE id = ?")
          .run(JSON.stringify(variants), now, parsed.data.productId)
        if (delta !== 0) {
          this.database
            .prepare(
              `INSERT INTO stock_movements (
                id, product_id, variant_id, quantity_delta, reason, sale_id, created_at, created_by_user_id
              ) VALUES (?, ?, ?, ?, 'adjustment', NULL, ?, ?)`
            )
            .run(randomUUID(), parsed.data.productId, variantId, delta, now, localUser.id)
        }
      })
    } else {
      const current = Number(productRow.stock_quantity ?? 0)
      const next =
        productRow.sale_mode === "weight"
          ? Math.max(0, Math.round(parsed.data.newQuantity * 100) / 100)
          : Math.max(0, Math.round(parsed.data.newQuantity))
      delta = next - current

      this.runTransaction(() => {
        this.database
          .prepare("UPDATE products SET stock_quantity = ?, updated_at = ? WHERE id = ?")
          .run(next, now, parsed.data.productId)
        if (delta !== 0) {
          this.database
            .prepare(
              `INSERT INTO stock_movements (
                id, product_id, variant_id, quantity_delta, reason, sale_id, created_at, created_by_user_id
              ) VALUES (?, ?, ?, ?, 'adjustment', NULL, ?, ?)`
            )
            .run(randomUUID(), parsed.data.productId, null, delta, now, localUser.id)
        }
      })
    }

    const products = this.getProducts()
    const updated = products.find((product) => product.id === parsed.data.productId)
    if (!updated) {
      throw new Error("Produto não encontrado após ajuste.")
    }
    return updated
  }

  getCurrentCashShift(): CashShiftSummary | null {
    const row = this.database
      .prepare(
        `SELECT
          id, status, opened_at, opened_by_user_id, opened_by_user_name,
          opening_float_minor, closed_at, closed_by_user_id, closed_by_user_name,
          counted_cash_minor, expected_cash_minor, difference_minor, closing_note
         FROM cash_shifts
         WHERE status = 'open'
         ORDER BY opened_at DESC
         LIMIT 1`
      )
      .get()

    if (!row) {
      return null
    }

    return this.buildCashShiftSummary(row)
  }

  openCashShift(input: unknown, userId: unknown): CashShiftSummary {
    const parsed = openCashShiftInputSchema.safeParse(input)
    if (!parsed.success) {
      throw new Error("Os dados de abertura de caixa são inválidos.")
    }

    const localUser = this.requireLocalUser(userId)
    const current = this.getCurrentCashShift()
    if (current) {
      throw new Error("Já existe um turno de caixa aberto.")
    }

    const id = randomUUID()
    const openedAt = new Date().toISOString()

    this.database
      .prepare(
        `INSERT INTO cash_shifts (
          id, status, opened_at, opened_by_user_id, opened_by_user_name,
          opening_float_minor
        ) VALUES (?, 'open', ?, ?, ?, ?)`
      )
      .run(
        id,
        openedAt,
        localUser.id,
        localUser.name,
        parsed.data.openingFloatMinor
      )

    const shift = this.getCurrentCashShift()
    if (!shift) {
      throw new Error("Não foi possível abrir o turno de caixa.")
    }
    return shift
  }

  closeCashShift(input: unknown, userId: unknown): CashShiftSummary {
    const parsed = closeCashShiftInputSchema.safeParse(input)
    if (!parsed.success) {
      throw new Error("Os dados de fecho de caixa são inválidos.")
    }

    const localUser = this.requireLocalUser(userId)
    const current = this.getCurrentCashShift()
    if (!current) {
      throw new Error("Não existe um turno de caixa aberto.")
    }

    const expectedCashMinor = current.expectedCashMinor
    const countedCashMinor = parsed.data.countedCashMinor
    const differenceMinor = countedCashMinor - expectedCashMinor
    const closedAt = new Date().toISOString()
    const closingNote = parsed.data.closingNote?.trim() || null

    this.database
      .prepare(
        `UPDATE cash_shifts
         SET status = 'closed',
             closed_at = ?,
             closed_by_user_id = ?,
             closed_by_user_name = ?,
             counted_cash_minor = ?,
             expected_cash_minor = ?,
             difference_minor = ?,
             closing_note = ?
         WHERE id = ? AND status = 'open'`
      )
      .run(
        closedAt,
        localUser.id,
        localUser.name,
        countedCashMinor,
        expectedCashMinor,
        differenceMinor,
        closingNote,
        current.id
      )

    const row = this.database
      .prepare(
        `SELECT
          id, status, opened_at, opened_by_user_id, opened_by_user_name,
          opening_float_minor, closed_at, closed_by_user_id, closed_by_user_name,
          counted_cash_minor, expected_cash_minor, difference_minor, closing_note
         FROM cash_shifts
         WHERE id = ?`
      )
      .get(current.id)

    if (!row) {
      throw new Error("Não foi possível fechar o turno de caixa.")
    }

    const salesRow = this.database
      .prepare(
        `SELECT
          COALESCE(SUM(total_minor), 0) AS cash_sales_total_minor,
          COUNT(*) AS cash_sales_count
         FROM sales
         WHERE shift_id = ? AND payment_method = 'cash' AND status = 'completed'`
      )
      .get(current.id)

    const cashSalesTotalMinor = Number(salesRow?.cash_sales_total_minor ?? 0)
    const cashSalesCount = Number(salesRow?.cash_sales_count ?? 0)

    return cashShiftSummarySchema.parse({
      id: row.id,
      status: row.status,
      openedAt: row.opened_at,
      openedByUserId: row.opened_by_user_id,
      openedByUserName: row.opened_by_user_name,
      openingFloatMinor: row.opening_float_minor,
      closedAt: row.closed_at,
      closedByUserId: row.closed_by_user_id,
      closedByUserName: row.closed_by_user_name,
      countedCashMinor: row.counted_cash_minor,
      expectedCashMinor: row.expected_cash_minor,
      differenceMinor: row.difference_minor,
      closingNote: row.closing_note,
      cashSalesTotalMinor,
      cashSalesCount,
    })
  }

  createSale(input: unknown, userId: unknown): Sale {
    const parsedInput = createSaleInputSchema.safeParse(input)
    if (!parsedInput.success) {
      throw new Error("Os dados da venda são inválidos.")
    }

    if (typeof userId !== "string" || !userId) {
      throw new Error("Utilizador inválido.")
    }

    const configuration = this.getSetupConfig()
    if (!configuration) {
      throw new Error("O posto ainda não está configurado.")
    }

    const localUser = this.getLocalUser()
    if (!localUser || localUser.id !== userId) {
      throw new Error("Sessão inválida. Volte a iniciar sessão.")
    }

    const currentShift = this.getCurrentCashShift()
    if (!currentShift) {
      throw new Error("Abra o turno de caixa antes de registar vendas.")
    }

    if (!configuration.businessTypes.includes(parsedInput.data.businessType)) {
      throw new Error("O módulo seleccionado não está activo neste posto.")
    }

    const saleId = randomUUID()
    const createdAt = new Date().toISOString()
    const currency = configuration.activation.store?.defaultCurrency ?? "MZN"

    const lines = parsedInput.data.lines.map((line) => {
      if (line.saleMode !== "weight" && !Number.isInteger(line.quantity)) {
        throw new Error(`Quantidade inválida para ${line.name}.`)
      }
      if (line.saleMode === "weight" && line.quantity <= 0) {
        throw new Error(`Quantidade inválida para ${line.name}.`)
      }
      if (line.saleMode === "variant" && !line.variant) {
        throw new Error(`Seleccione a variante de ${line.name}.`)
      }

      const lineTotalMinor = Math.round(line.unitPriceMinor * line.quantity)
      return {
        id: randomUUID(),
        productId: line.productId,
        name: line.name,
        code: line.code,
        category: line.category,
        unitLabel: line.unitLabel,
        saleMode: line.saleMode,
        variantId: line.variant?.id ?? null,
        variantLabel: line.variant?.label ?? null,
        quantity: line.quantity,
        unitPriceMinor: line.unitPriceMinor,
        lineTotalMinor,
      }
    })

    const totalMinor = lines.reduce((sum, line) => sum + line.lineTotalMinor, 0)
    if (totalMinor <= 0) {
      throw new Error("O total da venda deve ser maior que zero.")
    }

    const amountTenderedMinor = parsedInput.data.amountTenderedMinor
    if (amountTenderedMinor < totalMinor) {
      throw new Error("O valor recebido é inferior ao total.")
    }

    const changeMinor = amountTenderedMinor - totalMinor

    const insertSale = this.database.prepare(
      `INSERT INTO sales (
        id, sale_number, status, business_type, currency, total_minor,
        payment_method, amount_tendered_minor, change_minor,
        created_at, created_by_user_id, shift_id
      ) VALUES (
        ?, (SELECT COALESCE(MAX(sale_number), 0) + 1 FROM sales),
        'completed', ?, ?, ?, ?, ?, ?, ?, ?, ?
      )`
    )
    const insertLine = this.database.prepare(
      `INSERT INTO sale_lines (
        id, sale_id, product_id, product_name, product_code, category,
        unit_label, sale_mode, variant_label, quantity, unit_price_minor,
        line_total_minor
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    const selectProduct = this.database.prepare(
      `SELECT id, sale_mode, stock_quantity, variants_json
       FROM products
       WHERE id = ?`
    )
    const updateProductStock = this.database.prepare(
      `UPDATE products
       SET stock_quantity = stock_quantity - ?, updated_at = ?
       WHERE id = ? AND stock_quantity >= ?`
    )
    const updateProductVariants = this.database.prepare(
      `UPDATE products
       SET variants_json = ?, updated_at = ?
       WHERE id = ?`
    )
    const insertMovement = this.database.prepare(
      `INSERT INTO stock_movements (
        id, product_id, variant_id, quantity_delta, reason, sale_id, created_at, created_by_user_id
      ) VALUES (?, ?, ?, ?, 'sale', ?, ?, ?)`
    )

    let saleNumber = 0
    this.runTransaction(() => {
      insertSale.run(
        saleId,
        parsedInput.data.businessType,
        currency,
        totalMinor,
        parsedInput.data.paymentMethod,
        amountTenderedMinor,
        changeMinor,
        createdAt,
        localUser.id,
        currentShift.id
      )
      const row = this.database
        .prepare("SELECT sale_number FROM sales WHERE id = ?")
        .get(saleId)
      saleNumber =
        typeof row?.sale_number === "number" ? row.sale_number : 0

      for (const line of lines) {
        const productRow = selectProduct.get(line.productId)
        if (!productRow) {
          throw new Error(`O produto ${line.name} já não existe no catálogo.`)
        }

        if (line.saleMode === "variant") {
          if (!line.variantId || typeof productRow.variants_json !== "string") {
            throw new Error(`Variante inválida para ${line.name}.`)
          }

          let variants: Array<Record<string, unknown>>
          try {
            const parsed = JSON.parse(productRow.variants_json) as unknown
            variants = Array.isArray(parsed) ? (parsed as Array<Record<string, unknown>>) : []
          } catch {
            throw new Error(`Dados de variantes inválidos para ${line.name}.`)
          }

          const variantIndex = variants.findIndex((v) => v.id === line.variantId)
          if (variantIndex < 0) {
            throw new Error(`A variante seleccionada de ${line.name} já não existe.`)
          }

          const currentStock = Number(variants[variantIndex]?.stockQuantity ?? 0)
          if (line.quantity > currentStock) {
            throw new Error(`Stock insuficiente para ${line.name} (${line.variantLabel ?? "variante"}).`)
          }

          variants[variantIndex] = {
            ...variants[variantIndex],
            stockQuantity: currentStock - line.quantity,
          }

          updateProductVariants.run(JSON.stringify(variants), createdAt, line.productId)
        } else {
          const currentStock = Number(productRow.stock_quantity ?? 0)
          if (line.quantity > currentStock) {
            throw new Error(`Stock insuficiente para ${line.name}.`)
          }

          const updated = updateProductStock.run(line.quantity, createdAt, line.productId, line.quantity)
          if (Number(updated.changes) !== 1) {
            throw new Error(`Stock insuficiente para ${line.name}.`)
          }
        }

        insertMovement.run(
          randomUUID(),
          line.productId,
          line.variantId,
          -line.quantity,
          saleId,
          createdAt,
          localUser.id
        )

        insertLine.run(
          line.id,
          saleId,
          line.productId,
          line.name,
          line.code,
          line.category,
          line.unitLabel,
          line.saleMode,
          line.variantLabel,
          line.quantity,
          line.unitPriceMinor,
          line.lineTotalMinor
        )
      }
    })

    return saleSchema.parse({
      id: saleId,
      saleNumber,
      status: "completed",
      businessType: parsedInput.data.businessType,
      currency,
      totalMinor,
      paymentMethod: parsedInput.data.paymentMethod,
      amountTenderedMinor,
      changeMinor,
      createdAt,
      createdByUserId: localUser.id,
      lines,
    })
  }

  private requireLocalUser(userId: unknown) {
    if (typeof userId !== "string" || !userId) {
      throw new Error("Utilizador inválido.")
    }

    const localUser = this.getLocalUser()
    if (!localUser || localUser.id !== userId) {
      throw new Error("Sessão inválida. Volte a iniciar sessão.")
    }

    return localUser
  }

  private buildCashShiftSummary(row: Record<string, unknown>): CashShiftSummary {
    const shiftId = typeof row.id === "string" ? row.id : ""
    const salesRow = this.database
      .prepare(
        `SELECT
          COALESCE(SUM(total_minor), 0) AS cash_sales_total_minor,
          COUNT(*) AS cash_sales_count
         FROM sales
         WHERE shift_id = ? AND payment_method = 'cash' AND status = 'completed'`
      )
      .get(shiftId)

    const cashSalesTotalMinor = Number(salesRow?.cash_sales_total_minor ?? 0)
    const cashSalesCount = Number(salesRow?.cash_sales_count ?? 0)
    const openingFloatMinor = Number(row.opening_float_minor ?? 0)
    const expectedCashMinor = openingFloatMinor + cashSalesTotalMinor

    return cashShiftSummarySchema.parse({
      id: row.id,
      status: row.status,
      openedAt: row.opened_at,
      openedByUserId: row.opened_by_user_id,
      openedByUserName: row.opened_by_user_name,
      openingFloatMinor,
      closedAt: row.closed_at ?? null,
      closedByUserId: row.closed_by_user_id ?? null,
      closedByUserName: row.closed_by_user_name ?? null,
      countedCashMinor:
        typeof row.counted_cash_minor === "number" ? row.counted_cash_minor : null,
      expectedCashMinor:
        row.status === "open"
          ? expectedCashMinor
          : typeof row.expected_cash_minor === "number"
            ? row.expected_cash_minor
            : null,
      differenceMinor:
        typeof row.difference_minor === "number" ? row.difference_minor : null,
      closingNote: typeof row.closing_note === "string" ? row.closing_note : null,
      cashSalesTotalMinor,
      cashSalesCount,
    })
  }

  listRecentSales(limit = 20): Sale[] {
    const safeLimit = Number.isInteger(limit) && limit > 0 ? Math.min(limit, 50) : 20
    const rows = this.database
      .prepare(
        `SELECT
          id, sale_number, status, business_type, currency, total_minor,
          payment_method, amount_tendered_minor, change_minor,
          created_at, created_by_user_id
         FROM sales
         ORDER BY created_at DESC, sale_number DESC
         LIMIT ?`
      )
      .all(safeLimit)

    const selectLines = this.database.prepare(
      `SELECT
        id, product_id, product_name, product_code, category, unit_label,
        sale_mode, variant_label, quantity, unit_price_minor, line_total_minor
       FROM sale_lines
       WHERE sale_id = ?
       ORDER BY rowid ASC`
    )

    return rows.map((row) => {
      const saleId = typeof row.id === "string" ? row.id : ""
      const lineRows = selectLines.all(saleId)
      return saleSchema.parse({
        id: row.id,
        saleNumber: row.sale_number,
        status: row.status,
        businessType: row.business_type,
        currency: row.currency,
        totalMinor: row.total_minor,
        paymentMethod: row.payment_method,
        amountTenderedMinor: row.amount_tendered_minor,
        changeMinor: row.change_minor,
        createdAt: row.created_at,
        createdByUserId: row.created_by_user_id,
        lines: lineRows.map((line) => ({
          id: line.id,
          productId: line.product_id,
          name: line.product_name,
          code: line.product_code,
          category: line.category,
          unitLabel: line.unit_label,
          saleMode: line.sale_mode,
          variantLabel: line.variant_label ?? null,
          quantity: line.quantity,
          unitPriceMinor: line.unit_price_minor,
          lineTotalMinor: line.line_total_minor,
        })),
      })
    })
  }

  listClosedCashShifts(limit = 20): CashShiftSummary[] {
    const safeLimit = Number.isInteger(limit) && limit > 0 ? Math.min(limit, 50) : 20
    const rows = this.database
      .prepare(
        `SELECT
          id, status, opened_at, opened_by_user_id, opened_by_user_name,
          opening_float_minor, closed_at, closed_by_user_id, closed_by_user_name,
          counted_cash_minor, expected_cash_minor, difference_minor, closing_note
         FROM cash_shifts
         WHERE status = 'closed'
         ORDER BY closed_at DESC
         LIMIT ?`
      )
      .all(safeLimit)

    return rows.map((row) => this.buildCashShiftSummary(row))
  }

  close() {
    this.database.close()
  }

  private migrate() {
    const versionRow = this.database.prepare("PRAGMA user_version").get()
    const version = versionRow?.user_version

    if (typeof version !== "number") {
      throw new Error("Could not read the local database schema version.")
    }
    if (version > currentSchemaVersion) {
      throw new Error(
        `Local database version ${version} is newer than supported version ${currentSchemaVersion}.`
      )
    }
    if (version === currentSchemaVersion) {
      return
    }

    if (version === 1) {
      this.migrateToVersionTwo()
      this.migrateToVersionThree()
      this.migrateToVersionFour()
      return
    }

    if (version === 2) {
      this.migrateToVersionThree()
      this.migrateToVersionFour()
      return
    }

    if (version === 3) {
      this.migrateToVersionFour()
      this.migrateToVersionFive()
      this.migrateToVersionSix()
      return
    }

    if (version === 4) {
      this.migrateToVersionFive()
      this.migrateToVersionSix()
      return
    }

    if (version === 5) {
      this.migrateToVersionSix()
      return
    }

    if (version !== 0) {
      throw new Error(`Local database version ${version} is not supported.`)
    }

    this.runTransaction(() => {
      this.database.exec(`
        CREATE TABLE setup_config (
          singleton_id INTEGER PRIMARY KEY CHECK (singleton_id = 1),
          config_json TEXT NOT NULL CHECK (json_valid(config_json)),
          updated_at TEXT NOT NULL
        ) STRICT;

        CREATE TABLE products (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          business_type TEXT NOT NULL CHECK (business_type IN ('retail', 'boutique', 'pharmacy', 'restaurant')),
          category TEXT NOT NULL,
          code TEXT NOT NULL UNIQUE,
          price_minor INTEGER NOT NULL CHECK (price_minor >= 0),
          sale_mode TEXT NOT NULL CHECK (sale_mode IN ('unit', 'weight', 'variant')),
          unit_label TEXT NOT NULL,
          stock_quantity REAL NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
          variants_json TEXT NOT NULL CHECK (json_valid(variants_json)),
          collection TEXT,
          short_label TEXT NOT NULL,
          color TEXT NOT NULL,
          is_demo INTEGER NOT NULL CHECK (is_demo IN (0, 1)),
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        ) STRICT;

        CREATE INDEX products_module_category_name_idx
          ON products (business_type, category, name COLLATE NOCASE);

        ${localIdentitySchemaSql}
        ${salesSchemaSql}
        ${cashShiftsSchemaSql}
        ${salesShiftIdSchemaSql}
        ${stockMovementsSchemaSql}

        PRAGMA user_version = ${currentSchemaVersion};
      `)
    })
  }

  private migrateToVersionTwo() {
    this.runTransaction(() => {
      this.database.exec(`
        ALTER TABLE products RENAME TO products_v1;

        CREATE TABLE products (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          business_type TEXT NOT NULL CHECK (business_type IN ('retail', 'boutique', 'pharmacy', 'restaurant')),
          category TEXT NOT NULL,
          code TEXT NOT NULL UNIQUE,
          price_minor INTEGER NOT NULL CHECK (price_minor >= 0),
          sale_mode TEXT NOT NULL CHECK (sale_mode IN ('unit', 'weight', 'variant')),
          unit_label TEXT NOT NULL,
          variants_json TEXT NOT NULL CHECK (json_valid(variants_json)),
          collection TEXT,
          short_label TEXT NOT NULL,
          color TEXT NOT NULL,
          is_demo INTEGER NOT NULL CHECK (is_demo IN (0, 1)),
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        ) STRICT;

        INSERT INTO products (
          id, name, business_type, category, code, price_minor, sale_mode,
          unit_label, variants_json, collection, short_label, color, is_demo,
          created_at, updated_at
        )
        SELECT
          id, name, 'retail', category, code, price_minor, 'unit',
          'un.', '[]', NULL, short_label, color, is_demo, created_at, updated_at
        FROM products_v1;

        DROP TABLE products_v1;

        CREATE INDEX products_module_category_name_idx
          ON products (business_type, category, name COLLATE NOCASE);

        PRAGMA user_version = 2;
      `)
    })
  }

  private migrateToVersionThree() {
    this.runTransaction(() => {
      this.database.exec(`
        ${localIdentitySchemaSql}
        PRAGMA user_version = 3;
      `)
    })
  }

  private migrateToVersionFour() {
    this.runTransaction(() => {
      this.database.exec(`
        ${salesSchemaSql}
        PRAGMA user_version = 4;
      `)
    })
  }

  private migrateToVersionFive() {
    this.runTransaction(() => {
      this.database.exec(`
        ${cashShiftsSchemaSql}
        ${salesShiftIdSchemaSql}
        PRAGMA user_version = 5;
      `)
    })
  }

  private migrateToVersionSix() {
    this.runTransaction(() => {
      this.database.exec(`
        ALTER TABLE products ADD COLUMN stock_quantity REAL NOT NULL DEFAULT 0;
        ${stockMovementsSchemaSql}
        PRAGMA user_version = ${currentSchemaVersion};
      `)

      const updateStock = this.database.prepare(
        "UPDATE products SET stock_quantity = ? WHERE id = ?"
      )
      for (const product of demoCatalog) {
        if (product.saleMode !== "variant") {
          updateStock.run(product.stockQuantity, product.id)
        }
      }
    })
  }

  private importLegacySetup(userDataDirectory: string) {
    if (this.getSetupConfig()) {
      return
    }

    const legacyPath = join(userDataDirectory, legacySetupFileName)
    if (!existsSync(legacyPath)) {
      return
    }

    let legacyContents: unknown
    try {
      legacyContents = JSON.parse(readFileSync(legacyPath, "utf8"))
    } catch (error) {
      throw new Error("The previous setup configuration could not be read.", {
        cause: error,
      })
    }

    const parsedLegacy = setupConfigFileSchema.safeParse(legacyContents)
    if (!parsedLegacy.success) {
      throw new Error("The previous setup configuration is invalid.")
    }

    this.saveSetupConfig(parsedLegacy.data.config)
  }

  private seedDemoCatalog() {
    const insertProduct = this.database.prepare(
      `INSERT OR IGNORE INTO products (
        id, name, business_type, category, code, price_minor, sale_mode,
        unit_label, stock_quantity, variants_json, collection, short_label, color, is_demo,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    const now = new Date().toISOString()

    this.runTransaction(() => {
      for (const product of demoCatalog) {
        insertProduct.run(
          product.id,
          product.name,
          product.businessType,
          product.category,
          product.code,
          product.priceMinor,
          product.saleMode,
          product.unitLabel,
          product.stockQuantity,
          JSON.stringify(product.variants),
          product.collection,
          product.shortLabel,
          product.color,
          product.isDemo ? 1 : 0,
          now,
          now
        )
      }
    })
  }

  private writeSetupConfig(configuration: SetupConfig, updatedAt: string) {
    this.database
      .prepare(
        `INSERT INTO setup_config (singleton_id, config_json, updated_at)
         VALUES (1, ?, ?)
         ON CONFLICT(singleton_id) DO UPDATE SET
           config_json = excluded.config_json,
           updated_at = excluded.updated_at`
      )
      .run(JSON.stringify(configuration), updatedAt)
  }

  private runTransaction(operation: () => void) {
    this.database.exec("BEGIN IMMEDIATE")

    try {
      operation()
      this.database.exec("COMMIT")
    } catch (error) {
      try {
        this.database.exec("ROLLBACK")
      } catch (rollbackError) {
        throw new AggregateError(
          [error, rollbackError],
          "Local database transaction and rollback both failed."
        )
      }

      throw error
    }
  }
}

const localIdentitySchemaSql = `
  CREATE TABLE device_identity (
    singleton_id INTEGER PRIMARY KEY CHECK (singleton_id = 1),
    device_id TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL
  ) STRICT;

  CREATE TABLE local_provisioning (
    singleton_id INTEGER PRIMARY KEY CHECK (singleton_id = 1),
    account_id TEXT NOT NULL,
    store_id TEXT NOT NULL,
    branch_id TEXT NOT NULL,
    device_id TEXT NOT NULL,
    updated_at TEXT NOT NULL
  ) STRICT;

  CREATE TABLE local_users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('owner', 'manager', 'cashier', 'stock', 'finance', 'agent')),
    pin_salt BLOB NOT NULL,
    pin_hash BLOB NOT NULL,
    failed_attempts INTEGER NOT NULL DEFAULT 0 CHECK (failed_attempts >= 0),
    locked_until TEXT,
    created_at TEXT NOT NULL
  ) STRICT;
`

const salesSchemaSql = `
  CREATE TABLE sales (
    id TEXT PRIMARY KEY,
    sale_number INTEGER NOT NULL UNIQUE,
    status TEXT NOT NULL CHECK (status IN ('completed')),
    business_type TEXT NOT NULL CHECK (business_type IN ('retail', 'boutique', 'pharmacy', 'restaurant')),
    currency TEXT NOT NULL,
    total_minor INTEGER NOT NULL CHECK (total_minor >= 0),
    payment_method TEXT NOT NULL CHECK (payment_method IN ('cash')),
    amount_tendered_minor INTEGER NOT NULL CHECK (amount_tendered_minor >= 0),
    change_minor INTEGER NOT NULL CHECK (change_minor >= 0),
    created_at TEXT NOT NULL,
    created_by_user_id TEXT NOT NULL REFERENCES local_users(id)
  ) STRICT;

  CREATE TABLE sale_lines (
    id TEXT PRIMARY KEY,
    sale_id TEXT NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    product_id TEXT NOT NULL,
    product_name TEXT NOT NULL,
    product_code TEXT NOT NULL,
    category TEXT NOT NULL,
    unit_label TEXT NOT NULL,
    sale_mode TEXT NOT NULL CHECK (sale_mode IN ('unit', 'weight', 'variant')),
    variant_label TEXT,
    quantity REAL NOT NULL CHECK (quantity > 0),
    unit_price_minor INTEGER NOT NULL CHECK (unit_price_minor >= 0),
    line_total_minor INTEGER NOT NULL CHECK (line_total_minor >= 0)
  ) STRICT;

  CREATE INDEX sale_lines_sale_id_idx ON sale_lines (sale_id);
  CREATE INDEX sales_created_at_idx ON sales (created_at DESC);
`

const cashShiftsSchemaSql = `
  CREATE TABLE cash_shifts (
    id TEXT PRIMARY KEY,
    status TEXT NOT NULL CHECK (status IN ('open', 'closed')),
    opened_at TEXT NOT NULL,
    opened_by_user_id TEXT NOT NULL REFERENCES local_users(id),
    opened_by_user_name TEXT NOT NULL,
    opening_float_minor INTEGER NOT NULL CHECK (opening_float_minor >= 0),
    closed_at TEXT,
    closed_by_user_id TEXT REFERENCES local_users(id),
    closed_by_user_name TEXT,
    counted_cash_minor INTEGER CHECK (counted_cash_minor >= 0),
    expected_cash_minor INTEGER CHECK (expected_cash_minor >= 0),
    difference_minor INTEGER,
    closing_note TEXT
  ) STRICT;

  CREATE INDEX cash_shifts_status_opened_at_idx
    ON cash_shifts (status, opened_at DESC);
`

const salesShiftIdSchemaSql = `
  ALTER TABLE sales ADD COLUMN shift_id TEXT REFERENCES cash_shifts(id);
  CREATE INDEX sales_shift_id_idx ON sales (shift_id);
`

const stockMovementsSchemaSql = `
  CREATE TABLE stock_movements (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL REFERENCES products(id),
    variant_id TEXT,
    quantity_delta REAL NOT NULL,
    reason TEXT NOT NULL CHECK (reason IN ('sale', 'adjustment')),
    sale_id TEXT REFERENCES sales(id),
    created_at TEXT NOT NULL,
    created_by_user_id TEXT NOT NULL REFERENCES local_users(id)
  ) STRICT;

  CREATE INDEX stock_movements_product_id_idx ON stock_movements (product_id);
  CREATE INDEX stock_movements_sale_id_idx ON stock_movements (sale_id);
`

function derivePinHash(pin: string, salt: Uint8Array): Buffer {
  return scryptSync(pin, salt, pinHashLength)
}

function readBinaryValue(value: unknown, description: string): Buffer {
  if (!(value instanceof Uint8Array)) {
    throw new Error(`The local ${description} is invalid.`)
  }

  return Buffer.from(value)
}

function parseSetupConfig(contents: string): SetupConfig {
  let parsedContents: unknown

  try {
    parsedContents = JSON.parse(contents)
  } catch (error) {
    throw new Error("The local setup configuration is corrupted.", {
      cause: error,
    })
  }

  const parsedConfig = setupConfigSchema.safeParse(parsedContents)
  if (!parsedConfig.success) {
    throw new Error("The local setup configuration is invalid.")
  }

  return parsedConfig.data
}
