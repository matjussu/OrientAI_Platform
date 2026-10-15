/**
 * Vérif d'interactions du lot B « forme » (OrientIA ordre 2026-10-01-1750, docs/forme/CONTRAT-forme-lotB.md, section 5).
 *
 * Chaîne réelle navigateur -> relais Hono (/api/v1/ask/stream) -> faux backend v2 local, qui rejoue les TRAMES RÉELLES
 * du palier 0 (src/lib/api/__fixtures__/trames_palier0_v2f.jsonl : tours v2f joués le 01/10, rejoués par la route du
 * back sur la vraie base), avec de vraies pauses entre les étapes. Aucun appel au modèle.
 *   1. pendant l'attente, UNE ligne montre la phrase de l'étape en cours, et l'erreur d'outil dite comme telle ;
 *   2. la réponse arrive avec son bloc (liste, tableau, fiche, deux plateformes), sans ligne « Vérifié » ;
 *   3. « Vérifié » seulement sur une absence (R6), ouvert d'office (ordre 2026-10-02-1541, choix a de Matteo, 11210) ;
 *   4. tableau triable au clic (aria-sort) ;
 *   5. R7 : le tableau écrit par le modèle n'est plus affiché hors du bloc ;
 *   6. aucun marqueur [[id]] à l'écran, aucun défilement horizontal de page, 0 erreur console.
 *
 * Usage : node verify/forme.verif.mjs   (racine du projet, après `next build`) ; APPAREIL=mobile pour 375 px.
 */
import http from "node:http"
import { readFileSync } from "node:fs"

import {
  startPreview,
  launchPage,
  makeCheck,
  gotoWithRetry,
  settle,
  freePort,
} from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const { check, done } = makeCheck()
const CAPTURES = "verify/captures"
const APPAREIL = process.env.APPAREIL === "mobile" ? "mobile" : "desktop"
const SUFFIXE = APPAREIL === "mobile" ? "-mobile" : ""
const TOURS = readFileSync("src/lib/api/__fixtures__/trames_palier0_v2f.jsonl", "utf-8")
  .split("\n")
  .filter(Boolean)
  .map((l) => JSON.parse(l))
const tour = (id, turn = 0) => TOURS.find((t) => t.id === id && t.turn === turn)

const trame = (e) => `data: ${JSON.stringify(e)}\n\n`
const attendre = (ms) => new Promise((r) => setTimeout(r, ms))

// Le faux back choisit le tour par sa question (la question réelle du banc, envoyée telle quelle par le scénario).
const portBack = await freePort(8793)
const FICHES = JSON.parse(readFileSync("src/lib/api/__fixtures__/fiches_reelles.json", "utf-8")).fiches
const back = http.createServer(async (req, res) => {
  // Route des fiches (lot du panneau) : le panneau ouvert au contrôle 2c la lit. Les ids absents du jeu sont rendus
  // inconnus, comme la vraie route.
  if (req.method === "GET" && req.url.startsWith("/v2/fiches")) {
    const ids = (new URL(req.url, "http://x").searchParams.get("ids") ?? "").split(",").filter(Boolean)
    res.writeHead(200, { "content-type": "application/json" })
    res.end(JSON.stringify({ fiches: FICHES.filter((f) => ids.includes(f.id)), inconnus: ids.filter((i) => !FICHES.some((f) => f.id === i)) }))
    return
  }
  let corps = ""
  for await (const bout of req) corps += bout
  const json = JSON.parse(corps || "{}")
  const t = TOURS.find((x) => x.question === json.question)
  if (!t) {
    res.writeHead(500, { "content-type": "application/json" })
    res.end(JSON.stringify({ error: "tour inconnu du faux back", code: "INTERNAL" }))
    return
  }
  res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" })
  for (const e of t.trames) {
    const x = e.type === "done" ? { ...e, conversation_id: json.conversation_id } : e
    res.write(trame(x))
    if (e.type === "etape" || e.type === "etape_fin") await attendre(e.type === "etape" ? 900 : 300)
  }
  res.end()
})
await new Promise((r) => back.listen(portBack, "127.0.0.1", r))

const srv = await startPreview({
  command: `ORIENTIA_API_URL=http://127.0.0.1:${portBack} ORIENTIA_API_KEY= ./node_modules/.bin/next start -p {port}`,
  readyPath: "/api/health",
  timeoutMs: 60000,
})

async function poser(s, t) {
  // Nouvelle conversation pour chaque tour : le rendu d'un tour ne dépend pas du précédent.
  await s.page.evaluate(() => localStorage.removeItem("orientai_history_v2"))
  await gotoWithRetry(s.page, `${srv.baseUrl}/`, () => !!document.querySelector("textarea"))
  await settle(s.page)
  const zone = s.page.getByRole("textbox", { name: /question d'orientation/i })
  await zone.fill(t.question)
  await zone.press("Enter")
  const article = s.page.getByRole("article", { name: "Réponse de Claire" }).last()
  await article.waitFor({ timeout: 30000 })
  await s.page.getByRole("status").waitFor({ state: "detached", timeout: 30000 }).catch(() => {})
  await settle(s.page)
  return article
}

async function sansDefilementHorizontal(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)
}

try {
  const s = await launchPage({
    device: APPAREIL,
    initStorage: { orientai_profile_v1: JSON.stringify({ version: 1, profile: { firstName: "Forme", audience: "lyceen" } }) },
  })

  // 1 et 2 : F-R10 (6 étapes dont une erreur d'outil, liste de 4)
  {
    const t = tour("F-R10")
    await gotoWithRetry(s.page, `${srv.baseUrl}/`, () => !!document.querySelector("textarea"))
    await settle(s.page)
    const zone = s.page.getByRole("textbox", { name: /question d'orientation/i })
    await zone.fill(t.question)
    await zone.press("Enter")
    const ligne = s.page.getByTestId("etape-en-cours")
    await ligne.waitFor({ timeout: 10000 })
    // Témoin de peinture : la ligne, une fois la transition finie, doit différer de la même zone texte masqué.
    // Sans ce témoin, une phrase présente dans le DOM mais invisible (texte peint par dégradé) passerait.
    await attendre(450)
    const zoneLoader = s.page.getByRole("status")
    const avec = await zoneLoader.screenshot()
    await ligne.evaluate((el) => { el.style.visibility = "hidden" })
    const sans = await zoneLoader.screenshot()
    await ligne.evaluate((el) => { el.style.visibility = "" })
    check(!avec.equals(sans), "1d. la phrase d'étape est réellement peinte (capture avec et sans le texte différentes)")
    await zoneLoader.screenshot({ path: `${CAPTURES}/forme-loader-ligne${SUFFIXE}.png` })
    const vues = new Set()
    const fin = Date.now() + 12000
    while (Date.now() < fin && (await ligne.count()) > 0) {
      vues.add(((await ligne.first().textContent().catch(() => "")) ?? "").trim())
      if ([...vues].some((x) => /recherche refusée/i.test(x)) && vues.size >= 3) break
      await attendre(150)
    }
    await s.page.screenshot({ path: `${CAPTURES}/forme-loader${SUFFIXE}.png` })
    check(vues.size >= 3, `1. la ligne suit les étapes (${vues.size} phrases vues)`)
    check([...vues].some((x) => /recherche refusée, je la reformule/i.test(x)), "1b. l'erreur d'outil est dite comme telle")
    check((await s.page.getByRole("status").locator('[data-testid="etape-en-cours"]').count()) <= 1, "1c. une seule ligne")
    const article = s.page.getByRole("article", { name: "Réponse de Claire" }).last()
    await article.locator('[data-forme="liste"]').waitFor({ timeout: 30000 })
    await settle(s.page)
    check((await article.locator('[data-forme="liste"] > li').count()) === 4, "2. liste de 4 formations (F-R10)")
    // Ordre 2026-10-02-1541 : « Vérifié » retiré hors absence ; F-R10 n'affirme pas d'absence.
    check((await article.getByRole("button", { name: /Vérifié sur/ }).count()) === 0, "2b. pas de « Vérifié » hors absence")
    await s.page.screenshot({ path: `${CAPTURES}/forme-liste${SUFFIXE}.png`, fullPage: true })
    check(!/\[\[(psup|psup_app|mm):/.test((await article.textContent()) ?? ""), "6. aucun marqueur à l'écran (F-R10)")
    check(await sansDefilementHorizontal(s.page), "6b. pas de défilement horizontal (F-R10)")
  }

  // 4 : G5-08.1, tableau de 13, tri
  {
    const article = await poser(s, tour("G5-08", 1))
    const tableau = article.locator('[data-forme="tableau"]')
    await tableau.waitFor({ timeout: 30000 })
    const deborde = await tableau.getByRole("region").evaluate((el) => el.scrollWidth - el.clientWidth)
    const largeurs = await tableau.locator("thead th").evaluateAll((ths) => ths.map((t) => Math.round(t.getBoundingClientRect().width)))
    const cadre = await tableau.getByRole("region").evaluate((el) => el.clientWidth)
    check(deborde <= 1, `4c. tableau à 2 colonnes : tient dans son cadre sans défiler (débordement ${deborde} px ; cadre ${cadre} px, colonnes ${largeurs.join("/")})`)
    const bouton = tableau.getByRole("button", { name: /Taux d'accès/ })
    const th = bouton.locator("xpath=ancestor::th[1]")
    await bouton.click()
    check((await th.getAttribute("aria-sort")) === "descending", "4. tri décroissant au premier clic")
    const valeurs = await tableau.locator("tbody tr td:nth-child(2) span.tabular-nums").allTextContents()
    const nombres = valeurs.map((v) => parseFloat(v.replace(/\s/g, "").replace(",", "."))).filter((x) => !Number.isNaN(x))
    check(nombres.every((x, k) => k === 0 || nombres[k - 1] >= x), `4b. valeurs décroissantes (${nombres.join(", ")})`)
    await settle(s.page)
    await s.page.screenshot({ path: `${CAPTURES}/forme-tableau${SUFFIXE}.png`, fullPage: true })
    check(await sansDefilementHorizontal(s.page), "6b. pas de défilement horizontal de page (tableau)")
  }

  // fiche : F-HSAN-21
  {
    const article = await poser(s, tour("F-HSAN-21"))
    await article.locator('[data-forme="fiche"]').waitFor({ timeout: 30000 })
    await settle(s.page)
    await s.page.screenshot({ path: `${CAPTURES}/forme-fiche${SUFFIXE}.png`, fullPage: true })
    // Depuis le lot du panneau (P2, 02/10), le nom ouvre le panneau ; le lien officiel est dans le panneau.
    await article.locator('[data-forme="fiche"] h4 button').first().click()
    const dialogue = s.page.getByRole("dialog")
    await dialogue.waitFor()
    const lien = await dialogue.getByRole("link", { name: /Fiche officielle/ }).first().getAttribute("href")
    check(/^https:\/\/dossierappel\.parcoursup\.fr\//.test(lien ?? ""), `2c. fiche : le nom ouvre le panneau, qui renvoie à la fiche Parcoursup (${lien})`)
    await s.page.keyboard.press("Escape")
    await dialogue.waitFor({ state: "detached" })
  }

  // 5 : R7, F-HSAN-02
  {
    const article = await poser(s, tour("F-HSAN-02"))
    await article.getByTestId("formations").waitFor({ timeout: 30000 })
    const total = await article.locator("table").count()
    const dansBloc = await article.getByTestId("formations").locator("table").count()
    check(total === dansBloc, `5. R7 : aucun tableau hors du bloc (${total} au total, ${dansBloc} dans le bloc)`)
    await settle(s.page)
    await s.page.screenshot({ path: `${CAPTURES}/forme-tableau-remplace${SUFFIXE}.png`, fullPage: true })
  }

  // 3b : absence, G5-08.2
  {
    const article = await poser(s, tour("G5-08", 2))
    const verifie = article.getByRole("button", { name: /Vérifié sur/ })
    await verifie.waitFor({ timeout: 30000 })
    check((await verifie.getAttribute("aria-expanded")) === "true", "3b. absence affirmée : « Vérifié » ouvert d'office")
    await settle(s.page)
    await s.page.screenshot({ path: `${CAPTURES}/forme-absence${SUFFIXE}.png`, fullPage: true })
  }

  // deux plateformes : V-INF-01, si présent dans les trames (joué après l'arrêt du palier 0, go 11088)
  const vinf = tour("V-INF-01")
  if (vinf) {
    const article = await poser(s, vinf)
    await article.getByTestId("formations").waitFor({ timeout: 30000 })
    const titres = await article.getByRole("heading", { name: /^(Parcoursup|MonMaster)$/ }).allTextContents()
    check(titres.join(",") === "Parcoursup,MonMaster", `2d. deux plateformes, deux blocs titrés (${titres.join(", ")})`)
    const liensMM = await article.locator('a[href^="https://monmaster.gouv.fr/formation/"]').count()
    check(liensMM > 0, `2e. liens MonMaster /formation/{uai}/{ifc}/detail (${liensMM})`)
    await settle(s.page)
    await s.page.screenshot({ path: `${CAPTURES}/forme-deux-plateformes${SUFFIXE}.png`, fullPage: true })
  } else {
    check(false, "2d. V-INF-01 absent des trames : deux plateformes non vérifiées")
  }

  check(s.consoleErrors.length === 0, `6c. 0 erreur console (${s.consoleErrors.join(" | ").slice(0, 300)})`)
  await s.close()
} finally {
  srv.stop()
  back.close()
}
done()
