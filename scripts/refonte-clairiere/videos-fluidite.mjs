// Vidéos avant / après de la fluidité (ordre Jarvis 2026-10-16-2355, étapes 2a et 2b) : chaque scène filmée sur deux
// serveurs, puis posée côte à côte (ffmpeg), avant à gauche. Moteur : NAVIGATEUR, chromium par défaut depuis le 17/10
// (décision Matteo 12995 : plus de passe WebKit, dont les plantages ont précédé les trois arrêts de WSL du 17/10).
// Ce que montrent ces vidéos : le rendu et le déroulé, à l'œil. Ce qu'elles ne mesurent pas : la fluidité d'un iPhone
// (navigateur sans écran, tramage logiciel) ; les chiffres viennent de verify/clairiere/fluidite.mesure.mjs.
// Usage : AVANT=http://localhost:4411 APRES=http://localhost:4410 SORTIE=<dossier> [ETIQUETTE="apres (2b)"] [NAVIGATEUR=firefox] [LENT=4] [SCENES=menu-tel,barre-ordi,accueil-tel,accueil-ordi] \
//   node scripts/refonte-clairiere/videos-fluidite.mjs
import { execFileSync } from "node:child_process"
import { mkdirSync, readFileSync, renameSync } from "node:fs"
import { join } from "node:path"

import { launchPage } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const AVANT = process.env.AVANT || "http://localhost:4411"
const APRES = process.env.APRES || "http://localhost:4410"
const SORTIE = process.env.SORTIE
const ETIQUETTE = process.env.ETIQUETTE || "apres (2a)"
const NAVIGATEUR = process.env.NAVIGATEUR || "chromium"
// LENT=4 ralentit le mouvement par le jeton --lent de mouvement.css, pour l'œil. Sans effet côté main e38e448, qui
// n'a pas ce jeton (son repli de la barre est un saut sec).
const LENT = process.env.LENT || ""
// Attente entre deux gestes de la barre : un geste pendant la scène s'applique d'un coup (Coquille.tsx, basculerRepli).
const ATTENTE_BARRE = 1000 * Math.max(1, Number(LENT) || 1)
if (!SORTIE) throw new Error("SORTIE requis")
const TMP = join(SORTIE, ".brut")
mkdirSync(TMP, { recursive: true })
const POLICE = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
const STOCKAGE = { orientai_profile_v1: JSON.stringify({ version: 1, profile: { firstName: "Camille", audience: "lyceen" } }) }

const TRAMES_FICHE = JSON.parse(readFileSync(new URL("../../verify/clairiere/fixtures/trames-L-fiche.json", import.meta.url), "utf8"))

/** Moteur doublé de la scène de Claire : étapes 1-2 à 3 s, 3-4 à 6,5 s, réponse à 11 s (fois `facteur`). */
function doublureClaire({ trames, facteur }) {
  const etapes = (ns) => trames.filter((x) => (x.type === "etape" || x.type === "etape_fin") && ns.includes(x.n))
  const lots = [[3000, etapes([1, 2])], [6500, etapes([3, 4])], [11000, trames.filter((x) => x.type !== "etape" && x.type !== "etape_fin")]]
  const vrai = window.fetch.bind(window)
  window.fetch = (entree, init) => {
    const url = String(entree instanceof Request ? entree.url : entree)
    if (url.includes("/api/v1/titre")) return Promise.resolve(new Response(JSON.stringify({ titre: "BUT Informatique à Blagnac" }), { status: 200, headers: { "content-type": "application/json" } }))
    if (!url.includes("/api/v1/ask/stream")) return vrai(entree, init)
    const enc = new TextEncoder()
    return Promise.resolve(new Response(new ReadableStream({
      start(c) {
        lots.forEach(([t, l], i) => setTimeout(() => {
          l.forEach((x) => c.enqueue(enc.encode(`data: ${JSON.stringify(x)}\n\n`)))
          if (i === lots.length - 1) c.close()
        }, t * facteur))
      },
    }), { status: 200, headers: { "content-type": "text/event-stream" } }))
  }
}

const SCENES = {
  "menu-tel": {
    taille: { width: 390, height: 844 },
    jouer: async (p) => {
      await p.locator(".cq-tel").getByRole("button", { name: "Menu", exact: true }).click()
      await p.waitForTimeout(1200)
      await p.mouse.click(195, 60)
      await p.waitForTimeout(1000)
    },
  },
  "barre-ordi": {
    taille: { width: 1280, height: 800 },
    jouer: async (p) => {
      await p.locator(".cq-ordi").getByRole("button", { name: "Replier le menu" }).click()
      await p.waitForTimeout(ATTENTE_BARRE)
      await p.locator(".cq-ordi").getByRole("button", { name: "Afficher le menu" }).first().click()
      await p.waitForTimeout(ATTENTE_BARRE)
    },
  },
  // Même geste sur une page dont la barre repliée n'a pas de symbole (bouton dans le titre).
  "barre-ordi-echeances": {
    taille: { width: 1280, height: 800 },
    route: "/echeances",
    jouer: async (p) => {
      await p.locator(".cq-ordi").getByRole("button", { name: "Replier le menu" }).click()
      await p.waitForTimeout(ATTENTE_BARRE)
      await p.locator(".cq-ordi").getByRole("button", { name: "Afficher le menu" }).first().click()
      await p.waitForTimeout(ATTENTE_BARRE)
    },
  },
  // Transitions entre pages (ordre 2026-10-17-1610) : quatre navigations par la barre latérale, une seconde chacune.
  "pages-ordi": {
    taille: { width: 1280, height: 800 },
    jouer: async (p) => {
      const barre = p.locator(".cq-ordi .side")
      for (const lien of ['a[href="/echeances"]', 'a[href="/mes-possibilites"]', 'a[href="/rendez-vous"]', "a.btn-nouvelle"]) {
        await barre.locator(lien).first().click()
        await p.waitForTimeout(1000 * Math.max(1, Number(LENT) || 1))
      }
    },
  },
  // Scène de Claire (ordre 2026-10-17-1610) : question posée à l'accueil, moteur doublé avec les trames réelles de
  // L-fiche à la cadence de verify/clairiere/rythme.mesure.mjs (deux tours de deux outils), ralentie par LENT comme le
  // reste. Côté main, les minuteries de use-tour.ts ne lisent pas --lent : au ralenti, son repli et sa cascade ne sont
  // ralentis que pour leur part CSS.
  "claire-ordi": {
    taille: { width: 1280, height: 800 },
    init: { fn: doublureClaire, arg: { trames: TRAMES_FICHE.trames, facteur: Math.max(1, Number(LENT) || 1) } },
    jouer: async (p) => {
      const champ = p.locator(".cq-ordi form.champ").first()
      await champ.locator("textarea").fill(TRAMES_FICHE.question)
      await champ.locator("textarea").press("Enter")
      await p.waitForFunction(() => document.querySelector(".cq-ordi .claire.montre .actions-rep"), null, { timeout: 120000 })
      await p.waitForTimeout(1500 * Math.max(1, Number(LENT) || 1))
    },
  },
  "accueil-tel": { taille: { width: 390, height: 844 }, jouer: (p) => p.waitForTimeout(1500) },
  "accueil-ordi": { taille: { width: 1280, height: 800 }, jouer: (p) => p.waitForTimeout(1500) },
}

async function filmer(base, scene) {
  const s = await launchPage({ device: scene.taille, navigateur: NAVIGATEUR, hasTouch: scene.taille.width < 500, initStorage: STOCKAGE, video: TMP })
  if (scene.init) await s.page.addInitScript(scene.init.fn, scene.init.arg)
  if (LENT) await s.page.addInitScript((l) => document.addEventListener("DOMContentLoaded", () => document.documentElement.style.setProperty("--lent", l)), LENT)
  await s.page.goto(base + (scene.route || "/"), { waitUntil: "networkidle" })
  await s.page.waitForTimeout(800)
  await scene.jouer(s.page)
  if (s.consoleErrors.length) throw new Error(`${base} : erreurs console ${s.consoleErrors.join(" | ")}`)
  return s.close()
}

const etiquette = (t) => `drawtext=fontfile=${POLICE}:text='${t}':x=12:y=12:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=6`
for (const nom of (process.env.SCENES || Object.keys(SCENES).join(",")).split(",")) {
  const sc = SCENES[nom]
  const fichiers = {}
  for (const [cote, base] of [["avant", AVANT], ["apres", APRES]]) {
    fichiers[cote] = join(SORTIE, `${cote}-${nom}-${NAVIGATEUR}${LENT ? `-lent${LENT}` : ""}.webm`)
    renameSync(await filmer(base, sc), fichiers[cote])
  }
  const sortie = join(SORTIE, `avant-apres-${nom}-${NAVIGATEUR}${LENT ? `-lent${LENT}` : ""}.mp4`)
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", fichiers.avant, "-i", fichiers.apres, "-filter_complex",
    `[0:v]${etiquette("avant (main)")}[a];[1:v]${etiquette(ETIQUETTE)}[b];[a][b]hstack=inputs=2:shortest=1,format=yuv420p,pad=ceil(iw/2)*2:ceil(ih/2)*2`,
    "-c:v", "libx264", "-crf", "23", sortie])
  console.log(sortie)
}
