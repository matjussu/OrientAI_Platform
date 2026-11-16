// Étape 5 de l'allumage (ordre 2026-11-16-1105) : UN tour réel en visiteur sur clairiere.eu (~0,15 USD, sur la phrase de Matteo).
// Question posée, page fermée 8 s après l'envoi, puis la conversation rouverte dans une page neuve du même contexte (cookie visiteur et
// stockage gardés) après la fin probable du tour. Attendu : la réponse revient seule. Aucune relance d'envoi : un seul tour.
import { createRequire } from "node:module"
const require = createRequire("/home/matteo_linux/projets/OrientAI_Platform-wt-reprise/package.json")
const { chromium } = require("@playwright/test")

const BASE = "https://clairiere.eu"
const QUESTION = "Quels BTS en informatique existent à Rennes ?"
const RETOUR_S = Number(process.env.RETOUR_S || 150)
const releve = { debut: new Date().toISOString(), flux: [], reprises: [] }
const nav = await chromium.launch()
const ctx = await nav.newContext({ viewport: { width: 1280, height: 860 } })
ctx.on("response", (r) => {
  const u = r.url()
  if (u.includes("/api/v1/ask/stream")) releve.flux.push({ statut: r.status(), tour: r.headers()["x-request-id"] ?? null, a: new Date().toISOString() })
  if (u.includes("/api/v1/ask/reprise")) releve.reprises.push({ statut: r.status(), tour: r.headers()["x-request-id"] ?? null, a: new Date().toISOString() })
})
try {
  const p = await ctx.newPage()
  await p.goto(`${BASE}/`, { waitUntil: "domcontentloaded" })
  await p.waitForSelector('html[data-coquille="prete"]', { timeout: 40_000 })
  const z = p.locator(".cq-ordi")
  await z.getByLabel("Votre question").fill(QUESTION)
  await z.getByRole("button", { name: "Envoyer" }).click()
  releve.envoi = new Date().toISOString()
  await p.waitForURL(/\/conversation\//)
  const cid = new URL(p.url()).pathname.split("/").at(-1)
  releve.cid = cid
  await p.waitForTimeout(8_000)
  releve.cle = await p.evaluate((id) => JSON.parse(localStorage.getItem("orientai_history_v2") ?? "{}").conversations?.find((c) => c.id === id)?.messages?.at(-1)?.tour_cle ?? null, cid)
  await p.close()
  releve.ferme = new Date().toISOString()
  await new Promise((r) => setTimeout(r, RETOUR_S * 1000))
  const q = await ctx.newPage()
  await q.goto(`${BASE}/conversation/${cid}`, { waitUntil: "domcontentloaded" })
  releve.rouvert = new Date().toISOString()
  await q.waitForSelector('html[data-coquille="prete"]', { timeout: 40_000 })
  // La réponse arrive par la reprise : on attend un message de Claire rangé, ou une ligne de panne, 90 s au plus.
  const fin = Date.now() + 90_000
  while (Date.now() < fin) {
    const etat = await q.evaluate((id) => {
      const m = JSON.parse(localStorage.getItem("orientai_history_v2") ?? "{}").conversations?.find((c) => c.id === id)?.messages ?? []
      return { roles: m.map((x) => x.role), issue: m.at(-1)?.issue ?? null, extrait: m.at(-1)?.role === "assistant" ? m.at(-1).content.slice(0, 160) : null }
    }, cid)
    releve.etat = etat
    if (etat.roles.at(-1) === "assistant" || etat.issue) break
    await q.waitForTimeout(2_000)
  }
  releve.panne = await q.locator(".cq-ordi .panne").allInnerTexts()
  releve.connexion_perdue = (await q.locator(".cq-ordi").innerText()).includes("Connexion perdue")
  await q.screenshot({ path: "/tmp/claude-1000/temoin-etape5.png" })
} catch (e) {
  releve.erreur = String(e).slice(0, 300)
} finally {
  await nav.close()
}
console.log(JSON.stringify(releve, null, 2))
