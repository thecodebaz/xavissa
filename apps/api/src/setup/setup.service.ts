import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common"
import { and, eq } from "drizzle-orm"
import { randomBytes, scrypt } from "node:crypto"

import {
  agents,
  branches,
  createId,
  devices,
  licensePackages,
  licenses,
  stores,
  users,
  type BusinessType,
} from "@workspace/db"

import { DatabaseService } from "../database/database.service.js"
import { demoSetupSeed } from "./demo-seed.js"

const pinHashLength = 64
const supportedBusinessTypes: BusinessType[] = ["retail", "boutique"]

type ProvisionInput = {
  licenseKey: string
  agentCode: string
  businessTypes: BusinessType[]
  branchName: string
  terminalName: string
  managerName: string
  pin: string
  deviceId: string
}

@Injectable()
export class SetupService {
  constructor(
    @Inject(DatabaseService)
    private readonly databaseService: DatabaseService
  ) {}

  async getDemoCredentials() {
    this.assertDemoMode()

    const [agent] = await this.databaseService.db
      .select({ code: agents.code })
      .from(agents)
      .where(
        and(eq(agents.code, demoSetupSeed.agentCode), eq(agents.status, "active"))
      )
      .limit(1)
    const [license] = await this.databaseService.db
      .select({
        key: licenses.key,
        storeId: licenses.storeId,
        status: licenses.status,
        expiresAt: licenses.expiresAt,
      })
      .from(licenses)
      .where(eq(licenses.key, demoSetupSeed.licenseKey))
      .limit(1)

    if (
      !agent ||
      !license?.storeId ||
      !["active", "trial"].includes(license.status) ||
      license.expiresAt <= new Date()
    ) {
      throw new NotFoundException(
        "Dados demo ausentes; execute pnpm --filter api db:seed"
      )
    }

    return { licenseKey: license.key, agentCode: agent.code, demo: true }
  }

  async validateActivation(input: {
    licenseKey: string
    agentCode: string
  }) {
    const [agent] = await this.databaseService.db
      .select({
        id: agents.id,
        code: agents.code,
        name: agents.name,
        status: agents.status,
      })
      .from(agents)
      .where(eq(agents.code, input.agentCode))
      .limit(1)

    if (!agent) {
      throw new BadRequestException("Código de agente não encontrado.")
    }

    if (agent.status !== "active") {
      throw new BadRequestException(
        "O agente indicado está inactivo. Contacte o administrador."
      )
    }

    const [license] = await this.databaseService.db
      .select({
        agentId: licenses.agentId,
        storeId: licenses.storeId,
        status: licenses.status,
        expiresAt: licenses.expiresAt,
        packageName: licensePackages.name,
        businessTypes: licensePackages.businessTypes,
        maxUsers: licensePackages.maxUsers,
        maxBranches: licensePackages.maxBranches,
        maxDevices: licensePackages.maxDevices,
        storeName: stores.name,
        nuit: stores.nuit,
        address: stores.address,
        contact: stores.contact,
        defaultCurrency: stores.defaultCurrency,
      })
      .from(licenses)
      .innerJoin(licensePackages, eq(licenses.packageId, licensePackages.id))
      .innerJoin(stores, eq(licenses.storeId, stores.id))
      .where(eq(licenses.key, input.licenseKey))
      .limit(1)

    if (!license) {
      throw new BadRequestException(
        "Licença inválida ou ainda não associada a uma loja."
      )
    }

    if (license.agentId !== agent.id) {
      throw new BadRequestException(
        "Esta licença não pertence ao agente indicado."
      )
    }

    if (
      !["active", "trial"].includes(license.status) ||
      license.expiresAt <= new Date()
    ) {
      throw new BadRequestException("A licença está expirada ou inativa.")
    }

    return {
      agentName: agent.name,
      packageName: license.packageName,
      licenseStatus: license.status,
      expiresAt: license.expiresAt.toISOString(),
      allowedBusinessTypes: license.businessTypes,
      limits: {
        maxUsers: license.maxUsers,
        maxBranches: license.maxBranches,
        maxDevices: license.maxDevices,
      },
      store: {
        id: license.storeId,
        name: license.storeName,
        nuit: license.nuit,
        address: license.address,
        contact: license.contact,
        defaultCurrency: license.defaultCurrency,
      },
    }
  }

  async provision(input: ProvisionInput) {
    return this.databaseService.db.transaction(async (transaction) => {
      const [agent] = await transaction
        .select({ id: agents.id, status: agents.status })
        .from(agents)
        .where(eq(agents.code, input.agentCode))
        .limit(1)

      if (!agent) {
        throw new BadRequestException("Código de agente não encontrado.")
      }

      if (agent.status !== "active") {
        throw new BadRequestException(
          "O agente indicado está inactivo. Contacte o administrador."
        )
      }

      const [license] = await transaction
        .select({
          id: licenses.id,
          agentId: licenses.agentId,
          status: licenses.status,
          expiresAt: licenses.expiresAt,
          storeId: licenses.storeId,
          businessTypes: licensePackages.businessTypes,
          maxUsers: licensePackages.maxUsers,
          maxBranches: licensePackages.maxBranches,
          maxDevices: licensePackages.maxDevices,
        })
        .from(licenses)
        .innerJoin(
          licensePackages,
          eq(licenses.packageId, licensePackages.id)
        )
        .where(eq(licenses.key, input.licenseKey))
        .for("update")
        .limit(1)
      if (!license) {
        throw new BadRequestException("Chave de licença inválida.")
      }

      if (license.agentId !== agent.id) {
        throw new BadRequestException(
          "Esta licença não pertence ao agente indicado."
        )
      }

      if (
        !["active", "trial"].includes(license.status) ||
        license.expiresAt <= new Date()
      ) {
        throw new BadRequestException("A licença está expirada ou inativa.")
      }
      if (!license.storeId) {
        throw new ConflictException(
          "Esta licença ainda não está associada a uma loja. Contacte o administrador."
        )
      }

      if (
        !input.businessTypes.every((businessType) =>
          supportedBusinessTypes.includes(businessType)
        )
      ) {
        throw new BadRequestException(
          "A configuração inicial só suporta Mercearia e Boutique."
        )
      }

      if (
        !input.businessTypes.every((businessType) =>
          license.businessTypes.includes(businessType)
        )
      ) {
        throw new BadRequestException(
          "A licença não autoriza todos os módulos selecionados."
        )
      }

      const [registeredDevice] = await transaction
        .select({
          id: devices.id,
          licenseId: devices.licenseId,
          storeId: devices.storeId,
          branchId: devices.branchId,
          status: devices.status,
        })
        .from(devices)
        .where(eq(devices.id, input.deviceId))
        .limit(1)

      if (registeredDevice) {
        if (registeredDevice.status !== "active") {
          throw new ConflictException(
            "Este dispositivo foi desativado pelo administrador."
          )
        }

        if (
          registeredDevice.licenseId !== license.id ||
          registeredDevice.storeId !== license.storeId
        ) {
          throw new ConflictException(
            "Este dispositivo já está associado a outra licença."
          )
        }

        const [owner] = await transaction
          .select({ id: users.id })
          .from(users)
          .where(
            and(
              eq(users.storeId, registeredDevice.storeId),
              eq(users.branchId, registeredDevice.branchId),
              eq(users.role, "owner")
            )
          )
          .limit(1)

        if (!owner || !license.storeId) {
          throw new ConflictException(
            "O registo existente do dispositivo está incompleto."
          )
        }

        const [store] = await transaction
          .select({ accountId: stores.accountId })
          .from(stores)
          .where(eq(stores.id, license.storeId))
          .limit(1)
        if (!store) {
          throw new ConflictException(
            "A loja associada à licença já não existe."
          )
        }

        const pinSalt = randomBytes(16)
        const pinHash = await hashPin(input.pin, pinSalt)
        const now = new Date()
        await transaction
          .update(stores)
          .set({ businessTypes: input.businessTypes })
          .where(eq(stores.id, license.storeId))
        await transaction
          .update(branches)
          .set({ name: input.branchName })
          .where(eq(branches.id, registeredDevice.branchId))
        await transaction
          .update(users)
          .set({ name: input.managerName, pinSalt, pinHash })
          .where(eq(users.id, owner.id))
        await transaction
          .update(devices)
          .set({ name: input.terminalName, lastSeenAt: now })
          .where(eq(devices.id, registeredDevice.id))

        return {
          accountId: store.accountId,
          storeId: license.storeId,
          branchId: registeredDevice.branchId,
          userId: owner.id,
          deviceId: registeredDevice.id,
        }
      }

      const [store] = await transaction
        .select({ accountId: stores.accountId })
        .from(stores)
        .where(eq(stores.id, license.storeId))
        .limit(1)
      if (!store) {
        throw new ConflictException(
          "A loja associada à licença já não existe."
        )
      }

      const currentBranches = await transaction
        .select({ id: branches.id })
        .from(branches)
        .where(eq(branches.storeId, license.storeId))
      const currentUsers = await transaction
        .select({ id: users.id })
        .from(users)
        .where(eq(users.storeId, license.storeId))
      const currentDevices = await transaction
        .select({ id: devices.id })
        .from(devices)
        .where(
          and(
            eq(devices.licenseId, license.id),
            eq(devices.status, "active")
          )
        )

      if (
        currentBranches.length >= license.maxBranches ||
        currentDevices.length >= license.maxDevices ||
        currentUsers.length >= license.maxUsers
      ) {
        throw new BadRequestException(
          "O pacote da licença atingiu o limite de utilizadores, sucursais ou dispositivos."
        )
      }

      const branchId = createId()
      const userId = createId()
      const pinSalt = randomBytes(16)
      const pinHash = await hashPin(input.pin, pinSalt)

      await transaction.insert(branches).values({
        id: branchId,
        storeId: license.storeId,
        name: input.branchName,
      })
      await transaction.insert(users).values({
        id: userId,
        storeId: license.storeId,
        branchId,
        name: input.managerName,
        role: "owner",
        pinSalt,
        pinHash,
        status: "active",
      })
      await transaction.insert(devices).values({
        id: input.deviceId,
        licenseId: license.id,
        storeId: license.storeId,
        branchId,
        name: input.terminalName,
        status: "active",
      })
      await transaction
        .update(stores)
        .set({ businessTypes: input.businessTypes })
        .where(eq(stores.id, license.storeId))

      return {
        accountId: store.accountId,
        storeId: license.storeId,
        branchId,
        userId,
        deviceId: input.deviceId,
      }
    })
  }

  private assertDemoMode(): void {
    if (process.env.NODE_ENV === "production") {
      throw new ForbiddenException(
        "A configuração de demonstração está desativada em produção."
      )
    }
  }
}

function hashPin(pin: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(pin, salt, pinHashLength, (error, derivedKey) => {
      if (error) {
        reject(error)
        return
      }

      resolve(derivedKey)
    })
  })
}
