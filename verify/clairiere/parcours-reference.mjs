/**
 * Atelier version 284, rendu par son vrai moteur (dc-runtime), et le site à côté. Pour les écrans du chantier comptes,
 * les références ne peuvent pas venir de references.mjs, qui ouvre le gabarit sans moteur.
 */
import { readFileSync, existsSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const ici = dirname(fileURLToPath(import.meta.url))
const racine = join(ici, "../..")
export const ATELIER = join(racine, "docs/refonte-clairiere/atelier-comptes")

const BLOBS = {
  "2304b1eef6a00866159ab01a512cf036": "public/clairiere/symbole-clair.svg",
  f1680cd359f21400d359e3ad28185be5: "public/clairiere/lockup-sombre.svg",
  "6e925716a704b787457986259ead549e": "public/clairiere/symbole-sombre.svg",
  "8e84b098ff58af243d9b79abaad8b508": "public/clairiere/lockup-clair.svg",
  "9bbf3673db43e84a0f5c182311e7c255": "public/clairiere/parcours/bande-ordi.svg",
  "90f0f72d96faab8d2736f1164a298386": "public/clairiere/parcours/bande-tel.svg",
}

/** Sert l'atelier sur une adresse fictive, police comprise, hors réseau. */
export async function routerAtelier(page) {
  await page.route("**/*", (r) => {
    const u = new URL(r.request().url())
    if (u.hostname === "fonts.googleapis.com") return r.fulfill({ path: join(ici, "police/google-fonts.css"), contentType: "text/css" })
    if (u.hostname === "fonts.gstatic.com") {
      const f = join(racine, "public/fonts/atkinson-hyperlegible-next", u.pathname.split("/").pop())
      return existsSync(f) ? r.fulfill({ path: f, contentType: "font/woff2", headers: { "access-control-allow-origin": "*" } }) : r.abort()
    }
    if (u.pathname.startsWith("/_blob/")) {
      const b = BLOBS[u.pathname.slice(7)]
      if (!b) throw new Error(`blob inconnu : ${u.pathname}`)
      return r.fulfill({ path: join(racine, b), contentType: "image/svg+xml" })
    }
    if (u.pathname.endsWith("support.js")) return r.fulfill({ path: join(ATELIER, "dc-runtime.js"), contentType: "text/javascript" })
    const f = join(ATELIER, u.pathname)
    if (!existsSync(f)) return r.fulfill({ status: 404, body: "" })
    return r.fulfill({ path: f, contentType: u.pathname.endsWith(".css") ? "text/css" : "text/html" })
  })
}

export const urlAtelier = (ecran) => `http://atelier.test/${ecran}.dc.html`
export const tailleEcran = (ecran) => {
  const c = JSON.parse(readFileSync(join(ATELIER, "canvas.json"), "utf8"))
  const b = c.boards[`${ecran}.dc.html`]
  if (!b) throw new Error(`écran inconnu : ${ecran}`)
  return { w: b.w, h: b.h, titre: b.title }
}
