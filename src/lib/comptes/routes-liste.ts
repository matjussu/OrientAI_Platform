/**
 * Routes de Ma liste sur le compte (ordre 2026-11-14-1855, lot 2 ; PLAN-SITE v4, section 3), montées sous `/v1/liste` par routes.ts. Fermées
 * (404) tant que `CLAIRIERE_MEMOIRE` ne vaut pas `on` ou que la migration 0014 manque : le navigateur garde alors sa liste locale, comme avant.
 * L'interrupteur de la mémoire ne les ferme pas : la liste est celle de l'élève, éteindre ne l'efface pas (D4).
 *
 * GET  /         la liste du compte
 * POST /gestes   ajouter, retirer, remettre, rafraîchir les instantanés ; 409 `LISTE_PLEINE` au plafond (200)
 * POST /import   la liste de l'appareil, après le oui de l'élève (QS-8)
 */
import { Hono } from "hono"

import { base } from "./base"
import { appliquerGesteListe, changerListe, GesteListeSchema, ImportListeSchema, importerItems, lireListe, PLAFOND_LISTE, pourLeNavigateur } from "./liste"
import { memoireOuverte, tablesMemoire } from "./memoire"
import { compteDepuisSession } from "./session"

export const listeRoutes = new Hono()

const SESSION_REQUISE = { error: "Connexion requise.", code: "SESSION_REQUISE" } as const

/** Ma liste vit sur le compte : la variable posée et la 0014 jouée. Lu aussi par `/moi` (`liste_compte`), pour que le navigateur le sache. */
export const listeSurLeCompte = async () => memoireOuverte() && (await tablesMemoire(base()))

listeRoutes.use("*", async (c, suite) => {
  if (!(await listeSurLeCompte())) return c.json({ error: "Not found", code: "INTERNAL" }, 404)
  c.header("cache-control", "no-store")
  await suite()
})

listeRoutes.get("/", async (c) => {
  const compte = await compteDepuisSession(c.req.raw.headers)
  if (!compte) return c.json(SESSION_REQUISE, 401)
  return c.json(pourLeNavigateur(await lireListe(compte.id)))
})

listeRoutes.post("/gestes", async (c) => {
  const compte = await compteDepuisSession(c.req.raw.headers)
  if (!compte) return c.json(SESSION_REQUISE, 401)
  const lu = GesteListeSchema.safeParse(await c.req.json().catch(() => null))
  if (!lu.success) return c.json({ error: "Geste invalide.", code: "VALIDATION_ERROR" }, 400)
  const { l, r } = await changerListe(compte.id, (x, le) => appliquerGesteListe(x, lu.data, le))
  if (r === "pleine") return c.json({ error: `Votre liste est pleine (${PLAFOND_LISTE} formations).`, code: "LISTE_PLEINE", ...pourLeNavigateur(l) }, 409)
  return c.json(pourLeNavigateur(l))
})

listeRoutes.post("/import", async (c) => {
  const compte = await compteDepuisSession(c.req.raw.headers)
  if (!compte) return c.json(SESSION_REQUISE, 401)
  const lu = ImportListeSchema.safeParse(await c.req.json().catch(() => null))
  if (!lu.success) return c.json({ error: "Import invalide.", code: "VALIDATION_ERROR" }, 400)
  const { l, r } = await changerListe(compte.id, (x, le) => importerItems(x, lu.data.items, le))
  return c.json({ ...pourLeNavigateur(l), ...r })
})
