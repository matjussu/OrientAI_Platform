/**
 * AD-HOC SCRIPT — Audit visuel OrientAI Platform 2026-05-13.
 *
 * ⚠️ Ce script est ad-hoc pour l'audit design du 13/05. Il n'est PAS un test
 * E2E pérenne. Ne pas le brancher sur la CI/CD. Le commit existe uniquement
 * pour la reproductibilité de l'audit. Voir doc/audit livrable :
 * `public/audit-design-2026-05-13.html`.
 *
 * Capture screenshots 1440x900 (desktop) + 375x812 (mobile iPhone) sur les
 * 10 routes de la plateforme + 3 états spéciaux (sidebar mobile ouverte,
 * A11ySettings drawer desktop, A11ySettings drawer mobile).
 *
 * Usage : node scripts/audit-screenshots.mjs
 * Pré-requis : npm run dev sur http://localhost:3000
 * Sortie : /tmp/audit-2026-05-13/<page>-<viewport>.png
 *
 * READ-ONLY côté code prod : aucune modification de src/, juste lecture +
 * captures. Le profil onboarding est injecté en localStorage côté browser
 * uniquement pour bypass la redirection /onboarding sur les routes gardées.
 */

import { chromium } from "@playwright/test"
import { mkdirSync, existsSync } from "node:fs"
import { join } from "node:path"

const BASE_URL = "http://localhost:3000"
const OUT_DIR = "/tmp/audit-2026-05-13"

// Pages exemptées du gate onboarding (cf OnboardingGate.tsx EXEMPT_PATHNAMES).
const EXEMPT = new Set(["/onboarding", "/inria", "/a-propos", "/donnees", "/llm", "/demo"])

const ROUTES = [
  { name: "home", path: "/" },
  { name: "a-propos", path: "/a-propos" },
  { name: "accessibilite", path: "/accessibilite" },
  { name: "calendrier", path: "/calendrier" },
  { name: "demo", path: "/demo" },
  { name: "donnees", path: "/donnees" },
  { name: "inria", path: "/inria" },
  { name: "llm", path: "/llm" },
  { name: "onboarding", path: "/onboarding" },
  { name: "rendez-vous", path: "/rendez-vous" },
]

const VIEWPORTS = [
  { label: "desktop", width: 1440, height: 900, isMobile: false, hasTouch: false },
  { label: "mobile", width: 375, height: 812, isMobile: true, hasTouch: true },
]

// Profile injecté pour bypass /onboarding gate sur routes gardées.
const PROFILE_SEED = {
  version: 1,
  profile: { firstName: "Audit", audience: "lyceen" },
}

if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true })

const browser = await chromium.launch({ headless: true })
const results = []

for (const viewport of VIEWPORTS) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: 2,
    isMobile: viewport.isMobile,
    hasTouch: viewport.hasTouch,
    userAgent: viewport.isMobile
      ? "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15"
      : undefined,
    locale: "fr-FR",
  })

  // Inject profile localStorage AVANT chaque navigation pour bypass onboarding gate.
  await context.addInitScript((seed) => {
    try {
      window.localStorage.setItem("orientai_profile_v1", JSON.stringify(seed))
    } catch {
      /* noop */
    }
  }, PROFILE_SEED)

  console.log(`\n▶ Viewport ${viewport.label} (${viewport.width}x${viewport.height})`)

  for (const route of ROUTES) {
    // Sur /onboarding on veut son rendu NATIVE (profil absent), donc page sans inject.
    const useFreshContext = route.path === "/onboarding"
    let pageCtx = context
    if (useFreshContext) {
      pageCtx = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        deviceScaleFactor: 2,
        isMobile: viewport.isMobile,
        hasTouch: viewport.hasTouch,
        userAgent: viewport.isMobile
          ? "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15"
          : undefined,
        locale: "fr-FR",
      })
    }

    const page = await pageCtx.newPage()
    const filename = `${route.name}-${viewport.label}.png`
    const outPath = join(OUT_DIR, filename)

    try {
      await page.goto(`${BASE_URL}${route.path}`, {
        waitUntil: "networkidle",
        timeout: 30000,
      })
      await page.waitForTimeout(800)
      await page.screenshot({ path: outPath, fullPage: true, animations: "disabled" })
      results.push({ route: route.name, viewport: viewport.label, status: "ok", path: outPath })
      console.log(`  ✅ ${filename}`)
    } catch (err) {
      results.push({
        route: route.name,
        viewport: viewport.label,
        status: "error",
        error: err.message,
      })
      console.log(`  ❌ ${filename} : ${err.message}`)
    } finally {
      await page.close()
      if (useFreshContext) await pageCtx.close()
    }
  }

  // États spéciaux : A11ySettings drawer (les 2 viewports)
  try {
    const page = await context.newPage()
    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle", timeout: 30000 })
    await page.waitForTimeout(600)
    const a11yBtn = page.locator('button[aria-label="Paramètres d\'accessibilité"]').first()
    if (await a11yBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await a11yBtn.click()
      await page.waitForTimeout(700)
      await page.screenshot({
        path: join(OUT_DIR, `a11y-drawer-${viewport.label}.png`),
        fullPage: false,
        animations: "disabled",
      })
      results.push({ route: "a11y-drawer-open", viewport: viewport.label, status: "ok" })
      console.log(`  ✅ a11y-drawer-${viewport.label}.png`)
    } else {
      console.log(`  ⚠️  a11y-drawer ${viewport.label} : bouton non visible`)
    }
    await page.close()
  } catch (err) {
    console.log(`  ⚠️  a11y-drawer ${viewport.label} erreur : ${err.message}`)
  }

  // État spécial : sidebar mobile ouverte (uniquement mobile)
  if (viewport.isMobile) {
    try {
      const page = await context.newPage()
      await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle", timeout: 30000 })
      await page.waitForTimeout(500)
      const burger = page.locator('button[aria-label="Ouvrir la navigation"]').first()
      if (await burger.isVisible({ timeout: 2000 }).catch(() => false)) {
        await burger.click()
        await page.waitForTimeout(700)
        await page.screenshot({
          path: join(OUT_DIR, "home-mobile-sidebar-open.png"),
          fullPage: false,
          animations: "disabled",
        })
        results.push({ route: "home-sidebar-open", viewport: "mobile", status: "ok" })
        console.log("  ✅ home-mobile-sidebar-open.png")
      } else {
        console.log("  ⚠️  sidebar burger non visible mobile")
      }
      await page.close()
    } catch (err) {
      console.log(`  ⚠️  sidebar mobile erreur : ${err.message}`)
    }
  }

  await context.close()
}

await browser.close()

console.log("\n=== RÉSULTATS ===")
console.log(`Total : ${results.length}`)
console.log(`OK : ${results.filter((r) => r.status === "ok").length}`)
console.log(`Erreurs : ${results.filter((r) => r.status === "error").length}`)

const errors = results.filter((r) => r.status === "error")
if (errors.length > 0) {
  console.log("\nDétail erreurs :")
  errors.forEach((e) => console.log(`  - ${e.route} (${e.viewport}) : ${e.error}`))
}
