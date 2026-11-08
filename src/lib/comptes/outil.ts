/**
 * L'outil de Matteo (étude v2, section 4) : attribuer un droit, créer un code, bloquer, lever une pause, voir un compte. Derrière `CLAIRIERE_OUTIL_SECRET`, jamais de texte de conversation, jamais la date de
 * naissance. Passe par des routes, pas par un accès à la base : le poste de Matteo n'a pas à détenir les accès de prod. Ligne de commande : `scripts/comptes/outil.mjs`.
 */
import { timingSafeEqual } from "node:crypto"

import { Hono } from "hono"
import { z } from "zod"

import { base } from "./base"
import { sujetDe } from "./billet"
import { creerCode } from "./codes"
import { pauseActive, solderToutesPannes } from "./compteur"
import { droitOuvert, fermerDroit, ouvrirDroit } from "./droits"
import { envoyerCourriel } from "./courriel"
import { courrielDroitOuvert } from "./gabarits"
import { offreDuCompte } from "./offres"
import { etatTacheQuotidienne } from "./taches"

export const outil = new Hono()

export const sujetDuCompte = (id: string) => sujetDe(`compte:${id}`, process.env.CLAIRIERE_SUJET_SECRET ?? "")

function autorise(entete: string | undefined): boolean {
  const secret = process.env.CLAIRIERE_OUTIL_SECRET
  if (!secret || !entete) return false
  const a = Buffer.from(entete)
  const b = Buffer.from(`Bearer ${secret}`)
  return a.length === b.length && timingSafeEqual(a, b)
}

outil.use("*", async (c, next) => {
  if (!autorise(c.req.header("authorization"))) return c.json({ error: "Refusé.", code: "INTERNAL" }, 401)
  await next()
})

async function compteParEmail(email: string): Promise<{ id: string; email: string } | null> {
  const { rows } = await base().query<{ id: string; email: string }>("SELECT id, email FROM comptes WHERE email = $1", [email.trim().toLowerCase()])
  return rows[0] ?? null
}

const EmailSchema = z.object({ email: z.string().min(3).max(200) })
const INCONNU = { error: "Compte inconnu.", code: "VALIDATION_ERROR" } as const

outil.get("/compte", async (c) => {
  const compte = await compteParEmail(c.req.query("email") ?? "")
  if (!compte) return c.json(INCONNU, 404)
  const sujet = sujetDuCompte(compte.id)
  const [droit, pause, profil, semaine] = await Promise.all([
    droitOuvert(compte.id),
    pauseActive(base(), sujet),
    base().query("SELECT classe, voie, majeur_le > current_date AS mineur, onboarding_fini_le FROM profils WHERE compte_id = $1", [compte.id]),
    base().query(
      `SELECT count(*) FILTER (WHERE cree_le > now() - interval '1 day')::int AS tours_24h, count(*)::int AS tours_7j, coalesce(round(sum(cout_usd), 2), 0)::float AS cout_7j
       FROM tours WHERE sujet = $1 AND cree_le > now() - interval '7 days'`,
      [sujet],
    ),
  ])
  return c.json({ email: compte.email, droit, pause, profil: profil.rows[0] ?? null, usage: semaine.rows[0] })
})

outil.post("/attribuer", async (c) => {
  const lu = EmailSchema.extend({ offre: z.enum(["mois", "pack"]), jusquau: z.string().datetime({ offset: true }).optional() }).safeParse(await c.req.json().catch(() => null))
  if (!lu.success) return c.json({ error: "Demande invalide.", code: "VALIDATION_ERROR" }, 400)
  const compte = await compteParEmail(lu.data.email)
  if (!compte) return c.json(INCONNU, 404)
  const droit = await ouvrirDroit({
    compteId: compte.id, source: "attribution", offre: lu.data.offre, payeur: "eleve", cleIdempotence: `attribution:${compte.id}:${Date.now()}`,
    ...(lu.data.jusquau ? { finLe: new Date(lu.data.jusquau) } : {}),
  })
  await envoyerCourriel(courrielDroitOuvert(compte.email, await offreDuCompte(compte.id, droit.offre))).catch(() => {})
  return c.json({ droit })
})

outil.post("/retirer", async (c) => {
  const lu = EmailSchema.safeParse(await c.req.json().catch(() => null))
  if (!lu.success) return c.json({ error: "Demande invalide.", code: "VALIDATION_ERROR" }, 400)
  const compte = await compteParEmail(lu.data.email)
  if (!compte) return c.json(INCONNU, 404)
  await fermerDroit({ compteId: compte.id, motif: "fin", cleIdempotence: `retrait:${compte.id}:${Date.now()}` })
  return c.json({ ok: true })
})

outil.post("/code", async (c) => {
  const lu = z.object({ offre: z.enum(["mois", "pack"]), jusquau: z.string().datetime({ offset: true }).optional(), utilisations: z.number().int().min(1).max(1000).optional(), note: z.string().max(200).optional() }).safeParse(await c.req.json().catch(() => null))
  if (!lu.success) return c.json({ error: "Demande invalide.", code: "VALIDATION_ERROR" }, 400)
  const code = await creerCode({ offre: lu.data.offre, ...(lu.data.jusquau ? { finLe: new Date(lu.data.jusquau) } : {}), ...(lu.data.utilisations ? { utilisations: lu.data.utilisations } : {}), ...(lu.data.note ? { note: lu.data.note } : {}) })
  return c.json({ code })
})

outil.post("/bloquer", async (c) => {
  const lu = EmailSchema.safeParse(await c.req.json().catch(() => null))
  if (!lu.success) return c.json({ error: "Demande invalide.", code: "VALIDATION_ERROR" }, 400)
  const compte = await compteParEmail(lu.data.email)
  if (!compte) return c.json(INCONNU, 404)
  await base().query("INSERT INTO pauses (compte_id, sujet, motif) VALUES ($1, $2, 'blocage')", [compte.id, sujetDuCompte(compte.id)])
  return c.json({ ok: true })
})

/** Lève tout ce qui tient le compte : le blocage, et la pause du jour. La question repart tout de suite : le compteur de coût du jour est remis à zéro. */
outil.post("/lever", async (c) => {
  const lu = EmailSchema.safeParse(await c.req.json().catch(() => null))
  if (!lu.success) return c.json({ error: "Demande invalide.", code: "VALIDATION_ERROR" }, 400)
  const compte = await compteParEmail(lu.data.email)
  if (!compte) return c.json(INCONNU, 404)
  const sujet = sujetDuCompte(compte.id)
  const { rowCount } = await base().query("UPDATE pauses SET leve_le = now(), levee_par = 'matteo' WHERE sujet = $1 AND (leve_le IS NULL OR leve_le > now())", [sujet])
  await base().query("DELETE FROM couts_jour WHERE sujet = $1 AND jour = (now() AT TIME ZONE 'Europe/Paris')::date", [sujet])
  return c.json({ levees: rowCount })
})

outil.get("/pauses", async (c) => {
  const { rows } = await base().query(
    `SELECT c.email, p.motif, p.depuis, p.leve_le FROM pauses p LEFT JOIN comptes c ON c.id = p.compte_id WHERE p.leve_le IS NULL OR p.leve_le > now() ORDER BY p.depuis DESC LIMIT 200`,
  )
  return c.json({ pauses: rows })
})

outil.get("/jour", async (c) => {
  const { rows } = await base().query(
    `SELECT count(*)::int AS tours, count(*) FILTER (WHERE commercial = 1)::int AS questions, coalesce(round(sum(cout_usd), 2), 0)::float AS cout_usd, count(DISTINCT sujet)::int AS sujets
     FROM tours WHERE jour = (now() AT TIME ZONE 'Europe/Paris')::date`,
  )
  return c.json({ ...rows[0], pannes_soldees: await solderToutesPannes(), tache_quotidienne: await etatTacheQuotidienne(), base: await etatBase() })
})

/** Vu depuis la fonction qui sert le site : le seul endroit où le trajet réel vers la base se mesure, et où le chiffrement de cette connexion-là se lit. */
export async function etatBase() {
  const debut = performance.now()
  await base().query("SELECT 1")
  const aller_retour_ms = Math.round(performance.now() - debut)
  const { rows } = await base().query<{ connexions: number; max_connexions: number; chiffree: boolean }>(
    `SELECT (SELECT count(*)::int FROM pg_stat_activity WHERE backend_type = 'client backend') AS connexions,
            current_setting('max_connections')::int AS max_connexions,
            (SELECT ssl FROM pg_stat_ssl WHERE pid = pg_backend_pid()) AS chiffree`,
  )
  return { aller_retour_ms, ...rows[0] }
}
