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

async function poserQuestion(page, mise, { question, etapes }) {
  const champ = page.locator(mise).getByLabel("Votre question")
  await champ.fill(question)
  await page.locator(mise).getByRole("button", { name: "Envoyer" }).click()
  await page.waitForURL(/\/conversation\//)
  // Toutes les étapes de l'artboard, dans leur état final : attendre la seule première « en cours » laissait le reste
  // du flux arriver pendant la mesure du gardien (rouge intermittent du 15/10 : étape 1 passée de « en cours » à
  // « faite » entre ses deux relevés, 2 rouges sur 8 passages complets).
  await page.waitForFunction(
    ([m, attendu]) => [...document.querySelectorAll(`${m} .etape`)].map((li) => li.classList.contains("cours")).join() === attendu,
    [mise, etapes.map((e) => e.cours).join()],
  )
  await page.evaluate(() => document.activeElement?.blur())
  // Éclosion et reflet tournent en boucle : en pause, pour que le gardien du défilement mesure deux fois les mêmes
  // boîtes (le soleil pulse en échelle). La capture coupe ensuite toutes les animations (exact.mjs).
  await page.evaluate(() => document.getAnimations().forEach((a) => a.pause()))
}

/**
 * Réponse lue dans un artboard de conversation (2.2, 2.3, 6.x), remise sous la forme que produit le moteur : texte
 * Markdown (premier paragraphe, intertitres en gras, puces, « Sources : »), trame `formations` (cartes de 2.3), `done`
 * (badge et panneau Vérifié). Les exposants de l'atelier ne sont pas dans le texte (le moteur n'en écrit pas, Q15) ;
 * le coût, « Non sélective » et « Prépa intégrée » ne sont pas dans la trame (Q16).
 */
async function reponseArtboard(page, fichier) {
  return lireArtboard(page, fichier, () => {
    const md = (el) => {
      const c = el.cloneNode(true)
      c.querySelectorAll("sup.src").forEach((x) => x.remove())
      c.querySelectorAll("b, strong").forEach((x) => x.replaceWith(`**${x.textContent}**`))
      return c.textContent.replace(/\s+/g, " ").trim()
    }
    const claire = document.querySelector(".claire")
    const blocs = []
    for (const el of claire.children) {
      if (el.matches("p.essentiel, p.texte")) blocs.push(md(el))
      else if (el.matches("p.inter")) blocs.push(`**${el.textContent.trim()}**`)
      else if (el.matches("ul.liste")) blocs.push([...el.children].map((li) => `- ${md(li)}`).join("\n"))
    }
    const sources = [...claire.querySelectorAll(".sources-ligne .pastille")].map((a, i) => {
      const nom = [...a.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim()
      return `- ${nom} : « Page officielle ${i + 1} », https://example.invalid/source-${i + 1} (relevé le 2026-09-27)`
    })
    const token = blocs.join("\n\n") + (sources.length ? `\n\nSources :\n${sources.join("\n")}` : "")
    const badge = claire.querySelector(".verifie")?.textContent.trim() ?? ""
    const nb = Number(badge.match(/\d+/)?.[0] ?? 0)
    const panneau = claire.querySelector(".verif-panneau")
    const lignes = (titre) => {
      const t = [...(panneau?.querySelectorAll(".verif-titre") ?? [])].find((p) => p.textContent === titre)
      return t ? [...t.nextElementSibling.querySelectorAll(".verif-ligne")].map((l) => ({ b: l.querySelector("b").textContent, small: l.querySelector("small").textContent, lien: l.tagName === "A" })) : []
    }
    const fiches = [...lignes("FICHES LUES"), ...lignes("FICHE LUE")]
    const pages = [...lignes("PAGES OFFICIELLES"), ...lignes("PAGE OFFICIELLE")]
    const vides = lignes("CHERCHÉ SANS RÉSULTAT")
    const resume = panneau?.querySelector(".verif-resume span")?.textContent ?? ""
    const verification = {
      etapes: [],
      chiffres_verifies: Number(resume.match(/^\d+/)?.[0] ?? 0),
      fiches: badge.includes("fiche") ? nb : 0,
      pages_procedure: badge.includes("source") ? nb : pages.length,
      // Le moteur n'ouvre d'office que pour une absence (forme.verification, `ouvrir`) ; 6.1 s'ouvre au clic (geste).
      ouvrir: vides.length > 0,
      ...(panneau
        ? {
            fiches_lues: fiches.map((l, i) => {
              const [formation, commune, session] = l.small.split(" · ")
              return { id: `psup:atelier-${i}`, etablissement: l.b, formation, commune, session }
            }),
            pages: pages.map((l, i) => ({ provenance: l.b, titre: l.small, lien: l.lien ? `https://example.invalid/page-${i + 1}` : null })),
            recherches_vides: vides.map((l) => ({ outil: "chercher_formations", filtres: {}, libelle: l.b, note: l.small })),
          }
        : {}),
    }
    const cartes = [...claire.querySelectorAll(".cartes-f .carte-f")].map((c, i) => {
      const lieu = c.querySelector(".lieu").textContent
      const k = lieu.lastIndexOf(", ")
      const etiqs = [...c.querySelectorAll(".etiq")].map((e) => e.textContent)
      const TYPES = { Licence: ["licence", "Licence"], BUT: ["but", "BUT (bachelor universitaire de technologie)"], "École d'ingénieurs": ["ecole_ingenieur", "Formation d'ingénieur, recrutement post-bac (bac + 5)"] }
      const [type, type_libelle] = TYPES[etiqs[0]] ?? [null, null]
      const faits = [...c.querySelectorAll(".fait:not(.vide)")].map((f) => f.querySelector("strong").textContent)
      const src = { id: "parcoursup_2025", libelle: "Parcoursup 2025 (MESR)", url: null }
      const chiffres = []
      if (faits[0]) chiffres.push({ champ: "places", libelle: "Places", session: "2025", valeur: Number(faits[0]), unite: "places", source: src })
      if (faits[1]) chiffres.push({ champ: "taux_acces", libelle: "Taux d'accès", session: "2025", valeur: Number(faits[1].replace(/[^\d]/g, "")), unite: "pct", source: src })
      return {
        f: { id: `psup:carte-${i}`, espace: "psup", nom: c.querySelector("h4").textContent, specialite: null, etablissement: lieu.slice(0, k), commune: lieu.slice(k + 2), apprentissage: false, lien: null, type, type_libelle, domaine: null, chiffres },
        garde: c.querySelector(".garder").getAttribute("aria-pressed") === "true",
      }
    })
    return {
      question: document.querySelector(".bulle-moi").textContent,
      titre: document.querySelector(".lecture-tete h2, .lecture h2")?.textContent,
      token,
      verification,
      formations: cartes.length ? { blocs: [{ plateforme: "parcoursup", forme: "liste", groupe_par_etablissement: false, formations: cartes.map((x) => x.f) }], tableaux_remplaces: [] } : null,
      gardes: cartes.filter((x) => x.garde).map((x) => x.f),
    }
  })
}

const CONV_ID = "atelier-conversation"

/** Barre de l'artboard + la conversation de l'écran (titre, question, réponse) ; formations gardées. */
async function stockageConversation(page, fichierOrdi, fichier) {
  // Contenu lu dans l'artboard ordinateur : celui du téléphone peut être tronqué (2.3 téléphone : 3 cartes dans le DOM
  // pour « 4 formations » annoncées). La mise en page, elle, est celle de l'écran comparé.
  const r = await reponseArtboard(page, fichierOrdi)
  const base = await stockageBarre(page, fichierOrdi, JOUR_ACCUEIL, {}, (t) => t !== r.titre)
  const t = new Date(new Date(JOUR_ACCUEIL).getTime() + 60_000).toISOString()
  const conversation = {
    id: CONV_ID,
    title: r.titre,
    createdAt: t,
    updatedAt: t,
    messages: [
      { id: "q", role: "user", content: r.question, createdAt: t },
      {
        id: "r",
        role: "assistant",
        content: r.token,
        createdAt: t,
        verification: r.verification,
        ...(r.formations ? { formations: r.formations } : {}),
        clairiere: { court_circuit: false, secours: "aucun", aide: null, tour_id: "tour-atelier" },
      },
    ],
  }
  const historique = base.orientai_history_v2 ?? { version: 2, conversations: [] }
  historique.conversations = [conversation, ...historique.conversations]
  const possibilites = base.orientai_possibilites_v1 ?? { version: 1, items: [] }
  // Les formations gardées de la carte prennent les premières places du compte de la barre (il reste celui de l'atelier).
  const gardes = r.gardes.map((f) => ({ id: f.id, ajoute_le: t, maj_le: t, instantane: { nom: f.nom, espace: "psup" } }))
  possibilites.items = [...gardes, ...possibilites.items.slice(gardes.length)]
  return { ...base, orientai_history_v2: historique, ...(possibilites.items.length ? { orientai_possibilites_v1: possibilites } : {}) }
}

const etatConversation = (fichierOrdi, fichier, mise) => ({
  route: `/conversation/${CONV_ID}`,
  jour: JOUR_ACCUEIL,
  defilants: [{ selecteur: `${mise} .fil`, position: "haut" }],
  stockage: (page) => stockageConversation(page, fichierOrdi, fichier),
  geste: async (page) => {
    await page.locator(`${mise} .claire`).first().waitFor()
    const ouvert = await lireArtboard(page, fichier, () => document.querySelector(".verifie")?.getAttribute("aria-expanded") === "true")
    const badge = page.locator(`${mise} .verifie`)
    if (ouvert && (await badge.getAttribute("aria-expanded")) !== "true") await badge.click()
    await page.evaluate(() => document.activeElement?.blur())
  },
})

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
    geste: async (page) => poserQuestion(page, ".cq-ordi", await attente(page, "Conv-1-attente-ordi.dc.html")),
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
    geste: async (page) => poserQuestion(page, ".cq-tel", await attente(page, "Conv-1-attente-tel.dc.html")),
  },
  "Conv-2C-reponse-ordi.dc.html": etatConversation("Conv-2C-reponse-ordi.dc.html", "Conv-2C-reponse-ordi.dc.html", ".cq-ordi"),
  "Conv-2C-reponse-tel.dc.html": etatConversation("Conv-2C-reponse-ordi.dc.html", "Conv-2C-reponse-tel.dc.html", ".cq-tel"),
  "Conv-3-formations-ordi.dc.html": etatConversation("Conv-3-formations-ordi.dc.html", "Conv-3-formations-ordi.dc.html", ".cq-ordi"),
  "Conv-3-formations-tel.dc.html": etatConversation("Conv-3-formations-ordi.dc.html", "Conv-3-formations-tel.dc.html", ".cq-tel"),
  "Ver-1-ouvert-ordi.dc.html": etatConversation("Ver-1-ouvert-ordi.dc.html", "Ver-1-ouvert-ordi.dc.html", ".cq-ordi"),
  "Ver-1-ouvert-tel.dc.html": etatConversation("Ver-1-ouvert-ordi.dc.html", "Ver-1-ouvert-tel.dc.html", ".cq-tel"),
  "Ver-2-absence-ordi.dc.html": etatConversation("Ver-2-absence-ordi.dc.html", "Ver-2-absence-ordi.dc.html", ".cq-ordi"),
  "Ver-2-absence-tel.dc.html": etatConversation("Ver-2-absence-ordi.dc.html", "Ver-2-absence-tel.dc.html", ".cq-tel"),
}
