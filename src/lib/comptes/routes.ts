/**
 * Routes des comptes (docs/comptes/CONTRACT.md, section 7), montées par `src/app/api/[[...route]]/route.ts`. À part de ce fichier : il est commun aux deux Claudette.
 */
import { Hono } from "hono"

import { auth, CODES_AUTH } from "./auth"
import { transaction } from "./base"
import { envoyerCourriel, enProduction, lireCourriels } from "./courriel"
import { courrielAncienneAdresse, courrielParentSuppression, courrielSuppression } from "./gabarits"
import { lireMoi } from "./moi"
import { effacerCompte, modifierProfil, nettoyerAbandons, PatchProfilSchema, purgerEffacements } from "./profil"
import { resilierPourSuppression } from "./resiliation"
import { compteDepuisSession } from "./session"

export const comptes = new Hono()

const SESSION_REQUISE = { error: "Connexion requise.", code: "SESSION_REQUISE" } as const
const COOKIES_SESSION = ["better-auth.session_token", "__Secure-better-auth.session_token"]

/** La session n'existe plus en base : le cookie ne sert plus à rien, autant ne pas le laisser dans le navigateur. */
const effacerCookies = (reponse: { header: (nom: string, valeur: string, o?: { append?: boolean }) => void }) => {
  for (const nom of COOKIES_SESSION) reponse.header("set-cookie", `${nom}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${nom.startsWith("__Secure") ? "; Secure" : ""}`, { append: true })
}

comptes.on(["GET", "POST"], "/auth/*", async (c) => {
  const r = await auth().handler(c.req.raw)
  if (r.ok || !r.headers.get("content-type")?.includes("json")) return r
  // Codes du contrat (section 8) : l'écran ne dépend pas des noms de Better Auth.
  const corps = (await r.clone().json().catch(() => null)) as { code?: string; message?: string } | null
  const code = r.status === 429 ? "TROP_DE_CODES" : corps?.code ? CODES_AUTH[corps.code] : undefined
  if (!code) return r
  const entetes = new Headers(r.headers)
  entetes.delete("content-length")
  return new Response(JSON.stringify({ error: corps?.message ?? "Refusé.", code }), { status: r.status, headers: entetes })
})

comptes.get("/v1/moi", async (c) => {
  c.header("cache-control", "no-store")
  return c.json(await lireMoi(c.req.raw.headers))
})

comptes.patch("/v1/profil", async (c) => {
  const compte = await compteDepuisSession(c.req.raw.headers)
  if (!compte) return c.json(SESSION_REQUISE, 401)
  const lu = PatchProfilSchema.safeParse(await c.req.json().catch(() => null))
  if (!lu.success) return c.json({ error: "Profil invalide.", code: "VALIDATION_ERROR" }, 400)
  const r = await modifierProfil(compte.id, compte.email, lu.data)
  if (!r.ok) {
    if (r.supprime) effacerCookies(c)
    return c.json({ error: r.message, code: r.code }, r.statut)
  }
  return c.json(await lireMoi(c.req.raw.headers))
})

/** Code à la nouvelle adresse. Le greffon ne dit pas si l'adresse existe déjà : pas d'énumération (lu dans `routes.mjs`, 1.7.17). */
comptes.post("/v1/compte/email", async (c) => {
  if (!(await compteDepuisSession(c.req.raw.headers))) return c.json(SESSION_REQUISE, 401)
  const { email } = ((await c.req.json().catch(() => ({}))) ?? {}) as { email?: string }
  if (typeof email !== "string") return c.json({ error: "Adresse invalide.", code: "VALIDATION_ERROR" }, 400)
  try {
    await auth().api.requestEmailChangeEmailOTP({ body: { newEmail: email }, headers: c.req.raw.headers })
    return c.json({ ok: true })
  } catch {
    return c.json({ error: "Adresse invalide.", code: "VALIDATION_ERROR" }, 400)
  }
})

comptes.post("/v1/compte/email/confirmer", async (c) => {
  const compte = await compteDepuisSession(c.req.raw.headers)
  if (!compte) return c.json(SESSION_REQUISE, 401)
  const { email, code } = ((await c.req.json().catch(() => ({}))) ?? {}) as { email?: string; code?: string }
  if (typeof email !== "string" || typeof code !== "string") return c.json({ error: "Code invalide.", code: "CODE_INVALIDE" }, 400)
  try {
    await auth().api.changeEmailEmailOTP({ body: { newEmail: email, otp: code }, headers: c.req.raw.headers })
  } catch (e) {
    const brut = (e as { body?: { code?: string } }).body?.code
    return c.json({ error: "Code refusé.", code: (brut && CODES_AUTH[brut]) || "CODE_INVALIDE" }, 400)
  }
  await envoyerCourriel(courrielAncienneAdresse(compte.email)).catch((e) => console.error(JSON.stringify({ route: "/v1/compte/email/confirmer", erreur: (e as Error).message })))
  return c.json({ ok: true })
})

comptes.delete("/v1/compte", async (c) => {
  const compte = await compteDepuisSession(c.req.raw.headers)
  if (!compte) return c.json(SESSION_REQUISE, 401)
  const { emailParent } = await resilierPourSuppression(compte.id)
  await transaction((client) => effacerCompte(client, compte.id, compte.email))
  effacerCookies(c)
  // Après l'effacement : une panne d'envoi ne garde jamais un compte dont on a demandé la suppression.
  for (const m of [courrielSuppression(compte.email), ...(emailParent ? [courrielParentSuppression(emailParent)] : [])]) {
    await envoyerCourriel(m).catch((e) => console.error(JSON.stringify({ route: "/v1/compte", erreur: (e as Error).message })))
  }
  return c.json({ ok: true })
})

/** E-mails affichés sans envoi (contrat, section 9). Refusée en production, et ce refus a son test. */
comptes.get("/dev/courriels", async (c) => {
  if (enProduction() || (process.env.CLAIRIERE_COURRIEL ?? "affiche") !== "affiche") return c.json({ error: "Not found", code: "INTERNAL" }, 404)
  return c.json({ courriels: await lireCourriels(c.req.query("a") ?? "") })
})

/** Tâche protégée : onboardings abandonnés, hachages d'effacement périmés. Aucun cron posé (`vercel.json`) : c'est un geste de mise en service. */
comptes.post("/v1/taches/nettoyage", async (c) => {
  const secret = process.env.CLAIRIERE_TACHES_SECRET
  if (!secret || c.req.header("authorization") !== `Bearer ${secret}`) return c.json({ error: "Refusé.", code: "INTERNAL" }, 401)
  const abandons = await nettoyerAbandons()
  await purgerEffacements()
  return c.json({ abandons })
})
