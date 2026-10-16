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

import { etatConversation } from "./etats-lot1.mjs"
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

async function stockage(page, fichierBarre, faites = {}, plus = {}) {
  const b = await lireBarre(page, fichierBarre)
  if (!b.groupes.length || !b.sauvegardees) throw new Error(`lecture de ${fichierBarre} incomplète`)
  const jour = new Date(JOUR).getTime()
  let n = 0
  const conversations = b.groupes.flatMap((g) => {
    if (!(g.libelle in AGE_JOURS)) throw new Error(`groupe inconnu : ${g.libelle}`)
    // Une minute de moins par conversation : l'ordre de l'artboard est celui du plus récent au plus ancien.
    return g.titres.map((titre) => {
      const t = new Date(jour - AGE_JOURS[g.libelle] * 86_400_000 - n * 60_000).toISOString()
      // La conversation la plus récente porte un échange : Rendez-vous ne résume qu'une conversation qui a des messages.
      const messages = n === 0 ? [{ id: "m0", role: "user", content: titre, createdAt: t }, { id: "m1", role: "assistant", content: "Réponse.", createdAt: t }] : []
      return { id: `atelier-${n++}`, title: titre, messages, createdAt: t, updatedAt: t }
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
    ...plus,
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
  // En bas : le fondu du haut est là, celui du bas parti. En haut : le fondu du haut est parti ; celui du bas n'existe
  // pas sur toutes les pages (Rendez-vous au téléphone : la barre « Réserver » tient le bas, comme dans l'atelier), la
  // comparaison au pixel dit s'il manque.
  if (position === "bas") {
    await page.locator(`${defile} ~ [data-fondu="haut"]`).waitFor()
    await page.locator(`${defile} ~ [data-fondu="bas"]`).waitFor({ state: "detached" })
  } else {
    await page.locator(`${defile} ~ [data-fondu="haut"]`).waitFor({ state: "detached" })
  }
}

/** État d'une page du lot 3 : route, barre latérale lue dans l'artboard, conteneur défilant et sa position. */
function etat({ route, barre, defile, pret, ordi, position = "haut", faites, geste, plus, avant }) {
  const d = `${vue(ordi)} ${defile}`
  return {
    route,
    jour: JOUR,
    // avant(page) prépare la page (routes interceptées) et rend les clés de stockage propres à l'écran.
    stockage: async (page) => stockage(page, barre, faites, { ...plus, ...(avant ? await avant(page) : {}) }),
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

// Rendez-vous (8.4, 8.5) : le résumé de /api/v1/summarize est rendu avec le texte de l'artboard (lu dans l'atelier, comme la
// barre latérale) ; aucun appel à Mistral.
async function resumeAtelier(page) {
  const p = await page.context().newPage()
  let texte
  try {
    await p.goto(construirePage("Rdv-4-equipe-ordi.dc.html", tmp).url)
    texte = await p.locator(".resume-r").textContent()
  } finally {
    await p.close()
  }
  await page.route("**/api/v1/summarize", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ summary: texte, model: "atelier", latency_ms: 1 }) }))
  return texte
}
const choisirCreneau = (ordi) => async (page) => {
  await page.locator(`${vue(ordi)} .jour[aria-label="jeu. 18 février"]`).click()
  await page.locator(`${vue(ordi)} .heure`, { hasText: "18 h 00" }).click()
}
const reserver = (fichier, o) =>
  etat({
    route: "/rendez-vous",
    barre: "Rdv-4-equipe-ordi.dc.html",
    defile: ".rdv-defile",
    pret: ".resume-r:not(:empty)",
    avant: async (page) => {
      await resumeAtelier(page)
      return {}
    },
    geste: choisirCreneau(o.ordi),
    ...o,
  })
// 8.5 : le rendez-vous écrit par la page elle-même (rendezVousEnregistre) pour Ella, le 18 février à 18 h 00.
const confirme = (fichier, o) =>
  etat({
    route: "/rendez-vous",
    barre: "Rdv-5-equipe-confirme-ordi.dc.html",
    defile: ".rdv-defile",
    pret: ".prochaine",
    avant: async (page) => ({
      clairiere_rendez_vous_v1: { date: "2027-02-18", libelle: "18 févr.", quoi: "Visio avec Ella", heure: "18 h 00", avec: "Ella", debut: "2027-02-18T18:00", duree: 20, resume: await resumeAtelier(page), conversation: "Informatique après le bac à Toulouse", reservation: "fictif-atelier" },
    }),
    ...o,
  })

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

// 9.3 : l'échange 2.2 avec « Très grand » choisi dans Réglages (classes tg-o et tg-t de l'atelier). État de 2.2 au lot 1,
// lu dans l'artboard de 9.3, plus la préférence. Levier VK_TAILLE=<taille> (témoin) : la préférence posée à une autre
// valeur, la comparaison doit rougir, sinon elle ne voit pas la taille du texte.
const TAILLE_9_3 = process.env.VK_TAILLE || "tres-grand"
const tresGrand = (fichier, mise) => {
  const base = etatConversation("Reg-3-tres-grand-ordi.dc.html", fichier, mise)
  return { ...base, stockage: async (page) => ({ ...(await base.stockage(page)), orientai_a11y_prefs_v1: { version: 2, dyslexiaMode: false, tailleTexte: TAILLE_9_3 } }) }
}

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
  "Rdv-4-equipe-ordi.dc.html": reserver("Rdv-4-equipe-ordi.dc.html", { ordi: true }),
  "Rdv-4-equipe-tel.dc.html": reserver("Rdv-4-equipe-tel.dc.html", { ordi: false }),
  "Rdv-4-equipe-tel-bas.dc.html": reserver("Rdv-4-equipe-tel-bas.dc.html", { ordi: false, position: "bas" }),
  "Rdv-5-equipe-confirme-ordi.dc.html": confirme("Rdv-5-equipe-confirme-ordi.dc.html", { ordi: true }),
  "Rdv-5-equipe-confirme-tel.dc.html": confirme("Rdv-5-equipe-confirme-tel.dc.html", { ordi: false }),
  "Reg-3-tres-grand-ordi.dc.html": tresGrand("Reg-3-tres-grand-ordi.dc.html", ".cq-ordi"),
  "Reg-3-tres-grand-tel.dc.html": tresGrand("Reg-3-tres-grand-tel.dc.html", ".cq-tel"),
}
