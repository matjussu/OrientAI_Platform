/**
 * Le Oui et le Non des boutons sous la réponse de Claire (ordre 2026-11-14-1855, lot 6 ; CONTRAT v1.8, 5.5.4 et 3.1 bis point 7 ; PLAN-SITE
 * v4, 7.3). `POST /api/v1/memoire/reponse`, avec la session de l'élève. Rien ne part au moteur au clic : il l'apprend au tour suivant, par
 * `memoire.reponses` et par la reprise (envoi-memoire.ts).
 *
 * Ce que le bouton permet, l'élève peut déjà le faire dans « Voir et corriger » : la route n'ouvre aucun droit neuf. Les refus :
 * - 404 : la conversation n'est pas à ce compte ;
 * - 410 `PROPOSITION_EXPIREE` : le tour n'est plus le dernier, son avis n'est pas sûr, la conversation est marquée détresse ou santé, elle
 *   est d'avant l'oubli, ou (Oui) l'envoi signé de ce tour est arrivé sans cette proposition (refusée par le contrôle santé du moteur, M-S8) ;
 * - 409 `AVIS_ATTENDU` : le tour n'est pas soldé, ou (Oui seulement, v1.7) son envoi signé n'est pas encore arrivé ;
 * - 400 : forme, bornes, filet adresse et téléphone.
 * La première réponse rangée pour (`tour_id`, `n`) compte : deux clics, deux onglets, une seule.
 */
import { z } from "zod"

import { transaction } from "./base"
import { hacher } from "./compteur"
import { cleSante, conversationSensible } from "./conversations"
import { appliquerGeste, changerMemoire, conversationAvantOubli, estRefus, valeurValide, CHAMPS_LISTES, type Memoire } from "./memoire"
import { ecrireReprise, lireRepriseVerrou, type Reprise } from "./reprises"
import type { ReponseBouton } from "./envoi-memoire"
import { sabotage } from "./sabotage"

/** Réponses gardées par conversation : seules celles du dernier tour et celles d'après `livre_jusqu_a` servent (supposé large). */
const REPONSES_GARDEES = 12

export const ReponseSchema = z.strictObject({
  conversation_id: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/),
  tour_id: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/),
  n: z.number().int().min(1).max(3),
  reponse: z.enum(["oui", "non"]),
  champ: z.string().max(40),
  type: z.enum(["modif", "retrait"]),
  valeur: z.unknown(),
  lies: z.strictObject({ code_insee: z.string().regex(/^[0-9][0-9AB][0-9]{3}$/) }).optional(),
})
export type ReponseRecue = z.infer<typeof ReponseSchema>

export type IssueReponse =
  | { statut: 200; reponse: "oui" | "non"; allumee: boolean; deja: boolean }
  | { statut: 400 | 404; code: "VALIDATION_ERROR" | "INTROUVABLE" }
  | { statut: 409; code: "AVIS_ATTENDU" }
  | { statut: 410; code: "PROPOSITION_EXPIREE" }

const meme = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null) || (typeof a === "string" && typeof b === "string" && a.trim().toLocaleLowerCase("fr") === b.trim().toLocaleLowerCase("fr"))

/** Le Oui appliqué à la mémoire comme une correction de l'élève dans « Voir et corriger », `par: bouton`, heure du clic, `avant` gardé. */
export function appliquerOui(m: Memoire, p: Pick<ReponseRecue, "champ" | "type" | "valeur" | "lies">, maintenant: Date): Memoire {
  const avant = m.trace.length
  const liste = (CHAMPS_LISTES as string[]).includes(p.champ)
  let x: Memoire = m
  if (p.type === "modif") {
    const r = appliquerGeste(x, { geste: "modifier", champ: p.champ, valeur: p.valeur }, maintenant)
    if (!estRefus(r)) x = r
    const fait = x.profil[p.champ]
    if (p.champ === "commune" && p.lies && fait && !("elements" in fait)) fait.lies = { code_insee: p.lies.code_insee }
  } else if (liste && p.valeur === null) {
    for (const e of [...((x.profil[p.champ] as { elements?: { valeur: unknown }[] } | undefined)?.elements ?? [])]) {
      const r = appliquerGeste(x, { geste: "retirer", champ: p.champ, valeur: e.valeur }, maintenant)
      if (!estRefus(r)) x = r
    }
  } else {
    const r = appliquerGeste(x, liste ? { geste: "retirer", champ: p.champ, valeur: p.valeur } : { geste: "retirer", champ: p.champ }, maintenant)
    if (!estRefus(r)) x = r
  }
  for (const l of x.trace.slice(avant)) l.par = "bouton"
  return x
}

export async function repondreProposition(compteId: string, corps: unknown, maintenant = new Date()): Promise<IssueReponse> {
  const lu = ReponseSchema.safeParse(corps)
  if (!lu.success) return { statut: 400, code: "VALIDATION_ERROR" }
  const r = lu.data
  if (!(r.type === "retrait" && r.valeur === null) && !valeurValide(r.champ, r.valeur).ok) return { statut: 400, code: "VALIDATION_ERROR" }
  const conversation = hacher(r.conversation_id)
  const EXPIREE = { statut: 410, code: "PROPOSITION_EXPIREE" } as const
  const ATTENDU = { statut: 409, code: "AVIS_ATTENDU" } as const

  return transaction(async (c) => {
    // Le dernier tour de la conversation (5.5.4 : le plus récent par `cree_le` qui n'est pas `rendu`) ; aucun : pas à ce compte.
    const { rows } = await c.query<{ tour_id: string; etat: string; avis_sur: boolean; sensible: boolean | null }>(
      "SELECT tour_id, etat, avis_sur, sensible FROM tours WHERE compte_id = $1 AND conversation_hache = $2 AND etat <> 'rendu' ORDER BY cree_le DESC LIMIT 1",
      [compteId, conversation],
    )
    const t = rows[0]
    if (!t) return { statut: 404, code: "INTROUVABLE" } as const
    if (t.tour_id !== r.tour_id) return EXPIREE
    if (t.etat !== "solde") return ATTENDU
    if (!t.avis_sur || t.sensible) return EXPIREE
    if (await conversationSensible(c, conversation)) return EXPIREE
    const { rows: sante } = await c.query("SELECT 1 FROM conversations_sante WHERE cle = $1", [cleSante(conversation)])
    if (sante.length) return EXPIREE
    // 3.1 bis, point 7 : un Oui cliqué après l'oubli rangerait la valeur oubliée en `avant`, pour « Annuler ».
    if (await conversationAvantOubli(c, compteId, conversation)) return EXPIREE

    await c.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`reprise:${compteId}:${conversation}`])
    const reprise: Reprise = (await lireRepriseVerrou(c, compteId, conversation)) ?? { v: 1, moteur: null, reponses: [], livre_jusqu_a: null }
    const reponses = reprise.reponses as ReponseBouton[]
    const { rows: p } = await c.query<{ memoire: boolean }>("SELECT memoire FROM profils WHERE compte_id = $1", [compteId])
    const allumee = p[0]?.memoire ?? true
    const deja = reponses.find((x) => x.tour_id === r.tour_id && x.n === r.n)
    if (deja) return { statut: 200, reponse: deja.reponse, allumee, deja: true } as const

    if (r.reponse === "oui" && !sabotage("oui_avant_envoi")) {
      // v1.7 : le Oui attend l'envoi signé de son tour, et la proposition doit y être (le contrôle santé du moteur passe après l'avis).
      if (reprise.moteur?.tour_id !== r.tour_id) return ATTENDU
      const portee = reprise.moteur.propositions.some((x) => x.n === r.n && x.champ === r.champ && x.type === r.type && meme(x.valeur, r.valeur))
      if (!portee) return EXPIREE
    }
    if (r.reponse === "oui" && allumee) {
      await changerMemoire(compteId, (m, quand) => appliquerOui(m, r, quand), { client: c })
    }
    const rangee: ReponseBouton = { tour_id: r.tour_id, n: r.n, reponse: r.reponse, le: maintenant.toISOString(), proposition: { champ: r.champ, type: r.type, valeur: r.valeur, ...(r.lies ? { lies: r.lies } : {}) } }
    await ecrireReprise(c, compteId, conversation, { ...reprise, reponses: [...reponses, rangee].slice(-REPONSES_GARDEES) })
    return { statut: 200, reponse: r.reponse, allumee, deja: false } as const
  })
}
