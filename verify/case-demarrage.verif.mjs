/**
 * La case au paiement (ordre 2026-11-09-1455, pièce B), jouée dans Chromium sur un build, avec le vrai Stripe en MODE TEST : sans la case,
 * Payer refuse ; cochée, elle s'écrit au serveur ; puis un vrai paiement par la carte de test 4242, le droit porte la date de la demande,
 * le remerciement la confirme ; enfin une vraie rétractation (pièce A) rembourse chez Stripe par la facture de la session. Le parent : ses
 * deux cases, à l'ordinateur et au téléphone. Aucun moteur, aucun appel payant, aucune clé réelle (refusée par stripe.ts).
 *   flock -o /tmp/clairiere-lourd.lock sh -c 'CLAIRIERE_COMPTES=on ./node_modules/.bin/next build && node verify/case-demarrage.verif.mjs'
 * Variables : STRIPE_SECRET_KEY_TEST et STRIPE_PUBLISHABLE_KEY_TEST, CAPTURES.
 */
import { execFileSync, spawn } from "node:child_process"
import { createHash } from "node:crypto"
import { mkdirSync } from "node:fs"

import Stripe from "stripe"
import { join } from "node:path"

import { freePort, killPort, launchPage, makeCheck, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const { check, done } = makeCheck()
const NOM = `clairiere_case_${process.pid}`
const DB = `postgres://clairiere:clairiere@localhost:5433/${NOM}`
const portSite = await freePort(4580)
const BASE = `http://localhost:${portSite}`
const CAPTURES = process.env.CAPTURES || `/tmp/clairiere-case-${process.pid}`
mkdirSync(CAPTURES, { recursive: true })
const sk = process.env.STRIPE_SECRET_KEY_TEST ?? "", pk = process.env.STRIPE_PUBLISHABLE_KEY_TEST ?? ""
if (!/^(sk|rk)_test_/.test(sk) || !/^pk_test_/.test(pk)) throw new Error("clés Stripe de TEST requises")

const psql = (sql) => execFileSync("docker", ["exec", "clairiere-dev", "psql", "-U", "clairiere", "-d", "postgres", "-c", sql], { stdio: "pipe" })
const base = (sql) => execFileSync("docker", ["exec", "clairiere-dev", "psql", "-U", "clairiere", "-d", NOM, "-Atc", sql], { encoding: "utf8" }).trim().split("\n")[0]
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
const jusqua = async (f, ms = 30_000) => {
  const fin = Date.now() + ms
  let v = await f()
  while (!v && Date.now() < fin) {
    await new Promise((r) => setTimeout(r, 400))
    v = await f()
  }
  return v
}
const api = (p, chemin, methode = "GET", corps) => p.evaluate(async ([c, m, b]) => {
  const r = await fetch(`/api${c}`, { method: m, headers: b ? { "content-type": "application/json" } : {}, body: b ? JSON.stringify(b) : undefined })
  return { statut: r.status, corps: await r.json().catch(() => null) }
}, [chemin, methode, corps])
async function eleve(p, email, naissance) {
  await p.goto(`${BASE}/`)
  await p.waitForSelector('html[data-coquille="prete"]')
  await api(p, "/auth/email-otp/send-verification-otp", "POST", { email, type: "sign-in" })
  const { corps } = await api(p, `/dev/courriels?a=${encodeURIComponent(email)}`)
  await api(p, "/auth/sign-in/email-otp", "POST", { email, otp: /(\d{6})/.exec(corps.courriels[0].sujet)[1] })
  for (const champs of [{ naissance }, { classe: "Licence 1", voie: "Droit" }, { prenom: "Léa", fini: true }]) await api(p, "/v1/profil", "PATCH", champs)
  return base(`SELECT id FROM comptes WHERE email = '${email}'`)
}
/** Le champ de carte de Stripe vit dans un cadre à lui. */
async function saisirCarte(p) {
  const cadre = await jusqua(() => p.frames().find((f) => f.url().includes("elements-inner-payment")), 30_000)
  if (!cadre) throw new Error("cadre de saisie de Stripe introuvable")
  await cadre.locator('input[name="number"]').waitFor({ timeout: 30_000 })
  await cadre.locator('input[name="number"]').fill("4242424242424242")
  await cadre.locator('input[name="expiry"]').fill("12 / 34")
  await cadre.locator('input[name="cvc"]').fill("123")
  const pays = cadre.locator('select[name="country"]')
  if (await pays.count()) await pays.selectOption("FR")
}

const enfants = []
const pages = []
let code = 1
try {
  psql(`CREATE DATABASE ${NOM}`)
  execFileSync("node", ["scripts/comptes/migrer.mjs"], { env: { ...process.env, DATABASE_URL: DB }, stdio: "pipe" })
  const site = spawn("./node_modules/.bin/next", ["start", "--port", String(portSite)], {
    env: {
      ...process.env, DATABASE_URL: DB, CLAIRIERE_COMPTES: "on", BETTER_AUTH_SECRET: "verif-better-auth-au-moins-32-octets-ici", BETTER_AUTH_URL: BASE,
      CLAIRIERE_CLE_MAITRESSE: Buffer.alloc(32, 9).toString("base64"), CLAIRIERE_COURRIEL: "affiche", CLAIRIERE_DEV_COURRIELS: "1",
      CLAIRIERE_SUJET_SECRET: "verif-sujet", CLAIRIERE_BILLET_SECRET: "verif-billet", CLAIRIERE_AVIS_SECRET: "verif-avis", STRIPE_SECRET_KEY: sk, STRIPE_PUBLISHABLE_KEY: pk,
    },
    stdio: ["ignore", "pipe", "pipe"],
  })
  for (const f of [site.stdout, site.stderr]) f.on("data", (d) => { if (process.env.VERBEUX) process.stderr.write(d) })
  enfants.push(site)
  await attendre(`${BASE}/api/health`)

  // ---- L'élève : écran de paiement à l'ordinateur et au téléphone ; le vrai paiement et la rétractation à l'ordinateur ----
  for (const [cote, appareil] of [["tel", "mobile"], ["ordi", { width: 1440, height: 900 }]]) {
    const s = await launchPage({ device: appareil })
    pages.push(s)
    const p = s.page
    const email = `case-${cote}-${process.pid}@exemple.test`
    const compte = await eleve(p, email, "2000-03-14")
    await p.addInitScript(() => sessionStorage.setItem("clairiere_choix_offre", JSON.stringify({ offre: "mois", accord: false })))
    await p.goto(`${BASE}/paiement`)
    const caseB = p.locator("label.pa-demarrage").filter({ visible: true })
    await caseB.waitFor({ timeout: 30_000 })
    check((await caseB.textContent()).includes("J'accepte les conditions de vente et je veux que mon abonnement prenne effet dès maintenant."), `${cote} : texte de la case, celui de Matteo`)
    check(!(await caseB.textContent()).includes("remboursement"), `${cote} : plus de ligne sous la case (Matteo 14892)`)
    // Pièce D : « conditions de vente » de la case mène à la page, dans un nouvel onglet ; le pied ne dit plus « En payant, vous acceptez ».
    check((await caseB.getByRole("link", { name: "conditions de vente" }).getAttribute("href")) === "/conditions-vente", `${cote} : « conditions de vente » de la case mène à la page`)
    check(((await p.locator(".pa-pied").filter({ visible: true }).first().textContent()) ?? "").trim() === "Paiement sécurisé.", `${cote} : le pied dit seulement « Paiement sécurisé. »`)
    // Le titre n'est plus recouvert par la carte de l'offre (Matteo 14892, point 7) : au téléphone, la carte visible commence sous le
    // titre et finit avant le panneau. À l'ordinateur, carte et panneau sont côte à côte : sans objet.
    if (cote === "tel") {
      await p.waitForTimeout(1200)
      const g = await p.evaluate(() => {
        const h1 = [...document.querySelectorAll("h1")].find((h) => h.textContent.includes("Votre paiement") && h.getBoundingClientRect().height > 0)
        const carte = [...document.querySelectorAll(".of-esc")].find((e) => e.getBoundingClientRect().height > 0 && getComputedStyle(e).visibility !== "hidden")
        const panneau = [...document.querySelectorAll(".pa-panneau")].find((e) => e.getBoundingClientRect().height > 0)
        const clip = carte ? Number((getComputedStyle(carte).clipPath.match(/inset\(0px 0px (\d+)px/) ?? [0, 0])[1]) : 0
        return h1 && carte && panneau ? { titreBas: h1.getBoundingClientRect().bottom, carteHaut: carte.getBoundingClientRect().top, carteBasVisible: carte.getBoundingClientRect().bottom - clip, panneauHaut: panneau.getBoundingClientRect().top } : null
      })
      check(Boolean(g) && g.carteHaut >= g.titreBas && g.carteBasVisible <= g.panneauHaut, `${cote} : titre dégagé et carte hors du panneau ${JSON.stringify(g)}`)
    }
    check(!(await caseB.locator("input").isChecked()), `${cote} : la case n'est pas cochée d'avance`)
    await jusqua(() => p.frames().some((f) => f.url().includes("elements-inner-payment")), 30_000)
    await settle(p, { extraMs: 1500 })
    await p.screenshot({ path: join(CAPTURES, `eleve-${cote}-1-case-vide.png`) })

    await p.locator(".pa-pay").filter({ visible: true }).click()
    check(((await p.locator(".pa-msg").filter({ visible: true }).textContent()) ?? "").includes("Cochez d'abord la case des conditions de vente"), `${cote} : sans la case, Payer refuse et le dit`)
    check(base(`SELECT count(*) FROM consentements WHERE compte_id = '${compte}' AND sujet = 'demarrage_immediat'`) === "0", `${cote} : sans la case, rien d'écrit`)

    await caseB.locator("input").check()
    const ecrit = await jusqua(() => base(`SELECT count(*) FROM consentements WHERE compte_id = '${compte}' AND sujet = 'demarrage_immediat' AND valeur`) === "1")
    check(ecrit, `${cote} : la case cochée s'écrit au serveur, rattachée à la session`)
    // Option (a) du 09/11 : sans Apple Pay ni Google Pay sur l'appareil (le Chromium de test), leur place se referme ; plus de blanc.
    const place = await jusqua(async () => p.evaluate(() => { const e = [...document.querySelectorAll(".pa-place-wallets")].find((x) => x.closest(".pa-panneau")?.getBoundingClientRect().height); return e ? { vide: e.getAttribute("data-vide"), affiche: getComputedStyle(e).display } : null }))
    check(Boolean(place) && place.vide === "oui" && place.affiche === "none", `${cote} : sans portefeuille, leur place est refermée ${JSON.stringify(place)}`)
    await settle(p)
    await p.screenshot({ path: join(CAPTURES, `eleve-${cote}-2-case-cochee.png`) })
    if (cote === "tel") {
      check(s.consoleErrors.length === 0, `${cote} : 0 erreur console${s.consoleErrors.length ? ` (${s.consoleErrors.slice(0, 2).join(" | ")})` : ""}`)
      continue
    }

    // Le vrai paiement, en mode test.
    await saisirCarte(p)
    await p.locator(".pa-pay").filter({ visible: true }).click()
    const droit = await jusqua(() => base(`SELECT demarrage_immediat_le IS NOT NULL FROM droits WHERE compte_id = '${compte}'`) === "t", 60_000)
    check(droit, "ordi : payé, le droit porte la date de la demande")
    // Mesure (justification du repli de retractation.ts) : la facture a-t-elle déjà son paiement quand le droit s'ouvre ?
    {
      const sid = base(`SELECT substr(cle_idempotence, 9) FROM droits WHERE compte_id = '${compte}'`)
      const st = new Stripe(sk)
      const ses = await st.checkout.sessions.retrieve(sid)
      const f = ses.invoice ? await st.invoices.retrieve(typeof ses.invoice === "string" ? ses.invoice : ses.invoice.id, { expand: ["payments"] }) : null
      console.log(`MESURE ${new Date().toISOString()} facture ${f?.id ?? "aucune"} : ${f?.payments?.data?.length ?? 0} paiement(s) rattaché(s) à l'ouverture du droit`)
    }
    check(base(`SELECT (SELECT demarrage_immediat_le FROM droits WHERE compte_id = '${compte}') = (SELECT donne_le FROM consentements WHERE compte_id = '${compte}' AND sujet = 'demarrage_immediat' ORDER BY id DESC LIMIT 1)`) === "t", "ordi : c'est la date de la coche, écrite avant le paiement")
    await p.getByText("C'est bon", { exact: false }).filter({ visible: true }).first().waitFor({ timeout: 30_000 })
    await settle(p)
    await p.screenshot({ path: join(CAPTURES, "eleve-ordi-3-paye.png") })
    const { corps } = await api(p, `/dev/courriels?a=${encodeURIComponent(email)}`)
    const merci = corps.courriels.find((m) => m.genre === "merci_achat")
    check(Boolean(merci) && /prenne effet dès maintenant, le \d+ \S+ \d{4} à \d{2}:\d{2}/.test(merci.texte), "ordi : le remerciement confirme la demande, date et heure")
    // Le remerciement, rendu au format téléphone, pour les captures de Matteo.
    if (merci) {
      const t = await launchPage({ device: "mobile" })
      await t.page.setContent(merci.html, { waitUntil: "load" })
      await t.page.screenshot({ path: join(CAPTURES, "mail-merci-avec-case.png"), fullPage: true })
      // La confirmation du contrat jointe (pièce C) : le document lui-même, rendu au téléphone, en tête puis au formulaire.
      const piece = merci.pieces?.[0]
      check(Boolean(piece) && piece.nom === "conditions-de-vente-clairiere.html", "ordi : le remerciement porte les conditions de vente en pièce jointe")
      if (piece) {
        const html = Buffer.from(piece.contenu, "base64").toString("utf8")
        check(html.includes("Formulaire de rétractation") && /Premium au mois, acheté le .*, 4,90\s€\./.test(html), "ordi : la pièce porte l'achat et le formulaire de rétractation")
        await t.page.setContent(html, { waitUntil: "load" })
        await t.page.screenshot({ path: join(CAPTURES, "piece-conditions-1-tete.png") })
        await t.page.getByRole("heading", { name: "Formulaire de rétractation" }).evaluate((e) => e.scrollIntoView({ block: "start" }))
        await t.page.screenshot({ path: join(CAPTURES, "piece-conditions-2-formulaire.png") })
      }
      await t.close()
    }

    // La rétractation de la pièce A, jusqu'au vrai remboursement de Stripe (mode test).
    const r = await api(p, "/v1/retractation", "POST", { prenom: "Léa", nom: "Martin", email })
    check(r.statut === 200 && r.corps.rembourse === true, `ordi : rétractation, remboursement parti (${JSON.stringify(r.corps).slice(0, 120)}) ${base(`SELECT coalesce(derniere_erreur, '') FROM retractations WHERE compte_id = '${compte}'`)}`)
    const ligne = base(`SELECT montant_paye || ':' || montant_rembourse || ':' || coalesce(remboursement_stripe, '') || ':' || (abonnement_annule_le IS NOT NULL) FROM retractations WHERE compte_id = '${compte}'`)
    const [paye, rendu, re, annule] = ligne.split(":")
    check(paye === "490" && rendu === "490" && re.startsWith("re_") && annule === "true", `ordi : Stripe a payé 490, rendu ${rendu} (0 jour écoulé), remboursement ${re.slice(0, 6)}..., abonnement annulé`)
    check(s.consoleErrors.length === 0, `${cote} : 0 erreur console${s.consoleErrors.length ? ` (${s.consoleErrors.slice(0, 2).join(" | ")})` : ""}`)
  }

  // ---- Le parent : ses deux cases ----
  // Le pack du parent à 1366 x 650 : la case allongeait le panneau et la zone du bas défilait de 13 px (CI de #160, 09/11, I10-6-ordi).
  for (const [cote, appareil, offre] of [["tel", "mobile", "mois"], ["ordi", { width: 1440, height: 900 }, "mois"], ["ordi-1366x650-pack", { width: 1366, height: 650 }, "pack"]]) {
    const s = await launchPage({ device: appareil })
    pages.push(s)
    const p = s.page
    const compte = await eleve(p, `case-mineur-${cote}-${process.pid}@exemple.test`, `${new Date().getFullYear() - 16}-03-14`)
    await api(p, "/auth/sign-out", "POST", {})
    // Le pack vendu est celui de Parcoursup (Mon Master n'est pas en vente) : un lycéen.
    if (offre === "pack") base(`UPDATE profils SET classe = 'Terminale', voie = 'Générale' WHERE compte_id = '${compte}'`)
    const jeton = `jeton-case-${cote}-${process.pid}`
    base(`INSERT INTO liens_parent (id, jeton_hache, compte_id, email_parent, offre, expire_le) VALUES ('lien-case-${cote}-${process.pid}', '${createHash("sha256").update(jeton).digest("hex")}', '${compte}', 'parent-${cote}@exemple.test', '${offre === "pack" ? "pack_parcoursup" : "mois"}', now() + interval '7 days')`)
    await p.goto(`${BASE}/parent/${jeton}`)
    const caseB = p.locator("label.pa-demarrage").filter({ visible: true })
    await caseB.waitFor({ timeout: 30_000 })
    check((await caseB.textContent()).includes(`je veux que ${offre === "pack" ? "l'accès" : "l'abonnement"} prenne effet dès maintenant.`), `parent ${cote} : texte de la case, à la troisième personne`)
    if (offre === "pack") {
      await jusqua(() => p.frames().some((f) => f.url().includes("elements-inner-payment")), 30_000)
      await p.waitForTimeout(2500)
      const d = await p.evaluate(() => [...document.querySelectorAll(".bas-defile")].map((e) => ({ s: e.scrollHeight, c: e.clientHeight })).concat([{ s: document.scrollingElement.scrollHeight, c: innerHeight }]))
      check(d.every((x) => x.s <= x.c + 1), `parent ${cote} : rien ne défile, Stripe chargé ${JSON.stringify(d)}`)
      await p.screenshot({ path: join(CAPTURES, `parent-${cote}.png`) })
    }
    await jusqua(() => p.frames().some((f) => f.url().includes("elements-inner-payment")), 30_000)
    await p.locator(".pa-accord:not(.pa-demarrage) input").filter({ visible: true }).check()
    await p.locator(".pa-pay").filter({ visible: true }).click()
    check(((await p.locator(".pa-msg").filter({ visible: true }).textContent()) ?? "").includes("Cochez d'abord la case des conditions de vente"), `parent ${cote} : accord seul, Payer refuse`)
    await caseB.locator("input").check()
    check(await jusqua(() => base(`SELECT version_texte FROM consentements WHERE compte_id = '${compte}' AND sujet = 'demarrage_immediat' AND valeur`).includes(":parent:")), `parent ${cote} : sa case s'écrit, marquée parent`)
    await settle(p, { extraMs: 1200 })
    await p.screenshot({ path: join(CAPTURES, `parent-${cote}-cases.png`) })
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
