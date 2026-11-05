/**
 * Le vrai parcours à la taille de Matteo, 1536 x 695, sur le vrai serveur et Stripe en mode test : tout tient sans défilement à chaque étape,
 * Stripe compris, et rien ne saute quand ses champs arrivent. Même installation que parcours-chaine.verif.mjs. Ne joue pas en CI : il lui faut les clés Stripe.
 *   DATABASE_URL=... BASE=http://localhost:4421 [SORTIE=dossier] [FENETRE=1536x695] node verify/clairiere/parcours-fenetre.verif.mjs
 * Levier de falsification : SABOTAGE=saut fait grandir l'emplacement de Stripe à son arrivée, le contrôle du saut doit rougir.
 */
import { mkdirSync } from "node:fs"

import { chromium } from "@playwright/test"

import { defauts, repos } from "./fenetre.mjs"

const BASE = process.env.BASE || "http://localhost:4421"
const [W, H] = (process.env.FENETRE || "1536x695").split("x").map(Number)
const SORTIE = process.env.SORTIE
if (SORTIE) mkdirSync(SORTIE, { recursive: true })
let total = 0
let rouges = 0
const check = (ok, nom) => {
  total++
  if (!ok) rouges++
  console.log(`${ok ? "OK  " : "FAIL"} ${nom}`)
}
const nav = await chromium.launch()
const adresse = (n) => `fenetre.${process.pid}.${n}@exemple.fr`
const carte = (p) => p.frameLocator('[data-emplacement="champs"] iframe').first()

async function ouvrir() {
  const ctx = await nav.newContext({ viewport: { width: W, height: H } })
  const page = await ctx.newPage()
  page.setDefaultTimeout(30000)
  return { ctx, page }
}
async function etape(p, nom, capture) {
  await p.waitForTimeout(300)
  await repos(p)
  const d = await defauts(p)
  check(d.length === 0, `${nom} : tout tient${d.length ? " : " + d.slice(0, 3).join(" | ") : ""}`)
  if (SORTIE && capture) await p.screenshot({ path: `${SORTIE}/${capture}.png` })
}
async function lireCode(p, a) {
  for (let i = 0; i < 20; i++) {
    const r = await p.request.get(`${BASE}/api/dev/courriels?a=${encodeURIComponent(a)}`)
    if (r.ok()) {
      const m = (await r.json()).courriels?.[0]?.sujet?.match(/^(\d{6}) /)
      if (m) return m[1]
    }
    await p.waitForTimeout(300)
  }
  throw new Error(`aucun code pour ${a}`)
}
const actif = (p) => p.evaluate(() => `${document.activeElement?.id} ${document.activeElement?.className}`)

async function jusquAuxOffres(p, a, naissance, voir) {
  await p.goto(`${BASE}/inscription`)
  await p.locator("#courriel").waitFor()
  if (voir) {
    await p.waitForTimeout(400)
    check((await actif(p)).includes("courriel"), "e-mail : le curseur est prêt à l'arrivée")
    await p.keyboard.type(a)
    await etape(p, "créer un compte", "1-creer-compte")
  } else await p.locator("#courriel").fill(a)
  await p.getByRole("button", { name: "Recevoir mon code" }).click()
  await p.waitForURL(/\/code/)
  await p.waitForTimeout(500)
  if (voir) {
    check((await actif(p)).includes("otp-champ"), "code : le curseur est prêt à l'arrivée")
    await etape(p, "code", "1b-code")
  }
  const code = await lireCode(p, a)
  if (voir) await p.keyboard.type(code)
  else await p.getByLabel("Code à 6 chiffres").fill(code)
  await p.waitForURL("**/bienvenue/naissance")
  await p.waitForTimeout(500)
  if (voir) {
    check((await actif(p)).includes("otp-champ"), "date : le curseur est prêt à l'arrivée")
    await etape(p, "date de naissance", "2-date-naissance")
    await p.keyboard.type(naissance)
  } else await p.getByLabel(/Date de naissance/).fill(naissance)
  await p.waitForURL("**/bienvenue/classe")
  if (voir) {
    // Pendant l'entrée des cartes : aucune barre de défilement, même un instant.
    let barre = 0
    for (let i = 0; i < 8; i++) {
      barre = Math.max(barre, await p.evaluate(() => { const d = document.querySelector(".bas-defile"); return d ? d.offsetWidth - d.clientWidth : 0 }))
      await p.waitForTimeout(120)
    }
    check(barre === 0, `classe : aucune barre de défilement pendant l'entrée des cartes (${barre} px)`)
    await etape(p, "classe", "3a-classe")
  }
  await p.getByRole("button", { name: "Terminale" }).click()
  await p.waitForURL("**/bienvenue/filiere")
  if (voir) await etape(p, "voie", "3b-voie")
  await p.getByRole("button", { name: "Générale", exact: true }).click()
  await p.waitForURL("**/bienvenue/prenom")
  await p.waitForTimeout(500)
  if (voir) {
    check((await actif(p)).includes("prenom"), "prénom : le curseur est prêt à l'arrivée")
    await p.keyboard.type("Matteo")
    await etape(p, "prénom", "3c-prenom")
  } else await p.getByLabel("Votre prénom").fill("Matteo")
  await p.getByRole("button", { name: "Continuer" }).click()
  await p.waitForURL("**/offres")
  await p.locator("main h1").filter({ hasText: "Bienvenue" }).waitFor()
  await p.waitForTimeout(1200)
}

// Le paiement : le chargement a la forme des champs, puis Stripe arrive à la même place, sans déplacer Payer.
async function controlerPaiement(p, nom, capture) {
  const charge = p.locator(".pa-charge")
  await charge.waitFor({ timeout: 15000 })
  await p.waitForTimeout(150)
  const lire = () => p.evaluate(() => {
    const b = (s) => document.querySelector(s)?.getBoundingClientRect()
    return { payer: b(".pa-pay")?.top, panneau: b(".pa-panneau")?.height, champs: b(".pa-champs")?.top, hChamps: b(".pa-champs")?.height }
  })
  const avant = await lire()
  if (SORTIE && capture) await p.screenshot({ path: `${SORTIE}/${capture}-chargement.png` })
  check(await charge.isVisible(), `${nom} : le chargement est visible à la forme des champs`)
  await carte(p).locator('input[name="number"]').waitFor({ timeout: 40000 })
  await p.locator(".pa-charge").waitFor({ state: "detached", timeout: 15000 })
  if (process.env.SABOTAGE === "saut") await p.addStyleTag({ content: '[data-emplacement="champs"] { margin-top: 40px } .pa-bas { margin-top: 40px !important }' })
  await p.waitForTimeout(700)
  const apres = await lire()
  check(Math.abs(avant.payer - apres.payer) <= 1 && Math.abs(avant.champs - apres.champs) <= 1 && Math.abs(avant.panneau - apres.panneau) <= 1, `${nom} : rien ne saute à l'arrivée de Stripe (${JSON.stringify({ avant, apres })})`)
  // Carte, Apple Pay et Google Pay seulement (Matteo 14346, 14348) : aucun autre moyen du compte dans le cadre.
  const autres = await carte(p).getByText(/Klarna|Amazon Pay|PayPal|Bancontact|Revolut/).count()
  check(autres === 0, `${nom} : aucun autre moyen de paiement dans le cadre`)
  // Moins de vide : 139 px entre Pays et Payer sur ses captures (5.png), 133 px encore avec une hauteur commune aux offres.
  const vide = apres.payer - apres.champs - apres.hChamps
  check(vide <= 60, `${nom} : ${Math.round(vide)} px entre les champs et Payer`)
  const iframe = await p.evaluate(() => document.querySelector('[data-emplacement="champs"] iframe')?.getBoundingClientRect().height)
  console.log(`     hauteur des champs de Stripe : ${iframe}, emplacement ${apres.hChamps}, chargement ${avant.hChamps}`)
  await etape(p, nom, capture)
}

// Majeur, pack : du premier écran au sceau.
{
  const { ctx, page: p } = await ouvrir()
  await jusquAuxOffres(p, adresse(1), `1403${new Date().getFullYear() - 21}`, true)
  await etape(p, "offres", "4-offres")
  await p.getByRole("button", { name: "Choisir le pack" }).click()
  await p.waitForURL("**/paiement")
  await controlerPaiement(p, "paiement au pack", "5-paiement-pack")
  const c = carte(p)
  await c.locator('input[name="number"]').fill("4242424242424242")
  await c.locator('input[name="expiry"]').fill("12 / 34")
  await c.locator('input[name="cvc"]').fill("123")
  await p.waitForTimeout(600)
  await etape(p, "paiement rempli", "5-paiement-rempli")
  await p.locator(".pa-pay").click()
  await p.locator("main h1").filter({ hasText: "C'est bon" }).waitFor({ timeout: 60000 })
  await p.waitForTimeout(2200)
  await etape(p, "validation", "6-validation")
  await p.goto(`${BASE}/compte`)
  await p.locator("[data-compte]").first().waitFor()
  await etape(p, "Mon compte, pack", "9-compte-pack")
  await p.goto(`${BASE}/reglages`)
  await p.locator("main").first().waitFor()
  await etape(p, "Réglages, connecté", "9-reglages")
  await ctx.close()
}
// Majeur, au mois : la phrase de Stripe en plus. Erreurs de saisie : Payer reste dans la fenêtre.
{
  const { ctx, page: p } = await ouvrir()
  await jusquAuxOffres(p, adresse(2), `1403${new Date().getFullYear() - 21}`)
  await p.getByRole("button", { name: "Choisir au mois" }).click()
  await p.waitForURL("**/paiement")
  await controlerPaiement(p, "paiement au mois", "8-paiement-mois")
  await p.locator(".pa-pay").click()
  await p.locator(".pa-msg:not(:empty)").waitFor()
  await etape(p, "paiement au mois, champs vides refusés", "8-paiement-erreurs")
  await ctx.close()
}
// Mineur, au mois : accord d'un parent, lien, page du parent.
{
  const { ctx, page: p } = await ouvrir()
  const parent = `parent.${process.pid}@exemple.fr`
  await jusquAuxOffres(p, adresse(3), `1403${new Date().getFullYear() - 16}`)
  await p.getByRole("button", { name: "Choisir au mois" }).click()
  await p.waitForURL("**/offres/parent")
  await etape(p, "accord d'un parent", "7-accord-parent")
  await p.getByLabel("E-mail de votre parent").fill(parent)
  await p.getByRole("button", { name: "Envoyer le lien" }).click()
  await p.waitForURL("**/offres/parent/envoye")
  await etape(p, "lien envoyé", "7b-lien-envoye")
  const texte = (await (await p.request.get(`${BASE}/api/dev/courriels?a=${encodeURIComponent(parent)}`)).json()).courriels[0].texte
  const lien = texte.match(/https?:\/\/\S*\/parent\/[A-Za-z0-9_-]+/)?.[0]
  const q = (await ouvrir()).page
  await q.goto(lien)
  await q.locator("main h1").filter({ hasText: "L'offre de" }).waitFor()
  await controlerPaiement(q, "page du parent, avant la case", "7c-parent")
  await q.getByRole("checkbox").check()
  await etape(q, "page du parent, case cochée", "7d-parent-coche")
  await q.locator(".pa-pay").click()
  await q.locator(".pa-msg:not(:empty)").waitFor()
  await etape(q, "page du parent, champs vides refusés", "7e-parent-erreurs")
  await ctx.close()
}
await nav.close()
if (!total) throw new Error("aucun contrôle joué : une preuve sur zéro élément ne prouve rien")
console.log(`${total - rouges} verts sur ${total}`)
process.exit(rouges ? 1 : 0)
