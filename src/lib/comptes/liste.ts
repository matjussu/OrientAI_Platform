/**
 * Ma liste sur le compte (ordre 2026-11-14-1855, lot 2 ; PLAN-SITE v4, section 3 ; décision 9 de Matteo, Q9 et Q10 A). Une ligne `listes`
 * par compte, un bloc chiffré par la clé du compte, contexte `liste:<compte>` (memoire.ts, `ctxListe`). À part de la mémoire : « Tout
 * oublier » et Éteindre ne la touchent pas (QS-5).
 *
 * Le navigateur garde sa copie (la frise s'affiche sans réseau, `possibilites.ts`) ; pour un compte, le serveur fait foi. Le navigateur envoie
 * des gestes, jamais la liste entière : un ajout de Claire et un retrait de l'élève faits en même temps ne s'écrasent pas. Même écriture
 * conditionnelle que la mémoire (`version`, 3 essais).
 */
import type { PoolClient } from "pg"
import { z } from "zod"

import { InstantaneSchema, ItemSchema, PLAFOND, type Instantane, type Item } from "@/lib/storage/possibilites"

import { base } from "./base"
import { chiffrer, cleDuCompte, dechiffrer } from "./chiffre"
import { ctxListe, ESSAIS_ECRITURE } from "./memoire"
import { sabotage } from "./sabotage"

type Client = Pick<PoolClient, "query">

export { PLAFOND as PLAFOND_LISTE }

/** Un identifiant de fiche du site : les quatre préfixes et plus large que le motif du moteur (un id local hors motif reste, il ne part jamais au moteur). */
const IdSchema = z.string().min(1).max(60)

const ItemCompteSchema = ItemSchema.extend({
  id: IdSchema,
  origine: z.enum(["eleve", "claire"]),
  /** Hachage de la conversation où Claire l'a ajoutée (M-S3, lot 3). Ne sort jamais du serveur. */
  conversation: z.string().nullable(),
})
const ListeCompteSchema = z.object({ version: z.literal(1), items: z.array(ItemCompteSchema) })
export type ItemCompte = z.infer<typeof ItemCompteSchema>
export type ListeCompte = z.infer<typeof ListeCompteSchema>

const listeVide = (): ListeCompte => ({ version: 1, items: [] })
const plafond = () => (sabotage("liste_sans_plafond") ? Number.POSITIVE_INFINITY : PLAFOND)

async function lireLigne(c: Client, compteId: string): Promise<{ l: ListeCompte; version: number | null }> {
  const { rows } = await c.query<{ donnees_chiffrees: string; version: number }>("SELECT donnees_chiffrees, version FROM listes WHERE compte_id = $1", [compteId])
  if (!rows.length) return { l: listeVide(), version: null }
  const brut = rows[0].donnees_chiffrees
  const clair = sabotage("liste_en_clair") && brut.startsWith("{") ? brut : dechiffrer(brut, await cleDuCompte(c, compteId), ctxListe(compteId))
  return { l: ListeCompteSchema.parse(JSON.parse(clair)), version: rows[0].version }
}

export const lireListe = async (compteId: string, c: Client = base()) => (await lireLigne(c, compteId)).l

/** Relit, applique, écrit si quelque chose a changé ; `apresLecture` : crochet des tests (levier `liste_sans_version`). */
export async function changerListe<T>(
  compteId: string,
  changer: (l: ListeCompte, maintenant: string) => { l: ListeCompte; r: T },
  o: { client?: Client; apresLecture?: () => Promise<void> } = {},
): Promise<{ l: ListeCompte; r: T }> {
  const c = o.client ?? base()
  for (let essai = 0; essai < ESSAIS_ECRITURE; essai++) {
    const { l, version } = await lireLigne(c, compteId)
    const apres = changer(structuredClone(l), new Date().toISOString())
    if (JSON.stringify(apres.l) === JSON.stringify(l)) return { l, r: apres.r }
    await o.apresLecture?.()
    const clair = JSON.stringify(apres.l)
    const donnees = sabotage("liste_en_clair") ? clair : chiffrer(clair, await cleDuCompte(c, compteId), ctxListe(compteId))
    const { rowCount } =
      version === null
        ? await c.query("INSERT INTO listes (compte_id, donnees_chiffrees) VALUES ($1, $2) ON CONFLICT (compte_id) DO NOTHING", [compteId, donnees])
        : sabotage("liste_sans_version")
          ? await c.query("UPDATE listes SET donnees_chiffrees = $2, version = version + 1, modifie_le = now() WHERE compte_id = $1", [compteId, donnees])
          : await c.query("UPDATE listes SET donnees_chiffrees = $2, version = version + 1, modifie_le = now() WHERE compte_id = $1 AND version = $3", [compteId, donnees, version])
    if (rowCount) return apres
  }
  throw new Error(`liste : ${ESSAIS_ECRITURE} écritures concurrentes de suite, geste abandonné`)
}

/** Ce que le navigateur reçoit : sans le hachage de conversation. `origine` sert à la mention « Ajoutée par Claire ». */
export const pourLeNavigateur = (l: ListeCompte): { version: 1; items: (Item & { origine: "eleve" | "claire" })[] } => ({
  version: 1,
  items: l.items.map((i) => {
    const sans: Partial<ItemCompte> = { ...i }
    delete sans.conversation
    return sans as Item & { origine: "eleve" | "claire" }
  }),
})

const nouvelItem = (id: string, instantane: Instantane, le: string, origine: "eleve" | "claire", conversation: string | null): ItemCompte => ({
  id, ajoute_le: le, maj_le: le, instantane, origine, conversation,
})

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Les gestes de l'élève (PLAN-SITE 3). Tous d'origine `eleve`, y compris « Remettre » (rejoué comme un geste de l'élève, même après un
// retrait de Claire).

export const GesteListeSchema = z.discriminatedUnion("geste", [
  z.object({ geste: z.literal("ajouter"), id: IdSchema, instantane: InstantaneSchema }).strict(),
  z.object({ geste: z.literal("retirer"), id: IdSchema }).strict(),
  z.object({ geste: z.literal("remettre"), item: ItemSchema.extend({ id: IdSchema }), rang: z.number().int().min(0).max(PLAFOND) }).strict(),
  /** Les instantanés rafraîchis par la route des fiches (`rafraichir`, possibilites.ts) : la route l'emporte, un id absent de la liste est ignoré. */
  z.object({ geste: z.literal("rafraichir"), items: z.array(z.object({ id: IdSchema, instantane: InstantaneSchema, maj_le: z.string(), disparue_le: z.string().optional() })).max(PLAFOND) }).strict(),
])
export type GesteListe = z.infer<typeof GesteListeSchema>

export type IssueGeste = "ok" | "pleine"

export function appliquerGesteListe(l: ListeCompte, g: GesteListe, le: string): { l: ListeCompte; r: IssueGeste } {
  const present = (id: string) => l.items.some((i) => i.id === id)
  switch (g.geste) {
    case "ajouter":
      if (present(g.id)) return { l, r: "ok" }
      if (l.items.length >= plafond()) return { l, r: "pleine" }
      return { l: { ...l, items: [...l.items, nouvelItem(g.id, g.instantane, le, "eleve", null)] }, r: "ok" }
    case "retirer":
      return { l: { ...l, items: l.items.filter((i) => i.id !== g.id) }, r: "ok" }
    case "remettre": {
      if (present(g.item.id)) return { l, r: "ok" }
      if (l.items.length >= plafond()) return { l, r: "pleine" }
      const items = [...l.items]
      items.splice(Math.min(g.rang, items.length), 0, { ...g.item, origine: "eleve", conversation: null })
      return { l: { ...l, items }, r: "ok" }
    }
    case "rafraichir": {
      const maj = new Map(g.items.map((x) => [x.id, x]))
      return {
        l: {
          ...l,
          items: l.items.map((i) => {
            const m = maj.get(i.id)
            if (!m) return i
            const sans: ItemCompte = { ...i, instantane: m.instantane, maj_le: m.maj_le }
            delete sans.disparue_le
            return m.disparue_le ? { ...sans, disparue_le: m.disparue_le } : sans
          }),
        },
        r: "ok",
      }
    }
  }
}

/**
 * La reprise de ce que l'appareil avait sans compte (PLAN-SITE 3, QS-8) : union par identifiant, la liste du compte d'abord, plafond 200,
 * origine `eleve`. Le navigateur ne l'envoie qu'après le oui de l'élève, et seulement depuis un appareil sans marque de compte (synchro.ts).
 */
export const ImportListeSchema = z.object({ items: z.array(ItemSchema.extend({ id: IdSchema })).max(PLAFOND) }).strict()

export function importerItems(l: ListeCompte, items: Item[], le: string): { l: ListeCompte; r: { ajoutees: number; refusees: number } } {
  const vus = new Set(l.items.map((i) => i.id))
  const ajout: ItemCompte[] = []
  let refusees = 0
  for (const i of items) {
    if (vus.has(i.id)) continue
    vus.add(i.id)
    if (l.items.length + ajout.length >= plafond()) {
      refusees++
      continue
    }
    ajout.push({ ...i, ajoute_le: i.ajoute_le || le, origine: "eleve", conversation: null })
  }
  return { l: { ...l, items: [...l.items, ...ajout] }, r: { ajoutees: ajout.length, refusees } }
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Ce que Claire fait par l'envoi signé (lot 3 ; CONTRAT 5.2 `liste`, 3 mouvements par tour au plus, M-L1). L'instantané d'un ajout se construit
// à la réception depuis la route des fiches ; `null` : fiche introuvable.

export interface MouvementsClaire {
  ajouts: { id: string; instantane: Instantane | null }[]
  retraits: string[]
}
export interface IssueClaire {
  ajoutees: string[]
  /** M-L3 : liste au plafond, l'ajout est refusé et compté ; l'élève le voit (« Votre liste est pleine »). */
  pleine: string[]
  /** M-L4 : fiche introuvable, l'ajout est refusé et compté, le reste appliqué. */
  introuvables: string[]
  retirees: string[]
}

export function appliquerClaire(l: ListeCompte, m: MouvementsClaire, conversation: string, le: string): { l: ListeCompte; r: IssueClaire } {
  const r: IssueClaire = { ajoutees: [], pleine: [], introuvables: [], retirees: [] }
  let items = [...l.items]
  for (const id of m.retraits) {
    if (!items.some((i) => i.id === id)) continue
    items = items.filter((i) => i.id !== id)
    r.retirees.push(id)
  }
  for (const a of m.ajouts) {
    if (items.some((i) => i.id === a.id)) continue
    if (!a.instantane) {
      r.introuvables.push(a.id)
      continue
    }
    if (items.length >= plafond()) {
      r.pleine.push(a.id)
      continue
    }
    items.push(nouvelItem(a.id, a.instantane, le, "claire", conversation))
    r.ajoutees.push(a.id)
  }
  return { l: { ...l, items }, r }
}
