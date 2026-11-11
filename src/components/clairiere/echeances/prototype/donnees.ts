"use client"

import { useCallback, useEffect, useState, useSyncExternalStore } from "react"

import { useCompletions } from "@/contexts/completions-context"
import { useDroits } from "@/contexts/droits-context"
import { jourIso } from "@/lib/clairiere/dates"
import { campagneDe, type Campagne } from "@/lib/clairiere/echeances-classe"
import { ETAPES, FILTRES, FRISE, prochaineEtape, type Demarche, type Etape, type Tete } from "@/lib/clairiere/echeances"
import { joursEntre } from "@/lib/clairiere/echelle"

import { useCoquille } from "../../Coquille"

/**
 * PROTOTYPE, à jeter (ordre 2026-11-11-0051). État commun aux trois directions de la page Échéances. Mêmes données
 * que la page de main (ETAPES, FRISE, TEXTES de src/lib/clairiere/echeances.ts), même enregistrement des étapes
 * faites (useCompletions), même règle de la prochaine étape (prochaineEtape). Ce module n'ajoute que des calculs sur
 * ces dates : le statut d'une étape au jour donné et le nombre de jours qui la séparent d'une date.
 *
 * Deux seuils de dessin, non mesurés, à trancher par Matteo :
 * - URGENT_JOURS (14) : une étape ouverte dont le dernier jour est à 14 jours ou moins est urgente. Même valeur que
 *   le soleil levé de la frise de l'accueil (SOLEIL_LEVE_JOURS, echelle.ts).
 * - BIENTOT_JOURS (30) : une étape pas encore ouverte qui ouvre dans 30 jours ou moins est « bientôt », au-delà
 *   « plus tard ».
 *
 * Réglages du prototype seul (aucun effet hors de la route /prototypes/echeances) : ?jour=AAAA-MM-JJ remplace la
 * date du jour, ?classe=terminale (ou seconde, licence2...) remplace la classe du compte.
 */
export const URGENT_JOURS = 14
export const BIENTOT_JOURS = 30

export type Statut = "faite" | "ouverte" | "a-venir" | "passee"

export interface Item {
  etape: Etape
  statut: Statut
  /** Jours jusqu'au dernier jour (fin). */
  avantFin: number
  /** Jours jusqu'à l'ouverture affichable, ou null si l'ouverture n'a pas de source officielle ou est passée. */
  avantOuverture: number | null
  urgente: boolean
  /** Pas encore ouverte et à plus de BIENTOT_JOURS : rien à faire avant longtemps. */
  lointaine: boolean
  faiteLe: string | null
}

const EVT = "prototype-echeances"
export const ecouterUrl = (rappel: () => void) => {
  window.addEventListener(EVT, rappel)
  return () => window.removeEventListener(EVT, rappel)
}
export const signalerUrl = () => window.dispatchEvent(new Event(EVT))
const param = (n: string) => () => new URLSearchParams(window.location.search).get(n)
const lireJour = param("jour")
const lireClasse = param("classe")
const rien = () => null

export function statutDe(e: Etape, jour: string, faite: boolean): Statut {
  if (faite) return "faite"
  if (e.fin < jour) return "passee"
  return e.ouverture <= jour ? "ouverte" : "a-venir"
}

export function itemDe(e: Etape, jour: string, faiteLe: string | null): Item {
  const statut = statutDe(e, jour, faiteLe !== null)
  const avantFin = joursEntre(jour, e.fin)
  const avantOuverture = !e.ouvertureRangSeul && e.ouverture > jour ? joursEntre(jour, e.ouverture) : null
  // Une étape sans ouverture officielle se range à son rang (comme prochaineEtape) mais ne dit jamais « ouvre le ».
  const ouvreDans = e.ouverture > jour ? joursEntre(jour, e.ouverture) : 0
  return {
    etape: e,
    statut,
    avantFin,
    avantOuverture,
    urgente: statut === "ouverte" && avantFin <= URGENT_JOURS,
    lointaine: statut === "a-venir" && ouvreDans > BIENTOT_JOURS,
    faiteLe,
  }
}

/** Compte à rebours, calculé sur les dates de la page ; aucune date ajoutée. */
export function rebours(it: Item): string | null {
  if (it.statut === "ouverte") {
    if (it.avantFin === 0) return "Dernier jour aujourd'hui"
    if (it.avantFin === 1) return "Dernier jour demain"
    return it.urgente ? `Plus que ${it.avantFin} jours` : `Encore ${it.avantFin} jours`
  }
  if (it.statut === "a-venir" && it.avantOuverture !== null) return it.avantOuverture === 1 ? "Ouvre demain" : `Ouvre dans ${it.avantOuverture} jours`
  return null
}

export function usePrototype() {
  const { aujourdhui } = useCoquille()
  const { moi } = useDroits()
  const { completions, hydrated, markCompleted, markUncompleted } = useCompletions()
  const jourUrl = useSyncExternalStore(ecouterUrl, lireJour, rien)
  const classeUrl = useSyncExternalStore(ecouterUrl, lireClasse, rien)
  const jour = jourUrl && /^\d{4}-\d{2}-\d{2}$/.test(jourUrl) ? jourUrl : jourIso(aujourdhui)
  const classe = classeUrl ?? moi?.classe ?? null
  const campagne: Campagne | null = campagneDe(classe)
  const [filtres, setFiltres] = useState<Record<Demarche, boolean>>(() => Object.fromEntries(FILTRES.map((f) => [f.cle, f.presse])) as Record<Demarche, boolean>)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 8000)
    return () => clearTimeout(t)
  }, [toast])

  // Comme main : tout ce qui dépend du jour ou des étapes faites attend le client.
  const tous = hydrated ? ETAPES.map((e) => itemDe(e, jour, completions[e.id]?.completedAt ?? null)) : []
  const visibles = tous.filter((i) => filtres[i.etape.demarche])
  const aFaire = visibles.filter((i) => i.statut !== "faite").map((i) => i.etape)
  const tete: Tete | null = prochaineEtape(aFaire, jour)

  const faire = useCallback(
    (id: string) => {
      markCompleted(id)
      setToast(id)
    },
    [markCompleted],
  )
  const annuler = useCallback(() => {
    if (toast) markUncompleted(toast)
    setToast(null)
  }, [toast, markUncompleted])

  return {
    pret: hydrated,
    jour,
    campagne,
    filtres,
    basculer: (d: Demarche) => setFiltres((f) => ({ ...f, [d]: !f[d] })),
    tous,
    visibles,
    tete,
    faire,
    refaire: markUncompleted,
    toast,
    annuler,
  }
}

export type Proto = ReturnType<typeof usePrototype>

/** Tri par date de dernier jour, puis ordre de la page. */
export const parFin = (a: Item, b: Item) => a.etape.fin.localeCompare(b.etape.fin) || ETAPES.indexOf(a.etape) - ETAPES.indexOf(b.etape)
/** Tri des étapes faites, la plus récente d'abord (« Déjà fait » de main). */
export const parFaiteLe = (a: Item, b: Item) => (b.faiteLe ?? "").localeCompare(a.faiteLe ?? "")

// ---------- Axe du temps commun aux frises des trois directions ----------

/** Dernier jour représenté : la fin de septembre de l'année de la démo (dernier mois de FRISE). */
export const FIN_AXE = "2027-09-30"
/** Premier jour de la frise de main (décembre 2026). */
export const DEBUT_ANNEE = "2026-12-01"

export interface Axe {
  debut: string
  fin: string
  total: number
  /** Place d'une date, de 0 (début) à 1 (fin), bornée. */
  x: (iso: string, finDuJour?: boolean) => number
  /** Mois de l'axe : premier jour visible, place de début et de fin, libellé court. */
  mois: { iso: string; g: number; d: number; court: string; long: string; annee: number; m: number }[]
}

const MOIS_COURT = ["janv.", "févr.", "mars", "avril", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."]
const MOIS_LONG = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]
export const nomMois = (m: number) => MOIS_LONG[m - 1]

export function axe(debut: string, fin = FIN_AXE): Axe {
  const total = joursEntre(debut, fin) + 1
  const x = (iso: string, finDuJour = false) => Math.min(1, Math.max(0, (joursEntre(debut, iso) + (finDuJour ? 1 : 0)) / total))
  const mois: Axe["mois"] = []
  const [a0, m0] = debut.split("-").map(Number)
  for (let k = 0; ; k++) {
    const d = new Date(Date.UTC(a0, m0 - 1 + k, 1))
    const premier = d.toISOString().slice(0, 10)
    if (premier > fin) break
    const suivant = new Date(Date.UTC(a0, m0 + k, 1)).toISOString().slice(0, 10)
    const g = x(premier < debut ? debut : premier)
    const dd = x(suivant)
    mois.push({ iso: premier < debut ? debut : premier, g, d: suivant > fin ? 1 : dd, court: MOIS_COURT[d.getUTCMonth()], long: MOIS_LONG[d.getUTCMonth()], annee: d.getUTCFullYear(), m: d.getUTCMonth() + 1 })
  }
  return { debut, fin, total, x, mois }
}

/** Barres de la frise de main (FRISE), par démarche. Aucune barre ajoutée. */
export const BARRES = FRISE.pistes.flatMap((p) => p.barres)
