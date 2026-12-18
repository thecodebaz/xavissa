"use client"

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react"
import {
  Building2,
  LayersIcon,
  Pencil,
  Plus,
  RefreshCw,
  Store,
  Trash2,
  Users,
} from "lucide-react"
import { z } from "zod"

import {
  Alert,
  AlertDescription,
} from "@workspace/ui/components/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/alert-dialog"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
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
  businessTypeValues,
  formatDate,
  packageRowSchema,
  requestJson,
  type BusinessTypeValue,
  type PackageRow,
} from "@/lib/admin-client"

const mutationResultSchema = z.union([
  z.object({ id: z.uuid() }),
  z.object({ success: z.boolean() }),
])

type PackageForm = {
  code: string
  name: string
  businessTypes: BusinessTypeValue[]
  maxUsers: string
  maxBranches: string
  maxDevices: string
}

export function AdminPlans() {
  const [packages, setPackages] = useState<PackageRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editing, setEditing] = useState<PackageRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<PackageRow | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const loadPackages = useCallback(async () => {
    setIsLoading(true)
    setErrorMessage("")

    try {
      const result = await requestJson(
        "/api/admin/packages",
        z.array(packageRowSchema)
      )
      setPackages(result)
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar os planos."
      )
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadPackages()
  }, [loadPackages])

  function openCreate() {
    setEditing(null)
    setIsDialogOpen(true)
  }

  function openEdit(licensePackage: PackageRow) {
    setEditing(licensePackage)
    setIsDialogOpen(true)
  }

  async function handleDelete() {
    if (!deleteTarget) {
      return
    }

    setIsDeleting(true)
    setErrorMessage("")

    try {
      await requestJson(
        `/api/admin/packages/${deleteTarget.id}`,
        mutationResultSchema,
        { method: "DELETE" }
      )
      setDeleteTarget(null)
      await loadPackages()
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível eliminar o plano."
      )
      setDeleteTarget(null)
    } finally {
      setIsDeleting(false)
    }
  }

  const totalLicenses = packages.reduce(
    (total, licensePackage) => total + licensePackage.licenseCount,
    0
  )
  const plansInUse = packages.filter(
    (licensePackage) => licensePackage.licenseCount > 0
  ).length

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Planos
          </h1>
          <p className="text-sm text-muted-foreground">
            Defina os limites, módulos e tipos de negócio incluídos em cada
            plano de licença.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => void loadPackages()}
            disabled={isLoading}
          >
            {isLoading ? <Spinner /> : <RefreshCw />}
            Actualizar
          </Button>
          <Button type="button" onClick={openCreate}>
            <Plus />
            Novo plano
          </Button>
        </div>
      </div>

      {errorMessage && (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard label="Planos" value={packages.length} />
        <SummaryCard label="Licenças associadas" value={totalLicenses} />
        <SummaryCard label="Planos em uso" value={plansInUse} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Catálogo de planos</CardTitle>
          <CardDescription>
            Planos disponíveis para emissão de licenças.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
              <Spinner />A carregar planos...
            </div>
          ) : packages.length ? (
            <div className="overflow-hidden rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead className="pl-4">Plano</TableHead>
                    <TableHead>Tipos de negócio</TableHead>
                    <TableHead>Limites</TableHead>
                    <TableHead>Licenças</TableHead>
                    <TableHead className="pr-4 text-right">Acções</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {packages.map((licensePackage) => (
                    <TableRow key={licensePackage.id}>
                      <TableCell className="pl-4">
                        <div className="min-w-0">
                          <p className="truncate font-medium">
                            {licensePackage.name}
                          </p>
                          <p className="font-mono text-xs text-muted-foreground">
                            {licensePackage.code}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Criado em {formatDate(licensePackage.createdAt)}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex max-w-56 flex-wrap gap-1.5">
                          {licensePackage.businessTypes.map((businessType) => (
                            <Badge key={businessType} variant="outline">
                              {businessTypeNames[businessType]}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5">
                            <Users className="size-3.5" />
                            {licensePackage.maxUsers} utilizadores
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Building2 className="size-3.5" />
                            {licensePackage.maxBranches} sucursais
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Store className="size-3.5" />
                            {licensePackage.maxDevices} postos
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            licensePackage.licenseCount > 0
                              ? "secondary"
                              : "outline"
                          }
                        >
                          {licensePackage.licenseCount}
                        </Badge>
                      </TableCell>
                      <TableCell className="pr-4 text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Editar ${licensePackage.name}`}
                            onClick={() => openEdit(licensePackage)}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Eliminar ${licensePackage.name}`}
                            title={
                              licensePackage.licenseCount > 0
                                ? "Associado a licenças — não pode ser eliminado"
                                : "Eliminar plano"
                            }
                            disabled={licensePackage.licenseCount > 0}
                            onClick={() => setDeleteTarget(licensePackage)}
                          >
                            <Trash2 />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <LayersIcon />
                </EmptyMedia>
                <EmptyTitle>Sem planos definidos</EmptyTitle>
                <EmptyDescription>
                  Crie o primeiro plano para poder emitir licenças.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button type="button" onClick={openCreate}>
                  <Plus />
                  Criar primeiro plano
                </Button>
              </EmptyContent>
            </Empty>
          )}
        </CardContent>
      </Card>

      <PackageDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        initial={editing}
        onSaved={() => void loadPackages()}
      />

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteTarget(null)
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar plano</AlertDialogTitle>
            <AlertDialogDescription>
              Tem a certeza que quer eliminar “{deleteTarget?.name}”? Esta acção
              não pode ser revertida.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeleting}
              onClick={() => void handleDelete()}
            >
              {isDeleting ? <Spinner /> : <Trash2 />}
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function SummaryCard({ label, value }: { label: string; value: number }) {
  return (
    <Card size="sm">
      <CardContent>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="font-heading text-2xl font-semibold">{value}</p>
      </CardContent>
    </Card>
  )
}

function PackageDialog({
  open,
  onOpenChange,
  initial,
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  initial: PackageRow | null
  onSaved: () => void
}) {
  const [form, setForm] = useState<PackageForm>(emptyPackageForm)
  const [errorMessage, setErrorMessage] = useState("")
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (!open) {
      return
    }

    setForm(initial ? toPackageForm(initial) : emptyPackageForm())
    setErrorMessage("")
  }, [open, initial])

  function toggleBusinessType(type: BusinessTypeValue, checked: boolean) {
    setForm((current) => ({
      ...current,
      businessTypes: checked
        ? [...current.businessTypes, type]
        : current.businessTypes.filter((value) => value !== type),
    }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage("")

    if (form.businessTypes.length === 0) {
      setErrorMessage("Escolha pelo menos um tipo de negócio.")
      return
    }

    const maxUsers = Number(form.maxUsers)
    const maxBranches = Number(form.maxBranches)
    const maxDevices = Number(form.maxDevices)
    if (
      ![maxUsers, maxBranches, maxDevices].every(
        (value) => Number.isInteger(value) && value >= 1
      )
    ) {
      setErrorMessage(
        "Os limites devem ser números inteiros maiores que zero."
      )
      return
    }

    setIsSaving(true)

    try {
      await requestJson(
        initial ? `/api/admin/packages/${initial.id}` : "/api/admin/packages",
        mutationResultSchema,
        {
          method: initial ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code: form.code.trim(),
            name: form.name.trim(),
            businessTypes: form.businessTypes,
            maxUsers,
            maxBranches,
            maxDevices,
          }),
        }
      )
      onSaved()
      onOpenChange(false)
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível guardar o plano."
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {initial ? "Editar plano" : "Novo plano"}
          </DialogTitle>
          <DialogDescription>
            Defina os limites e os módulos de negócio incluídos.
          </DialogDescription>
        </DialogHeader>

        <form className="grid gap-4" onSubmit={handleSubmit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="package-code">Código *</Label>
              <Input
                id="package-code"
                required
                maxLength={64}
                value={form.code}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    code: event.target.value,
                  }))
                }
                placeholder="Ex.: PRO-ANUAL"
                className="font-mono"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="package-name">Nome *</Label>
              <Input
                id="package-name"
                required
                maxLength={160}
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
                placeholder="Ex.: Profissional"
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label>Tipos de negócio *</Label>
            <div className="grid gap-2 sm:grid-cols-2">
              {businessTypeValues.map((businessType) => (
                <label
                  key={businessType}
                  className="flex items-center gap-2 rounded-xl border p-2 text-sm"
                >
                  <Checkbox
                    checked={form.businessTypes.includes(businessType)}
                    onCheckedChange={(checked) =>
                      toggleBusinessType(businessType, checked)
                    }
                  />
                  {businessTypeNames[businessType]}
                </label>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="grid gap-2">
              <Label htmlFor="package-users">Utilizadores *</Label>
              <Input
                id="package-users"
                type="number"
                min={1}
                required
                value={form.maxUsers}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    maxUsers: event.target.value,
                  }))
                }
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="package-branches">Sucursais *</Label>
              <Input
                id="package-branches"
                type="number"
                min={1}
                required
                value={form.maxBranches}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    maxBranches: event.target.value,
                  }))
                }
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="package-devices">Postos *</Label>
              <Input
                id="package-devices"
                type="number"
                min={1}
                required
                value={form.maxDevices}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    maxDevices: event.target.value,
                  }))
                }
              />
            </div>
          </div>

          {errorMessage && (
            <Alert variant="destructive">
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSaving}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? <Spinner /> : null}
              {initial ? "Guardar alterações" : "Criar plano"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function emptyPackageForm(): PackageForm {
  return {
    code: "",
    name: "",
    businessTypes: [],
    maxUsers: "1",
    maxBranches: "1",
    maxDevices: "1",
  }
}

function toPackageForm(licensePackage: PackageRow): PackageForm {
  return {
    code: licensePackage.code,
    name: licensePackage.name,
    businessTypes: licensePackage.businessTypes,
    maxUsers: String(licensePackage.maxUsers),
    maxBranches: String(licensePackage.maxBranches),
    maxDevices: String(licensePackage.maxDevices),
  }
}
