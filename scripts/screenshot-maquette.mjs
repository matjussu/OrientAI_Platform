#!/usr/bin/env node
/**
 * Screenshot la maquette "Direction A — Page Le projet/dossier" pour analyse
 * visuelle (impossible à parser via grep — HTML généré avec inline styles massifs).
 * Capture 3 segments verticaux (top, middle, bottom) pour rester sous 1920×1080 chacun.
 */

import { chromium } from "@playwright/test"
import { mkdirSync, existsSync } from "node:fs"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT_DIR = join(__dirname, "../tests/maquette-screenshots")
if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true })

const URL = "http://localhost:3002/Direction%20A%20_%20Page%20_%20Le%20projet%20_%20_dossier_.html"

async function main() {
  const browser = await chromium.launch({ headless: true })
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
    locale: "fr-FR",
  })
  const p = await ctx.newPage()
  console.log(`Loading ${URL}...`)
  await p.goto(URL, { waitUntil: "domcontentloaded", timeout: 60_000 })
  await p.waitForTimeout(2000)

  // Capture full page (single tall PNG) — accept it'll be big
  console.log("Full page screenshot...")
  await p.screenshot({
    path: join(OUT_DIR, "maquette-full.png"),
    fullPage: true,
    type: "png",
  })
  console.log(`  ✓ ${join(OUT_DIR, "maquette-full.png")}`)

  // Mobile view 375 width
  await p.setViewportSize({ width: 375, height: 800 })
  await p.waitForTimeout(500)
  await p.screenshot({
    path: join(OUT_DIR, "maquette-mobile-375.png"),
    fullPage: true,
    type: "png",
  })
  console.log(`  ✓ ${join(OUT_DIR, "maquette-mobile-375.png")}`)

  await browser.close()
  console.log("Done.")
}

main().catch((err) => { console.error("FATAL:", err); process.exit(1) })
