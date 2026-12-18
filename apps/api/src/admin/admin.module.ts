import { Module } from "@nestjs/common"

import { DatabaseModule } from "../database/database.module.js"
import { AdminApiKeyGuard } from "./admin-api-key.guard.js"
import { AdminController } from "./admin.controller.js"
import { AdminService } from "./admin.service.js"

@Module({
  imports: [DatabaseModule],
  controllers: [AdminController],
  providers: [AdminApiKeyGuard, AdminService],
})
export class AdminModule {}
