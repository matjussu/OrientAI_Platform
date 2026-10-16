/**
 * Écran fixe au téléphone (ordre 2026-10-16-2115 ; retour de Matteo du 16/10, mobile n° 4 : « l'écran n'est pas fixe,
 * on scrolle un peu de droite à gauche sur les pages »). Deux causes mesurées le 16/10 sur main (2c18ffe) :
 *   1. un conteneur défilant plus large que l'écran : sous WebKit, .rdv-defile de Rendez-vous à 447 px de contenu pour
 *      372 visibles, par l'option la plus longue du sélecteur de conversation (titre de 52 caractères) ; Chromium 372 ;
 *   2. des champs sous 16 px (e-mail de Rendez-vous 15 px, prénom de Réglages 15,5 px) : Safari sur iPhone zoome la page
 *      au toucher d'un tel champ et garde le zoom d'une page à l'autre ; la page glisse alors de côté. Ce zoom ne se
 *      produit pas dans un navigateur sans écran : on garde la cause (la taille), pas l'effet.
 *
 * Contrôles, à 360 et 390 px, Chromium et WebKit, sur chaque page avec des données réelles et des titres longs, et menu
 * ouvert :
 *   A. le document ne déborde pas en largeur ;
 *   B. aucun conteneur dont le contenu peut défiler en largeur (overflow-x auto ou scroll) n'a un contenu plus large que
 *      lui, sauf ceux qui portent data-defile-horizontal (aucun aujourd'hui) ;
 *   C. tout champ de saisie visible (input texte, textarea, select) est à 16 px au moins.
 * Leviers (la garde doit rougir, sinon elle ne prouve rien) :
 *   VK_TEMOIN=deborde : un bloc de 600 px posé dans le premier conteneur défilable en largeur de chaque page qui en a
 *                       un (B rougit sur chacune) ;
 *   VK_TEMOIN=police  : les champs du téléphone ramenés à 15 px (C rougit).
 * Témoin de version : sur main (2c18ffe), B rougit sur Rendez-vous sous WebKit (835 px pour 342 à 360 px) et C sur
 * Rendez-vous et Réglages (10 échecs, 16/10).
 *
 *   BASE=http://localhost:4410 [NAVIGATEURS=chromium,webkit] [VK_TEMOIN=deborde|police] node verify/clairiere/ecran-fixe.verif.mjs
 */
import { launchPage, makeCheck, settle } from "/home/matteo_linux/projets/.claude/verify-kit/harness.mjs"

const BASE = process.env.BASE || "http://localhost:4410"
const NAVIGATEURS = (process.env.NAVIGATEURS || "chromium,webkit").split(",")
const TEMOIN = process.env.VK_TEMOIN ?? null
const LARGEURS = [360, 390]
const { check, done } = makeCheck()

// Titres longs : le pire cas mesuré venait d'un titre de conversation (sélecteur de Rendez-vous).
const t = new Date().toISOString()
const titres = [
  "Formations d'informatique et de numérique à Toulouse et dans toute l'Occitanie, publiques et privées",
  "Devenir kinésithérapeute après une première année de licence STAPS",
  "Prépa MPSI : mes chances",
]
const conversations = titres.map((title, i) => ({
  id: `c${i}`, title, createdAt: t, updatedAt: t,
  messages: [{ id: `m${i}a`, role: "user", content: title, createdAt: t }, { id: `m${i}b`, role: "assistant", content: "Réponse.", createdAt: t }],
}))
const items = [
  ["psup:1", "Licence Mathématiques, Parcours Intelligence Artificielle et Sciences des Données", "ICES - Institut Catholique de Vendée", "La Roche-sur-Yon", "licence"],
  ["psup:2", "BUT Informatique", "IUT de Toulouse", "Toulouse", "but"],
  ["psup:3", "Formation d'ingénieur Bac + 5 - bac général", "INSA Centre Val de Loire", "Saint-Martin-d'Hères", "ecole_ingenieur"],
].map(([id, nom, etablissement, commune, type]) => ({
  id, ajoute_le: "2026-10-16T10:00:00.000Z", maj_le: "2026-10-16T10:00:00.000Z",
  instantane: { nom, etablissement, commune, espace: "psup", type, type_libelle: type, domaine: "informatique", places: { valeur: 48, session: "2025" }, taux_acces: { valeur: 14, session: "2025" } },
}))
const STOCKAGE = {
  orientai_profile_v1: JSON.stringify({ version: 1, profile: { firstName: "Marie-Clémentine", audience: "lyceen" } }),
  orientai_history_v2: JSON.stringify({ version: 2, conversations }),
  orientai_possibilites_v1: JSON.stringify({ version: 1, items }),
}
const PAGES = ["/", "/conversation/c0", "/mes-possibilites", "/echeances", "/rendez-vous", "/reglages", "/questions", "/accessibilite"]

/** A, B, C dans la page ; rend les fautes nommées. */
function relever() {
  const fautes = { document: null, conteneurs: [], champs: [], conteneursVus: 0, champsVus: 0 }
  const de = document.documentElement
  if (de.scrollWidth > de.clientWidth + 0.5) fautes.document = `${de.scrollWidth} pour ${de.clientWidth}`
  const nom = (e) => `${e.localName}${e.id ? "#" + e.id : ""}.${String(e.className).split(" ").filter(Boolean).slice(0, 2).join(".")}`
  for (const e of document.querySelectorAll("body *")) {
    if (!e.getClientRects().length) continue
    const c = getComputedStyle(e)
    if (["auto", "scroll"].includes(c.overflowX)) {
      fautes.conteneursVus++
      if (!e.hasAttribute("data-defile-horizontal") && e.scrollWidth > e.clientWidth + 0.5) fautes.conteneurs.push(`${nom(e)} ${e.scrollWidth} pour ${e.clientWidth}`)
    }
    const champ = e.localName === "textarea" || e.localName === "select" || (e.localName === "input" && !["radio", "checkbox", "button", "submit", "range", "hidden"].includes(e.type))
    if (champ && c.visibility !== "hidden") {
      fautes.champsVus++
      const px = parseFloat(c.fontSize)
      if (px < 16) fautes.champs.push(`${nom(e)} ${e.getAttribute("aria-label") ?? ""} ${c.fontSize}`)
    }
  }
  return fautes
}

function saboter(temoin) {
  if (temoin === "police") {
    document.head.append(Object.assign(document.createElement("style"), { textContent: ".cq-tel input, .cq-tel textarea, .cq-tel select { font-size: 15px !important; }" }))
  }
  if (temoin === "deborde") {
    // Le premier conteneur que le contrôle B mesure (défilable en largeur), hors champs de saisie.
    const c = [...document.querySelectorAll(".cq-tel *")].find((e) => e.getClientRects().length && !["textarea", "input", "select"].includes(e.localName) && ["auto", "scroll"].includes(getComputedStyle(e).overflowX))
    if (c) {
      const bloc = document.createElement("div")
      bloc.style.cssText = "width:600px;height:10px;flex:none"
      c.append(bloc)
    }
    return Boolean(c)
  }
  return true
}

for (const navigateur of NAVIGATEURS) {
  for (const largeur of LARGEURS) {
    const s = await launchPage({ device: { width: largeur, height: 844 }, navigateur, hasTouch: true, initStorage: STOCKAGE })
    const p = s.page
    // Pas de moteur en local : la relecture des fiches sauvegardées répond « rien de neuf » (comme possibilites.verif.mjs),
    // l'instantané reste affiché.
    await p.route("**/api/v2/fiches**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ fiches: [], inconnus: [] }) }))
    // Résumé de Rendez-vous (Mistral en prod) : un résumé fixe, comme rendez-vous.verif.mjs, aucun appel sortant.
    await p.route("**/api/v1/summarize", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ summary: "Résumé de la conversation, assez long pour le schéma du relais.", model: "test", latency_ms: 1 }) }))
    const etats = [...PAGES.map((r) => ({ nom: r, route: r })), { nom: "/ menu ouvert", route: "/", menu: true }]
    let sondesVues = 0
    for (const e of etats) {
      await p.goto(BASE + e.route)
      if (e.route !== "/accessibilite") await p.waitForFunction(() => document.documentElement.dataset.coquille === "prete")
      await settle(p, { extraMs: 300 })
      if (e.menu) {
        await p.locator(".cq-tel").getByRole("button", { name: "Menu", exact: true }).click()
        await p.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => null))))
      }
      if (TEMOIN) {
        const pose = await p.evaluate(saboter, TEMOIN)
        if (!pose) continue
      }
      const f = await p.evaluate(relever)
      sondesVues += f.conteneursVus
      const lieu = `${navigateur} ${largeur} px ${e.nom}`
      check(f.document === null, `${lieu} : le document ne déborde pas en largeur${f.document ? ` (${f.document})` : ""}`)
      check(f.conteneurs.length === 0, `${lieu} : aucun conteneur ne défile en largeur (${f.conteneursVus} vus)${f.conteneurs.length ? " : " + f.conteneurs.join(" ; ") : ""}`)
      check(f.champs.length === 0, `${lieu} : champs à 16 px au moins (${f.champsVus} vus)${f.champs.length ? " : " + f.champs.join(" ; ") : ""}`)
    }
    // Garde contre une garde vide : la page a bien des conteneurs défilants et des champs à mesurer.
    check(sondesVues > 0, `${navigateur} ${largeur} px : conteneurs défilants vus (${sondesVues})`)
    check(s.consoleErrors.length === 0, `${navigateur} ${largeur} px : 0 erreur console${s.consoleErrors.length ? " : " + s.consoleErrors.slice(0, 2).join(" | ") : ""}`)
    await s.close()
  }
}
done()
