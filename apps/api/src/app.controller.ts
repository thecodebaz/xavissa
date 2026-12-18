import { Controller, Get, Inject } from "@nestjs/common"

import { DatabaseService } from "./database/database.service.js"

@Controller()
export class AppController {
  constructor(
    @Inject(DatabaseService)
    private readonly databaseService: DatabaseService
  ) {}

  @Get("health")
  getHealth() {
    return { status: "ok" }
  }

  @Get("ready")
  async getReadiness() {
    await this.databaseService.checkConnection()
    return { status: "ok" }
  }
}
