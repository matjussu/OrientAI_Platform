/**
 * La reprise d'une conversation (ordre 2026-11-14-1855, lot 3 ; CONTRAT v1.8, 3.1 et 4.2 ; PLAN-SITE v4, 6.1 et 6.2 ; migration 0014). Une
 * ligne `reprises` par (compte, conversation hachée), un bloc chiffré par la clé du compte, contexte `reprise:<compte>:<id_hache>`.
 *
 * Trois parts, qui ne s'écrasent pas l'une l'autre :
 * - `moteur` : ce que le dernier envoi signé a rendu (profil de la conversation, propositions, `tour_id`, `le`), remplacé à chaque envoi ;
 * - `reponses` : les réponses de l'élève aux boutons (lot 6), jamais écrasées par un envoi (M-PR16) ;
 * - `livre_jusqu_a` : l'heure de réservation du dernier tour dont l'envoi a dit `depart` `memoire` ou `reprise` (4.2).
 *
 * Écrite dans la transaction de l'appelant, ligne verrouillée (`FOR UPDATE`) : l'envoi du moteur et le bouton de l'élève peuvent arriver
 * en même temps.
 */
import type { PoolClient } from "pg"
import { z } from "zod"

import { chiffrer, cleDuCompte, dechiffrer } from "./chiffre"
import { ctxReprise } from "./memoire"

type Client = Pick<PoolClient, "query">

const PartMoteurSchema = z.object({
  tour_id: z.string(),
  le: z.string(),
  depart: z.enum(["memoire", "reprise", "etat"]),
  profil: z.record(z.string(), z.unknown()),
  propositions: z.array(z.record(z.string(), z.unknown())),
  /** `tours.cree_le` du tour de cet envoi (horloge du site) : un envoi plus ancien arrivé en retard ne remplace pas un plus récent. */
  reserve_le: z.string(),
})
const RepriseSchema = z.object({
  v: z.literal(1),
  moteur: PartMoteurSchema.nullable(),
  reponses: z.array(z.unknown()),
  livre_jusqu_a: z.string().nullable(),
})
export type PartMoteur = z.infer<typeof PartMoteurSchema>
export type Reprise = z.infer<typeof RepriseSchema>

const repriseVide = (): Reprise => ({ v: 1, moteur: null, reponses: [], livre_jusqu_a: null })

/** La reprise d'une conversation, ligne verrouillée jusqu'à la fin de la transaction. `null` : pas de ligne. */
export async function lireRepriseVerrou(c: Client, compteId: string, idHache: string): Promise<Reprise | null> {
  const { rows } = await c.query<{ donnees_chiffrees: string }>("SELECT donnees_chiffrees FROM reprises WHERE compte_id = $1 AND id_hache = $2 FOR UPDATE", [compteId, idHache])
  if (!rows.length) return null
  return RepriseSchema.parse(JSON.parse(dechiffrer(rows[0].donnees_chiffrees, await cleDuCompte(c, compteId), ctxReprise(compteId, idHache))))
}

export async function ecrireReprise(c: Client, compteId: string, idHache: string, r: Reprise): Promise<void> {
  const donnees = chiffrer(JSON.stringify(r), await cleDuCompte(c, compteId), ctxReprise(compteId, idHache))
  await c.query(
    `INSERT INTO reprises (compte_id, id_hache, donnees_chiffrees) VALUES ($1, $2, $3)
     ON CONFLICT (compte_id, id_hache) DO UPDATE SET donnees_chiffrees = $3, modifie_le = now()`,
    [compteId, idHache, donnees],
  )
}

/**
 * Range la part du moteur d'un envoi accepté (PLAN-SITE 6.2, points 6 et 7). La ligne se crée au premier envoi. `livre_jusqu_a` prend l'heure
 * de réservation de ce tour si `depart` vaut `memoire` ou `reprise`, sans jamais reculer : un envoi en retard ne fait pas oublier qu'une
 * correction plus récente a déjà été lue (rejouer une correction est sans effet, reculer non). Même règle pour la part du moteur : seule
 * celle d'un tour réservé plus tard la remplace.
 */
export async function rangerPartMoteur(c: Client, compteId: string, idHache: string, part: PartMoteur): Promise<"rangee" | "plus_ancienne"> {
  // Deux envois de la même conversation qui se croisent : le second attend le verrou du premier, la ligne existe alors.
  await c.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`reprise:${compteId}:${idHache}`])
  const r = (await lireRepriseVerrou(c, compteId, idHache)) ?? repriseVide()
  const reserve = new Date(part.reserve_le).getTime()
  const plusRecente = !r.moteur || reserve >= new Date(r.moteur.reserve_le).getTime()
  if (plusRecente) r.moteur = part
  if (part.depart !== "etat" && (r.livre_jusqu_a === null || reserve > new Date(r.livre_jusqu_a).getTime())) r.livre_jusqu_a = part.reserve_le
  await ecrireReprise(c, compteId, idHache, r)
  return plusRecente ? "rangee" : "plus_ancienne"
}

export async function effacerReprise(c: Client, compteId: string, idHache: string): Promise<void> {
  await c.query("DELETE FROM reprises WHERE compte_id = $1 AND id_hache = $2", [compteId, idHache])
}
