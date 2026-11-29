import { useEffect, useState } from "react"
import * as downloader from "./downloader"

export function useDownloader() {
  const [state, setState] = useState<downloader.DownloaderState>(downloader.EMPTY_DOWNLOADER)
  useEffect(() => {
    if (!downloader.DOWNLOADER_ENABLED) return
    let active = true
    let changed = false
    const key = downloader.DOWNLOADER_STATE_KEY
    const listener: Parameters<typeof chrome.storage.onChanged.addListener>[0] = (changes, area) => {
      if (area === "session" && changes[key]?.newValue) {
        changed = true
        setState(changes[key].newValue as downloader.DownloaderState)
      }
    }
    chrome.storage.onChanged.addListener(listener)
    void downloader.downloaderCommand("state").then(value => { if (active && !changed) setState(value) }).catch(error => {
      if (active) setState({ ...downloader.EMPTY_DOWNLOADER, phase: "setup", error: String(error) })
    })
    return () => { active = false; chrome.storage.onChanged.removeListener(listener) }
  }, [])
  return state
}

export function useDownloadActions(
  { phase, seen }: { phase: string; seen?: boolean },
  command: (name: string, data?: Record<string, unknown>) => Promise<unknown>,
) {
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)
  useEffect(() => {
    if (phase === "done" && !seen) void command("seen").catch(console.error)
  }, [command, phase, seen])

  async function run(name: string, data?: Record<string, unknown>) {
    setError("")
    setPending(true)
    try { await command(name, data) }
    catch (error) { setError(error instanceof Error ? error.message : String(error)) }
    finally { setPending(false) }
  }
  return { error, pending, run, setError }
}
