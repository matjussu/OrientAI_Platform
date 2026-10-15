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
const JOUR_ACCUEIL = "2027-01-15T12:00:00+01:00"
// 1.6 : JOUR_FICTIF_ECHEANCES de dates.ts (README de l'atelier l.148).
const JOUR_RDV = "2027-02-10T12:00:00+01:00"
// 1.3 « aucune date à venir » : aucun jour dans l'atelier. Choisi (pas mesuré) : après le dernier jalon de démo
// (2 juin 2027, donnees-atelier.json), seul cas où la frise est vide sans toucher dates.ts.
const JOUR_VIDE = "2027-06-15T12:00:00+02:00"
const tmp = mkdtempSync(join(tmpdir(), "clairiere-etat-"))

async function lireArtboard(page, fichier, fn) {
  const p = await page.context().newPage()
  try {
    await p.goto(construirePage(fichier, tmp).url)
    return await p.evaluate(fn)
  } finally {
    await p.close()
  }
}

const JOURS = ["DIMANCHE", "LUNDI", "MARDI", "MERCREDI", "JEUDI", "VENDREDI", "SAMEDI"]
function dateDuLibelle(libelle, jour) {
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
async function stockageRetour(page, fichier, jour) {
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

/** Barre latérale d'un écran ordinateur : prénom, titres par groupe, nombre de formations sauvegardées. */
async function stockageBarre(page, fichier, jour, messages = {}) {
  const lu = await lireArtboard(page, fichier, () => {
    const nav = document.querySelector("nav.side")
    const groupes = []
    for (const li of nav.querySelectorAll("ul.hist > li")) {
      if (li.classList.contains("hist-groupe")) groupes.push({ libelle: li.textContent, titres: [] })
      else groupes.at(-1).titres.push(li.textContent)
    }
    return { prenom: nav.querySelector(".carte-compte b")?.textContent, groupes, compte: nav.querySelector(".nav .compte")?.textContent ?? "0" }
  })
  // Un jour par groupe : AUJOURD'HUI = le jour, CETTE SEMAINE = 2 jours avant, PLUS ANCIEN = 10 jours avant
  // (historique.ts : bornes à 0, 6 jours) ; l'ordre de la liste est conservé par des minutes décroissantes.
  const recul = { "AUJOURD'HUI": 0, "CETTE SEMAINE": 2, "PLUS ANCIEN": 10 }
  let rang = 0
  const conversations = lu.groupes.flatMap((g) => {
    if (!(g.libelle in recul)) throw new Error(`groupe inconnu dans ${fichier} : ${g.libelle}`)
    return g.titres.map((titre) => {
      const t = new Date(new Date(jour).getTime() - recul[g.libelle] * 86_400_000 - rang++ * 60_000).toISOString()
      const msgs = (messages[titre] ?? []).map((content, j) => ({ id: `m-${rang}-${j}`, role: j % 2 ? "assistant" : "user", content, createdAt: t }))
      return { id: `atelier-${rang}`, title: titre, messages: msgs, createdAt: t, updatedAt: t }
    })
  })
  const n = Number(lu.compte)
  const items = Array.from({ length: n }, (_, i) => ({
    id: `atelier:${i}`,
    ajoute_le: "2027-01-12T10:00:00.000Z",
    maj_le: "2027-01-12T10:00:00.000Z",
    instantane: { nom: `Formation ${i + 1}`, espace: "psup" },
  }))
  return {
    ...(lu.prenom ? { orientai_profile_v1: { version: 1, profile: { firstName: lu.prenom, audience: "lyceen" } } } : {}),
    ...(conversations.length ? { orientai_history_v2: { version: 2, conversations } } : {}),
    ...(n ? { orientai_possibilites_v1: { version: 1, items } } : {}),
  }
}

/** 1.6 : le rendez-vous lu sur la date proche de l'écran ordinateur (date, ligne, heure). */
async function rendezVous(page) {
  const lu = await lireArtboard(page, "Home-3-rdv-ordi.dc.html", () => {
    const j = document.querySelector(".jalons .jalon.proche")
    return { libelle: j.querySelector(".date").textContent, quoi: j.querySelector(".quoi").textContent, heure: j.querySelector(".dans").textContent }
  })
  const m = lu.libelle.match(/^(\d+) févr\.$/)
  if (!m) throw new Error(`date du rendez-vous illisible : ${lu.libelle}`)
  return { date: `2027-02-${m[1].padStart(2, "0")}`, libelle: lu.libelle, quoi: lu.quoi, heure: lu.heure, avec: lu.quoi.split(" ").at(-1) }
}

/** 1.7 : le message cité dans le résultat « texte » de la recherche (atelier ordinateur), et le terme cherché. */
async function recherche(page) {
  return lireArtboard(page, "Home-4-recherche-ordi.dc.html", () => {
    const terme = document.querySelector("#h-cherche").getAttribute("value")
    const cites = {}
    for (const a of document.querySelectorAll(".resultats-hist a")) {
      const petit = a.querySelector("small").textContent
      if (petit.startsWith("« ")) cites[a.querySelector("b").textContent] = [petit.slice(2, -2)]
    }
    return { terme, cites }
  })
}

// L'artboard montre le champ de recherche sans le focus. Le focus d'un champ texte change le rendu de tout le cadre vert
// dans Chromium, sur l'atelier comme sur le site (témoin du 15/10 : atelier 1.7 avec focus = écarts sur tout le cadre,
// après flou = identique au pixel ; même mesure sur le site). Le geste finit donc par un flou.
const sansFocus = (page) => page.evaluate(() => document.activeElement?.blur())

// Le menu s'ouvre en 320 ms (charte du mouvement, use-mouvement-menu.ts) : l'artboard montre l'état ouvert stable, on
// attend la fin des animations avant toute lecture (l'assertion DOM de la zone acceptée lit la transformation).
const finAnimations = (page) => page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)))
const ouvrirMenu = async (page) => {
  await page.locator(".cq-tel").getByRole("button", { name: "Menu" }).click()
  await finAnimations(page)
}

export const ETATS = {
  "Dir-1-matiere.dc.html": { route: "/", jour: JOUR_ACCUEIL },
  "Home-1-tel-d1.dc.html": { route: "/", jour: JOUR_ACCUEIL },
  "Home-1b-sans-menu-ordi.dc.html": {
    route: "/",
    jour: JOUR_ACCUEIL,
    geste: async (page) => page.locator(".cq-ordi").getByRole("button", { name: "Replier le menu" }).click(),
  },
  "Home-1d-menu-tel-feuille-verte.dc.html": { route: "/", jour: JOUR_ACCUEIL, geste: ouvrirMenu },
  "Home-2-menu-tel-retour.dc.html": {
    route: "/",
    jour: JOUR_ACCUEIL,
    stockage: (page) => stockageRetour(page, "Home-2-menu-tel-retour.dc.html", JOUR_ACCUEIL),
    geste: ouvrirMenu,
  },
  "Home-1c-calendrier-vide-ordi.dc.html": { route: "/", jour: JOUR_VIDE },
  "Home-1c-calendrier-vide-tel.dc.html": { route: "/", jour: JOUR_VIDE },
  "Home-2-retour-ordi.dc.html": {
    route: "/",
    jour: JOUR_ACCUEIL,
    stockage: (page) => stockageBarre(page, "Home-2-retour-ordi.dc.html", JOUR_ACCUEIL),
  },
  "Home-2-retour-tel.dc.html": {
    route: "/",
    jour: JOUR_ACCUEIL,
    stockage: (page) => stockageRetour(page, "Home-2-menu-tel-retour.dc.html", JOUR_ACCUEIL),
  },
  "Home-3-rdv-ordi.dc.html": {
    route: "/",
    jour: JOUR_RDV,
    stockage: async (page) => ({
      ...(await stockageBarre(page, "Home-3-rdv-ordi.dc.html", JOUR_RDV)),
      clairiere_rendez_vous_v1: await rendezVous(page),
    }),
  },
  "Home-3-rdv-tel.dc.html": {
    route: "/",
    jour: JOUR_RDV,
    stockage: async (page) => ({
      ...(await stockageRetour(page, "Home-2-menu-tel-retour.dc.html", JOUR_RDV)),
      clairiere_rendez_vous_v1: await rendezVous(page),
    }),
  },
  "Home-4-recherche-ordi.dc.html": {
    route: "/",
    jour: JOUR_ACCUEIL,
    stockage: async (page) => stockageBarre(page, "Home-2-retour-ordi.dc.html", JOUR_ACCUEIL, (await recherche(page)).cites),
    geste: async (page) => {
      const { terme } = await recherche(page)
      await page.locator(".cq-ordi").getByRole("button", { name: "Rechercher dans vos questions" }).click()
      await page.locator(".cq-ordi").getByRole("searchbox").fill(terme)
      await sansFocus(page)
    },
  },
  "Home-4-recherche-tel.dc.html": {
    route: "/questions",
    jour: JOUR_ACCUEIL,
    stockage: async (page) => stockageBarre(page, "Home-2-retour-ordi.dc.html", JOUR_ACCUEIL, (await recherche(page)).cites),
    geste: async (page) => {
      await page.locator(".cq-tel").getByRole("searchbox").fill((await recherche(page)).terme)
      await sansFocus(page)
    },
  },
}
