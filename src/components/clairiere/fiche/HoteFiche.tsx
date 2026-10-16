"use client"

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react"
import { createPortal } from "react-dom"

import { usePossibilites } from "@/contexts/possibilites-context"

import { useCoquille } from "../Coquille"
import { Fiche } from "./Fiche"
import { useEstTelephone } from "./largeur"

/** Vrai quand une fiche est ouverte : la vue d'ordinateur passe sa page en ligne pour lui faire place (atelier 2.4). */
export function useFicheOuverte(): boolean {
  const telephone = useEstTelephone()
  return Boolean(usePossibilites()?.ficheOuverte) && !telephone
}

const sansAbonnement = () => () => {}
/** Conteneur du téléphone de la Coquille : la feuille y est posée hors de la page, qui devient inerte sous elle. */
const conteneurTel = () => document.querySelector<HTMLElement>(".cq-tel")

/**
 * Pose la fiche ouverte dans la vue qui l'accueille (conversation, Mes possibilités). À l'ordinateur, la barre latérale
 * se cache pendant l'ouverture et revient à la fermeture (atelier 2.4, accord Jarvis 16/10), par le repli de la
 * Coquille existante (`basculerRepli`), et seulement si c'est la fiche qui l'a cachée. Au téléphone, feuille du bas
 * modale (atelier Conv-5-fiche-tel) : la page reste en place, inerte (`pageEnRecul` de la Coquille), sous le voile de
 * l'atelier, comme sous le menu (retour de Matteo du 16/10 : plus de recul).
 */
export function HoteFiche({ vue }: { vue: "ordi" | "tel" }) {
  const possibilites = usePossibilites()
  const { repliee, basculerRepli, poserFicheTel } = useCoquille()
  const telephone = useEstTelephone()
  // Au téléphone, seule la vue « tel » accueille la fiche ; à l'ordinateur, seule la vue « ordi ».
  const ouverte = (vue === "ordi" ? !telephone : telephone) ? (possibilites?.ficheOuverte ?? null) : null
  const cachee = useRef(false)
  const etat = useRef({ repliee, basculerRepli })
  useEffect(() => {
    etat.current = { repliee, basculerRepli }
  })

  const estOuverte = Boolean(ouverte)
  useEffect(() => {
    if (vue !== "ordi") return
    if (estOuverte && !etat.current.repliee) {
      cachee.current = true
      etat.current.basculerRepli()
    }
    if (!estOuverte && cachee.current) {
      cachee.current = false
      if (etat.current.repliee) etat.current.basculerRepli()
    }
  }, [estOuverte, vue])

  // Téléphone : signal posé pendant le commit, avant que fermerFiche rende le focus au déclencheur (au prochain cadre) :
  // la page n'est déjà plus inerte quand le nom de la carte reprend le focus.
  useLayoutEffect(() => {
    if (vue !== "tel" || !estOuverte) return
    poserFicheTel(true)
    return () => poserFicheTel(false)
  }, [estOuverte, vue, poserFicheTel])

  const cible = useSyncExternalStore(sansAbonnement, () => (vue === "tel" ? conteneurTel() : null), () => null)

  if (!possibilites || !ouverte) return null
  const fiche = (
    <Fiche
      vue={vue}
      entree={ouverte.entree}
      etat={ouverte.etat}
      sauvegardee={possibilites.estEnregistree(ouverte.entree.id)}
      basculer={() => possibilites.basculer(ouverte.entree.id, ouverte.entree.instantane)}
      fermer={possibilites.fermerFiche}
    />
  )
  if (vue === "ordi") return fiche
  if (!cible) return null
  return createPortal(
    <>
      {/* Voile de l'atelier : un toucher à côté de la feuille la ferme (au clavier, Échap et le bouton Fermer). */}
      <div aria-hidden="true" onClick={possibilites.fermerFiche} style={{ position: "absolute", inset: "0", background: "rgba(15,31,22,.42)" }} />
      {fiche}
    </>,
    cible,
  )
}
