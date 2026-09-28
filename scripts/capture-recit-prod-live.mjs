// Capture LIVE du recit sectionne sur le front prod (parcours reel : onboarding -> chat -> recit).
// Playwright = vrai navigateur, passe le Vercel Attack Challenge Mode (429 aux clients sans JS).
// UN SEUL appel recit (prod au calme). Usage : node scripts/capture-recit-prod-live.mjs <BASE_URL>
import { chromium } from "@playwright/test"

const BASE = (process.argv[2] || "https://orientai-platform.fr").replace(/\/$/, "")
const OUT = "/tmp/recit-prod-live.png"
const PROMPT =
  "Bonjour, je suis en deuxieme annee de licence de droit a Lille mais je me rends compte que ca ne me passionne pas du tout. Depuis quelques mois je code un peu le soir, je fais des petits projets en Python et j'adore ca, surtout tout ce qui touche aux donnees et a l'analyse. J'aimerais bien me reorienter vers le developpement ou la data, mais je ne sais pas si c'est realiste apres une L2 de droit, ni quelles formations viser. Une seule chose est sure : je ne veux surtout pas finir dans un metier commercial ou de la vente, ce n'est pas pour moi. Qu'est-ce que vous me conseillez ?"

const browser = await chromium.launch()
const ctx = await browser.newContext({
  viewport: { width: 1280, height: 1600 },
  deviceScaleFactor: 2,
  locale: "fr-FR",
  reducedMotion: "reduce",
  colorScheme: "light",
})
const page = await ctx.newPage()
let streamStatus = null
page.on("response", (r) => {
  if (r.url().includes("/answer") && streamStatus === null) streamStatus = r.status()
})

try {
  // 1. Onboarding (attendre l'hydratation React sinon le fill du champ controle est ecrase)
  await page.goto(`${BASE}/onboarding`, { waitUntil: "networkidle", timeout: 60000 })
  const nameInput = page.getByPlaceholder("Votre prénom")
  await nameInput.waitFor({ timeout: 30000 })
  await page.getByRole("radio", { name: /Étudiant/i }).first().click()
  // fill + verify (retry tant que l'hydratation ecrase la valeur)
  for (let i = 0; i < 8; i++) {
    await nameInput.fill("Camille")
    await page.waitForTimeout(400)
    if ((await nameInput.inputValue()) === "Camille") break
  }
  const commencer = page.getByRole("button", { name: /^Commencer$/i })
  await commencer.waitFor({ state: "visible", timeout: 10000 })
  for (let i = 0; i < 20 && (await commencer.isDisabled()); i++) await page.waitForTimeout(300)
  await commencer.click()
  console.log("onboarding submitted (name=" + (await nameInput.inputValue().catch(() => "?")) + ")")

  // 2. Chat : attendre l'hydratation puis poser la question recit
  await page.waitForLoadState("networkidle")
  const box = page.getByPlaceholder(/Posez votre question/i).first()
  await box.waitFor({ timeout: 30000 })
  for (let i = 0; i < 8; i++) {
    await box.fill(PROMPT)
    await page.waitForTimeout(400)
    if ((await box.inputValue()) === PROMPT) break
  }
  const filledLen = (await box.inputValue()).length
  const send = page.getByRole("button", { name: /Envoyer/i }).first()
  await send.waitFor({ state: "visible", timeout: 10000 })
  for (let i = 0; i < 20 && (await send.isDisabled()); i++) await page.waitForTimeout(300)
  if (await send.isDisabled()) await box.press("Control+Enter")
  else await send.click()
  console.log("prompt submitted (filledLen=" + filledLen + "), waiting for sectioned récit...")

  // 3. Attendre que le recit COMMENCE a se rendre (1 marqueur de section) — timeout en 3e arg
  await page.waitForFunction(
    () => /d.?où tu pars|passerelles|chemin concret|prochaine étape/i.test(document.body.innerText),
    undefined,
    { timeout: 120000 }
  )
  // 4. Attendre la FIN du stream : longueur de texte stable 3s d'affilee (sinon capture mid-stream)
  let prev = -1, stable = 0
  for (let i = 0; i < 70; i++) {
    const len = await page.evaluate(() => document.body.innerText.length)
    if (len === prev) { if (++stable >= 3) break } else { stable = 0; prev = len }
    await page.waitForTimeout(1000)
  }
  await page.waitForTimeout(1200) // settle animations
  console.log("stream stabilized at", prev, "chars")

  await page.screenshot({ path: OUT, fullPage: true })
  console.log("stream_first_status:", streamStatus)
  console.log("SCREENSHOT_OK:", OUT)
} catch (e) {
  // capture l'etat tel quel pour diagnostic
  try { await page.screenshot({ path: "/tmp/recit-prod-live-ERROR.png", fullPage: true }) } catch {}
  console.log("stream_first_status:", streamStatus)
  console.log("ERROR:", String(e).slice(0, 200))
  await browser.close()
  process.exit(1)
}
await browser.close()
process.exit(0)
