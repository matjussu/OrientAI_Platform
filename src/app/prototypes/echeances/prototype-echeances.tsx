"use client"

import { useCallback, useSyncExternalStore } from "react"

import "@/styles/clairiere/v3-echeances.css"
import "@/styles/clairiere/prototype-echeances.css"

import { Coquille } from "@/components/clairiere/Coquille"
import { Echeances } from "@/components/clairiere/echeances/Echeances"
import { CalendrierOrdi, CalendrierTel } from "@/components/clairiere/echeances/prototype/Calendrier"
import { Selecteur } from "@/components/clairiere/echeances/prototype/Communs"
import { ecouterUrl, signalerUrl, usePrototype } from "@/components/clairiere/echeances/prototype/donnees"
import { ListeOrdi, ListeTel } from "@/components/clairiere/echeances/prototype/Liste"
import { ThemesOrdi, ThemesTel } from "@/components/clairiere/echeances/prototype/Themes"

/**
 * PROTOTYPE, à jeter (ordre 2026-11-11-0051). La première entrée est la page de main, rendue telle quelle (elle suit
 * la date du jour et la classe du compte, pas les réglages ?jour et ?classe) ; les trois autres sont les directions du
 * skill `prototype` d'Emil Kowalski. Le sélecteur va en haut (PICKER.md, seule modification permise : la confirmation
 * « C'est fait » occupe le bas de l'écran).
 */
const NOMS = ["Actuelle", "Liste", "Calendrier", "Thèmes"] as const

const lireV = () => {
  const n = parseInt(new URLSearchParams(window.location.search).get("v") ?? "", 10)
  return n >= 1 && n <= NOMS.length ? n - 1 : 0
}
const lireBarre = () => new URLSearchParams(window.location.search).get("barre") !== "0"

function Vue({ v, vue }: { v: number; vue: "ordi" | "tel" }) {
  const p = usePrototype()
  if (v === 1) return vue === "ordi" ? <ListeOrdi p={p} /> : <ListeTel p={p} />
  if (v === 2) return vue === "ordi" ? <CalendrierOrdi p={p} /> : <CalendrierTel p={p} />
  return vue === "ordi" ? <ThemesOrdi p={p} /> : <ThemesTel p={p} />
}

export function PrototypeEcheances() {
  const v = useSyncExternalStore(ecouterUrl, lireV, () => 0)
  const barre = useSyncExternalStore(ecouterUrl, lireBarre, () => false)
  const choisir = useCallback((i: number) => {
    const u = new URL(window.location.href)
    u.searchParams.set("v", String(i + 1))
    window.history.replaceState(null, "", u)
    signalerUrl()
  }, [])
  return (
    <>
      {v === 0 ? (
        <Echeances key="actuelle" />
      ) : (
        <Coquille
          key={v}
          ecran="echeances"
          ordi={<Vue v={v} vue="ordi" />}
          tel={<Vue v={v} vue="tel" />}
          styleTel={{ position: "relative", overflow: "hidden", background: "#F4F1E8", padding: "8px", display: "flex", flexDirection: "column", gap: "8px" }}
        />
      )}
      {barre && <Selecteur noms={NOMS} courant={v} choisir={choisir} />}
    </>
  )
}
