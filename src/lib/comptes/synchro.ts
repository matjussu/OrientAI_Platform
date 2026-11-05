/**
 * Synchronisation côté navigateur (docs/comptes/CONTRACT.md, 7.2 ; étude du 03/11, 7.1). Le navigateur écrit à la fin du tour, avec des essais répétés. Il ne décide de rien : le serveur refuse
 * une conversation sensible, et la fait patienter tant que l'avis du moteur n'est pas arrivé. Une conversation refusée reste sur l'appareil, sans rien dire à l'écran (décision de Matteo, 14272).
 *
 * Sans compte : aucun appel. Panne de la lecture ou de l'écriture : rien ne bloque l'élève, l'appareil garde tout.
 */
import type { StoredConversation, StoredHistory } from "@/lib/storage/conversations"

export const CLE_MARQUE = "orientai_compte_marque_v1"
export const CLE_LOCALES = "orientai_conversations_locales_v1"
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

let connecte = false
const envoyes = new Map<string, string>()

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
    if (statut === 409) {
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
 * À chaque page : lit l'état, importe une fois, relit le serveur. Un autre compte a servi sur l'appareil : la marque le dit, et rien de local n'est importé.
 * Ce cas n'arrive que sur une session expirée, la déconnexion volontaire effaçant tout (étude du 03/11, 7.1).
 */
export async function arrivee(conversations: StoredConversation[], poserHistorique: (f: (h: StoredHistory) => StoredHistory) => void, fetchImpl: typeof fetch = fetch): Promise<void> {
  try {
    const moi = (await (await fetchImpl("/api/v1/moi", { cache: "no-store" })).json()) as { connecte?: boolean; appareil_marque?: string | null; onboarding?: string | null }
    connecte = Boolean(moi.connecte)
    if (!moi.connecte || !moi.appareil_marque) return
    const marque = lire(CLE_MARQUE)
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
    if (marque !== null && marque !== moi.appareil_marque) return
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
export function oublierSynchro(etat = false): void {
  connecte = etat
  envoyes.clear()
}
