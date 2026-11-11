"use client"

/**
 * MAQUETTE break-ui (ordre 2026-11-11-1835) : la bascule « données de démo / pire cas » du skill break-ui. Hors du
 * dessin testé : gris neutre, police système, en bas au centre. Changer de jeu recharge la page (l'amorce
 * public/maquette-break-ui/amorce.js pose les données au chargement). ?bascule=0 la masque (captures).
 */
import { useEffect, useState } from "react"

import { JEUX, type Lecture } from "./jeux"

const PRINCIPAUX = ["demo", "pire", "vide", "un"] as const

export function Bascule() {
  const [actif, setActif] = useState<{ donnees: string; lecture: Lecture } | null>(null)
  const [cache, setCache] = useState(false)
  useEffect(() => {
    const a = (window as unknown as { __BREAKUI_ACTIF__?: { donnees: string; lecture: Lecture } }).__BREAKUI_ACTIF__
    const t = setTimeout(() => {
      setActif(a ?? { donnees: "reel", lecture: "normale" })
      setCache(new URLSearchParams(location.search).get("bascule") === "0")
    }, 0)
    return () => clearTimeout(t)
  }, [])
  if (!actif || cache) return null

  const aller = (donnees: string, lecture: Lecture) => {
    const u = new URL(location.href)
    u.searchParams.set("donnees", donnees)
    u.searchParams.set("lecture", lecture)
    location.assign(u.toString())
  }
  const segment = (actifQuand: boolean) => ({
    padding: "4px 9px",
    border: 0,
    borderRadius: 6,
    background: actifQuand ? "#fff" : "transparent",
    boxShadow: actifQuand ? "0 1px 2px rgba(0,0,0,.2)" : "none",
    color: "#222",
    font: "12px/1.2 system-ui, sans-serif",
    cursor: "pointer",
  })
  return (
    <div
      id="breakui-bascule"
      role="group"
      aria-label="Maquette : jeu de données"
      style={{ position: "fixed", left: "50%", bottom: 10, transform: "translateX(-50%)", zIndex: 2147483647, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 4, maxWidth: "calc(100vw - 16px)", padding: 4, borderRadius: 9, background: "#ddd", boxShadow: "0 2px 10px rgba(0,0,0,.25)", font: "12px system-ui, sans-serif" }}
    >
      {PRINCIPAUX.map((id) => (
        <button key={id} type="button" style={segment(actif.donnees === id)} aria-pressed={actif.donnees === id} onClick={() => aller(id, actif.lecture)}>
          {JEUX.find((j) => j.id === id)?.libelle}
        </button>
      ))}
      <select
        aria-label="Autres jeux"
        value={(PRINCIPAUX as readonly string[]).includes(actif.donnees) ? "" : actif.donnees}
        onChange={(e) => e.target.value && aller(e.target.value, actif.lecture)}
        style={{ font: "12px system-ui, sans-serif", border: 0, borderRadius: 6, padding: "3px 4px", background: (PRINCIPAUX as readonly string[]).includes(actif.donnees) ? "#eee" : "#fff" }}
      >
        <option value="">Autres…</option>
        {JEUX.filter((j) => !(PRINCIPAUX as readonly string[]).includes(j.id)).map((j) => (
          <option key={j.id} value={j.id}>
            {j.libelle}
          </option>
        ))}
        <option value="reel">Sans maquette (réel)</option>
      </select>
      <span style={{ width: 1, background: "#bbb", margin: "2px 2px" }} aria-hidden="true" />
      <button type="button" style={segment(actif.lecture === "normale")} aria-pressed={actif.lecture === "normale"} onClick={() => aller(actif.donnees, "normale")}>
        Texte normal
      </button>
      <button type="button" style={segment(actif.lecture === "tres-grand-dys")} aria-pressed={actif.lecture === "tres-grand-dys"} onClick={() => aller(actif.donnees, "tres-grand-dys")}>
        Très grand + dyslexie
      </button>
    </div>
  )
}
