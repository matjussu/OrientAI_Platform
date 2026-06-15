// Capture des screenshots de la preview mode recit.
// Usage : node scripts/capture-recit.mjs
import { chromium } from "@playwright/test"
import { mkdirSync } from "node:fs"

const BASE = "http://localhost:3737/recit"
const OUT = "/tmp/recit-preview-screens"
mkdirSync(OUT, { recursive: true })

// Pills filtrantes (label visible) -> isole un format pour une capture propre.
const FORMAT_PILLS = {
  comparaison: "Comparaison",
  trajectoire: "Trajectoire",
  validation: "Validation",
  shortlist: "Shortlist",
  conseil: "Conseil",
  exploratoire: "Exploratoire",
}

async function clickPill(page, label) {
  await page.getByRole("button", { name: label, exact: true }).click()
  // laisse les animations motion/react se poser
  await page.waitForTimeout(900)
}

async function run() {
  const browser = await chromium.launch()

  // --- Desktop 1280px ---
  const desktop = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 2,
    reducedMotion: "reduce", // captures stables, pas d'etat mid-anim
    colorScheme: "light",
  })
  const page = await desktop.newPage()
  await page.goto(BASE, { waitUntil: "networkidle" })
  await page.waitForTimeout(600)

  // Vue complete (tous formats empiles)
  await page.screenshot({ path: `${OUT}/00-all-1280.png`, fullPage: true })

  // Une capture par format (full page de la section isolee)
  for (const [fmt, label] of Object.entries(FORMAT_PILLS)) {
    await clickPill(page, label)
    await page.screenshot({
      path: `${OUT}/desktop-${fmt}-1280.png`,
      fullPage: true,
    })
  }
  await desktop.close()

  // --- Mobile 390px (focus comparison_table responsive) ---
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
    colorScheme: "light",
  })
  const mpage = await mobile.newPage()
  await mpage.goto(BASE, { waitUntil: "networkidle" })
  await mpage.waitForTimeout(600)

  // comparison_table en mobile (cartes empilees)
  await mpage.getByRole("button", { name: "Comparaison", exact: true }).click()
  await mpage.waitForTimeout(900)
  await mpage.screenshot({
    path: `${OUT}/mobile-comparaison-390.png`,
    fullPage: true,
  })

  // trajectoire en mobile (timeline)
  await mpage.getByRole("button", { name: "Trajectoire", exact: true }).click()
  await mpage.waitForTimeout(900)
  await mpage.screenshot({
    path: `${OUT}/mobile-trajectoire-390.png`,
    fullPage: true,
  })

  await mobile.close()
  await browser.close()
  console.log("screenshots ecrits dans", OUT)
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})
