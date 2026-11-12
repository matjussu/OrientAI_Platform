/**
 * Ce que la console lit (cadrage du 08/11, section 4 ; décisions 14668). Règle de ce fichier : aucune requête ne lit `conversations`, `prenom_chiffre`,
 * `naissance_chiffree`, `cles_comptes`, ni l'adresse IP des sessions, et rien ici ne déchiffre. Garantie tenue par `console.test.ts`, qui sait échouer
 * (leviers `console_fuite_prenom`, `console_fuite_conversation`).
 */
import { base } from "../base"
import { sabotage } from "../sabotage"

const n = (v: unknown) => Number(v ?? 0)

export async function lireTableau() {
  const { rows } = await base().query(`
    SELECT
      (SELECT count(*) FROM comptes) AS comptes,
      (SELECT count(*) FROM comptes WHERE email_verifie) AS verifies,
      (SELECT count(*) FROM comptes WHERE cree_le > now() - interval '7 days') AS inscrits_7j,
      (SELECT count(*) FROM profils WHERE onboarding_fini_le IS NOT NULL) AS profils_finis,
      (SELECT count(*) FROM profils WHERE derniere_activite > now() - interval '7 days') AS actifs_7j,
      (SELECT count(*) FROM profils WHERE derniere_activite > now() - interval '30 days') AS actifs_30j,
      (SELECT coalesce(comptes, 0) FROM activite_jours WHERE jour = (now() AT TIME ZONE 'Europe/Paris')::date) AS actifs_aujourdhui,
      (SELECT count(*) FROM profils WHERE majeur_le > current_date) AS mineurs,
      (SELECT count(*) FROM profils WHERE majeur_le <= current_date) AS majeurs,
      (SELECT count(*) FROM profils WHERE majeur_le IS NULL) AS age_inconnu,
      (SELECT count(*) FROM tours WHERE commercial = 1 AND jour = (now() AT TIME ZONE 'Europe/Paris')::date) AS questions_aujourdhui,
      (SELECT count(*) FROM tours WHERE commercial = 1 AND cree_le > now() - interval '7 days') AS questions_7j,
      (SELECT count(*) FROM tours WHERE commercial = 1 AND cree_le > now() - interval '7 days' AND compte_id IS NULL) AS questions_7j_sans_compte,
      (SELECT coalesce(round(sum(cout_usd), 2), 0) FROM tours WHERE cree_le > now() - interval '7 days') AS cout_usd_7j,
      (SELECT count(*) FROM pauses WHERE leve_le IS NULL OR leve_le > now()) AS pauses_actives,
      (SELECT count(*) FROM codes_premium WHERE desactive_le IS NULL AND utilisations < utilisations_max AND (expire_le IS NULL OR expire_le > now())) AS codes_utilisables`)
  const r = rows[0]
  const { rows: droits } = await base().query<{ offre: string; source: string; payeur: string; n: number }>(
    `SELECT offre, source, payeur, count(*)::int AS n FROM droits WHERE ferme_le IS NULL AND (fin_le IS NULL OR fin_le > now()) GROUP BY 1, 2, 3 ORDER BY 1, 2, 3`,
  )
  return {
    comptes: n(r.comptes), verifies: n(r.verifies), inscrits_7j: n(r.inscrits_7j), profils_finis: n(r.profils_finis),
    actifs_aujourdhui: n(r.actifs_aujourdhui), actifs_7j: n(r.actifs_7j), actifs_30j: n(r.actifs_30j),
    mineurs: n(r.mineurs), majeurs: n(r.majeurs), age_inconnu: n(r.age_inconnu),
    questions_aujourdhui: n(r.questions_aujourdhui), questions_7j: n(r.questions_7j), questions_7j_sans_compte: n(r.questions_7j_sans_compte),
    cout_usd_7j: Number(r.cout_usd_7j), pauses_actives: n(r.pauses_actives), codes_utilisables: n(r.codes_utilisables),
    droits_ouverts: droits,
  }
}

/** Semaines de Paris, lundi en tête. Les actifs par jour démarrent au déploiement de la migration 0007 : avant, il n'y a rien à lire. */
export async function lireCourbes(semaines = 12, jours = 60) {
  const s = Math.min(Math.max(semaines, 1), 104)
  const j = Math.min(Math.max(jours, 1), 400)
  const { rows: parSemaine } = await base().query(
    `WITH semaines AS (
       SELECT generate_series(date_trunc('week', (now() AT TIME ZONE 'Europe/Paris')::date) - ($1::int - 1) * interval '1 week',
                              date_trunc('week', (now() AT TIME ZONE 'Europe/Paris')::date), interval '1 week')::date AS semaine)
     SELECT s.semaine::text,
       (SELECT count(*)::int FROM comptes c WHERE date_trunc('week', (c.cree_le AT TIME ZONE 'Europe/Paris'))::date = s.semaine) AS inscriptions,
       (SELECT count(*)::int FROM tours t WHERE t.commercial = 1 AND date_trunc('week', t.jour)::date = s.semaine) AS questions,
       (SELECT count(DISTINCT t.compte_id)::int FROM tours t WHERE t.commercial = 1 AND date_trunc('week', t.jour)::date = s.semaine) AS comptes_questionneurs,
       (SELECT coalesce(round(sum(t.cout_usd), 2), 0)::float FROM tours t WHERE date_trunc('week', t.jour)::date = s.semaine) AS cout_usd
     FROM semaines s ORDER BY s.semaine`,
    [s],
  )
  const { rows: parJour } = await base().query(
    `SELECT jour::text, comptes FROM activite_jours WHERE jour > (now() AT TIME ZONE 'Europe/Paris')::date - $1::int ORDER BY jour`,
    [j],
  )
  return { semaines: parSemaine, actifs_par_jour: parJour }
}

const OFFRES = ["gratuit", "mois", "pack"] as const
export type FiltreOffre = (typeof OFFRES)[number]
export const estOffre = (v: string | undefined): v is FiltreOffre => OFFRES.includes(v as FiltreOffre)

/** Une recherche dans l'adresse, sans joker : `%` et `_` tapés sont cherchés tels quels. */
const motif = (q: string) => `%${q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`

const DROIT_OUVERT = `SELECT offre, source, payeur, fin_le FROM droits WHERE compte_id = c.id AND ferme_le IS NULL AND (fin_le IS NULL OR fin_le > now()) ORDER BY id DESC LIMIT 1`
const CODE_DU_COMPTE = `SELECT split_part(x.cle_idempotence, ':', 2) FROM droits x WHERE x.compte_id = c.id AND x.source = 'code' ORDER BY x.id DESC LIMIT 1`

export async function lireComptes(o: { q?: string; offre?: FiltreOffre; page?: number; parPage?: number }) {
  const parPage = Math.min(Math.max(o.parPage ?? 50, 1), 200)
  const page = Math.max(o.page ?? 1, 1)
  const filtres = `($1::text IS NULL OR c.email ILIKE $1) AND ($2::text IS NULL OR ($2 = 'gratuit' AND d.offre IS NULL) OR d.offre = $2)`
  const valeurs = [o.q?.trim() ? motif(o.q.trim().toLowerCase()) : null, o.offre ?? null]
  const { rows } = await base().query(
    `SELECT c.id, c.email, c.email_verifie, c.cree_le, p.classe, p.voie,
       CASE WHEN p.majeur_le IS NULL THEN NULL ELSE p.majeur_le > current_date END AS mineur,
       (p.onboarding_fini_le IS NOT NULL) AS profil_fini, p.derniere_activite,
       d.offre, d.source, d.payeur, d.fin_le,
       (SELECT count(*)::int FROM tours t WHERE t.compte_id = c.id AND t.commercial = 1 AND t.cree_le > now() - interval '7 days') AS questions_7j,
       (${CODE_DU_COMPTE}) AS code_hache
     FROM comptes c LEFT JOIN profils p ON p.compte_id = c.id LEFT JOIN LATERAL (${DROIT_OUVERT}) d ON true
     WHERE ${filtres}
     ORDER BY c.cree_le DESC, c.id LIMIT $3 OFFSET $4`,
    [...valeurs, parPage, (page - 1) * parPage],
  )
  const { rows: total } = await base().query<{ n: number }>(
    `SELECT count(*)::int AS n FROM comptes c LEFT JOIN LATERAL (${DROIT_OUVERT}) d ON true WHERE ${filtres}`,
    valeurs,
  )
  return { comptes: rows, total: total[0].n, page, par_page: parPage }
}

export async function lireCompte(id: string) {
  const { rows } = await base().query(
    `SELECT c.id, c.email, c.email_verifie, c.cree_le, p.classe, p.voie,
       CASE WHEN p.majeur_le IS NULL THEN NULL ELSE p.majeur_le > current_date END AS mineur,
       p.onboarding_fini_le, p.notifications, p.derniere_activite, p.avis_effacement_le
       ${sabotage("console_fuite_prenom") ? ", p.prenom_chiffre" : ""}
     FROM comptes c LEFT JOIN profils p ON p.compte_id = c.id WHERE c.id = $1`,
    [id],
  )
  if (!rows[0]) return null
  const [droits, parents, consentements, pauses, rappels, sessions, usage, prevenir, fuite] = await Promise.all([
    base().query(
      `SELECT id, source, offre, payeur, debut_le, fin_le, fin_prevue, ferme_le, motif_fermeture, (stripe_abonnement IS NOT NULL) AS abonnement_stripe,
         CASE WHEN source = 'code' THEN split_part(cle_idempotence, ':', 2) END AS code_hache
       FROM droits WHERE compte_id = $1 ORDER BY id DESC`,
      [id],
    ),
    base().query("SELECT email_parent, offre, etat, expire_le, cree_le FROM liens_parent WHERE compte_id = $1 ORDER BY cree_le DESC", [id]),
    base().query("SELECT sujet, version_texte, valeur, donne_le FROM consentements WHERE compte_id = $1 ORDER BY donne_le DESC", [id]),
    base().query("SELECT motif, depuis, leve_le, levee_par FROM pauses WHERE compte_id = $1 ORDER BY depuis DESC", [id]),
    base().query("SELECT rappel, envoye_le FROM rappels_envoyes WHERE compte_id = $1 ORDER BY envoye_le DESC", [id]),
    base().query<{ vivantes: number; total: number }>("SELECT count(*) FILTER (WHERE expire_le > now())::int AS vivantes, count(*)::int AS total FROM sessions WHERE compte_id = $1", [id]),
    base().query(
      `SELECT count(*) FILTER (WHERE commercial = 1 AND cree_le > now() - interval '1 day')::int AS questions_24h,
              count(*) FILTER (WHERE commercial = 1 AND cree_le > now() - interval '7 days')::int AS questions_7j,
              count(*) FILTER (WHERE commercial = 1)::int AS questions_total,
              coalesce(round(sum(cout_usd) FILTER (WHERE cree_le > now() - interval '7 days'), 2), 0)::float AS cout_usd_7j,
              max(cree_le) AS derniere_question
       FROM tours WHERE compte_id = $1`,
      [id],
    ),
    base().query("SELECT sujet, cree_le FROM me_prevenir WHERE compte_id = $1", [id]),
    sabotage("console_fuite_conversation") ? base().query("SELECT donnees_chiffrees FROM conversations WHERE compte_id = $1", [id]) : Promise.resolve({ rows: [] }),
  ])
  return {
    compte: rows[0],
    droits: droits.rows, liens_parent: parents.rows, consentements: consentements.rows, pauses: pauses.rows, rappels: rappels.rows,
    sessions: sessions.rows[0], usage: usage.rows[0], me_prevenir: prevenir.rows,
    ...(fuite.rows.length ? { conversations: fuite.rows } : {}),
  }
}

export async function lireCodes() {
  const { rows } = await base().query(
    `SELECT p.code_hache, p.offre, p.note, p.fin_le, p.utilisations, p.utilisations_max, p.expire_le, p.desactive_le, p.cree_le,
       (p.code_chiffre IS NOT NULL) AS revisible,
       CASE WHEN p.desactive_le IS NOT NULL THEN 'desactive' WHEN p.expire_le IS NOT NULL AND p.expire_le <= now() THEN 'expire'
            WHEN p.utilisations >= p.utilisations_max THEN 'epuise' ELSE 'utilisable' END AS etat,
       coalesce((SELECT json_agg(json_build_object('id', c.id, 'email', c.email, 'le', d.cree_le, 'ouvert', d.ferme_le IS NULL) ORDER BY d.cree_le)
                 FROM droits d JOIN comptes c ON c.id = d.compte_id
                 WHERE d.source = 'code' AND split_part(d.cle_idempotence, ':', 2) = p.code_hache), '[]'::json) AS comptes
     FROM codes_premium p ORDER BY p.cree_le DESC`,
  )
  return { codes: rows }
}

export async function lireJournal(limite = 200) {
  const { rows } = await base().query(
    `SELECT j.id, j.le, j.action, j.compte_id, c.email, j.code_hache, j.details
     FROM journal_console j LEFT JOIN comptes c ON c.id = j.compte_id ORDER BY j.id DESC LIMIT $1`,
    [Math.min(Math.max(limite, 1), 1000)],
  )
  return { journal: rows }
}

/**
 * « Ce qu'ils demandent » (ordre 2026-11-12-1325, page 1 de la console ; conception, section 5). Rien que des agrégats de `comptages` et de
 * `comptages_signalements` (migration 0012) : aucune ligne n'est rendue une à une, ni dans son ordre d'arrivée (le risque restant de la
 * migration 0012 porte sur cet ordre). Pas de texte : ces tables n'en ont pas.
 *
 * Un tour « en échec » : rien trouvé dans le corpus, reformulé au tour suivant, ou quitté par l'élève (conception, section 5). Les
 * signalements arrivent à part (contrat, 12.5), par semaine, thème et classe ; ils ne se filtrent pas par version, le moteur ne la rend pas.
 */
export async function lireDemandes(o: { semaines?: number; classe?: string | null; version?: string | null }) {
  const s = Math.min(Math.max(o.semaines ?? 12, 1), 104)
  const classe = o.classe || null
  const version = o.version || null
  const debut = `date_trunc('week', (now() AT TIME ZONE 'Europe/Paris')::date) - ($1::int - 1) * interval '1 week'`
  const filtre = `jour >= ${debut} AND ($2::text IS NULL OR classe = $2) AND ($3::text IS NULL OR version = $3)`
  const ECHEC = `(rien_trouve OR reformulation OR fin = 'quitte')`
  const [semaines, parTheme, parSemaine, parVersion, signalements, filtres] = await Promise.all([
    base().query<{ semaine: string }>(
      `SELECT generate_series(${debut}, date_trunc('week', (now() AT TIME ZONE 'Europe/Paris')::date), interval '1 week')::date::text AS semaine`,
      [s],
    ),
    base().query(
      `SELECT theme, count(*)::int AS volume, count(*) FILTER (WHERE ${ECHEC})::int AS echecs, count(*) FILTER (WHERE rien_trouve)::int AS rien_trouve,
         count(*) FILTER (WHERE reformulation)::int AS reformulations, count(*) FILTER (WHERE fin = 'quitte')::int AS abandons,
         count(*) FILTER (WHERE sensible)::int AS sensibles, count(*) FILTER (WHERE sante_ecartee)::int AS sante_ecartee
       FROM comptages WHERE ${filtre} GROUP BY theme ORDER BY volume DESC, theme`,
      [s, classe, version],
    ),
    base().query(
      `SELECT date_trunc('week', jour)::date::text AS semaine, theme, count(*)::int AS volume, count(*) FILTER (WHERE ${ECHEC})::int AS echecs,
         count(*) FILTER (WHERE sante_ecartee)::int AS sante_ecartee
       FROM comptages WHERE ${filtre} GROUP BY 1, 2 ORDER BY 1, 2`,
      [s, classe, version],
    ),
    base().query(
      `SELECT coalesce(version, 'inconnue') AS version, theme, count(*)::int AS volume, count(*) FILTER (WHERE ${ECHEC})::int AS echecs
       FROM comptages WHERE jour >= ${debut} AND ($2::text IS NULL OR classe = $2) GROUP BY 1, 2 ORDER BY 1, 2`,
      [s, classe],
    ),
    base().query(
      `SELECT semaine::text, theme, sum(nombre)::int AS nombre FROM comptages_signalements
       WHERE semaine >= ${debut} AND ($2::text IS NULL OR classe = $2) GROUP BY 1, 2 ORDER BY 1, 2`,
      [s, classe],
    ),
    base().query<{ classes: string[] | null; versions: string[] | null }>(
      `SELECT array_agg(DISTINCT classe ORDER BY classe) AS classes, array_agg(DISTINCT version ORDER BY version) FILTER (WHERE version IS NOT NULL) AS versions
       FROM comptages WHERE jour >= ${debut}`,
      [s],
    ),
  ])
  return {
    semaines: semaines.rows.map((r) => r.semaine),
    filtres: { classes: filtres.rows[0]?.classes ?? [], versions: filtres.rows[0]?.versions ?? [] },
    themes: parTheme.rows,
    par_semaine: parSemaine.rows,
    par_version: parVersion.rows,
    signalements: signalements.rows,
  }
}
