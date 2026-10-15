/**
 * États du site pour les écrans du lot 1 (convention par lot, lots.mjs). Même principe qu'etats.mjs (lot 0) : textes,
 * dates et compteurs lus dans l'artboard, jamais retapés.
 */
import { JOUR_ACCUEIL, lireArtboard, stockageRetour } from "./etats.mjs"

// 1.6 : JOUR_FICTIF_ECHEANCES de dates.ts (README de l'atelier l.148).
const JOUR_RDV = "2027-02-10T12:00:00+01:00"
// 1.3 « aucune date à venir » : aucun jour dans l'atelier. Choisi (pas mesuré) : après le dernier jalon de démo
// (2 juin 2027, donnees-atelier.json), seul cas où la frise est vide sans toucher dates.ts.
const JOUR_VIDE = "2027-06-15T12:00:00+02:00"

/** Barre latérale d'un écran ordinateur : prénom, titres par groupe, nombre de formations sauvegardées. */
async function stockageBarre(page, fichier, jour, messages = {}, garder = () => true) {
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
    return g.titres.filter(garder).map((titre) => {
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

/**
 * Flux du moteur qui reste ouvert (Claire réfléchit) : fetch du navigateur remplacé AVANT le chargement pour la route
 * du relais, qui rend les trames données puis ne se ferme jamais. Les autres requêtes passent.
 */
export async function fluxOuvert(page, trames) {
  await page.addInitScript((corps) => {
    const vrai = window.fetch.bind(window)
    window.fetch = (entree, init) => {
      const url = entree instanceof Request ? entree.url : String(entree)
      if (!url.includes("/api/v1/ask/stream")) return vrai(entree, init)
      const flux = new ReadableStream({
        start(c) {
          c.enqueue(new TextEncoder().encode(corps))
        },
      })
      return Promise.resolve(new Response(flux, { status: 200, headers: { "content-type": "text/event-stream" } }))
    }
  }, trames.map((t) => `data: ${JSON.stringify(t)}\n\n`).join(""))
}

/** 2.1 : question, conversations de la barre et étapes, lues dans l'artboard de l'attente. */
async function attente(page, fichier) {
  return lireArtboard(page, fichier, () => {
    const question = document.querySelector(".bulle-moi").textContent
    const etapes = [...document.querySelectorAll(".etapes .etape")].map((li) => {
      const t = li.querySelector(":scope > span:last-child")
      const fin = t.querySelector("small")?.textContent ?? null
      const texte = [...t.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim()
      return { texte, fin, cours: li.classList.contains("cours") }
    })
    return { question, etapes }
  })
}

const trameEtapes = (etapes) =>
  etapes.flatMap((e, i) => [
    { type: "etape", texte: e.texte.charAt(0).toLowerCase() + e.texte.slice(1), n: i + 1 },
    ...(e.cours ? [] : [{ type: "etape_fin", n: i + 1, trouve: null, erreur: null, texte: e.fin ?? "" }]),
  ])

async function poserQuestion(page, mise, question) {
  const champ = page.locator(mise).getByLabel("Votre question")
  await champ.fill(question)
  await page.locator(mise).getByRole("button", { name: "Envoyer" }).click()
  await page.waitForURL(/\/conversation\//)
  await page.locator(`${mise} .etape.cours`).waitFor()
  await page.evaluate(() => document.activeElement?.blur())
  // Éclosion et reflet tournent en boucle : en pause, pour que le gardien du défilement mesure deux fois les mêmes
  // boîtes (le soleil pulse en échelle). La capture coupe ensuite toutes les animations (exact.mjs).
  await page.evaluate(() => document.getAnimations().forEach((a) => a.pause()))
}

export const ETATS = {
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
  "Conv-1-attente-ordi.dc.html": {
    route: "/",
    defilants: [{ selecteur: ".cq-ordi .fil", position: "haut" }],
    jour: JOUR_ACCUEIL,
    stockage: async (page) => {
      const a = await attente(page, "Conv-1-attente-ordi.dc.html")
      await fluxOuvert(page, trameEtapes(a.etapes))
      // La barre de l'artboard moins la conversation en cours, que la question crée.
      return stockageBarre(page, "Conv-1-attente-ordi.dc.html", JOUR_ACCUEIL, {}, (titre) => titre !== "Licence, BUT ou INSA à Toulouse ?")
    },
    geste: async (page) => poserQuestion(page, ".cq-ordi", (await attente(page, "Conv-1-attente-ordi.dc.html")).question),
  },
  "Conv-1-attente-tel.dc.html": {
    route: "/",
    defilants: [{ selecteur: ".cq-tel .fil", position: "haut" }],
    jour: JOUR_ACCUEIL,
    stockage: async (page) => {
      const a = await attente(page, "Conv-1-attente-tel.dc.html")
      await fluxOuvert(page, trameEtapes(a.etapes))
      return stockageBarre(page, "Conv-1-attente-ordi.dc.html", JOUR_ACCUEIL, {}, (titre) => titre !== "Licence, BUT ou INSA à Toulouse ?")
    },
    geste: async (page) => poserQuestion(page, ".cq-tel", (await attente(page, "Conv-1-attente-tel.dc.html")).question),
  },
}
