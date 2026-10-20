/**
 * Suivi du fil pendant un tour (ordre 2026-10-20-1912) : trois questions posées à la suite dans la même conversation,
 * trames réelles de G5-08 (tours 0, 1, 2 du palier 0), rejouées étape par étape avec de vraies pauses, relais doublé
 * dans la page. 0 appel au moteur ni à Mistral.
 *
 * Mesures, échantillonnées toutes les 150 ms dans la zone utile du fil (du haut du fil au haut du champ flottant) :
 *   1. pendant la réflexion, l'étape en cours est visible, ou la vue est en route vers elle : un échantillon où elle est
 *      hors de l'écran ne compte que si le fil est au repos (scrollTop inchangé à l'échantillon suivant). Le défilement
 *      animé met ~0,7 s à descendre 2 500 px (mesure du 20/10, tour 3 ordinateur : 1 364 -> 3 845 px en 0,8 s) ;
 *      en route, l'élève voit le fil descendre vers l'étape. La durée en route est rapportée ;
 *   2. à l'arrivée de la réponse, son début est visible (pas sa fin : la réponse se lit depuis le haut, plan validé par
 *      Matteo 11210 du 02/10, c708a00) ;
 *   3. l'élève qui remonte pendant la réflexion n'est pas ramené en bas, et le suivi reprend s'il revient en bas ;
 *   4. mouvement réduit : le suivi tient aussi (défilement sans animation) ;
 *   5. 0 erreur console.
 * Vidéo webm de chaque parcours, pour la recette de Matteo. Captures commitées du 20/10 : verify/captures/fil-suivi/avant
 * (main 0835ad2, avant la correction) et apres.
 *
 * Usage : BASE=http://localhost:3141 node verify/clairiere/fil-suivi.verif.mjs
 *         SORTIE=<dossier> (défaut verify/captures/fil-suivi) ; SEULEMENT=ordinateur|telephone|remonte|reduit
 *         SABOTAGE=geste : témoin du contrôle 3, la molette n'atteint plus le fil (arrêtée à la capture sur window ; le
 *         défilement natif a lieu quand même). Le suivi ne voit plus l'élève remonter : « n'est pas ramené » doit rougir.
 */
import { mkdirSync, renameSync, readFileSync, writeFileSync } from "node:fs"

import { launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:3141"
const SORTIE = process.env.SORTIE ?? "verify/captures/fil-suivi"
const SEULEMENT = process.env.SEULEMENT ?? null
const SABOTAGE = process.env.SABOTAGE ?? null
mkdirSync(SORTIE, { recursive: true })
const { check, done } = makeCheck()

const TOURS = readFileSync(new URL("../../src/lib/api/__fixtures__/trames_palier0_v2f.jsonl", import.meta.url), "utf8")
  .split("\n")
  .filter(Boolean)
  .map((l) => JSON.parse(l))
  .filter((t) => t.id === "G5-08")
  .sort((a, b) => a.turn - b.turn)
if (TOURS.length !== 3) throw new Error(`G5-08 : ${TOURS.length} tours trouvés, 3 attendus`)
const attendre = (ms) => new Promise((r) => setTimeout(r, ms))

/** Relais doublé : chaque tour rejoue ses trames dans l'ordre, une pause de `pas` ms avant chaque étape et avant done. */
function relais([tours, pas]) {
  const vrai = window.fetch.bind(window)
  window.__tours = 0
  window.fetch = (e, i) => {
    if (!String(e instanceof Request ? e.url : e).includes("/api/v1/ask/stream")) return vrai(e, i)
    const trames = tours[window.__tours++ % tours.length]
    const enc = new TextEncoder()
    const flux = new ReadableStream({
      async start(c) {
        let coupe = false
        i?.signal?.addEventListener("abort", () => {
          coupe = true
          c.error(new DOMException("Aborted", "AbortError"))
        })
        for (const t of trames) {
          if (t.type === "etape" || t.type === "done") await new Promise((r) => setTimeout(r, pas))
          if (coupe) return
          c.enqueue(enc.encode(`data: ${JSON.stringify(t)}\n\n`))
        }
        c.close()
      },
    })
    return Promise.resolve(new Response(flux, { headers: { "content-type": "text/event-stream" } }))
  }
}

/** Un échantillon : où en est le fil, et ce que l'élève voit de la cible du moment. */
function echantillon(mise) {
  const racine = document.querySelector(mise)
  const fil = racine?.querySelector(".fil[data-defilant]")
  const champ = racine?.querySelector("form.champ")
  if (!fil || !champ) return null
  const f = fil.getBoundingClientRect()
  const haut = f.top
  const bas = Math.min(f.bottom, champ.getBoundingClientRect().top)
  const vu = (el, bord) => {
    if (!el) return null
    const r = el.getBoundingClientRect()
    const y = bord === "haut" ? r.top : r.bottom
    return y >= haut - 1 && y <= bas + 1
  }
  const cours = racine.querySelector(".etape.cours")
  const reponses = racine.querySelectorAll(".claire[role=article]")
  return {
    scrollTop: Math.round(fil.scrollTop),
    course: Math.round(fil.scrollHeight - fil.clientHeight),
    reflexion: Boolean(cours),
    etapeVue: vu(cours, "bas"),
    reponses: reponses.length,
    debutReponseVu: reponses.length ? vu(reponses[reponses.length - 1], "haut") : null,
  }
}

async function parcours({ nom, device, mise, reducedMotion = "no-preference", remonte = false }) {
  const s = await launchPage({ device, reducedMotion, video: `${SORTIE}/video-tmp` })
  const p = s.page
  await p.route("**/api/v1/titre", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ titre: "Spécialités maths et bio" }) }))
  await p.addInitScript(relais, [TOURS.map((t) => t.trames), 900])
  if (SABOTAGE === "geste") await p.addInitScript(() => window.addEventListener("wheel", (e) => e.stopPropagation(), { capture: true, passive: true }))
  await p.goto(`${BASE}/`)
  await p.waitForSelector('html[data-coquille="prete"]')
  await attendre(600)
  const poser = async (q) => {
    await p.locator(mise).getByLabel("Votre question").fill(q)
    await p.locator(mise).getByRole("button", { name: "Envoyer" }).click()
  }
  const releve = []
  for (const [rang, t] of TOURS.entries()) {
    await poser(t.question)
    if (rang === 0) await p.waitForURL(/\/conversation\//)
    const t0 = Date.now()
    // Gestes de l'élève à la molette, pendant la réflexion : au 2e tour il remonte puis revient en bas, au 3e il
    // remonte et y reste.
    const gestes = remonte ? (GESTES[rang + 1] ?? []).map((g) => ({ ...g })) : []
    while (Date.now() - t0 < 30_000) {
      const e = await p.evaluate(echantillon, mise)
      if (e) releve.push({ tour: rang + 1, ms: Date.now() - t0, ...e })
      const g = gestes.find((x) => !x.fait && Date.now() - t0 > x.ms)
      if (g && e?.reflexion) {
        const box = await p.locator(`${mise} .fil[data-defilant]`).boundingBox()
        await p.mouse.move(box.x + box.width / 2, box.y + 150)
        await p.mouse.wheel(0, g.dy)
        g.fait = true
        releve.push({ tour: rang + 1, ms: Date.now() - t0, geste: g.nom })
      }
      if (e && e.reponses >= rang + 1 && !e.reflexion && Date.now() - t0 > 1500) {
        await attendre(900)
        const fin = await p.evaluate(echantillon, mise)
        releve.push({ tour: rang + 1, ms: Date.now() - t0, fin: true, ...fin })
        break
      }
      await attendre(150)
    }
    await p.screenshot({ path: `${SORTIE}/${nom}-tour${rang + 1}.png` })
    // Pause de lecture entre deux questions.
    await attendre(800)
  }
  check((await p.evaluate(() => window.__tours)) === 3, `${nom} : 3 tours partis`)
  check(s.consoleErrors.length === 0, `${nom} : 0 erreur console${s.consoleErrors.length ? ` (${s.consoleErrors[0]})` : ""}`)
  const video = await s.close()
  if (video) renameSync(video, `${SORTIE}/${nom}.webm`)
  writeFileSync(`${SORTIE}/${nom}.releve.json`, JSON.stringify(releve, null, 1))
  return releve
}

const GESTES = {
  2: [{ ms: 2000, dy: -600, nom: "remonte" }, { ms: 4000, dy: 20000, nom: "revient" }],
  3: [{ ms: 2500, dy: -600, nom: "remonte" }],
}

/** L'étape est hors de l'écran mais le fil descend vers elle : scrollTop plus bas à l'échantillon suivant. */
const enMouvement = (r, e) => {
  const suivant = r[r.indexOf(e) + 1]
  return Boolean(suivant) && suivant.scrollTop > e.scrollTop + 1
}

const resume = (releve, tour) => {
  const r = releve.filter((e) => e.tour === tour && !e.geste && !e.fin)
  const refl = r.filter((e) => e.reflexion)
  const fin = releve.find((e) => e.tour === tour && e.fin)
  const enRoute = refl.filter((e) => !e.etapeVue && enMouvement(r, e))
  return {
    echantillons: refl.length,
    etapeVue: refl.filter((e) => e.etapeVue).length,
    enRoute: enRoute.length,
    auRepos: refl.filter((e) => !e.etapeVue && !enRoute.includes(e)).length,
    debutReponseVu: fin?.debutReponseVu ?? null,
    course: fin?.course ?? null,
    scrollTop: fin?.scrollTop ?? null,
  }
}

const PARCOURS = [
  { cle: "ordinateur", nom: "ordinateur", device: { width: 1280, height: 860 }, mise: ".cq-ordi" },
  { cle: "telephone", nom: "telephone", device: { width: 390, height: 844 }, mise: ".cq-tel" },
  { cle: "reduit", nom: "ordinateur-reduit", device: { width: 1280, height: 860 }, mise: ".cq-ordi", reducedMotion: "reduce" },
  { cle: "remonte", nom: "ordinateur-remonte", device: { width: 1280, height: 860 }, mise: ".cq-ordi", remonte: true },
]

for (const c of PARCOURS.filter((x) => !SEULEMENT || x.cle === SEULEMENT)) {
  const releve = await parcours(c)
  for (const tour of [1, 2, 3]) {
    const r = resume(releve, tour)
    console.log(`     ${c.nom} tour ${tour} : ${JSON.stringify(r)}`)
    if (c.remonte && tour > 1) {
      const du = (nom) => releve.find((x) => x.tour === tour && x.geste === nom)?.ms ?? Infinity
      const entre = (a, b) => releve.filter((e) => e.tour === tour && !e.geste && !e.fin && e.ms > a + 300 && e.ms < b)
      const fin = releve.find((e) => e.tour === tour && e.fin)
      // Après « remonte » : la vue reste où l'élève l'a mise (jusqu'à « revient », ou jusqu'à la réponse comprise).
      const poses = entre(du("remonte"), du("revient"))
      const pose = poses[0]?.scrollTop
      const bouge = [...poses, ...(tour === 3 ? [fin] : [])].filter((e) => e && Math.abs(e.scrollTop - pose) > 2)
      check(poses.length > 0 && bouge.length === 0, `${c.nom} tour ${tour} : l'élève qui remonte n'est pas ramené en bas (scrollTop ${pose}, ${bouge.length} échantillons sur ${poses.length} ont bougé)`)
      if (tour === 2) {
        // Après « revient » : le suivi reprend, l'étape en cours redevient visible à chaque étape qui arrive.
        const tous = entre(du("revient"), Infinity)
        const repris = tous.filter((e) => e.reflexion)
        const auRepos = repris.filter((e) => !e.etapeVue && !enMouvement(tous, e))
        check(repris.length > 0 && auRepos.length === 0, `${c.nom} tour 2 : revenu en bas, le suivi reprend (${repris.filter((e) => e.etapeVue).length}/${repris.length} vue, ${auRepos.length} hors écran au repos)`)
        check(r.debutReponseVu === true, `${c.nom} tour 2 : début de la réponse visible à son arrivée (scrollTop ${r.scrollTop} sur ${r.course})`)
      }
      continue
    }
    check(r.echantillons > 0 && r.auRepos === 0, `${c.nom} tour ${tour} : étape en cours visible pendant la réflexion (${r.etapeVue}/${r.echantillons} vue, ${r.enRoute} en route, ${r.auRepos} hors écran au repos)`)
    check(r.debutReponseVu === true, `${c.nom} tour ${tour} : début de la réponse visible à son arrivée (scrollTop ${r.scrollTop} sur ${r.course})`)
  }
}
done()
