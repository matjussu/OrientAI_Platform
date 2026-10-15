#!/usr/bin/env node
/**
 * Script standalone Playwright pour audit mobile UX/UI bundle (ordre 2026-05-14-1500).
 *
 * Capture screenshots sur 3 viewports mobile/tablette × 5 pages publiques + états
 * interactifs spécifiques mobile. Sortie : tests/audit-mobile/screenshots/<viewport>/<page>.png
 *
 * Pattern resize : deviceScaleFactor=1 garantit que les screenshots restent sous
 * la limite 1920×1080 (anti-récidive plantage 13/05 matin sur retina 2x desktop).
 * iPhone SE 375×667 / iPhone 16 393×852 / iPad mini 768×1024 = tous bien sous limite.
 *
 * Usage :
 *   # Prérequis : `pnpm dev` lancé dans un autre terminal (ou Vercel preview URL)
 *   node scripts/audit-mobile-screenshots.mjs
 *   # OU avec URL custom :
 *   BASE_URL=https://orientai-platform.fr node scripts/audit-mobile-screenshots.mjs
 */

import { chromium } from "@playwright/test"
import { existsSync, mkdirSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { dirname } from "node:path"

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, "..")
const OUT_DIR = join(ROOT, "tests/audit-mobile/screenshots")

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000"

const VIEWPORTS = [
  { name: "iphone-se", width: 375, height: 667 },
  { name: "iphone-16", width: 393, height: 852 },
  { name: "ipad-mini", width: 768, height: 1024 },
]

const PAGES = [
  { name: "home-empty", path: "/" },
  { name: "onboarding", path: "/onboarding", skipProfile: true },
  { name: "rendez-vous", path: "/rendez-vous" },
  { name: "calendrier", path: "/calendrier" },
  { name: "accessibilite", path: "/accessibilite" },
]

const PROFILE_SEED = `window.localStorage.setItem("orientai_profile_v1", JSON.stringify({version:1,profile:{firstName:"Audit",audience:"lyceen"}}))`

const USER_AGENT_IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
const USER_AGENT_IPAD = "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"

function ensureDir(path) {
  if (!existsSync(path)) mkdirSync(path, { recursive: true })
}

async function capture(browser, vp, page, opts = {}) {
  const ctx = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: 1,
    userAgent: vp.name === "ipad-mini" ? USER_AGENT_IPAD : USER_AGENT_IOS,
    isMobile: vp.name !== "ipad-mini",
    hasTouch: true,
    locale: "fr-FR",
    // Forcer reducedMotion=reduce : framer-motion v12 skip animations et place
    // l'élément à l'état "animate" final directement. CSS `prefers-reduced-motion`
    // globals.css → animation-duration: 0.001ms. Sans ça, le screenshot capture
    // les états initial=opacity 0 + blur 4px = écran vide pendant ~1.2s post-mount.
    // C'est un finding HIGH en soi mais on veut aussi capturer les états finaux.
    reducedMotion: "reduce",
  })

  if (!opts.skipProfile) {
    await ctx.addInitScript(PROFILE_SEED)
  }

  const p = await ctx.newPage()
  try {
    const url = `${BASE_URL}${page.path}`
    console.log(`  → [${vp.name}] ${url}${opts.label ? ` (${opts.label})` : ""}`)
    await p.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 })
    // Wait a bit longer for Next.js dev HMR + React hydration than waitForTimeout(500)
    // alone — needed for animations to settle + sidebar/A11y drawer state stabilization.
    await p.waitForTimeout(1200)

    if (opts.before) {
      await opts.before(p)
      await p.waitForTimeout(500)
    }

    const fname = opts.label ? `${page.name}--${opts.label}` : page.name
    const fpath = join(OUT_DIR, vp.name, `${fname}.png`)
    ensureDir(join(OUT_DIR, vp.name))

    await p.screenshot({
      path: fpath,
      fullPage: opts.fullPage ?? true,
      type: "png",
    })
    console.log(`    ✓ ${fpath.replace(ROOT + "/", "")}`)
  } catch (err) {
    console.error(`    ✗ [${vp.name}] ${page.name}: ${err.message}`)
  } finally {
    await ctx.close()
  }
}

async function main() {
  console.log(`\nAudit mobile screenshots — BASE_URL=${BASE_URL}`)
  console.log(`Output: ${OUT_DIR}\n`)

  const browser = await chromium.launch({ headless: true })

  try {
    // STATIC SCREENSHOTS : 3 viewports × 5 pages = 15 screenshots
    console.log("== Static screenshots (3 viewports × 5 pages) ==")
    for (const vp of VIEWPORTS) {
      for (const page of PAGES) {
        await capture(browser, vp, page, { skipProfile: page.skipProfile })
      }
    }

    // INTERACTIVE STATES on home (iPhone SE seul pour rester court) =====
    const iphoneSE = VIEWPORTS[0]
    console.log("\n== Interactive states (iPhone SE only) ==")

    // (1) Sidebar drawer open via burger menu
    await capture(browser, iphoneSE, PAGES[0], {
      label: "sidebar-open",
      fullPage: false,
      before: async (p) => {
        const burger = p.getByRole("button", { name: /Ouvrir la navigation/i })
        if (await burger.count() > 0) await burger.first().click()
      },
    })

    // (2) A11ySettings drawer open via Settings button (mobile top-bar)
    await capture(browser, iphoneSE, PAGES[0], {
      label: "a11y-settings-open",
      fullPage: false,
      before: async (p) => {
        const settings = p.getByRole("button", { name: /Paramètres d'accessibilité/i })
        if (await settings.count() > 0) await settings.first().click()
      },
    })

    // (3) Textarea focus (keyboard up simulation visible)
    await capture(browser, iphoneSE, PAGES[0], {
      label: "textarea-focused",
      fullPage: false,
      before: async (p) => {
        const textarea = p.getByRole("textbox", { name: /question d'orientation/i })
        if (await textarea.count() > 0) await textarea.first().focus()
      },
    })

    // (4) Booking step 2 — counselor selected
    await capture(browser, iphoneSE, PAGES[2], {
      label: "counselor-step",
      before: async (p) => {
        // Tap first counselor card (in radiogroup)
        const radios = p.locator('[role="radio"]')
        const count = await radios.count()
        if (count > 0) await radios.first().click()
      },
    })

    console.log("\n✓ Done.")
  } finally {
    await browser.close()
  }
}

main().catch((err) => {
  console.error("FATAL:", err)
  process.exit(1)
})
