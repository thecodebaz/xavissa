import { config } from "dotenv"
import "reflect-metadata"
import { resolve } from "node:path"

import { NestFactory } from "@nestjs/core"

import { AppModule } from "./app.module.js"

config({ path: resolve(process.cwd(), "../../.env.local") })

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  const port = process.env.PORT ? Number(process.env.PORT) : 3001

  app.enableCors({
    origin: ["http://localhost:5173", "http://127.0.0.1:5173", "null"],
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
  })

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535")
  }

  app.enableShutdownHooks()
  await app.listen(port, "0.0.0.0")
}

void bootstrap()
