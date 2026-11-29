import { useSyncExternalStore } from "react"
import { getLanguage, subscribeLanguage } from "./messages"

export function useLanguage() {
  return useSyncExternalStore(subscribeLanguage, getLanguage)
}
