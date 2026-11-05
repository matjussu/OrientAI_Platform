/**
 * LB sur le vrai serveur : Better Auth, PostgreSQL local, e-mail affiché sans envoi, dans Chromium, sur un build. Rien de payant.
 *   DATABASE_URL=... BASE=http://localhost:4421 node verify/clairiere/parcours-chaine.verif.mjs
 * Le serveur visé doit tourner avec `CLAIRIERE_DEV_COURRIELS=1` : sans ce drapeau, la route qui rend les codes est fermée (05/11).
 * Levier de falsification : SABOTAGE=suppression cherche un compte qui existe, le contrôle doit rougir. La suppression elle-même est falsifiée au serveur (L2).
 */
import { execFileSync } from "node:child_process"
import { createHmac } from "node:crypto"

import { chromium } from "@playwright/test"

const BASE = process.env.BASE || "http://localhost:4421"
const BASE_NOM = process.env.BASE_NOM || "clairiere_ecran"
const sql = (q) => execFileSync("docker", ["exec", "clairiere-dev", "psql", "-U", "clairiere", "-d", BASE_NOM, "-Atc", q], { encoding: "utf8" }).trim()
let echecs = 0
let total = 0
const check = (ok, nom) => {
  total++
  if (!ok) echecs++
  console.log(`${ok ? "OK  " : "FAIL"} ${nom}`)
}
const nav = await chromium.launch()
const ouvrir = async (device = { width: 390, height: 844 }) => {
  const ctx = await nav.newContext({ viewport: device })
  const page = await ctx.newPage()
  const erreurs = []
  // L'adresse et la pile disent d'où vient l'erreur : une erreur de page ne se filtre jamais, elle s'explique.
  page.on("pageerror", (e) => erreurs.push(`${String(e)} [${page.url()}] ${(e.stack ?? "").split("\n").slice(1, 3).join(" ")}`))
  return { ctx, page, erreurs }
}
const titre = (p, t) => p.locator("main h1").filter({ hasText: t }).waitFor({ timeout: 20000 })
const adresse = (n) => `lea.${process.pid}.${n}@exemple.fr`

async function lireCode(p, a) {
  for (let i = 0; i < 20; i++) {
    const r = await p.request.get(`${BASE}/api/dev/courriels?a=${encodeURIComponent(a)}`)
    if (r.ok()) {
      // Le sujet commence par le code (gabarits.ts) : le reste du corps porte des dates et des numéros.
      const m = (await r.json()).courriels?.[0]?.sujet?.match(/^(\d{6}) /)
      if (m) return m[1]
    }
    await p.waitForTimeout(300)
  }
  throw new Error(`aucun code pour ${a}`)
}
async function jusquAuCode(p, a, depart = "/inscription") {
  await p.goto(`${BASE}${depart}`)
  await p.locator("#courriel").fill(a)
  await p.getByRole("button", { name: "Recevoir mon code" }).click()
  await p.waitForURL(/\/code/, { timeout: 20000 })
  await p.getByLabel("Code à 6 chiffres").fill(await lireCode(p, a))
}

// 1. Inscription complète, sur le vrai serveur.
const a1 = adresse(1)
{
  const { ctx, page: p, erreurs } = await ouvrir()
  await jusquAuCode(p, a1)
  await p.waitForURL("**/bienvenue/naissance", { timeout: 20000 })
  check(true, "1. un vrai code ouvre l'onboarding")
  await p.getByLabel(/Date de naissance/).fill("14032005")
  await p.waitForURL("**/bienvenue/classe", { timeout: 20000 })
  await p.getByRole("button", { name: "Terminale" }).click()
  await p.waitForURL("**/bienvenue/filiere", { timeout: 20000 })
  // Reprise après abandon : le serveur sait où on en est, même après un rechargement.
  await p.goto(`${BASE}/offres`)
  await p.waitForURL("**/bienvenue/filiere", { timeout: 20000 })
  check(true, "1. rechargement au milieu : retour à l'étape manquante, dite par le serveur")
  await p.getByRole("button", { name: "Générale", exact: true }).click()
  await p.waitForURL("**/bienvenue/prenom", { timeout: 20000 })
  await p.getByLabel("Votre prénom").fill("Léa")
  await p.getByRole("button", { name: "Continuer" }).click()
  await p.waitForURL("**/offres", { timeout: 20000 })
  await titre(p, "Bienvenue, Léa.")
  check(true, "1. le prénom clôt l'onboarding, les offres s'ouvrent")
  const moi = await (await p.request.get(`${BASE}/api/v1/moi`)).json()
  check(moi.connecte === true && moi.onboarding === null && moi.classe === "Terminale" && moi.voie === "Générale" && moi.prenom === "Léa" && moi.mineur === false, `1. /moi le confirme (${moi.classe}, ${moi.voie})`)
  check(!erreurs.length, `1. aucune erreur de page (${erreurs[0] ?? ""})`)
  await ctx.close()
}

// 2. Connexion d'un compte qui existe : pas d'onboarding, retour d'où l'on venait.
{
  const { ctx, page: p } = await ouvrir({ width: 1280, height: 860 })
  await jusquAuCode(p, a1, `/connexion?retour=${encodeURIComponent("/echeances")}`)
  await p.waitForURL("**/echeances", { timeout: 20000 })
  check(true, "2. connexion d'un compte connu : retour à l'écran d'origine, sans onboarding")
  await ctx.close()
}

// 3. Moins de 15 ans : compte supprimé, session révoquée.
const a3 = adresse(3)
{
  const { ctx, page: p } = await ouvrir()
  await jusquAuCode(p, a3)
  await p.waitForURL("**/bienvenue/naissance", { timeout: 20000 })
  const annee = new Date().getFullYear() - 10
  await p.getByLabel(/Date de naissance/).fill(`0101${annee}`)
  await p.waitForURL("**/bienvenue/refus", { timeout: 20000 })
  await titre(p, "Il faut avoir 15 ans")
  // Le levier cherche le compte du scénario 1, qui existe : le contrôle doit rougir. Il prouve qu'une ligne présente se voit.
  const cible = process.env.SABOTAGE === "suppression" ? a1 : a3
  const nb = Number(sql(`select count(*) from comptes where lower(email) = '${cible}'`))
  check(nb === 0, `3. compte supprimé en base (${nb} ligne)`)
  const moi = await (await p.request.get(`${BASE}/api/v1/moi`)).json()
  check(moi.connecte === false, "3. la session ne vaut plus rien")
  await p.getByRole("button", { name: "Compris" }).click()
  await p.waitForURL(`${BASE}/`, { timeout: 20000 })
  check(true, "3. Compris mène à l'accueil")
  await ctx.close()
}

// 4. Mauvais code, vrai refus du serveur.
{
  const { ctx, page: p } = await ouvrir()
  const a = adresse(4)
  await p.goto(`${BASE}/inscription`)
  await p.locator("#courriel").fill(a)
  await p.getByRole("button", { name: "Recevoir mon code" }).click()
  await p.waitForURL("**/inscription/code", { timeout: 20000 })
  const vrai = await lireCode(p, a)
  await p.getByLabel("Code à 6 chiffres").fill(vrai === "000000" ? "111111" : "000000")
  await p.getByText("Ce code ne marche pas").waitFor({ timeout: 10000 })
  check(new URL(p.url()).pathname === "/inscription/code", "4. un mauvais code : on reste, le message s'affiche")
  await ctx.close()
}

// ---- LC : le mur, sur le vrai compteur et le faux moteur. ----
const COMPTE = (a) => sql(`select id from comptes where lower(email) = '${a}'`)
async function poser(p, q, variante = ".cq-tel") {
  const barre = p.locator(variante).getByLabel("Votre question")
  await barre.fill(q)
  await p.locator(variante).getByRole("button", { name: "Envoyer" }).click()
}
const bulle = (p, q) => p.locator(".cq-tel .bulle-moi").filter({ hasText: q })

// 5. Sans compte : une question servie, la suivante ouvre l'invitation, le texte reste.
{
  const { ctx, page: p, erreurs } = await ouvrir()
  await p.goto(`${BASE}/`)
  await poser(p, "Quelles licences de maths à Rennes ?")
  await p.waitForURL(/\/conversation\//, { timeout: 20000 })
  await p.locator(".cq-tel .claire").first().waitFor({ timeout: 25000 })
  await p.getByRole("button", { name: "S'inscrire" }).waitFor({ timeout: 10000 })
  check(true, "5. sans compte : la première question est servie, la pastille dit S'inscrire")
  await p.locator(".cq-tel").getByRole("button", { name: "Envoyer" }).waitFor({ timeout: 25000 })
  await poser(p, "Et les débouchés de cette licence ?")
  await p.getByRole("dialog", { name: "Inscrivez-vous" }).waitFor({ timeout: 25000 })
  check(await p.locator(".cq-tel").getByLabel("Votre question").inputValue() === "Et les débouchés de cette licence ?", "5. COMPTE_REQUIS : l'invitation s'ouvre, le texte reste dans la barre")
  check(await bulle(p, "Et les débouchés").count() === 0, "5. la question refusée sort du fil")
  const conv = new URL(p.url()).pathname
  await p.getByRole("button", { name: "Créez votre compte gratuitement" }).click()
  await p.waitForURL("**/inscription?retour=*", { timeout: 15000 })
  check(new URL(p.url()).searchParams.get("retour") === conv, "5. créer un compte garde l'adresse de retour")
  check(!erreurs.length, `5. aucune erreur de page (${erreurs[0] ?? ""})`)
  await ctx.close()
}

// 6 à 9 : un compte gratuit, connecté par le vrai parcours.
const a6 = adresse(6)
{
  const { ctx, page: p, erreurs } = await ouvrir()
  await jusquAuCode(p, a6)
  await p.waitForURL("**/bienvenue/naissance", { timeout: 20000 })
  await p.getByLabel(/Date de naissance/).fill("14032005")
  await p.waitForURL("**/bienvenue/classe", { timeout: 20000 })
  await p.getByRole("button", { name: "Terminale" }).click()
  await p.waitForURL("**/bienvenue/filiere", { timeout: 20000 })
  await p.getByRole("button", { name: "Générale", exact: true }).click()
  await p.waitForURL("**/bienvenue/prenom", { timeout: 20000 })
  await p.getByLabel("Votre prénom").fill("Léa")
  await p.getByRole("button", { name: "Continuer" }).click()
  await p.waitForURL("**/offres", { timeout: 20000 })
  await p.getByRole("link", { name: "Continuer gratuitement" }).click()
  await p.waitForURL(`${BASE}/`, { timeout: 20000 })
  // Cinq questions réelles au compteur, sur le faux moteur.
  await poser(p, "Question numéro un sur les licences ?")
  await p.waitForURL(/\/conversation\//, { timeout: 20000 })
  await p.locator(".cq-tel").getByRole("button", { name: "Envoyer" }).waitFor({ timeout: 25000 })
  for (const n of ["deux", "trois", "quatre", "cinq"]) {
    await poser(p, `Question numéro ${n} sur les licences ?`)
    await p.locator(".cq-tel .claire").nth(["deux", "trois", "quatre", "cinq"].indexOf(n) + 1).waitFor({ timeout: 25000 })
    await p.locator(".cq-tel").getByRole("button", { name: "Envoyer" }).waitFor({ timeout: 25000 })
  }
  // Le décor du bas dépasse de la page sans y être visible : elle ne doit jamais se décaler (oracle du 05/11, décalage de 73 px vu sur la planche).
  const decalage = await p.evaluate(() => { const m = document.querySelector("#main-tel"); m.scrollLeft = 73; return [m.scrollLeft, m.scrollTop] })
  check(decalage[0] === 0 && decalage[1] === 0, `6. la page de la conversation ne peut pas se décaler (${decalage})`)
  const reste = async () => (await (await p.request.get(`${BASE}/api/v1/moi`)).json()).reste
  await p.waitForTimeout(1500)
  check((await reste()) === 0, `6. cinq questions soldées par le serveur (reste ${await reste()})`)
  await p.getByRole("button", { name: "Voir les offres" }).first().waitFor({ timeout: 10000 })
  check(true, "6. la pastille dit Voir les offres")

  // 6. Sixième question : refus à l'envoi, le texte reste.
  await poser(p, "Une sixième question sur les bourses ?")
  const carte = p.getByRole("dialog", { name: "Vous avez épuisé votre nombre de questions" }).locator("visible=true")
  await carte.waitFor({ timeout: 25000 })
  check(await p.locator(".cq-tel").getByLabel("Votre question").inputValue() === "Une sixième question sur les bourses ?", "6. QUOTA_EPUISE : la carte s'ouvre, le texte reste dans la barre")
  check(await bulle(p, "Une sixième").count() === 0, "6. la question refusée sort du fil")
  await p.locator('.cq-tel button:has-text("Plus tard")').click()
  await p.waitForTimeout(500)
  check(await p.locator('.cq-tel .mu-barre[data-mur="oui"]').count() === 0, "6. Plus tard referme la carte")

  // 7. La détresse passe toujours : le filtre tourne avant le mur.
  await poser(p, "faux:crise je n'en peux plus")
  // La crise structurée affiche les numéros, pas le texte du moteur (Reponse.tsx, Crise).
  await p.locator('.cq-tel a[href="tel:3114"]').first().waitFor({ timeout: 25000 })
  check(await p.locator('.cq-tel .mu-barre[data-mur="oui"]').count() === 0, "7. crise à quota vide : servie, sans mur")
  await p.locator(".cq-tel").getByRole("button", { name: "Envoyer" }).waitFor({ timeout: 25000 })

  // 8. Filtre en panne à quota vide : la carte, et l'aide douce avec.
  await poser(p, "faux:filtre une question normale")
  await carte.waitFor({ timeout: 25000 })
  check(await p.locator(".cq-tel").getByText("tu peux en parler au psy de ton lycée").isVisible(), "8. filtre en panne à quota vide : l'aide douce s'affiche avec le mur")
  await p.locator('.cq-tel button:has-text("Plus tard")').click()
  await p.waitForTimeout(400)

  // 9. Depuis le mur : les offres, et retour à la conversation.
  const conv = new URL(p.url()).pathname
  await p.getByRole("button", { name: "Voir les offres" }).first().click()
  await p.waitForURL("**/offres?depuis=mur*", { timeout: 15000 })
  await titre(p, "Continuer maintenant")
  await p.getByRole("button", { name: "Attendre samedi" }).click()
  await p.waitForURL(`**${conv}`, { timeout: 15000 })
  check(true, "9. offres depuis le mur, Attendre samedi ramène à la conversation")

  // 10. Mur depuis l'accueil : la carte s'ouvre sur l'accueil, conversation vide retirée.
  await p.goto(`${BASE}/`)
  await poser(p, "Une question depuis l'accueil, au mur ?")
  await carte.waitFor({ timeout: 25000 })
  await p.waitForURL((u) => u.pathname === "/" && !u.search, { timeout: 5000 })
  check(await p.locator(".cq-tel").getByLabel("Votre question").inputValue() === "Une question depuis l'accueil, au mur ?", "10. mur depuis l'accueil (19.5) : la carte y est, le texte aussi")
  check(!new URL(p.url()).search, "10. l'adresse est nettoyée : un rechargement ne rouvre rien")

  // 11. Pause à 40 par jour, posée en base : la carte de pause, sans offres.
  const id = COMPTE(a6)
  check(Boolean(id), "11. compte retrouvé en base")
  // Sujet du contrat, section 2.1 : le compteur lit la pause par sujet.
  const sujet = createHmac("sha256", process.env.CLAIRIERE_SUJET_SECRET ?? "essai-sujet").update(`compte:${id}`).digest("base64url").slice(0, 32)
  sql(`insert into pauses (compte_id, sujet, motif) values ('${id}', '${sujet}', 'quarante')`)
  await p.goto(`${BASE}/`)
  await poser(p, "Encore une question un jour de pause ?")
  const pause = p.getByRole("dialog", { name: "Vous avez beaucoup demandé à Claire aujourd'hui" }).locator("visible=true")
  await pause.waitFor({ timeout: 25000 })
  check(await p.locator('.cq-tel button:has-text("Compris")').count() === 1, "11. PAUSE quarante : 19.6, avec Compris et sans offres")
  check(!erreurs.length, `6 à 11. aucune erreur de page (${erreurs[0] ?? ""})`)
  await ctx.close()
}

// ---- L5 : Stripe en mode test, vrai cadre, vraie session, vrai droit. Gratuit : cartes de test. ----
const carte = (p) => p.frameLocator('[data-emplacement="champs"] iframe').first()
async function payerCarte(p, numero = "4242424242424242") {
  await carte(p).locator('input[name="number"]').waitFor({ timeout: 40000 })
  await carte(p).locator('input[name="number"]').fill(numero)
  await carte(p).locator('input[name="expiry"]').fill("12 / 34")
  await carte(p).locator('input[name="cvc"]').fill("123")
  await p.waitForTimeout(600)
  await p.locator(".pa-pay").click()
}
async function jusquAuxOffres(p, a, naissance) {
  await jusquAuCode(p, a)
  await p.waitForURL("**/bienvenue/naissance", { timeout: 20000 })
  await p.getByLabel(/Date de naissance/).fill(naissance)
  await p.waitForURL("**/bienvenue/classe", { timeout: 20000 })
  await p.getByRole("button", { name: "Terminale" }).click()
  await p.waitForURL("**/bienvenue/filiere", { timeout: 20000 })
  await p.getByRole("button", { name: "Générale", exact: true }).click()
  await p.waitForURL("**/bienvenue/prenom", { timeout: 20000 })
  await p.getByLabel("Votre prénom").fill("Léa")
  await p.getByRole("button", { name: "Continuer" }).click()
  await p.waitForURL("**/offres", { timeout: 20000 })
  await titre(p, "Bienvenue, Léa.")
}
const moiDe = async (p) => (await p.request.get(`${BASE}/api/v1/moi`)).json()
// Recette du 05/11, Chrome Windows : « Jusqu'au [date] », « [Prix] par mois » et une Visa 4242 écrite en dur à l'écran, chaîne verte. Elle ne lisait que `/moi`, jamais le texte. Falsifié le 05/11 sur le build 3766fb9 : le contrôle rougit.
const sansMarque = async (p, nom) => {
  const trous = (await p.locator("body").innerText()).match(/\[(date|prix|nom)\]|4242/gi)
  check(!trous, `${nom} : aucune marque de l'atelier à l'écran (${trous ?? ""})`)
}

// 12. Un majeur paie au mois : droit ouvert, Mon compte, résiliation et reprise chez Stripe, suppression.
const a12 = adresse(12)
{
  const { ctx, page: p, erreurs } = await ouvrir()
  await jusquAuxOffres(p, a12, "14032005")
  check(await p.getByText("9,90 € par mois").first().isVisible(), "12. les cartes affichent le montant lu chez Stripe")
  check(await p.getByText(/dates par e-mail : bientôt/).first().isVisible(), "12. la ligne des rappels dit bientôt")
  await sansMarque(p, "12. offres")
  await p.getByRole("button", { name: "Choisir au mois" }).click()
  await p.waitForURL("**/paiement", { timeout: 20000 })
  await titre(p, "Votre paiement")
  await payerCarte(p, "4000000000000002")
  await p.locator(".pa-msg").filter({ hasText: "refusée" }).waitFor({ timeout: 30000 })
  check(await p.locator(".pa-pay").getAttribute("data-pay") === "idle", "12. carte refusée : le message de Stripe, le bouton revient")
  check((await moiDe(p)).offre === "gratuit", "12. carte refusée : aucun droit ouvert")
  await payerCarte(p)
  await titre(p, "C'est bon, Léa.")
  check(true, "12. carte acceptée : le sceau")
  const m = await moiDe(p)
  check(m.offre === "mois" && m.reste === null && m.payeur === "eleve", `12. droit ouvert par le serveur (${m.offre}, ${m.payeur})`)
  await p.goto(`${BASE}/paiement`)
  await p.waitForTimeout(1500)
  await p.goto(`${BASE}/compte`)
  await p.locator(".cq-tel .co-page").getByText("Premium").first().waitFor({ timeout: 20000 })
  check(true, "12. Mon compte dit Premium")
  await sansMarque(p, "12. Mon compte")
  await p.locator(".cq-tel").getByRole("button", { name: /^Résilier/ }).first().click()
  await p.locator(".cq-tel .co-feuille").waitFor({ timeout: 5000 })
  await sansMarque(p, "12. la feuille de résiliation")
  await p.locator(".cq-tel .co-feuille").getByRole("button", { name: /Résilier/ }).first().click()
  await p.waitForTimeout(2500)
  await sansMarque(p, "12. Mon compte résilié")
  check(/Jusqu'au \d{1,2} \S+ \d{4}/.test(await p.locator(".cq-tel .co-page").first().innerText()), "12. résilié : la vraie date de fin s'affiche")
  check(Boolean((await moiDe(p)).resiliation_le), "12. résilier : la date de fin vient de Stripe, et l'accès reste")
  check((await moiDe(p)).offre === "mois", "12. résilié : l'accès court jusqu'à la fin")
  await p.locator(".cq-tel").getByRole("button", { name: /Reprendre/ }).first().click()
  await p.waitForTimeout(2500)
  check(!(await moiDe(p)).resiliation_le, "12. reprendre : plus de date de fin")
  check(!erreurs.length, `12. aucune erreur de page (${erreurs[0] ?? ""})`)
  await ctx.close()
}

// 13. Un mineur : le parent paie par son lien, sans compte.
const a13 = adresse(13)
const parent = `parent.${process.pid}@exemple.fr`
{
  const { ctx, page: p } = await ouvrir()
  await jusquAuxOffres(p, a13, `1403${new Date().getFullYear() - 16}`)
  await p.getByRole("button", { name: "Choisir au mois" }).click()
  await p.waitForURL("**/offres/parent", { timeout: 20000 })
  await titre(p, "L'accord d'un parent")
  await p.getByLabel("E-mail de votre parent").fill(parent)
  await p.getByRole("button", { name: "Envoyer le lien" }).click()
  await p.waitForURL("**/offres/parent/envoye", { timeout: 20000 })
  await titre(p, "Lien envoyé")
  const r = await p.request.get(`${BASE}/api/dev/courriels?a=${encodeURIComponent(parent)}`)
  const texte = (await r.json()).courriels[0].texte
  const lien = texte.match(/https?:\/\/\S*\/parent\/[A-Za-z0-9_-]+/)?.[0]
  check(Boolean(lien) && texte.includes("Léa"), "13. l'e-mail au parent porte le lien et le prénom")
  const ctxParent = await nav.newContext({ viewport: { width: 390, height: 844 } })
  const q = await ctxParent.newPage()
  await q.goto(lien)
  await titre(q, "L'offre de Léa")
  check(true, "13. le parent ouvre sa page, sans compte")
  await carte(q).locator('input[name="number"]').waitFor({ timeout: 40000 })
  await q.locator(".pa-pay").click()
  await q.waitForTimeout(800)
  check(/Cochez d'abord la case/.test(await q.locator(".pa-msg").innerText()), "13. sans la case, Payer ne part pas")
  await q.getByRole("checkbox").check()
  await payerCarte(q)
  await titre(q, "Merci")
  const m = await moiDe(p)
  check(m.offre === "mois" && m.payeur === "parent" && m.mineur === true, `13. le droit s'ouvre chez l'élève (${m.offre}, payé par ${m.payeur})`)
  await q.goto(lien)
  await titre(q, "Ce lien a déjà servi")
  check(true, "13. le lien sert une seule fois")
  await q.goto(`${lien}?action=resilier`)
  await titre(q, "Résilier Premium")
  await sansMarque(q, "13. résiliation du parent")
  await q.getByRole("button", { name: "Résilier" }).click()
  await titre(q, "C'est fait")
  await sansMarque(q, "13. résiliation faite")
  check(Boolean((await moiDe(p)).resiliation_le), "13. le parent résilie par son lien, sans compte")
  await ctxParent.close()
  await ctx.close()
}

// 16. Supérieur : sans date 2027, la carte Mon Master n'est pas proposée.
{
  const { ctx, page: p } = await ouvrir()
  const a = adresse(16)
  await jusquAuCode(p, a)
  await p.waitForURL("**/bienvenue/naissance", { timeout: 20000 })
  await p.getByLabel(/Date de naissance/).fill("14032003")
  await p.waitForURL("**/bienvenue/classe", { timeout: 20000 })
  await p.getByRole("button", { name: "Licence 3" }).click()
  await p.waitForURL("**/bienvenue/filiere", { timeout: 20000 })
  await p.getByRole("button", { name: "Droit" }).click()
  await p.waitForURL("**/bienvenue/prenom", { timeout: 20000 })
  await p.getByLabel("Votre prénom").fill("Léa")
  await p.getByRole("button", { name: "Continuer" }).click()
  await p.waitForURL("**/offres", { timeout: 20000 })
  await titre(p, "Bienvenue, Léa.")
  await p.getByRole("button", { name: "Choisir au mois" }).waitFor({ timeout: 10000 })
  check(await p.getByText("Pack Mon Master").count() === 0 && (await p.locator("body").innerText()).indexOf("[date]") < 0, "16. pas de carte Mon Master, aucun « [date] » à l'écran")
  await p.screenshot({ path: process.env.CAPTURE_SUP ?? "/dev/null" }).catch(() => {})
  await ctx.close()
}

// 15. À l'ordinateur aussi, la conversation ne se décale pas (oracle du 05/11 : barre remontée de 124 px, en-tête disparu).
{
  const { ctx, page: p } = await ouvrir({ width: 1280, height: 860 })
  await p.goto(`${BASE}/`)
  await poser(p, "Quelles licences de maths à Rennes ?", ".cq-ordi")
  await p.waitForURL(/\/conversation\//, { timeout: 20000 })
  await p.locator(".cq-ordi section.lecture").waitFor({ timeout: 20000 })
  const v = await p.evaluate(() => { const m = document.querySelector(".cq-ordi section.lecture"); m.scrollTop = 124; return getComputedStyle(m).overflow === "clip" ? m.scrollTop : -1 })
  check(v === 0, `15. la conversation à l'ordinateur ne peut pas se décaler (${v})`)
  await ctx.close()
}

// 14. Lien d'un mineur refusé, et lien inconnu.
{
  const { ctx, page: p } = await ouvrir()
  await p.goto(`${BASE}/parent/jeton-qui-n-existe-pas`)
  await titre(p, "Ce lien a expiré")
  check(true, "14. un jeton inconnu : lien expiré, rien de révélé")
  await ctx.close()
}

await nav.close()
if (!total) throw new Error("aucun contrôle joué")
console.log(`${total - echecs} verts sur ${total}`)
process.exit(echecs ? 1 : 0)
