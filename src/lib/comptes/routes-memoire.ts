/**
 * Routes de « Ce que Claire sait de vous » (ordre 2026-11-14-1855, lot 1 ; PLAN-SITE v4, sections 4 et 5), montées sous `/v1/memoire` par
 * routes.ts. Fermées (404, comme une route qui n'existe pas) tant que `CLAIRIERE_MEMOIRE` ne vaut pas `on` ou que la migration 0014 manque.
 * L'interrupteur passe par `PATCH /v1/profil` (`memoire`), comme les notifications.
 *
 * GET  /            ce que Claire sait, pour la feuille ; mémoire éteinte : `{ allumee: false }` et rien d'autre
 * POST /gestes      modifier, ajouter, retirer, annuler, retirer un résumé ; 409 `MEMOIRE_ETEINTE` si l'interrupteur est éteint
 * POST /oublier     « Tout oublier » : la mémoire et les reprises partent, l'interrupteur reste allumé
 */
import { Hono } from "hono"

import { base } from "./base"
import { appliquerGeste, changerMemoire, estRefus, GesteSchema, lireMemoire, memoireOuverte, tablesMemoire, toutOublier, vueMemoire } from "./memoire"
import { compteDepuisSession } from "./session"

export const memoireRoutes = new Hono()

const INTROUVABLE = { error: "Not found", code: "INTERNAL" } as const
const SESSION_REQUISE = { error: "Connexion requise.", code: "SESSION_REQUISE" } as const
const STATUT_REFUS = { VALIDATION_ERROR: 400, INTROUVABLE: 404, LISTE_PLEINE: 409, NON_ANNULABLE: 409 } as const

memoireRoutes.use("*", async (c, suite) => {
  if (!memoireOuverte() || !(await tablesMemoire(base()))) return c.json(INTROUVABLE, 404)
  c.header("cache-control", "no-store")
  await suite()
})

async function allumee(compteId: string): Promise<boolean> {
  const { rows } = await base().query<{ memoire: boolean }>("SELECT memoire FROM profils WHERE compte_id = $1", [compteId])
  return rows[0]?.memoire ?? true
}

async function vue(compteId: string) {
  if (!(await allumee(compteId))) return { allumee: false as const }
  return { allumee: true as const, ...vueMemoire(await lireMemoire(compteId), new Date()) }
}

memoireRoutes.get("/", async (c) => {
  const compte = await compteDepuisSession(c.req.raw.headers)
  if (!compte) return c.json(SESSION_REQUISE, 401)
  return c.json(await vue(compte.id))
})

memoireRoutes.post("/gestes", async (c) => {
  const compte = await compteDepuisSession(c.req.raw.headers)
  if (!compte) return c.json(SESSION_REQUISE, 401)
  const lu = GesteSchema.safeParse(await c.req.json().catch(() => null))
  if (!lu.success) return c.json({ error: "Geste invalide.", code: "VALIDATION_ERROR" }, 400)
  if (!(await allumee(compte.id))) return c.json({ error: "Claire ne retient rien en ce moment.", code: "MEMOIRE_ETEINTE" }, 409)
  const r = await changerMemoire(compte.id, (m, maintenant) => appliquerGeste(m, lu.data, maintenant))
  if (estRefus(r)) return c.json({ error: r.message, code: r.refus }, STATUT_REFUS[r.refus])
  return c.json(await vue(compte.id))
})

memoireRoutes.post("/oublier", async (c) => {
  const compte = await compteDepuisSession(c.req.raw.headers)
  if (!compte) return c.json(SESSION_REQUISE, 401)
  await toutOublier(compte.id)
  return c.json(await vue(compte.id))
})
