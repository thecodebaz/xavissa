import {
  Injectable,
  Logger,
  OnApplicationShutdown,
  ServiceUnavailableException,
} from "@nestjs/common"

import { createDatabase, type DatabaseClient } from "@workspace/db"

@Injectable()
export class DatabaseService implements OnApplicationShutdown {
  private readonly logger = new Logger(DatabaseService.name)
  private readonly connection: ReturnType<typeof createDatabase> | null

  constructor() {
    const connectionString = process.env.DATABASE_URL
    this.connection = connectionString ? createDatabase(connectionString) : null
  }

  get db(): DatabaseClient {
    if (!this.connection) {
      throw new ServiceUnavailableException("DATABASE_URL is not configured")
    }

    return this.connection.db
  }

  async checkConnection(): Promise<void> {
    if (!this.connection) {
      throw new ServiceUnavailableException("DATABASE_URL is not configured")
    }

    try {
      await this.connection.pool.query("SELECT 1")
    } catch (error) {
      this.logger.error(
        "PostgreSQL readiness check failed",
        error instanceof Error ? error.stack : String(error)
      )
      throw new ServiceUnavailableException("PostgreSQL is unavailable")
    }
  }

  async onApplicationShutdown(): Promise<void> {
    if (this.connection) {
      await this.connection.pool.end()
    }
  }
}
