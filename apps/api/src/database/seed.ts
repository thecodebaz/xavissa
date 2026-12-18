import { config } from "dotenv"
import { eq } from "drizzle-orm"
import { resolve } from "node:path"

import {
  accounts,
  agents,
  createDatabase,
  createId,
  licensePackages,
  licenses,
  stores,
} from "@workspace/db"

import { demoSetupSeed } from "../setup/demo-seed.js"

config({ path: resolve(process.cwd(), "../../.env.local") })

async function seed() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("The development seed cannot run in production")
  }

  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured")
  }

  const { db, pool } = createDatabase(connectionString)

  try {
    const [licensePackage] = await db
      .insert(licensePackages)
      .values({
        id: createId(),
        code: demoSetupSeed.packageCode,
        name: demoSetupSeed.packageName,
        businessTypes: [...demoSetupSeed.businessTypes],
        maxUsers: 5,
        maxBranches: 1,
        maxDevices: 2,
      })
      .onConflictDoUpdate({
        target: licensePackages.code,
        set: {
          name: demoSetupSeed.packageName,
          businessTypes: [...demoSetupSeed.businessTypes],
          maxUsers: 5,
          maxBranches: 1,
          maxDevices: 2,
        },
      })
      .returning({ id: licensePackages.id })

    if (!licensePackage) {
      throw new Error("Failed to create the demo license package")
    }

    const [agent] = await db
      .insert(agents)
      .values({
        id: createId(),
        code: demoSetupSeed.agentCode,
        name: demoSetupSeed.agentName,
        type: "demo",
        status: "active",
      })
      .onConflictDoUpdate({
        target: agents.code,
        set: { name: demoSetupSeed.agentName, status: "active" },
      })
      .returning({ id: agents.id })

    if (!agent) {
      throw new Error("Failed to create the demo agent")
    }

    await db
      .insert(licenses)
      .values({
        id: createId(),
        key: demoSetupSeed.licenseKey,
        agentId: agent.id,
        packageId: licensePackage.id,
        status: "trial",
        expiresAt: demoSetupSeed.expiresAt,
      })
      .onConflictDoUpdate({
        target: licenses.key,
        set: {
          agentId: agent.id,
          packageId: licensePackage.id,
          status: "trial",
          expiresAt: demoSetupSeed.expiresAt,
        },
      })

    const [seededLicense] = await db
      .select({ id: licenses.id })
      .from(licenses)
      .where(eq(licenses.key, demoSetupSeed.licenseKey))
      .limit(1)

    if (!seededLicense) {
      throw new Error("Failed to verify the demo license seed")
    }

    const [existingLicense] = await db
      .select({ id: licenses.id, storeId: licenses.storeId })
      .from(licenses)
      .where(eq(licenses.key, demoSetupSeed.licenseKey))
      .limit(1)

    if (!existingLicense) {
      throw new Error("Failed to load the seeded demo license")
    }

    if (!existingLicense.storeId) {
      await db.transaction(async (transaction) => {
        const accountId = createId()
        const storeId = createId()
        await transaction.insert(accounts).values({
          id: accountId,
          name: "Loja de Demonstração",
        })
        await transaction.insert(stores).values({
          id: storeId,
          accountId,
          name: "Loja de Demonstração",
          nuit: "",
          address: "Maputo",
          contact: "",
          businessTypes: [],
        })
        await transaction
          .update(licenses)
          .set({ storeId })
          .where(eq(licenses.id, existingLicense.id))
      })
    }

    console.info("Development setup seed is ready.")
  } finally {
    await pool.end()
  }
}

seed().catch((error: unknown) => {
  console.error("Development seed failed", error)
  process.exitCode = 1
})
