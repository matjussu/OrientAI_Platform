"use client"

/**
 * « Mes possibilités » et panneau de fiche (lot du panneau, OrientIA docs/panneau/CONTRAT-panneau.md, sections 5.1 et
 * 5.5). Un seul fournisseur pour les deux : le signet d'un bloc, le bouton « Enregistrer » du panneau et, au palier 3,
 * la frise lisent le même état.
 *
 * Le stockage vit dans `src/lib/storage/possibilites.ts` (fonctions pures). Ici : l'état React, la synchronisation
 * entre onglets (`storage`), les toasts, le cache des fiches de la route, et l'état du panneau.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { useEstTelephone } from "@/components/clairiere/fiche/largeur"
import { PanneauFiche } from "@/components/panneau/PanneauFiche"
import { chargerFiches } from "@/lib/api/fiches"
import type { Fiche } from "@/lib/api/fiches-schemas"
import {
  basculer as basculerItem,
  contient,
  ecrire,
  lire,
  PLAFOND,
  rafraichir as rafraichirItems,
  remettre,
  stockageNavigateur,
  CLE,
  type EtatLecture,
  type Instantane,
  type Item,
  type Possibilites,
} from "@/lib/storage/possibilites"

export interface EntreePanneau {
  id: string
  instantane: Instantane
}

export type EtatFiche = { statut: "chargement" } | { statut: "ok"; fiche: Fiche } | { statut: "inconnue" } | { statut: "indisponible" }

interface PossibilitesContexte {
  donnees: Possibilites
  etat: EtatLecture
  /** Faux jusqu'à la première lecture du stockage (il n'existe pas au rendu serveur) : la page n'affiche pas l'état
   * vide avant de savoir. */
  pret: boolean
  estEnregistree: (id: string) => boolean
  basculer: (id: string, instantane: Instantane) => void
  /** Retire sans avis (Mes possibilités affiche sa propre confirmation, celle d'Échéances : Matteo 12823) ; rend ce
   * qu'il faut pour remettre la formation à sa place, ou `null` si elle n'était pas enregistrée. */
  retirer: (id: string) => { item: Item; rang: number } | null
  remettre: (item: Item, rang: number) => void
  /** Fiche ouverte (écran 2.4), posée par la vue qui l'accueille (HoteFiche) ; `null` si aucune. */
  ficheOuverte: { entree: EntreePanneau; etat: EtatFiche } | null
  /** Ferme la fiche et rend le focus à l'élément qui l'a ouverte (accord Jarvis 16/10). */
  fermerFiche: () => void
  ouvrir: (id: string, contexte: EntreePanneau[], declencheur?: HTMLElement | null) => void
  fiche: (id: string) => EtatFiche
  /** Rafraîchit par la route tous les enregistrements (contrat 5.5, à chaque ouverture de « Mes possibilités »). */
  rafraichirEnregistrees: () => Promise<void>
}

const Contexte = createContext<PossibilitesContexte | null>(null)

/** `null` hors du fournisseur : les blocs du lot B restent alors tels quels (nom en lien officiel, sans signet). */
export function usePossibilites(): PossibilitesContexte | null {
  return useContext(Contexte)
}

const DUREE_TOAST_MS = 3800    // valeur de la maquette v1

export function PossibilitesProvider({ children }: { children: ReactNode }) {
  const [donnees, setDonnees] = useState<Possibilites>({ version: 1, items: [] })
  const [etat, setEtat] = useState<EtatLecture>("vide")
  const [pret, setPret] = useState(false)
  const router = useRouter()
  const etatRef = useRef<EtatLecture>("vide")
  const donneesRef = useRef(donnees)
  const bloqueSignale = useRef(false)
  const [fiches, setFiches] = useState<Map<string, EtatFiche>>(new Map())
  const fichesRef = useRef(fiches)
  const [panneau, setPanneau] = useState<{
    contexte: EntreePanneau[]; position: number; ouvert: boolean; declencheur: HTMLElement | null
  }>({ contexte: [], position: 0, ouvert: false, declencheur: null })

  // Lecture au montage (le stockage n'existe pas au rendu serveur), puis à chaque écriture d'un autre onglet.
  useEffect(() => {
    const relire = () => {
      const l = lire(stockageNavigateur())
      etatRef.current = l.etat
      donneesRef.current = l.donnees
      setEtat(l.etat)
      setDonnees(l.donnees)
      setPret(true)
    }
    relire()
    const surStockage = (e: StorageEvent) => {
      if (e.key === CLE) relire()
    }
    window.addEventListener("storage", surStockage)
    return () => window.removeEventListener("storage", surStockage)
  }, [])

  const enregistrer = useCallback((suivantes: Possibilites) => {
    donneesRef.current = suivantes
    setDonnees(suivantes)
    const ok = ecrire(stockageNavigateur(), suivantes, etatRef.current)
    if (ok) {
      etatRef.current = "ok"
      setEtat("ok")
    } else if (!bloqueSignale.current) {
      bloqueSignale.current = true
      toast.info("Enregistrement limité à cette visite : ton navigateur bloque le stockage.")
    }
  }, [])

  const estEnregistree = useCallback((id: string) => contient(donnees, id), [donnees])

  const basculer = useCallback(
    (id: string, instantane: Instantane) => {
      const avant = donneesRef.current
      const rang = avant.items.findIndex((i) => i.id === id)
      const suivantes = basculerItem(avant, id, instantane, new Date().toISOString())
      if (!suivantes) {
        toast.info(`Tu as déjà enregistré ${PLAFOND} formations : retire-en une pour en ajouter une autre.`)
        return
      }
      enregistrer(suivantes)
      if (rang >= 0) {
        const retire = avant.items[rang]
        toast("Retirée de Mes possibilités", {
          duration: DUREE_TOAST_MS,
          action: { label: "Annuler", onClick: () => enregistrer(remettre(donneesRef.current, retire, rang)) },
        })
      } else {
        toast("Ajoutée à Mes possibilités", {
          duration: DUREE_TOAST_MS,
          action: { label: "Voir", onClick: () => router.push("/mes-possibilites") },
        })
      }
    },
    [enregistrer, router],
  )

  const majFiches = useCallback((maj: (m: Map<string, EtatFiche>) => void) => {
    const m = new Map(fichesRef.current)
    maj(m)
    fichesRef.current = m
    setFiches(m)
  }, [])

  /** Charge en un appel les fiches du contexte encore inconnues ; rafraîchit au passage les enregistrements concernés. */
  const charger = useCallback(
    async (ids: string[], forcer = false) => {
      const manquants = ids.filter((i) => {
        const e = fichesRef.current.get(i)
        return forcer ? e?.statut !== "chargement" : !e || e.statut === "indisponible"
      })
      if (manquants.length === 0) return
      majFiches((m) => manquants.forEach((i) => m.set(i, { statut: "chargement" })))
      const r = await chargerFiches(manquants)
      majFiches((m) => {
        for (const i of manquants) {
          const f = r?.fiches.get(i)
          m.set(i, f ? { statut: "ok", fiche: f } : r?.inconnus.has(i) ? { statut: "inconnue" } : { statut: "indisponible" })
        }
      })
      if (r && donneesRef.current.items.some((i) => r.fiches.has(i.id) || r.inconnus.has(i.id))) {
        enregistrer(rafraichirItems(donneesRef.current, r.fiches, r.inconnus, new Date().toISOString()))
      }
    },
    [enregistrer, majFiches],
  )

  const ouvrir = useCallback(
    (id: string, contexte: EntreePanneau[], origine?: HTMLElement | null) => {
      const declencheur = origine ?? (document.activeElement as HTMLElement | null)
      const liste = contexte
      const position = Math.max(0, liste.findIndex((e) => e.id === id))
      setPanneau({ contexte: liste, position, ouvert: true, declencheur })
      void charger(liste.map((e) => e.id))
    },
    [charger],
  )

  const rafraichirEnregistrees = useCallback(
    () => charger(donneesRef.current.items.map((i) => i.id), true),
    [charger],
  )

  const retirer = useCallback(
    (id: string) => {
      const avant = donneesRef.current
      const rang = avant.items.findIndex((i) => i.id === id)
      if (rang < 0) return null
      enregistrer({ ...avant, items: avant.items.filter((i) => i.id !== id) })
      return { item: avant.items[rang], rang }
    },
    [enregistrer],
  )

  const remettreItem = useCallback((item: Item, rang: number) => enregistrer(remettre(donneesRef.current, item, rang)), [enregistrer])

  const fiche = useCallback((id: string): EtatFiche => fiches.get(id) ?? { statut: "chargement" }, [fiches])

  const entreeOuverte = panneau.ouvert ? panneau.contexte[panneau.position] : undefined
  const ficheOuverte = useMemo(
    () => (entreeOuverte ? { entree: entreeOuverte, etat: fiches.get(entreeOuverte.id) ?? ({ statut: "chargement" } as EtatFiche) } : null),
    [entreeOuverte, fiches],
  )
  const fermerFiche = useCallback(() => {
    const declencheur = panneau.declencheur
    setPanneau((x) => ({ ...x, ouvert: false }))
    // Après le démontage de la fiche : le déclencheur (nom de la carte, barre de la frise) reprend le focus.
    requestAnimationFrame(() => declencheur?.isConnected && declencheur.focus())
  }, [panneau.declencheur])

  const valeur = useMemo(
    () => ({ donnees, etat, pret, estEnregistree, basculer, retirer, remettre: remettreItem, ouvrir, fiche, rafraichirEnregistrees, ficheOuverte, fermerFiche }),
    [donnees, etat, pret, estEnregistree, basculer, retirer, remettreItem, ouvrir, fiche, rafraichirEnregistrees, ficheOuverte, fermerFiche],
  )

  // Pont provisoire : au téléphone, l'ancien panneau reste en service jusqu'à la feuille de 2.4 (étape du téléphone,
  // après le sous-lot mouvement de la Coquille, Jarvis 16/10) ; à l'ordinateur, la fiche Clairière (HoteFiche).
  const telephone = useEstTelephone()
  return (
    <Contexte.Provider value={valeur}>
      {children}
      {telephone && (
        <PanneauFiche
          declencheur={panneau.declencheur}
          ouvert={panneau.ouvert}
          contexte={panneau.contexte}
          position={panneau.position}
          allerA={(p) => setPanneau((x) => ({ ...x, position: p }))}
          fermer={() => setPanneau((x) => ({ ...x, ouvert: false }))}
        />
      )}
    </Contexte.Provider>
  )
}
