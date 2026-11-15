/**
 * Routes des comptes (docs/comptes/CONTRACT.md, section 7), montées par `src/app/api/[[...route]]/route.ts`. À part de ce fichier : il est commun aux deux Claudette.
 */
import { timingSafeEqual } from "node:crypto"

import { Hono } from "hono"
import { z } from "zod"

import { alerterMatteo } from "./alertes"
import { auth, CODES_AUTH } from "./auth"
import { AvisSchema, avisSigneValide, lireComptage } from "./avis"
import { comptageActif, ecrireComptage } from "./comptage"
import { ecarterSansCasser, recevoirCopie } from "./copies"
import { base, transaction } from "./base"
import { utiliserCode } from "./codes"
import { lireCompteur, solderAvis } from "./compteur"
import { EcritureSchema, ecrireConversation, exporterDonnees, importerConversations, ImportSchema, lireConversations, retirerSiSensible, supprimerConversation, supprimerConversations } from "./conversations"
import { envoyerCourriel, enProduction, lireCourriels } from "./courriel"
import { courrielAncienneAdresse, courrielParentSuppression, courrielSuppression } from "./gabarits"
import { apresAvisMemoire, ENTETE_MEMOIRE, recevoirMemoire } from "./reception-memoire"
import { listeRoutes } from "./routes-liste"
import { memoireRoutes } from "./routes-memoire"
import { lireMoi } from "./moi"
import { outil } from "./outil"
import { consoleAdmin } from "./console/routes"
import { effacerCompte, modifierProfil, PatchProfilSchema } from "./profil"
import { desinscriptionValide, desinscrire } from "./rappels"
import { resilierPourSuppression } from "./resiliation"
import { sabotage } from "./sabotage"
import { sujetDe } from "./billet"
import { compteDepuisSession } from "./session"
import { lireEffacements, passerTacheQuotidienne, reinjecterEffacements, signalerTacheEnRetard } from "./taches"

export const comptes = new Hono()

comptes.route("/v1/outil", outil)
// Console d'administration (ordre 2026-11-08-1238) : son secret et une session de Matteo, `console/porte.ts`.
comptes.route("/v1/console", consoleAdmin)
// Ce que Claire sait de l'élève (ordre 2026-11-14-1855) : fermé sans CLAIRIERE_MEMOIRE=on, `routes-memoire.ts`.
comptes.route("/v1/memoire", memoireRoutes)
comptes.route("/v1/liste", listeRoutes)

const moi = (entetes: Headers) => lireMoi(entetes, ({ compteId, premium }) => lireCompteur(entetes, compteId, premium), (id) => hacherMarque(id))
const hacherMarque = (id: string) => sujetDe(`compte:${id}`, process.env.CLAIRIERE_SUJET_SECRET ?? "")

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
  return c.json(await moi(c.req.raw.headers))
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
  return c.json(await moi(c.req.raw.headers))
})

/** Code à la nouvelle adresse. Le greffon ne dit pas si l'adresse existe déjà : pas d'énumération (lu dans `routes.mjs`, 1.7.17). */
comptes.post("/v1/compte/email", async (c) => {
  if (!(await compteDepuisSession(c.req.raw.headers))) return c.json(SESSION_REQUISE, 401)
  const { email } = ((await c.req.json().catch(() => ({}))) ?? {}) as { email?: string }
  if (typeof email !== "string") return c.json({ error: "Adresse invalide.", code: "VALIDATION_ERROR" }, 400)
  try {
    await auth().api.requestEmailChangeEmailOTP({ body: { newEmail: email }, headers: c.req.raw.headers })
    return c.json({ ok: true })
  } catch (e) {
    if ((e as { body?: { code?: string } }).body?.code === "TROP_DE_CODES") return c.json({ error: "Trop de codes demandés.", code: "TROP_DE_CODES" }, 429)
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

/** Avis de fin de tour du moteur (contrat, section 4). 200 traité ou déjà traité, 404 inconnu, 401 signature fausse. */
comptes.post("/v1/moteur/avis", async (c) => {
  const corps = await c.req.text()
  if (!avisSigneValide(corps, c.req.header("x-clairiere-avis"))) return c.json({ error: "Refusé.", code: "INTERNAL" }, 401)
  let brut: unknown
  try {
    brut = JSON.parse(corps)
  } catch {
    return c.json({ error: "Avis illisible.", code: "VALIDATION_ERROR" }, 400)
  }
  const lu = AvisSchema.safeParse(brut)
  if (!lu.success) return c.json({ error: "Avis illisible.", code: "VALIDATION_ERROR" }, 400)
  // Le comptage (contrat, 12.2) : lu à part, écrit au premier solde seulement, jamais une condition du solde.
  const comptage = comptageActif() ? lireComptage(brut) : null
  // Santé vue dans ce tour (avis v2) : lue même illisible ailleurs, côté prudent ; un v2 sans `sante_ecartee: false` lisible vaut santé.
  const santeVue = (brut as { v?: unknown }).v === 2 && (brut as { sante_ecartee?: unknown }).sante_ecartee !== false
  // Avis sûr pour la mémoire (CONTRAT mémoire 5.4) : v2, `sante_ecartee` faux lisible ; `sensible` se lit sur le tour et sur l'avis.
  const v2SansSante = (brut as { v?: unknown }).v === 2 && (brut as { sante_ecartee?: unknown }).sante_ecartee === false
  const apres = async (cl: Parameters<typeof retirerSiSensible>[0], t: Parameters<typeof retirerSiSensible>[1] & { tour_id: string }) => {
    await retirerSiSensible(cl, t)
    // Détresse ou santé : les copies de la conversation partent, et les suivantes sont refusées (contrat, 12.4).
    if ((t.sensible || lu.data.sensible || santeVue) && t.conversation_hache) await ecarterSansCasser(cl, t.conversation_hache)
    // La mémoire de l'élève (reception-memoire.ts) : `avis_sur`, marque santé, effacements de la détresse. Sous son point de sauvegarde.
    await apresAvisMemoire(cl, t, { sur: v2SansSante, sante: santeVue, sensible: Boolean(t.sensible || lu.data.sensible) })
  }
  const r = await solderAvis(lu.data, apres, comptage ? async (cl, t) => void (await ecrireComptage(cl, t, lu.data, comptage)) : undefined)
  await signalerTacheEnRetard()
  return r === "inconnu" ? c.json({ error: "Tour inconnu.", code: "TOUR_INCONNU" }, 404) : c.json({ ok: true, etat: r })
})

/** L'envoi signé de la mémoire de l'élève (CONTRAT mémoire v1.8, 5.1 ; reception-memoire.ts). Mêmes statuts que la copie. */
comptes.post("/v1/moteur/memoire", async (c) => {
  const r = await recevoirMemoire(await c.req.text(), c.req.header(ENTETE_MEMOIRE))
  if (r.statut === 204) return c.body(null, 204)
  return c.json({ error: "Refusé.", code: r.statut === 401 ? "INTERNAL" : "VALIDATION_ERROR" }, r.statut)
})

/** Copie d'un tour (contrat, 12.3). 204 écrite ou refusée par une condition, 400 forme, 401 signature, 413 taille. */
comptes.post("/v1/moteur/copie", async (c) => {
  const r = await recevoirCopie(await c.req.text(), c.req.header("x-clairiere-copie"))
  if (r.statut === 204) return c.body(null, 204)
  return c.json({ error: "Refusé.", code: r.statut === 401 ? "INTERNAL" : "VALIDATION_ERROR" }, r.statut)
})

comptes.get("/v1/conversations", async (c) => {
  const compte = await compteDepuisSession(c.req.raw.headers)
  if (!compte) return c.json(SESSION_REQUISE, 401)
  c.header("cache-control", "no-store")
  return c.json({ conversations: await lireConversations(compte.id) })
})

comptes.put("/v1/conversations/:id", async (c) => {
  const compte = await compteDepuisSession(c.req.raw.headers)
  if (!compte) return c.json(SESSION_REQUISE, 401)
  const lu = EcritureSchema.safeParse(await c.req.json().catch(() => null))
  if (!lu.success || lu.data.donnees.id !== c.req.param("id")) return c.json({ error: "Conversation invalide.", code: "VALIDATION_ERROR" }, 400)
  const r = await ecrireConversation(compte.id, lu.data.donnees, lu.data.modifie_le)
  if (r === "sensible") return c.json({ error: "Cette conversation reste sur l'appareil.", code: "CONVERSATION_SENSIBLE" }, 409)
  if (r === "en_attente") return c.json({ error: "Réessayez dans un instant.", code: "TOUR_EN_ATTENTE" }, 423)
  if (r === "efface") return c.json({ error: "Cette conversation a été effacée.", code: "CONVERSATION_EFFACEE" }, 410)
  return c.json({ ok: true, etat: r })
})

comptes.post("/v1/conversations/import", async (c) => {
  const compte = await compteDepuisSession(c.req.raw.headers)
  if (!compte) return c.json(SESSION_REQUISE, 401)
  const lu = ImportSchema.safeParse(await c.req.json().catch(() => null))
  if (!lu.success) return c.json({ error: "Import invalide.", code: "VALIDATION_ERROR" }, 400)
  return c.json(await importerConversations(compte.id, lu.data.conversations))
})

comptes.delete("/v1/conversations/:id", async (c) => {
  const compte = await compteDepuisSession(c.req.raw.headers)
  if (!compte) return c.json(SESSION_REQUISE, 401)
  await supprimerConversation(compte.id, c.req.param("id"))
  return c.json({ ok: true })
})

comptes.delete("/v1/conversations", async (c) => {
  const compte = await compteDepuisSession(c.req.raw.headers)
  if (!compte) return c.json(SESSION_REQUISE, 401)
  return c.json({ ok: true, effacees: await supprimerConversations(compte.id) })
})

comptes.get("/v1/donnees/export", async (c) => {
  const compte = await compteDepuisSession(c.req.raw.headers)
  if (!compte) return c.json(SESSION_REQUISE, 401)
  c.header("cache-control", "no-store")
  return c.json(await exporterDonnees(compte.id, compte.email))
})

/** Rendez-vous masqué : « Me prévenir » (décision du 03/11). */
comptes.post("/v1/rendez-vous/prevenir", async (c) => {
  const compte = await compteDepuisSession(c.req.raw.headers)
  const { email } = ((await c.req.json().catch(() => ({}))) ?? {}) as { email?: unknown }
  const adresse = compte?.email ?? (typeof email === "string" ? email.trim().toLowerCase() : "")
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(adresse) || adresse.length > 200) return c.json({ error: "Adresse invalide.", code: "VALIDATION_ERROR" }, 400)
  await base().query("INSERT INTO me_prevenir (compte_id, email) VALUES ($1, $2) ON CONFLICT (email) DO NOTHING", [compte?.id ?? null, adresse])
  return c.json({ ok: true })
})

const pageRappels = (titre: string, corps: string) =>
  `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${titre}</title></head>` +
  `<body style="margin:0;padding:32px 16px;background:#F4F1E8;color:#14352A;font-family:Arial,sans-serif;font-size:16px;line-height:1.5"><main style="max-width:520px;margin:0 auto"><h1 style="font-size:22px;margin:0 0 16px">${titre}</h1>${corps}</main></body></html>`

/**
 * Le lien des rappels. **GET ne change rien** : un antivirus de messagerie ouvre les liens d'un e-mail, et désinscrirait l'élève sans qu'il le sache. Le geste est le POST du bouton.
 * Une signature fausse et un compte inconnu ne se distinguent pas d'une page qui n'existe pas.
 */
comptes.get("/v1/rappels/desinscription", (c) => {
  c.header("cache-control", "no-store")
  if (!desinscriptionValide(c.req.query("c"), c.req.query("s"))) return c.html(pageRappels("Page introuvable", "<p>Ce lien n'est pas valable.</p>"), 404)
  return c.html(
    pageRappels(
      "Ne plus recevoir les notifications",
      `<p>Vous ne recevrez plus de notifications par e-mail, dont les rappels de dates. Les e-mails indispensables, comme les codes de connexion et ceux du paiement, continuent.</p><form method="post"><button type="submit" style="padding:12px 20px;background:#14352A;color:#F4F1E8;border:0;border-radius:8px;font-size:16px;cursor:pointer">Ne plus les recevoir</button></form>`,
    ),
  )
})

comptes.post("/v1/rappels/desinscription", async (c) => {
  c.header("cache-control", "no-store")
  const id = c.req.query("c")
  if (!id || !desinscriptionValide(id, c.req.query("s"))) return c.html(pageRappels("Page introuvable", "<p>Ce lien n'est pas valable.</p>"), 404)
  await desinscrire(id)
  return c.html(pageRappels("C'est fait", "<p>Vous ne recevrez plus de notifications par e-mail. Vous pouvez les réactiver dans les réglages de votre compte.</p>"))
})

/** Alertes de budget du moteur, signées comme l'avis (contrat, section 5). */
comptes.post("/v1/moteur/alerte", async (c) => {
  const corps = await c.req.text()
  if (!avisSigneValide(corps, c.req.header("x-clairiere-avis"))) return c.json({ error: "Refusé.", code: "INTERNAL" }, 401)
  const { seuil, texte } = (JSON.parse(corps) ?? {}) as { seuil?: unknown; texte?: unknown }
  if (typeof seuil !== "string" || typeof texte !== "string" || texte.length > 500) return c.json({ error: "Alerte illisible.", code: "VALIDATION_ERROR" }, 400)
  return c.json({ ok: true, envoyee: await alerterMatteo(seuil, texte) })
})

/** Saisie d'un code premium. Un compte déjà premium ne le consomme pas. */
comptes.post("/v1/codes/utiliser", async (c) => {
  const compte = await compteDepuisSession(c.req.raw.headers)
  if (!compte) return c.json(SESSION_REQUISE, 401)
  const { code } = ((await c.req.json().catch(() => ({}))) ?? {}) as { code?: unknown }
  if (typeof code !== "string" || code.length > 40) return c.json({ error: "Code invalide.", code: "CODE_INVALIDE" }, 400)
  const r = await utiliserCode(compte.id, code)
  if (!r.ok) return c.json({ error: r.raison === "deja_premium" ? "Votre accès est déjà ouvert." : "Code invalide.", code: "CODE_INVALIDE" }, 400)
  return c.json(await moi(c.req.raw.headers))
})

/**
 * E-mails affichés sans envoi (contrat, section 9) : la route rend les codes de connexion. Fermée par défaut, préversions comprises : il faut `CLAIRIERE_DEV_COURRIELS=1`, et jamais en production. Chaque refus a son test.
 */
comptes.get("/dev/courriels", async (c) => {
  const ouverte = process.env.CLAIRIERE_DEV_COURRIELS === "1" || sabotage("courriels_ouverts")
  if (!ouverte || enProduction() || (process.env.CLAIRIERE_COURRIEL ?? "affiche") !== "affiche") return c.json({ error: "Not found", code: "INTERNAL" }, 404)
  return c.json({ courriels: await lireCourriels(c.req.query("a") ?? "") })
})

/**
 * `CRON_SECRET` est le seul nom que Vercel envoie de lui-même, en `Authorization: Bearer` (doc lue le 05/11, cron-jobs/manage-cron-jobs). Absent ou court (la doc demande 16 caractères au moins) : tout est refusé.
 */
function tacheAutorisee(entete: string | undefined): boolean {
  if (sabotage("tache_sans_secret")) return true
  const secret = process.env.CRON_SECRET
  if (!secret || secret.length < 16 || !entete) return false
  const recu = Buffer.from(entete)
  const attendu = Buffer.from(`Bearer ${secret}`)
  return recu.length === attendu.length && timingSafeEqual(recu, attendu)
}
const REFUSE = { error: "Refusé.", code: "INTERNAL" } as const

/** Vercel appelle en GET, sans suivre de redirection, et ne journalise pas une réponse en cache (doc lue le 05/11). Une panne rend 500 : c'est ce que montre sa page des crons. */
comptes.get("/v1/taches/quotidienne", async (c) => {
  if (!tacheAutorisee(c.req.header("authorization"))) return c.json(REFUSE, 401)
  c.header("cache-control", "no-store")
  const passage = await passerTacheQuotidienne()
  return c.json(passage, !passage.deja_en_cours && !passage.ok ? 500 : 200)
})

/** Restauration d'une sauvegarde : l'export d'avant, la remise d'après (fiche de mise en service). Des hachages et des dates, rien d'autre. */
comptes.get("/v1/taches/effacements", async (c) => {
  if (!tacheAutorisee(c.req.header("authorization"))) return c.json(REFUSE, 401)
  c.header("cache-control", "no-store")
  return c.json({ effacements: await lireEffacements() })
})

const ReinjectionSchema = z.object({
  effacements: z.array(z.object({ compte_hache: z.string().regex(/^[0-9a-f]{64}$/), efface_le: z.string().datetime({ offset: true }), purger_le: z.string().datetime({ offset: true }) })).max(100_000),
})

comptes.post("/v1/taches/effacements", async (c) => {
  if (!tacheAutorisee(c.req.header("authorization"))) return c.json(REFUSE, 401)
  const lu = ReinjectionSchema.safeParse(await c.req.json().catch(() => null))
  if (!lu.success) return c.json({ error: "Liste illisible.", code: "VALIDATION_ERROR" }, 400)
  return c.json(await reinjecterEffacements(lu.data.effacements))
})
