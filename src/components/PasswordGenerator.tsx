import { localizeError, t } from "@/i18n/messages"
import { useState } from "react"
import { Icon } from "@/design-system/Icon"
import { Button } from "@/components/ui/button"
import { Card, CheckboxTile } from "@/design-system/components"
import { toast } from "@/components/ui/use-toast"
import { DEFAULT_PASSWORD_OPTIONS, generatePassword, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, type PasswordOptions } from "@/lib/passwordGenerator"

const CHARACTER_OPTIONS = [
  ["uppercase", "Uppercase", "A–Z"],
  ["lowercase", "Lowercase", "a–z"],
  ["numbers", "Numbers", "0–9"],
  ["symbols", "Symbols", "!@#"],
] as const

function generate(options: PasswordOptions) {
  try {
    return { options, password: generatePassword(options), error: "" }
  } catch (error) {
    return { options, password: "", error: error instanceof Error ? error.message : "Password generation failed" }
  }
}

export default function PasswordGenerator({ initialOptions=DEFAULT_PASSWORD_OPTIONS, onOptionsChange }: {initialOptions?:PasswordOptions;onOptionsChange?:(options:PasswordOptions)=>void}) {
  const [{ options, password, error }, setState] = useState(() => generate(initialOptions))
  const update = (patch: Partial<PasswordOptions>) => {
    const next = {...options,...patch}
    onOptionsChange?.(next)
    setState(generate(next))
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(password)
      toast({ title: t("Password copied") })
    } catch {
      toast({ title: t("Could not copy password"), description: t("Select the password and copy it manually."), variant: "destructive" })
    }
  }

  return (
    <section className="zed-stack">
      <div className="flex items-center gap-2">
        <input
          aria-label={t("Generated password")}
          className="zed-input zed-password flex-1 min-w-0" dir="ltr"
          value={password}
          placeholder={t("Choose character types")}
          readOnly
          autoComplete={"off"}
          autoCapitalize={"off"}
          spellCheck={false}
        />
        <Button variant="outline" size="icon" onClick={() => update({})} aria-label={t("Generate new password")}>
          <Icon name="reload"/>
        </Button>
        <Button variant="default" disabled={!password} onClick={copy}>{t("Copy")}</Button>
      </div>

      {error && <p role="alert" className="text-xs text-destructive">{localizeError(error)}</p>}

      <Card><div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span>{t("Length")} <strong>{options.length}</strong></span>
          <span className="text-muted-foreground">{PASSWORD_MIN_LENGTH}–{PASSWORD_MAX_LENGTH}</span>
        </div>
        <input
          type="range"
          min={PASSWORD_MIN_LENGTH}
          max={PASSWORD_MAX_LENGTH}
          value={options.length}
          onChange={(event) => update({ length: Number(event.target.value) })}
          aria-label={t("Password length")}
          className="w-full cursor-pointer accent-primary"
        />
      </div>

      </Card><div className="zed-grid pt-1">
        {CHARACTER_OPTIONS.map(([key,label,hint])=><CheckboxTile key={key} label={t(label)} hint={hint} checked={options[key]} onChange={checked=>update({[key]:checked})}/>)}
      </div>
    </section>
  )
}
