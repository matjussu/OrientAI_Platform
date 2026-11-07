"use client"

import "@/styles/clairiere/parcours.css"
import "@/styles/clairiere/rdv.css"
import "@/styles/clairiere/v3-rdv.css"

import { useState } from "react"

import { Coquille, useCoquille } from "@/components/clairiere/Coquille"
import { useDroits } from "@/contexts/droits-context"
import { prevenirRendezVous } from "@/lib/parcours/api"

import RdvOrdi from "./gen/RdvOrdi.gen"
import RdvTel from "./gen/RdvTel.gen"

type Vals = Record<string, unknown>

function Tel({ v }: { v: Vals }) {
  const { ouvrirMenu } = useCoquille()
  return <RdvTel v={{ ...v, ouvrir_menu: ouvrirMenu }} />
}

/**
 * Rendez-vous masqué (décision du 03/11, écran 19.23) : l'outil d'agenda n'existe pas encore, la page complète reste dans le dépôt.
 * Sans compte, « Me prévenir » passe par l'invitation : on ne demande pas une adresse de plus dans un champ que l'atelier ne dessine pas.
 */
/** `version` : maquette au style de l'accueil retenu (page.tsx, ?style=recent3, ordre 2026-11-06-1826) ; sans elle, main. */
export function RendezVousBientot({ version }: { version?: 3 } = {}) {
  const { moi, ouvrirInvitation } = useDroits()
  const [ok, setOk] = useState(false)
  const v: Vals = {
    pas_prevenu: !ok,
    prevenu: ok,
    // Décision 16 (Matteo, vague 2) : l'adresse DU COMPTE. L'atelier écrivait lea@exemple.fr en dur, lu par tout élève
    // connecté depuis la prod du 03/11. Sans adresse connue, la phrase s'arrête avant.
    phrase_prevenu: moi?.email ? `C'est noté. Nous vous écrirons à ${moi.email}.` : "C'est noté. Nous vous écrirons.",
    prevenir: (e: React.MouseEvent) => {
      e.stopPropagation()
      if (!moi?.connecte) {
        ouvrirInvitation({ retour: "/rendez-vous" })
        return
      }
      void prevenirRendezVous().then((r) => r.ok && setOk(true))
    },
    penche: (e: React.MouseEvent<HTMLElement>) => {
      // En V3, le survol de la base (v3-rdv.css) remplace l'inclinaison qui suit la souris.
      if (version === 3) return
      const c = (e.target as HTMLElement).closest<HTMLElement>(".of-esc")
      if (!c || !window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return
      const r = c.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width - 0.5
      const y = (e.clientY - r.top) / r.height - 0.5
      c.style.transform = `perspective(1400px) translateY(-4px) rotateX(${(-y * 2).toFixed(2)}deg) rotateY(${(x * 2.4).toFixed(2)}deg)`
    },
    repos: (e: React.MouseEvent<HTMLElement>) => {
      const c = (e.target as HTMLElement).closest<HTMLElement>(".of-esc")
      if (c) c.style.transform = ""
    },
    souffle: (e: React.MouseEvent<HTMLElement>) => {
      const c = (e.target as HTMLElement).closest<HTMLElement>(".of-esc")
      if (c) c.dataset.souffle = c.dataset.souffle === "a" ? "b" : "a"
    },
  }
  return (
    <Coquille
      version={version}
      ecran="rendez-vous"
      ordi={
        <main data-rdv="ordi" data-parcours="ordi" style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
          <h1 className="vh">Rendez-vous</h1>
          <RdvOrdi v={v} />
        </main>
      }
      tel={
        <div data-rdv="tel" data-parcours="tel" style={{ display: "contents" }}>
          <Tel v={v} />
        </div>
      }
      styleTel={{ position: "relative", overflow: "hidden", background: "#F4F1E8", padding: "8px", display: "flex", flexDirection: "column", color: "#1F3D2B" }}
    />
  )
}
