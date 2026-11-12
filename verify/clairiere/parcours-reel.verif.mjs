/**
 * Le parcours réel, adresses et réponses du serveur, contre une doublure au format du contrat (CONTRACT.md, sections 6 à 8) :
 * L2 n'est pas encore sur l'intégration. Rien ici ne prouve le serveur, seulement ce que l'écran fait de ses réponses.
 *   BASE=http://localhost:4421 node verify/clairiere/parcours-reel.verif.mjs
 * Levier de falsification : SABOTAGE=age fait répondre la doublure comme si l'âge était accepté ; le contrôle du refus doit rougir.
 */
import { chromium } from "@playwright/test"

// Sans le kit local : ce contrôle tourne aussi en CI (a11y.yml).
let echecs = 0
let total = 0
const check = (ok, nom) => {
  total++
  if (!ok) echecs++
  console.log(`${ok ? "OK  " : "FAIL"} ${nom}`)
}
const done = () => {
  if (!total) throw new Error("aucun contrôle joué : une preuve sur zéro élément ne prouve rien")
  console.log(`${total - echecs} verts sur ${total}`)
  process.exit(echecs ? 1 : 0)
}
async function launchPage({ device }) {
  const nav = await chromium.launch()
  const ctx = await nav.newContext({ viewport: device })
  const page = await ctx.newPage()
  const consoleErrors = []
  page.on("pageerror", (e) => consoleErrors.push(String(e)))
  page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()))
  return { page, consoleErrors, close: () => nav.close() }
}

const BASE = process.env.BASE || "http://localhost:4421"

const moiDe = (o) => ({ connecte: true, offre: "gratuit", reste: 5, retour_le: null, pause: null, mineur: false, payeur: null, resiliation_le: null, fin_le: null, onboarding: null, email: "lea@exemple.fr", prenom: "Léa", classe: "Terminale", voie: "Générale", notifications: false, appareil_marque: null, relecture: !o?.mineur, relecture_montree: !o?.mineur, ...o })

async function session(reponses = {}, device = { width: 390, height: 844 }) {
  const s = await launchPage({ device })
  const journal = []
  const etat = { moi: { connecte: false, offre: "gratuit", reste: 1, onboarding: null }, ...reponses }
  const json = (r, status, corps) => r.fulfill({ status, contentType: "application/json", body: JSON.stringify(corps) })
  await s.page.route("**/api/auth/email-otp/send-verification-otp", (r) => {
    journal.push(["envoi", r.request().postDataJSON()])
    return etat.envoi ? json(r, etat.envoi.status, etat.envoi.corps) : json(r, 200, { success: true })
  })
  await s.page.route("**/api/auth/sign-in/email-otp", (r) => {
    journal.push(["code", r.request().postDataJSON()])
    if (etat.code) return json(r, 400, { code: etat.code })
    etat.moi = moiDe({ onboarding: "naissance", prenom: null, classe: null, voie: null, mineur: null })
    return json(r, 200, { token: "t" })
  })
  await s.page.route("**/api/v1/moi", (r) => json(r, 200, etat.moi))
  await s.page.route("**/api/v1/profil", (r) => {
    const c = r.request().postDataJSON()
    journal.push(["profil", c])
    if (c.naissance && etat.ageRefuse) return json(r, 403, { error: { code: "AGE_REFUSE", message: "x" } })
    if (c.naissance) etat.moi = { ...etat.moi, onboarding: "classe", mineur: etat.mineur ?? false }
    if (c.classe) etat.moi = { ...etat.moi, onboarding: "filiere", classe: c.classe }
    if (c.voie) etat.moi = { ...etat.moi, onboarding: "prenom", voie: c.voie }
    if (c.prenom !== undefined) etat.moi = { ...etat.moi, onboarding: null, prenom: c.prenom }
    return json(r, 200, {})
  })
  return { ...s, journal, etat }
}
const titre = (p) => p.locator("main h1")
const adresse = (p) => new URL(p.url()).pathname + new URL(p.url()).search

// 1. Le parcours complet, sans compte jusqu'aux offres.
{
  const s = await session()
  const p = s.page
  await p.goto(`${BASE}/inscription`)
  await titre(p).filter({ hasText: "Créez votre compte" }).waitFor()
  check(true, "1. /inscription affiche la création de compte")
  await p.getByRole("button", { name: "Recevoir mon code" }).click()
  await p.getByText("Vérifiez cette adresse e-mail.").waitFor()
  check(!s.journal.length, "1. adresse vide : rien n'est envoyé au serveur")
  await p.locator("#courriel").fill("lea@exemple.fr")
  await p.getByRole("button", { name: "Recevoir mon code" }).click()
  await p.waitForURL("**/inscription/code")
  check(s.journal[0]?.[1]?.email === "lea@exemple.fr" && s.journal[0]?.[1]?.type === "sign-in", "1. le code est demandé au format du contrat")
  check(await p.getByText(/Renvoyer dans/).isVisible(), "1. le compte à rebours du renvoi s'affiche")
  await p.getByLabel("Code à 6 chiffres").fill("123456")
  await p.waitForURL("**/bienvenue/naissance")
  check(s.journal.some(([k, c]) => k === "code" && c.otp === "123456"), "1. le code part au serveur")
  await p.getByLabel(/Date de naissance/).fill("14032005")
  await p.waitForURL("**/bienvenue/classe")
  check(s.journal.some(([k, c]) => k === "profil" && c.naissance === "2005-03-14"), "1. la date part en AAAA-MM-JJ")
  await p.getByRole("button", { name: "Terminale" }).click()
  await p.waitForURL("**/bienvenue/filiere")
  await p.getByRole("button", { name: "Générale", exact: true }).click()
  await p.waitForURL("**/bienvenue/prenom")
  await p.getByLabel("Votre prénom").fill("Léa")
  await p.getByRole("button", { name: "Continuer" }).click()
  await p.waitForURL("**/offres")
  await titre(p).filter({ hasText: "Bienvenue, Léa." }).waitFor()
  check(s.journal.some(([k, c]) => k === "profil" && c.prenom === "Léa"), "1. le prénom part au serveur, les offres s'ouvrent")
  check(await p.locator('[data-foret="prete"]').count() === 1, "1. une seule forêt : la scène n'a pas été remontée")
  // Le bouton retour du navigateur.
  await p.goBack()
  await p.waitForURL("**/bienvenue/prenom")
  await titre(p).filter({ hasText: "Dernière chose" }).waitFor()
  check(true, "1. le retour du navigateur ramène à l'étape d'avant")
  check(s.consoleErrors.length === 0, `1. 0 erreur console (${s.consoleErrors[0] ?? ""})`)
  await s.close()
}

// 2. Moins de 15 ans : le serveur refuse, l'écran le dit, et on ne ressaisit pas une autre date.
{
  const s = await session({ ageRefuse: process.env.SABOTAGE !== "age", moi: moiDe({ onboarding: "naissance", prenom: null }) })
  const p = s.page
  await p.goto(`${BASE}/bienvenue/naissance`)
  await p.getByLabel(/Date de naissance/).fill("14032015")
  await p.waitForURL("**/bienvenue/refus", { timeout: 5000 }).catch(() => {})
  check(new URL(p.url()).pathname === "/bienvenue/refus", "2. AGE_REFUSE mène au refus")
  if (new URL(p.url()).pathname === "/bienvenue/refus") {
    await p.getByRole("button", { name: "Compris" }).click()
    await p.waitForURL(`${BASE}/`)
    check(true, "2. Compris mène à l'accueil, sans nouvelle date")
  }
  await s.close()
}

// 3. Reprise : le serveur dit l'étape qui manque, on y retourne.
{
  const s = await session({ moi: moiDe({ onboarding: "classe", classe: null }) })
  await s.page.goto(`${BASE}/offres`)
  await s.page.waitForURL("**/bienvenue/classe")
  check(true, "3. onboarding inachevé : retour à l'étape manquante")
  await s.close()
}

// 4. Sans session, les pages du compte renvoient à la connexion, avec l'adresse d'origine.
{
  const s = await session()
  await s.page.goto(`${BASE}/offres`)
  await s.page.waitForURL("**/connexion?retour=%2Foffres")
  await titre(s.page).filter({ hasText: "Content de vous revoir" }).waitFor()
  check(true, "4. sans session : connexion, puis retour à l'écran d'origine")
  await s.close()
}

// 5. Après connexion, on revient là d'où l'on venait, jamais hors du site.
for (const [retour, attendu, nom] of [["/offres", "/offres", "adresse interne"], ["//exemple.fr", "/", "adresse externe refusée"]]) {
  const s = await session()
  const p = s.page
  s.etat.code = null
  await p.route("**/api/auth/sign-in/email-otp", (r) => {
    s.etat.moi = moiDe()
    return r.fulfill({ status: 200, contentType: "application/json", body: "{}" })
  })
  await p.goto(`${BASE}/connexion?retour=${encodeURIComponent(retour)}`)
  await p.locator("#courriel").fill("lea@exemple.fr")
  await p.getByRole("button", { name: "Recevoir mon code" }).click()
  await p.waitForURL("**/connexion/code*")
  await p.getByLabel("Code à 6 chiffres").fill("123456")
  await p.waitForFunction((a) => location.pathname === a && location.host !== "exemple.fr", attendu, { timeout: 8000 }).catch(() => {})
  check(new URL(p.url()).pathname === attendu && new URL(p.url()).host === new URL(BASE).host, `5. retour après connexion, ${nom} : ${adresse(p)}`)
  await s.close()
}

// 6. Les codes d'échec du contrat, section 8, chacun avec son écran (19.1 à 19.3).
for (const [code, attendu] of [["CODE_EXPIRE", "Ce code a expiré"], ["TROP_D_ESSAIS", "Trop d'essais"], ["TROP_DE_CODES", "Patientez un instant"]]) {
  const s = await session({ code })
  const p = s.page
  await p.goto(`${BASE}/inscription`)
  await p.locator("#courriel").fill("lea@exemple.fr")
  await p.getByRole("button", { name: "Recevoir mon code" }).click()
  await p.waitForURL("**/inscription/code")
  await p.getByLabel("Code à 6 chiffres").fill("123456")
  await titre(p).filter({ hasText: attendu }).waitFor({ timeout: 5000 }).catch(() => {})
  check((await titre(p).innerText()) === attendu, `6. ${code} : « ${attendu} »`)
  await s.close()
}
{
  const s = await session({ code: "CODE_INVALIDE" })
  const p = s.page
  await p.goto(`${BASE}/inscription`)
  await p.locator("#courriel").fill("lea@exemple.fr")
  await p.getByRole("button", { name: "Recevoir mon code" }).click()
  await p.waitForURL("**/inscription/code")
  await p.getByLabel("Code à 6 chiffres").fill("000000")
  await p.getByText("Ce code ne marche pas").waitFor({ timeout: 5000 })
  check(new URL(p.url()).pathname === "/inscription/code", "6. CODE_INVALIDE : on reste, le message s'affiche")
  await s.close()
}
{
  const s = await session({ envoi: { status: 429, corps: { code: "TROP_DE_CODES" } } })
  const p = s.page
  await p.goto(`${BASE}/inscription`)
  await p.locator("#courriel").fill("lea@exemple.fr")
  await p.getByRole("button", { name: "Recevoir mon code" }).click()
  await p.waitForURL("**/inscription/code")
  await titre(p).filter({ hasText: "Patientez un instant" }).waitFor({ timeout: 5000 })
  check(true, "6. TROP_DE_CODES à l'envoi : 19.3")
  await s.close()
}

// 7. Un mineur qui choisit une offre va au chemin du parent, même si l'âge lu à l'arrivée était inconnu.
{
  const s = await session({ moi: moiDe({ mineur: true, classe: "Terminale" }) })
  const p = s.page
  await p.goto(`${BASE}/offres`)
  await p.getByRole("button", { name: "Choisir au mois" }).click()
  await p.waitForURL("**/offres/parent")
  await titre(p).filter({ hasText: "L'accord d'un parent" }).waitFor()
  check(true, "7. mineur : l'accord d'un parent")
  await s.close()
}
// 8. Déconnexion qui échoue : le cookie reste, donc l'écran ne dit pas « déconnecté » et l'appareil n'est pas effacé (lu par Claudette 1 pour #142, reproduit le 05/11).
for (const [nom, repondre] of [["le serveur refuse", (r) => r.fulfill({ status: 500, contentType: "application/json", body: "{}" })], ["le réseau coupe", (r) => r.abort()]]) {
  const s = await session({ moi: moiDe() }, { width: 1536, height: 695 })
  const p = s.page
  await p.route("**/api/auth/sign-out", repondre)
  await p.goto(`${BASE}/compte`)
  const lecture = p.locator('[data-compte="ordi"]')
  await lecture.getByRole("button", { name: "Se déconnecter" }).click()
  await p.evaluate(() => localStorage.setItem("orientai_calendar_completions_v1", "[\"temoin\"]"))
  const avant = await p.evaluate(() => localStorage.getItem("orientai_calendar_completions_v1"))
  await p.getByRole("dialog").getByRole("button", { name: "Se déconnecter" }).click()
  await p.waitForTimeout(1200)
  check(await p.getByRole("heading", { name: "À bientôt" }).count() === 0, `8. ${nom} : l'écran ne dit pas « à bientôt »`)
  check(await lecture.getByRole("heading", { name: "Mon compte" }).isVisible(), `8. ${nom} : Mon compte reste affiché`)
  check(await p.evaluate(() => localStorage.getItem("orientai_calendar_completions_v1")) === avant && avant !== null, `8. ${nom} : rien n'est effacé de l'appareil`)
  await s.close()
}
{
  const s = await session({ moi: moiDe() }, { width: 1536, height: 695 })
  const p = s.page
  let refus = true
  await p.route("**/api/auth/sign-out", (r) => (refus ? r.fulfill({ status: 500, contentType: "application/json", body: "{}" }) : r.fulfill({ status: 200, contentType: "application/json", body: "{}" })))
  await p.goto(`${BASE}/compte`)
  const lecture = p.locator('[data-compte="ordi"]')
  await lecture.getByRole("button", { name: "Se déconnecter" }).click()
  await p.getByRole("dialog").getByRole("button", { name: "Se déconnecter" }).click()
  await lecture.getByText("Cela n'a pas marché. Réessayez.").waitFor({ timeout: 5000 }).then(() => check(true, "8. le message d'échec s'affiche"), () => check(false, "8. le message d'échec s'affiche"))
  refus = false
  await lecture.getByRole("button", { name: "Se déconnecter" }).click()
  await p.getByRole("dialog").getByRole("button", { name: "Se déconnecter" }).click()
  await p.getByRole("heading", { name: "À bientôt" }).waitFor({ timeout: 10000 }).then(() => check(true, "8. une nouvelle tentative qui réussit : à bientôt"), () => check(false, "8. une nouvelle tentative qui réussit : à bientôt"))
  await s.close()
}
done()
