import {
  Banknote,
  Check,
  LockKeyhole,
  Minus,
  Plus,
  ReceiptText,
  Search,
  ShoppingBag,
  Trash2,
  Wifi,
  WifiOff,
} from "lucide-react"
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react"

import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Spinner } from "@workspace/ui/components/spinner"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@workspace/ui/components/sidebar"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"

import {
  demoCatalog,
  type CatalogProduct,
  type CatalogProductVariant,
} from "../../shared/catalog"
import {
  businessTypeLabels,
  type BusinessType,
  type SetupConfig,
} from "../../shared/setup-config"
import type { LocalUser, ProvisioningResult } from "../../shared/auth"
import type { CashShiftSummary } from "../../shared/cash-shifts"
import type { CreateSaleInput, Sale } from "../../shared/sales"
import { SetupWizard } from "./SetupWizard"
import { PinLogin } from "./PinLogin"

type CartLine = CatalogProduct & {
  cartLineId: string
  quantity: number
  selectedVariant: CatalogProductVariant | null
}

const currency = new Intl.NumberFormat("pt-MZ", {
  style: "currency",
  currency: "MZN",
  maximumFractionDigits: 2,
})

const formatPrice = (amount: number) => currency.format(amount)
const quantityFormatter = new Intl.NumberFormat("pt-MZ", {
  maximumFractionDigits: 2,
})
const formatQuantity = (quantity: number) => quantityFormatter.format(quantity)

function formatMinorAsInput(minor: number): string {
  return (minor / 100).toFixed(2).replace(".", ",")
}

function formatSignedMinor(minor: number): string {
  const sign = minor > 0 ? "+" : ""
  return `${sign}${currency.format(minor / 100)}`
}

function parseMeticalInput(value: string): number | null {
  const normalized = value.trim().replace(/\s/g, "")
  if (!normalized) return null

  const hasComma = normalized.includes(",")
  const hasDot = normalized.includes(".")
  let canonical = normalized
  if (hasComma && hasDot) {
    canonical = normalized.replace(/\./g, "").replace(",", ".")
  } else if (hasComma) {
    canonical = normalized.replace(",", ".")
  } else {
    canonical = normalized
  }

  if (!/^\d+(\.\d{1,2})?$/.test(canonical)) {
    return null
  }

  const amount = Number(canonical)
  if (!Number.isFinite(amount) || amount < 0) {
    return null
  }

  return Math.round(amount * 100)
}

export function App() {
  const [activeBusinessType, setActiveBusinessType] =
    useState<BusinessType>("retail")
  const [activeCategory, setActiveCategory] = useState("Todos")
  const [cart, setCart] = useState<CartLine[]>([])
  const [query, setQuery] = useState("")
  const [message, setMessage] = useState("")
  const [pendingProduct, setPendingProduct] = useState<CatalogProduct | null>(
    null
  )
  const [pendingQuantity, setPendingQuantity] = useState("0.1")
  const [pendingVariantId, setPendingVariantId] = useState("")
  const [productDialogError, setProductDialogError] = useState("")
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false)
  const [amountTendered, setAmountTendered] = useState("")
  const [checkoutError, setCheckoutError] = useState("")
  const [isCompletingSale, setIsCompletingSale] = useState(false)
  const [completedSale, setCompletedSale] = useState<Sale | null>(null)
  const [currentShift, setCurrentShift] = useState<CashShiftSummary | null>(null)
  const [isShiftDialogOpen, setIsShiftDialogOpen] = useState(false)
  const [shiftMode, setShiftMode] = useState<"open" | "close">("open")
  const [shiftAmount, setShiftAmount] = useState("")
  const [shiftNote, setShiftNote] = useState("")
  const [shiftError, setShiftError] = useState("")
  const [isSavingShift, setIsSavingShift] = useState(false)
  const [isStockDialogOpen, setIsStockDialogOpen] = useState(false)
  const [stockProductId, setStockProductId] = useState("")
  const [stockVariantId, setStockVariantId] = useState("")
  const [stockQuantity, setStockQuantity] = useState("")
  const [stockError, setStockError] = useState("")
  const [isSavingStock, setIsSavingStock] = useState(false)
  const [isHistoryDialogOpen, setIsHistoryDialogOpen] = useState(false)
  const [historyTab, setHistoryTab] = useState<"sales" | "shifts">("sales")
  const [salesHistory, setSalesHistory] = useState<Sale[]>([])
  const [shiftsHistory, setShiftsHistory] = useState<CashShiftSummary[]>([])
  const [isLoadingHistory, setIsLoadingHistory] = useState(false)
  const [isOnline, setIsOnline] = useState(true)
  const [appVersion, setAppVersion] = useState("")
  const [setupConfig, setSetupConfig] = useState<SetupConfig | null>(null)
  const [deviceId, setDeviceId] = useState("")
  const [localUser, setLocalUser] = useState<LocalUser | null>(null)
  const [authenticatedUser, setAuthenticatedUser] = useState<LocalUser | null>(
    null
  )
  const [authenticationError, setAuthenticationError] = useState("")
  const [isAuthenticating, setIsAuthenticating] = useState(false)
  const [products, setProducts] = useState<CatalogProduct[]>([])
  const [isLoadingLocalData, setIsLoadingLocalData] = useState(true)
  const [localDataLoadError, setLocalDataLoadError] = useState("")
  const searchRef = useRef<HTMLInputElement>(null)

  const loadLocalData = useCallback(async () => {
    setIsLoadingLocalData(true)
    setLocalDataLoadError("")

    if (!window.xavissa) {
      if (import.meta.env.DEV) {
        console.info("Running the renderer preview without setup persistence")
        setProducts(demoCatalog)
        setIsLoadingLocalData(false)
        return
      }

      const error = new Error("Xavissa desktop preload bridge is unavailable")
      console.error(error)
      setLocalDataLoadError(
        "Não foi possível aceder à base de dados local. Reinicie a aplicação e tente novamente."
      )
      setIsLoadingLocalData(false)
      return
    }

    try {
      const [savedConfig, catalog, savedUser, savedDeviceId, shift] =
        await Promise.all([
          window.xavissa.getSetupConfig(),
          window.xavissa.getProducts(),
          window.xavissa.getLocalUser(),
          window.xavissa.getDeviceId(),
          window.xavissa.getCurrentCashShift(),
        ])
      setSetupConfig(savedConfig)
      setProducts(catalog)
      setLocalUser(savedUser)
      setDeviceId(savedDeviceId)
      setCurrentShift(shift)
    } catch (error) {
      console.error("Could not load local POS data", error)
      setLocalDataLoadError("Não foi possível carregar os dados locais do POS.")
    } finally {
      setIsLoadingLocalData(false)
    }
  }, [])

  useEffect(() => {
    setIsOnline(navigator.onLine)

    const updateConnection = () => setIsOnline(navigator.onLine)
    window.addEventListener("online", updateConnection)
    window.addEventListener("offline", updateConnection)

    if (window.xavissa) {
      void window.xavissa
        .getAppVersion()
        .then(setAppVersion)
        .catch((error: unknown) => {
          console.error("Could not read the desktop app version", error)
        })
    }

    void loadLocalData()

    return () => {
      window.removeEventListener("online", updateConnection)
      window.removeEventListener("offline", updateConnection)
    }
  }, [loadLocalData])

  useEffect(() => {
    const firstBusinessType = setupConfig?.businessTypes[0]
    if (
      firstBusinessType &&
      !setupConfig.businessTypes.includes(activeBusinessType)
    ) {
      setActiveBusinessType(firstBusinessType)
      setActiveCategory("Todos")
    }
  }, [activeBusinessType, setupConfig])

  async function saveSetupConfiguration(
    configuration: SetupConfig,
    registration: ProvisioningResult,
    pin: string
  ) {
    if (!window.xavissa) {
      throw new Error(
        "O registo local só está disponível na aplicação desktop."
      )
    }

    try {
      const result = await window.xavissa.provisionLocalSetup(
        configuration,
        registration,
        pin
      )
      setSetupConfig(result.configuration)
      setLocalUser(result.user)
      setAuthenticatedUser(result.user)
    } catch (error) {
      console.error("Could not complete local POS provisioning", error)
      throw new Error(
        error instanceof Error
          ? error.message
          : "Não foi possível guardar o registo neste computador."
      )
    }
  }

  async function authenticateSessionPin(pin: string) {
    if (!window.xavissa) {
      setAuthenticationError("A autenticação local não está disponível.")
      return
    }

    setAuthenticationError("")
    setIsAuthenticating(true)

    try {
      const result = await window.xavissa.authenticatePin(pin)
      if (result.success) {
        setAuthenticatedUser(result.user)
        return
      }

      setAuthenticationError(
        result.retryAfterMs
          ? `Demasiadas tentativas. Tente novamente em ${Math.ceil(result.retryAfterMs / 1000)} segundos.`
          : "PIN incorrecto. Verifique o PIN e tente novamente."
      )
    } catch (error) {
      console.error("Could not authenticate the local POS user", error)
      setAuthenticationError("Não foi possível validar o PIN local.")
    } finally {
      setIsAuthenticating(false)
    }
  }

  function lockSession() {
    setAuthenticatedUser(null)
    setAuthenticationError("")
    setCart([])
    setQuery("")
    setMessage("")
  }

  const enabledProducts = useMemo(
    () =>
      products.filter((product) =>
        setupConfig?.businessTypes.includes(product.businessType)
      ),
    [products, setupConfig]
  )

  const currentBusinessType = setupConfig?.businessTypes.includes(
    activeBusinessType
  )
    ? activeBusinessType
    : (setupConfig?.businessTypes[0] ?? activeBusinessType)

  const moduleProducts = useMemo(
    () =>
      products.filter(
        (product) => product.businessType === currentBusinessType
      ),
    [currentBusinessType, products]
  )

  const categories = useMemo(
    () => [
      "Todos",
      ...new Set(moduleProducts.map((product) => product.category)),
    ],
    [moduleProducts]
  )

  const visibleProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("pt-MZ")

    return moduleProducts.filter((product) => {
      const matchesCategory =
        activeCategory === "Todos" || product.category === activeCategory
      const matchesSearch =
        !normalizedQuery ||
        product.name.toLocaleLowerCase("pt-MZ").includes(normalizedQuery) ||
        product.code.includes(normalizedQuery) ||
        product.variants.some((variant) =>
          variant.code.includes(normalizedQuery)
        )

      return matchesCategory && matchesSearch
    })
  }, [activeCategory, moduleProducts, query])

  const itemCount = cart.length
  const totalMinor = cart.reduce(
    (amountMinor, line) =>
      amountMinor +
      Math.round(
        (line.selectedVariant?.priceMinor ?? line.priceMinor) * line.quantity
      ),
    0
  )
  const total = totalMinor / 100

  function addProduct(
    product: CatalogProduct,
    quantity = 1,
    selectedVariant: CatalogProductVariant | null = null
  ) {
    const cartLineId = `${product.id}:${selectedVariant?.id ?? "default"}`
    const existingLine = cart.find((line) => line.cartLineId === cartLineId)
    const nextQuantity = (existingLine?.quantity ?? 0) + quantity

    if (selectedVariant && nextQuantity > selectedVariant.stockQuantity) {
      setMessage(`Stock insuficiente para ${selectedVariant.label}.`)
      return
    }

    if (!selectedVariant && product.saleMode !== "variant") {
      if (product.stockQuantity <= 0) {
        setMessage(`Sem stock disponível para ${product.name}.`)
        return
      }
      if (nextQuantity > product.stockQuantity) {
        setMessage(`Stock insuficiente para ${product.name}.`)
        return
      }
    }

    setCart((currentCart) => {
      const currentLine = currentCart.find(
        (line) => line.cartLineId === cartLineId
      )

      if (currentLine) {
        return currentCart.map((line) =>
          line.cartLineId === cartLineId
            ? { ...line, quantity: line.quantity + quantity }
            : line
        )
      }

      return [
        ...currentCart,
        {
          ...product,
          cartLineId,
          quantity,
          selectedVariant,
        },
      ]
    })
    setMessage(
      `${product.name}${selectedVariant ? ` · ${selectedVariant.label}` : ""} adicionado ao carrinho`
    )
  }

  function selectProduct(
    product: CatalogProduct,
    matchedVariant?: CatalogProductVariant
  ) {
    if (product.saleMode === "unit") {
      addProduct(product)
      return
    }

    setProductDialogError("")
    setPendingProduct(product)
    setPendingVariantId(
      matchedVariant?.id ??
        (product.saleMode === "variant"
          ? (product.variants.find((variant) => variant.stockQuantity > 0)
              ?.id ?? "")
          : "")
    )
    setPendingQuantity(product.saleMode === "weight" ? "0.1" : "1")
  }

  function confirmPendingProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!pendingProduct) {
      return
    }

    if (pendingProduct.saleMode === "weight") {
      const quantity = Number(pendingQuantity)
      if (!Number.isFinite(quantity) || quantity <= 0) {
        setProductDialogError("Indique uma quantidade maior que zero.")
        return
      }

      addProduct(pendingProduct, quantity)
    } else {
      const selectedVariant = pendingProduct.variants.find(
        (variant) => variant.id === pendingVariantId
      )
      if (!selectedVariant || selectedVariant.stockQuantity <= 0) {
        setProductDialogError("Escolha uma variante que tenha stock.")
        return
      }

      addProduct(pendingProduct, 1, selectedVariant)
    }

    setPendingProduct(null)
  }

  function closeProductDialog(open: boolean) {
    if (!open) {
      setPendingProduct(null)
      setProductDialogError("")
    }
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const searchTerm = query.trim().toLocaleLowerCase("pt-MZ")

    if (!searchTerm) {
      searchRef.current?.focus()
      return
    }

    const exactMatch = enabledProducts.find(
      (product) =>
        product.code === searchTerm ||
        product.name.toLocaleLowerCase("pt-MZ") === searchTerm ||
        product.variants.some((variant) => variant.code === searchTerm)
    )

    if (exactMatch) {
      const exactVariant = exactMatch.variants.find(
        (variant) => variant.code === searchTerm
      )
      setActiveBusinessType(exactMatch.businessType)
      selectProduct(exactMatch, exactVariant)
      setQuery("")
      setActiveCategory("Todos")
      if (exactMatch.saleMode === "unit") {
        searchRef.current?.focus()
      }
      return
    }

    setMessage(
      visibleProducts.length
        ? "Escolha um artigo da lista para o adicionar."
        : "Nenhum artigo encontrado no catálogo de demonstração."
    )
  }

  function changeQuantity(cartLineId: string, change: number) {
    const currentLine = cart.find((line) => line.cartLineId === cartLineId)
    if (!currentLine) {
      return
    }

    const step = currentLine.saleMode === "weight" ? 0.01 : 1
    const quantity =
      Math.round((currentLine.quantity + change * step) * 100) / 100
    if (
      quantity > 0 &&
      currentLine.selectedVariant &&
      quantity > currentLine.selectedVariant.stockQuantity
    ) {
      setMessage(
        `Stock insuficiente para ${currentLine.selectedVariant.label}.`
      )
      return
    }

    setCart((currentCart) =>
      currentCart
        .map((line) =>
          line.cartLineId === cartLineId ? { ...line, quantity } : line
        )
        .filter((line) => line.quantity > 0)
    )
    setMessage("")
  }

  function clearCart() {
    setCart([])
    setMessage("Carrinho limpo")
  }

  function openCheckout() {
    if (cart.length === 0) {
      return
    }
    if (!currentShift) {
      setMessage("Abra o turno de caixa antes de finalizar uma venda.")
      return
    }
    setCheckoutError("")
    setAmountTendered(formatMinorAsInput(totalMinor))
    setIsCheckoutOpen(true)
  }

  function closeCheckout(open: boolean) {
    if (isCompletingSale) {
      return
    }
    setIsCheckoutOpen(open)
    if (!open) {
      setCheckoutError("")
    }
  }

  function openShiftDialog(mode: "open" | "close") {
    setShiftMode(mode)
    setShiftError("")
    setShiftNote("")
    setShiftAmount(
      mode === "open"
        ? ""
        : formatMinorAsInput(currentShift?.expectedCashMinor ?? 0)
    )
    setIsShiftDialogOpen(true)
  }

  function closeShiftDialog(open: boolean) {
    if (isSavingShift) {
      return
    }
    setIsShiftDialogOpen(open)
    if (!open) {
      setShiftError("")
    }
  }

  function openStockDialog(productId?: string) {
    const first = productId ?? products[0]?.id ?? ""
    const product = products.find((item) => item.id === first) ?? null
    setStockProductId(first)
    const variant = product?.variants[0]
    setStockVariantId(variant?.id ?? "")
    setStockQuantity(
      product
        ? String(product.saleMode === "variant" ? (variant?.stockQuantity ?? 0) : product.stockQuantity)
        : ""
    )
    setStockError("")
    setIsStockDialogOpen(true)
  }

  function closeStockDialog(open: boolean) {
    if (isSavingStock) return
    setIsStockDialogOpen(open)
    if (!open) setStockError("")
  }

  async function openHistoryDialog() {
    setIsHistoryDialogOpen(true)
    setIsLoadingHistory(true)
    if (!window.xavissa) {
      setIsLoadingHistory(false)
      return
    }
    try {
      const [sales, shifts] = await Promise.all([
        window.xavissa.listRecentSales(20),
        window.xavissa.listClosedCashShifts(20),
      ])
      setSalesHistory(sales)
      setShiftsHistory(shifts)
    } catch (error) {
      console.error("Could not load history", error)
      setMessage("Não foi possível carregar o histórico.")
    } finally {
      setIsLoadingHistory(false)
    }
  }

  async function submitStockAdjustment() {
    if (!window.xavissa || !authenticatedUser) {
      setStockError("O ajuste de stock não está disponível.")
      return
    }
    const product = products.find((item) => item.id === stockProductId)
    if (!product) {
      setStockError("Seleccione um produto.")
      return
    }
    const quantity = Number(stockQuantity.replace(",", "."))
    if (!Number.isFinite(quantity) || quantity < 0) {
      setStockError("Indique uma quantidade válida.")
      return
    }
    if (product.saleMode !== "weight" && !Number.isInteger(quantity)) {
      setStockError("A quantidade deve ser um número inteiro.")
      return
    }

    setIsSavingStock(true)
    setStockError("")
    try {
      const updated = await window.xavissa.adjustStock(
        {
          productId: product.id,
          ...(product.saleMode === "variant" ? { variantId: stockVariantId } : {}),
          newQuantity: quantity,
        },
        authenticatedUser.id
      )
      setProducts((current) =>
        current.map((item) => (item.id === updated.id ? updated : item))
      )
      setMessage(`Stock actualizado para ${updated.name}.`)
      setIsStockDialogOpen(false)
    } catch (error) {
      console.error("Could not adjust stock", error)
      setStockError(
        error instanceof Error ? error.message : "Não foi possível ajustar o stock."
      )
    } finally {
      setIsSavingStock(false)
    }
  }

  async function submitShift() {
    if (!window.xavissa || !authenticatedUser) {
      setShiftError("A operação de caixa não está disponível.")
      return
    }

    const amount = parseMeticalInput(shiftAmount)
    if (amount === null) {
      setShiftError(
        shiftMode === "open"
          ? "Indique o fundo de maneio."
          : "Indique o valor contado em caixa."
      )
      return
    }

    setIsSavingShift(true)
    setShiftError("")

    try {
      if (shiftMode === "open") {
        const shift = await window.xavissa.openCashShift(
          { openingFloatMinor: amount },
          authenticatedUser.id
        )
        setCurrentShift(shift)
        setMessage("Turno de caixa aberto.")
      } else {
        const shift = await window.xavissa.closeCashShift(
          { countedCashMinor: amount, closingNote: shiftNote || undefined },
          authenticatedUser.id
        )
        setCurrentShift(null)
        setMessage(
          `Turno fechado. Diferença: ${formatSignedMinor(shift.differenceMinor ?? 0)}.`
        )
      }
      setIsShiftDialogOpen(false)
      setShiftAmount("")
      setShiftNote("")
    } catch (error) {
      console.error("Could not update cash shift", error)
      setShiftError(
        error instanceof Error
          ? error.message
          : "Não foi possível actualizar o turno de caixa."
      )
    } finally {
      setIsSavingShift(false)
    }
  }

  async function completeSale() {
    if (!window.xavissa || !authenticatedUser || !setupConfig) {
      setCheckoutError("Não foi possível concluir a venda neste ambiente.")
      return
    }
    if (!currentShift) {
      setCheckoutError("Abra o turno de caixa antes de registar vendas.")
      return
    }

    const tenderedMinor = parseMeticalInput(amountTendered)
    if (tenderedMinor === null) {
      setCheckoutError("Indique o valor recebido.")
      return
    }
    if (tenderedMinor < totalMinor) {
      setCheckoutError("O valor recebido é inferior ao total.")
      return
    }

    const input: CreateSaleInput = {
      businessType: currentBusinessType,
      paymentMethod: "cash",
      amountTenderedMinor: tenderedMinor,
      lines: cart.map((line) => ({
        productId: line.id,
        name: line.name,
        code: line.code,
        category: line.category,
        unitLabel: line.unitLabel,
        saleMode: line.saleMode,
        quantity: line.quantity,
        unitPriceMinor: line.selectedVariant?.priceMinor ?? line.priceMinor,
        ...(line.selectedVariant
          ? {
              variant: {
                id: line.selectedVariant.id,
                label: line.selectedVariant.label,
              },
            }
          : {}),
      })),
    }

    setIsCompletingSale(true)
    setCheckoutError("")

    try {
      const sale = await window.xavissa.createSale(input, authenticatedUser.id)
      setCompletedSale(sale)
      setCart([])
      setIsCheckoutOpen(false)
      setAmountTendered("")
      setMessage("")
      const [updatedShift, updatedProducts] = await Promise.all([
        window.xavissa.getCurrentCashShift(),
        window.xavissa.getProducts(),
      ])
      setCurrentShift(updatedShift)
      setProducts(updatedProducts)
    } catch (error) {
      console.error("Could not complete sale", error)
      setCheckoutError(
        error instanceof Error
          ? error.message
          : "Não foi possível guardar a venda."
      )
    } finally {
      setIsCompletingSale(false)
    }
  }

  if (isLoadingLocalData) {
    return (
      <main className="app-bootstrap" aria-live="polite">
        <Spinner aria-label="A carregar dados locais" />
        <span>A carregar dados locais...</span>
      </main>
    )
  }

  if (localDataLoadError) {
    return (
      <main className="app-bootstrap">
        <section className="app-bootstrap-message">
          <Alert variant="destructive">
            <AlertDescription>{localDataLoadError}</AlertDescription>
          </Alert>
          <Button type="button" onClick={() => void loadLocalData()}>
            Tentar novamente
          </Button>
        </section>
      </main>
    )
  }

  if (!setupConfig) {
    return (
      <SetupWizard
        onComplete={saveSetupConfiguration}
        persistenceAvailable={Boolean(window.xavissa)}
        deviceId={deviceId}
        initialConfiguration={setupConfig}
      />
    )
  }

  if (!localUser) {
    return (
      <SetupWizard
        onComplete={saveSetupConfiguration}
        persistenceAvailable={Boolean(window.xavissa)}
        deviceId={deviceId}
        initialConfiguration={setupConfig}
      />
    )
  }

  if (!authenticatedUser) {
    return (
      <PinLogin
        userName={localUser.name}
        errorMessage={authenticationError}
        isLoading={isAuthenticating}
        onSubmit={authenticateSessionPin}
      />
    )
  }

  return (
    <SidebarProvider
      className="pos-shell"
      style={{ "--sidebar-width": "248px" } as CSSProperties}
    >
      <Sidebar collapsible="none" className="sidebar">
        <SidebarHeader className="sidebar-header">
          <div className="brand-lockup">
            <div className="brand-mark">x</div>
            <div className="brand-name">xavissa</div>
          </div>
          <div className="store-block">
            <strong>{setupConfig.storeName}</strong>
            <span>{setupConfig.branchName}</span>
          </div>
        </SidebarHeader>

        <SidebarContent className="sidebar-content">
          <SidebarGroup className="sidebar-nav-group">
            <SidebarGroupContent>
              <nav aria-label="Navegação principal">
                <SidebarMenu className="primary-nav">
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      className="nav-item nav-item-active"
                      isActive
                      aria-current="page"
                    >
                      <ShoppingBag size={17} aria-hidden="true" />
                      <span>Vendas</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </nav>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="sidebar-bottom">
          <div className={`sidebar-status ${isOnline ? "online" : "offline"}`}>
            {isOnline ? (
              <Wifi size={14} aria-hidden="true" />
            ) : (
              <WifiOff size={14} aria-hidden="true" />
            )}
            <span>{isOnline ? "Online" : "Sem ligação"}</span>
          </div>
          <div className="operator-card">
            <div className="operator-avatar">
              {authenticatedUser.name.charAt(0).toLocaleUpperCase("pt-MZ")}
            </div>
            <div className="operator-copy">
              <strong>{authenticatedUser.name}</strong>
              <span>{setupConfig.terminalName}</span>
            </div>
            <button
              type="button"
              className="icon-button"
              aria-label="Bloquear sessão"
              title="Bloquear sessão"
              onClick={lockSession}
            >
              <LockKeyhole size={16} aria-hidden="true" />
            </button>
          </div>
          {appVersion && (
            <span className="sidebar-version">Versão {appVersion}</span>
          )}
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="workspace">
        <header className="topbar">
          <h1>Vendas</h1>
          <div className="topbar-right">
            <div
              className={`shift-status ${currentShift ? "open" : "closed"}`}
              aria-live="polite"
            >
              <span className="shift-status-dot" aria-hidden="true" />
              <span>{currentShift ? "Caixa aberta" : "Caixa fechada"}</span>
            </div>
            {currentShift ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => openShiftDialog("close")}
              >
                Fechar caixa
              </Button>
            ) : (
              <Button type="button" size="sm" onClick={() => openShiftDialog("open")}>
                Abrir caixa
              </Button>
            )}
            <Button type="button" variant="outline" size="sm" onClick={() => openStockDialog()}>
              Stock
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => void openHistoryDialog()}>
              Histórico
            </Button>
            <Badge variant="outline" className="demo-badge">
              Demonstração
            </Badge>
            <span className="topbar-date">
              {new Intl.DateTimeFormat("pt-MZ", {
                weekday: "long",
                day: "2-digit",
                month: "long",
              }).format(new Date())}
            </span>
          </div>
        </header>

        <div className="sales-layout">
          <section className="catalog-panel" aria-label="Catálogo">
            {setupConfig.businessTypes.length > 1 && (
              <div className="business-module-list" aria-label="Módulos activos">
                {setupConfig.businessTypes.map((businessType) => (
                  <button
                    key={businessType}
                    className={`business-module-chip ${currentBusinessType === businessType ? "selected" : ""}`}
                    type="button"
                    aria-pressed={currentBusinessType === businessType}
                    onClick={() => {
                      setActiveBusinessType(businessType)
                      setActiveCategory("Todos")
                      setQuery("")
                      setMessage("")
                    }}
                  >
                    {businessTypeLabels[businessType]}
                  </button>
                ))}
              </div>
            )}

            <form className="search-form" onSubmit={handleSearch} role="search">
              <Search size={17} className="search-icon" aria-hidden="true" />
              <Input
                ref={searchRef}
                className="search-input"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setMessage("")
                }}
                placeholder="Pesquisar por nome ou código"
                aria-label="Pesquisar artigo ou código de barras"
              />
            </form>
            {message && (
              <p className="search-feedback" role="status">
                {message}
              </p>
            )}

            <div className="catalog-toolbar">
              <div className="category-list" aria-label="Categorias">
                {categories.map((category) => (
                  <button
                    key={category}
                    className={`category-chip ${activeCategory === category ? "selected" : ""}`}
                    type="button"
                    onClick={() => setActiveCategory(category)}
                  >
                    {category}
                  </button>
                ))}
              </div>
              <span className="catalog-result-count">
                {visibleProducts.length}{" "}
                {visibleProducts.length === 1 ? "artigo" : "artigos"}
              </span>
            </div>

            <div className="product-grid">
              {visibleProducts.map((product) => {
                const availableStock =
                  product.saleMode === "variant"
                    ? product.variants.reduce((sum, variant) => sum + variant.stockQuantity, 0)
                    : product.stockQuantity
                const outOfStock = availableStock <= 0

                return (
                <button
                  key={product.id}
                  className={`product-card${outOfStock ? " is-out-of-stock" : ""}`}
                  type="button"
                  onClick={() => selectProduct(product)}
                  disabled={outOfStock}
                >
                  <div className="product-card-top">
                    <span className="product-category">{product.category}</span>
                    {product.collection && (
                      <span className="product-collection">
                        {product.collection}
                      </span>
                    )}
                  </div>
                  <strong className="product-name">{product.name}</strong>
                  <span className="product-code">{product.code}</span>
                  <div className="product-card-footer">
                    <div>
                      <span className="product-price">
                        {formatPrice(product.priceMinor / 100)}
                      </span>
                      <span className="product-unit">
                        / {product.unitLabel}
                      </span>
                      <span className="product-meta">
                        {outOfStock
                          ? "Sem stock"
                          : product.saleMode === "variant"
                            ? `${availableStock} em stock`
                            : `Stock: ${formatQuantity(availableStock)}`}
                      </span>
                    </div>
                    <span className="add-product-icon">
                      <Plus size={16} aria-hidden="true" />
                    </span>
                  </div>
                </button>
                )
              })}
              {visibleProducts.length === 0 && (
                <div className="empty-search">
                  <strong>Nenhum artigo encontrado</strong>
                  <span>Experimente outro nome ou código.</span>
                </div>
              )}
            </div>
          </section>

          <aside className="cart-panel" aria-labelledby="cart-title">
            <div className="cart-header">
              <h2 id="cart-title">Carrinho</h2>
              <div className="cart-header-actions">
                <span className="cart-count">
                  {itemCount} {itemCount === 1 ? "artigo" : "artigos"}
                </span>
                <button
                  className="clear-cart-button"
                  type="button"
                  onClick={clearCart}
                  disabled={cart.length === 0}
                >
                  <Trash2 size={14} aria-hidden="true" />
                  Limpar
                </button>
              </div>
            </div>

            <div className="cart-lines" aria-live="polite">
              {cart.length === 0 ? (
                <div className="empty-cart">
                  <strong>O carrinho está vazio</strong>
                  <span>Seleccione artigos do catálogo.</span>
                </div>
              ) : (
                cart.map((line) => (
                  <div className="cart-line" key={line.cartLineId}>
                    <div className="cart-line-info">
                      <strong>
                        {line.name}
                        {line.selectedVariant
                          ? ` · ${line.selectedVariant.label}`
                          : ""}
                      </strong>
                      <span>
                        {formatPrice(
                          (line.selectedVariant?.priceMinor ??
                            line.priceMinor) / 100
                        )}{" "}
                        / {line.unitLabel}
                      </span>
                      <div className="quantity-control">
                        <button
                          type="button"
                          aria-label={`Diminuir quantidade de ${line.name}`}
                          onClick={() => changeQuantity(line.cartLineId, -1)}
                        >
                          <Minus size={13} aria-hidden="true" />
                        </button>
                        <span>{formatQuantity(line.quantity)}</span>
                        <button
                          type="button"
                          aria-label={`Aumentar quantidade de ${line.name}`}
                          onClick={() => changeQuantity(line.cartLineId, 1)}
                        >
                          <Plus size={13} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <strong className="cart-line-total">
                      {formatPrice(
                        Math.round(
                          (line.selectedVariant?.priceMinor ??
                            line.priceMinor) * line.quantity
                        ) / 100
                      )}
                    </strong>
                  </div>
                ))
              )}
            </div>

            <div className="cart-summary">
              <div className="summary-total">
                <span>Total</span>
                <strong>{formatPrice(total)}</strong>
              </div>
              <Button
                className="checkout-button"
                type="button"
                disabled={cart.length === 0}
                onClick={openCheckout}
              >
                <Banknote size={17} aria-hidden="true" />
                Finalizar venda
              </Button>
              <p className="checkout-note">
                {currentShift
                  ? "O pagamento é registado localmente neste computador."
                  : "Abra o turno de caixa para registar vendas."}
              </p>
            </div>
          </aside>
        </div>
      </SidebarInset>
      <Dialog open={isHistoryDialogOpen} onOpenChange={setIsHistoryDialogOpen}>
        <DialogContent className="pos-product-dialog pos-history-dialog">
          <DialogHeader>
            <DialogTitle>Histórico</DialogTitle>
            <DialogDescription>
              Vendas recentes e fechos de caixa guardados neste computador.
            </DialogDescription>
          </DialogHeader>

          <div className="history-tabs" role="tablist" aria-label="Tipo de histórico">
            <button
              type="button"
              className={`history-tab${historyTab === "sales" ? " active" : ""}`}
              role="tab"
              aria-selected={historyTab === "sales"}
              onClick={() => setHistoryTab("sales")}
            >
              Vendas
            </button>
            <button
              type="button"
              className={`history-tab${historyTab === "shifts" ? " active" : ""}`}
              role="tab"
              aria-selected={historyTab === "shifts"}
              onClick={() => setHistoryTab("shifts")}
            >
              Turnos
            </button>
          </div>

          <div className="history-list">
            {isLoadingHistory ? (
              <p className="history-empty">A carregar...</p>
            ) : historyTab === "sales" ? (
              salesHistory.length === 0 ? (
                <p className="history-empty">Ainda não há vendas registadas.</p>
              ) : (
                salesHistory.map((sale) => (
                  <div className="history-row" key={sale.id}>
                    <div>
                      <strong>Venda #{String(sale.saleNumber).padStart(4, "0")}</strong>
                      <span>{new Intl.DateTimeFormat("pt-MZ", { dateStyle: "short", timeStyle: "short" }).format(new Date(sale.createdAt))}</span>
                    </div>
                    <div className="history-row-end">
                      <strong>{formatPrice(sale.totalMinor / 100)}</strong>
                      <span>{sale.lines.length} {sale.lines.length === 1 ? "linha" : "linhas"}</span>
                    </div>
                  </div>
                ))
              )
            ) : shiftsHistory.length === 0 ? (
              <p className="history-empty">Ainda não há turnos fechados.</p>
            ) : (
              shiftsHistory.map((shift) => (
                <div className="history-row" key={shift.id}>
                  <div>
                    <strong>{new Intl.DateTimeFormat("pt-MZ", { dateStyle: "short", timeStyle: "short" }).format(new Date(shift.closedAt ?? shift.openedAt))}</strong>
                    <span>{shift.openedByUserName}</span>
                  </div>
                  <div className="history-row-end">
                    <strong>{formatPrice((shift.expectedCashMinor ?? 0) / 100)}</strong>
                    <span className={shift.differenceMinor === 0 ? "history-ok" : "history-diff"}>
                      Dif.: {formatSignedMinor(shift.differenceMinor ?? 0)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isStockDialogOpen} onOpenChange={closeStockDialog}>
        <DialogContent className="pos-product-dialog">
          <DialogHeader>
            <DialogTitle>Ajustar stock</DialogTitle>
            <DialogDescription>
              Defina a quantidade actual em stock para o produto seleccionado.
            </DialogDescription>
          </DialogHeader>

          <div className="checkout-dialog-body">
            <label className="product-quantity-field">
              <span>Produto</span>
              <select
                className="stock-select"
                value={stockProductId}
                onChange={(event) => {
                  const id = event.target.value
                  const product = products.find((item) => item.id === id) ?? null
                  setStockProductId(id)
                  const variant = product?.variants[0]
                  setStockVariantId(variant?.id ?? "")
                  setStockQuantity(
                    product
                      ? String(
                          product.saleMode === "variant"
                            ? (variant?.stockQuantity ?? 0)
                            : product.stockQuantity
                        )
                      : ""
                  )
                  setStockError("")
                }}
              >
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} ({product.code})
                  </option>
                ))}
              </select>
            </label>

            {(() => {
              const product = products.find((item) => item.id === stockProductId)
              if (!product || product.saleMode !== "variant") return null
              return (
                <label className="product-quantity-field">
                  <span>Variante</span>
                  <select
                    className="stock-select"
                    value={stockVariantId}
                    onChange={(event) => {
                      const id = event.target.value
                      setStockVariantId(id)
                      const variant = product.variants.find((item) => item.id === id)
                      setStockQuantity(String(variant?.stockQuantity ?? 0))
                      setStockError("")
                    }}
                  >
                    {product.variants.map((variant) => (
                      <option key={variant.id} value={variant.id}>
                        {variant.label}
                      </option>
                    ))}
                  </select>
                </label>
              )
            })()}

            <label className="product-quantity-field">
              <span>Quantidade em stock</span>
              <Input
                type="text"
                inputMode="decimal"
                value={stockQuantity}
                onChange={(event) => {
                  setStockQuantity(event.target.value)
                  setStockError("")
                }}
                placeholder="0"
              />
            </label>

            {stockError && (
              <p className="product-dialog-error" role="alert">
                {stockError}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => closeStockDialog(false)}
              disabled={isSavingStock}
            >
              Cancelar
            </Button>
            <Button type="button" onClick={() => void submitStockAdjustment()} disabled={isSavingStock}>
              {isSavingStock ? "A guardar..." : "Guardar stock"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isShiftDialogOpen} onOpenChange={closeShiftDialog}>
        <DialogContent className="pos-product-dialog">
          <DialogHeader>
            <DialogTitle>
              {shiftMode === "open" ? "Abrir caixa" : "Fechar caixa"}
            </DialogTitle>
            <DialogDescription>
              {shiftMode === "open"
                ? "Indique o fundo de maneio para iniciar o turno."
                : "Confirme o valor contado antes de fechar o turno."}
            </DialogDescription>
          </DialogHeader>

          <div className="checkout-dialog-body">
            {shiftMode === "close" && currentShift && (
              <div className="shift-summary-card">
                <div className="receipt-row">
                  <span>Fundo de maneio</span>
                  <span>{formatPrice(currentShift.openingFloatMinor / 100)}</span>
                </div>
                <div className="receipt-row">
                  <span>Vendas em numerário</span>
                  <span>{formatPrice(currentShift.cashSalesTotalMinor / 100)}</span>
                </div>
                <div className="receipt-row">
                  <span>Esperado em caixa</span>
                  <strong>{formatPrice(currentShift.expectedCashMinor / 100)}</strong>
                </div>
              </div>
            )}

            <label className="product-quantity-field">
              <span>
                {shiftMode === "open"
                  ? "Fundo de maneio (MZN)"
                  : "Valor contado (MZN)"}
              </span>
              <Input
                type="text"
                inputMode="decimal"
                value={shiftAmount}
                onChange={(event) => {
                  setShiftAmount(event.target.value)
                  setShiftError("")
                }}
                placeholder="0,00"
              />
            </label>

            {shiftMode === "close" && currentShift && (
              <div className="checkout-total-row checkout-change-row">
                <span>Diferença</span>
                <strong>
                  {(() => {
                    const counted = parseMeticalInput(shiftAmount)
                    if (counted === null) return "—"
                    return formatSignedMinor(counted - currentShift.expectedCashMinor)
                  })()}
                </strong>
              </div>
            )}

            {shiftMode === "close" && (
              <label className="product-quantity-field">
                <span>Nota (opcional)</span>
                <Input
                  type="text"
                  value={shiftNote}
                  onChange={(event) => setShiftNote(event.target.value)}
                  placeholder="Ex.: troco deixado para o próximo turno"
                />
              </label>
            )}

            {shiftError && (
              <p className="product-dialog-error" role="alert">
                {shiftError}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => closeShiftDialog(false)}
              disabled={isSavingShift}
            >
              Cancelar
            </Button>
            <Button type="button" onClick={() => void submitShift()} disabled={isSavingShift}>
              {isSavingShift
                ? "A guardar..."
                : shiftMode === "open"
                  ? "Abrir turno"
                  : "Fechar turno"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isCheckoutOpen} onOpenChange={closeCheckout}>
        <DialogContent className="pos-product-dialog">
          <DialogHeader>
            <DialogTitle>Finalizar venda</DialogTitle>
            <DialogDescription>
              Confirme o pagamento em numerário para concluir a venda.
            </DialogDescription>
          </DialogHeader>

          <div className="checkout-dialog-body">
            <div className="checkout-total-row">
              <span>Total a pagar</span>
              <strong>{formatPrice(total)}</strong>
            </div>

            <label className="product-quantity-field">
              <span>Valor recebido (MZN)</span>
              <Input
                type="text"
                inputMode="decimal"
                value={amountTendered}
                onChange={(event) => {
                  setAmountTendered(event.target.value)
                  setCheckoutError("")
                }}
                placeholder="0,00"
              />
            </label>

            <div className="checkout-total-row checkout-change-row">
              <span>Troco</span>
              <strong>
                {(() => {
                  const tendered = parseMeticalInput(amountTendered)
                  if (tendered === null) return "—"
                  const change = tendered - totalMinor
                  return change >= 0 ? formatPrice(change / 100) : "Valor insuficiente"
                })()}
              </strong>
            </div>

            {checkoutError && (
              <p className="product-dialog-error" role="alert">
                {checkoutError}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => closeCheckout(false)}
              disabled={isCompletingSale}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => void completeSale()}
              disabled={isCompletingSale || cart.length === 0}
            >
              {isCompletingSale ? "A guardar..." : "Confirmar pagamento"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(completedSale)}
        onOpenChange={(open) => {
          if (!open) setCompletedSale(null)
        }}
      >
        <DialogContent className="pos-product-dialog">
          {completedSale && (
            <>
              <DialogHeader>
                <DialogTitle>Venda concluída</DialogTitle>
                <DialogDescription>
                  A venda foi guardada localmente.
                </DialogDescription>
              </DialogHeader>

              <div className="receipt-card">
                <div className="receipt-row">
                  <span>Recibo</span>
                  <strong>#{String(completedSale.saleNumber).padStart(4, "0")}</strong>
                </div>
                <div className="receipt-row">
                  <span>Total</span>
                  <strong>{formatPrice(completedSale.totalMinor / 100)}</strong>
                </div>
                <div className="receipt-row">
                  <span>Recebido</span>
                  <span>{formatPrice(completedSale.amountTenderedMinor / 100)}</span>
                </div>
                <div className="receipt-row">
                  <span>Troco</span>
                  <span>{formatPrice(completedSale.changeMinor / 100)}</span>
                </div>
              </div>

              <DialogFooter>
                <Button type="button" onClick={() => setCompletedSale(null)}>
                  <ReceiptText size={16} aria-hidden="true" />
                  Nova venda
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(pendingProduct)} onOpenChange={closeProductDialog}>
        <DialogContent className="pos-product-dialog">
          {pendingProduct && (
            <>
              <DialogHeader>
                <DialogTitle>{pendingProduct.name}</DialogTitle>
                <DialogDescription>
                  {pendingProduct.saleMode === "weight"
                    ? `Preço por ${pendingProduct.unitLabel}: ${formatPrice(pendingProduct.priceMinor / 100)}`
                    : `Escolha tamanho e cor. ${pendingProduct.collection ? `Coleção ${pendingProduct.collection}.` : ""}`}
                </DialogDescription>
              </DialogHeader>
              <form
                className="product-dialog-form"
                onSubmit={confirmPendingProduct}
              >
                {pendingProduct.saleMode === "weight" ? (
                  <label className="product-quantity-field">
                    Quantidade ({pendingProduct.unitLabel})
                    <Input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={pendingQuantity}
                      onChange={(event) =>
                        setPendingQuantity(event.target.value)
                      }
                      aria-label={`Quantidade em ${pendingProduct.unitLabel}`}
                      autoFocus
                      required
                    />
                  </label>
                ) : (
                  <div
                    className="product-variant-grid"
                    role="group"
                    aria-label="Variantes disponíveis"
                  >
                    {pendingProduct.variants.map((variant) => (
                      <button
                        key={variant.id}
                        className={`product-variant-option ${pendingVariantId === variant.id ? "selected" : ""}`}
                        type="button"
                        aria-pressed={pendingVariantId === variant.id}
                        disabled={variant.stockQuantity === 0}
                        onClick={() => {
                          setPendingVariantId(variant.id)
                          setProductDialogError("")
                        }}
                      >
                        <strong>{variant.label}</strong>
                        <span>
                          {variant.stockQuantity > 0
                            ? `${variant.stockQuantity} em stock`
                            : "Sem stock"}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                {productDialogError && (
                  <p className="product-dialog-error" role="alert">
                    {productDialogError}
                  </p>
                )}
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => closeProductDialog(false)}
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    disabled={
                      pendingProduct.saleMode === "variant" &&
                      !pendingProduct.variants.some(
                        (variant) =>
                          variant.id === pendingVariantId &&
                          variant.stockQuantity > 0
                      )
                    }
                  >
                    Adicionar ao carrinho
                  </Button>
                </DialogFooter>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  )
}
