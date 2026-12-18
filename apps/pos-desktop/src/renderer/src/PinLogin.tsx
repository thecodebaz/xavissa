import { LoaderCircle } from "lucide-react"
import { useState, type FormEvent } from "react"

import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"

import "./PinLogin.css"

type PinLoginProps = {
  userName: string
  errorMessage: string
  isLoading: boolean
  onSubmit: (pin: string) => Promise<void>
}

export function PinLogin({
  userName,
  errorMessage,
  isLoading,
  onSubmit,
}: PinLoginProps) {
  const [pin, setPin] = useState("")

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await onSubmit(pin)
    setPin("")
  }

  return (
    <main className="pin-login-shell">
      <form className="pin-login-card" onSubmit={handleSubmit}>
        <div className="pin-login-brand">
          <div className="pin-login-mark">x</div>
          <strong>xavissa</strong>
        </div>
        <h1>Olá, {userName}</h1>
        <p className="pin-login-description">
          Introduza o PIN de 4 dígitos para abrir o posto.
        </p>
        <label className="pin-login-label" htmlFor="login-pin">
          PIN
        </label>
        <Input
          id="login-pin"
          className="pin-login-input"
          type="password"
          inputMode="numeric"
          autoComplete="current-password"
          maxLength={4}
          autoFocus
          value={pin}
          onChange={(event) =>
            setPin(event.target.value.replace(/\D/g, "").slice(0, 4))
          }
          aria-invalid={Boolean(errorMessage)}
          aria-describedby={errorMessage ? "pin-login-error" : undefined}
        />
        {errorMessage && (
          <Alert
            id="pin-login-error"
            variant="destructive"
            className="pin-login-error"
          >
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        )}
        <Button
          className="pin-login-submit"
          type="submit"
          disabled={isLoading || pin.length !== 4}
        >
          {isLoading && (
            <LoaderCircle size={15} className="pin-login-spinner" />
          )}
          Abrir posto
        </Button>
      </form>
    </main>
  )
}
