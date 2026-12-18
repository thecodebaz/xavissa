import { businessTypeValues } from "@workspace/db"

export const demoSetupSeed = {
  agentCode: "DEMO-AGENT-001",
  agentName: "Agente de demonstração",
  licenseKey: "DEMO-XAVISSA-001",
  packageCode: "DEMO-MVP",
  packageName: "Xavissa Demonstração",
  businessTypes: [...businessTypeValues],
  expiresAt: new Date("2099-12-31T23:59:59.999Z"),
}
