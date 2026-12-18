import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common"
import { z } from "zod"

import { AdminApiKeyGuard } from "./admin-api-key.guard.js"
import { AdminService } from "./admin.service.js"

const businessTypeSchema = z.enum([
  "retail",
  "boutique",
  "pharmacy",
  "restaurant",
])

const createStoreSchema = z.object({
  name: z.string().trim().min(1).max(160),
  nuit: z.string().trim().max(32),
  address: z.string().trim().max(240),
  contact: z.string().trim().max(64),
  defaultCurrency: z.string().trim().regex(/^[A-Z]{3}$/),
  packageId: z.uuid(),
  agentId: z.uuid(),
  expiresAt: z.iso.datetime(),
})

const packageSchema = z.object({
  code: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(160),
  businessTypes: z.array(businessTypeSchema).min(1),
  maxUsers: z.number().int().min(1).max(100000),
  maxBranches: z.number().int().min(1).max(100000),
  maxDevices: z.number().int().min(1).max(100000),
})

const agentSchema = z.object({
  code: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(160),
  type: z.string().trim().min(1).max(32),
  status: z.string().trim().min(1).max(24),
})

const idSchema = z.uuid()

@Controller("admin")
@UseGuards(AdminApiKeyGuard)
export class AdminController {
  constructor(
    @Inject(AdminService)
    private readonly adminService: AdminService
  ) {}

  @Get("catalog")
  getCatalog() {
    return this.adminService.getCatalog()
  }

  @Get("stores")
  getStores() {
    return this.adminService.getStores()
  }

  @Post("stores")
  createStore(@Body() body: unknown) {
    return this.adminService.createStore(
      parse(
        createStoreSchema,
        body,
        "Os dados da loja ou licença são inválidos."
      )
    )
  }

  @Get("packages")
  getPackages() {
    return this.adminService.getPackages()
  }

  @Post("packages")
  createPackage(@Body() body: unknown) {
    return this.adminService.createPackage(
      parse(packageSchema, body, "Os dados do plano são inválidos.")
    )
  }

  @Patch("packages/:id")
  updatePackage(@Param("id") id: string, @Body() body: unknown) {
    return this.adminService.updatePackage(
      parseId(id),
      parse(packageSchema, body, "Os dados do plano são inválidos.")
    )
  }

  @Delete("packages/:id")
  deletePackage(@Param("id") id: string) {
    return this.adminService.deletePackage(parseId(id))
  }

  @Get("agents")
  getAgents() {
    return this.adminService.getAgents()
  }

  @Post("agents")
  createAgent(@Body() body: unknown) {
    return this.adminService.createAgent(
      parse(agentSchema, body, "Os dados do agente são inválidos.")
    )
  }

  @Patch("agents/:id")
  updateAgent(@Param("id") id: string, @Body() body: unknown) {
    return this.adminService.updateAgent(
      parseId(id),
      parse(agentSchema, body, "Os dados do agente são inválidos.")
    )
  }

  @Delete("agents/:id")
  deleteAgent(@Param("id") id: string) {
    return this.adminService.deleteAgent(parseId(id))
  }
}

function parse<T>(schema: z.ZodType<T>, value: unknown, message: string): T {
  const result = schema.safeParse(value)
  if (!result.success) {
    throw new BadRequestException({
      message,
      issues: result.error.issues,
    })
  }

  return result.data
}

function parseId(id: string): string {
  const result = idSchema.safeParse(id)
  if (!result.success) {
    throw new BadRequestException("O identificador indicado é inválido.")
  }

  return result.data
}
