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

import { annoncer, AvisClairiere } from "@/components/clairiere/avis"
import { chargerFiches } from "@/lib/api/fiches"
import { envoyerGesteListe, importerListe, lireListeCompte, type GesteNavigateur, type ReponseListe } from "@/lib/comptes/liste-navigateur"
import { CLE_LISTE_A_REPRENDRE, ecouterListe, listeReprise, type EtatListe } from "@/lib/comptes/synchro"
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
  /** Ma liste vit sur le compte (lot 2 de la mémoire) : elle suit l'élève d'un appareil à l'autre et reste à la déconnexion. */
  listeCompte: boolean
  /** Relit Ma liste sur le compte (après un tour où Claire a ajouté ou retiré une formation, lot 6) ; sans effet si la liste est locale. */
  relireDuCompte: () => Promise<void>
  /** Formations que cet appareil avait sans compte, en attente du oui de l'élève (QS-8) ; 0 : aucune question. */
  aReprendre: number
  repondreReprise: (oui: boolean) => Promise<void>
}

const Contexte = createContext<PossibilitesContexte | null>(null)

/** `null` hors du fournisseur : les blocs du lot B restent alors tels quels (nom en lien officiel, sans signet). */
/**
 * La question de la reprise (QS-8), ton d'entreprise (ordre 2026-11-15-1330, Matteo 15470) : « {n} formations sont enregistrées sur cet
 * appareil. Les ajouter à votre liste ? » ; au singulier, l'accord suit (« 1 formation est enregistrée… L'ajouter… »).
 */
export const questionReprise = (n: number) =>
  n === 1 ? "1 formation est enregistrée sur cet appareil. L'ajouter à votre liste ?" : `${n} formations sont enregistrées sur cet appareil. Les ajouter à votre liste ?`

export function usePossibilites(): PossibilitesContexte | null {
  return useContext(Contexte)
}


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
  const [listeCompte, setListeCompte] = useState(false)
  const listeCompteRef = useRef(false)
  const [aReprendre, setAReprendre] = useState(0)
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
      annoncer({ ton: "info", texte: "Sauvegarde limitée à cette visite : votre navigateur bloque le stockage." })
    }
  }, [])

  /** Le serveur fait foi pour un compte : sa réponse remplace la copie de l'appareil. Une panne laisse la copie telle quelle. */
  // Liste pleine, ton d'entreprise (ordre 2026-11-15-1330, Matteo 15470) : la formation refusée nommée quand le geste la porte.
  const appliquerReponse = useCallback(
    (r: ReponseListe, nom?: string) => {
      if (!r) return
      enregistrer(r.liste)
      if (r.pleine) annoncer({ ton: "info", texte: `Votre liste a atteint ${PLAFOND} formations.${nom ? ` Impossible d'ajouter ${nom}.` : ""}` })
    },
    [enregistrer],
  )
  const envoyer = useCallback(
    (g: GesteNavigateur) => {
      if (listeCompteRef.current) void envoyerGesteListe(g).then((r) => appliquerReponse(r, g.geste === "ajouter" ? g.instantane.nom : undefined))
    },
    [appliquerReponse],
  )

  // Ma liste sur le compte (synchro.ts, `ecouterListe`) : lue au serveur, la liste de l'appareil reprise en silence ou après la question.
  useEffect(() => {
    const lirePendante = (marque: string): Item[] => {
      try {
        const p = JSON.parse(window.localStorage.getItem(CLE_LISTE_A_REPRENDRE) ?? "null") as { marque?: string; items?: Item[] } | null
        return p?.marque === marque && Array.isArray(p.items) ? p.items : []
      } catch {
        return []
      }
    }
    const suivre = async (e: EtatListe) => {
      if (!e.liste_compte || !e.marque) return
      const serveur = await lireListeCompte()
      if (!serveur) return
      const marque = e.marque
      const local = lire(stockageNavigateur()).donnees.items
      let r: ReponseListe = serveur
      if (e.reprise === "silencieuse" && local.length) r = (await importerListe(local)) ?? serveur
      if (e.reprise === "question") {
        const sur = new Set(serveur.liste.items.map((i) => i.id))
        const absents = local.filter((i) => !sur.has(i.id))
        if (absents.length) {
          try {
            window.localStorage.setItem(CLE_LISTE_A_REPRENDRE, JSON.stringify({ marque, items: absents }))
          } catch {}
        }
      }
      if (e.reprise) listeReprise(marque)
      listeCompteRef.current = true
      setListeCompte(true)
      appliquerReponse(r)
      const pendante = lirePendante(marque)
      setAReprendre(pendante.length)
      // Sur Mes possibilités, la question est déjà dans la page (bloc « Reprise », avec « Ignorer ») : pas de toast en double (vérif du 15/11).
      if (pendante.length && e.reprise === "question" && !window.location.pathname.startsWith("/mes-possibilites")) {
        annoncer({
          texte: questionReprise(pendante.length),
          action: { libelle: "Ajouter", faire: () => void repondre(true) },
        })
      }
    }
    const repondre = async (oui: boolean) => {
      let pendante: Item[] = []
      try {
        pendante = (JSON.parse(window.localStorage.getItem(CLE_LISTE_A_REPRENDRE) ?? "null") as { items?: Item[] } | null)?.items ?? []
      } catch {}
      if (oui && pendante.length) {
        const r = await importerListe(pendante)
        if (!r) return annoncer({ ton: "info", texte: "Cela n'a pas marché. Réessayez." })
        appliquerReponse(r)
      }
      try {
        window.localStorage.removeItem(CLE_LISTE_A_REPRENDRE)
      } catch {}
      setAReprendre(0)
    }
    repondreRef.current = repondre
    return ecouterListe((e) => void suivre(e))
  }, [appliquerReponse])
  const relireDuCompte = useCallback(async () => {
    if (!listeCompteRef.current) return
    const r = await lireListeCompte()
    if (r) appliquerReponse(r)
  }, [appliquerReponse])
  const repondreRef = useRef<(oui: boolean) => Promise<void>>(async () => {})
  const repondreReprise = useCallback((oui: boolean) => repondreRef.current(oui), [])

  const estEnregistree = useCallback((id: string) => contient(donnees, id), [donnees])

  const basculer = useCallback(
    (id: string, instantane: Instantane) => {
      const avant = donneesRef.current
      const rang = avant.items.findIndex((i) => i.id === id)
      const suivantes = basculerItem(avant, id, instantane, new Date().toISOString())
      if (!suivantes) {
        annoncer({ ton: "info", texte: `Vous avez déjà sauvegardé ${PLAFOND} formations : retirez-en une pour en ajouter une autre.` })
        return
      }
      enregistrer(suivantes)
      if (rang >= 0) {
        const retire = avant.items[rang]
        envoyer({ geste: "retirer", id })
        annoncer({
          texte: "Retirée de Mes possibilités.",
          action: {
            libelle: "Annuler",
            faire: () => {
              enregistrer(remettre(donneesRef.current, retire, rang))
              envoyer({ geste: "remettre", item: retire, rang })
            },
          },
        })
      } else {
        envoyer({ geste: "ajouter", id, instantane })
        annoncer({ texte: "Ajoutée à Mes possibilités.", action: { libelle: "Voir", faire: () => router.push("/mes-possibilites") } })
      }
    },
    [enregistrer, envoyer, router],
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
        const suivantes = rafraichirItems(donneesRef.current, r.fiches, r.inconnus, new Date().toISOString())
        enregistrer(suivantes)
        const touches = suivantes.items.filter((i) => r.fiches.has(i.id) || r.inconnus.has(i.id))
        envoyer({ geste: "rafraichir", items: touches.map((i) => ({ id: i.id, instantane: i.instantane, maj_le: i.maj_le, ...(i.disparue_le ? { disparue_le: i.disparue_le } : {}) })) })
      }
    },
    [enregistrer, envoyer, majFiches],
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
      envoyer({ geste: "retirer", id })
      return { item: avant.items[rang], rang }
    },
    [enregistrer, envoyer],
  )

  const remettreItem = useCallback(
    (item: Item, rang: number) => {
      enregistrer(remettre(donneesRef.current, item, rang))
      envoyer({ geste: "remettre", item, rang })
    },
    [enregistrer, envoyer],
  )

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
    () => ({ donnees, etat, pret, estEnregistree, basculer, retirer, remettre: remettreItem, ouvrir, fiche, rafraichirEnregistrees, ficheOuverte, fermerFiche, listeCompte, relireDuCompte, aReprendre, repondreReprise }),
    [donnees, etat, pret, estEnregistree, basculer, retirer, remettreItem, ouvrir, fiche, rafraichirEnregistrees, ficheOuverte, fermerFiche, listeCompte, relireDuCompte, aReprendre, repondreReprise],
  )

  // La fiche est posée par la vue qui l'accueille (HoteFiche), à l'ordinateur comme au téléphone.
  return (
    <Contexte.Provider value={valeur}>
      {children}
      <AvisClairiere />
    </Contexte.Provider>
  )
}
