/**
 * Synchronisation côté navigateur (docs/comptes/CONTRACT.md, 7.2 ; étude du 03/11, 7.1). Le navigateur écrit à la fin du tour, avec des essais répétés. Il ne décide de rien : le serveur refuse
 * une conversation sensible, et la fait patienter tant que l'avis du moteur n'est pas arrivé. Une conversation refusée reste sur l'appareil, sans rien dire à l'écran (décision de Matteo, 14272).
 *
 * Sans compte : aucun appel. Panne de la lecture ou de l'écriture : rien ne bloque l'élève, l'appareil garde tout.
 */
import { CLES_STOCKAGE } from "@/lib/clairiere/stockage"
import type { StoredConversation, StoredHistory } from "@/lib/storage/conversations"

export const CLE_MARQUE = "orientai_compte_marque_v1"
export const CLE_LOCALES = "orientai_conversations_locales_v1"
/**
 * Effacements pas encore reçus par le serveur : `fusionner` ferait sinon revenir la conversation à la page suivante. `*` : tout effacer.
 * Rangés par compte, sous sa marque opaque : un `*` en attente, rejoué sur le compte suivant de l'appareil, effacerait les conversations d'un autre élève. Survit à la déconnexion (`CLES_SURVIVANTES`).
 */
export const CLE_EFFACEMENTS = "orientai_effacements_en_attente_v1"
/**
 * Ce qu'un compte a laissé sur l'appareil quand sa session est morte sans déconnexion, rangé sous sa marque, et rendu à lui seul. Effacé par « Tout effacer » et par la déconnexion du compte suivant, comme le reste.
 * Ranger et non effacer : une conversation de détresse n'existe que sur l'appareil (décision de Matteo, 14272), et une session qui expire n'est pas une demande d'effacer.
 */
export const CLE_RANGE = "orientai_appareil_range_v1"
const CLE_HISTORIQUE = "orientai_history_v2"
/** Toute autre clé du site se range d'office : une clé ajoutée demain ne resterait pas sous les yeux du compte suivant. L'accessibilité est un réglage de l'appareil. */
const HORS_RANGEMENT = new Set<string>(["orientai_a11y_prefs_v1", CLE_MARQUE, CLE_RANGE])
const LOT = 10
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

type Range = Record<string, Record<string, string>>
const lireRange = (): Range => {
  try {
    const v = JSON.parse(lire(CLE_RANGE) ?? "{}") as unknown
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Range) : {}
  } catch {
    return {}
  }
}
const retirer = (c: string) => {
  try {
    window.localStorage.removeItem(c)
  } catch {}
}

/** Retire d'abord, écrit ensuite : le rangement ne demande jamais deux fois la place. Stockage plein : le compte perd ce qui était là, le suivant ne le lit pas. C'est l'ordre voulu. */
function rangerLAppareil(marque: string): void {
  const valeurs: Record<string, string> = {}
  for (const c of CLES_STOCKAGE) {
    if (HORS_RANGEMENT.has(c)) continue
    const v = lire(c)
    if (v !== null) valeurs[c] = v
    retirer(c)
  }
  retirer(CLE_MARQUE)
  poser(CLE_RANGE, JSON.stringify({ ...lireRange(), [marque]: valeurs }))
}

/** Rend à ce compte ce qui était rangé pour lui. Ce qui est déjà sur l'appareil est plus récent et reste. Rend vrai si quelque chose est revenu : les contextes ont déjà lu le stockage, il faut recharger. */
function reprendreLAppareil(marque: string): boolean {
  const range = lireRange()
  const valeurs = range[marque]
  if (!valeurs) return false
  for (const [c, v] of Object.entries(valeurs)) {
    const ici = lire(c)
    if (ici === null) poser(c, v)
    else if (c === CLE_LOCALES) poser(c, JSON.stringify([...new Set([...(JSON.parse(ici) as string[]), ...(JSON.parse(v) as string[])])]))
    else if (c === CLE_HISTORIQUE) {
      const h = JSON.parse(ici) as StoredHistory
      poser(c, JSON.stringify({ ...h, conversations: fusionner(h.conversations, (JSON.parse(v) as StoredHistory).conversations) }))
    }
  }
  delete range[marque]
  if (Object.keys(range).length) poser(CLE_RANGE, JSON.stringify(range))
  else retirer(CLE_RANGE)
  return true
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

/** Dernier écrit gagnant, sur le titre et les messages. Une conversation restée locale n'est jamais remplacée. */
export function fusionner(local: StoredConversation[], serveur: StoredConversation[]): StoredConversation[] {
  const parId = new Map(local.map((c) => [c.id, c]))
  for (const c of serveur) {
    const l = parId.get(c.id)
    if (!l || l.updatedAt < c.updatedAt) parId.set(c.id, c)
  }
  return [...parId.values()]
}

/**
 * À chaque page, et après une connexion : lit l'état, importe une fois, relit le serveur.
 *
 * L'appareil porte la marque d'un compte qui n'est plus celui qui parle (session expirée à 30 jours, compte supprimé ailleurs) : ce qu'il a laissé se range, puis la page recharge pour que chaque contexte relise un stockage vide.
 * Laisser ces conversations en les marquant locales les mettait dans la barre du compte suivant (recette du 05/11), et devant tout visiteur du navigateur. Il reste un instant, entre la lecture du stockage et la réponse de `/moi`, où elles s'affichent au premier chargement.
 * Une panne de `/moi` ne range rien : elle ne dit pas qui parle.
 */
export async function arrivee(
  conversations: StoredConversation[],
  poserHistorique: (f: (h: StoredHistory) => StoredHistory) => void,
  fetchImpl: typeof fetch = fetch,
  recharger: () => void = () => window.location.reload(),
): Promise<void> {
  try {
    const reponse = await fetchImpl("/api/v1/moi", { cache: "no-store" })
    const moi = (await reponse.json()) as { connecte?: boolean; appareil_marque?: string | null; onboarding?: string | null }
    connecte = Boolean(moi.connecte)
    marqueCourante = moi.connecte ? (moi.appareil_marque ?? null) : null
    const marque = lire(CLE_MARQUE)
    if (marque !== null && reponse.ok && (moi.connecte === false || (moi.appareil_marque && moi.appareil_marque !== marque))) {
      // Rien ne part plus d'ici avant le rechargement : la mémoire de la page tient encore ces conversations.
      connecte = false
      marqueCourante = null
      rangerLAppareil(marque)
      // Marque restée, stockage en panne : recharger ne changerait rien, et recommencerait.
      if (lire(CLE_MARQUE) === null) recharger()
      return
    }
    if (!moi.connecte || !moi.appareil_marque) return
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
    // Après l'import : ce qui était rangé est déjà passé au serveur, ou n'a pas à y aller.
    if (marque === null && reprendreLAppareil(moi.appareil_marque)) {
      recharger()
      return
    }
    const { conversations: serveur } = (await (await fetchImpl("/api/v1/conversations", { cache: "no-store" })).json()) as { conversations?: StoredConversation[] }
    if (serveur?.length) {
      for (const c of serveur) envoyes.set(c.id, c.updatedAt)
      poserHistorique((h) => ({ ...h, conversations: fusionner(h.conversations, serveur) }))
    }
  } catch {
    // Panne : l'appareil garde tout, et le serveur tranche à la prochaine question.
  }
}

/** Pour les tests. */
export function oublierSynchro(etat = false, marque: string | null = etat ? "compte-a" : null): void {
  connecte = etat
  marqueCourante = marque
  envoyes.clear()
}
