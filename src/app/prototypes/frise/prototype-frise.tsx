"use client"

import { useCallback, useSyncExternalStore } from "react"

import { AccueilOrdi, AccueilTel } from "@/components/clairiere/Accueil"
import { Coquille } from "@/components/clairiere/Coquille"
import {
  FriseAgenda,
  FriseEchelle,
  FriseHorizon,
  Selecteur,
  type DessinFrise,
} from "@/components/clairiere/accueil-v3/prototype-frise/FriseVariantes"

/**
 * PROTOTYPE, à jeter (ordre 2026-11-10-2101). La première entrée est la frise de main, pour comparer ; les trois autres
 * sont les directions du skill `prototype` d'Emil Kowalski. Le sélecteur va en haut (PICKER.md, seule modification
 * permise : la frise occupe le bas de l'écran). Une question posée ici ne part nulle part.
 */
const NOMS = ["Actuelle", "Échelle", "Agenda", "Horizon"] as const
const DESSINS: (((p: DessinFrise) => React.ReactNode) | undefined)[] = [
  undefined,
  (p) => <FriseEchelle {...p} />,
  (p) => <FriseAgenda {...p} />,
  (p) => <FriseHorizon {...p} />,
]
const CARTES = [undefined, "echelle", "agenda", "horizon"]

const EVT = "prototype-frise"
const ecouter = (rappel: () => void) => {
  window.addEventListener(EVT, rappel)
  return () => window.removeEventListener(EVT, rappel)
}
const lireV = () => {
  const n = parseInt(new URLSearchParams(window.location.search).get("v") ?? "", 10)
  return n >= 1 && n <= NOMS.length ? n - 1 : 0
}

export function PrototypeFrise() {
  const v = useSyncExternalStore(ecouter, lireV, () => 0)
  const barre = useSyncExternalStore(ecouter, () => new URLSearchParams(window.location.search).get("barre") !== "0", () => false)
  const choisir = useCallback((i: number) => {
    const u = new URL(window.location.href)
    u.searchParams.set("v", String(i + 1))
    window.history.replaceState(null, "", u)
    window.dispatchEvent(new Event(EVT))
  }, [])
  const rien = () => {}
  return (
    <>
      <Coquille
        ordi={<AccueilOrdi key={v} onSubmit={rien} dessinFrise={DESSINS[v]} />}
        tel={<AccueilTel key={v} onSubmit={rien} dessinCarte={CARTES[v]} />}
      />
      {barre && <Selecteur noms={NOMS} courant={v} choisir={choisir} />}
    </>
  )
}
