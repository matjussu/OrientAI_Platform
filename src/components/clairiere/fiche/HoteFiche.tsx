"use client"

import { useEffect, useRef } from "react"

import { usePossibilites } from "@/contexts/possibilites-context"

import { useCoquille } from "../Coquille"
import { Fiche } from "./Fiche"
import { useEstTelephone } from "./largeur"

/** Vrai quand une fiche est ouverte : la vue d'ordinateur passe sa page en ligne pour lui faire place (atelier 2.4). */
export function useFicheOuverte(): boolean {
  const telephone = useEstTelephone()
  return Boolean(usePossibilites()?.ficheOuverte) && !telephone
}

/**
 * Pose la fiche ouverte dans la vue qui l'accueille (conversation, Mes possibilités). À l'ordinateur, la barre latérale
 * se cache pendant l'ouverture et revient à la fermeture (atelier 2.4, accord Jarvis 16/10), par le repli de la
 * Coquille existante (`basculerRepli`), et seulement si c'est la fiche qui l'a cachée.
 */
export function HoteFiche({ vue }: { vue: "ordi" | "tel" }) {
  const possibilites = usePossibilites()
  const { repliee, basculerRepli } = useCoquille()
  const telephone = useEstTelephone()
  // Au téléphone, seule la vue « tel » accueille la fiche (et, tant que sa feuille n'est pas posée, l'ancien panneau).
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

  if (!possibilites || !ouverte) return null
  return (
    <Fiche
      vue={vue}
      entree={ouverte.entree}
      etat={ouverte.etat}
      sauvegardee={possibilites.estEnregistree(ouverte.entree.id)}
      basculer={() => possibilites.basculer(ouverte.entree.id, ouverte.entree.instantane)}
      fermer={possibilites.fermerFiche}
    />
  )
}
