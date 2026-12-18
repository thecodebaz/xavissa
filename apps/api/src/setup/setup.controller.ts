import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Post,
} from "@nestjs/common"
import { z } from "zod"

import { businessTypeValues } from "@workspace/db"

import { SetupService } from "./setup.service.js"

const businessTypeSchema = z.enum(businessTypeValues)

const activationSchema = z.object({
  licenseKey: z.string().trim().min(1).max(128),
  agentCode: z.string().trim().min(1).max(64),
})

const provisioningSchema = activationSchema.extend({
  businessTypes: z
    .array(businessTypeSchema)
    .min(1)
    .refine(
      (businessTypes) => new Set(businessTypes).size === businessTypes.length,
      "Os módulos não podem estar duplicados."
    ),
  branchName: z.string().trim().min(1).max(160),
  terminalName: z.string().trim().min(1).max(120),
  managerName: z.string().trim().min(1).max(160),
  pin: z.string().regex(/^\d{4}$/, "O PIN deve conter 4 dígitos."),
  deviceId: z.uuid(),
})

@Controller("setup")
export class SetupController {
  constructor(
    @Inject(SetupService)
    private readonly setupService: SetupService
  ) {}

  @Get("demo-credentials")
  getDemoCredentials() {
    return this.setupService.getDemoCredentials()
  }

  @Post("validate")
  validateActivation(@Body() body: unknown) {
    const result = activationSchema.safeParse(body)

    if (!result.success) {
      throw new BadRequestException({
        message: "Dados de ativação inválidos.",
        issues: result.error.issues,
      })
    }

    return this.setupService.validateActivation(result.data)
  }

  @Post("provision")
  provision(@Body() body: unknown) {
    const result = provisioningSchema.safeParse(body)

    if (!result.success) {
      throw new BadRequestException({
        message: "Dados de configuração inválidos.",
        issues: result.error.issues,
      })
    }

    return this.setupService.provision(result.data)
  }
}
