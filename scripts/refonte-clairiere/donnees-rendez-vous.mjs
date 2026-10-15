#!/usr/bin/env node
// Extrait de l'atelier les textes affichés par la page Rendez-vous, version équipe (écrans 8.4 et 8.5), pour ne rien
// retaper. Produit src/lib/clairiere/rendez-vous-atelier.json. Les phrases qui dépendent du jour, de l'heure ou de la
// personne sont gardées telles que l'atelier les écrit pour Ella le jeudi 18 février à 18 h 00 : rendez-vous.test.ts
// vérifie que les fonctions de mise en forme les reproduisent exactement.
// Usage : node scripts/refonte-clairiere/donnees-rendez-vous.mjs [--verifier]
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { JSDOM } from "jsdom"

const racine = join(dirname(fileURLToPath(import.meta.url)), "../..")
const atelier = join(racine, "docs/refonte-clairiere/atelier")
const sortie = join(racine, "src/lib/clairiere/rendez-vous-atelier.json")

const doc = (f) => new JSDOM(readFileSync(join(atelier, f), "utf8").match(/<\/helmet>([\s\S]*?)<\/x-dc>/)[1]).window.document
const texte = (el) => el.textContent.replace(/[ \t\n\r\f]+/g, " ").trim()
const un = (r, sel) => {
  const el = r.querySelector(sel)
  if (!el) throw new Error(`absent : ${sel}`)
  return el
}

const o = doc("Rdv-4-equipe-ordi.dc.html")
const t = doc("Rdv-4-equipe-tel-bas.dc.html")
const c = doc("Rdv-5-equipe-confirme-ordi.dc.html")

const personnes = [...o.querySelectorAll(".option-r")].map((b) => ({
  prenom: texte(un(b, "b")),
  role: texte(un(b, "small")),
  initiale: texte(un(b, ".av-r")),
  couleur: un(b, ".av-r").style.background,
}))
const jours = [...o.querySelectorAll(".jour")].map((b) => ({ abrege: texte(un(b, "small")), numero: texte(un(b, "b")), libelle: b.getAttribute("aria-label"), complet: b.hasAttribute("disabled"), choisi: b.getAttribute("aria-pressed") === "true" }))
const heures = [...o.querySelectorAll(".heure")].map((b) => ({ texte: texte(b), choisie: b.getAttribute("aria-pressed") === "true" }))
const recap = [...o.querySelectorAll(".recap-liste li")].map((li) => texte(li))
const sec = (d, id) => texte(un(d, `#${id}`))

const json = {
  source: "docs/refonte-clairiere/atelier/Rdv-4-equipe-ordi, Rdv-4-equipe-tel-bas, Rdv-5-equipe-confirme-ordi (écrans 8.4 et 8.5)",
  intro: texte(un(o, ".poss-tete p")),
  avecQui: sec(o, "r-avec"),
  quand: sec(o, "r-quand"),
  voirLeMois: texte(un(o, ".lien-r")),
  transmet: sec(o, "r-transmet"),
  resumeDe: texte(un(o, ".conv-choix small")),
  conversation: texte(un(o, ".conv-choix > span")).replace(/^Résumé de /, ""),
  resume: texte(un(o, ".resume-r")),
  modifier: texte(un(o, ".resume-actions .btn-r")),
  rienTransmettre: texte(un(o, ".resume-actions .btn-lien")),
  note: texte(un(o, ".note-r")),
  joursLibelle: un(o, ".jours").getAttribute("aria-label"),
  heuresLibelle: un(o, ".heures").getAttribute("aria-label"),
  personnes,
  jours,
  heures,
  recapLib: texte(un(o, ".recap-lib")),
  recapDate: texte(un(o, ".recap-date b")),
  recapJour: texte(un(o, ".recap-date span")),
  recap,
  email: texte(un(o, ".champ-r label")),
  placeholder: un(o, ".champ-r input").getAttribute("placeholder"),
  reserver: texte(un(o, ".btn-reserver")),
  barreDate: texte(un(t, ".barre-r p b")),
  barreQui: [...un(t, ".barre-r p").childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim(),
  confirme: {
    lib: texte(un(c, ".pe-lib")),
    date: texte(un(c, ".pe-date")),
    titre: texte(un(c, ".pe-quoi h2")),
    texte: texte(un(c, ".pe-quoi p")),
    agenda: texte(un(c, ".btn-pe.plein")),
    deplacer: texte(un(c, ".btn-pe.creux")),
    transmis: sec(c, "r-transmis"),
    retirer: texte(un(c, ".resume-actions .btn-lien")),
  },
}
if (personnes.length !== 2 || jours.length !== 7 || heures.length !== 3 || recap.length !== 3) {
  throw new Error(`attendu 2 personnes, 7 jours, 3 heures, 3 lignes de récapitulatif ; trouvé ${personnes.length}, ${jours.length}, ${heures.length}, ${recap.length}`)
}

const sortieTexte = JSON.stringify(json, null, 2) + "\n"
if (process.argv.includes("--verifier")) {
  if (!existsSync(sortie) || readFileSync(sortie, "utf8") !== sortieTexte) {
    console.error("donnees-rendez-vous.mjs --verifier : rendez-vous-atelier.json est périmé.")
    process.exit(1)
  }
  console.log("donnees-rendez-vous.mjs --verifier : à jour.")
} else {
  writeFileSync(sortie, sortieTexte)
  console.log(`donnees-rendez-vous.mjs : ${personnes.length} personnes, ${jours.length} jours, ${heures.length} heures.`)
}
