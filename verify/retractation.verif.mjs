/**
 * Annuler, avec la rétractation (ordre 2026-11-09-1455, pièce A, écran décidé par Matteo 14859 et 14861), jouée dans Chromium sur un
 * build, à l'ordinateur et au téléphone : un seul bouton « Annuler mon abonnement » (« Annuler mon achat » pour un pack), le choix
 * « Arrêter tout de suite et être remboursé » / « Garder mon abonnement jusqu'au [date] », la déclaration, « Confirmer l'annulation et le
 * remboursement », l'accusé. Hors délai, Premium va droit à la résiliation, un pack n'a plus de bouton. Puis le parent payeur, sans compte.
 * Vrai PostgreSQL, vraie session. Aucun moteur, aucun appel payant. Le droit payé est posé en base : sa session Stripe est fictive, donc le
 * remboursement échoue chez Stripe (clé de test) et la déclaration doit tenir quand même, ce que le relevé vérifie.
 *   flock -o /tmp/clairiere-lourd.lock sh -c 'CLAIRIERE_COMPTES=on ./node_modules/.bin/next build && node verify/retractation.verif.mjs'
 * Variables : STRIPE_SECRET_KEY_TEST et STRIPE_PUBLISHABLE_KEY_TEST (clés de test seulement), CAPTURES (dossier des captures).
 */
import { execFileSync, spawn } from "node:child_process"
import { createHash } from "node:crypto"
import { mkdirSync } from "node:fs"
import { join } from "node:path"

import { freePort, killPort, launchPage, makeCheck, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const { check, done } = makeCheck()
const NOM = `clairiere_retract_${process.pid}`
const DB = `postgres://clairiere:clairiere@localhost:5433/${NOM}`
const portSite = await freePort(4560)
const BASE = `http://localhost:${portSite}`
const CAPTURES = process.env.CAPTURES || `/tmp/clairiere-retractation-${process.pid}`
mkdirSync(CAPTURES, { recursive: true })
const cleTest = process.env.STRIPE_SECRET_KEY_TEST ?? ""
if (!/^(sk|rk)_test_/.test(cleTest)) throw new Error("STRIPE_SECRET_KEY_TEST (clé de test) requise")

const psql = (sql) => execFileSync("docker", ["exec", "clairiere-dev", "psql", "-U", "clairiere", "-d", "postgres", "-c", sql], { stdio: "pipe" })
const base = (sql) => execFileSync("docker", ["exec", "clairiere-dev", "psql", "-U", "clairiere", "-d", NOM, "-Atc", sql], { encoding: "utf8" }).trim().split("\n")[0]
const enfants = []
const attendre = async (url, ms = 120_000) => {
  const fin = Date.now() + ms
  while (Date.now() < fin) {
    try {
      if ((await fetch(url)).status < 500) return
    } catch {}
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error(`injoignable : ${url}`)
}
const api = (p, chemin, methode = "GET", corps) => p.evaluate(async ([c, m, b]) => {
  const r = await fetch(`/api${c}`, { method: m, headers: b ? { "content-type": "application/json" } : {}, body: b ? JSON.stringify(b) : undefined })
  return { statut: r.status, corps: await r.json().catch(() => null) }
}, [chemin, methode, corps])

/** Un élève inscrit jusqu'au bout de l'onboarding, par les vraies routes. */
async function eleve(p, email, naissance) {
  // Déconnecter AVANT de recharger : après, la page chargée avec la session d'avant synchronise encore ses conversations et prend un
  // 401 (GET /api/v1/conversations, vu le 09/11 : c'était le 401 « non expliqué » des passages précédents).
  if (p.url().startsWith(BASE)) await api(p, "/auth/sign-out", "POST", {})
  await p.goto(`${BASE}/`)
  await p.waitForSelector('html[data-coquille="prete"]')
  await api(p, "/auth/email-otp/send-verification-otp", "POST", { email, type: "sign-in" })
  const { corps } = await api(p, `/dev/courriels?a=${encodeURIComponent(email)}`)
  const r = await api(p, "/auth/sign-in/email-otp", "POST", { email, otp: /(\d{6})/.exec(corps.courriels[0].sujet)[1] })
  check(r.statut === 200, `${email} : connecté par code`)
  for (const champs of [{ naissance }, { classe: "Licence 1", voie: "Droit" }, { prenom: "Léa", fini: true }]) await api(p, "/v1/profil", "PATCH", champs)
  return base(`SELECT id FROM comptes WHERE email = '${email}'`)
}
const poserAchat = (compte, payeur, offre = "mois") =>
  base(`INSERT INTO droits (compte_id, source, offre, payeur, fin_le, stripe_abonnement, stripe_client, cle_idempotence) VALUES ('${compte}', 'paiement', '${offre}', '${payeur}', ${offre === "pack" ? "now() + interval '300 days'" : "NULL"}, ${offre === "mois" ? `'sub_verif_${compte}'` : "NULL"}, 'cus_verif_${compte}', 'session:cs_test_verif_${compte}') RETURNING id`)
/** Un e-mail affiché, rendu comme le verrait le destinataire, puis capturé. */
async function capturerCourriel(p, a, genre, fichier) {
  const { corps } = await api(p, `/dev/courriels?a=${encodeURIComponent(a)}`)
  const m = corps.courriels.find((x) => x.genre === genre)
  if (!m) return null
  const q = await p.context().newPage()
  await q.setContent(m.html, { waitUntil: "load" })
  await q.screenshot({ path: join(CAPTURES, fichier), fullPage: true })
  await q.close()
  return m
}

const pages = []
let code = 1
try {
  psql(`CREATE DATABASE ${NOM}`)
  execFileSync("node", ["scripts/comptes/migrer.mjs"], { env: { ...process.env, DATABASE_URL: DB }, stdio: "pipe" })
  const site = spawn("./node_modules/.bin/next", ["start", "--port", String(portSite)], {
    env: {
      ...process.env, DATABASE_URL: DB, CLAIRIERE_COMPTES: "on", BETTER_AUTH_SECRET: "verif-better-auth-au-moins-32-octets-ici", BETTER_AUTH_URL: BASE,
      CLAIRIERE_CLE_MAITRESSE: Buffer.alloc(32, 9).toString("base64"), CLAIRIERE_COURRIEL: "affiche", CLAIRIERE_DEV_COURRIELS: "1",
      CLAIRIERE_SUJET_SECRET: "verif-sujet", CLAIRIERE_BILLET_SECRET: "verif-billet", CLAIRIERE_AVIS_SECRET: "verif-avis",
      STRIPE_SECRET_KEY: cleTest, STRIPE_PUBLISHABLE_KEY: process.env.STRIPE_PUBLISHABLE_KEY_TEST ?? "", CLAIRIERE_ALERTE_EMAIL: "matteo@exemple.test",
    },
    stdio: ["ignore", "pipe", "pipe"],
  })
  for (const f of [site.stdout, site.stderr]) f.on("data", (d) => { if (process.env.VERBEUX) process.stderr.write(d) })
  enfants.push(site)
  await attendre(`${BASE}/api/health`)

  for (const [cote, appareil, zone] of [["tel", "mobile", '[data-compte="tel"]'], ["ordi", { width: 1440, height: 900 }, '[data-compte="ordi"]']]) {
    const s = await launchPage({ device: appareil })
    pages.push(s)
    const p = s.page
    // Chaque réponse en erreur, avec son adresse : la console ne dit que « Failed to load resource ».
    const enErreur = []
    const attendues = []
    p.on("response", (r) => { if (r.status() >= 400) enErreur.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`) })
    const z = p.locator(zone)
    const bouton = (nom) => z.getByRole("button", { name: nom, exact: true })

    // ---- Premium pendant le délai : le choix, puis la déclaration ----
    const email = `retract-${cote}-${process.pid}@exemple.test`
    const compte = await eleve(p, email, "2000-03-14")
    const droit = poserAchat(compte, "eleve")
    // Téléphone : un achat avec la case de la pièce B (le cas de tout nouvel achat) ; ordinateur : un achat d'avant, sans la case.
    const avecCase = cote === "tel"
    if (avecCase) base(`UPDATE droits SET demarrage_immediat_le = debut_le WHERE id = ${droit}`)
    await p.goto(`${BASE}/compte`)
    await bouton("Annuler mon abonnement").waitFor({ timeout: 30_000 })
    check((await bouton("Résilier").count()) === 0 && (await bouton("Renoncer au contrat ici").count()) === 0, `${cote} : un seul bouton, « Annuler mon abonnement », plus de « Résilier » ni de « Renoncer »`)
    const ligne = (await z.locator(".regl-ligne").filter({ has: p.getByRole("button", { name: "Annuler mon abonnement", exact: true }) }).first().textContent()) ?? ""
    check(!/\d+ jours?|jusqu'au/.test(ligne), `${cote} : pas de compte à rebours sur la ligne`)
    check(!/Sans frais/.test(ligne), `${cote} : plus de sous-titre sous « Premium »`)
    await bouton("Annuler mon abonnement").evaluate((b) => b.scrollIntoView({ block: "center" }))
    await settle(p)
    await p.screenshot({ path: join(CAPTURES, `${cote}-1-mon-compte.png`) })

    await bouton("Annuler mon abonnement").click()
    const choix = z.getByRole("dialog", { name: "Annuler mon abonnement" })
    await choix.waitFor()
    check(await choix.getByRole("button", { name: "Arrêter tout de suite et être remboursé" }).isVisible(), `${cote} : choix 1, « Arrêter tout de suite et être remboursé »`)
    check((await choix.textContent()).includes(avecCase ? "Vous êtes remboursé partiellement." : "Vous êtes remboursé de tout."), `${cote} : ${avecCase ? "avec la case, « remboursé partiellement »" : "sans la case, « remboursé de tout »"}`)
    const garder = choix.getByRole("button", { name: /^Garder mon abonnement jusqu'au \d+ \S+ \d{4}$/ })
    check(await garder.isVisible(), `${cote} : choix 2, « Garder mon abonnement jusqu'au <date> »`)
    await settle(p)
    await p.screenshot({ path: join(CAPTURES, `${cote}-2-choix.png`) })

    await choix.getByRole("button", { name: "Arrêter tout de suite et être remboursé" }).click()
    const feuille = z.getByRole("dialog", { name: "Arrêter et être remboursé" })
    await feuille.waitFor()
    check((await feuille.getByLabel("Prénom", { exact: true }).inputValue()) === "Léa", `${cote} : prénom prérempli`)
    check((await feuille.getByLabel("E-mail pour recevoir l'accusé de réception").inputValue()) === email, `${cote} : adresse de l'accusé préremplie`)
    check((await feuille.textContent()).includes(`(référence C-${droit})`), `${cote} : l'achat visé est nommé avec sa référence`)
    check(!/rétract|jusqu'au/i.test(await feuille.textContent()), `${cote} : ni jargon ni compte à rebours dans la déclaration`)
    check((await feuille.textContent()).includes(avecCase ? "remboursé partiellement" : "remboursé de tout"), `${cote} : la déclaration dit le même remboursement`)
    await settle(p)
    await p.screenshot({ path: join(CAPTURES, `${cote}-3-declaration.png`) })

    const confirmer = feuille.getByRole("button", { name: "Confirmer l'annulation et le remboursement" })
    check((await feuille.getByLabel("Pourquoi partez-vous ? (facultatif)").count()) === 1, `${cote} : champ facultatif « Pourquoi partez-vous ? »`)
    await confirmer.click()
    check((await feuille.getByRole("status").textContent()).includes("prénom et votre nom"), `${cote} : sans nom, la feuille le dit`)
    check(base(`SELECT count(*) FROM retractations WHERE compte_id = '${compte}'`) === "0", `${cote} : sans nom, rien en base`)
    await feuille.getByLabel("Nom", { exact: true }).fill("Martin")
    // La raison de départ, facultative : remplie au téléphone, laissée vide à l'ordinateur.
    if (cote === "tel") await feuille.getByLabel("Pourquoi partez-vous ? (facultatif)").fill("Je n'en ai plus besoin")
    await confirmer.click()
    const fait = z.getByRole("dialog", { name: "C'est annulé" })
    await fait.waitFor({ timeout: 30_000 })
    check((await fait.textContent()).includes(email), `${cote} : l'écran dit où part l'accusé`)
    await settle(p)
    await p.screenshot({ path: join(CAPTURES, `${cote}-4-confirmation.png`) })

    check(base(`SELECT ferme_le IS NOT NULL AND motif_fermeture = 'retracte' FROM droits WHERE id = ${droit}`) === "t", `${cote} : l'accès payant est fermé en base`)
    check(base(`SELECT count(*) FROM retractations WHERE compte_id = '${compte}' AND accuse_envoye_le IS NOT NULL`) === "1", `${cote} : une déclaration, accusé envoyé`)
    // Session fictive : Stripe refuse, la ligne reste à finir et Matteo est prévenu. C'est le chemin de panne, vu de bout en bout.
    check(base(`SELECT rembourse_le IS NULL AND derniere_erreur LIKE 'remboursement%' FROM retractations WHERE compte_id = '${compte}'`) === "t", `${cote} : remboursement en panne noté pour la tâche`)
    const accuse = await capturerCourriel(p, email, "accuse_retractation", `${cote}-5-mail-accuse.png`)
    check(Boolean(accuse) && accuse.texte.includes("Nom : Martin") && accuse.texte.includes("Prénom : Léa") && /à \d{2}:\d{2} \(heure de Paris\)/.test(accuse.texte), `${cote} : accusé avec la déclaration, la date et l'heure`)
    check(!JSON.stringify(accuse).includes("plus besoin"), `${cote} : la raison de départ n'est pas dans l'accusé`)
    const { corps: al } = await api(p, `/dev/courriels?a=${encodeURIComponent("matteo@exemple.test")}`)
    check(al.courriels.some((m) => m.sujet.includes("retractation")), `${cote} : Matteo prévenu de la panne`)
    await fait.getByRole("button", { name: "Fermer" }).click()
    check((await bouton("Annuler mon abonnement").count()) === 0, `${cote} : après l'annulation, plus de bouton`)

    // ---- Premium pendant le délai : « Garder » est la résiliation ----
    const compte2 = await eleve(p, `retract-${cote}-garde-${process.pid}@exemple.test`, "2000-03-14")
    poserAchat(compte2, "eleve")
    await p.goto(`${BASE}/compte`)
    await bouton("Annuler mon abonnement").click()
    const resiliation = p.waitForResponse((r) => r.url().endsWith("/api/v1/abonnement/resilier") && r.request().method() === "POST", { timeout: 15_000 })
    await z.getByRole("dialog", { name: "Annuler mon abonnement" }).getByRole("button", { name: /^Garder mon abonnement/ }).click()
    const reponse = await resiliation.catch(() => null)
    check(Boolean(reponse), `${cote} : « Garder mon abonnement » lance la résiliation`)
    // Abonnement fictif (posé en base) : Stripe ne le connaît pas, la route rend 503. Attendu, et compté comme tel ci-dessous.
    if (reponse?.status() === 503) attendues.push("503 POST /api/v1/abonnement/resilier")
    check(base(`SELECT count(*) FROM retractations WHERE compte_id = '${compte2}'`) === "0", `${cote} : « Garder » ne rétracte rien`)

    // ---- Premium après le délai : droit à la résiliation, sans choix ----
    const compte3 = await eleve(p, `retract-${cote}-tard-${process.pid}@exemple.test`, "2000-03-14")
    poserAchat(compte3, "eleve")
    base(`UPDATE droits SET debut_le = now() - interval '40 days' WHERE compte_id = '${compte3}'`)
    await p.goto(`${BASE}/compte`)
    await bouton("Annuler mon abonnement").click()
    await z.getByRole("dialog").filter({ hasText: "Résilier Premium" }).waitFor({ timeout: 15_000 })
    check((await z.getByRole("button", { name: "Arrêter tout de suite et être remboursé" }).count()) === 0, `${cote} : après le délai, le bouton mène droit à la résiliation`)

    // ---- Pack pendant puis après le délai ----
    const compte4 = await eleve(p, `retract-${cote}-pack-${process.pid}@exemple.test`, "2000-03-14")
    poserAchat(compte4, "eleve", "pack")
    await p.goto(`${BASE}/compte`)
    await bouton("Annuler mon achat").click()
    const choixPack = z.getByRole("dialog", { name: "Annuler mon achat" })
    await choixPack.waitFor()
    check((await choixPack.getByRole("button", { name: "Arrêter tout de suite et être remboursé" }).count()) === 1 && (await choixPack.getByRole("button", { name: /^Garder/ }).count()) === 0, `${cote} : pack, un seul choix, être remboursé`)
    await choixPack.getByRole("button", { name: "Retour" }).click()
    base(`UPDATE droits SET debut_le = now() - interval '40 days' WHERE compte_id = '${compte4}'`)
    await p.goto(`${BASE}/compte`)
    await z.getByRole("button", { name: "Saisir" }).waitFor({ timeout: 30_000 })
    check((await bouton("Annuler mon achat").count()) === 0, `${cote} : pack après le délai, plus de bouton`)
    // Pas de filtre : la liste des réponses en erreur doit être EXACTEMENT celle attendue, et la console n'en dire pas plus.
    check(JSON.stringify(enErreur) === JSON.stringify(attendues) && s.consoleErrors.length === attendues.length, `${cote} : aucune erreur hors de l'attendue (réponses : ${enErreur.join(" ; ") || "aucune"} ; console : ${s.consoleErrors.length})`)
  }

  // ---- Le parent qui a payé, sans compte, depuis son lien ----
  for (const [cote, appareil] of [["tel", "mobile"], ["ordi", { width: 1440, height: 900 }]]) {
    const s = await launchPage({ device: appareil })
    pages.push(s)
    const p = s.page
    const compte = await eleve(p, `retract-mineur-${cote}-${process.pid}@exemple.test`, `${new Date().getFullYear() - 16}-03-14`)
    await api(p, "/auth/sign-out", "POST", {})
    const jeton = `jeton-verif-${cote}-${process.pid}`
    base(`INSERT INTO liens_parent (id, jeton_hache, compte_id, email_parent, offre, expire_le, etat) VALUES ('lien-${cote}-${process.pid}', '${createHash("sha256").update(jeton).digest("hex")}', '${compte}', 'parent-${cote}@exemple.test', 'mois', now() + interval '7 days', 'paye')`)
    poserAchat(compte, "parent")

    await p.goto(`${BASE}/parent/${jeton}`)
    const lien = p.getByRole("link", { name: "Annuler l'abonnement" }).filter({ visible: true })
    await lien.first().waitFor({ timeout: 30_000 })
    check((await lien.count()) === 1, `parent ${cote} : « Annuler l'abonnement » sur l'écran du lien utilisé`)
    await settle(p)
    await p.screenshot({ path: join(CAPTURES, `parent-${cote}-1-lien.png`) })
    await lien.first().click()
    const choix = p.getByRole("dialog", { name: "Annuler l'abonnement" })
    await choix.waitFor({ timeout: 30_000 })
    check(await choix.getByRole("button", { name: /^Garder l'abonnement jusqu'au/ }).isVisible(), `parent ${cote} : les deux choix, « Garder l'abonnement jusqu'au »`)
    await settle(p)
    await p.screenshot({ path: join(CAPTURES, `parent-${cote}-2-choix.png`) })
    await choix.getByRole("button", { name: "Arrêter tout de suite et être remboursé" }).click()
    const feuille = p.getByRole("dialog", { name: "Arrêter et être remboursé" })
    await feuille.waitFor()
    check((await feuille.getByLabel("Prénom", { exact: true }).inputValue()) === "", `parent ${cote} : le prénom de l'élève n'est pas prérempli à sa place`)
    check((await feuille.getByLabel("E-mail pour recevoir l'accusé de réception").inputValue()) === `parent-${cote}@exemple.test`, `parent ${cote} : son adresse préremplie`)
    await feuille.getByLabel("Prénom", { exact: true }).fill("Anne")
    await feuille.getByLabel("Nom", { exact: true }).fill("Martin")
    await feuille.getByRole("button", { name: "Confirmer l'annulation et le remboursement" }).click()
    await p.getByRole("dialog", { name: "C'est annulé" }).waitFor({ timeout: 30_000 })
    check(base(`SELECT count(*) FROM retractations WHERE compte_id = '${compte}' AND par = 'parent' AND accuse_envoye_le IS NOT NULL`) === "1", `parent ${cote} : déclaration enregistrée, accusé envoyé`)
    // Le bouton « Résilier » de son e-mail, après coup : plus de remboursement à offrir, l'écran le dit.
    await p.goto(`${BASE}/parent/${jeton}?action=resilier`)
    await p.getByText(/C'est annulé|Résilier Premium/).filter({ visible: true }).first().waitFor({ timeout: 30_000 })
    check((await p.getByRole("button", { name: "Arrêter tout de suite et être remboursé" }).count()) === 0, `parent ${cote} : après l'annulation, plus de remboursement offert`)
    check(s.consoleErrors.length === 0, `parent ${cote} : 0 erreur console${s.consoleErrors.length ? ` (${s.consoleErrors.slice(0, 2).join(" | ")})` : ""}`)
  }
  code = 0
} catch (e) {
  console.error(e)
  check(false, `exception : ${e.message.slice(0, 200)}`)
} finally {
  for (const s of pages) await s.close().catch(() => {})
  for (const c of enfants) c.kill("SIGTERM")
  killPort(portSite)
  try {
    psql(`DROP DATABASE IF EXISTS ${NOM} WITH (FORCE)`)
  } catch {}
  console.log(`captures : ${CAPTURES}`)
  if (code) process.exitCode = 1
  done()
}
