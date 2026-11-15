/**
 * Synchronisation côté navigateur (docs/comptes/CONTRACT.md, 7.2 ; étude du 03/11, 7.1). Le navigateur écrit à la fin du tour, avec des essais répétés. Il ne décide de rien : le serveur refuse
 * une conversation sensible, et la fait patienter tant que l'avis du moteur n'est pas arrivé. Une conversation refusée reste sur l'appareil, sans rien dire à l'écran (décision de Matteo, 14272).
 *
 * Sans compte : aucun appel. Panne de la lecture ou de l'écriture : rien ne bloque l'élève, l'appareil garde tout.
 */
import { effacerTout } from "@/lib/clairiere/effacement"
import { plafonner, type StoredConversation, type StoredHistory } from "@/lib/storage/conversations"

import { sabotage } from "./sabotage"

export const CLE_MARQUE = "orientai_compte_marque_v1"
export const CLE_LOCALES = "orientai_conversations_locales_v1"
/**
 * Effacements pas encore reçus par le serveur : `fusionner` ferait sinon revenir la conversation à la page suivante. `*` : tout effacer.
 * Rangés par compte, sous sa marque opaque : un `*` en attente, rejoué sur le compte suivant de l'appareil, effacerait les conversations d'un autre élève. Survit à la déconnexion (`CLES_SURVIVANTES`).
 */
export const CLE_EFFACEMENTS = "orientai_effacements_en_attente_v1"
/** Un réglage de l'appareil, pas une donnée du compte : quelqu'un qui lit en police adaptée n'a rien demandé d'autre que de garder son réglage. */
const CLE_ACCESSIBILITE = "orientai_a11y_prefs_v1"
const LOT = 10
/** La liste d'un appareil sans marque, en attente du oui de l'élève (QS-8) : `{ marque, items }`. Partie à la déconnexion comme le reste. */
export const CLE_LISTE_A_REPRENDRE = "orientai_liste_a_reprendre_v1"
/** La marque du compte dont cet appareil a déjà repris la liste : la reprise ne se refait pas à chaque page. */
export const CLE_LISTE_SYNCHRO = "orientai_liste_synchro_v1"
export const ESSAIS_ATTENTE_MS = [2_000, 5_000, 15_000, 30_000, 60_000]

type Lecture = (c: string) => string | null
const lire: Lecture = (c) => {
  try {
    return window.localStorage.getItem(c)
  } catch {
    return null
  }
}
const poser = (c: string, v: string) => {
  try {
    window.localStorage.setItem(c, v)
  } catch {}
}

const locales = (): Set<string> => {
  try {
    return new Set(JSON.parse(lire(CLE_LOCALES) ?? "[]") as string[])
  } catch {
    return new Set()
  }
}
const marquerLocale = (id: string) => {
  const s = locales()
  s.add(id)
  poser(CLE_LOCALES, JSON.stringify([...s]))
}

/**
 * La session d'un compte est morte sans déconnexion : ce qu'il a laissé s'efface, détresse comprise (décision 14331 de Matteo). Une conversation synchronisée revient du serveur à son retour, une locale est perdue.
 * Les effacements en attente restent (`CLES_SURVIVANTES`) : des identifiants sous une marque opaque, aucun texte, qui ne partent que sur ce compte, avant toute relecture.
 */
function effacerLAppareil(): void {
  const accessibilite = lire(CLE_ACCESSIBILITE)
  effacerTout()
  if (accessibilite !== null) poser(CLE_ACCESSIBILITE, accessibilite)
}

let connecte = false
const envoyes = new Map<string, string>()

/** Le compte auquel le navigateur parle, connu après `arrivee`. */
let marqueCourante: string | null = null
const proprietaire = () => marqueCourante ?? lire(CLE_MARQUE)

type File = Record<string, string[]>
const lireFile = (): File => {
  try {
    const v = JSON.parse(lire(CLE_EFFACEMENTS) ?? "{}") as unknown
    return v && typeof v === "object" && !Array.isArray(v) ? (v as File) : {}
  } catch {
    return {}
  }
}
const ecrireFile = (f: File) => {
  for (const m of Object.keys(f)) if (!f[m].length) delete f[m]
  if (Object.keys(f).length) return poser(CLE_EFFACEMENTS, JSON.stringify(f))
  try {
    window.localStorage.removeItem(CLE_EFFACEMENTS)
  } catch {}
}

/**
 * Rejoue ce qui attend pour ce compte. Rend vrai si plus rien n'attend. La file se relit après chaque appel : un effacement demandé pendant l'attente réseau ne doit pas être écrasé par la liste d'avant.
 */
async function viderEffacements(marque: string, fetchImpl: typeof fetch): Promise<boolean> {
  for (const id of lireFile()[marque] ?? []) {
    try {
      const r = await fetchImpl(id === "*" ? "/api/v1/conversations" : `/api/v1/conversations/${encodeURIComponent(id)}`, { method: "DELETE" })
      if (!r.ok) continue
      const f = lireFile()
      f[marque] = (f[marque] ?? []).filter((x) => x !== id)
      ecrireFile(f)
    } catch {
      // Réseau coupé : la prochaine page rejoue.
    }
  }
  return !(lireFile()[marque] ?? []).length
}

/**
 * L'élève efface une conversation, ou toutes (`*`). L'effacement local ne suffisait pas : elle restait en base, et revenait à la page suivante (revue du 05/11).
 * Session expirée ou serveur pas encore lu : la marque de l'appareil dit à qui elle était, et l'effacement attend ce compte. Sans marque, rien n'est jamais monté d'ici.
 */
export function effacerSurLeServeur(id: string | "*", fetchImpl: typeof fetch = fetch): void {
  const marque = proprietaire()
  if (!marque) return
  if (id === "*") envoyes.clear()
  else envoyes.delete(id)
  const f = lireFile()
  f[marque] = [...new Set([...(f[marque] ?? []), id])]
  ecrireFile(f)
  if (connecte && marque === marqueCourante) void viderEffacements(marque, fetchImpl)
}

/** Avant de fermer la session : après, le serveur ne prendra plus rien. Ce qui échoue reste dans la file, et attend le retour de ce compte. */
export async function viderAvantDeconnexion(fetchImpl: typeof fetch = fetch): Promise<boolean> {
  const marque = proprietaire()
  return marque ? viderEffacements(marque, fetchImpl) : true
}

/** Le compte est supprimé : plus rien à effacer pour lui, et rien ne doit rester sur l'appareil. À appeler avant d'effacer l'appareil, qui retire la marque. */
export function oublierEffacementsDuCompte(): void {
  const marque = proprietaire()
  if (!marque) return
  const f = lireFile()
  delete f[marque]
  ecrireFile(f)
}

export interface ArriveeOptions {
  fetchImpl?: typeof fetch
}

export async function envoyerConversation(c: StoredConversation, fetchImpl: typeof fetch = fetch, attendre: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms))): Promise<"ok" | "locale" | "abandon"> {
  for (let i = 0; ; i++) {
    let statut: number
    try {
      statut = (await fetchImpl(`/api/v1/conversations/${encodeURIComponent(c.id)}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ donnees: c, modifie_le: c.updatedAt }),
      })).status
    } catch {
      statut = 0
    }
    if (statut === 200) return "ok"
    // 409 : sensible. 410 : effacée depuis un autre appareil. Dans les deux cas elle n'ira plus au serveur.
    if (statut === 409 || statut === 410) {
      marquerLocale(c.id)
      return "locale"
    }
    if ((statut !== 423 && statut !== 0 && statut < 500) || i >= ESSAIS_ATTENTE_MS.length) return "abandon"
    await attendre(ESSAIS_ATTENTE_MS[i])
  }
}

/** Fin de tour : la dernière réponse est arrivée. Une question en attente de réponse n'est pas envoyée, pour ne rien écrire à moitié. */
export function aEnvoyer(conversations: StoredConversation[]): StoredConversation[] {
  const exclues = locales()
  return conversations.filter((c) => {
    if (exclues.has(c.id) || envoyes.get(c.id) === c.updatedAt) return false
    return c.messages.at(-1)?.role === "assistant"
  })
}

export function envoyerChangements(conversations: StoredConversation[], fetchImpl: typeof fetch = fetch): void {
  if (!connecte) return
  for (const c of aEnvoyer(conversations)) {
    envoyes.set(c.id, c.updatedAt)
    void envoyerConversation(c, fetchImpl).then((r) => {
      if (r === "abandon") envoyes.delete(c.id)
    })
  }
}

/** Dernier écrit gagnant, sur le titre et les messages. Une conversation restée locale n'est jamais remplacée, ni retirée au plafond. */
export function fusionner(local: StoredConversation[], serveur: StoredConversation[], garder: ReadonlySet<string> = locales()): StoredConversation[] {
  const parId = new Map(local.map((c) => [c.id, c]))
  for (const c of serveur) {
    const l = parId.get(c.id)
    if (!l || l.updatedAt < c.updatedAt) parId.set(c.id, c)
  }
  // Plafonnée comme le reste : 50 sur l'ordinateur et 10 du téléphone en faisaient 60, que le chargement suivant jetait en entier (casse 2, break-ui du 11/11).
  return sabotage("fusion_sans_plafond") ? [...parId.values()] : plafonner([...parId.values()], garder)
}

/** Les conversations que le serveur n'aura jamais : elles passent devant au plafond (`plafonner`). */
export const idsLocales = (): ReadonlySet<string> => locales()

/**
 * À chaque page, et après une connexion : lit l'état, importe une fois, relit le serveur.
 *
 * L'appareil porte la marque d'un compte qui n'est plus celui qui parle (session expirée à 30 jours, compte supprimé ailleurs) : ce qu'il a laissé s'efface (`effacerLAppareil`), puis la page recharge pour que chaque contexte relise un stockage vide.
 * Laisser ces conversations en les marquant locales les mettait dans la barre du compte suivant (recette du 05/11), et devant tout visiteur du navigateur. Il reste un instant, entre la lecture du stockage et la réponse de `/moi`, où elles s'affichent au premier chargement.
 * Une panne de `/moi` n'efface rien : elle ne dit pas qui parle, et le serveur n'y répond pas 200 (mesuré dans `l3.test.ts`, base injoignable).
 */
export async function arrivee(
  conversations: StoredConversation[],
  poserHistorique: (f: (h: StoredHistory) => StoredHistory) => void,
  fetchImpl: typeof fetch = fetch,
  recharger: () => void = () => window.location.reload(),
): Promise<void> {
  try {
    const reponse = await fetchImpl("/api/v1/moi", { cache: "no-store" })
    const moi = (await reponse.json()) as { connecte?: boolean; appareil_marque?: string | null; onboarding?: string | null; liste_compte?: boolean }
    connecte = Boolean(moi.connecte)
    marqueCourante = moi.connecte ? (moi.appareil_marque ?? null) : null
    const marque = lire(CLE_MARQUE)
    if (marque !== null && reponse.ok && (moi.connecte === false || (moi.appareil_marque && moi.appareil_marque !== marque))) {
      // Rien ne part plus d'ici avant le rechargement : la mémoire de la page tient encore ces conversations.
      connecte = false
      marqueCourante = null
      effacerLAppareil()
      // Marque restée, stockage en panne : recharger ne changerait rien, et recommencerait.
      if (lire(CLE_MARQUE) === null) recharger()
      return
    }
    if (!moi.connecte || !moi.appareil_marque) return annoncerListe({ liste_compte: false, reprise: null, marque: null })
    // Avant la relecture : un effacement qui n'est pas passé reviendrait par `fusionner`. S'il échoue encore, on ne relit pas. Seulement ceux de ce compte.
    if (!(await viderEffacements(moi.appareil_marque, fetchImpl))) return
    if (marque === null) {
      const exclues = locales()
      const liste = conversations.filter((c) => !exclues.has(c.id))
      for (let i = 0; i < liste.length; i += LOT) {
        const r = await fetchImpl("/api/v1/conversations/import", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ conversations: liste.slice(i, i + LOT) }) })
        if (!r.ok) return
        for (const id of ((await r.json()) as { exclues?: string[] }).exclues ?? []) marquerLocale(id)
      }
    }
    poser(CLE_MARQUE, moi.appareil_marque)
    const reprise = !moi.liste_compte ? null : marque === null ? "question" : lire(CLE_LISTE_SYNCHRO) !== moi.appareil_marque ? "silencieuse" : null
    annoncerListe({ liste_compte: Boolean(moi.liste_compte), reprise, marque: moi.appareil_marque })
    const { conversations: serveur } = (await (await fetchImpl("/api/v1/conversations", { cache: "no-store" })).json()) as { conversations?: StoredConversation[] }
    if (serveur?.length) {
      for (const c of serveur) envoyes.set(c.id, c.updatedAt)
      poserHistorique((h) => ({ ...h, conversations: fusionner(h.conversations, serveur) }))
    }
  } catch {
    // Panne : l'appareil garde tout, et le serveur tranche à la prochaine question.
  }
}

/**
 * Ma liste sur le compte (lot 2 de la mémoire ; PLAN-SITE 3). `/moi` dit si elle y vit (`liste_compte`) ; le fournisseur de Mes possibilités
 * s'abonne ici, et fait lui-même les appels. La reprise de ce que l'appareil a :
 * - `question` : premier passage de ce compte sur un appareil sans marque. La liste a été faite sans compte : l'élève dit oui avant (QS-8) ;
 * - `silencieuse` : appareil déjà marqué par **ce** compte, jamais repris (marqué avant que la liste passe sur le compte). Sa liste a été faite
 *   connecté, c'est la sienne ; sans elle, la liste vide du serveur l'écraserait ;
 * - `null` : déjà repris, ou liste locale seulement.
 * Un appareil marqué par un autre compte ne reprend jamais rien : il est vidé avant (`effacerLAppareil`), témoin dans `liste-navigateur.test.ts`.
 */
export type EtatListe = { liste_compte: boolean; reprise: "question" | "silencieuse" | null; marque: string | null }
let etatListe: EtatListe | null = null
const abonnesListe = new Set<(e: EtatListe) => void>()
export function ecouterListe(f: (e: EtatListe) => void): () => void {
  abonnesListe.add(f)
  if (etatListe) f(etatListe)
  return () => abonnesListe.delete(f)
}
function annoncerListe(e: EtatListe) {
  etatListe = e
  for (const f of abonnesListe) f(e)
}
/** Le fournisseur a repris la liste de l'appareil pour ce compte (ou l'élève a répondu) : on ne la reprend plus. */
export function listeReprise(marque: string): void {
  poser(CLE_LISTE_SYNCHRO, marque)
}

/** Pour les tests. */
export function oublierSynchro(etat = false, marque: string | null = etat ? "compte-a" : null): void {
  connecte = etat
  marqueCourante = marque
  envoyes.clear()
  etatListe = null
  abonnesListe.clear()
}
