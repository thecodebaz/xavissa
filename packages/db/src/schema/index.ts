import {
  customType,
  integer,
  jsonb,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core"

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "bytea",
})

export const businessTypeValues = [
  "retail",
  "boutique",
  "pharmacy",
  "restaurant",
] as const

export type BusinessType = (typeof businessTypeValues)[number]

export const userRoleValues = [
  "owner",
  "manager",
  "cashier",
  "stock",
  "finance",
  "agent",
] as const

export type UserRole = (typeof userRoleValues)[number]

export const accounts = pgTable("accounts", {
  id: uuid("id").primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
})

export const stores = pgTable("stores", {
  id: uuid("id").primaryKey(),
  accountId: uuid("account_id")
    .notNull()
    .references(() => accounts.id),
  name: varchar("name", { length: 160 }).notNull(),
  nuit: varchar("nuit", { length: 32 }).notNull().default(""),
  address: varchar("address", { length: 240 }).notNull().default(""),
  contact: varchar("contact", { length: 64 }).notNull().default(""),
  businessTypes: jsonb("business_types")
    .$type<BusinessType[]>()
    .notNull()
    .default(["retail"]),
  defaultCurrency: varchar("default_currency", { length: 3 })
    .default("MZN")
    .notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
})

export const branches = pgTable("branches", {
  id: uuid("id").primaryKey(),
  storeId: uuid("store_id")
    .notNull()
    .references(() => stores.id),
  name: varchar("name", { length: 160 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
})

export const agents = pgTable("agents", {
  id: uuid("id").primaryKey(),
  code: varchar("code", { length: 64 }).notNull().unique(),
  name: varchar("name", { length: 160 }).notNull(),
  type: varchar("type", { length: 32 }).notNull(),
  status: varchar("status", { length: 24 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
})

export const licensePackages = pgTable("license_packages", {
  id: uuid("id").primaryKey(),
  code: varchar("code", { length: 64 }).notNull().unique(),
  name: varchar("name", { length: 160 }).notNull(),
  businessTypes: jsonb("business_types").$type<BusinessType[]>().notNull(),
  maxUsers: integer("max_users").notNull(),
  maxBranches: integer("max_branches").notNull(),
  maxDevices: integer("max_devices").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
})

export const licenses = pgTable("licenses", {
  id: uuid("id").primaryKey(),
  key: varchar("key", { length: 128 }).notNull().unique(),
  agentId: uuid("agent_id")
    .notNull()
    .references(() => agents.id),
  packageId: uuid("package_id")
    .notNull()
    .references(() => licensePackages.id),
  storeId: uuid("store_id")
    .references(() => stores.id)
    .unique(),
  status: varchar("status", { length: 24 }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
})

export const users = pgTable("users", {
  id: uuid("id").primaryKey(),
  storeId: uuid("store_id")
    .notNull()
    .references(() => stores.id),
  branchId: uuid("branch_id")
    .notNull()
    .references(() => branches.id),
  name: varchar("name", { length: 160 }).notNull(),
  role: varchar("role", { length: 24 }).$type<UserRole>().notNull(),
  pinSalt: bytea("pin_salt").notNull(),
  pinHash: bytea("pin_hash").notNull(),
  status: varchar("status", { length: 24 }).notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
})

export const devices = pgTable("devices", {
  id: uuid("id").primaryKey(),
  licenseId: uuid("license_id")
    .notNull()
    .references(() => licenses.id),
  storeId: uuid("store_id")
    .notNull()
    .references(() => stores.id),
  branchId: uuid("branch_id")
    .notNull()
    .references(() => branches.id),
  name: varchar("name", { length: 120 }).notNull(),
  status: varchar("status", { length: 24 }).notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
})
