import { randomBytes } from "node:crypto"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import process from "node:process"
import { fileURLToPath } from "node:url"

const adminDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const repositoryDirectory = resolve(adminDirectory, "../..")
const apiEnvPath = resolve(repositoryDirectory, ".env.local")
const adminEnvPath = resolve(adminDirectory, ".env.local")
const defaultAdminEmail = "admin@xavissa.local"

async function seedAdmin() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("The development admin seed cannot run in production.")
  }

  const [apiEnvText, adminEnvText] = await Promise.all([
    readEnvFile(apiEnvPath),
    readEnvFile(adminEnvPath),
  ])
  const apiEnv = parseEnv(apiEnvText)
  const adminEnv = parseEnv(adminEnvText)
  const apiKey = getSharedApiKey(apiEnv, adminEnv)
  const adminEmail = adminEnv.get("XAVISSA_ADMIN_EMAIL") || defaultAdminEmail
  const adminPassword =
    adminEnv.get("XAVISSA_ADMIN_PASSWORD") ||
    randomBytes(24).toString("base64url")
  const sessionSecret =
    adminEnv.get("XAVISSA_ADMIN_SESSION_SECRET") ||
    randomBytes(32).toString("base64url")
  const apiUrl =
    adminEnv.get("XAVISSA_API_URL") || "http://localhost:3001"

  if (sessionSecret.length < 32) {
    throw new Error(
      "XAVISSA_ADMIN_SESSION_SECRET must contain at least 32 characters."
    )
  }

  await writeEnvValues(apiEnvPath, apiEnvText, {
    XAVISSA_ADMIN_API_KEY: apiKey,
  })
  await writeEnvValues(adminEnvPath, adminEnvText, {
    XAVISSA_ADMIN_EMAIL: adminEmail,
    XAVISSA_ADMIN_PASSWORD: adminPassword,
    XAVISSA_ADMIN_SESSION_SECRET: sessionSecret,
    XAVISSA_ADMIN_API_KEY: apiKey,
    XAVISSA_API_URL: apiUrl,
  })

  console.log("Admin de desenvolvimento preparado.")
  console.log(`Email: ${adminEmail}`)
  console.log(`Palavra-passe: ${adminPassword}`)
  console.log("Reinicie a API e o admin para carregarem as variáveis.")
}

function getSharedApiKey(apiEnv, adminEnv) {
  const apiKey = apiEnv.get("XAVISSA_ADMIN_API_KEY")
  const adminApiKey = adminEnv.get("XAVISSA_ADMIN_API_KEY")

  if (apiKey && adminApiKey && apiKey !== adminApiKey) {
    throw new Error(
      "XAVISSA_ADMIN_API_KEY diverge entre .env.local e apps/admin/.env.local."
    )
  }

  const sharedApiKey =
    apiKey || adminApiKey || randomBytes(32).toString("base64url")
  if (sharedApiKey.length < 32) {
    throw new Error("XAVISSA_ADMIN_API_KEY must contain at least 32 characters.")
  }

  return sharedApiKey
}

async function readEnvFile(path) {
  try {
    return await readFile(path, "utf8")
  } catch (error) {
    if (isMissingFile(error)) {
      return ""
    }

    throw error
  }
}

async function writeEnvValues(path, currentText, values) {
  const nextText = mergeEnvValues(currentText, values)
  if (nextText === currentText) {
    return
  }

  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, nextText, { encoding: "utf8", mode: 0o600 })
}

function mergeEnvValues(text, values) {
  const newline = text.includes("\r\n") ? "\r\n" : "\n"
  const hasTrailingNewline = text.endsWith("\n")
  const lines = text ? text.split(/\r?\n/) : []
  if (hasTrailingNewline) {
    lines.pop()
  }

  const remaining = new Map(Object.entries(values))
  for (let index = 0; index < lines.length; index += 1) {
    const match = lines[index].match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$/)
    if (!match || !remaining.has(match[1])) {
      continue
    }

    const existingValue = unquote(match[2].trim())
    if (existingValue) {
      remaining.delete(match[1])
      continue
    }

    lines[index] = `${match[1]}=${remaining.get(match[1])}`
    remaining.delete(match[1])
  }

  for (const [key, value] of remaining) {
    lines.push(`${key}=${value}`)
  }

  if (lines.length === 0) {
    return ""
  }

  return `${lines.join(newline)}${hasTrailingNewline || remaining.size > 0 ? newline : ""}`
}

function parseEnv(text) {
  const values = new Map()
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$/)
    if (match) {
      values.set(match[1], unquote(match[2].trim()))
    }
  }

  return values
}

function unquote(value) {
  if (
    value.length >= 2 &&
    ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'")))
  ) {
    return value.slice(1, -1)
  }

  return value
}

function isMissingFile(error) {
  return (
    error instanceof Error &&
    "code" in error &&
    error.code === "ENOENT"
  )
}

seedAdmin().catch((error) => {
  console.error(
    "Não foi possível preparar o admin:",
    error instanceof Error ? error.message : String(error)
  )
  process.exitCode = 1
})
