"use client"

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactElement, type RefObject } from "react"
import { createPortal } from "react-dom"

import { usePossibilites } from "@/contexts/possibilites-context"

import { useCoquille } from "../Coquille"
import { useGlisserFeuille, useMouvementFeuille } from "../use-mouvement-menu"
import { Fiche } from "./Fiche"
import { useEstTelephone } from "./largeur"

// Fiche d'ordinateur en train de sortir (fiche-ouverture.css) : elle reste montée, inerte, le temps de sa sortie, et la
// page voisine reste en ligne jusqu'au bout, sinon elle reprendrait toute la largeur d'un coup.
let sortante = false
const abonnes = new Set<() => void>()
const poserSortante = (v: boolean) => {
  if (sortante === v) return
  sortante = v
  abonnes.forEach((a) => a())
}
const abonnerSortante = (a: () => void) => {
  abonnes.add(a)
  return () => abonnes.delete(a)
}

/** Vrai quand une fiche est ouverte, ou sort : la vue d'ordinateur passe sa page en ligne pour lui faire place (atelier 2.4). */
export function useFicheOuverte(): boolean {
  const telephone = useEstTelephone()
  const enSortie = useSyncExternalStore(abonnerSortante, () => sortante, () => false)
  return (Boolean(usePossibilites()?.ficheOuverte) || enSortie) && !telephone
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
  // Avant la peinture (useLayoutEffect) : la barre commence son repli à la même image que la colonne de la fiche
  // (fiche-ouverture.css). En useEffect, elle partait une image plus tard, et la page voisine faisait un aller-retour
  // de quelques pixels (mesure du 17/10 : barre encore à 252 px à la 2e image, largeur de la page non monotone).
  useLayoutEffect(() => {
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

  // Ordinateur : la dernière fiche ouverte, gardée pour sa sortie (fermée par son bouton ou Échap, seul chemin de
  // fermeture à l'ordinateur ; un autre chemin la retire d'un coup, comme avant).
  const [precedente, setPrecedente] = useState(ouverte)
  const [retenue, setRetenue] = useState<typeof ouverte>(null)
  if (ouverte !== precedente) {
    setPrecedente(ouverte)
    setRetenue(ouverte ? null : precedente)
  }
  const enSortie = useSyncExternalStore(abonnerSortante, () => sortante, () => false)
  const sortie = vue === "ordi" && !ouverte && enSortie ? retenue : null
  const montree = ouverte ?? sortie
  const colonne = useRef<HTMLDivElement>(null)
  const [mouvement, setMouvement] = useState(true)
  const phase = ouverte ? "ouverte" : "sortie"
  // Pendant le mouvement, la colonne coupe la fiche qui la dépasse ; à la fin de la sortie, la fiche est démontée.
  // La fin est lue sur les transitions elles-mêmes (getAnimations), ce qui suit --lent et le mouvement réduit.
  const aMontrer = Boolean(montree)
  useLayoutEffect(() => {
    if (vue !== "ordi" || !aMontrer || !colonne.current) return
    if (phase === "ouverte") poserSortante(false)
    let vivant = true
    setMouvement(true)
    Promise.all(colonne.current.getAnimations({ subtree: true }).map((a) => a.finished))
      .then(() => {
        if (!vivant) return
        // Après une sortie, la colonne reste « en mouvement » : la prochaine ouverture part coupée dès son 1er rendu.
        if (phase === "ouverte") setMouvement(false)
        else poserSortante(false)
      })
      .catch(() => {})
    return () => {
      vivant = false
    }
  }, [phase, aMontrer, vue])
  // Page quittée pendant une sortie : la page suivante ne doit pas croire une fiche encore là.
  useEffect(() => () => {
    if (vue === "ordi") poserSortante(false)
  }, [vue])

  // Stable : Fiche redonne le focus à son bouton Fermer à chaque changement de `fermer`.
  const fermerFiche = possibilites?.fermerFiche
  const fermerOrdi = useCallback(() => {
    poserSortante(true)
    fermerFiche?.()
  }, [fermerFiche])

  if (!possibilites || !montree) return null
  const fiche = (racine?: RefObject<HTMLElement | null>, fermer?: () => void) => (
    <Fiche
      racineRef={racine}
      vue={vue}
      entree={montree.entree}
      etat={montree.etat}
      sauvegardee={possibilites.estEnregistree(montree.entree.id)}
      basculer={() => possibilites.basculer(montree.entree.id, montree.entree.instantane)}
      fermer={vue === "ordi" ? fermerOrdi : (fermer ?? possibilites.fermerFiche)}
    />
  )
  if (vue === "ordi")
    return (
      <div ref={colonne} className="fiche-col" data-etat={phase} data-repos={!mouvement || undefined} inert={phase === "sortie" || undefined}>
        {fiche()}
      </div>
    )
  if (!cible) return null
  return createPortal(<FeuilleTel fermerFiche={possibilites.fermerFiche}>{fiche}</FeuilleTel>, cible)
}

/**
 * Fiche du téléphone : même comportement que le menu (Matteo, 21/10 : « elles doivent avoir le même comportement que le
 * menu »), par le même mécanisme (use-mouvement-menu.ts) : elle monte à l'ouverture, se range en glissant vers le bas,
 * et toute fermeture (glissé, voile, bouton Fermer, Échap) passe par la même sortie avant le démontage. Montée seulement
 * pendant que la fiche est ouverte : une nouvelle fiche repart d'un état de sortie neuf.
 */
function FeuilleTel({ fermerFiche, children }: { fermerFiche: () => void; children: (racine: RefObject<HTMLElement | null>, fermer: () => void) => ReactElement }) {
  const feuille = useRef<HTMLElement>(null)
  const voile = useRef<HTMLDivElement>(null)
  const [sortie, setSortie] = useState(false)
  // Stable : Fiche redonne le focus à son bouton Fermer à chaque changement de `fermer`.
  const fermer = useCallback(() => setSortie(true), [])
  useMouvementFeuille(feuille, voile, sortie, fermerFiche)
  useGlisserFeuille(feuille, voile, fermer)
  return (
    <>
      {/* Voile de l'atelier : un toucher à côté de la feuille la ferme (au clavier, Échap et le bouton Fermer). */}
      <div ref={voile} aria-hidden="true" onClick={fermer} style={{ position: "absolute", inset: "0", background: "rgba(15,31,22,.42)" }} />
      {children(feuille, fermer)}
    </>
  )
}
