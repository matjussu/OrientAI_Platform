/**
 * AD-HOC SCRIPT — Vérification du rendu HTML audit 2026-05-13.
 *
 * ⚠️ Script ad-hoc pour l'audit design du 13/05. PAS un test E2E pérenne.
 * Charge `public/audit-design-2026-05-13.html` via `file://`, prend 4
 * captures (mobile top / mobile findings / mobile page / desktop top)
 * dans /tmp/audit-2026-05-13/audit-render-check/ pour vérifier le rendu
 * avant livraison à Matteo.
 *
 * Usage : node scripts/audit-render-check.mjs
 */
import { chromium } from "@playwright/test"
import { mkdirSync, existsSync } from "node:fs"

const OUT = "/tmp/audit-2026-05-13/audit-render-check"
if (!existsSync(OUT)) mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({ headless: true })
const ctx = await browser.newContext({
  viewport: { width: 375, height: 812 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15",
  locale: "fr-FR",
})
const page = await ctx.newPage()
await page.goto(`file:///home/matteo_linux/projets/OrientAI_Platform/public/audit-design-2026-05-13.html`, {
  waitUntil: "networkidle",
  timeout: 30000,
})
await page.waitForTimeout(500)
await page.screenshot({ path: `${OUT}/audit-mobile-top.png`, fullPage: false })

// Scroll to findings section
await page.click('a[href="#findings-high"]', { timeout: 3000 })
await page.waitForTimeout(500)
await page.screenshot({ path: `${OUT}/audit-mobile-findings-high.png`, fullPage: false })

// Scroll to a page section
await page.click('a[href="#page-home"]', { timeout: 3000 })
await page.waitForTimeout(500)
await page.screenshot({ path: `${OUT}/audit-mobile-page-home.png`, fullPage: false })

// Desktop
const ctxDesktop = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
})
const pageDesktop = await ctxDesktop.newPage()
await pageDesktop.goto(`file:///home/matteo_linux/projets/OrientAI_Platform/public/audit-design-2026-05-13.html`, {
  waitUntil: "networkidle",
  timeout: 30000,
})
await pageDesktop.waitForTimeout(500)
await pageDesktop.screenshot({ path: `${OUT}/audit-desktop-top.png`, fullPage: false })

await browser.close()
console.log("✅ Captures de test rendues dans " + OUT)
