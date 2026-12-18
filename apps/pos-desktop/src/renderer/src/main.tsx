import { createRoot } from "react-dom/client"

import { TooltipProvider } from "@workspace/ui/components/tooltip"
import "@workspace/ui/globals.css"
import "./styles.css"
import { App } from "./App"

const rootElement = document.getElementById("root")

if (!rootElement) {
  throw new Error("Renderer root element was not found")
}

createRoot(rootElement).render(
  <TooltipProvider>
    <App />
  </TooltipProvider>
)
