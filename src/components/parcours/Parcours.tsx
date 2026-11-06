"use client"

import dynamic from "next/dynamic"
import { useEffect, useState } from "react"

import "@/styles/clairiere/v3-compte.css"

import { Foret } from "./Foret"
import { Machine as MachineBrute } from "./Machine"

// La machine vient de l'atelier, sans types, jusqu'à son branchement au réel (LB).
const Machine = MachineBrute as unknown as React.ComponentType<Record<string, unknown> & { ref?: React.Ref<unknown> }>

const SceneOrdi = dynamic(() => import("./gen/SceneOrdi.gen"), { ssr: false })
const SceneTel = dynamic(() => import("./gen/SceneTel.gen"), { ssr: false })

/**
 * Plus aucun défilement sur un écran d'ordinateur courant (Matteo 14319, 14320, 05/11), ce qui remplace le défilement de D14 A.
 * La scène prend la hauteur de la fenêtre et ses écrans se resserrent (--t, de 0 à 650 px à 1 à 860 px). Sous 650 px, tout se
 * réduit d'un bloc, jusqu'à 0,75 ; en dessous seulement, le défilement revient en dernier recours. Seuil de 1280 px : la mise en page d'ordinateur fait
 * 1280 px de large et serait coupée en dessous (cadre coupé de 93 px à 1024 x 768, étude v2, section 6.2) ; entre 768 et 1279 px,
 * la colonne du téléphone tient au milieu de la forêt. Écarts notés dans ECARTS.md.
 */
type Fenetre = { w: number; h: number }

const H_MINI = 650
const H_ATELIER = 860
/** La forêt est calée sur le bas et remplit la largeur : sur une fenêtre large, l'horizon (y = 609 sur 860, relevé du dessin) monte dans le texte (6.png). */
const HORIZON_ATELIER = 609
const HORIZON_VISE = 0.7

export function decalageForet({ w, h }: Fenetre) {
  const echelle = Math.max(w / 1280, h / H_ATELIER)
  const horizon = h - (H_ATELIER - HORIZON_ATELIER) * echelle
  return Math.max(0, Math.round(h * HORIZON_VISE - horizon))
}

export function dispositionScene({ w, h }: Fenetre) {
  const cote = w >= 1280 ? ("ordi" as const) : ("tel" as const)
  if (cote === "ordi") {
    const bas = h < H_ATELIER
    const utile = Math.min(Math.max(h, H_MINI), H_ATELIER)
    const zoom = h < H_MINI ? Math.max(h / H_MINI, 0.75) : 1
    const t = (utile - H_MINI) / (H_ATELIER - H_MINI)
    const scene = { width: "1280px", height: `${utile}px`, ...(zoom < 1 ? { zoom } : {}) }
    return { cote, bas, scene, vars: { "--h": `${utile}px`, "--t": String(Math.round(t * 1000) / 1000), "--foret-dy": `${decalageForet({ w, h })}px` } }
  }
  const bas = h < 844
  return { cote, bas, scene: { width: `${Math.min(w, 390)}px`, height: "844px" }, vars: {} }
}

/** `version` 3 : maquette V3 (?style=recent3, ordre 2026-11-06-1826) ; l'attribut data-version n'est posé qu'alors, le DOM de main ne change pas. */
type Props = { depart?: Record<string, unknown>; reel?: unknown; machineRef?: React.Ref<unknown>; paiement?: unknown; version?: 3 }

export function Parcours({ depart, reel, machineRef, paiement, version }: Props) {
  const [fenetre, setFenetre] = useState<Fenetre | null>(null)
  useEffect(() => {
    const lire = () => setFenetre({ w: window.innerWidth, h: window.innerHeight })
    lire()
    window.addEventListener("resize", lire)
    return () => window.removeEventListener("resize", lire)
  }, [])
  if (!fenetre) return null
  const d = dispositionScene(fenetre)
  return (
    <div data-parcours={d.cote} data-version={version} style={{ display: "contents", ...d.vars } as React.CSSProperties}>
      <Machine
        key={reel ? "reel" : JSON.stringify(depart ?? {})}
        ref={machineRef}
        depart={depart}
        reel={reel}
        paiement={paiement}
        version={version}
        bas={d.bas}
        scene={d.scene}
        Scene={d.cote === "ordi" ? SceneOrdi : SceneTel}
        foret={<Foret cote={d.cote} />}
      />
    </div>
  )
}
