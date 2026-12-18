import { config } from "dotenv"
import { defineConfig } from "drizzle-kit"
import { resolve } from "node:path"

config({ path: resolve(process.cwd(), "../../.env.local") })
const databaseUrl = process.env.DATABASE_URL

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/schema/index.ts",
  out: "./drizzle",
  ...(databaseUrl ? { dbCredentials: { url: databaseUrl } } : {}),
})
