import { app, BrowserWindow, ipcMain, Menu } from "electron"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

import { LocalDatabase } from "./local-database"

const currentDirectory = dirname(fileURLToPath(import.meta.url))
let localDatabase: LocalDatabase | null = null

function getLocalDatabase() {
  if (!localDatabase) {
    throw new Error("The local database is not ready.")
  }

  return localDatabase
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: "#f6f8f7",
    title: "Xavissa · Ponto de venda",
    webPreferences: {
      preload: join(currentDirectory, "../preload/index.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }))

  const rendererUrl = process.env.ELECTRON_RENDERER_URL
  const page = rendererUrl
    ? window.loadURL(rendererUrl)
    : window.loadFile(join(currentDirectory, "../renderer/index.html"))

  void page.catch((error: unknown) => {
    console.error("Could not load the POS renderer", error)
  })

  return window
}

ipcMain.handle("xavissa:app-version", () => app.getVersion())
ipcMain.handle("xavissa:setup:get", () => getLocalDatabase().getSetupConfig())
ipcMain.handle("xavissa:device:get-id", () => getLocalDatabase().getDeviceId())
ipcMain.handle("xavissa:auth:get-user", () => getLocalDatabase().getLocalUser())
ipcMain.handle(
  "xavissa:auth:authenticate-pin",
  (_event, pin: unknown) => getLocalDatabase().authenticatePin(pin)
)
ipcMain.handle(
  "xavissa:setup:provision-local",
  (_event, configuration: unknown, registration: unknown, pin: unknown) =>
    getLocalDatabase().provisionSetup(configuration, registration, pin)
)
ipcMain.handle("xavissa:catalog:get", () => getLocalDatabase().getProducts())
ipcMain.handle("xavissa:sales:create", (_event, input: unknown, userId: unknown) =>
  getLocalDatabase().createSale(input, userId)
)
ipcMain.handle("xavissa:cash-shifts:get-current", () =>
  getLocalDatabase().getCurrentCashShift()
)
ipcMain.handle("xavissa:cash-shifts:open", (_event, input: unknown, userId: unknown) =>
  getLocalDatabase().openCashShift(input, userId)
)
ipcMain.handle("xavissa:cash-shifts:close", (_event, input: unknown, userId: unknown) =>
  getLocalDatabase().closeCashShift(input, userId)
)
ipcMain.handle("xavissa:stock:adjust", (_event, input: unknown, userId: unknown) =>
  getLocalDatabase().adjustStock(input, userId)
)
ipcMain.handle("xavissa:history:sales", (_event, limit?: unknown) =>
  getLocalDatabase().listRecentSales(typeof limit === "number" ? limit : 20)
)
ipcMain.handle("xavissa:history:shifts", (_event, limit?: unknown) =>
  getLocalDatabase().listClosedCashShifts(typeof limit === "number" ? limit : 20)
)
Menu.setApplicationMenu(null)

void app
  .whenReady()
  .then(() => {
    localDatabase = new LocalDatabase(app.getPath("userData"))
    createWindow()
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow()
      }
    })
  })
  .catch((error: unknown) => {
    console.error("Could not start the Xavissa POS desktop app", error)
    app.quit()
  })

app.on("will-quit", () => {
  localDatabase?.close()
})

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit()
  }
})
