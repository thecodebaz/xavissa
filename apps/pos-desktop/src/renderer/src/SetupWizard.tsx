import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  CircleHelp,
  KeyRound,
  LoaderCircle,
} from "lucide-react"
import { useState, type FormEvent } from "react"
import { z } from "zod"

import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Progress } from "@workspace/ui/components/progress"
import {
  activationLookupResponseSchema,
  businessTypeLabels,
  releaseOneBusinessTypes,
  type ActivationResult,
  type BusinessType,
  type SetupConfig,
} from "../../shared/setup-config"
import {
  pinSchema,
  provisioningResultSchema,
  type ProvisioningResult,
} from "../../shared/auth"

import "./SetupWizard.css"

const demoCredentialsSchema = z.object({
  licenseKey: z.string(),
  agentCode: z.string(),
  demo: z.literal(true),
})

const apiErrorSchema = z.object({
  message: z.union([z.string(), z.array(z.string())]),
})

type SetupDraft = Omit<SetupConfig, "businessTypes" | "activation"> & {
  businessTypes: BusinessType[]
  agentCode: string
  licenseKey: string
  pin: string
  confirmPin: string
}

type SetupWizardProps = {
  onComplete: (
    configuration: SetupConfig,
    registration: ProvisioningResult,
    pin: string
  ) => Promise<void>
  persistenceAvailable: boolean
  deviceId: string
  initialConfiguration: SetupConfig | null
}

const apiBaseUrl =
  import.meta.env.VITE_XAVISSA_API_URL || "http://localhost:3001"

const steps = [
  "Agente e licença",
  "Negócio",
  "Loja licenciada",
  "Sucursal e posto",
  "Revisão",
]

const businessTypes: {
  value: BusinessType
  label: string
  description: string
}[] = [
  {
    value: "retail",
    label: businessTypeLabels.retail,
    description: "Venda por unidade, peso e categorias.",
  },
  {
    value: "boutique",
    label: businessTypeLabels.boutique,
    description: "Variantes de tamanho e cor com stock.",
  },
  {
    value: "pharmacy",
    label: businessTypeLabels.pharmacy,
    description: "Disponível numa versão futura.",
  },
  {
    value: "restaurant",
    label: businessTypeLabels.restaurant,
    description: "Disponível numa versão futura.",
  },
]

const initialDraft: SetupDraft = {
  businessTypes: [],
  agentCode: "",
  licenseKey: "",
  storeName: "",
  nuit: "",
  address: "",
  contact: "",
  branchName: "",
  terminalName: "Caixa 01",
  managerName: "",
  pin: "",
  confirmPin: "",
}

export function SetupWizard({
  onComplete,
  persistenceAvailable,
  deviceId,
  initialConfiguration,
}: SetupWizardProps) {
  const [step, setStep] = useState(0)
  const [draft, setDraft] = useState<SetupDraft>(() => ({
    ...initialDraft,
    businessTypes: initialConfiguration?.businessTypes ?? [],
    storeName: initialConfiguration?.storeName ?? "",
    nuit: initialConfiguration?.nuit ?? "",
    address: initialConfiguration?.address ?? "",
    contact: initialConfiguration?.contact ?? "",
    branchName: initialConfiguration?.branchName ?? "",
    terminalName: initialConfiguration?.terminalName ?? "Caixa 01",
    managerName: initialConfiguration?.managerName ?? "",
  }))
  const [activation, setActivation] = useState<ActivationResult | null>(null)
  const [errorMessage, setErrorMessage] = useState("")
  const [isLoadingDemo, setIsLoadingDemo] = useState(false)
  const [isSavingSetup, setIsSavingSetup] = useState(false)
  const [isValidating, setIsValidating] = useState(false)

  function updateField<K extends keyof SetupDraft>(
    key: K,
    value: SetupDraft[K]
  ) {
    setDraft((current) => ({ ...current, [key]: value }))
    if (key === "licenseKey" || key === "agentCode") {
      setActivation(null)
    }
    setErrorMessage("")
  }

  function toggleBusinessType(businessType: BusinessType) {
    if (
      !releaseOneBusinessTypes.some(
        (supportedType) => supportedType === businessType
      ) ||
      !activation?.allowedBusinessTypes.includes(businessType)
    ) {
      return
    }

    setDraft((current) => ({
      ...current,
      businessTypes: current.businessTypes.includes(businessType)
        ? current.businessTypes.filter((selected) => selected !== businessType)
        : [...current.businessTypes, businessType],
    }))
    setErrorMessage("")
  }

  async function loadDemoCredentials() {
    setErrorMessage("")
    setIsLoadingDemo(true)

    try {
      const response = await fetch(`${apiBaseUrl}/setup/demo-credentials`)
      const payload: unknown = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(
          getApiError(
            payload,
            "Não foi possível obter os dados de demonstração."
          )
        )
      }

      const result = demoCredentialsSchema.safeParse(payload)
      if (!result.success) {
        throw new Error("A API devolveu dados de demonstração inválidos.")
      }

      setDraft((current) => ({
        ...current,
        agentCode: result.data.agentCode,
        licenseKey: result.data.licenseKey,
      }))
      setActivation(null)
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível obter os dados de demonstração."
      )
    } finally {
      setIsLoadingDemo(false)
    }
  }

  async function validateActivation() {
    if (!draft.agentCode.trim()) {
      setErrorMessage("Indique o código do agente que está a configurar o posto.")
      return
    }

    if (!draft.licenseKey.trim()) {
      setErrorMessage("Indique a chave da licença.")
      return
    }

    setErrorMessage("")
    setIsValidating(true)

    try {
      const response = await fetch(`${apiBaseUrl}/setup/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentCode: draft.agentCode.trim(),
          licenseKey: draft.licenseKey.trim(),
        }),
      })
      const payload: unknown = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(
          getApiError(payload, "A API não conseguiu validar a ativação.")
        )
      }

      const result = activationLookupResponseSchema.safeParse(payload)
      if (!result.success) {
        throw new Error("A API devolveu uma resposta de ativação inválida.")
      }

      setActivation(result.data)
      setDraft((current) => ({
        ...current,
        agentCode: current.agentCode.trim(),
        licenseKey: current.licenseKey.trim(),
        storeName: result.data.store.name,
        nuit: result.data.store.nuit,
        address: result.data.store.address,
        contact: result.data.store.contact,
        businessTypes: current.businessTypes.filter(
          (businessType) =>
            releaseOneBusinessTypes.some(
              (supportedType) => supportedType === businessType
            ) && result.data.allowedBusinessTypes.includes(businessType)
        ),
      }))
      setStep(1)
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "A API não conseguiu validar a ativação."
      )
    } finally {
      setIsValidating(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (step === 0) {
      await validateActivation()
      return
    }

    if (step === 1 && draft.businessTypes.length === 0) {
      setErrorMessage("Escolha pelo menos um módulo autorizado para continuar.")
      return
    }

    if (
      step === 3 &&
      (!draft.branchName.trim() ||
        !draft.terminalName.trim() ||
        !draft.managerName.trim())
    ) {
      setErrorMessage("Preencha o nome da sucursal, do posto e do responsável.")
      return
    }

    if (step === 3 && !pinSchema.safeParse(draft.pin).success) {
      setErrorMessage("O PIN do dono deve conter exactamente 4 dígitos.")
      return
    }

    if (step === 3 && draft.pin !== draft.confirmPin) {
      setErrorMessage("A confirmação do PIN não coincide.")
      return
    }

    if (step < steps.length - 1) {
      setStep((current) => current + 1)
      return
    }

    if (draft.businessTypes.length === 0) {
      setErrorMessage("Escolha pelo menos um módulo para concluir.")
      setStep(1)
      return
    }

    if (!activation) {
      setErrorMessage("Valide a licença para concluir.")
      setStep(0)
      return
    }

    if (!persistenceAvailable || !deviceId) {
      setErrorMessage(
        "O primeiro registo precisa ser concluído na aplicação desktop, para associar este computador ao dispositivo."
      )
      return
    }

    setErrorMessage("")
    setIsSavingSetup(true)

    try {
      const configuration: SetupConfig = {
        businessTypes: draft.businessTypes,
        storeName: draft.storeName.trim(),
        nuit: draft.nuit.trim(),
        address: draft.address.trim(),
        contact: draft.contact.trim(),
        branchName: draft.branchName.trim(),
        terminalName: draft.terminalName.trim(),
        managerName: draft.managerName.trim(),
        activation,
      }
      const response = await fetch(`${apiBaseUrl}/setup/provision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentCode: draft.agentCode.trim(),
          licenseKey: draft.licenseKey.trim(),
          businessTypes: configuration.businessTypes,
          branchName: configuration.branchName,
          terminalName: configuration.terminalName,
          managerName: configuration.managerName,
          pin: draft.pin,
          deviceId,
        }),
      })
      const payload: unknown = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(
          getApiError(payload, "A API não conseguiu registar este posto.")
        )
      }

      const registration = provisioningResultSchema.safeParse(payload)
      if (!registration.success) {
        throw new Error("A API devolveu um registo de posto inválido.")
      }

      await onComplete(configuration, registration.data, draft.pin)
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível guardar a configuração."
      )
    } finally {
      setIsSavingSetup(false)
    }
  }

  function goBack() {
    setErrorMessage("")
    setStep((current) => Math.max(0, current - 1))
  }

  const selectedBusinesses = businessTypes.filter((business) =>
    draft.businessTypes.includes(business.value)
  )

  return (
    <div className="setup-shell">
      <aside className="setup-sidebar">
        <div className="setup-brand">
          <div className="setup-brand-mark">x</div>
          <strong>xavissa</strong>
        </div>

        <div className="setup-side-copy">
          <h1>Configuração inicial</h1>
          <p>
            Ligue este posto à loja e defina os dados essenciais para começar a
            vender.
          </p>
        </div>

        <div className="setup-step-list" aria-label="Etapas da configuração">
          {steps.map((label, index) => {
            const isComplete = index < step
            const isCurrent = index === step

            return (
              <div
                className={`setup-step ${isCurrent ? "current" : ""} ${isComplete ? "complete" : ""}`}
                key={label}
                aria-current={isCurrent ? "step" : undefined}
              >
                <span className="setup-step-number">
                  {isComplete ? <Check size={13} /> : index + 1}
                </span>
                <span>{label}</span>
              </div>
            )
          })}
        </div>

        <div className="setup-sidebar-note">
          <p>
            <strong>Configuração local</strong>
            <span>
              {persistenceAvailable
                ? "Os dados deste posto ficam guardados neste computador."
                : "Na pré-visualização do browser, os dados ficam apenas nesta sessão."}
            </span>
          </p>
        </div>

        <div className="setup-sidebar-footer">Xavissa POS Desktop</div>
      </aside>

      <main className="setup-main">
        <header className="setup-topbar">
          <span>Assistente de configuração</span>
          <span className="setup-language">Português (Moçambique)</span>
        </header>

        <section className="setup-content">
          <div className="setup-progress-heading">
            <span>
              Passo {step + 1} de {steps.length}
            </span>
            <span>{steps[step]}</span>
          </div>
          <Progress
            value={step + 1}
            max={steps.length}
            className="setup-progress-track"
            aria-label="Progresso da configuração"
          />

          <form className="setup-form" onSubmit={handleSubmit} noValidate>
            {step === 0 && (
              <div className="setup-step-content">
                <h2>Identifique o agente e a licença.</h2>
                <p className="setup-description">
                  O agente que instala o posto tem de estar registado e activo
                  no admin. A licença foi emitida para esse agente e para a
                  loja.
                </p>

                <div className="setup-field-grid">
                  <div className="setup-field setup-field-full">
                    <Label htmlFor="agent-code" className="setup-field-label">
                      Código do agente <b>*</b>
                    </Label>
                    <Input
                      id="agent-code"
                      autoFocus
                      autoComplete="off"
                      maxLength={64}
                      placeholder="Ex.: AG-001"
                      value={draft.agentCode}
                      disabled={isLoadingDemo || isValidating}
                      onChange={(event) =>
                        updateField("agentCode", event.target.value)
                      }
                      aria-invalid={Boolean(errorMessage)}
                    />
                  </div>
                  <div className="setup-field setup-field-full">
                    <Label htmlFor="license-key" className="setup-field-label">
                      Chave da licença <b>*</b>
                    </Label>
                    <Input
                      id="license-key"
                      autoComplete="off"
                      maxLength={128}
                      placeholder="Chave recebida do admin"
                      value={draft.licenseKey}
                      disabled={isLoadingDemo || isValidating}
                      onChange={(event) =>
                        updateField("licenseKey", event.target.value)
                      }
                      aria-invalid={Boolean(errorMessage)}
                    />
                  </div>
                </div>

                <div className="setup-info-note">
                  <BadgeCheck size={16} />
                  <span>
                    Sem um agente válido a configuração não avança. A API
                    confirma o agente e a licença antes de permitir a
                    instalação.
                  </span>
                </div>
                {import.meta.env.DEV && (
                  <Button
                    type="button"
                    variant="outline"
                    className="setup-seed-button"
                    onClick={() => void loadDemoCredentials()}
                    disabled={isLoadingDemo || isValidating}
                  >
                    {isLoadingDemo ? (
                      <LoaderCircle size={15} className="setup-spinner" />
                    ) : (
                      <KeyRound size={15} />
                    )}
                    {isLoadingDemo
                      ? "A obter dados de teste..."
                      : "Preencher dados de teste"}
                  </Button>
                )}
              </div>
            )}

            {step === 1 && (
              <div className="setup-step-content">
                <h2>Escolha o tipo de negócio.</h2>
                <p className="setup-description">
                  Os módulos disponíveis dependem do pacote{" "}
                  <strong>{activation?.packageName}</strong>.
                </p>

                <div className="business-type-grid">
                  {businessTypes.map((business) => {
                    const isSelected = draft.businessTypes.includes(
                      business.value
                    )
                    const isLicensed = Boolean(
                      activation?.allowedBusinessTypes.includes(business.value)
                    )
                    const isSupported = releaseOneBusinessTypes.some(
                      (supportedType) => supportedType === business.value
                    )
                    const isAvailable = isLicensed && isSupported

                    return (
                      <button
                        key={business.value}
                        className={`business-type-card ${isSelected ? "selected" : ""} ${isAvailable ? "" : "unavailable"}`}
                        type="button"
                        disabled={!isAvailable}
                        aria-pressed={isSelected}
                        onClick={() => toggleBusinessType(business.value)}
                      >
                        <span
                          className={`business-type-check ${isSelected ? "selected" : ""}`}
                          aria-hidden="true"
                        >
                          {isSelected && <Check size={13} />}
                        </span>
                        <span className="business-type-copy">
                          <strong>{business.label}</strong>
                          <span>
                            {isAvailable
                              ? business.description
                              : isLicensed
                                ? "Disponível numa versão futura"
                                : "Não incluído no plano"}
                          </span>
                        </span>
                      </button>
                    )
                  })}
                </div>

                <div className="setup-info-note">
                  <BadgeCheck size={16} />
                  <span>
                    Agente: {activation?.agentName} validado · licença{" "}
                    {activation?.licenseStatus === "trial"
                      ? "em avaliação"
                      : "activa"}
                  </span>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="setup-step-content">
                <h2>Confirme os dados da loja.</h2>
                <p className="setup-description">
                  Estes dados vêm do admin e não podem ser alterados neste
                  posto.
                </p>

                <Card className="setup-review-card">
                  <div className="setup-review-heading">
                    <div>
                      <strong>{activation?.store.name}</strong>
                      <span>
                        {activation?.packageName} · {activation?.agentName}
                      </span>
                    </div>
                    <span className="setup-review-currency">
                      {activation?.store.defaultCurrency}
                    </span>
                  </div>
                  <div className="setup-review-rows">
                    <ReviewRow
                      label="NUIT"
                      value={activation?.store.nuit || "Não indicado"}
                    />
                    <ReviewRow
                      label="Contacto"
                      value={activation?.store.contact || "Não indicado"}
                    />
                    <ReviewRow
                      label="Morada"
                      value={activation?.store.address || "Não indicada"}
                    />
                    <ReviewRow
                      label="Módulos permitidos"
                      value={
                        activation?.allowedBusinessTypes
                          .filter((businessType) =>
                            releaseOneBusinessTypes.some(
                              (supportedType) => supportedType === businessType
                            )
                          )
                          .map((businessType) => businessTypeLabels[businessType])
                          .join(", ") || "Nenhum módulo R1"
                      }
                    />
                    <ReviewRow
                      label="Limites do plano"
                      value={formatPlanLimits(activation?.limits)}
                    />
                  </div>
                </Card>
              </div>
            )}

            {step === 3 && (
              <div className="setup-step-content">
                <h2>Onde vai funcionar este posto?</h2>
                <p className="setup-description">
                  Defina a primeira sucursal, o posto de venda e o acesso do
                  dono.
                </p>

                <div className="setup-field-grid">
                  <div className="setup-field setup-field-full">
                    <Label htmlFor="branch-name" className="setup-field-label">
                      Nome da sucursal <b>*</b>
                    </Label>
                    <Input
                      id="branch-name"
                      autoFocus
                      placeholder="Ex.: Sucursal principal"
                      value={draft.branchName}
                      onChange={(event) =>
                        updateField("branchName", event.target.value)
                      }
                      aria-invalid={Boolean(errorMessage)}
                    />
                  </div>
                  <div className="setup-field setup-field-full">
                    <Label
                      htmlFor="terminal-name"
                      className="setup-field-label"
                    >
                      Nome deste posto <b>*</b>
                    </Label>
                    <Input
                      id="terminal-name"
                      placeholder="Ex.: Caixa 01"
                      value={draft.terminalName}
                      onChange={(event) =>
                        updateField("terminalName", event.target.value)
                      }
                      aria-invalid={Boolean(errorMessage)}
                    />
                  </div>
                  <div className="setup-field setup-field-full">
                    <Label htmlFor="manager-name" className="setup-field-label">
                      Nome do dono <b>*</b>
                    </Label>
                    <Input
                      id="manager-name"
                      autoComplete="name"
                      placeholder="Nome do dono ou gerente"
                      value={draft.managerName}
                      onChange={(event) =>
                        updateField("managerName", event.target.value)
                      }
                      aria-invalid={Boolean(errorMessage)}
                    />
                  </div>
                  <div className="setup-field">
                    <Label htmlFor="owner-pin" className="setup-field-label">
                      PIN do dono <b>*</b>
                    </Label>
                    <Input
                      id="owner-pin"
                      type="password"
                      inputMode="numeric"
                      autoComplete="new-password"
                      maxLength={4}
                      placeholder="4 dígitos"
                      value={draft.pin}
                      onChange={(event) =>
                        updateField(
                          "pin",
                          event.target.value.replace(/\D/g, "").slice(0, 4)
                        )
                      }
                      aria-invalid={Boolean(errorMessage)}
                    />
                  </div>
                  <div className="setup-field">
                    <Label
                      htmlFor="owner-pin-confirm"
                      className="setup-field-label"
                    >
                      Confirmar PIN <b>*</b>
                    </Label>
                    <Input
                      id="owner-pin-confirm"
                      type="password"
                      inputMode="numeric"
                      autoComplete="new-password"
                      maxLength={4}
                      placeholder="Repita o PIN"
                      value={draft.confirmPin}
                      onChange={(event) =>
                        updateField(
                          "confirmPin",
                          event.target.value.replace(/\D/g, "").slice(0, 4)
                        )
                      }
                      aria-invalid={Boolean(errorMessage)}
                    />
                  </div>
                  <div className="setup-info-note setup-info-note-wide">
                    <CircleHelp size={16} />
                    <span>
                      A conta do dono e o posto serão registados na API. O PIN
                      fica protegido por hash no servidor e neste computador;
                      não é guardado em texto simples.
                    </span>
                  </div>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="setup-step-content">
                <h2>Confira os dados iniciais.</h2>
                <p className="setup-description">
                  A API precisa de estar online para associar este posto à loja.
                  Depois, o PIN desbloqueia o posto mesmo sem internet.
                </p>

                <Card className="setup-review-card">
                  <div className="setup-review-heading">
                    <div>
                      <strong>
                        {activation?.store.name || "Loja não validada"}
                      </strong>
                      <span>
                        {selectedBusinesses.length
                          ? selectedBusinesses
                              .map((business) => business.label)
                              .join(" + ")
                          : "Módulos por escolher"}
                      </span>
                    </div>
                    <span className="setup-review-currency">
                      {activation?.store.defaultCurrency ?? "MZN"}
                    </span>
                  </div>
                  <div className="setup-review-rows">
                    <ReviewRow
                      label="Agente"
                      value={activation?.agentName ?? "Não validado"}
                    />
                    <ReviewRow
                      label="Licença"
                      value={`${activation?.packageName ?? "Não validada"} · ${
                        activation?.licenseStatus === "trial"
                          ? "em avaliação"
                          : "activa"
                      }`}
                    />
                    <ReviewRow
                      label="NUIT"
                      value={activation?.store.nuit || "Não indicado"}
                    />
                    <ReviewRow
                      label="Contacto"
                      value={activation?.store.contact || "Não indicado"}
                    />
                    <ReviewRow
                      label="Morada"
                      value={activation?.store.address || "Não indicada"}
                    />
                    <ReviewRow
                      label="Limites do plano"
                      value={formatPlanLimits(activation?.limits)}
                    />
                    <ReviewRow
                      label="Sucursal"
                      value={draft.branchName || "Não indicada"}
                    />
                    <ReviewRow
                      label="Posto de venda"
                      value={draft.terminalName || "Não indicado"}
                    />
                    <ReviewRow
                      label="Responsável"
                      value={draft.managerName || "Não indicado"}
                    />
                  </div>
                </Card>
              </div>
            )}

            {errorMessage && (
              <Alert variant="destructive" className="setup-error">
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            )}

            <div className="setup-form-footer">
              <div>
                {step > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    className="setup-back-button"
                    onClick={goBack}
                    disabled={isSavingSetup}
                  >
                    <ArrowLeft size={16} />
                    Voltar
                  </Button>
                )}
              </div>
              <Button
                type="submit"
                className="setup-next-button"
                disabled={isValidating || isLoadingDemo || isSavingSetup}
              >
                {isSavingSetup
                  ? "A registar o posto..."
                  : isValidating
                    ? "A validar..."
                    : step === steps.length - 1
                      ? "Registar posto e abrir POS"
                      : "Continuar"}
                {isSavingSetup || isValidating ? (
                  <LoaderCircle size={16} className="setup-spinner" />
                ) : step === steps.length - 1 ? (
                  <Check size={16} />
                ) : (
                  <ArrowRight size={16} />
                )}
              </Button>
            </div>
          </form>

          <footer className="setup-content-footer">
            <span>Xavissa POS Desktop</span>
            <span>Configuração inicial</span>
          </footer>
        </section>
      </main>
    </div>
  )
}

type PlanLimits = {
  maxUsers?: number
  maxBranches?: number
  maxDevices?: number
}

function formatCount(value: number | undefined, singular: string, plural: string) {
  const count = value ?? 0
  return `${count} ${count === 1 ? singular : plural}`
}

function formatPlanLimits(limits: PlanLimits | undefined) {
  return [
    formatCount(limits?.maxUsers, "utilizador", "utilizadores"),
    formatCount(limits?.maxBranches, "sucursal", "sucursais"),
    formatCount(limits?.maxDevices, "posto", "postos"),
  ].join(" · ")
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="setup-review-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

function getApiError(payload: unknown, fallback: string): string {
  const parsed = apiErrorSchema.safeParse(payload)
  if (!parsed.success) {
    return fallback
  }

  return Array.isArray(parsed.data.message)
    ? parsed.data.message.join(" ")
    : parsed.data.message
}
