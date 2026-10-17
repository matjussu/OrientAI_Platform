/**
 * États du site pour les écrans du lot 2 (convention par lot, lots.mjs) : Mes possibilités, 5.1 à 5.3.
 *
 * Rien n'est retapé : la barre latérale (prénom, historique, nombre de formations sauvegardées) ET les formations de la
 * frise (nom, établissement et commune, chiffres, type par la classe de la barre, domaine du couloir) sont lues dans
 * l'artboard d'ordinateur de l'écran ; le téléphone reçoit les mêmes données que son ordinateur.
 *
 * Défilement : la page défile nativement ; l'état déclare son conteneur (defilement.mjs) et l'écran est déclaré
 * « tramage du conteneur défilant » dans ecarts-acceptes-lot2.json (accord Jarvis 15/10 18h48, comme le lot 3).
 */
import { mkdtempSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { tmpdir } from "node:os"

import { finAnimations } from "./etats.mjs"
import { etatConversation } from "./etats-lot1.mjs"
import { construirePage } from "./references.mjs"

const JOUR = "2027-02-10T12:00:00+01:00"
const tmp = mkdtempSync(join(tmpdir(), "clairiere-etat-lot2-"))

// Classe de la barre de l'atelier vers le type de la base ; le libellé d'école donne 5 ans (lib/panneau/durees.ts).
const TYPE_DE_CLASSE = {
  licence: { type: "licence", type_libelle: "Licence" },
  but: { type: "but", type_libelle: "BUT (bachelor universitaire de technologie)" },
  ecole: { type: "ecole_ingenieur", type_libelle: "Formation d'ingénieur Bac + 5 - recrutement post-bac (bac + 5)" },
}
// Couloir de l'atelier vers le domaine de la base (lib/panneau/domaines.ts, domaineAffiche).
const DOMAINE_DE_COULOIR = { INFORMATIQUE: "informatique" }

async function lireAtelier(page, fichier) {
  const p = await page.context().newPage()
  try {
    await p.goto(construirePage(fichier, tmp).url)
    return await p.evaluate(() => {
      const nav = document.querySelector("nav.side")
      const groupes = []
      for (const li of nav.querySelectorAll(".hist > li")) {
        if (li.classList.contains("hist-groupe")) groupes.push({ libelle: li.textContent.trim(), titres: [] })
        else groupes.at(-1).titres.push(li.textContent.trim())
      }
      const compte = nav.querySelector(".compte")
      const couloir = document.querySelector(".frise-dom")?.textContent ?? null
      const barres = [...document.querySelectorAll(".frise-p .barre")].map((b) => ({
        classes: [...b.classList].filter((c) => c !== "barre"),
        textes: [...b.children].map((e) => e.textContent),
      }))
      return { prenom: nav.querySelector(".carte-compte b").textContent, groupes, sauvegardees: compte ? Number(compte.textContent) : 0, couloir, barres }
    })
  } finally {
    await p.close()
  }
}

const AGE_JOURS = { "AUJOURD'HUI": 0, "CETTE SEMAINE": 2, "PLUS ANCIEN": 10 }

/** « 294 places · 45 % ont reçu une proposition » -> places et taux ; « Pas de chiffres Parcoursup ici » -> rien. */
function lireChiffres(texte) {
  const places = /^(\d+) places/.exec(texte)
  const taux = /(\d+) % ont reçu une proposition/.exec(texte)
  if (!places && !taux && texte !== "Pas de chiffres Parcoursup ici") throw new Error(`chiffres illisibles : ${texte}`)
  return {
    places: places ? { valeur: Number(places[1]), session: "2025" } : null,
    taux_acces: taux ? { valeur: Number(taux[1]), session: "2025" } : null,
  }
}

async function stockage(page, fichierOrdi) {
  const a = await lireAtelier(page, fichierOrdi)
  if (!a.groupes.length) throw new Error(`lecture de ${fichierOrdi} incomplète`)
  if (a.barres.length !== a.sauvegardees) throw new Error(`${fichierOrdi} : ${a.barres.length} barres, compteur ${a.sauvegardees}`)
  const jour = new Date(JOUR).getTime()
  let n = 0
  const conversations = a.groupes.flatMap((g) => {
    if (!(g.libelle in AGE_JOURS)) throw new Error(`groupe inconnu : ${g.libelle}`)
    return g.titres.map((titre) => {
      const t = new Date(jour - AGE_JOURS[g.libelle] * 86_400_000 - n * 60_000).toISOString()
      return { id: `atelier-${n++}`, title: titre, messages: [], createdAt: t, updatedAt: t }
    })
  })
  const domaine = a.barres.length ? DOMAINE_DE_COULOIR[a.couloir] : null
  if (a.barres.length && !domaine) throw new Error(`couloir inconnu : ${a.couloir}`)
  const items = a.barres.map((b, i) => {
    const classe = b.classes.find((c) => c in TYPE_DE_CLASSE)
    if (!classe || b.classes.length !== 1) throw new Error(`classe de barre inconnue : ${b.classes}`)
    const [nom, lieu, chiffres] = b.textes
    const k = lieu.lastIndexOf(", ")
    return {
      id: `psup:atelier-${i}`,
      ajoute_le: "2027-02-08T10:00:00.000Z",
      maj_le: "2027-02-08T10:00:00.000Z",
      instantane: { nom, etablissement: lieu.slice(0, k), commune: lieu.slice(k + 2), espace: "psup", ...TYPE_DE_CLASSE[classe], domaine, ...lireChiffres(chiffres) },
    }
  })
  return {
    orientai_profile_v1: { version: 1, profile: { firstName: a.prenom, audience: "lyceen" } },
    orientai_history_v2: { version: 2, conversations },
    orientai_possibilites_v1: { version: 1, items },
  }
}

const vue = (ordi) => (ordi ? ".cq-ordi" : ".cq-tel")

function etat({ ordi, source, pret }) {
  const d = `${vue(ordi)} .poss-defile`
  return {
    route: "/mes-possibilites",
    jour: JOUR,
    stockage: (page) => stockage(page, source),
    geste: async (page) => {
      await page.locator(`${d} ${pret}`).first().waitFor()
      const depasse = await page.$eval(d, (el) => ((el.scrollTop = 0), el.scrollHeight > el.clientHeight))
      if (!depasse) await page.locator(`${d} ~ [data-fondu]`).first().waitFor({ state: "detached" })
    },
    defilants: [{ selecteur: d, position: "haut" }],
  }
}

export const ETATS = {
  "Pos-1-parcours-ordi.dc.html": etat({ ordi: true, source: "Pos-1-parcours-ordi.dc.html", pret: ".frise-p" }),
  "Pos-1-parcours-tel.dc.html": etat({ ordi: false, source: "Pos-1-parcours-ordi.dc.html", pret: ".ligne-p" }),
  "Pos-2-vide-ordi.dc.html": etat({ ordi: true, source: "Pos-2-vide-ordi.dc.html", pret: ".vide-p" }),
  "Pos-2-vide-tel.dc.html": etat({ ordi: false, source: "Pos-2-vide-ordi.dc.html", pret: ".vide-p" }),
  "Pos-3-une-ordi.dc.html": etat({ ordi: true, source: "Pos-3-une-ordi.dc.html", pret: ".astuce" }),
  "Pos-3-une-tel.dc.html": etat({ ordi: false, source: "Pos-3-une-ordi.dc.html", pret: ".astuce" }),
}

// ───────────────────────────── 2.4 Fiche formation (contrat C5) ─────────────────────────────

// La fiche de la route est celle du contrat lui-même (vecteur C5-V1, psup:4188, base de prod), jamais retapée ; seuls le
// nom et l'établissement viennent de l'atelier, comme les cartes au lot 1 (l'atelier abrège les noms de la base).
const C5 = JSON.parse(readFileSync(new URL("../../docs/refonte-clairiere/contrats/vecteurs/C5-fiche.json", import.meta.url), "utf8"))
// Levier VK_FICHE=<vecteur> (témoin) : une autre fiche du contrat, C5-R1 (moteur sans C5) par exemple ; la comparaison
// de 2.4 doit rougir, sinon elle ne voit pas les blocs de C5.
const ficheV1 = C5.vecteurs.find((v) => v.id === (process.env.VK_FICHE || "C5-V1")).fiche

async function lireFicheAtelier(page, fichier) {
  const p = await page.context().newPage()
  try {
    await p.goto(construirePage(fichier, tmp).url)
    return await p.evaluate(() => ({
      nom: document.querySelector(".fiche h3").textContent,
      etablissement: document.querySelector(".fiche .lieu-f").textContent,
      cartes: [...document.querySelectorAll(".cartes-f .carte-f h4")].map((h) => h.textContent),
    }))
  } finally {
    await p.close()
  }
}

/** Route des fiches doublée : la carte dont le nom est celui de la fiche reçoit la fiche de C5-V1 ; les autres sont inconnues. */
async function doublerRoute(page, fichier) {
  const a = await lireFicheAtelier(page, fichier)
  const rang = a.cartes.indexOf(a.nom)
  if (rang < 0) throw new Error(`${fichier} : aucune carte « ${a.nom} »`)
  const id = `psup:carte-${rang}`
  await page.route("**/api/v2/fiches**", (r) => {
    const ids = new URL(r.request().url()).searchParams.get("ids").split(",")
    const fiches = ids.includes(id) ? [{ ...ficheV1, id, nom: a.nom, etablissement: a.etablissement }] : []
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ fiches, inconnus: ids.filter((x) => x !== id) }) })
  })
  return a.nom
}

function etatFiche({ ordi, fichier }) {
  const mise = vue(ordi)
  const base = etatConversation("Conv-3-formations-ordi.dc.html", fichier, mise)
  let nom
  return {
    ...base,
    // Corps de la fiche : défile en prod (lot2.css), figé en haut pour la comparaison comme le fil.
    defilants: [...base.defilants, { selecteur: `${mise} .fiche .fiche-corps2`, position: "haut" }],
    stockage: async (page) => {
      nom = await doublerRoute(page, fichier)
      return base.stockage(page)
    },
    geste: async (page) => {
      await base.geste(page)
      await page.locator(`${mise} .cartes-f .carte-f a`, { hasText: nom }).first().click()
      await page.locator(`${mise} .fiche .f-acces`).waitFor()
      // Ordinateur : la fiche replie la barre (HoteFiche), en largeur animée depuis l'étape 2b-a : fin du mouvement.
      await page.waitForSelector("html:not([data-scene-barre])", { state: "attached" })
      await page.evaluate(() => document.activeElement?.blur())
      // Ordinateur : entrée de la fiche et graphiques qui se remplissent (fiche-ouverture.css, 670 ms pour l'anneau) ;
      // sans cette attente, les barres montaient encore pendant les relevés du gardien (2.4 rouge le 17/10).
      await finAnimations(page)
    },
  }
}

ETATS["Conv-5-fiche-ordi.dc.html"] = etatFiche({ ordi: true, fichier: "Conv-5-fiche-ordi.dc.html" })

// Téléphone : la feuille du bas est posée dans .cq-tel, hors de la page qui recule (HoteFiche) ; même geste.
ETATS["Conv-5-fiche-tel.dc.html"] = etatFiche({ ordi: false, fichier: "Conv-5-fiche-tel.dc.html" })
