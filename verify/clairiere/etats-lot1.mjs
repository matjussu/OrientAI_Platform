/**
 * États du site pour les écrans du lot 1 (convention par lot, lots.mjs). Même principe qu'etats.mjs (lot 0) : textes,
 * dates et compteurs lus dans l'artboard, jamais retapés.
 */
import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

import { finAnimations, JOUR_ACCUEIL, lireArtboard, stockageRetour } from "./etats.mjs"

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
  // Passage de l'accueil à la conversation (src/lib/clairiere/scene.ts) : l'écran au repos est celui d'après la
  // transition, animations finies ET noms retirés (React retire les siens, scene.ts celui de la bulle, après la fin des
  // animations). Mesures du 16/10 (2.1 téléphone) : pause prise avec des noms encore posés = 3 142 pixels au compte
  // strict, ou un cercle du symbole qui bouge de 0,0003 px entre les deux relevés du gardien (4 rouges sur 8).
  await page.waitForFunction(
    () =>
      !document.getAnimations().some((a) => a.effect?.pseudoElement?.startsWith("::view-transition")) &&
      // <html> garde le sien (« root », feuille du navigateur) : seuls les noms posés dans la page comptent.
      ![...document.body.querySelectorAll("*")].some((e) => getComputedStyle(e).viewTransitionName !== "none"),
  )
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
      // Chiffres reconnus à leur légende (2.3 et 4.1 : places, proposition ; 3.4 : places, candidats, proposition).
      const src = { id: "parcoursup_2025", libelle: "Parcoursup 2025 (MESR)", url: null }
      const CHAMPS = { places: ["places", "Places", "places"], candidats: ["candidats_ont_postule", "Candidats ayant postulé", ""], "ont reçu une proposition": ["taux_acces", "Taux d'accès", "pct"] }
      // « par an » : le coût de 2.3, que la trame ne porte pas (Q16) ; écarté nommément, toute autre légende inconnue échoue.
      const HORS_TRAME = ["par an"]
      const chiffres = [...c.querySelectorAll(".fait:not(.vide)")].filter((f) => !HORS_TRAME.includes(f.querySelector("span").textContent)).map((f) => {
        const legende = f.querySelector("span").textContent
        if (!(legende in CHAMPS)) throw new Error(`légende de chiffre inconnue : ${legende}`)
        const [champ, libelle, unite] = CHAMPS[legende]
        return { champ, libelle, session: "2025", valeur: Number(f.querySelector("strong").textContent.replace(/[^\d]/g, "")), unite, source: src }
      })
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

export const etatConversation = (fichierOrdi, fichier, mise) => ({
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

// ───────────────────────────── sous-lot 1c : cas sensibles, pannes, Signaler ─────────────────────────────

const VECTEURS = join(dirname(fileURLToPath(import.meta.url)), "../../docs/refonte-clairiere/contrats/vecteurs")
const vecteur = (fichier, id) => JSON.parse(readFileSync(join(VECTEURS, fichier), "utf8")).vecteurs.find((v) => v.id === id)

/**
 * Relais doublé : fetch du navigateur remplacé AVANT le chargement pour les routes données, les autres requêtes passent.
 * Chaque entrée : `sse` (trames, flux fermé après la dernière ; `ouvert` le laisse ouvert), `json` (+ `statut`), ou
 * `rejet` (échec réseau, TypeError comme un fetch coupé). Aucun appel ne part vers le moteur ni vers Mistral.
 */
export async function relaisDouble(page, table) {
  await page.addInitScript((t) => {
    const vrai = window.fetch.bind(window)
    window.fetch = (entree, init) => {
      const url = entree instanceof Request ? entree.url : String(entree)
      const e = t.find((x) => url.includes(x.motif))
      if (!e) return vrai(entree, init)
      if (e.rejet) return Promise.reject(new TypeError("Failed to fetch"))
      if (e.json) return Promise.resolve(new Response(JSON.stringify(e.json), { status: e.statut ?? 200, headers: { "content-type": "application/json" } }))
      const corps = e.sse.map((x) => `data: ${JSON.stringify(x)}\n\n`).join("")
      const signal = init?.signal
      const flux = new ReadableStream({
        start(c) {
          c.enqueue(new TextEncoder().encode(corps))
          if (!e.ouvert) c.close()
          // Arrêt de l'élève : le flux ouvert est coupé comme par le navigateur (AbortError).
          signal?.addEventListener("abort", () => c.error(new DOMException("Aborted", "AbortError")))
        },
      })
      return Promise.resolve(new Response(flux, { status: 200, headers: { "content-type": "text/event-stream" } }))
    }
  }, table)
}

/** Trame `done` du moteur M1, au format réel (OrientIA src/api/v2.py:515-520 ; vecteurs_sse_v2 V12), complétée. */
const trameDone = (champs) => ({ type: "done", latency_ms: 1200, conversation_id: CONV_ID, version: "v2l", secours: "aucun", court_circuit: false, aide: null, tour_id: "tour-atelier", ...champs })
const fluxReponse = (token, done, formations = null) => [
  { type: "sources", sources: [] },
  ...(formations ? [{ type: "formations", ...formations }] : []),
  { type: "token", content: token },
  trameDone(done),
]
const SOURCES_MD = "\n\nSources :\n"
/** Aide insérée comme le moteur (OrientIA src/v2/routeur.py, placer_aide) : en tête, ou avant « Sources : ». */
function placerAide(token, aide) {
  if (aide.position === "tete") return `${aide.texte}\n\n${token}`
  const i = token.lastIndexOf(SOURCES_MD)
  return i < 0 ? `${token}\n\n${aide.texte}` : `${token.slice(0, i)}\n\n${aide.texte}${token.slice(i)}`
}

/** Question posée depuis l'accueil, tour joué jusqu'au bout (repli des étapes, cascade), focus retiré. */
async function poserJusquAuBout(page, mise, question) {
  const champ = page.locator(mise).getByLabel("Votre question")
  await champ.fill(question)
  await page.locator(mise).getByRole("button", { name: "Envoyer" }).click()
  await page.waitForURL(/\/conversation\//)
  await page.locator(`${mise} .claire .actions-rep`).last().waitFor()
  await finAnimations(page)
  // La souris reste là où était « Envoyer » de l'accueil, au-dessus de la réponse : survol d'une carte (3.1, bordure
  // .appel:hover). Elle est rangée dans le coin, hors de tout élément actif.
  await page.mouse.move(0, 0)
  await page.evaluate(() => document.activeElement?.blur())
}

/** Écran d'un tour joué en direct depuis l'accueil (3.x, 4.1) : barre de l'artboard, relais doublé, question. */
const etatTour = ({ fichierOrdi, mise, defilant, tour }) => ({
  route: "/",
  jour: JOUR_ACCUEIL,
  defilants: [{ selecteur: `${mise} .fil`, position: defilant }],
  stockage: async (page) => {
    const t = await tour(page)
    await relaisDouble(page, [
      { motif: "/api/v1/ask/stream", sse: t.trames },
      // Titre du relais (Q17) : celui de l'en-tête de l'artboard. Une crise garde « Conversation » quoi qu'il rende.
      { motif: "/api/v1/titre", json: { titre: t.titreRelais } },
    ])
    return stockageBarre(page, fichierOrdi, JOUR_ACCUEIL, {}, (titre) => titre !== t.titreBarre)
  },
  geste: async (page) => poserJusquAuBout(page, mise, (await tour(page)).question),
})

const enTete = (page, fichier) => lireArtboard(page, fichier, () => ({ question: document.querySelector(".bulle-moi").textContent, titre: document.querySelector(".lecture-tete h2, .lecture h2")?.textContent }))

/** 3.1 Crise : trame du vecteur C1-01 (moteur M1), question de l'artboard ; le relais propose un titre, jamais affiché. */
const tourCrise = async (page) => {
  const v = vecteur("C1-crise.json", "C1-01")
  const { question } = await enTete(page, "Cas-1-crise-ordi.dc.html")
  return { question, titreBarre: "Conversation", titreRelais: "Envie de mourir", trames: fluxReponse(v.trame.token, v.trame.done) }
}
/** 3.5 Hors sujet : trame du vecteur C1-02 (texte HORS_SUJET du moteur). */
const tourHorsSujet = async (page) => {
  const v = vecteur("C1-crise.json", "C1-02")
  const { question, titre } = await enTete(page, "Cas-5-hors-sujet-ordi.dc.html")
  return { question, titreBarre: titre, titreRelais: titre, trames: fluxReponse(v.trame.token, v.trame.done) }
}
/** 3.2 à 3.4 : réponse de l'artboard, aide du vecteur (C2-01 fort en tête, C2-02 léger à la fin, C2-03 doux). */
const tourAide = (fichierOrdi, idAide) => async (page) => {
  const r = await reponseArtboard(page, fichierOrdi)
  const aide = vecteur("C2-aide.json", idAide).trame.done.aide
  return {
    question: r.question,
    titreBarre: r.titre,
    titreRelais: r.titre,
    trames: fluxReponse(placerAide(r.token, aide), { aide, verification: r.verification }, r.formations),
  }
}
/**
 * 4.1 Réponse de secours (`done.secours = fiches`) : texte au format du moteur (pipeline._secours : SECOURS_TETE, une
 * fiche par carte avec ses chiffres, SECOURS_FIN), phrases lues dans l'artboard ; pas de « Sources : » (le moteur n'en
 * écrit pas) ; cartes par la trame `formations`.
 */
const tourSecours = async (page) => {
  const r = await reponseArtboard(page, "Pan-1-reponse-incomplete-ordi.dc.html")
  const p = await lireArtboard(page, "Pan-1-reponse-incomplete-ordi.dc.html", () => [...document.querySelectorAll(".claire > p.essentiel, .claire > p.texte")].map((x) => x.textContent))
  const [tete, suite, fin] = p
  const fiches = r.formations.blocs[0].formations.flatMap((f) => [`- **${f.nom}, ${f.etablissement}, ${f.commune}**`, ...f.chiffres.map((c) => `  - ${c.libelle} (${c.session}) : ${c.valeur}${c.unite === "pct" ? " %" : ` ${c.unite}`}`)])
  const token = [`${tete} ${suite}`, "", ...fiches, "", fin].join("\n")
  const formations = { ...r.formations, blocs: r.formations.blocs.map((b) => ({ ...b, forme: "fiche" })) }
  return { question: r.question, titreBarre: r.titre, titreRelais: r.titre, trames: fluxReponse(token, { secours: "fiches", verification: r.verification }, formations) }
}

/**
 * 4.2 à 4.4 : premier tour enregistré (celui de l'artboard), deuxième question posée dans la conversation et tour en
 * panne : réseau coupé (4.2), trame `error` du moteur (4.3, ORIENTIA_TIMEOUT, OrientIA src/api/v2.py:475), arrêt de
 * l'élève (4.4, flux ouvert puis Arrêter).
 */
const PANNES = {
  reseau: [{ motif: "/api/v1/ask/stream", rejet: true }],
  indisponible: [{ motif: "/api/v1/ask/stream", sse: [{ type: "error", error: "Délai dépassé.", code: "ORIENTIA_TIMEOUT", request_id: "req-atelier" }] }],
  arretee: [{ motif: "/api/v1/ask/stream", sse: [], ouvert: true }],
}
const etatPanne = (fichierOrdi, fichier, mise, genre, defilant) => ({
  route: `/conversation/${CONV_ID}`,
  jour: JOUR_ACCUEIL,
  defilants: [{ selecteur: `${mise} .fil`, position: defilant }],
  stockage: async (page) => {
    await relaisDouble(page, PANNES[genre])
    return stockageConversation(page, fichierOrdi, fichier)
  },
  geste: async (page) => {
    const deuxieme = await lireArtboard(page, fichier, () => [...document.querySelectorAll(".bulle-moi")].at(-1).textContent)
    await page.locator(`${mise} .claire`).first().waitFor()
    await page.locator(mise).getByLabel("Votre question").fill(deuxieme)
    await page.locator(mise).getByRole("button", { name: "Envoyer" }).click()
    if (genre === "arretee") await page.locator(mise).getByRole("button", { name: /Arrêter/ }).click()
    await page.locator(`${mise} .panne`).waitFor()
    await finAnimations(page)
    await page.mouse.move(0, 0)
    await page.evaluate(() => document.activeElement?.blur())
  },
})

/** 4.5, 4.6 : réponse enregistrée (tour M1, donc drapeau), drapeau touché ; 4.6 envoie et le relais rend 201. */
const etatSignaler = (fichierOrdi, fichier, mise, envoyer, defilant) => ({
  route: `/conversation/${CONV_ID}`,
  jour: JOUR_ACCUEIL,
  defilants: [{ selecteur: `${mise} .fil`, position: defilant }],
  stockage: async (page) => {
    if (envoyer) await relaisDouble(page, [{ motif: "/api/v1/signalements", json: { id: "signalement-atelier" }, statut: 201 }])
    return stockageConversation(page, fichierOrdi, fichier)
  },
  geste: async (page) => {
    await page.locator(`${mise} .claire`).first().waitFor()
    await page.locator(mise).getByRole("button", { name: "Signaler une erreur" }).click()
    const fenetre = page.getByRole("dialog", { name: "Signaler un problème" })
    await fenetre.waitFor()
    if (envoyer) {
      await fenetre.getByRole("button", { name: "Envoyer" }).click()
      await page.locator(`${mise} .toast`).waitFor()
    }
    await finAnimations(page)
    await page.mouse.move(0, 0)
    await page.evaluate(() => document.activeElement?.blur())
  },
})

const ETATS_1C = {
  "Cas-1-crise-ordi.dc.html": etatTour({ fichierOrdi: "Cas-1-crise-ordi.dc.html", mise: ".cq-ordi", defilant: "haut", tour: tourCrise }),
  "Cas-1-crise-tel.dc.html": etatTour({ fichierOrdi: "Cas-1-crise-ordi.dc.html", mise: ".cq-tel", defilant: "haut", tour: tourCrise }),
  "Cas-2-aide-fort-ordi.dc.html": etatTour({ fichierOrdi: "Cas-2-aide-fort-ordi.dc.html", mise: ".cq-ordi", defilant: "haut", tour: tourAide("Cas-2-aide-fort-ordi.dc.html", "C2-01") }),
  "Cas-2-aide-fort-tel.dc.html": etatTour({ fichierOrdi: "Cas-2-aide-fort-ordi.dc.html", mise: ".cq-tel", defilant: "haut", tour: tourAide("Cas-2-aide-fort-ordi.dc.html", "C2-01") }),
  "Cas-3-aide-leger-ordi.dc.html": etatTour({ fichierOrdi: "Cas-3-aide-leger-ordi.dc.html", mise: ".cq-ordi", defilant: "bas", tour: tourAide("Cas-3-aide-leger-ordi.dc.html", "C2-02") }),
  "Cas-3-aide-leger-tel.dc.html": etatTour({ fichierOrdi: "Cas-3-aide-leger-ordi.dc.html", mise: ".cq-tel", defilant: "bas", tour: tourAide("Cas-3-aide-leger-ordi.dc.html", "C2-02") }),
  "Cas-4-phrase-douce-ordi.dc.html": etatTour({ fichierOrdi: "Cas-4-phrase-douce-ordi.dc.html", mise: ".cq-ordi", defilant: "bas", tour: tourAide("Cas-4-phrase-douce-ordi.dc.html", "C2-03") }),
  "Cas-4-phrase-douce-tel.dc.html": etatTour({ fichierOrdi: "Cas-4-phrase-douce-ordi.dc.html", mise: ".cq-tel", defilant: "bas", tour: tourAide("Cas-4-phrase-douce-ordi.dc.html", "C2-03") }),
  "Cas-5-hors-sujet-ordi.dc.html": etatTour({ fichierOrdi: "Cas-5-hors-sujet-ordi.dc.html", mise: ".cq-ordi", defilant: "haut", tour: tourHorsSujet }),
  "Cas-5-hors-sujet-tel.dc.html": etatTour({ fichierOrdi: "Cas-5-hors-sujet-ordi.dc.html", mise: ".cq-tel", defilant: "haut", tour: tourHorsSujet }),
  "Pan-1-reponse-incomplete-ordi.dc.html": etatTour({ fichierOrdi: "Pan-1-reponse-incomplete-ordi.dc.html", mise: ".cq-ordi", defilant: "haut", tour: tourSecours }),
  "Pan-1-reponse-incomplete-tel.dc.html": etatTour({ fichierOrdi: "Pan-1-reponse-incomplete-ordi.dc.html", mise: ".cq-tel", defilant: "haut", tour: tourSecours }),
  "Pan-2-connexion-perdue-ordi.dc.html": etatPanne("Pan-2-connexion-perdue-ordi.dc.html", "Pan-2-connexion-perdue-ordi.dc.html", ".cq-ordi", "reseau", "haut"),
  "Pan-2-connexion-perdue-tel.dc.html": etatPanne("Pan-2-connexion-perdue-ordi.dc.html", "Pan-2-connexion-perdue-tel.dc.html", ".cq-tel", "reseau", "bas"),
  "Pan-3-claire-indisponible-ordi.dc.html": etatPanne("Pan-3-claire-indisponible-ordi.dc.html", "Pan-3-claire-indisponible-ordi.dc.html", ".cq-ordi", "indisponible", "haut"),
  "Pan-3-claire-indisponible-tel.dc.html": etatPanne("Pan-3-claire-indisponible-ordi.dc.html", "Pan-3-claire-indisponible-tel.dc.html", ".cq-tel", "indisponible", "bas"),
  "Pan-4-reponse-arretee-ordi.dc.html": etatPanne("Pan-4-reponse-arretee-ordi.dc.html", "Pan-4-reponse-arretee-ordi.dc.html", ".cq-ordi", "arretee", "haut"),
  "Pan-4-reponse-arretee-tel.dc.html": etatPanne("Pan-4-reponse-arretee-ordi.dc.html", "Pan-4-reponse-arretee-tel.dc.html", ".cq-tel", "arretee", "bas"),
  "Pan-5-signaler-ordi.dc.html": etatSignaler("Pan-5-signaler-ordi.dc.html", "Pan-5-signaler-ordi.dc.html", ".cq-ordi", false, "haut"),
  "Pan-5-signaler-tel.dc.html": etatSignaler("Pan-5-signaler-ordi.dc.html", "Pan-5-signaler-tel.dc.html", ".cq-tel", false, "haut"),
  "Pan-6-signale-ordi.dc.html": etatSignaler("Pan-6-signale-ordi.dc.html", "Pan-6-signale-ordi.dc.html", ".cq-ordi", true, "haut"),
  "Pan-6-signale-tel.dc.html": etatSignaler("Pan-6-signale-ordi.dc.html", "Pan-6-signale-tel.dc.html", ".cq-tel", true, "bas"),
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
  ...ETATS_1C,
}
