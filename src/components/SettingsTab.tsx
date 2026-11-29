import { localizeError, t } from "@/i18n/messages"
import { isLanguage, LANGUAGE_KEY } from "@/i18n/language"
import { useLanguage } from "@/i18n/useLanguage"
import { Dialog, SwitchRow } from "@/design-system/components"
import { Button } from "@/components/ui/button"
import { popupPanel, popupSectionInner, popupSectionTitle } from "@/lib/popupLayout"
import { cn } from "@/lib/utils"
import { toast } from "@/components/ui/use-toast"
import { ChangeEvent, useRef, useState } from "react"
import { exportSettings, importSettings, resetSettings, MAX_SETTINGS_FILE_SIZE } from "@/lib/settings"
import { Icon } from "@/design-system/Icon"
import { currentExtensionId, openTab, reloadExtension } from "@/lib/extensionManager"
import { useStoredValue } from "@/lib/useStoredValue"

function downloadSettings(backup: Awaited<ReturnType<typeof exportSettings>>) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }))
  const link = document.createElement("a")
  link.href = url
  link.download = `naqra-settings-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  URL.revokeObjectURL(url)
}

const REPLACED_TOOLS = [
  ["GoFullPage:", t("full-page screenshots.")],
  ["Video Speed Controller:", t("adjusting video playback speed.")],
  ["Volume Master:", t("boosting tab media volume.")],
  ["Enhancer for YouTube:", t("video speed, volume, quality, and larger-player controls.")],
  ["Extensity:", t("enabling and disabling extensions.")],
] as const

const PRIVACY_ITEMS = [
  ["storage:", t("stores your theme and playback preferences locally on this device.")],
  ["activeTab & scripting:", t("runs requested page tools. Automatic playback, quality, and Arabic text helpers also run on HTTP(S) pages.")],
  ["clipboardWrite:", t("copies a screenshot when you press Copy.")],
  ["debugger:", t("captures the full rendered page without scrolling, then disconnects.")],
  [t("management (optional):"), t("lists and manages extensions after you allow access.")],
] as const

export default function SettingsTab() {
  const language = useLanguage()
  const [dark, setDark] = useStoredValue("darkTheme", true)
  const [busy, setBusy] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [showPrivacy, setShowPrivacy] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const appAction = async (action: () => Promise<void>) => {
    try { await action() }
    catch (error) { toast({ title: t("Could not complete action"), description: localizeError(error), variant: "destructive" }) }
  }

  const toggle = (enabled: boolean) => {
    document.documentElement.classList.toggle("dark", enabled)
    void setDark(enabled).catch((error) => toast({ title: t("Theme could not be saved"), description: localizeError(error), variant: "destructive" }))
  }

  const transfer = async (action: () => Promise<void>, success: string, description: string, failure: string, fallback?: string) => {
    setBusy(true)
    try { await action(); toast({ title: success, description }) }
    catch (error) { toast({ title: failure, description: fallback ? t(fallback) : localizeError(error), variant: "destructive" }) }
    finally { setBusy(false) }
  }

  const onExport = () => transfer(async () => downloadSettings(await exportSettings()), t("Settings exported"), t("Your Naqra settings were downloaded."), t("Export failed"))

  const onImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    if (file.size > MAX_SETTINGS_FILE_SIZE) {
      toast({ title: t("Couldn’t import that file"), description: t("File is too large ({0} KB). Maximum allowed size is 512 KB.", Math.round(file.size / 1024)), variant: "destructive" })
      return
    }
    await transfer(async () => {
      let parsed: unknown
      try { parsed = JSON.parse(await file.text()) }
      catch { throw new Error("Invalid JSON: The selected file could not be parsed as valid JSON.") }
      await importSettings(parsed)
    }, "Settings imported", "Preferences merged. Page toggles apply when used; playback updates open pages.", t("Couldn’t import that file"), t("The settings file could not be read."))
  }

  const handleResetClick = () => {
    setConfirmReset(false)
    return transfer(resetSettings, "Settings reset", "All preferences were reset to defaults.", t("Reset failed"), t("Could not reset settings."))
  }

  return (
    <section className={cn(popupPanel, popupSectionInner)}>
      <div className="zed-settings-header"><img className="zed-avatar" src={chrome.runtime.getURL("images/icon-48.png")} width={48} height={48} alt="" /><div className="zed-settings-identity"><h2 className={popupSectionTitle}>{t("Naqra")}</h2><p className="zed-helper">v{chrome.runtime.getManifest().version}</p></div>
        <div className="zed-actions">
          <Button type="button" variant="outline" size="icon" aria-label={t("Refresh")} title={t("Refresh")} onClick={() => void appAction(() => reloadExtension(currentExtensionId()))}><Icon name="reload" size={16} /></Button>
          <Button type="button" variant="outline" size="icon" aria-label={t("Settings")} title={t("Settings")} onClick={() => void appAction(() => openTab(`chrome://extensions/?id=${currentExtensionId()}`))}><Icon name="settings" size={16} /></Button>
          <Button type="button" variant="outline" size="icon" aria-label={t("Open Naqra errors")} title={t("Errors")}
            onClick={() => void appAction(() => openTab(`brave://extensions/?errors=${currentExtensionId()}`))}><Icon name="error" size={16} /></Button>
        </div>
      </div>
      <h2 className={popupSectionTitle}>{t("Appearance")}</h2>
      <label className="zed-helper-row">
        {t("Language")}
        <select className="zed-input" value={language} onChange={event => {
          const next = event.target.value
          if (!isLanguage(next)) return
          void chrome.storage.local.set({ [LANGUAGE_KEY]: next })
            .catch(error => toast({ title: t("Could not save language"), description: String(error), variant: "destructive" }))
        }}>
          <option value="ar" lang="ar" dir="rtl">العربية</option>
          <option value="en" lang="en" dir="ltr">English</option>
        </select>
      </label>
      <SwitchRow label={t("Dark theme")} checked={dark} onChange={toggle} />
      <h2 className={popupSectionTitle}>{t("Backup and reset")}</h2>
      <div className="zed-backup-actions">
        <Button type="button" disabled={busy} variant="outline" className="flex-1" onClick={() => void onExport()}>{t("Export")}</Button>
        <Button type="button" disabled={busy} variant="outline" className="flex-1" onClick={() => fileInputRef.current?.click()}>{t("Import")}</Button>
        <Button type="button" disabled={busy} variant="outline" className="w-full zed-btn--warn-outline" onClick={() => setConfirmReset(true)}>{t("Reset to defaults")}</Button>
      </div>
      <input ref={fileInputRef} type="file" accept="application/json,.json" className="hidden" onChange={(event) => void onImport(event)} />
      <section aria-labelledby="zed-about-heading" className="flex flex-col gap-2 border-t border-border pt-3">
        <h2 id="zed-about-heading" className={popupSectionTitle}>{t("About Naqra")}</h2>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {t("A local browser toolbox for screenshots, video speed and quality, volume boost, YouTube layout, password generation, page inspection and editing, scrollbars, Arabic text, and extension management. Your settings and captures stay on your device.")}
        </p>
        <h3 className="text-sm font-medium">{t("Tools it can replace")}</h3>
        <ul className="flex list-disc flex-col gap-1 ps-4 text-xs leading-relaxed text-muted-foreground">
          {REPLACED_TOOLS.map(([name, desc]) => <li key={name}><strong className="text-foreground">{t(name)}</strong> {t(desc)}</li>)}
        </ul>
        <p className="text-xs leading-relaxed text-muted-foreground">{t("These are overlapping tasks, not every feature of those extensions. Website and player support varies.")}</p>
      </section>
      <div className="border-t border-border/70 pt-3">
        <Button type="button" variant="ghost" className="w-full justify-between" aria-expanded={showPrivacy} onClick={() => setShowPrivacy(!showPrivacy)}>
          <span>{t("Privacy & Permissions")}</span><span>{showPrivacy ? "−" : "+"}</span>
        </Button>
        {showPrivacy && (
          <div className="mt-2 space-y-1.5 rounded-[var(--zed-radius-lg)] bg-muted/40 p-2.5 text-xs text-muted-foreground leading-relaxed">
            <p className="font-semibold text-foreground">{t("Local & Private by Design")}</p>
            <p>{t("Naqra executes exclusively in your browser. No telemetry, browsing history, or personal data is collected or sent to external servers.")}</p>
            <ul className="list-disc ps-3.5 space-y-1 pt-1">
              {PRIVACY_ITEMS.map(([name, desc]) => <li key={name}><strong className="text-foreground">{t(name)}</strong> {t(desc)}</li>)}
            </ul>
          </div>
        )}
      </div>
      {confirmReset && <Dialog title={t("Reset settings to defaults?")} onClose={() => setConfirmReset(false)}><p>{t("Every option and keyboard shortcut goes back to its default. This can’t be undone.")}</p><div className="zed-grid"><Button size="sm" onClick={() => setConfirmReset(false)}>{t("Cancel")}</Button><Button size="sm" variant="destructive" disabled={busy} onClick={() => void handleResetClick()}>{t("Reset settings")}</Button></div></Dialog>}
    </section>
  )
}
