// Verif acces ANONYME de /recit (comme le tel de Matteo) + screenshots par format
// depuis la preview DEPLOYEE. Vercel Attack Challenge Mode (429 aux clients sans
// JS) est resolu par un vrai navigateur -> Playwright = bon instrument.
// Usage : node scripts/verify-recit-anon.mjs <BASE_URL>
import { chromium } from "@playwright/test";

const BASE = (process.argv[2] || "").replace(/\/$/, "");
if (!BASE) { console.error("usage: node scripts/verify-recit-anon.mjs <BASE_URL>"); process.exit(2); }
const URL = `${BASE}/recit`;
const FORMATS = ["comparaison", "trajectoire", "validation", "shortlist", "conseil", "exploratoire"];
const OUT = "/tmp/recit-preview-screens";

const browser = await chromium.launch();
const ctx = await browser.newContext({
  userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
  viewport: { width: 1280, height: 1200 },
});
const page = await ctx.newPage();
let firstStatus = null;
page.on("response", (r) => { if (r.url() === URL && firstStatus === null) firstStatus = r.status(); });

await page.goto(URL, { waitUntil: "domcontentloaded", timeout: 60000 });
try {
  await page.waitForFunction(
    () => !/Security Checkpoint/i.test(document.title) && document.body && document.body.innerText.length > 400,
    { timeout: 45000 }
  );
} catch { /* on rapporte l'etat tel quel */ }
await page.waitForTimeout(2500);

const title = await page.title();
const bodyText = (await page.evaluate(() => document.body.innerText)) || "";
const found = FORMATS.filter((f) => new RegExp(f, "i").test(bodyText));
const stillBlocked = /Security Checkpoint/i.test(title) || /Authentication Required/i.test(bodyText);

console.log("first_http_status:", firstStatus);
console.log("final_url:", page.url());
console.log("title:", title);
console.log("still_blocked:", stillBlocked);
console.log("formats_found:", found.join(", "), `(${found.length}/6)`);

// Screenshots par format (clic sur les pills de filtrage si presentes).
import { mkdirSync } from "node:fs";
mkdirSync(OUT, { recursive: true });
async function shot(name) {
  await page.screenshot({ path: `${OUT}/iter1-${name}.png`, fullPage: true });
}
if (!stillBlocked) {
  await shot("all");
  for (const f of ["Comparaison", "Trajectoire", "Validation", "Shortlist"]) {
    try {
      const pill = page.getByRole("button", { name: new RegExp(`^${f}$`, "i") });
      if (await pill.count()) {
        await pill.first().click();
        await page.waitForTimeout(900);
        await shot(f.toLowerCase());
        if (f === "Trajectoire") {
          // Déplie tous les jalons pour montrer les marqueurs de source (preuve du fix).
          await page.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
          await page.waitForTimeout(700);
          await shot("trajectoire-open");
        }
      }
    } catch (e) { console.log(`pill ${f}: skip (${String(e).slice(0,60)})`); }
  }
}
await browser.close();
process.exit(stillBlocked || found.length < 6 ? 1 : 0);
