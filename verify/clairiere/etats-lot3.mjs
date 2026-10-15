/**
 * États du site pour les écrans du lot 3 (convention par lot, lots.mjs). Même principe que etats.mjs : les textes
 * de la barre latérale (prénom, historique, formations sauvegardées) sont lus dans l'artboard, jamais retapés.
 *
 * Défilement : chaque page du lot 3 défile nativement ; l'état déclare son conteneur et sa position (defilement.mjs),
 * et l'écran est déclaré « tramage du conteneur défilant » dans ecarts-acceptes-lot3.json (accord Jarvis 15/10 18h48).
 */
import { mkdtempSync } from "node:fs"
import { join } from "node:path"
import { tmpdir } from "node:os"

import { construirePage } from "./references.mjs"

// Jour fictif d'Échéances et de Rendez-vous : src/lib/clairiere/dates.ts (JOUR_FICTIF_ECHEANCES), à midi.
const JOUR = "2027-02-10T12:00:00+01:00"
const tmp = mkdtempSync(join(tmpdir(), "clairiere-etat-lot3-"))
const VOEUX = "parcoursup-voeux-2027"

/** Barre latérale de l'artboard d'ordinateur : prénom, historique par groupe, nombre de formations sauvegardées. */
async function lireBarre(page, fichier) {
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
      return { prenom: nav.querySelector(".carte-compte b").textContent, groupes, sauvegardees: Number(nav.querySelector(".compte").textContent) }
    })
  } finally {
    await p.close()
  }
}

// Âge des conversations par groupe (historique.ts : aujourd'hui, les 6 jours précédents, plus ancien).
const AGE_JOURS = { "AUJOURD'HUI": 0, "CETTE SEMAINE": 2, "PLUS ANCIEN": 10 }

async function stockage(page, fichierBarre, faites = {}) {
  const b = await lireBarre(page, fichierBarre)
  if (!b.groupes.length || !b.sauvegardees) throw new Error(`lecture de ${fichierBarre} incomplète`)
  const jour = new Date(JOUR).getTime()
  let n = 0
  const conversations = b.groupes.flatMap((g) => {
    if (!(g.libelle in AGE_JOURS)) throw new Error(`groupe inconnu : ${g.libelle}`)
    // Une minute de moins par conversation : l'ordre de l'artboard est celui du plus récent au plus ancien.
    return g.titres.map((titre) => {
      const t = new Date(jour - AGE_JOURS[g.libelle] * 86_400_000 - n * 60_000).toISOString()
      return { id: `atelier-${n++}`, title: titre, messages: [], createdAt: t, updatedAt: t }
    })
  })
  const items = Array.from({ length: b.sauvegardees }, (_, i) => ({
    id: `atelier:${i}`,
    ajoute_le: "2027-02-08T10:00:00.000Z",
    maj_le: "2027-02-08T10:00:00.000Z",
    instantane: { nom: `Formation ${i + 1}`, espace: "psup" },
  }))
  return {
    orientai_profile_v1: { version: 1, profile: { firstName: b.prenom, audience: "lyceen" } },
    orientai_history_v2: { version: 2, conversations },
    orientai_possibilites_v1: { version: 1, items },
    orientai_calendar_completions_v1: { version: 1, completions: faites },
  }
}

const vue = (ordi) => (ordi ? ".cq-ordi" : ".cq-tel")

/**
 * Pose la position de défilement et attend que les fondus la reflètent (ils suivent l'événement scroll, rendu par
 * React). Une page qui ne dépasse pas n'a aucun fondu.
 */
async function poser(page, defile, position) {
  const depasse = await page.$eval(defile, (el, bas) => {
    el.scrollTop = bas ? el.scrollHeight : 0
    return el.scrollHeight > el.clientHeight
  }, position === "bas")
  const cadre = `${defile} + [data-fondu], ${defile} ~ [data-fondu]`
  if (!depasse) return page.locator(cadre).first().waitFor({ state: "detached" })
  await page.locator(`${defile} ~ [data-fondu="${position === "bas" ? "haut" : "bas"}"]`).waitFor()
  await page.locator(`${defile} ~ [data-fondu="${position === "bas" ? "bas" : "haut"}"]`).waitFor({ state: "detached" })
}

/** État d'une page du lot 3 : route, barre latérale lue dans l'artboard, conteneur défilant et sa position. */
function etat({ route, barre, defile, pret, ordi, position = "haut", faites, geste }) {
  const d = `${vue(ordi)} ${defile}`
  return {
    route,
    jour: JOUR,
    stockage: (page) => stockage(page, barre, faites),
    geste: async (page) => {
      await page.locator(`${d} ${pret}`).first().waitFor()
      // La position d'abord : un geste au bas de la page (téléphone, 9.2) le fait sur la page déjà descendue.
      await poser(page, d, position)
      if (geste) await geste(page)
      await poser(page, d, position)
    },
    defilants: [{ selecteur: d, position }],
  }
}

const echeance = (fichier, o) => etat({ route: "/echeances", barre: "Ech-1-annee-ordi.dc.html", defile: ".ech-defile", pret: ".note-e", ...o })
const reglages = (fichier, o) => etat({ route: "/reglages", barre: "Reg-1-page-ordi.dc.html", defile: ".regl-defile", pret: ".donnees-r", ...o })

// 9.2 : « Tout effacer sur cet appareil », la confirmation ouverte.
const toutEffacer = (ordi) => async (page) => {
  await page.locator(`${vue(ordi)} .btn-r.fort`).click()
  await page.locator(`${vue(ordi)} [role="alertdialog"]`).waitFor()
}

// 7.2 : « C'est fait » de la prochaine étape (les vœux), confirmation affichée.
const cocherTete = (ordi) => async (page) => {
  await page.locator(`${vue(ordi)} .prochaine .btn-pe.creux`).click()
  await page.locator(`${vue(ordi)} .toast`).waitFor()
}
const voeuxFaits = { [VOEUX]: { completedAt: "2027-02-10T11:00:00.000Z" } }

export const ETATS = {
  "Ech-1-annee-ordi.dc.html": echeance("Ech-1-annee-ordi.dc.html", { ordi: true }),
  "Ech-1-annee-tel.dc.html": echeance("Ech-1-annee-tel.dc.html", { ordi: false }),
  "Ech-2-coche-ordi.dc.html": echeance("Ech-2-coche-ordi.dc.html", { ordi: true, geste: cocherTete(true) }),
  "Ech-2-coche-tel.dc.html": echeance("Ech-2-coche-tel.dc.html", { ordi: false, geste: cocherTete(false) }),
  "Ech-3-bas-ordi.dc.html": echeance("Ech-3-bas-ordi.dc.html", { ordi: true, position: "bas", faites: voeuxFaits }),
  "Ech-3-bas-tel.dc.html": echeance("Ech-3-bas-tel.dc.html", { ordi: false, position: "bas", faites: voeuxFaits }),
  "Reg-1-page-ordi.dc.html": reglages("Reg-1-page-ordi.dc.html", { ordi: true }),
  "Reg-1-page-tel.dc.html": reglages("Reg-1-page-tel.dc.html", { ordi: false }),
  "Reg-1-page-tel-bas.dc.html": reglages("Reg-1-page-tel-bas.dc.html", { ordi: false, position: "bas" }),
  "Reg-2-effacer-ordi.dc.html": reglages("Reg-2-effacer-ordi.dc.html", { ordi: true, geste: toutEffacer(true) }),
  "Reg-2-effacer-tel.dc.html": reglages("Reg-2-effacer-tel.dc.html", { ordi: false, position: "bas", geste: toutEffacer(false) }),
}
