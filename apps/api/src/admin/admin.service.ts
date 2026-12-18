import {
  BadRequestException,
  Injectable,
  Inject,
  NotFoundException,
} from "@nestjs/common"
import { and, count, eq } from "drizzle-orm"
import { randomBytes } from "node:crypto"

import {
  accounts,
  agents,
  createId,
  licensePackages,
  licenses,
  stores,
  type BusinessType,
} from "@workspace/db"

import { DatabaseService } from "../database/database.service.js"

export type CreateStoreInput = {
  name: string
  nuit: string
  address: string
  contact: string
  defaultCurrency: string
  packageId: string
  agentId: string
  expiresAt: string
}

export type PackageInput = {
  code: string
  name: string
  businessTypes: BusinessType[]
  maxUsers: number
  maxBranches: number
  maxDevices: number
}

export type AgentInput = {
  code: string
  name: string
  type: string
  status: string
}

@Injectable()
export class AdminService {
  constructor(
    @Inject(DatabaseService)
    private readonly databaseService: DatabaseService
  ) {}

  async getCatalog() {
    const [packages, activeAgents] = await Promise.all([
      this.databaseService.db
        .select({
          id: licensePackages.id,
          code: licensePackages.code,
          name: licensePackages.name,
          businessTypes: licensePackages.businessTypes,
          maxUsers: licensePackages.maxUsers,
          maxBranches: licensePackages.maxBranches,
          maxDevices: licensePackages.maxDevices,
        })
        .from(licensePackages),
      this.databaseService.db
        .select({
          id: agents.id,
          code: agents.code,
          name: agents.name,
        })
        .from(agents)
        .where(eq(agents.status, "active")),
    ])

    return { packages, agents: activeAgents }
  }

  async getStores() {
    return this.databaseService.db
      .select({
        id: stores.id,
        name: stores.name,
        nuit: stores.nuit,
        contact: stores.contact,
        createdAt: stores.createdAt,
        licenseStatus: licenses.status,
        expiresAt: licenses.expiresAt,
        packageName: licensePackages.name,
        agentName: agents.name,
      })
      .from(stores)
      .innerJoin(licenses, eq(licenses.storeId, stores.id))
      .innerJoin(licensePackages, eq(licenses.packageId, licensePackages.id))
      .innerJoin(agents, eq(licenses.agentId, agents.id))
      .orderBy(stores.createdAt)
  }

  async createStore(input: CreateStoreInput) {
    const expiresAt = new Date(input.expiresAt)
    if (!Number.isFinite(expiresAt.getTime()) || expiresAt <= new Date()) {
      throw new BadRequestException("A validade da licença deve ser futura.")
    }

    return this.databaseService.db.transaction(async (transaction) => {
      const [licensePackage] = await transaction
        .select({
          id: licensePackages.id,
          name: licensePackages.name,
          businessTypes: licensePackages.businessTypes,
          maxUsers: licensePackages.maxUsers,
          maxBranches: licensePackages.maxBranches,
          maxDevices: licensePackages.maxDevices,
        })
        .from(licensePackages)
        .where(eq(licensePackages.id, input.packageId))
        .limit(1)
      const [agent] = await transaction
        .select({ id: agents.id, name: agents.name })
        .from(agents)
        .where(and(eq(agents.id, input.agentId), eq(agents.status, "active")))
        .limit(1)

      if (!licensePackage) {
        throw new BadRequestException("O plano selecionado não existe.")
      }
      if (!agent) {
        throw new BadRequestException("O agente selecionado não está ativo.")
      }
      if (
        licensePackage.maxUsers < 1 ||
        licensePackage.maxBranches < 1 ||
        licensePackage.maxDevices < 1
      ) {
        throw new BadRequestException(
          "O plano selecionado não permite iniciar uma loja."
        )
      }

      const accountId = createId()
      const storeId = createId()
      const licenseId = createId()
      const licenseKey = `XVS-${randomBytes(24).toString("base64url")}`

      await transaction.insert(accounts).values({
        id: accountId,
        name: input.name,
      })
      await transaction.insert(stores).values({
        id: storeId,
        accountId,
        name: input.name,
        nuit: input.nuit,
        address: input.address,
        contact: input.contact,
        defaultCurrency: input.defaultCurrency,
        businessTypes: [],
      })
      await transaction.insert(licenses).values({
        id: licenseId,
        key: licenseKey,
        agentId: agent.id,
        packageId: licensePackage.id,
        storeId,
        status: "active",
        expiresAt,
      })

      return {
        store: {
          id: storeId,
          name: input.name,
          nuit: input.nuit,
          address: input.address,
          contact: input.contact,
          defaultCurrency: input.defaultCurrency,
        },
        license: {
          id: licenseId,
          key: licenseKey,
          status: "active",
          expiresAt: expiresAt.toISOString(),
          packageName: licensePackage.name,
          agentName: agent.name,
          businessTypes: licensePackage.businessTypes,
          maxUsers: licensePackage.maxUsers,
          maxBranches: licensePackage.maxBranches,
          maxDevices: licensePackage.maxDevices,
        },
      }
    })
  }

  async getPackages() {
    return this.databaseService.db
      .select({
        id: licensePackages.id,
        code: licensePackages.code,
        name: licensePackages.name,
        businessTypes: licensePackages.businessTypes,
        maxUsers: licensePackages.maxUsers,
        maxBranches: licensePackages.maxBranches,
        maxDevices: licensePackages.maxDevices,
        createdAt: licensePackages.createdAt,
        licenseCount: count(licenses.id),
      })
      .from(licensePackages)
      .leftJoin(licenses, eq(licenses.packageId, licensePackages.id))
      .groupBy(licensePackages.id)
      .orderBy(licensePackages.name)
  }

  async createPackage(input: PackageInput) {
    await this.assertPackageCodeAvailable(input.code)

    const [created] = await this.databaseService.db
      .insert(licensePackages)
      .values({
        id: createId(),
        code: input.code,
        name: input.name,
        businessTypes: input.businessTypes,
        maxUsers: input.maxUsers,
        maxBranches: input.maxBranches,
        maxDevices: input.maxDevices,
      })
      .returning({ id: licensePackages.id })

    if (!created) {
      throw new Error("Não foi possível criar o plano.")
    }

    return { id: created.id }
  }

  async updatePackage(id: string, input: PackageInput) {
    await this.assertPackageExists(id)
    await this.assertPackageCodeAvailable(input.code, id)

    await this.databaseService.db
      .update(licensePackages)
      .set({
        code: input.code,
        name: input.name,
        businessTypes: input.businessTypes,
        maxUsers: input.maxUsers,
        maxBranches: input.maxBranches,
        maxDevices: input.maxDevices,
      })
      .where(eq(licensePackages.id, id))

    return { success: true }
  }

  async deletePackage(id: string) {
    await this.assertPackageExists(id)

    const [usage] = await this.databaseService.db
      .select({ value: count(licenses.id) })
      .from(licenses)
      .where(eq(licenses.packageId, id))

    if ((usage?.value ?? 0) > 0) {
      throw new BadRequestException(
        "Este plano está associado a licenças e não pode ser eliminado."
      )
    }

    await this.databaseService.db
      .delete(licensePackages)
      .where(eq(licensePackages.id, id))

    return { success: true }
  }

  async getAgents() {
    return this.databaseService.db
      .select({
        id: agents.id,
        code: agents.code,
        name: agents.name,
        type: agents.type,
        status: agents.status,
        createdAt: agents.createdAt,
        licenseCount: count(licenses.id),
      })
      .from(agents)
      .leftJoin(licenses, eq(licenses.agentId, agents.id))
      .groupBy(agents.id)
      .orderBy(agents.name)
  }

  async createAgent(input: AgentInput) {
    await this.assertAgentCodeAvailable(input.code)

    const [created] = await this.databaseService.db
      .insert(agents)
      .values({
        id: createId(),
        code: input.code,
        name: input.name,
        type: input.type,
        status: input.status,
      })
      .returning({ id: agents.id })

    if (!created) {
      throw new Error("Não foi possível criar o agente.")
    }

    return { id: created.id }
  }

  async updateAgent(id: string, input: AgentInput) {
    await this.assertAgentExists(id)
    await this.assertAgentCodeAvailable(input.code, id)

    await this.databaseService.db
      .update(agents)
      .set({
        code: input.code,
        name: input.name,
        type: input.type,
        status: input.status,
      })
      .where(eq(agents.id, id))

    return { success: true }
  }

  async deleteAgent(id: string) {
    await this.assertAgentExists(id)

    const [usage] = await this.databaseService.db
      .select({ value: count(licenses.id) })
      .from(licenses)
      .where(eq(licenses.agentId, id))

    if ((usage?.value ?? 0) > 0) {
      throw new BadRequestException(
        "Este agente está associado a licenças e não pode ser eliminado."
      )
    }

    await this.databaseService.db.delete(agents).where(eq(agents.id, id))

    return { success: true }
  }

  private async assertPackageExists(id: string) {
    const [existing] = await this.databaseService.db
      .select({ id: licensePackages.id })
      .from(licensePackages)
      .where(eq(licensePackages.id, id))
      .limit(1)

    if (!existing) {
      throw new NotFoundException("O plano indicado não existe.")
    }
  }

  private async assertPackageCodeAvailable(code: string, excludeId?: string) {
    const [existing] = await this.databaseService.db
      .select({ id: licensePackages.id })
      .from(licensePackages)
      .where(eq(licensePackages.code, code))
      .limit(1)

    if (existing && existing.id !== excludeId) {
      throw new BadRequestException("Já existe um plano com este código.")
    }
  }

  private async assertAgentExists(id: string) {
    const [existing] = await this.databaseService.db
      .select({ id: agents.id })
      .from(agents)
      .where(eq(agents.id, id))
      .limit(1)

    if (!existing) {
      throw new NotFoundException("O agente indicado não existe.")
    }
  }

  private async assertAgentCodeAvailable(code: string, excludeId?: string) {
    const [existing] = await this.databaseService.db
      .select({ id: agents.id })
      .from(agents)
      .where(eq(agents.code, code))
      .limit(1)

    if (existing && existing.id !== excludeId) {
      throw new BadRequestException("Já existe um agente com este código.")
    }
  }
}
