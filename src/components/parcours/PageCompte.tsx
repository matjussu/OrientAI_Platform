"use client"

import { useCallback } from "react"

import "@/styles/clairiere/v3-compte.css"

import { Coquille, useCoquille } from "@/components/clairiere/Coquille"

import CompteOrdi from "./gen/CompteOrdi.gen"
import CompteTel from "./gen/CompteTel.gen"
import { MachineCompte as MachineBrute } from "./MachineCompte"
import { ConfirmerEteindre, FeuilleMemoire, type ActionsMemoire } from "./FeuilleMemoire"
import { ChoixAnnulation, FormulaireRetractation } from "./Retractation"
import type { VueMemoire } from "@/lib/parcours/api"

// La machine vient de l'atelier, sans types, jusqu'à son branchement au réel (LD).
const Machine = MachineBrute as unknown as React.ComponentType<Record<string, unknown>>

type Vals = Record<string, unknown>

function Tel({ v }: { v: Vals }) {
  const { ouvrirMenu } = useCoquille()
  return <CompteTel v={{ ...v, ouvrir_menu: ouvrirMenu }} />
}

/**
 * Mon compte vit dans la coquille du site (étude v2, section 6.1), sans scène : une machine, deux mises en page. À
 * l'ordinateur, la coquille porte l'écran au style V3 (v3-compte.css, deux colonnes au lieu de trois, ordre 2026-11-06-1826,
 * b) ; le téléphone reste celui de main.
 */
/** Le choix d'annulation et la déclaration de rétractation, dans le même voile que les feuilles générées (`co-feuille`), donc au même endroit (pièce A). */
function FeuilleRetractation({ v, cote }: { v: Vals; cote: "ordi" | "tel" }) {
  type Choix = Parameters<typeof ChoixAnnulation>[0]
  type Formulaire = Parameters<typeof FormulaireRetractation>[0]
  if (v.feuille_annuler)
    return (
      <div className="co-feuille">
        <ChoixAnnulation
          offre={v.retractation as Choix["offre"]}
          pack={Boolean(v.est_pack_achat)}
          garderJusquau={(v.garder_jusquau as string | null) ?? null}
          rembourser={v.choisir_rembourse as () => void}
          garder={v.choisir_garder as () => void}
          fermer={v.ferme as () => void}
          cote={cote}
        />
      </div>
    )
  if (!v.feuille_renoncer) return null
  return (
    <div className="co-feuille">
      <FormulaireRetractation offre={v.retractation as Formulaire["offre"]} envoyer={v.envoyer_retractation as Formulaire["envoyer"]} fermer={v.ferme_renoncer as () => void} cote={cote} />
    </div>
  )
}

/** « Ce que Claire sait de vous » et la confirmation d'« Éteindre » (lot 5 de la mémoire), dans le même voile que les autres feuilles. */
export function FeuillesMemoire({ v, cote }: { v: Vals; cote: "ordi" | "tel" }) {
  if (v.feuille_eteindre)
    return (
      <div className="co-feuille">
        <ConfirmerEteindre eteindre={v.eteindre_memoire as () => void} annuler={v.ferme as () => void} cote={cote} />
      </div>
    )
  if (!v.feuille_memoire || !v.memoire_vue) return null
  return (
    <div className="co-feuille">
      <FeuilleMemoire vue={v.memoire_vue as VueMemoire} classe={(v.classe as string) || null} voie={(v.voie as string) || null} actions={v.memoire_actions as ActionsMemoire} cote={cote} />
    </div>
  )
}

function Vue({ v }: { v: Vals }) {
  return (
    <Coquille
      ecran="compte"
      ordi={
        <main data-compte="ordi" style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
          <CompteOrdi v={v} />
          <FeuilleRetractation v={v} cote="ordi" />
          <FeuillesMemoire v={v} cote="ordi" />
        </main>
      }
      tel={
        <div data-compte="tel" style={{ display: "contents" }}>
          <Tel v={v} />
          <FeuilleRetractation v={v} cote="tel" />
          <FeuillesMemoire v={v} cote="tel" />
        </div>
      }
      styleTel={{ position: "relative", overflow: "hidden", background: "#F4F1E8", padding: "8px", display: "flex", flexDirection: "column", color: "#1F3D2B" }}
    />
  )
}

export function PageCompte({ depart, reel }: { depart?: Vals; reel?: unknown }) {
  const VueStable = useCallback(({ v }: { v: Vals }) => <Vue v={v} />, [])
  return <Machine key={depart ? JSON.stringify(depart) : "reel"} depart={depart} reel={reel} Vue={VueStable} />
}
