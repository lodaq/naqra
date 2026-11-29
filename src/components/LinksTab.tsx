import { useLanguage } from "@/i18n/useLanguage"
import { localizeError, t } from "@/i18n/messages"
import { useMemo, useState } from "react"
import { useStoredValue } from "@/lib/useStoredValue"
import { addLink, includeSavedMedia, type SavedLink } from "@/lib/links"
import { Button } from "./ui/button"
import { toast } from "./ui/use-toast"
import { IconButton, LetterAvatar } from "@/design-system/components"
import { Icon } from "@/design-system/Icon"
import { SAVED_KEY } from "@/lib/saved"
const EMPTY: SavedLink[] = []
const INITIAL_ROWS = 16
export function LinksTab() {
  useLanguage()
  const [storedMedia] = useStoredValue<unknown>(SAVED_KEY, null)
  const [storedLinks, setLinks] = useStoredValue<SavedLink[]>("savedLinks", EMPTY)
  const links = useMemo(() => includeSavedMedia(storedLinks, storedMedia), [storedLinks, storedMedia])
  const [input, setInput] = useState("")
  const [error, setError] = useState("")
  const [opening, setOpening] = useState<string | null>(null)
  const [showAll, setShowAll] = useState(false)
  const visibleLinks = showAll ? links : links.slice(0, INITIAL_ROWS)
  async function removeMedia(link: SavedLink & { savedId?: string }) {
    if (!link.savedId) return
    const result = await chrome.runtime.sendMessage({ type: "saved:remove", id: link.savedId })
    if (!result?.ok) throw new Error(result?.error || t("Could not remove saved media"))
  }
  async function remove(link: SavedLink & { savedId?: string }) {
    await removeMedia(link)
    await setLinks(storedLinks.filter(item => item.url !== link.url))
  }
  async function open(link: SavedLink & { savedId?: string }) {
    if (opening) return
    setOpening(link.url)
    try {
      const result = await chrome.runtime.sendMessage({ type: "zed:open-link", link })
      if (!result?.ok) throw new Error(result?.error)
    }
    catch { toast({ title: t("Could not open or remove link"), variant: "destructive" }) }
    finally { setOpening(null) }
  }
  async function add() { try { const added = await addLink(input); if (added === null) return; setInput(""); setError(""); toast({ title: added ? t("Link added") : t("Already saved") }) } catch (e) { setError(String(e)) } }
  return <section className="zed-stack zed-root zed-read-later"><form className="flex gap-2" onSubmit={event => { event.preventDefault(); void add() }}><input className="zed-input flex-1 min-w-0" dir={input ? "ltr" : undefined} aria-label={t("Link URL")} placeholder={t("Paste a URL to save")} value={input} onChange={e => setInput(e.target.value)} /><Button variant="default" type="submit">{t("Add")}</Button></form>{error && <p role="alert">{localizeError(error)}</p>}<div className="zed-helper-row"><span className="zed-helper">{t("Open a link to remove it from this list.")}</span><span className="zed-count">{t("{0} saved", links.length)}</span></div>{links.length ? visibleLinks.map(link => <div className="zed-row" key={link.url}><button type="button" disabled={opening !== null} onClick={() => void open(link)} className="flex items-center gap-2 min-w-0 flex-1 text-start"><LetterAvatar title={link.title} compact /><span className="zed-row-text"><bdi>{link.title}</bdi><span className="zed-helper block truncate" dir="ltr">{link.url}</span></span></button><button type="button" className="zed-icon-button" disabled={opening !== null} onClick={() => void open(link)} aria-label={t("Open {0} in a new tab", link.title)}><Icon name="open" size={18} /></button><IconButton label={t("Copy link")} icon="copy" onClick={() => void navigator.clipboard.writeText(link.href).then(() => toast({ title: t("Link copied") })).catch(() => toast({ title: t("Could not copy link"), variant: "destructive" }))} /><IconButton label={t("Remove link")} icon="delete" onClick={() => void remove(link).catch(() => toast({ title: t("Could not remove link"), variant: "destructive" }))} /></div>) : <div className="zed-empty">{t("No saved links yet. Add one above, or use “Save tab & close” in Tools.")}</div>}{links.length > visibleLinks.length && <div className="zed-actions"><Button variant="ghost" onClick={() => setShowAll(true)}>{t("Show more ({0})", links.length - visibleLinks.length)}</Button></div>}</section>
}
