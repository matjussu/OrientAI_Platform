/**
 * Ce que le site envoie au moteur : le champ `memoire` du corps de `POST /v2/answer/stream` (ordre 2026-11-14-1855, lot 4 ; CONTRAT v1.8,
 * sections 3, 3.1, 3.1 bis, 3.3, 4.1 et 4.2 ; PLAN-SITE v4, 6.1). Serveur à serveur : le navigateur ne le voit jamais.
 *
 * - Joint quand : un compte, `CLAIRIERE_MEMOIRE=on`, la 0014 jouée, et une classe de billet qui y a droit (`gratuit`, `premium`, `temoin`).
 * - Toujours `v` et `allumee` (booléen de `profils.memoire`, M-F14). Éteinte : `reprise` et `reponses` seules, rien du compte.
 * - La reprise reçoit, avant de partir, les changements de la mémoire venus d'ailleurs que cette conversation et datés après
 *   `livre_jusqu_a`, et les Oui aux boutons de cette conversation datés après (4.2, D1) ; ses propositions ne partent que si son tour est le
 *   dernier tour de la conversation (M-PR18), moins celles auxquelles l'élève a répondu.
 * - Coupe à 6 000 caractères (JSON compact, en points de code comme `len` du moteur), dans l'ordre de 3.3 ; jamais `v`, `allumee`,
 *   `liste_pleine`, `reprise` ni `reponses`.
 */
import type { PoolClient } from "pg"

import { PLAFOND } from "@/lib/storage/possibilites"

import { base } from "./base"
import { hacher } from "./compteur"
import { lireListe } from "./liste"
import { CHAMPS_LISTES, conversationAvantOubli, lireMemoire, memoireOuverte, tablesMemoire, type LigneTrace, type Memoire, type Valeur } from "./memoire"
import { RAPPELS, rappelsPourClasse } from "./rappels-dates"
import { lireRepriseVerrou, type Reprise } from "./reprises"
import { sabotage } from "./sabotage"

type Client = Pick<PoolClient, "query">

// Bornes des vecteurs (`bornes`, sha f52ad939384e) ; la fenêtre de 21 jours est supposée (CONTRAT 3.1).
export const MEMOIRE_MAX = 6_000
export const RESUMES_MAX = 5
export const LISTE_MAX = 30
export const ECHEANCES_MAX = 3
export const FENETRE_ECHEANCES_JOURS = 21
const ID_FICHE = /^(psup|psup_app|mm|univ):[A-Za-z0-9]{1,20}$/
export const CLASSES_MEMOIRE: readonly string[] = ["gratuit", "premium", "temoin"]

type Element = { valeur: Valeur; maj_le: string }
export interface Echeance {
  id: string
  date: string
  libelle: string
  source: string
}
export interface RepriseEnvoyee {
  le: string
  tour_id: string
  profil: Record<string, unknown>
  propositions: Record<string, unknown>[]
}
export interface BlocMemoire {
  v: 1
  allumee: boolean
  compte?: { classe: string; voie: string | null; classe_le: string | null }
  profil?: Record<string, Element | Element[]>
  liste?: string[]
  liste_pleine?: boolean
  resumes?: { date: string; texte: string }[]
  echeances?: Echeance[]
  reprise?: RepriseEnvoyee
  reponses?: { tour_id: string; items: { n: number; reponse: "oui" | "non" }[] }
}

/** Les caractères comme le moteur les compte (`len` de Python : points de code), sur le JSON compact. */
export const taille = (x: unknown) => [...JSON.stringify(x)].length

const jour = (iso: string) => iso.slice(0, 10)

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Les blocs, fonctions pures.

export function blocProfil(m: Memoire): Record<string, Element | Element[]> {
  const p: Record<string, Element | Element[]> = {}
  for (const [champ, v] of Object.entries(m.profil)) {
    p[champ] = "elements" in v ? v.elements.map((e) => ({ valeur: e.valeur, maj_le: jour(e.le) })) : { valeur: v.valeur, maj_le: jour(v.le) }
  }
  return p
}

/** Les 30 plus récents, hors motif retirés avant d'envoyer (M-F13 : un `forme` reçu dans `done` signalerait un défaut du site). */
export function blocListe(items: { id: string; ajoute_le: string }[]): string[] {
  return [...items]
    .filter((i) => ID_FICHE.test(i.id))
    .sort((a, b) => b.ajoute_le.localeCompare(a.ajoute_le))
    .slice(0, LISTE_MAX)
    .map((i) => i.id)
}

/**
 * La date d'une échéance quand un rappel en porte deux : l'ouverture des vœux se dit à son premier jour, le classement des vœux en
 * attente à son dernier (supposé : ce que dit le sujet du rappel). Les autres rappels n'ont qu'une date.
 */
const RANG_DE_LA_DATE: Record<string, number> = { "parcoursup-voeux-ouverture-2027": 0, "parcoursup-classement-2027": 1 }
export const SOURCE_ECHEANCES = "calendrier officiel Parcoursup 2027"

/** Au plus 3 échéances dans les 21 jours, de la plus proche à la plus lointaine, pour la classe du compte (Terminale seule, `rappels-dates.ts`). */
export function echeancesPour(classe: string | null, aujourdhui: Date): Echeance[] {
  if (!rappelsPourClasse(classe)) return []
  const debut = jour(aujourdhui.toISOString())
  const fin = jour(new Date(aujourdhui.getTime() + FENETRE_ECHEANCES_JOURS * 86_400_000).toISOString())
  return RAPPELS.map((r) => ({ id: r.id, date: r.dates[RANG_DE_LA_DATE[r.id] ?? 0].iso, libelle: r.sujet, source: SOURCE_ECHEANCES }))
    .filter((e) => e.date >= debut && e.date <= fin)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, ECHEANCES_MAX)
}

/** Une correction appliquée au profil plat de la reprise (forme du moteur : valeurs simples, listes en tableaux, `code_insee` à part). */
function corriger(profil: Record<string, unknown>, l: Pick<LigneTrace, "champ" | "type" | "valeur" | "avant">, lies?: { code_insee?: string }) {
  const liste = (CHAMPS_LISTES as string[]).includes(l.champ)
  const meme = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b) || (typeof a === "string" && typeof b === "string" && a.trim().toLocaleLowerCase("fr") === b.trim().toLocaleLowerCase("fr"))
  if (!liste) {
    if (l.type === "retrait") delete profil[l.champ]
    else profil[l.champ] = l.valeur
    if (l.champ === "commune") {
      if (l.type !== "retrait" && lies?.code_insee) profil.code_insee = lies.code_insee
      else delete profil.code_insee
    }
    return
  }
  // Un retrait du champ entier (`oublier = ["interets"]`, valeur nulle) : la liste part toute.
  if (l.type === "retrait" && l.avant == null) {
    delete profil[l.champ]
    return
  }
  const actuel = Array.isArray(profil[l.champ]) ? (profil[l.champ] as unknown[]) : []
  let suite = actuel
  if (l.type === "retrait") suite = actuel.filter((x) => !meme(x, l.avant))
  else {
    if (l.type === "modif") suite = actuel.filter((x) => !meme(x, l.avant))
    if (!suite.some((x) => meme(x, l.valeur))) suite = [...suite, l.valeur]
  }
  if (suite.length) profil[l.champ] = suite
  else delete profil[l.champ]
}

/** Une réponse aux boutons, rangée par le lot 6 dans la reprise (`reponses`) : la proposition à laquelle elle répond y est recopiée. */
export interface ReponseBouton {
  tour_id: string
  n: number
  reponse: "oui" | "non"
  le: string
  proposition: { champ: string; type: "modif" | "retrait"; valeur: unknown; lies?: { code_insee: string } }
}
const lireReponses = (r: Reprise): ReponseBouton[] => r.reponses as ReponseBouton[]

/**
 * La reprise telle qu'elle part (4.2) : la part du moteur, plus les changements d'ailleurs et les Oui datés après `livre_jusqu_a`. Sans
 * `livre_jusqu_a` (aucun envoi n'a encore dit `memoire` ou `reprise`), la borne est la réservation du tour de cette reprise : un
 * changement plus ancien était déjà dans la mémoire envoyée à ce tour (choix le plus sûr : ne pas rejouer par-dessus une correction plus
 * récente faite dans cette conversation).
 */
export function repriseAEnvoyer(r: Reprise, trace: LigneTrace[], o: { conversation: string; dernierTour: string | null; commune?: { valeur: Valeur; lies?: { code_insee?: string } } | null }): RepriseEnvoyee | null {
  if (!r.moteur) return null
  const borne = sabotage("livraison_sur_le") ? r.moteur.le : (r.livre_jusqu_a ?? r.moteur.reserve_le)
  const apres = (le: string) => new Date(le).getTime() > new Date(borne).getTime()
  const profil = structuredClone(r.moteur.profil)
  const gestes: { le: string; faire: () => void }[] = []
  for (const l of trace) {
    if (l.conversation === o.conversation || !apres(l.le)) continue
    const lies = l.champ === "commune" && o.commune && l.valeur === o.commune.valeur ? o.commune.lies : undefined
    gestes.push({ le: l.le, faire: () => corriger(profil, l, lies) })
  }
  const reponses = lireReponses(r)
  for (const x of reponses) {
    if (x.reponse !== "oui" || !apres(x.le)) continue
    gestes.push({ le: x.le, faire: () => corriger(profil, { champ: x.proposition.champ, type: x.proposition.type, valeur: x.proposition.valeur as Valeur, avant: x.proposition.type === "retrait" ? (x.proposition.valeur as Valeur) : null }, x.proposition.lies) })
  }
  for (const g of gestes.sort((a, b) => a.le.localeCompare(b.le))) g.faire()
  const dernier = sabotage("propositions_anciennes") || r.moteur.tour_id === o.dernierTour
  const repondues = new Set(reponses.filter((x) => x.tour_id === r.moteur!.tour_id).map((x) => x.n))
  return {
    le: r.moteur.le,
    tour_id: r.moteur.tour_id,
    profil,
    propositions: dernier ? r.moteur.propositions.filter((p) => !repondues.has(p.n as number)) : [],
  }
}

/** Les réponses aux boutons du dernier tour de la conversation (D2), envoyées même si la reprise est d'un tour plus ancien. */
export function reponsesAEnvoyer(r: Reprise | null, dernierTour: string | null, repriseTour: string | null): BlocMemoire["reponses"] | undefined {
  if (!r) return undefined
  const vise = sabotage("reponses_sur_reprise") ? repriseTour : dernierTour
  if (!vise) return undefined
  const items = lireReponses(r)
    .filter((x) => x.tour_id === vise)
    .slice(0, 3)
    .map((x) => ({ n: x.n, reponse: x.reponse }))
  return items.length ? { tour_id: vise, items } : undefined
}

/**
 * La coupe (3.3) : au-delà de 6 000 caractères, on retire les résumés du plus ancien au plus récent, puis les échéances de la plus lointaine
 * à la plus proche, puis la liste par la fin, puis les éléments du profil du plus ancien au plus récent, puis `compte`. Levier
 * `coupe_ordre_v12` : l'ordre de la v1.2 (résumés, liste, profil ; ni échéances ni `compte`).
 */
export function couper(b: BlocMemoire, max = MEMOIRE_MAX): BlocMemoire {
  const x: BlocMemoire = structuredClone(b)
  const trop = () => taille(x) > max
  const vider = (cle: keyof BlocMemoire) => {
    const v = x[cle]
    if (Array.isArray(v) && v.length === 0 && cle !== "liste") delete x[cle]
  }
  const etapes: (() => boolean)[] = [
    () => (x.resumes?.length ? (x.resumes.pop(), vider("resumes"), true) : false),
    ...(sabotage("coupe_ordre_v12") ? [] : [() => (x.echeances?.length ? (x.echeances.pop(), vider("echeances"), true) : false)]),
    () => (x.liste?.length ? (x.liste.pop(), true) : false),
    () => retirerLePlusAncien(x),
    ...(sabotage("coupe_ordre_v12") ? [] : [() => (x.compte ? (delete x.compte, true) : false)]),
  ]
  for (const etape of etapes) {
    while (trop() && etape()) {}
  }
  return x
}

function retirerLePlusAncien(x: BlocMemoire): boolean {
  if (!x.profil) return false
  let vise: { champ: string; i: number | null; maj: string } | null = null
  for (const [champ, v] of Object.entries(x.profil)) {
    const elements = Array.isArray(v) ? v.map((e, i) => ({ i, maj: e.maj_le })) : [{ i: null, maj: v.maj_le }]
    for (const e of elements) if (!vise || e.maj < vise.maj) vise = { champ, i: e.i, maj: e.maj }
  }
  if (!vise) return false
  const v = x.profil[vise.champ]
  if (Array.isArray(v) && vise.i !== null) {
    v.splice(vise.i, 1)
    if (!v.length) delete x.profil[vise.champ]
  } else delete x.profil[vise.champ]
  if (!Object.keys(x.profil).length) delete x.profil
  return true
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// La composition, contre la base.

/** Le dernier tour de la conversation (M-PR18) : le plus récent par `cree_le` qui n'est pas `rendu`, celui qu'on réserve exclu. */
async function dernierTour(c: Client, compteId: string, conversation: string, tourEnCours: string): Promise<string | null> {
  const { rows } = await c.query<{ tour_id: string }>(
    "SELECT tour_id FROM tours WHERE compte_id = $1 AND conversation_hache = $2 AND etat <> 'rendu' AND tour_id <> $3 ORDER BY cree_le DESC LIMIT 1",
    [compteId, conversation, tourEnCours],
  )
  return rows[0]?.tour_id ?? null
}

export async function composerMemoire(c: Client, o: { compteId: string; conversation: string; tourEnCours: string; maintenant?: Date }): Promise<BlocMemoire> {
  const maintenant = o.maintenant ?? new Date()
  const { rows } = await c.query<{ memoire: boolean; classe: string | null; voie: string | null; classe_le: Date | null }>(
    "SELECT memoire, classe, voie, classe_le FROM profils WHERE compte_id = $1",
    [o.compteId],
  )
  const p = rows[0]
  const allumee = p?.memoire ?? true
  const dernier = await dernierTour(c, o.compteId, o.conversation, o.tourEnCours)
  // Une conversation d'avant l'oubli n'a plus de reprise (elles sont vidées à l'oubli et jamais plus rangées, 3.1 bis) : rien à lire.
  const r = (await conversationAvantOubli(c, o.compteId, o.conversation)) ? null : await lireRepriseVerrou(c, o.compteId, o.conversation)
  const m = allumee ? await lireMemoire(o.compteId, c) : null
  // Le code INSEE d'une commune corrigée ailleurs : celui que la mémoire garde avec elle (la trace ne le porte pas).
  const c0 = m?.profil.commune
  const commune = c0 && !("elements" in c0) ? { valeur: c0.valeur, lies: c0.lies } : null
  // Éteinte, la mémoire du compte est vide (Éteindre l'efface) : seule la reprise reçoit les Oui de ses boutons.
  const reprise = r ? repriseAEnvoyer(r, m?.trace ?? [], { conversation: o.conversation, dernierTour: dernier, commune }) : null
  const reponses = reponsesAEnvoyer(r, dernier, r?.moteur?.tour_id ?? null)
  const fixe = { ...(reprise ? { reprise } : {}), ...(reponses ? { reponses } : {}) }
  if (!allumee) return { v: 1, ...(sabotage("allumee_omise") ? {} : { allumee: false }), ...fixe } as BlocMemoire

  const liste = await lireListe(o.compteId, c)
  const bloc: BlocMemoire = {
    v: 1,
    allumee: true,
    ...(p?.classe ? { compte: { classe: p.classe, voie: p.voie, classe_le: p.classe_le ? jour(p.classe_le.toISOString()) : null } } : {}),
    profil: blocProfil(m!),
    liste: blocListe(liste.items),
    liste_pleine: liste.items.length >= PLAFOND,
    resumes: m!.resumes
      .filter((x) => x.conversation !== o.conversation)
      .sort((a, b) => b.le.localeCompare(a.le))
      .slice(0, RESUMES_MAX)
      .map((x) => ({ date: jour(x.le), texte: x.texte })),
    echeances: echeancesPour(p?.classe ?? null, maintenant),
    ...fixe,
  }
  return couper(bloc)
}

/**
 * L'entrée de la route de la question (`route.ts`, corps de `/v2/answer/stream`). `null` : rien à joindre (pas de compte, variable absente,
 * 0014 manquante, classe sans droit). Une panne ici ne bloque jamais la question : le tour part sans mémoire, et l'erreur se journalise
 * sans contenu. `premiere` : première question de cette conversation, qui déclenche le résumé d'une autre (PLAN-SITE 8).
 */
export async function memoireDuTour(o: { compteId: string | null | undefined; classe: string; conversationId: string; tourId: string }): Promise<{ bloc: BlocMemoire; premiere: boolean } | null> {
  if (!o.compteId || !CLASSES_MEMOIRE.includes(o.classe) || !memoireOuverte()) return null
  try {
    const c = base()
    if (!(await tablesMemoire(c))) return null
    const conversation = hacher(o.conversationId)
    const bloc = await composerMemoire(c, { compteId: o.compteId, conversation, tourEnCours: o.tourId })
    return { bloc, premiere: (await dernierTour(c, o.compteId, conversation, o.tourId)) === null }
  } catch (e) {
    console.error(JSON.stringify({ level: "error", route: "memoire-envoi", erreur: (e as Error).name, message: (e as Error).message.slice(0, 120) }))
    return null
  }
}
