/**
 * Dates officielles de Parcoursup 2027 sur le site servi (ordre 2026-11-04-1605). Source : calendrier-parcoursup-2027-805_1.pdf,
 * parcoursup.gouv.fr, lu le 04/11/2026. Ce que l'élève lit, au jour réel et aux jours charnières ; la conformité au
 * pixel est dans conformite.spec.mjs.
 *
 * Lancer depuis la racine du projet, après `next build`, serveur sur BASE (par défaut http://localhost:4410) :
 *   [CAPTURES=<dossier>] node verify/clairiere/dates-officielles.verif.mjs
 * Témoin : le même harnais sur un build de origin/main dafafff rougit (mesuré le 04/11/2026, README du lot).
 */
import { join } from "node:path"
import { launchPage, makeCheck, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const CAPTURES = process.env.CAPTURES
const { check, done } = makeCheck()

const ORDI = { device: { width: 1280, height: 860 }, vue: ".cq-ordi" }
const TEL = { device: { width: 390, height: 844 }, vue: ".cq-tel" }
const FAIT = (ids) => JSON.stringify({ version: 1, completions: Object.fromEntries(ids.map((id) => [id, { completedAt: "2027-02-10T11:00:00.000Z" }])) })
const texte = (t) => t.replace(/\s+/g, " ").trim()

/** Ouvre une page, au jour donné (jour réel si null), et rend son texte visible, espaces insécables normalisés. */
async function ouvrir({ device, vue }, route, jour, faites, capture) {
  const s = await launchPage({ device, ...(faites ? { initStorage: { orientai_calendar_completions_v1: FAIT(faites) } } : {}) })
  if (jour) await s.page.clock.setFixedTime(new Date(jour))
  await s.page.goto(BASE + route)
  await s.page.waitForSelector('html[data-coquille="prete"]')
  await settle(s.page)
  const lu = texte(await s.page.locator(vue).innerText())
  if (CAPTURES && capture) await s.page.screenshot({ path: join(CAPTURES, capture) })
  return { s, lu, vue }
}
const tete = async ({ s, vue }) => texte(await s.page.locator(`${vue} .pe-quand`).innerText()).toLowerCase()
const fermer = async (o, nom) => {
  check(o.s.consoleErrors.length === 0, `${nom} : 0 erreur console (${o.s.consoleErrors.length})`)
  await o.s.close()
}

// ---- Accueil : la frise, au jour réel (ce que voit un élève aujourd'hui) puis au jour fictif des écrans ------
{
  const o = await ouvrir(ORDI, "/", null, null, "accueil-ordi-jour-reel.png")
  check(/18 janv\. ?Ouverture des vœux/i.test(o.lu), "accueil, jour réel : 18 janv., ouverture des vœux")
  check(/1er juin ?Premières réponses/i.test(o.lu), "accueil, jour réel : 1er juin, premières réponses")
  check(!/20 janv|\b2 juin/.test(o.lu), "accueil, jour réel : ni 20 janv. ni 2 juin")
  await fermer(o, "accueil ordi")
}
{
  const o = await ouvrir(TEL, "/", "2027-01-15T12:00:00+01:00", null, "accueil-tel-15-janvier.png")
  check(/18 janv\. : ouverture des vœux/i.test(o.lu), "accueil tél., 15/01/2027 : 18 janv. : ouverture des vœux")
  await fermer(o, "accueil tél.")
}

// ---- Échéances : la liste, ordinateur et téléphone, au jour des écrans --------------------------------------
for (const [app, nom] of [[ORDI, "ordi"], [TEL, "tél."]]) {
  const o = await ouvrir(app, "/echeances", "2027-02-10T12:00:00+01:00", null, `echeances-${nom === "ordi" ? "ordi" : "tel"}-10-fevrier.png`)
  for (const [motif, lib] of [[/1er juin/i, "1er juin"], [/7 juin/i, "7 juin"], [/Ouvre le 4 juin/, "Ouvre le 4 juin"], [/9 sept\./i, "9 sept."], [/Ouvre le 10 juin/, "Ouvre le 10 juin"]]) {
    check(motif.test(o.lu), `échéances ${nom} : « ${lib} » affiché`)
  }
  for (const [motif, lib] of [[/\b2 juin/, "2 juin"], [/\b8 juin/, "8 juin"], [/Ouvre le 5 juin/, "Ouvre le 5 juin"], [/10 sept/i, "10 sept."], [/Ouvre le 11 mars/, "Ouvre le 11 mars"], [/Ouvre le 2 avril/, "Ouvre le 2 avril"]]) {
    check(!motif.test(o.lu), `échéances ${nom} : « ${lib} » absent`)
  }
  await fermer(o, `échéances ${nom}`)
}

// ---- Tête « Prochaine étape » aux jours charnières ------------------------------------------------------------
const CAS = [
  ["2026-11-04T12:00:00+01:00", null, "ouvre le 18 janv.", "jour de la mesure : les vœux à venir"],
  ["2027-01-17T12:00:00+01:00", null, "ouvre le 18 janv.", "veille de l'ouverture"],
  ["2027-01-18T12:00:00+01:00", null, "11 mars", "jour de l'ouverture : les vœux, à leur dernier jour"],
  ["2027-02-10T12:00:00+01:00", ["parcoursup-voeux-2027", "dse-2027"], "1er avril", "vœux et bourse faits : la confirmation à son dernier jour, sans « Ouvre le »"],
  // Effet du retrait de « Ouvre le 2 avril » : l'apprentissage garde son rang et annonce sa fin, date absente du PDF (BACKLOG).
  ["2027-02-10T12:00:00+01:00", ["parcoursup-voeux-2027", "dse-2027", "parcoursup-confirmation-2027"], "10 juillet", "puis l'apprentissage, à sa fin, sans « Ouvre le »"],
  ["2027-06-04T12:00:00+02:00", null, "7 juin", "premier jour du classement des vœux en attente"],
]
for (const [jour, faites, attendu, nom] of CAS) {
  const o = await ouvrir(ORDI, "/echeances", jour, faites, null)
  const t = await tete(o)
  check(t.endsWith(attendu), `tête, ${nom} : « ${t} »`)
  if (!attendu.startsWith("ouvre")) check(!t.includes("ouvre le"), `tête, ${nom} : pas de « Ouvre le » sans date officielle`)
  await fermer(o, `tête ${jour.slice(0, 10)}`)
}

done()
