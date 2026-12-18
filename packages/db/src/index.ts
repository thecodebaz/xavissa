import type { createDatabase } from "./client.js"

export { createDatabase } from "./client.js"
export {
  accounts,
  agents,
  branches,
  businessTypeValues,
  devices,
  licensePackages,
  licenses,
  stores,
  userRoleValues,
  users,
} from "./schema/index.js"
export { v7 as createId } from "uuid"

export type { BusinessType, UserRole } from "./schema/index.js"
export type DatabaseClient = ReturnType<typeof createDatabase>["db"]
