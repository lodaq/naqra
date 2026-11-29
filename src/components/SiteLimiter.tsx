import { getLanguage, localizeError, t } from "@/i18n/messages"
import { useEffect, useId, useState } from "react"
import { Button } from "./ui/button"
import { SYSTEM_LIMITER_VIEW, type SystemSiteLimit } from "@/lib/systemSiteLimiter"
import { Card } from "@/design-system/components"
import { LIMITER_KEY, type SiteLimit } from "@/lib/siteLimiter"

export default function SiteLimiter() {
  const id = useId()
  const [url, setUrl] = useState("")
  const [mode, setMode] = useState<"block" | "daily">("block")
  const [minutes, setMinutes] = useState("30")
  const [rules, setRules] = useState<SiteLimit[]>([])
  const [system, setSystem] = useState(false)
  const [systemRules, setSystemRules] = useState<SystemSiteLimit[]>([])
  const [systemStatus, setSystemStatus] = useState(t("Checking system protection…"))
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState("")
  useEffect(() => {
    const load = async () => {
      try {
        const result = await chrome.runtime.sendMessage({ type: "limiter:list" })
        if (!result?.ok) throw new Error(result?.error || t("Could not load website rules"))
        setRules(result.rules)
      } catch (error) { setError(String(error).replace(/^(Error:\s*)+/, "")) }
    }
    void load()
    void chrome.runtime.sendMessage({ type: "limiter:system-status" }).then(result => {
      if (!result?.ok) throw new Error(result?.error || "Administrator service is unavailable")
      setSystemRules(result.rules)
      setSystem(true)
      setSystemStatus(t("System blocker connected. New rules use system protection by default and remain enforced when Naqra is disabled."))
    }).catch(error => {
      setSystemStatus(String(error).replace(/^(Error:\s*)+/, ""))
      void chrome.storage.local.get(SYSTEM_LIMITER_VIEW).then(stored => setSystemRules((stored[SYSTEM_LIMITER_VIEW] ?? []) as SystemSiteLimit[])).catch(() => {})
    })
    const changed = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === "local" && changes[SYSTEM_LIMITER_VIEW]) setSystemRules((changes[SYSTEM_LIMITER_VIEW].newValue ?? []) as SystemSiteLimit[])
      if (area === "local" && changes[LIMITER_KEY]) setRules((changes[LIMITER_KEY].newValue ?? []) as SiteLimit[])
    }
    chrome.storage.onChanged.addListener(changed)
    return () => chrome.storage.onChanged.removeListener(changed)
  }, [])
  return <section className="zed-stack zed-root">
    <p className="zed-helper">{t("Rules cover the website and its subdomains on HTTP and HTTPS, regardless of the URL path. Once started, rules cannot be edited, paused or deleted here.")}</p>
    <p className="zed-helper" role="status">{localizeError(notice)}</p>
    <form className="zed-stack" aria-label={t("Create website rule")} onSubmit={event => {
      event.preventDefault()
      setBusy(true); setError(""); setNotice("")
      void (async () => {
        try {
          const result = await chrome.runtime.sendMessage({ type: "limiter:add", url, mode, minutes: Number(minutes), system })
          if (!result?.ok) throw new Error(result?.error || t("Could not create rule"))
          if (system) setSystemRules(result.rules)
          else setRules(result.rules)
          setUrl("")
          setNotice(t("Website rule started. There is no early unblock control."))
        } catch (error) { setError(String(error).replace(/^(Error:\s*)+/, "")) } finally { setBusy(false) }
      })()
    }}>
      <label htmlFor={`${id}-url`}>{t("Website URL")}</label>
      <input id={`${id}-url`} name="url" className="zed-input" dir="ltr" value={url} onChange={e => setUrl(e.target.value)} placeholder={t("example.com or https://example.com")} autoCapitalize="none" autoCorrect="off" spellCheck={false} required maxLength={2048} />
      <fieldset className="zed-stack"><legend>{t("Rule type")}</legend>
        <label><input type="radio" name="mode" checked={mode === "block"} onChange={() => setMode("block")} /> {t("Block for a duration")}</label>
        <label><input type="radio" name="mode" checked={mode === "daily"} onChange={() => setMode("daily")} /> {t("Limit daily usage")}</label>
      </fieldset>
      <label htmlFor={`${id}-minutes`}>{mode === "block" ? t("Block duration") : t("Daily allowance")} {t("(minutes)")}</label>
      <input id={`${id}-minutes`} name="minutes" type="number" className="zed-input" min={1} max={mode === "daily" ? 1440 : 525600} step={1} value={minutes} onChange={e => setMinutes(e.target.value)} required />
      <p className="zed-helper">{mode === "daily" ? t("Recurring every day, with no removal control. Counts the active tab in the focused window while the computer is in use. Browser-only rules reset at local midnight; system rules reset at midnight UTC. Cutoff may be delayed by browser alarms.") : t("Automatically allows access after the duration. No early unblock control.")}</p>
      <details>
        <summary className="zed-helper">{t("Advanced: system protection")}</summary>
        <div className="zed-stack">
          <p className="zed-helper">{t("Optional. Ordinary timed blocks work without administrator setup.")}</p>
          <p className="zed-helper" role="status">{localizeError(systemStatus)}</p>
      <label><input name="system" type="checkbox" checked={system} onChange={e => setSystem(e.target.checked)} /> {t("System protection for this new rule")}</label>
      <p className="zed-helper">{system ? t("Requires the installed system blocker. Missing foreground reports for 75 seconds, including closing the browser or sleeping, blocks daily sites until midnight UTC. Changing this choice cannot change existing rules.") : t("Browser-only protection stops if Naqra is disabled. Existing system rules remain enforced.")}</p>
        </div>
      </details>
      <Button type="submit" disabled={busy}>{busy ? t("Starting…") : mode === "block" ? t("Block website") : t("Start daily limit")}</Button>
    </form>
    {error && <p role="alert">{localizeError(error)}</p>}
    <p className="zed-helper">{t("Closing the popup keeps all rules active. Existing browser-only rules are not automatically converted to system rules. For browser-only rules, Chrome stops enforcement if this extension is disabled or removed. Rules survive browser restarts and settings resets, but cannot prevent changes made outside the extension.")}</p>
    {systemRules.map(rule => <Card key={`system-${rule.host}`}><strong className="break-all"><bdi dir="ltr">{rule.host}</bdi></strong><p className="zed-helper">{t("System protected ·")} {rule.mode === "block" ? t("Blocked until {0}", new Date(rule.until).toLocaleString(getLanguage())) : t("{0} · {1} / {2} minutes today", t(rule.locked ? "Blocked until midnight UTC" : "Foreground daily limit active"), Math.ceil(rule.used / 60_000), rule.minutes)}</p></Card>)}
    <div aria-live="polite" className="zed-stack">{rules.length ? rules.map(rule => <Card key={rule.id}><strong className="break-all"><bdi dir="ltr">{rule.host}</bdi></strong><p className="zed-helper">{t("Browser only ·")} {rule.mode === "block" ? t("Blocked until {0}", new Date(rule.until).toLocaleString(getLanguage())) : t("{0} · {1} / {2} minutes today", t(rule.used >= rule.minutes * 60_000 ? "Blocked until local midnight" : "Daily limit active"), Math.ceil(rule.used / 60_000), rule.minutes)}</p></Card>) : !systemRules.length ? <p className="zed-empty">{t("No website rules yet.")}</p> : null}</div>
  </section>
}
