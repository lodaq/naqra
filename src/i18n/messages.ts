import arabicMessages from "./ar.json"
import { DEFAULT_LANGUAGE, type Language } from "./language"

const messages: Readonly<Record<string, string>> = arabicMessages
let language = DEFAULT_LANGUAGE
const listeners = new Set<() => void>()

export function setLanguage(next: Language) {
  if (language === next) return
  language = next
  for (const listener of listeners) listener()
}

export const getLanguage = () => language

export function subscribeLanguage(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function translate(locale: Language, message: string, ...values: (string | number)[]) {
  const template = locale === "ar" && Object.prototype.hasOwnProperty.call(messages, message) ? messages[message] : message
  if (values.length === 0) return template
  return template.replace(/\{(\d+)\}/g, (placeholder, index: string) => {
    const value = values[Number(index)]
    if (value === undefined) return placeholder
    return locale === "ar" ? `\u2068${value}\u2069` : String(value)
  })
}

export function t(message: string, ...values: (string | number)[]) {
  return translate(language, message, ...values)
}

const errorPatterns = [
  [/^Invalid setting: (.+)$/, "Invalid setting: {0}"],
  [/^schema version (.+) is not supported$/, "schema version {0} is not supported"],
  [/^The (.+) tool is not installed$/, "The {0} tool is not installed"],
  [/^Length must be (\d+)–(\d+) characters$/, "Length must be {0}–{1} characters"],
  [/^End can’t be past (.+)\.$/, "End can’t be past {0}."],
  [/^Player quality set to (.+)$/, "Player quality set to {0}"],
  [/^Preference saved, but not applied to this page: (.+)$/s, "Preference saved, but not applied to this page: {0}"],
] as const

export function localizeError(error: unknown): string {
  const raw = String(error)
  if (language === "en") return raw

  const message = raw.replace(/^Error: /, "")
  const translated = t(message)
  if (translated !== message) return /[A-Za-z]/.test(translated) ? t("Could not complete action") : translated

  for (const [pattern, template] of errorPatterns) {
    const match = pattern.exec(message)
    if (match) {
      const result = t(template, ...match.slice(1).map(part => t(part)))
      return /[A-Za-z]/.test(result) ? t("Could not complete action") : result
    }
  }
  return t("Could not complete action")
}
