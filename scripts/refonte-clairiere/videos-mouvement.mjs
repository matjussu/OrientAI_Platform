// Vidéos du sous-lot « mouvement » (ordre 2026-10-16-0850), écrites dans ~/projets/_orientai-ref/clairiere-mouvement/.
// Usage : BASE=http://localhost:3141 node videos-mouvement.mjs
import { mkdirSync, renameSync } from "node:fs"
import { join } from "node:path"

import { launchPage } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:3141"
const OUT = "/home/matteo_linux/projets/_orientai-ref/clairiere-mouvement"
const TMP = join(OUT, ".brut")
mkdirSync(TMP, { recursive: true })
const TAILLES = { ordi: { width: 1280, height: 860 }, tel: { width: 390, height: 844 } }
const QUESTION = "Je suis en terminale à Toulouse, que faire après le bac en informatique ?"
const sse = `data: ${JSON.stringify({ type: "etape", n: 1, texte: "je cherche des formations" })}\n\n`

async function filmer(nom, { nav = "chromium", taille, reduit = false, sansApi = false, ralenti = 1 }, scenario) {
  const s = await launchPage({
    device: TAILLES[taille],
    navigateur: nav,
    reducedMotion: reduit ? "reduce" : "no-preference",
    video: TMP,
    init: sansApi ? () => { delete Document.prototype.startViewTransition; delete document.startViewTransition } : null,
  })
  const p = s.page
  // Flux du moteur doublé : une étape, puis le flux reste ouvert (Claire réfléchit), comme conversation-mouvement.verif.
  await p.addInitScript((premier) => {
    const vrai = window.fetch.bind(window)
    window.fetch = (entree, init) => {
      const url = entree instanceof Request ? entree.url : String(entree)
      if (!url.includes("/api/v1/ask/stream")) return vrai(entree, init)
      const flux = new ReadableStream({ start: (c) => c.enqueue(new TextEncoder().encode(premier)) })
      return Promise.resolve(new Response(flux, { status: 200, headers: { "content-type": "text/event-stream" } }))
    }
  }, sse)
  await p.route("**/api/v1/titre", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ titre: "Titre simulé" }) }))
  if (ralenti !== 1) {
    const cdp = await p.context().newCDPSession(p)
    await cdp.send("Animation.enable")
    await cdp.send("Animation.setPlaybackRate", { playbackRate: 1 / ralenti })
  }
  await scenario(p, taille === "ordi" ? ".cq-ordi" : ".cq-tel", ralenti)
  const video = p.video()
  await s.close()
  const chemin = await video.path()
  renameSync(chemin, join(OUT, `${nom}.webm`))
  console.log("écrit", `${nom}.webm`)
}

const question = async (p, mise, ralenti) => {
  await p.goto(`${BASE}/`)
  await p.waitForSelector('html[data-coquille="prete"]')
  await p.locator(`${mise} form.champ textarea`).first().fill(QUESTION)
  await p.waitForTimeout(700)
  await p.locator(`${mise} form.champ textarea`).first().press("Enter")
  await p.waitForTimeout(1500 * ralenti)
}
const pages = async (p, _mise, ralenti) => {
  await p.goto(`${BASE}/echeances`)
  await p.waitForSelector('html[data-coquille="prete"]')
  await p.waitForTimeout(800)
  for (const h of ["/reglages", "/mes-possibilites"]) {
    // Lien Next de la barre (au téléphone, caché : clic programmé, même navigation client).
    await p.evaluate((x) => document.querySelector(`a[href="${x}"]`).click(), h)
    await p.waitForTimeout(1200 * ralenti)
  }
}

for (const taille of ["ordi", "tel"]) {
  for (const [mode, o] of [["normal", {}], ["reduit", { reduit: true }], ["sans-api", { sansApi: true }]]) await filmer(`question-${taille}-${mode}-chromium`, { taille, ...o }, question)
  await filmer(`question-${taille}-normal-firefox`, { taille, nav: "firefox" }, question)
  await filmer(`question-${taille}-ralenti-x4-chromium`, { taille, ralenti: 4 }, question)
  if (process.env.SEULEMENT !== "question") {
    for (const [mode, o] of [["normal", {}], ["reduit", { reduit: true }]]) await filmer(`pages-${taille}-${mode}-chromium`, { taille, ...o }, pages)
    await filmer(`pages-${taille}-normal-firefox`, { taille, nav: "firefox" }, pages)
    await filmer(`pages-${taille}-ralenti-x4-chromium`, { taille, ralenti: 4 }, pages)
  }
}
