/**
 * États du site pour la comparaison à l'atelier (PROPOSITION.md §2) : pour chaque écran, la route,
 * le stockage local posé avant le chargement, le jour fictif et le geste qui ouvre l'état.
 *
 * Les textes affichés (titres de l'historique, jours, prénom, nombre de formations) sont lus dans
 * l'artboard lui-même, ouvert dans un onglet à part, jamais retapés : si l'atelier change, l'état suit.
 */
import { mkdtempSync } from "node:fs"
import { join } from "node:path"
import { tmpdir } from "node:os"

import { construirePage } from "./references.mjs"

// Jour fictif de l'accueil : src/lib/clairiere/dates.ts (JOUR_FICTIF_ACCUEIL), à midi pour rester dans le jour.
export const JOUR_ACCUEIL = "2027-01-15T12:00:00+01:00"
const tmp = mkdtempSync(join(tmpdir(), "clairiere-etat-"))

export async function lireArtboard(page, fichier, fn) {
  const p = await page.context().newPage()
  try {
    await p.goto(construirePage(fichier, tmp).url)
    return await p.evaluate(fn)
  } finally {
    await p.close()
  }
}

const JOURS = ["DIMANCHE", "LUNDI", "MARDI", "MERCREDI", "JEUDI", "VENDREDI", "SAMEDI"]
export function dateDuLibelle(libelle, jour) {
  const d = new Date(jour)
  if (libelle === "AUJOURD'HUI") return d.toISOString()
  const cible = JOURS.indexOf(libelle)
  if (cible < 0) throw new Error(`libellé de jour inconnu : ${libelle}`)
  for (let i = 1; i <= 6; i++) {
    const e = new Date(d.getTime() - i * 86_400_000)
    if (e.getDay() === cible) return e.toISOString()
  }
  throw new Error(`jour introuvable : ${libelle}`)
}

/** Écran 1.5 (menu ouvert) : prénom, cartes de l'historique et nombre de formations sauvegardées. */
export async function stockageRetour(page, fichier, jour) {
  const lu = await lireArtboard(page, fichier, () => {
    const nav = document.querySelector('nav[aria-label="Menu"]')
    return {
      prenom: nav.querySelector("b").textContent,
      cartes: [...nav.querySelectorAll('[role="list"] > a')].map((a) => [...a.querySelectorAll(":scope > span")].map((s) => s.textContent)),
      sauvegardees: [...nav.querySelectorAll("small")].map((s) => s.textContent).find((t) => /sauvegard/.test(t)),
    }
  })
  if (!lu.cartes.length || !lu.sauvegardees) throw new Error(`lecture de ${fichier} incomplète`)
  const conversations = lu.cartes.map(([quand, titre], i) => {
    const t = dateDuLibelle(quand, jour)
    return { id: `atelier-${i}`, title: titre, messages: [], createdAt: t, updatedAt: t }
  })
  const n = Number(lu.sauvegardees.match(/\d+/)[0])
  const items = Array.from({ length: n }, (_, i) => ({
    id: `atelier:${i}`,
    ajoute_le: "2027-01-12T10:00:00.000Z",
    maj_le: "2027-01-12T10:00:00.000Z",
    instantane: { nom: `Formation ${i + 1}`, espace: "psup" },
  }))
  return {
    orientai_profile_v1: { version: 1, profile: { firstName: lu.prenom, audience: "lyceen" } },
    orientai_history_v2: { version: 2, conversations },
    orientai_possibilites_v1: { version: 1, items },
  }
}

// Le menu s'ouvre en 320 ms depuis le lot 1a (charte du mouvement, use-mouvement-menu.ts) : l'artboard montre l'état
// ouvert stable, on attend la fin des animations avant toute lecture (l'assertion DOM de la zone acceptée lit la
// transformation de la page ; mesurée en cours d'animation, elle rougissait 1.4 le 15/10).
/**
 * Fin d'une transition de navigation (src/lib/clairiere/scene.ts) : animations des pseudo-éléments finies ET noms
 * retirés (React retire les siens, scene.ts celui de la bulle, après la fin des animations). <html> garde « root »
 * (feuille du navigateur) : seuls les noms posés dans la page comptent. Mesures du 16/10 (2.1 téléphone) : capture prise
 * avec des noms encore posés = 3 142 pixels au compte strict, ou un cercle du symbole qui bouge de 0,0003 px entre les
 * deux relevés du gardien du défilement.
 */
export const finTransition = (page) =>
  page.waitForFunction(
    () =>
      !document.getAnimations().some((a) => a.effect?.pseudoElement?.startsWith("::view-transition")) &&
      ![...document.body.querySelectorAll("*")].some((e) => getComputedStyle(e).viewTransitionName !== "none"),
  )
// Une animation de transition est annulée à la fin de celle-ci : sa promesse rejette (AbortError, 3.5 ordinateur le
// 16/10) ; elle est finie quand même.
export const finAnimations = async (page) => {
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => null))))
  await finTransition(page)
}
// Souris rangée dans le coin et focus retiré, PUIS fin des animations : le départ de la souris lance lui-même des
// transitions (retour au repos du survol d'Envoyer, survol-icones.css, sortie en 180 ms). Mesure du 17/10 sur main
// 1edb1b4 : rangée après finAnimations, la souris laissait Envoyer redescendre pendant les deux relevés du gardien de
// figerDefilement (752 -> 752,75 -> 753,3 px), 9 à 11 écrans 3.x et 4.x rouges ; même harnais avec la transition
// d'Envoyer coupée : 22 sur 22 verts.
export const ecarterSouris = async (page) => {
  await page.mouse.move(0, 0)
  await page.evaluate(() => document.activeElement?.blur())
  await finAnimations(page)
}
export const ouvrirMenu = async (page) => {
  await page.locator(".cq-tel").getByRole("button", { name: "Menu" }).click()
  await finAnimations(page)
}

export const ETATS = {
  "Dir-1-matiere.dc.html": { route: "/", jour: JOUR_ACCUEIL },
  "Home-1-tel-d1.dc.html": { route: "/", jour: JOUR_ACCUEIL },
  "Home-1b-sans-menu-ordi.dc.html": {
    route: "/",
    jour: JOUR_ACCUEIL,
    // Repli par une transition de vue depuis l'étape 2b : on attend la fin de la scène « barre » (Coquille.tsx).
    geste: async (page) => {
      await page.locator(".cq-ordi").getByRole("button", { name: "Replier le menu" }).click()
      await page.waitForSelector("html:not([data-scene-barre])", { state: "attached" })
    },
  },
  "Home-1d-menu-tel-feuille-verte.dc.html": { route: "/", jour: JOUR_ACCUEIL, geste: ouvrirMenu },
  "Home-2-menu-tel-retour.dc.html": {
    route: "/",
    jour: JOUR_ACCUEIL,
    stockage: (page) => stockageRetour(page, "Home-2-menu-tel-retour.dc.html", JOUR_ACCUEIL),
    geste: ouvrirMenu,
    // Rangée « Vos questions » en défilement natif (ordre 2026-10-21-0827), figée au début pour la comparaison
    // (defilement.mjs, position « gauche ») ; écran déclaré « tramage du conteneur défilant » (ecarts-acceptes.json).
    defilants: [{ selecteur: '.cq-tel nav[aria-label="Menu"] [role="list"]', position: "gauche" }],
  },
}
