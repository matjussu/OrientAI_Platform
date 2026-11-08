/**
 * Le seul fichier qui écrit dans `droits` (docs/comptes/CONTRACT.md, 7.1). Le compteur ne lit que cette table, jamais Stripe, et le droit peut venir d'un
 * paiement, d'un code ou de Matteo. Idempotent par `cleIdempotence` : le webhook et le retour de paiement peuvent arriver ensemble.
 * Un seul droit ouvert par compte : l'index `droits_un_seul_ouvert` tient la garantie même si deux écritures partent ensemble.
 */
import type { PoolClient } from "pg"

import { base } from "./base"
import { envoyerCourriel } from "./courriel"
import { courrielFinAcces } from "./gabarits"

export type Offre = "mois" | "pack"
export type Payeur = "eleve" | "parent"

export interface Droit {
  debut_le: Date
  id: string
  compte_id: string
  source: string
  offre: Offre
  payeur: Payeur
  fin_le: Date | null
  fin_prevue: Date | null
  stripe_abonnement: string | null
  stripe_client: string | null
}

export interface OuvrirDroit {
  compteId: string
  source: "paiement" | "code" | "attribution"
  offre: Offre
  finLe?: Date
  payeur: Payeur
  stripeAbonnement?: string
  stripeClient?: string
  cleIdempotence: string
}

type Lecteur = Pick<PoolClient, "query">

export async function droitOuvert(compteId: string, lecteur: Lecteur = base()): Promise<Droit | null> {
  const { rows } = await lecteur.query<Droit>(
    `SELECT * FROM droits WHERE compte_id = $1 AND ferme_le IS NULL AND (fin_le IS NULL OR fin_le > now()) ORDER BY id DESC LIMIT 1`,
    [compteId],
  )
  return rows[0] ?? null
}

/** `lecteur` : une transaction, pour la console qui écrit son journal dans la même (décision 14668, point 3). */
export async function ouvrirDroit(d: OuvrirDroit, lecteur: Lecteur = base()): Promise<Droit> {
  // Un droit expiré n'est plus ouvert : il se ferme ici, sinon l'index d'unicité refuserait le suivant.
  await lecteur.query(`UPDATE droits SET ferme_le = now(), motif_fermeture = 'fin' WHERE compte_id = $1 AND ferme_le IS NULL AND fin_le IS NOT NULL AND fin_le <= now()`, [d.compteId])
  const valeurs = [d.compteId, d.source, d.offre, d.payeur, d.finLe ?? null, d.stripeAbonnement ?? null, d.stripeClient ?? null]
  const { rows } = await lecteur.query<Droit>(
    `INSERT INTO droits (compte_id, source, offre, payeur, fin_le, stripe_abonnement, stripe_client, cle_idempotence)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT DO NOTHING
     RETURNING *`,
    [...valeurs, d.cleIdempotence],
  )
  if (rows[0]) return rows[0]
  // Déjà traité, ou un droit déjà ouvert : on rend celui qui existe. Un double achat ne crée jamais deux droits.
  const existant = await droitOuvert(d.compteId, lecteur)
  if (existant) return existant
  const { rows: meme } = await lecteur.query<Droit>("SELECT * FROM droits WHERE cle_idempotence = $1", [d.cleIdempotence])
  if (meme[0]) return meme[0]
  throw new Error("droit non écrit")
}

/** Rend vrai si un droit vient d'être fermé par cet appel : l'e-mail de fin d'accès ne part qu'une fois, que le webhook ou la tâche quotidienne arrive le premier. */
export async function fermerDroit(f: { compteId: string; motif: "resilie" | "rembourse" | "litige" | "fin"; cleIdempotence: string }, lecteur: Lecteur = base()): Promise<boolean> {
  const { rowCount } = await lecteur.query(`UPDATE droits SET ferme_le = now(), motif_fermeture = $2 WHERE compte_id = $1 AND ferme_le IS NULL`, [f.compteId, f.motif])
  return (rowCount ?? 0) > 0
}

/** `cancel_at_period_end` : une date programme la fin, null la retire (reprise). */
export async function programmerFin(p: { compteId: string; finLe: Date | null }): Promise<void> {
  await base().query(`UPDATE droits SET fin_prevue = $2, fin_le = $2 WHERE compte_id = $1 AND ferme_le IS NULL`, [p.compteId, p.finLe])
}

/** Écrit la ligne de façon atomique, et rend vrai si l'événement avait déjà été traité. */
export async function evenementDejaTraite(idStripe: string): Promise<boolean> {
  const { rowCount } = await base().query("INSERT INTO evenements_stripe (id) VALUES ($1) ON CONFLICT DO NOTHING", [idStripe])
  return rowCount === 0
}

/** Fin d'accès atteinte : retour au gratuit, e-mail une seule fois (étude v2, section 4). Tâche planifiée. */
export async function fermerDroitsExpires(): Promise<number> {
  const { rows } = await base().query<{ email: string }>(
    `UPDATE droits d SET ferme_le = now(), motif_fermeture = 'fin' FROM comptes c
     WHERE c.id = d.compte_id AND d.ferme_le IS NULL AND d.fin_le IS NOT NULL AND d.fin_le <= now()
     RETURNING c.email`,
  )
  for (const r of rows) await envoyerCourriel(courrielFinAcces(r.email)).catch((e) => console.error(JSON.stringify({ tache: "fin_acces", erreur: (e as Error).message.slice(0, 160) })))
  return rows.length
}
