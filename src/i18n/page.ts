import { applyLanguage, observeLanguage } from "./language"
import { t, setLanguage } from "./messages"

const title = document.title
const labels = Array.from(document.querySelectorAll<HTMLElement>("[data-i18n]"), element => ({
  element,
  text: element.hasAttribute("data-i18n-label") ? element.getAttribute("aria-label")! : element.textContent!.trim(),
}))

function update(language: Parameters<typeof applyLanguage>[1]) {
  applyLanguage(document.documentElement, language)
  setLanguage(language)
  document.title = t(title)
  for (const { element, text } of labels) {
    if (element.hasAttribute("data-i18n-label")) element.setAttribute("aria-label", t(text))
    else element.textContent = t(text)
  }
  document.body.hidden = false
}

observeLanguage(update)
export { t, localizeError } from "./messages"
