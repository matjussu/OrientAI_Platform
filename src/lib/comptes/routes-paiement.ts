/**
 * Routes du paiement (docs/comptes/CONTRACT.md, section 7, colonne C2). Le navigateur ne décide de rien : âge, droit, offre et montant se
 * relisent ici, et un droit ne s'ouvre que sur une session lue chez Stripe.
 */
import { randomUUID } from "node:crypto"

import { Hono } from "hono"
import type Stripe from "stripe"

import { base, transaction } from "./base"
import { VERSION_CGV } from "@/lib/legal/document"

import { dateEtHeure, VERSION_CASE } from "./demarrage"
import { droitOuvert } from "./droits"
import { envoyerCourriel } from "./courriel"
import { lireProfilPourPaiement } from "./paiement-profil"
import { courrielLienParent, courrielParentAConfirme } from "./gabarits-parent"
import * as p from "./paiement"
import { rappelsPromis } from "./rappels"
import * as r from "./retractation"
import { compteDepuisSession } from "./session"
import { sabotage } from "./sabotage"
import { clePublique, CleStripeRefusee, creerSessionPaiement, stripe, type Offre } from "./stripe"

export const paiement = new Hono()

const REFUS = {
  SESSION_REQUISE: { error: "Connexion requise.", code: "SESSION_REQUISE" },
  LIEN: { error: "Lien inconnu.", code: "LIEN_INCONNU" },
} as const
const origine = (url: string) => process.env.BETTER_AUTH_URL ?? new URL(url).origin
const VERSION_ACCORD = "accord-parent-v1"

paiement.get("/v1/offres", async (c) => {
  c.header("cache-control", "no-store")
  try {
    const prix = await p.prixAffiches()
    const fin = async (o: Offre) => (await p.finDeCampagne(o))?.toISOString() ?? null
    return c.json({ prix, fin: { pack_parcoursup: await fin("pack_parcoursup"), pack_monmaster: await fin("pack_monmaster") }, rappels: rappelsPromis() })
  } catch (e) {
    // Stripe en panne ou non configuré : les cartes s'affichent sans montant, rien n'est vendu tant qu'une session n'est pas créée.
    console.error(JSON.stringify({ route: "/v1/offres", erreur: (e as Error).message }))
    return c.json({ prix: null, fin: null, rappels: rappelsPromis() })
  }
})

paiement.post("/v1/paiement/session", async (c) => {
  const compte = await compteDepuisSession(c.req.raw.headers)
  if (!compte) return c.json(REFUS.SESSION_REQUISE, 401)
  const corps = ((await c.req.json().catch(() => ({}))) ?? {}) as { offre?: string; accord?: boolean }
  if (corps.offre !== "mois" && corps.offre !== "pack") return c.json({ error: "Offre inconnue.", code: "VALIDATION_ERROR" }, 400)
  const profil = await lireProfilPourPaiement(compte.id)
  if (profil.mineur === null) return c.json({ error: "Profil incomplet.", code: "ONBOARDING_REQUIS" }, 403)
  // Double achat refusé avant tout débit (étude v2, section 4).
  if (!sabotage("double_achat") && (await droitOuvert(compte.id))) return c.json({ error: "Déjà abonné.", code: "DEJA_ABONNE" }, 409)
  if (!sabotage("mineur_sans_accord") && profil.mineur && corps.accord !== true) return c.json({ error: "Accord d'un parent requis.", code: "ACCORD_PARENT_REQUIS" }, 403)
  const offre = p.offreDeLaClasse(corps.offre, profil.classe)
  if (offre !== "mois" && !(await p.finDeCampagne(offre))) return c.json({ error: "Ce pack n'est pas encore en vente.", code: "PACK_INDISPONIBLE" }, 409)
  try {
    if (profil.mineur) await base().query("INSERT INTO consentements (compte_id, sujet, version_texte, valeur) VALUES ($1, 'accord_parent', $2, true)", [compte.id, VERSION_ACCORD])
    const session = await creerSessionPaiement({ offre, email: compte.email, origine: origine(c.req.url), metadonnees: { compte_id: compte.id, offre_stripe: offre, payeur: "eleve" } })
    return c.json({ clientSecret: session.client_secret, clePublique: clePublique(), sessionId: session.id })
  } catch (e) {
    if (e instanceof CleStripeRefusee) console.error(JSON.stringify({ route: "/v1/paiement/session", erreur: "clé refusée" }))
    else console.error(JSON.stringify({ route: "/v1/paiement/session", erreur: (e as Error).message }))
    return c.json({ error: "Paiement indisponible.", code: "PAIEMENT_INDISPONIBLE" }, 503)
  }
})

/** Le retour de la page : relit la session chez Stripe, et n'en croit que le compte qu'elle porte. Retire presque toute l'attente du webhook. */
paiement.post("/v1/paiement/confirmer", async (c) => {
  const corps = ((await c.req.json().catch(() => ({}))) ?? {}) as { session?: string; jeton?: string }
  if (typeof corps.session !== "string") return c.json({ error: "Session manquante.", code: "VALIDATION_ERROR" }, 400)
  let session: Stripe.Checkout.Session
  try {
    session = await stripe().checkout.sessions.retrieve(corps.session)
  } catch {
    return c.json({ error: "Session inconnue.", code: "VALIDATION_ERROR" }, 404)
  }
  // Élève : sa session seulement. Parent : le jeton du lien de cette session.
  if (corps.jeton) {
    const lien = await p.lireLien(corps.jeton)
    if (!lien || lien.id !== session.metadata?.lien_id) return c.json(REFUS.LIEN, 403)
  } else {
    const compte = await compteDepuisSession(c.req.raw.headers)
    if (!compte) return c.json(REFUS.SESSION_REQUISE, 401)
    if (!sabotage("session_autre_compte") && session.metadata?.compte_id !== compte.id) return c.json({ error: "Session d'un autre compte.", code: "VALIDATION_ERROR" }, 403)
  }
  const actif = await p.ouvrirDepuisSession(session)
  if (actif && session.metadata?.lien_id) {
    // La case de la page du parent garde le bouton Payer dans le navigateur : les champs de Stripe doivent être affichés avant qu'elle soit
    // cochée, donc le serveur ne peut pas l'exiger avant le paiement (étude v2, 5.2). L'accord se trace à la confirmation.
    if (corps.jeton) await base().query("INSERT INTO consentements (compte_id, sujet, version_texte, valeur) VALUES ($1, 'accord_parent', $2, true)", [session.metadata.compte_id, VERSION_ACCORD])
    const { rows } = await base().query<{ email: string; email_parent: string }>("SELECT c.email, l.email_parent FROM liens_parent l JOIN comptes c ON c.id = l.compte_id WHERE l.id = $1", [session.metadata.lien_id])
    const prenom = rows[0] && corps.jeton ? (await lireProfilPourPaiement(session.metadata.compte_id as string)).prenom : null
    const { rows: dem } = await base().query<{ demarrage_immediat_le: Date | null }>("SELECT demarrage_immediat_le FROM droits WHERE cle_idempotence = $1", [`session:${session.id}`])
    const demarrage = dem[0]?.demarrage_immediat_le ? dateEtHeure(new Date(dem[0].demarrage_immediat_le)) : undefined
    if (rows[0] && corps.jeton) await envoyerCourriel(p.confirmationDuContrat(courrielParentAConfirme(rows[0].email_parent, prenom, `${origine(c.req.url)}/parent/${corps.jeton}?action=resilier`, demarrage), session, session.metadata?.offre_stripe as Offre)).catch((e) => console.error(JSON.stringify({ route: "/v1/paiement/confirmer", erreur: (e as Error).message })))
  }
  return c.json({ actif })
})

/**
 * La case au paiement (pièce B) : chaque coche et décoche s'écrit, rattachée à sa session, AVANT le paiement. Le navigateur l'envoie quand
 * la case change ; le bouton Payer et les portefeuilles attendent la réponse. Une session déjà payée refuse : une demande écrite après
 * coup ne serait pas « préalable ». Sans ligne (client trafiqué, panne), le droit n'a pas de date : la rétractation rembourse tout.
 */
paiement.post("/v1/paiement/demarrage", async (c) => {
  const corps = ((await c.req.json().catch(() => ({}))) ?? {}) as { session?: string; jeton?: string; valeur?: boolean }
  if (typeof corps.session !== "string" || typeof corps.valeur !== "boolean") return c.json({ error: "Requête invalide.", code: "VALIDATION_ERROR" }, 400)
  let session: Stripe.Checkout.Session
  try {
    session = await stripe().checkout.sessions.retrieve(corps.session)
  } catch {
    return c.json({ error: "Session inconnue.", code: "VALIDATION_ERROR" }, 404)
  }
  if (corps.jeton) {
    const lien = await p.lireLien(corps.jeton)
    if (!sabotage("case_autre_session") && (!lien || lien.id !== session.metadata?.lien_id)) return c.json(REFUS.LIEN, 403)
  } else {
    const compte = await compteDepuisSession(c.req.raw.headers)
    if (!compte) return c.json(REFUS.SESSION_REQUISE, 401)
    if (!sabotage("case_autre_session") && session.metadata?.compte_id !== compte.id) return c.json({ error: "Session d'un autre compte.", code: "VALIDATION_ERROR" }, 403)
  }
  if (session.status !== "open" && !sabotage("case_apres_paiement")) return c.json({ error: "Paiement déjà passé.", code: "SESSION_FERMEE" }, 409)
  const compteId = session.metadata?.compte_id
  if (!compteId) return c.json({ error: "Session sans compte.", code: "VALIDATION_ERROR" }, 400)
  const { rows } = await base().query<{ donne_le: Date }>(
    "INSERT INTO consentements (compte_id, sujet, version_texte, valeur, reference) VALUES ($1, 'demarrage_immediat', $2, $3, $4) RETURNING donne_le",
    // La version des conditions de vente acceptées avec la case (pièce C) : la même que celle du fichier joint à la confirmation.
    [compteId, `${VERSION_CASE}:${session.metadata?.offre_stripe ?? ""}:${corps.jeton ? "parent" : "eleve"}:cgv-${VERSION_CGV}`, corps.valeur, session.id],
  )
  return c.json({ ok: true, le: rows[0].donne_le })
})

/** Corps brut, signature vérifiée : sans elle, n'importe qui s'ouvrirait un droit. */
paiement.post("/webhooks/stripe", async (c) => {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  const signature = c.req.header("stripe-signature")
  if (!sabotage("webhook_sans_signature") && (!secret || !signature)) return c.json({ error: "Signature absente.", code: "VALIDATION_ERROR" }, 400)
  const brut = await c.req.text()
  let e: Stripe.Event
  try {
    e = sabotage("webhook_sans_signature") ? (JSON.parse(brut) as Stripe.Event) : stripe().webhooks.constructEvent(brut, signature!, secret!)
  } catch {
    return c.json({ error: "Signature fausse.", code: "VALIDATION_ERROR" }, 400)
  }
  await p.traiterEvenement(e)
  return c.json({ recu: true })
})

const abonnement = (faire: (id: string) => Promise<unknown>) => async (c: import("hono").Context) => {
  const compte = await compteDepuisSession(c.req.raw.headers)
  if (!compte) return c.json(REFUS.SESSION_REQUISE, 401)
  const r = await faire(compte.id).catch((e) => {
    console.error(JSON.stringify({ route: c.req.path, erreur: (e as Error).message }))
    return "panne"
  })
  if (r === "panne") return c.json({ error: "Stripe indisponible.", code: "PAIEMENT_INDISPONIBLE" }, 503)
  if (!r) return c.json({ error: "Aucun abonnement.", code: "AUCUN_ABONNEMENT" }, 404)
  return c.json({ ok: true })
}
paiement.post("/v1/abonnement/resilier", abonnement(p.resilier))
paiement.post("/v1/abonnement/reprendre", abonnement(p.reprendre))

/**
 * L'état affiché en tête de Mon compte (19.16 à 19.19). Tout se relit : aucune colonne de plus, rien à garder synchronisé. Durée de 7 jours
 * pour « le parent a payé » et « fin de Premium » : supposée, le temps qu'un élève repasse par Mon compte.
 */
paiement.get("/v1/paiement/etat", async (c) => {
  c.header("cache-control", "no-store")
  const compte = await compteDepuisSession(c.req.raw.headers)
  if (!compte) return c.json(REFUS.SESSION_REQUISE, 401)
  const d = await droitOuvert(compte.id)
  if (d?.stripe_abonnement) {
    const a = await stripe().subscriptions.retrieve(d.stripe_abonnement).catch(() => null)
    if (a && (a.status === "past_due" || a.status === "unpaid")) return c.json({ etat: "refuse" })
  }
  if (d?.payeur === "parent" && Date.now() - new Date(d.debut_le).getTime() < 7 * 24 * 3600 * 1000) return c.json({ etat: "parentok" })
  if (d) return c.json({ etat: "" })
  const { rows: liens } = await base().query<{ etat: string; expire_le: Date; email_parent: string; offre: string }>("SELECT etat, expire_le, email_parent, offre FROM liens_parent WHERE compte_id = $1 ORDER BY cree_le DESC LIMIT 1", [compte.id])
  // L'adresse ne sort que masquée (p.masquerAdresse), avec la vraie fin du lien : le bandeau disait « parent@exemple.fr » et « 7 jours » à tous (casse 1, break-ui du 11/11).
  if (liens[0]?.etat === "envoye" && liens[0].expire_le > new Date()) return c.json({ etat: "attente", parent: p.masquerAdresse(liens[0].email_parent), expire_le: liens[0].expire_le.toISOString(), offre: liens[0].offre === "mois" ? "mois" : "pack" })
  const { rows: fins } = await base().query("SELECT 1 FROM droits WHERE compte_id = $1 AND ferme_le > now() - interval '7 days' LIMIT 1", [compte.id])
  return c.json({ etat: fins.length ? "fin" : "" })
})

/** Carte et reçus : portail de Stripe, repli prévu par le plan (« Si le temps manque ») tant que Mon compte ne les porte pas par l'API. */
paiement.post("/v1/paiement/portail", async (c) => {
  const compte = await compteDepuisSession(c.req.raw.headers)
  if (!compte) return c.json(REFUS.SESSION_REQUISE, 401)
  const d = await droitOuvert(compte.id)
  if (!d?.stripe_client) return c.json({ error: "Aucun paiement.", code: "AUCUN_ABONNEMENT" }, 404)
  const s = await stripe().billingPortal.sessions.create({ customer: d.stripe_client, return_url: `${origine(c.req.url)}/compte` })
  return c.json({ url: s.url })
})

// ---- Le parent, sans compte : tout passe par le jeton de son lien. ----
const TROP_DE_LIENS = { error: "Trop de liens envoyés.", code: "TROP_DE_LIENS" }

/**
 * Un lien part au parent : création, « Renvoyer » et « Changer d'adresse » passent tous ici (ordre 2026-11-11-2130). Une transaction
 * verrouillée sur le compte : deux clics simultanés ne contournent pas la limite de 3 envois par jour (étude v2, section 4 : on écrit à une
 * adresse saisie par un tiers). L'ancien lien en attente est annulé ; le courriel part avant la validation : s'il échoue, rien ne change et
 * l'ancien lien reste bon. Rend l'adresse masquée et la fin du nouveau lien, ou null au-delà de la limite.
 */
async function envoyerLienParent(compteId: string, email: string, cible: Offre, prenom: string | null, site: string, renvoi: boolean) {
  return transaction(async (t) => {
    await t.query("SELECT 1 FROM comptes WHERE id = $1 FOR UPDATE", [compteId])
    const { rows } = await t.query<{ n: string }>("SELECT count(*) AS n FROM liens_parent WHERE compte_id = $1 AND cree_le > now() - interval '1 day'", [compteId])
    if (Number(rows[0].n) >= p.ENVOIS_PAR_JOUR && !(renvoi && sabotage("renvoi_sans_limite"))) return null
    await p.annulerLiensEnAttente(t, compteId)
    const jeton = p.nouveauJeton()
    const expire = new Date(Date.now() + p.DUREE_LIEN_MS)
    await t.query("INSERT INTO liens_parent (id, jeton_hache, compte_id, email_parent, offre, expire_le) VALUES ($1, $2, $3, $4, $5, $6)", [randomUUID(), p.hacherJeton(jeton), compteId, email.toLowerCase(), cible, expire])
    await envoyerCourriel(courrielLienParent(email, prenom, cible, `${site}/parent/${jeton}`))
    return { parent: p.masquerAdresse(email.toLowerCase()), expire_le: expire.toISOString() }
  })
}
paiement.post("/v1/parent/lien", async (c) => {
  const compte = await compteDepuisSession(c.req.raw.headers)
  if (!compte) return c.json(REFUS.SESSION_REQUISE, 401)
  const { offre, email } = ((await c.req.json().catch(() => ({}))) ?? {}) as { offre?: string; email?: string }
  if ((offre !== "mois" && offre !== "pack") || typeof email !== "string" || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return c.json({ error: "Adresse invalide.", code: "VALIDATION_ERROR" }, 400)
  const profil = await lireProfilPourPaiement(compte.id)
  if (profil.mineur !== true) return c.json({ error: "Réservé aux moins de 18 ans.", code: "VALIDATION_ERROR" }, 403)
  const envoi = await envoyerLienParent(compte.id, email.trim(), p.offreDeLaClasse(offre, profil.classe), profil.prenom, origine(c.req.url), false)
  return envoi ? c.json({ ok: true, ...envoi }) : c.json(TROP_DE_LIENS, 429)
})

/** « Renvoyer » (casse 1 bis, Q2 de Matteo) : un nouveau lien à la même adresse, pour la même offre ; l'ancien est annulé. Le jeton n'est gardé qu'haché : le même lien ne peut pas repartir. */
paiement.post("/v1/parent/lien/renvoyer", async (c) => {
  const compte = await compteDepuisSession(c.req.raw.headers)
  if (!compte) return c.json(REFUS.SESSION_REQUISE, 401)
  const profil = await lireProfilPourPaiement(compte.id)
  if (profil.mineur !== true) return c.json({ error: "Réservé aux moins de 18 ans.", code: "VALIDATION_ERROR" }, 403)
  // L'adresse ne vient jamais du client : seulement du lien en attente de CE compte.
  const { rows } = await base().query<{ email_parent: string; offre: Offre }>("SELECT email_parent, offre FROM liens_parent WHERE compte_id = $1 AND etat = 'envoye' AND expire_le > now() ORDER BY cree_le DESC LIMIT 1", [compte.id])
  if (!rows[0]) return c.json({ error: "Aucun lien en attente.", code: "AUCUN_LIEN" }, 404)
  const envoi = await envoyerLienParent(compte.id, rows[0].email_parent, rows[0].offre, profil.prenom, origine(c.req.url), true)
  return envoi ? c.json({ ok: true, ...envoi }) : c.json(TROP_DE_LIENS, 429)
})

/** « Annuler la demande » (casse 1 bis) : le lien en attente ne marche plus ; le parent qui clique voit l'écran du lien périmé. */
paiement.post("/v1/parent/lien/annuler", async (c) => {
  const compte = await compteDepuisSession(c.req.raw.headers)
  if (!compte) return c.json(REFUS.SESSION_REQUISE, 401)
  await transaction((t) => p.annulerLiensEnAttente(t, compte.id))
  return c.json({ ok: true })
})

paiement.get("/v1/parent/:jeton", async (c) => {
  c.header("cache-control", "no-store")
  const lien = await p.lireLien(c.req.param("jeton"))
  if (!lien) return c.json(REFUS.LIEN, 404)
  const profil = await lireProfilPourPaiement(lien.compte_id)
  return c.json({ etat: p.etatDuLien(lien), prenom: profil.prenom, offre: lien.offre, classe: profil.classe })
})

paiement.post("/v1/parent/:jeton/session", async (c) => {
  const lien = await p.lireLien(c.req.param("jeton"))
  if (!lien) return c.json(REFUS.LIEN, 404)
  if (p.etatDuLien(lien) !== "ouvert") return c.json({ error: "Lien périmé ou déjà utilisé.", code: "LIEN_FERME" }, 409)
  if (await droitOuvert(lien.compte_id)) return c.json({ error: "Déjà abonné.", code: "DEJA_ABONNE" }, 409)
  const session = await creerSessionPaiement({ offre: lien.offre as Offre, email: lien.email_parent, origine: origine(c.req.url), metadonnees: { compte_id: lien.compte_id, offre_stripe: lien.offre, payeur: "parent", lien_id: lien.id } })
  return c.json({ clientSecret: session.client_secret, clePublique: clePublique(), sessionId: session.id })
})

paiement.post("/v1/parent/:jeton/refus", async (c) => {
  const lien = await p.lireLien(c.req.param("jeton"))
  if (!lien) return c.json(REFUS.LIEN, 404)
  if (p.etatDuLien(lien) === "ouvert") await base().query("UPDATE liens_parent SET etat = 'refuse' WHERE id = $1", [lien.id])
  return c.json({ ok: true })
})

/** Le parent résilie sans compte : seul le jeton d'un lien payé l'y autorise. */
paiement.post("/v1/parent/:jeton/resilier", async (c) => {
  const lien = await p.lireLien(c.req.param("jeton"))
  if (!lien) return c.json(REFUS.LIEN, 404)
  if (lien.etat !== "paye") return c.json({ error: "Rien à résilier.", code: "AUCUN_ABONNEMENT" }, 404)
  const d = await p.resilier(lien.compte_id)
  return d ? c.json({ ok: true }) : c.json({ error: "Rien à résilier.", code: "AUCUN_ABONNEMENT" }, 404)
})

// ---- Rétractation (retractation.ts) : l'élève depuis sa session, le parent payeur depuis son lien payé. ----
const proposerRetractation = async (compteId: string, par: "eleve" | "parent", email: string, prenom: string | null) => {
  const contrat = await r.contratRetractable(compteId, par)
  return contrat ? { possible: true as const, contrat, prenom: prenom ?? "", email } : { possible: false as const, faite: await r.derniereDeclaration(compteId, par) }
}
const repondreRetractation = (c: import("hono").Context, res: r.ResultatRetractation) =>
  res.ok ? c.json(res) : res.code === "AUCUN_CONTRAT" ? c.json({ error: "Plus rien à rétracter.", code: res.code }, 409) : c.json({ error: "Déclaration incomplète.", code: res.code }, 400)

paiement.get("/v1/retractation", async (c) => {
  c.header("cache-control", "no-store")
  const compte = await compteDepuisSession(c.req.raw.headers)
  if (!compte) return c.json(REFUS.SESSION_REQUISE, 401)
  return c.json(await proposerRetractation(compte.id, "eleve", compte.email, (await lireProfilPourPaiement(compte.id)).prenom))
})

paiement.post("/v1/retractation", async (c) => {
  const compte = await compteDepuisSession(c.req.raw.headers)
  if (!compte) return c.json(REFUS.SESSION_REQUISE, 401)
  const decl = r.validerDeclaration(await c.req.json().catch(() => null))
  if (!decl) return c.json({ error: "Déclaration incomplète.", code: "VALIDATION_ERROR" }, 400)
  return repondreRetractation(c, await r.retracter(compte.id, "eleve", decl))
})

paiement.get("/v1/parent/:jeton/retractation", async (c) => {
  c.header("cache-control", "no-store")
  const lien = await p.lireLien(c.req.param("jeton"))
  if (!lien) return c.json(REFUS.LIEN, 404)
  // Lien connu mais pas encore payé : rien à rétracter, et la page du parent le lit à chaque arrivée (un 404 y restait en console, vu le 09/11).
  if (lien.etat !== "paye") return c.json({ possible: false as const, faite: null })
  // Le parent ne voit ni le prénom de l'élève à sa place ni rien d'autre : ses propres champs sont vides, son adresse est celle du lien.
  return c.json(await proposerRetractation(lien.compte_id, "parent", lien.email_parent, null))
})

paiement.post("/v1/parent/:jeton/retractation", async (c) => {
  const lien = await p.lireLien(c.req.param("jeton"))
  if (!lien || lien.etat !== "paye") return c.json(REFUS.LIEN, 404)
  const decl = r.validerDeclaration(await c.req.json().catch(() => null))
  if (!decl) return c.json({ error: "Déclaration incomplète.", code: "VALIDATION_ERROR" }, 400)
  return repondreRetractation(c, await r.retracter(lien.compte_id, "parent", decl))
})

paiement.post("/v1/parent/:jeton/portail", async (c) => {
  const lien = await p.lireLien(c.req.param("jeton"))
  if (!lien || lien.etat !== "paye") return c.json(REFUS.LIEN, 404)
  const d = await droitOuvert(lien.compte_id)
  if (!d?.stripe_client) return c.json({ error: "Aucun paiement.", code: "AUCUN_ABONNEMENT" }, 404)
  const s = await stripe().billingPortal.sessions.create({ customer: d.stripe_client, return_url: `${origine(c.req.url)}/parent/${c.req.param("jeton")}` })
  return c.json({ url: s.url })
})
