"use client"

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react"
import {
  KeyRound,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserCog,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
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
  agentRowSchema,
  agentStatusLabel,
  agentStatusNames,
  agentStatusValues,
  agentTypeLabel,
  agentTypeValues,
  formatDate,
  requestJson,
  type AgentRow,
} from "@/lib/admin-client"

const mutationResultSchema = z.union([
  z.object({ id: z.uuid() }),
  z.object({ success: z.boolean() }),
])

type AgentForm = {
  code: string
  name: string
  type: string
  status: string
}

export function AdminAgents() {
  const [agents, setAgents] = useState<AgentRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editing, setEditing] = useState<AgentRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AgentRow | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const loadAgents = useCallback(async () => {
    setIsLoading(true)
    setErrorMessage("")

    try {
      const result = await requestJson(
        "/api/admin/agents",
        z.array(agentRowSchema)
      )
      setAgents(result)
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar os agentes."
      )
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadAgents()
  }, [loadAgents])

  function openCreate() {
    setEditing(null)
    setIsDialogOpen(true)
  }

  function openEdit(agent: AgentRow) {
    setEditing(agent)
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
        `/api/admin/agents/${deleteTarget.id}`,
        mutationResultSchema,
        { method: "DELETE" }
      )
      setDeleteTarget(null)
      await loadAgents()
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível eliminar o agente."
      )
      setDeleteTarget(null)
    } finally {
      setIsDeleting(false)
    }
  }

  const activeAgents = agents.filter((agent) => agent.status === "active").length
  const totalLicenses = agents.reduce(
    (total, agent) => total + agent.licenseCount,
    0
  )

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Agentes
          </h1>
          <p className="text-sm text-muted-foreground">
            Gerir os técnicos, revendedores e parceiros que instalam e apoiam as
            lojas.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => void loadAgents()}
            disabled={isLoading}
          >
            {isLoading ? <Spinner /> : <RefreshCw />}
            Actualizar
          </Button>
          <Button type="button" onClick={openCreate}>
            <Plus />
            Novo agente
          </Button>
        </div>
      </div>

      {errorMessage && (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard label="Agentes" value={agents.length} />
        <SummaryCard label="Activos" value={activeAgents} />
        <SummaryCard label="Licenças associadas" value={totalLicenses} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Rede de agentes</CardTitle>
          <CardDescription>
            Só agentes activos podem ser escolhidos ao registar uma loja.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
              <Spinner />A carregar agentes...
            </div>
          ) : agents.length ? (
            <div className="overflow-hidden rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead className="pl-4">Agente</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Licenças</TableHead>
                    <TableHead className="pr-4 text-right">Acções</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {agents.map((agent) => (
                    <TableRow key={agent.id}>
                      <TableCell className="pl-4">
                        <div className="min-w-0">
                          <p className="truncate font-medium">{agent.name}</p>
                          <p className="font-mono text-xs text-muted-foreground">
                            {agent.code}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Criado em {formatDate(agent.createdAt)}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {agentTypeLabel(agent.type)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <AgentStatusBadge status={agent.status} />
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            agent.licenseCount > 0 ? "secondary" : "outline"
                          }
                        >
                          {agent.licenseCount}
                        </Badge>
                      </TableCell>
                      <TableCell className="pr-4 text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Editar ${agent.name}`}
                            onClick={() => openEdit(agent)}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Eliminar ${agent.name}`}
                            title={
                              agent.licenseCount > 0
                                ? "Associado a licenças — não pode ser eliminado"
                                : "Eliminar agente"
                            }
                            disabled={agent.licenseCount > 0}
                            onClick={() => setDeleteTarget(agent)}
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
                  <UserCog />
                </EmptyMedia>
                <EmptyTitle>Sem agentes registados</EmptyTitle>
                <EmptyDescription>
                  Registe o primeiro agente para poder emitir licenças.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button type="button" onClick={openCreate}>
                  <Plus />
                  Criar primeiro agente
                </Button>
              </EmptyContent>
            </Empty>
          )}
        </CardContent>
      </Card>

      <AgentDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        initial={editing}
        onSaved={() => void loadAgents()}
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
            <AlertDialogTitle>Eliminar agente</AlertDialogTitle>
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

function AgentStatusBadge({ status }: { status: string }) {
  const active = status === "active"

  return (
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
            : "size-1.5 rounded-full bg-muted-foreground/60"
        }
      />
      {agentStatusLabel(status)}
    </Badge>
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

function AgentDialog({
  open,
  onOpenChange,
  initial,
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  initial: AgentRow | null
  onSaved: () => void
}) {
  const [form, setForm] = useState<AgentForm>(emptyAgentForm)
  const [errorMessage, setErrorMessage] = useState("")
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (!open) {
      return
    }

    setForm(initial ? toAgentForm(initial) : emptyAgentForm())
    setErrorMessage("")
  }, [open, initial])

  const typeOptions = mergeOption(agentTypeValues, initial?.type)
  const statusOptions = mergeOption(agentStatusValues, initial?.status)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage("")

    if (!form.type) {
      setErrorMessage("Escolha o tipo de agente.")
      return
    }

    setIsSaving(true)

    try {
      await requestJson(
        initial ? `/api/admin/agents/${initial.id}` : "/api/admin/agents",
        mutationResultSchema,
        {
          method: initial ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code: form.code.trim(),
            name: form.name.trim(),
            type: form.type,
            status: form.status,
          }),
        }
      )
      onSaved()
      onOpenChange(false)
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível guardar o agente."
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {initial ? "Editar agente" : "Novo agente"}
          </DialogTitle>
          <DialogDescription>
            Identifique o agente e defina o seu estado na rede.
          </DialogDescription>
        </DialogHeader>

        <form className="grid gap-4" onSubmit={handleSubmit}>
          <div className="grid gap-2">
            <Label htmlFor="agent-name">Nome *</Label>
            <Input
              id="agent-name"
              required
              maxLength={160}
              value={form.name}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  name: event.target.value,
                }))
              }
              placeholder="Ex.: João Macuácua"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="agent-code">Código *</Label>
            <Input
              id="agent-code"
              required
              maxLength={64}
              value={form.code}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  code: event.target.value,
                }))
              }
              placeholder="Ex.: AG-MAPUTO-01"
              className="font-mono"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="agent-type">Tipo *</Label>
              <Select
                value={form.type}
                onValueChange={(value) =>
                  setForm((current) => ({
                    ...current,
                    type: value ?? "",
                  }))
                }
              >
                <SelectTrigger id="agent-type" className="w-full">
                  <SelectValue placeholder="Escolher tipo" />
                </SelectTrigger>
                <SelectContent>
                  {typeOptions.map((type) => (
                    <SelectItem key={type} value={type}>
                      {agentTypeLabel(type)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="agent-status">Estado *</Label>
              <Select
                value={form.status}
                onValueChange={(value) =>
                  setForm((current) => ({
                    ...current,
                    status: value ?? "",
                  }))
                }
              >
                <SelectTrigger id="agent-status" className="w-full">
                  <SelectValue placeholder="Escolher estado" />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map((status) => (
                    <SelectItem key={status} value={status}>
                      {agentStatusNames[status as keyof typeof agentStatusNames] ??
                        status}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-dashed p-3 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" />
            <p>
              Apenas agentes activos podem ser associados a novas licenças. O
              código do agente é usado na configuração inicial do desktop.
            </p>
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
              {isSaving ? <Spinner /> : initial ? <KeyRound /> : <Plus />}
              {initial ? "Guardar alterações" : "Criar agente"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function emptyAgentForm(): AgentForm {
  return {
    code: "",
    name: "",
    type: agentTypeValues[0] ?? "",
    status: agentStatusValues[0],
  }
}

function toAgentForm(agent: AgentRow): AgentForm {
  return {
    code: agent.code,
    name: agent.name,
    type: agent.type,
    status: agent.status,
  }
}

function mergeOption(options: readonly string[], current?: string) {
  if (!current || options.includes(current)) {
    return options
  }

  return [current, ...options]
}
