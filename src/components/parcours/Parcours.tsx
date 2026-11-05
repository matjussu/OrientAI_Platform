"use client"

import dynamic from "next/dynamic"
import { useEffect, useState } from "react"

import { Foret } from "./Foret"
import { Machine as MachineBrute } from "./Machine"

// La machine vient de l'atelier, sans types, jusqu'à son branchement au réel (LB).
const Machine = MachineBrute as unknown as React.ComponentType<Record<string, unknown> & { ref?: React.Ref<unknown> }>

const SceneOrdi = dynamic(() => import("./gen/SceneOrdi.gen"), { ssr: false })
const SceneTel = dynamic(() => import("./gen/SceneTel.gen"), { ssr: false })

/**
 * Tailles réelles, décision D14 A (Matteo 14254, écrans 16.x de l'atelier) : la forêt reste en fond et s'adapte, le contenu
 * garde ses dimensions et défile. Seuil de 1280 px : la mise en page d'ordinateur fait 1280 px de large et serait coupée
 * en dessous (cadre coupé de 93 px à 1024 x 768, étude v2, section 6.2) ; entre 768 et 1279 px, la colonne du téléphone
 * tient au milieu de la forêt. Écart noté dans ECARTS.md.
 */
type Fenetre = { w: number; h: number }

export function dispositionScene({ w, h }: Fenetre) {
  const cote = w >= 1280 ? ("ordi" as const) : ("tel" as const)
  if (cote === "ordi") {
    const bas = h < 860
    return { cote, bas, scene: { width: "1280px", height: bas ? "790px" : "860px" } }
  }
  const bas = h < 844
  return { cote, bas, scene: { width: `${Math.min(w, 390)}px`, height: "844px" } }
}

type Props = { depart?: Record<string, unknown>; reel?: unknown; machineRef?: React.Ref<unknown>; paiement?: unknown }

export function Parcours({ depart, reel, machineRef, paiement }: Props) {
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
    <div data-parcours={d.cote} style={{ display: "contents" }}>
      <Machine
        key={reel ? "reel" : JSON.stringify(depart ?? {})}
        ref={machineRef}
        depart={depart}
        reel={reel}
        paiement={paiement}
        bas={d.bas}
        scene={d.scene}
        Scene={d.cote === "ordi" ? SceneOrdi : SceneTel}
        foret={<Foret cote={d.cote} />}
      />
    </div>
  )
}
