/**
 * Les appels du navigateur à Ma liste sur le compte (lot 2 de la mémoire ; routes-liste.ts). Une panne rend `null` : le navigateur garde sa
 * copie, rien ne bloque l'élève, le serveur tranchera au geste suivant (même principe que synchro.ts).
 */
import { PossibilitesSchema, type Instantane, type Item, type Possibilites } from "@/lib/storage/possibilites"

export type GesteNavigateur =
  | { geste: "ajouter"; id: string; instantane: Instantane }
  | { geste: "retirer"; id: string }
  | { geste: "remettre"; item: Item; rang: number }
  | { geste: "rafraichir"; items: { id: string; instantane: Instantane; maj_le: string; disparue_le?: string }[] }

export type ReponseListe = { liste: Possibilites; pleine: boolean } | null

async function lireReponse(r: Response): Promise<ReponseListe> {
  if (!r.ok && r.status !== 409) return null
  const corps = (await r.json().catch(() => null)) as { code?: string; version?: unknown; items?: unknown } | null
  const lu = PossibilitesSchema.safeParse({ version: corps?.version, items: corps?.items })
  return lu.success ? { liste: lu.data, pleine: r.status === 409 && corps?.code === "LISTE_PLEINE" } : null
}

const json = { "content-type": "application/json" }

export async function lireListeCompte(fetchImpl: typeof fetch = fetch): Promise<ReponseListe> {
  try {
    return await lireReponse(await fetchImpl("/api/v1/liste", { cache: "no-store" }))
  } catch {
    return null
  }
}

export async function envoyerGesteListe(g: GesteNavigateur, fetchImpl: typeof fetch = fetch): Promise<ReponseListe> {
  try {
    return await lireReponse(await fetchImpl("/api/v1/liste/gestes", { method: "POST", headers: json, body: JSON.stringify(g) }))
  } catch {
    return null
  }
}

/** Les champs que le serveur garde d'un item : l'origine se pose côté serveur (`eleve` pour tout ce qui vient d'ici). */
const sansOrigine = (i: Item): Item => {
  const x: Item = { ...i }
  delete x.origine
  return x
}

export async function importerListe(items: Item[], fetchImpl: typeof fetch = fetch): Promise<ReponseListe> {
  try {
    return await lireReponse(await fetchImpl("/api/v1/liste/import", { method: "POST", headers: json, body: JSON.stringify({ items: items.map(sansOrigine) }) }))
  } catch {
    return null
  }
}

export { sansOrigine }
