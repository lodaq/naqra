import { t } from "@/i18n/messages"
import { useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, StatusPill } from "@/design-system/components"
import { Icon } from "@/design-system/Icon"
import { AVAILABLE_FEATURES, DEFAULT_INSTALLED_FEATURES, FEATURE_CATEGORIES, INSTALLED_FEATURES_KEY, readInstalledFeatures, type FeatureCategory, type FeatureId } from "@/lib/features"
import { useStoredValue } from "@/lib/useStoredValue"
import { toast } from "./ui/use-toast"

export default function FeatureStore() {
  const [storedInstalled, setStoredInstalled] = useStoredValue<readonly FeatureId[]>(INSTALLED_FEATURES_KEY, DEFAULT_INSTALLED_FEATURES)
  const installed = readInstalledFeatures(storedInstalled)
  const installedSet = new Set(installed)
  const [category, setCategory] = useState<"All" | FeatureCategory>("All")
  const [query, setQuery] = useState("")

  const q = query.trim().toLowerCase()
  const filtered = AVAILABLE_FEATURES.filter((f) =>
    (category === "All" || f.category === category) &&
    (!q || t(f.title).toLowerCase().includes(q) || t(f.storeDescription).toLowerCase().includes(q) || t(f.category).toLowerCase().includes(q))
  )

  const pendingRef = useRef<Promise<void>>(Promise.resolve())
  const toggleFeature = (id: FeatureId, title: string, active: boolean) => {
    const task = pendingRef.current.then(async () => {
      const latest = typeof chrome !== "undefined" && chrome.storage?.local
        ? readInstalledFeatures((await chrome.storage.local.get(INSTALLED_FEATURES_KEY))[INSTALLED_FEATURES_KEY])
        : installed
      const next = active ? latest.filter((item) => item !== id) : latest.includes(id) ? latest : [...latest, id]
      await setStoredInstalled(next)
      toast({ title: active ? t("{0} removed", t(title)) : t("{0} added", t(title)) })
    }).catch((error) => { toast({ title: t("Could not update added tools"), description: String(error), variant: "destructive" }) })
    pendingRef.current = task
  }

  return (
    <section className="zed-stack">
      <div className="zed-helper-row">
        <span className="zed-helper">{t("Only added tools are loaded in Tools, shortcuts, and web pages.")}</span>
        <span className="zed-count">{t("{0} of {1} added", installed.length, AVAILABLE_FEATURES.length)}</span>
      </div>
      <input type="search" className="zed-input" aria-label={t("Search tools")} placeholder={t("Search tools…")} value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="zed-chip-row" role="group" aria-label={t("Filter by category")}>
        {(["All", ...FEATURE_CATEGORIES] as const).map((item) => (
          <button key={item} type="button" className="zed-chip" aria-pressed={category === item} onClick={() => setCategory(item)}>{t(item)}</button>
        ))}
      </div>
      {filtered.length === 0 ? <p className="zed-empty">{t("No tools match your search.")}</p> : (
        <div className="zed-store-grid">
          {filtered.map((feature) => {
            const active = installedSet.has(feature.id)
            return (
              <Card key={feature.id} active={active}>
                <div className="zed-store-card">
                  <div className="zed-store-head">
                    <span className="zed-well"><Icon name={feature.icon} /></span>
                    <StatusPill active={active} />
                  </div>
                  <div className="zed-store-title">
                    <strong>{t(feature.title)}</strong>
                    <span className="zed-store-meta">{t(feature.category)}</span>
                  </div>
                  <p className="zed-helper">{t(feature.storeDescription)}</p>
                  <div className="zed-actions">
                    <Button type="button" variant={active ? "outline" : "default"} size="sm"
                      aria-label={t(active ? "Remove {0}" : "Add {0}", t(feature.title))}
                      onClick={() => toggleFeature(feature.id, feature.title, active)}>
                      {t(active ? "Remove" : "Add")}
                    </Button>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </section>
  )
}
