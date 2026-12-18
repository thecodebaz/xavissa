import { Module } from "@nestjs/common"

import { AdminModule } from "./admin/admin.module.js"
import { AppController } from "./app.controller.js"
import { DatabaseModule } from "./database/database.module.js"
import { SetupModule } from "./setup/setup.module.js"

@Module({
  imports: [DatabaseModule, AdminModule, SetupModule],
  controllers: [AppController],
})
export class AppModule {}
