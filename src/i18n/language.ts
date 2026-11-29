export type Language = "ar" | "en"

export const LANGUAGE_KEY = "interfaceLanguage"
export const DEFAULT_LANGUAGE: Language = "ar"

export function isLanguage(value: unknown): value is Language {
  return value === "ar" || value === "en"
}

export function readLanguage(value: unknown): Language {
  return isLanguage(value) ? value : DEFAULT_LANGUAGE
}

export function applyLanguage(element: HTMLElement, language: Language) {
  element.lang = language
  element.dir = language === "ar" ? "rtl" : "ltr"
}

export function observeLanguage(update: (language: Language) => void) {
  let receivedChange = false
  const listener: Parameters<typeof chrome.storage.onChanged.addListener>[0] = (changes, area) => {
    if (area !== "local" || !changes[LANGUAGE_KEY]) return
    receivedChange = true
    update(readLanguage(changes[LANGUAGE_KEY].newValue))
  }
  chrome.storage.onChanged.addListener(listener)
  void chrome.storage.local.get(LANGUAGE_KEY).then(values => {
    if (!receivedChange) update(readLanguage(values[LANGUAGE_KEY]))
  }, error => {
    console.error(error)
    if (!receivedChange) update(DEFAULT_LANGUAGE)
  })
}
