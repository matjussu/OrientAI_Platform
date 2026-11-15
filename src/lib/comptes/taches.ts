/**
 * La tâche quotidienne : nettoyage, rétention, rejeu des effacements. Un seul cron, `vercel.json`, une fois par jour : c'est le maximum de l'offre Hobby, un cron plus fréquent y fait échouer le déploiement
 * (doc Vercel lue le 05/11, cron-jobs/usage-and-pricing). Rien ici ne demande mieux : le droit expiré et le tour sans avis sont déjà tranchés à la lecture (`droitOuvert`, `solderPannes` du sujet).
 *
 * La doc dit aussi que Vercel ne relance pas un cron raté, qu'un appel peut se perdre et qu'un même appel peut arriver deux fois. D'où : des étapes rejouables, un verrou par ligne, une étape en panne qui
 * n'empêche pas les suivantes, et une alerte quand plus rien n'arrive, puisqu'un cron absent ne produit aucun journal.
 */
import { alerterMatteo } from "./alertes"
import { base } from "./base"
import { solderToutesPannes } from "./compteur"
import { fermerDroitsExpires } from "./droits"
import { effacerInactifs } from "./inactivite"
import { nettoyerAbandons, purgerEffacements, purgerTraces, rejouerEffacements } from "./profil"
import { purgerLiensParentSansAchat } from "./paiement"
import { envoyerRappels } from "./rappels"
import { finirRetractations } from "./retractation"
import { sabotage } from "./sabotage"
import { purgerCopies } from "./copies"
import { elaguerMemoires } from "./memoire"
import { rattraperResumes } from "./resumes-memoire"

/** La fonction tient 280 s en prévisualisation (mesure du 02/11, `route.ts`, `maxDuration` 300). Au-delà de cette marge, ce qui reste attend le lendemain. */
const ECHEANCE_MS = 240_000
/** Un passage tué en route laisse le verrou : il expire. Plus long que l'échéance, plus court qu'une journée. */
const VERROU_MINUTES = 10
/** Un appel perdu est normal d'après la doc : l'alerte attend le deuxième. */
const RETARD_HEURES = 48

export type Etape = { ok: boolean; valeur?: unknown }
export type Passage = { deja_en_cours: true } | { deja_en_cours: false; ok: boolean; etapes: Record<string, Etape> }

const prendreVerrou = async (): Promise<boolean> => {
  const { rows } = await base().query(
    `UPDATE taches_passages SET debut_le = now(), fin_le = NULL WHERE tache = 'quotidienne' AND (fin_le IS NOT NULL OR debut_le < now() - ($1 || ' minutes')::interval) RETURNING tache`,
    [String(VERROU_MINUTES)],
  )
  return rows.length === 1
}

/** Une étape en panne se dit, sans arrêter les autres : une panne d'envoi ne doit pas bloquer l'effacement. Le rejeu passe avant la purge, qui retire ses hachages. */
export async function passerTacheQuotidienne(maintenant = Date.now): Promise<Passage> {
  if (!(await prendreVerrou())) return { deja_en_cours: true }
  const echeance = maintenant() + ECHEANCE_MS
  const reste = () => maintenant() < echeance
  const etapes: Record<string, Etape> = {}
  const ETAPES: [string, () => Promise<unknown>][] = [
    ["rejeu_effacements", () => rejouerEffacements()],
    ["purge_effacements", () => purgerEffacements()],
    ["abandons", () => nettoyerAbandons(7, reste)],
    ["traces", () => purgerTraces()],
    ["liens_parent", () => purgerLiensParentSansAchat()],
    ["pannes", () => solderToutesPannes()],
    // Les copies de plus de 12 mois (contrat, 12.4).
    ["copies", () => purgerCopies()],
    // L'ancienne valeur d'un changement de la mémoire à 30 jours, les lignes de trace à 13 mois (memoire.ts, QS-9).
    ["memoire", () => elaguerMemoires(reste)],
    // Les résumés que la première question d'une conversation n'a pas faits (PLAN-SITE 8) : fermé sans CLAIRIERE_MEMOIRE=on.
    ["resumes", () => rattraperResumes(reste)],
    ["droits_expires", () => fermerDroitsExpires()],
    // Avant les effacements d'inactifs : un remboursement dû passe avant tout.
    ["retractations", () => finirRetractations()],
    ["inactifs", () => effacerInactifs(reste)],
    // En dernier : ce qui efface passe avant, et un envoi lent n'empêche jamais la rétention.
    ["rappels", () => envoyerRappels(maintenant, reste)],
  ]
  for (const [nom, faire] of ETAPES) {
    try {
      const valeur = await faire()
      // Une étape qui a échoué pour certains comptes le rend dans `echecs` : elle a tourné, et elle n'a pas réussi.
      etapes[nom] = { ok: !((valeur as { echecs?: number } | undefined)?.echecs), valeur: valeur ?? null }
    } catch (e) {
      console.error(JSON.stringify({ level: "error", tache: nom, erreur: (e as Error).message.slice(0, 160) }))
      if (sabotage("tache_panne_muette")) {
        etapes[nom] = { ok: true }
        continue
      }
      etapes[nom] = { ok: false }
    }
  }
  const ok = Object.values(etapes).every((e) => e.ok)
  await base().query(`UPDATE taches_passages SET fin_le = now(), etapes = $1, reussi_le = CASE WHEN $2 THEN now() ELSE reussi_le END WHERE tache = 'quotidienne'`, [JSON.stringify(etapes), ok])
  const enPanne = Object.entries(etapes).filter(([, e]) => !e.ok).map(([n]) => n)
  if (enPanne.length) await alerterMatteo("tache-quotidienne", `Tâche quotidienne : en panne sur ${enPanne.join(", ")}. Le reste a tourné. Détail au journal de Vercel.`)
  const revenus = Number(etapes.rejeu_effacements?.valeur ?? 0)
  // Un compte effacé ne revient jamais tout seul : c'est une restauration, ou un défaut.
  if (revenus > 0) await alerterMatteo("rejeu-effacements", `Rejeu des effacements : ${revenus} compte(s) effacé(s) étaient revenus en base, retirés.`)
  return { deja_en_cours: false, ok, etapes }
}

/** Plus rien n'arrive : secret absent, cron coupé, appels perdus. Lu à chaque avis de fin de tour, seul trafic certain ; une écriture conditionnelle, donc une alerte par jour au plus. Ne touche jamais au tour. */
export async function signalerTacheEnRetard(): Promise<void> {
  if (sabotage("tache_retard_muet")) return
  try {
    const { rows } = await base().query<{ reussi_le: Date }>(
      `UPDATE taches_passages SET alerte_retard_le = now()
       WHERE tache = 'quotidienne' AND reussi_le < now() - ($1 || ' hours')::interval AND (alerte_retard_le IS NULL OR alerte_retard_le < now() - interval '24 hours')
       RETURNING reussi_le`,
      [String(RETARD_HEURES)],
    )
    if (rows[0]) await alerterMatteo("tache-en-retard", `Tâche quotidienne : aucun passage réussi depuis le ${rows[0].reussi_le.toISOString()}. La rétention ne s'exécute pas. Voir docs/comptes/PROCEDURE-mise-en-service.md.`)
  } catch (e) {
    console.error(JSON.stringify({ level: "error", tache: "retard", erreur: (e as Error).message.slice(0, 160) }))
  }
}

export async function etatTacheQuotidienne() {
  const { rows } = await base().query(
    `SELECT debut_le, fin_le, reussi_le, etapes, reussi_le < now() - ($1 || ' hours')::interval AS en_retard FROM taches_passages WHERE tache = 'quotidienne'`,
    [String(RETARD_HEURES)],
  )
  return rows[0] ?? null
}

/** La liste des effacements vit dans la base qu'on restaure : à lire AVANT de restaurer, à remettre APRÈS (fiche de mise en service). */
export async function lireEffacements() {
  const { rows } = await base().query("SELECT compte_hache, efface_le, purger_le FROM effacements ORDER BY efface_le")
  return rows
}

export async function reinjecterEffacements(lignes: { compte_hache: string; efface_le: string; purger_le: string }[]): Promise<{ reinjectes: number; retires: number }> {
  let reinjectes = 0
  for (const l of lignes) {
    const { rowCount } = await base().query("INSERT INTO effacements (compte_hache, efface_le, purger_le) VALUES ($1, $2, $3) ON CONFLICT (compte_hache) DO NOTHING", [l.compte_hache, l.efface_le, l.purger_le])
    reinjectes += rowCount ?? 0
  }
  return { reinjectes, retires: await rejouerEffacements() }
}
