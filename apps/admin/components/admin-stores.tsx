"use client"

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react"
import Link from "next/link"
import {
  BookOpen,
  Building2,
  CalendarDays,
  Check,
  Clipboard,
  KeyRound,
  LayersIcon,
  Plus,
  RefreshCw,
  Store,
  Users,
  UsersIcon,
} from "lucide-react"
import { z } from "zod"

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Badge } from "@workspace/ui/components/badge"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Separator } from "@workspace/ui/components/separator"
import { Spinner } from "@workspace/ui/components/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

import {
  businessTypeNames,
  businessTypeSchema,
  formatDate,
  requestJson,
} from "@/lib/admin-client"

const catalogSchema = z.object({
  packages: z.array(
    z.object({
      id: z.uuid(),
      code: z.string(),
      name: z.string(),
      businessTypes: z.array(businessTypeSchema),
      maxUsers: z.number(),
      maxBranches: z.number(),
      maxDevices: z.number(),
    })
  ),
  agents: z.array(
    z.object({
      id: z.uuid(),
      code: z.string(),
      name: z.string(),
    })
  ),
})

const storesSchema = z.array(
  z.object({
    id: z.uuid(),
    name: z.string(),
    nuit: z.string(),
    contact: z.string(),
    createdAt: z.string(),
    licenseStatus: z.string(),
    expiresAt: z.string(),
    packageName: z.string(),
    agentName: z.string(),
  })
)

const createdLicenseSchema = z.object({
  store: z.object({
    id: z.uuid(),
    name: z.string(),
    nuit: z.string(),
    address: z.string(),
    contact: z.string(),
    defaultCurrency: z.string(),
  }),
  license: z.object({
    id: z.uuid(),
    key: z.string(),
    status: z.string(),
    expiresAt: z.string(),
    packageName: z.string(),
    agentName: z.string(),
    businessTypes: z.array(businessTypeSchema),
    maxUsers: z.number(),
    maxBranches: z.number(),
    maxDevices: z.number(),
  }),
})

type AdminCatalog = z.infer<typeof catalogSchema>
type StoreRow = z.infer<typeof storesSchema>[number]
type CreatedLicense = z.infer<typeof createdLicenseSchema>
type StoreForm = {
  name: string
  nuit: string
  address: string
  contact: string
  defaultCurrency: string
  packageId: string
  agentId: string
  expiresOn: string
}

export function AdminStores() {
  const [catalog, setCatalog] = useState<AdminCatalog | null>(null)
  const [stores, setStores] = useState<StoreRow[]>([])
  const [createdLicense, setCreatedLicense] = useState<CreatedLicense | null>(
    null
  )
  const [errorMessage, setErrorMessage] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [copyMessage, setCopyMessage] = useState("")
  const [form, setForm] = useState<StoreForm>(() => ({
    name: "",
    nuit: "",
    address: "",
    contact: "",
    defaultCurrency: "MZN",
    packageId: "",
    agentId: "",
    expiresOn: nextYearDate(),
  }))

  const loadAdminData = useCallback(async () => {
    setIsLoading(true)
    setErrorMessage("")

    try {
      const [catalogResult, storesResult] = await Promise.all([
        requestJson("/api/admin/catalog", catalogSchema),
        requestJson("/api/admin/stores", storesSchema),
      ])
      setCatalog(catalogResult)
      setStores(storesResult)
      setForm((current) => ({
        ...current,
        packageId: current.packageId || catalogResult.packages[0]?.id || "",
        agentId: current.agentId || catalogResult.agents[0]?.id || "",
      }))
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar os dados do admin."
      )
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadAdminData()
  }, [loadAdminData])

  function updateField<K extends keyof StoreForm>(key: K, value: StoreForm[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function handleCreateStore(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage("")
    setCopyMessage("")
    setCreatedLicense(null)
    setIsSubmitting(true)

    try {
      const expiresAt = new Date(`${form.expiresOn}T23:59:59.999Z`)
      const result = await requestJson(
        "/api/admin/stores",
        createdLicenseSchema,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: form.name,
            nuit: form.nuit,
            address: form.address,
            contact: form.contact,
            defaultCurrency: form.defaultCurrency,
            packageId: form.packageId,
            agentId: form.agentId,
            expiresAt: expiresAt.toISOString(),
          }),
        }
      )
      setCreatedLicense(result)
      setForm((current) => ({
        ...current,
        name: "",
        nuit: "",
        address: "",
        contact: "",
      }))
      await loadAdminData()
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível registar a loja."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  async function copyLicenseKey() {
    if (!createdLicense) {
      return
    }

    try {
      await navigator.clipboard.writeText(createdLicense.license.key)
      setCopyMessage("Chave copiada.")
    } catch {
      setCopyMessage("Não foi possível copiar. Seleccione a chave manualmente.")
    }
  }

  const selectedPackage = catalog?.packages.find(
    (licensePackage) => licensePackage.id === form.packageId
  )
  const activeLicenses = stores.filter(isStoreActive).length
  const inactiveLicenses = stores.length - activeLicenses

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Lojas e licenças
          </h1>
          <p className="text-sm text-muted-foreground">
            Registe lojas, emita licenças e acompanhe o estado das activações.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => void loadAdminData()}
          disabled={isLoading}
        >
          {isLoading ? <Spinner /> : <RefreshCw />}
          Actualizar dados
        </Button>
      </div>

      {errorMessage && (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}

      {createdLicense && (
        <Alert className="border-emerald-600/25 bg-emerald-50/60 text-emerald-950 dark:bg-emerald-950/20 dark:text-emerald-50">
          <Check className="text-emerald-600 dark:text-emerald-400" />
          <AlertTitle>Loja registada e licença emitida</AlertTitle>
          <AlertDescription className="space-y-3 text-emerald-900/80 dark:text-emerald-100/80">
            <p>
              {createdLicense.store.name} · {createdLicense.license.packageName}
            </p>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <code className="min-w-0 flex-1 rounded-lg border border-emerald-600/20 bg-background/80 px-3 py-2 font-mono text-xs [overflow-wrap:anywhere] text-foreground">
                {createdLicense.license.key}
              </code>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void copyLicenseKey()}
              >
                <Clipboard />
                Copiar chave
              </Button>
            </div>
            <p className="text-xs">
              Copie e entregue esta chave ao responsável pela instalação. Ela
              não será mostrada novamente.
            </p>
            {copyMessage && (
              <p className="text-xs" role="status">
                {copyMessage}
              </p>
            )}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          icon={<Store />}
          label="Lojas registadas"
          value={stores.length}
          hint="Total de lojas na base de dados."
        />
        <StatCard
          icon={<KeyRound />}
          label="Licenças activas"
          value={activeLicenses}
          hint="Válidas e prontas a usar."
        />
        <StatCard
          icon={<CalendarDays />}
          label="Expiradas ou inactivas"
          value={inactiveLicenses}
          hint="Necessitam de renovação."
        />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card id="register">
          <CardHeader>
            <CardTitle>Registar uma loja</CardTitle>
            <CardDescription>
              Dados comerciais e licença inicial.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="grid gap-5" onSubmit={handleCreateStore}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2 sm:col-span-2">
                  <Label htmlFor="store-name">Nome da loja *</Label>
                  <Input
                    id="store-name"
                    required
                    maxLength={160}
                    value={form.name}
                    onChange={(event) =>
                      updateField("name", event.target.value)
                    }
                    placeholder="Ex.: Mercearia da Vânia"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="store-nuit">NUIT</Label>
                  <Input
                    id="store-nuit"
                    maxLength={32}
                    value={form.nuit}
                    onChange={(event) =>
                      updateField("nuit", event.target.value)
                    }
                    placeholder="Opcional"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="store-contact">Contacto</Label>
                  <Input
                    id="store-contact"
                    maxLength={64}
                    value={form.contact}
                    onChange={(event) =>
                      updateField("contact", event.target.value)
                    }
                    placeholder="+258 8X XXX XXXX"
                  />
                </div>
                <div className="grid gap-2 sm:col-span-2">
                  <Label htmlFor="store-address">Morada</Label>
                  <Input
                    id="store-address"
                    maxLength={240}
                    value={form.address}
                    onChange={(event) =>
                      updateField("address", event.target.value)
                    }
                    placeholder="Bairro, cidade ou distrito"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="store-currency">Moeda padrão</Label>
                  <Select
                    value={form.defaultCurrency}
                    onValueChange={(value) =>
                      updateField("defaultCurrency", value ?? "MZN")
                    }
                  >
                    <SelectTrigger id="store-currency" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="MZN">MZN · Metical</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="store-expiry">Licença válida até *</Label>
                  <Input
                    id="store-expiry"
                    type="date"
                    required
                    min={nextYearDate(0)}
                    value={form.expiresOn}
                    onChange={(event) =>
                      updateField("expiresOn", event.target.value)
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="store-package">Plano *</Label>
                  <Select
                    value={form.packageId}
                    onValueChange={(value) =>
                      updateField("packageId", value ?? "")
                    }
                    disabled={!catalog?.packages.length}
                  >
                    <SelectTrigger id="store-package" className="w-full">
                      <SelectValue placeholder="Escolher plano" />
                    </SelectTrigger>
                    <SelectContent>
                      {catalog?.packages.map((licensePackage) => (
                        <SelectItem
                          key={licensePackage.id}
                          value={licensePackage.id}
                        >
                          {licensePackage.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="store-agent">Agente responsável *</Label>
                  <Select
                    value={form.agentId}
                    onValueChange={(value) =>
                      updateField("agentId", value ?? "")
                    }
                    disabled={!catalog?.agents.length}
                  >
                    <SelectTrigger id="store-agent" className="w-full">
                      <SelectValue placeholder="Escolher agente" />
                    </SelectTrigger>
                    <SelectContent>
                      {catalog?.agents.map((agent) => (
                        <SelectItem key={agent.id} value={agent.id}>
                          {agent.name} · {agent.code}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {selectedPackage && (
                <div className="rounded-xl border bg-muted/30 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                      Incluído no plano
                    </p>
                    <Badge variant="secondary">{selectedPackage.code}</Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {selectedPackage.businessTypes.map((businessType) => (
                      <Badge key={businessType} variant="outline">
                        {businessTypeNames[businessType]}
                      </Badge>
                    ))}
                  </div>
                  <Separator className="my-3" />
                  <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="size-3.5" />
                      {selectedPackage.maxUsers} utilizadores
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 className="size-3.5" />
                      {selectedPackage.maxBranches} sucursais
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Store className="size-3.5" />
                      {selectedPackage.maxDevices} postos
                    </span>
                  </div>
                </div>
              )}

              <p className="rounded-xl border border-dashed p-3 text-xs text-muted-foreground">
                A primeira sucursal, o posto e o dono/PIN serão definidos no
                desktop, após a validação desta licença.
              </p>

              <Button
                type="submit"
                className="w-full sm:w-fit"
                disabled={
                  isSubmitting ||
                  !catalog?.packages.length ||
                  !catalog.agents.length
                }
              >
                {isSubmitting ? <Spinner /> : <Plus />}
                Registar loja e emitir licença
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4">
          <Card id="catalog" size="sm">
            <CardHeader>
              <CardTitle>Catálogo</CardTitle>
              <CardDescription>
                Planos e agentes disponíveis para novas licenças.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoading && !catalog ? (
                <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
                  <Spinner />A carregar catálogo...
                </div>
              ) : catalog ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl border p-3">
                      <p className="text-xs text-muted-foreground">Planos</p>
                      <p className="font-heading text-xl font-semibold">
                        {catalog.packages.length}
                      </p>
                    </div>
                    <div className="rounded-xl border p-3">
                      <p className="text-xs text-muted-foreground">
                        Agentes activos
                      </p>
                      <p className="font-heading text-xl font-semibold">
                        {catalog.agents.length}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <Link
                      href="/plans"
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                        className: "justify-start",
                      })}
                    >
                      <LayersIcon />
                      Gerir planos
                    </Link>
                    <Link
                      href="/agents"
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                        className: "justify-start",
                      })}
                    >
                      <UsersIcon />
                      Gerir agentes
                    </Link>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                      Planos
                    </p>
                    <div className="divide-y rounded-xl border">
                      {catalog.packages.map((licensePackage) => (
                        <div
                          key={licensePackage.id}
                          className="flex items-center justify-between gap-3 px-3 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">
                              {licensePackage.name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {licensePackage.code} ·{" "}
                              {licensePackage.maxUsers} utilizadores
                            </p>
                          </div>
                          <Badge variant="outline">
                            {licensePackage.maxBranches} sucursais
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Não foi possível carregar o catálogo.
                </p>
              )}
            </CardContent>
          </Card>

          <Card size="sm">
            <CardHeader>
              <CardTitle>Como funciona</CardTitle>
              <CardDescription>
                O fluxo de emissão em três passos.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ol className="grid gap-3 text-sm text-muted-foreground">
                {[
                  "Registe os dados da loja e escolha o plano.",
                  "A API emite a chave de licença associada à loja.",
                  "Entregue a chave e ative o desktop.",
                ].map((step, index) => (
                  <li key={step} className="flex gap-3">
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-foreground">
                      {index + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card id="stores">
        <CardHeader>
          <CardTitle>Lojas registadas</CardTitle>
          <CardDescription>
            {stores.length}{" "}
            {stores.length === 1 ? "loja registada" : "lojas registadas"} no
            total.
          </CardDescription>
          <CardAction>
            <Badge variant="outline">
              <BookOpen />
              Licenças emitidas
            </Badge>
          </CardAction>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
              <Spinner />A carregar lojas...
            </div>
          ) : stores.length ? (
            <div className="overflow-hidden rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead className="pl-4">Loja</TableHead>
                    <TableHead>Contacto</TableHead>
                    <TableHead>Plano</TableHead>
                    <TableHead>Agente</TableHead>
                    <TableHead>Validade</TableHead>
                    <TableHead className="pr-4 text-right">
                      Estado
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stores.map((store) => (
                    <StoreTableRow key={store.id} store={store} />
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Store />
                </EmptyMedia>
                <EmptyTitle>Sem lojas registadas</EmptyTitle>
                <EmptyDescription>
                  Registe a primeira loja para emitir uma licença.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </CardContent>
      </Card>

      <footer className="flex flex-col gap-1 border-t pt-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <span>Xavissa · Admin Global</span>
        <span>Registo de lojas e emissão de licenças</span>
      </footer>
    </div>
  )
}

function StatCard({
  icon,
  label,
  value,
  hint,
}: {
  icon: ReactNode
  label: string
  value: number
  hint: string
}) {
  return (
    <Card size="sm">
      <CardContent className="flex items-center gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="font-heading text-xl font-semibold">{value}</p>
          <p className="text-xs text-muted-foreground">{hint}</p>
        </div>
      </CardContent>
    </Card>
  )
}

function StoreTableRow({ store }: { store: StoreRow }) {
  const active = isStoreActive(store)

  return (
    <TableRow>
      <TableCell className="pl-4">
        <div className="min-w-0">
          <p className="truncate font-medium">{store.name}</p>
          <p className="text-xs text-muted-foreground">
            {store.nuit || "Sem NUIT"}
          </p>
        </div>
      </TableCell>
      <TableCell className="text-muted-foreground">
        {store.contact || "—"}
      </TableCell>
      <TableCell>{store.packageName}</TableCell>
      <TableCell className="text-muted-foreground">{store.agentName}</TableCell>
      <TableCell>
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <CalendarDays className="size-3.5" />
          {formatDate(store.expiresAt)}
        </span>
      </TableCell>
      <TableCell className="pr-4 text-right">
        <Badge
          variant={active ? "outline" : "secondary"}
          className={
            active
              ? "gap-1.5 border-emerald-600/20 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"
              : "gap-1.5"
          }
        >
          <span
            className={
              active
                ? "size-1.5 rounded-full bg-emerald-500"
                : "size-1.5 rounded-full bg-amber-500"
            }
          />
          {active
            ? "Activa"
            : store.licenseStatus === "active"
              ? "Expirada"
              : store.licenseStatus}
        </Badge>
      </TableCell>
    </TableRow>
  )
}

function isStoreActive(store: StoreRow) {
  return (
    store.licenseStatus === "active" &&
    new Date(store.expiresAt).getTime() > Date.now()
  )
}

function nextYearDate(years = 1): string {
  const date = new Date()
  date.setFullYear(date.getFullYear() + years)
  return date.toISOString().slice(0, 10)
}
