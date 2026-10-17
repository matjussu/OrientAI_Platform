// Vidéos avant / après de la fluidité (ordre Jarvis 2026-10-16-2355, étapes 2a et 2b), sous WebKit (moteur de Safari) :
// chaque scène filmée sur deux serveurs, puis posée côte à côte (ffmpeg), avant à gauche.
// Ce que montrent ces vidéos : le rendu et le déroulé, à l'œil. Ce qu'elles ne mesurent pas : la fluidité d'un iPhone
// (navigateur sans écran, tramage logiciel) ; les chiffres viennent de verify/clairiere/fluidite.mesure.mjs.
// Usage : AVANT=http://localhost:4411 APRES=http://localhost:4410 SORTIE=<dossier> [ETIQUETTE="apres (2b)"] [SCENES=menu-tel,barre-ordi,accueil-tel,accueil-ordi] \
//   node scripts/refonte-clairiere/videos-fluidite.mjs
import { execFileSync } from "node:child_process"
import { mkdirSync, renameSync } from "node:fs"
import { join } from "node:path"

import { launchPage } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const AVANT = process.env.AVANT || "http://localhost:4411"
const APRES = process.env.APRES || "http://localhost:4410"
const SORTIE = process.env.SORTIE
const ETIQUETTE = process.env.ETIQUETTE || "apres (2a)"
if (!SORTIE) throw new Error("SORTIE requis")
const TMP = join(SORTIE, ".brut")
mkdirSync(TMP, { recursive: true })
const POLICE = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
const STOCKAGE = { orientai_profile_v1: JSON.stringify({ version: 1, profile: { firstName: "Camille", audience: "lyceen" } }) }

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
      await p.waitForTimeout(1000)
      await p.locator(".cq-ordi").getByRole("button", { name: "Afficher le menu" }).first().click()
      await p.waitForTimeout(1000)
    },
  },
  "accueil-tel": { taille: { width: 390, height: 844 }, jouer: (p) => p.waitForTimeout(1500) },
  "accueil-ordi": { taille: { width: 1280, height: 800 }, jouer: (p) => p.waitForTimeout(1500) },
}

async function filmer(base, scene) {
  const s = await launchPage({ device: scene.taille, navigateur: "webkit", hasTouch: scene.taille.width < 500, initStorage: STOCKAGE, video: TMP })
  await s.page.goto(base + "/", { waitUntil: "networkidle" })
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
    fichiers[cote] = join(SORTIE, `${cote}-${nom}.webm`)
    renameSync(await filmer(base, sc), fichiers[cote])
  }
  const sortie = join(SORTIE, `avant-apres-${nom}.mp4`)
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", fichiers.avant, "-i", fichiers.apres, "-filter_complex",
    `[0:v]${etiquette("avant (main)")}[a];[1:v]${etiquette(ETIQUETTE)}[b];[a][b]hstack=inputs=2:shortest=1,format=yuv420p,pad=ceil(iw/2)*2:ceil(ih/2)*2`,
    "-c:v", "libx264", "-crf", "23", sortie])
  console.log(sortie)
}
