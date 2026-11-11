/**
 * Panneaux (Réglages et Mon compte, ordre 2026-11-11-1245, choix de Matteo 15077) : captures avant / après, mêmes états,
 * mêmes tailles, et empreinte du DOM de chaque page pour prouver que seule la feuille a changé.
 *   node verify/clairiere/panneaux.capture.mjs <BASE> <LxH> <sortie> <avant|apres>     [ETATS=<regex>]
 * Doublure de /api/v1/** (moi, offres, état du paiement), horloge fixe, mouvement réduit, chromium du verify-kit : la même
 * forme que reglages-compte-variantes.capture.mjs du prototype (branche maquette/reglages-compte, jamais fusionnée).
 * Par capture : image de la fenêtre, erreurs de la console sans filtre, débordement de côté, et deux empreintes :
 *   - dom : texte, balises et tous les attributs ;
 *   - structure : la même sans les attributs style et data-taille. Le seul changement de DOM voulu par le lot est sur les
 *     trois boutons de la taille du texte (style="font-size" remplacé par data-taille, Reglages.tsx) : structure doit être
 *     identique avant et après pour chaque état, dom ne doit différer que sur Réglages.
 */
import { chromium } from "/home/matteo_linux/projets/.claude/verify-kit/node_modules/@playwright/test/index.mjs"
import { createHash } from "node:crypto"
import { mkdirSync, writeFileSync } from "node:fs"

import { descendre, doubler, ETATS } from "./panneaux.etats.mjs"

const [BASE, TAILLE, OUT, COTE] = process.argv.slice(2)
if (!["avant", "apres"].includes(COTE)) throw new Error("4e argument : avant ou apres")
const [w, h] = TAILLE.split("x").map(Number)
mkdirSync(OUT, { recursive: true })

async function capturer(nav, [nom, chemin, moi, geste, etatPaiement]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce", deviceScaleFactor: 1, hasTouch: w < 768, isMobile: false })
  const page = await ctx.newPage()
  await page.clock.setFixedTime(new Date("2026-11-11T10:00:00+01:00"))
  const erreurs = []
  page.on("pageerror", (e) => erreurs.push(String(e)))
  page.on("console", (m) => m.type() === "error" && erreurs.push(m.text()))
  await doubler(page, moi, etatPaiement)
  // Le prototype gardait son choix de variante en sessionStorage : vidé, l'avant est bien la page de main.
  await page.addInitScript(() => { try { sessionStorage.clear() } catch {} })
  await page.goto(`${BASE}${chemin}`, { waitUntil: "networkidle" }).catch(() => {})
  await page.waitForSelector('html[data-coquille="prete"]', { timeout: 15000 }).catch(() => erreurs.push("coquille jamais prête"))
  await page.waitForTimeout(1500)
  // Indicateur de Next en mode dev et sélecteur du prototype (s'il est servi) : hors du dessin jugé.
  await page.addStyleTag({ content: "[data-proto-selecteur],nextjs-portal{display:none!important}" })
  if (geste === "bas") {
    await descendre(page)
    await page.waitForTimeout(500)
  }
  const proto = await page.evaluate(() => document.documentElement.dataset.protoRc ?? null)
  const deborde = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth))
  const releve = (sansStyle) =>
    page.evaluate((sansStyle) => {
      const out = []
      const visite = (n, prof) => {
        if (n.nodeType === 3) { const t = n.textContent.replace(/\s+/g, " ").trim(); if (t) out.push(" ".repeat(prof) + JSON.stringify(t)); return }
        if (n.nodeType !== 1) return
        const tag = n.tagName.toLowerCase()
        if (["script", "style", "link", "meta", "noscript", "next-route-announcer", "template", "nextjs-portal"].includes(tag)) return
        if (n.hasAttribute("data-proto-selecteur")) return
        // Fondu bas de Réglages : posé par main seulement quand la page défile, masqué en V3 (v3-compte.css) ; il suit la
        // hauteur, pas la structure (mesuré le 11/11 au prototype : seule ligne d'écart entre deux variantes).
        if (n.hasAttribute("data-fondu")) return
        const attrs = [...n.attributes]
          .filter((a) => !(sansStyle && (a.name === "style" || a.name === "data-taille")))
          // Identifiants de React (useId, « _R_..._ ») : ils suivent la place du composant dans l'arbre, pas la page. Mesuré le
          // 11/11 : seul écart de structure entre l'avant (servi par la branche du prototype, qui monte son sélecteur dans
          // layout.tsx) et l'après, le clipPath de l'avatar Paysage de la barre, sur Réglages connecté.
          .map((a) => `${a.name}=${JSON.stringify(a.value.replace(/localhost(%3A|:)\d+/g, "localhost").replace(/_R_[0-9a-z]+_/g, "_R_id_"))}`)
          .sort()
          .join(" ")
        out.push(" ".repeat(prof) + `<${tag} ${attrs}>`)
        for (const c of n.childNodes) visite(c, prof + 1)
      }
      visite(document.body, 0)
      return out.join("\n")
    }, sansStyle)
  const dom = await releve(false)
  const structure = await releve(true)
  const fichier = `${COTE}-${nom}`
  await page.screenshot({ path: `${OUT}/${fichier}.png` })
  writeFileSync(`${OUT}/${fichier}.dom.txt`, dom)
  writeFileSync(`${OUT}/${fichier}.structure.txt`, structure)
  await ctx.close()
  const h16 = (s) => createHash("sha256").update(s).digest("hex").slice(0, 16)
  return { cote: COTE, etat: nom, proto, erreurs, deborde, dom: h16(dom), structure: h16(structure), lignes: dom.split("\n").length }
}

const seulement = process.env.ETATS ? new RegExp(process.env.ETATS) : null
const nav = await chromium.launch()
const resultats = []
for (const e of ETATS) {
  if (seulement && !seulement.test(e[0])) continue
  const r = await capturer(nav, e)
  resultats.push(r)
  console.log(`${COTE} ${e[0]} | proto: ${r.proto} | erreurs: ${r.erreurs.length}${r.erreurs.length ? " " + r.erreurs.slice(0, 2).join(" | ") : ""} | déborde: ${r.deborde} | dom: ${r.dom} structure: ${r.structure} (${r.lignes})`)
}
await nav.close()
if (!resultats.length) throw new Error("aucun état capturé : une preuve sur zéro état ne prouve rien")
writeFileSync(`${OUT}/resultats-${COTE}-${TAILLE}.json`, JSON.stringify(resultats, null, 2))
// L'avant est la page de main : aucune variante de prototype ne doit y être posée.
const poses = resultats.filter((r) => r.proto)
if (poses.length) throw new Error(`variante de prototype posée : ${poses.map((r) => `${r.etat} -> ${r.proto}`).join(", ")}`)
