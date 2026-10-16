/**
 * « Vos questions » défilable dans la barre latérale de l'ordinateur (défaut 4 des planches réelles du 16/10 : 9
 * conversations sur 45 atteignables à la souris, molette sans effet ; résultats de recherche sortis de la barre).
 *
 * Avec 45 conversations : la molette fait défiler la liste jusqu'à la 45e, entière et au-dessus du fondu ; le geste
 * tactile (glissé synthétisé par le protocole du navigateur) aussi ; la recherche sur 45 résultats défile de même.
 * Avec 5 conversations : la liste tient, elle n'est pas défilante (état de l'atelier, rendu à l'identique).
 *
 * Levier de falsification VK_ECART=hist_fige : les deux listes repassent en overflow hidden (le défaut d'avant), le
 * contrôle doit rougir.
 *
 *   BASE=http://localhost:3156 node verify/clairiere/vos-questions.verif.mjs
 */
import { launchPage, makeCheck } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:3141"
const FIGE = process.env.VK_ECART === "hist_fige"
const { check, done } = makeCheck()

const t = new Date().toISOString()
const historique = (n) =>
  JSON.stringify({
    version: 2,
    conversations: Array.from({ length: n }, (_, i) => ({ id: `q${i + 1}`, title: `Question numéro ${i + 1}`, messages: [{ id: "u", role: "user", content: `question ${i + 1}`, createdAt: t }], createdAt: t, updatedAt: t })),
  })
const profil = JSON.stringify({ version: 1, profile: { firstName: "Camille", audience: "lyceen" } })

async function ouvrir(n, hasTouch = false) {
  const s = await launchPage({ device: "desktop", hasTouch, initStorage: { orientai_profile_v1: profil, orientai_history_v2: historique(n) } })
  if (FIGE) await s.page.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.append(Object.assign(document.createElement("style"), { textContent: ".side .hist,.side .resultats-hist{overflow:hidden!important}" }))))
  await s.page.goto(BASE + "/")
  await s.page.waitForSelector(".cq-ordi .side .hist a")
  await s.page.waitForTimeout(600)
  return s
}

/** Le dernier lien de la liste est-il entier, au-dessus du fondu (36 px pour « Vos questions » ; les résultats n'en ont pas) ? */
const dernierVisible = (page, liste, fondu) =>
  page.evaluate(([sel, f]) => {
    const u = document.querySelector(sel)
    const a = [...u.querySelectorAll("a")].at(-1)
    const U = u.getBoundingClientRect(), A = a.getBoundingClientRect()
    return { haut: A.top >= U.top - 1, bas: A.bottom <= U.bottom - f + 1, top: Math.round(u.scrollTop), texte: a.textContent.trim() }
  }, [liste, fondu])

async function molette(page, sel, fois = 12) {
  const b = await page.locator(sel).boundingBox()
  await page.mouse.move(b.x + b.width / 2, b.y + 60)
  for (let i = 0; i < fois; i++) await page.mouse.wheel(0, 600)
  await page.waitForTimeout(500)
}

const HIST = ".cq-ordi .side .hist"
const RES = ".cq-ordi .side .resultats-hist"

// 45 conversations, molette
{
  const s = await ouvrir(45)
  const { page } = s
  check(await page.locator(HIST).evaluate((u) => u.classList.contains("defile")), "45 conversations : la liste déborde, classe defile posée")
  await molette(page, HIST)
  const d = await dernierVisible(page, HIST, 36)
  check((await page.locator(`${HIST} a`).count()) === 45, "45 liens dans la liste")
  check(d.top > 0 && d.haut && d.bas, `molette : la dernière conversation atteinte, entière, au-dessus du fondu (scrollTop ${d.top}, « ${d.texte} »)`)
  // Recherche : 45 résultats (tous les titres contiennent « Question »)
  await page.locator(".cq-ordi").getByRole("button", { name: "Rechercher dans vos questions" }).click()
  await page.locator(".cq-ordi").getByRole("searchbox").fill("numéro")
  await page.waitForTimeout(600)
  check((await page.locator(`${RES} a`).count()) === 45, "recherche « numéro » : 45 résultats")
  check(await page.locator(RES).evaluate((u) => u.classList.contains("defile")), "résultats : classe defile posée")
  await molette(page, RES, 20)
  const r = await dernierVisible(page, RES, 0)
  check(r.top > 0 && r.haut && r.bas, `molette : le 45e résultat atteint, entier (scrollTop ${r.top})`)
  check(s.consoleErrors.filter((e) => !/status of 5\d\d/.test(e)).length === 0, "aucune erreur dans la console")
  await s.close()
}

// 45 conversations, glissé tactile (Input.synthesizeScrollGesture de Chromium, contexte tactile)
{
  const s = await ouvrir(45, true)
  const cdp = await s.page.context().newCDPSession(s.page)
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 })
  // Doigt posé en bas du conteneur et remonté de 300 px, par la chaîne d'entrée du navigateur (Input.dispatchTouchEvent) :
  // des TouchEvent forgés dans la page (swipe du kit) ne déclenchent pas le défilement natif ; synthesizeScrollGesture
  // non plus en headless (témoin à 0 le 16/10).
  const glisser = async (sel) => {
    const b = await s.page.locator(sel).boundingBox()
    const x = Math.round(b.x + b.width / 2)
    const y0 = Math.round(b.y + b.height - 40)
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y: y0 }] })
    for (let i = 1; i <= 10; i++) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y0 - 30 * i }] })
      await s.page.waitForTimeout(16)
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
    await s.page.waitForTimeout(600)
    return s.page.locator(sel).evaluate((e) => Math.round(e.scrollTop))
  }
  const hist = await glisser(HIST)
  check(hist > 0, `glissé tactile : la liste défile (scrollTop ${hist})`)
  // Témoin positif de l'instrument, dans le même contexte : le même geste sur un conteneur qui défile depuis le lot 3
  // (page Échéances de l'ordinateur, .ech-defile). S'il reste à 0, c'est le geste qui est aveugle, pas la liste.
  await s.page.goto(BASE + "/echeances")
  await s.page.waitForSelector(".cq-ordi .ech-defile")
  await s.page.waitForTimeout(800)
  const temoin = await glisser(".cq-ordi .ech-defile")
  check(temoin > 0, `témoin : le même glissé fait défiler Échéances (scrollTop ${temoin})`)
  await s.close()
}

// 5 conversations : la liste tient, pas de défilement (rendu de l'atelier)
{
  const s = await ouvrir(5)
  check(!(await s.page.locator(HIST).evaluate((u) => u.classList.contains("defile"))), "5 conversations : la liste tient, pas de classe defile")
  await s.close()
}

done()
