/**
 * Routes de « Ce que Claire sait de vous » (ordre 2026-11-14-1855, lot 1 ; PLAN-SITE v4, sections 4 et 5), montées sous `/v1/memoire` par
 * routes.ts. Fermées (404, comme une route qui n'existe pas) tant que `CLAIRIERE_MEMOIRE` ne vaut pas `on` ou que la migration 0014 manque.
 * L'interrupteur passe par `PATCH /v1/profil` (`memoire`), comme les notifications.
 *
 * GET  /            ce que Claire sait, pour la feuille ; mémoire éteinte : `{ allumee: false }` et rien d'autre
 * POST /gestes      modifier, ajouter, retirer, annuler, retirer un résumé ; 409 `MEMOIRE_ETEINTE` si l'interrupteur est éteint
 * POST /oublier     « Tout oublier » : la mémoire et les reprises partent, l'interrupteur reste allumé
 * POST /reponse     le Oui ou le Non d'un bouton sous la réponse (lot 6, reponses-memoire.ts) ; mémoire éteinte comprise
 */
import { Hono } from "hono"

import { base } from "./base"
import { appliquerGeste, changerMemoire, estRefus, GesteSchema, lireMemoire, memoireOuverte, tablesMemoire, toutOublier, vueMemoire } from "./memoire"
import { CLASSE_VERS_PROFIL } from "./memoire-libelles"
import { repondreProposition } from "./reponses-memoire"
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

async function profil(compteId: string): Promise<{ memoire: boolean; classe: string | null }> {
  const { rows } = await base().query<{ memoire: boolean; classe: string | null }>("SELECT memoire, classe FROM profils WHERE compte_id = $1", [compteId])
  return { memoire: rows[0]?.memoire ?? true, classe: rows[0]?.classe ?? null }
}
const allumee = async (compteId: string) => (await profil(compteId)).memoire

/**
 * `annee_differe` : la mémoire dit une autre année ou un autre statut que la classe du compte (lue comme le moteur la lit, CONTRAT 4.4).
 * La feuille ne montre « Votre année, selon Claire » que dans ce cas : sinon une seule classe à l'écran (PLAN-SITE 5).
 */
async function vue(compteId: string) {
  const p = await profil(compteId)
  if (!p.memoire) return { allumee: false as const }
  const v = vueMemoire(await lireMemoire(compteId), new Date())
  const attendu = CLASSE_VERS_PROFIL[p.classe ?? ""] ?? { niveau_actuel: null, statut: null }
  const differe = (champ: "niveau_actuel" | "statut") => {
    const r = v.rubriques.find((x) => x.champ === champ)
    return Boolean(r && r.elements[0]?.valeur !== attendu[champ])
  }
  return { allumee: true as const, ...v, annee_differe: differe("niveau_actuel") || differe("statut") }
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

memoireRoutes.post("/reponse", async (c) => {
  const compte = await compteDepuisSession(c.req.raw.headers)
  if (!compte) return c.json(SESSION_REQUISE, 401)
  const r = await repondreProposition(compte.id, await c.req.json().catch(() => null))
  if (r.statut === 200) return c.json({ reponse: r.reponse, allumee: r.allumee, deja: r.deja })
  return c.json({ error: r.code === "AVIS_ATTENDU" ? "Un instant." : r.code === "PROPOSITION_EXPIREE" ? "Ce changement n'est plus possible ici." : "Refusé.", code: r.code }, r.statut)
})
