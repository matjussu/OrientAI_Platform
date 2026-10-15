#!/usr/bin/env node
// Extrait de l'atelier tous les textes affichés par la page Échéances (écrans 7.1 à 7.3), pour ne rien retaper
// (règle : une liste s'extrait de sa source par un script). Produit src/lib/clairiere/echeances-atelier.json :
//   filtres  : les 3 démarches de l'écran 7.1 (le filtre Master est retiré, Matteo 12731) (nom, classe, couleur de la pastille, pressé ou non) ;
//   etapes   : les étapes de la liste mois par mois de 7.1 (mois, « JUSQU'AU » ou « DÈS LE », date, titre, détail,
//              démarche), puis celles de « Déjà fait » de 7.3 (titre seul) ;
//   tetes    : la « Prochaine étape » de 7.1 et de 7.2 (date, titre, texte, bouton) ;
//   frise    : mois, pistes et barres de 7.1 (texte, classe, position et largeur telles que l'atelier les écrit) ;
//   note, toast : textes du bas de 7.3 et de la confirmation de 7.2 ;
//   telephone : dates de la liste du téléphone (7.1, 7.3) et « Fait le » de 7.3, pour tester leur mise en forme.
// Les dates complètes (ISO), les liens et les règles vivent dans src/lib/clairiere/echeances.ts, dont le test
// confronte chaque valeur à ce fichier.
// Usage : node scripts/refonte-clairiere/donnees-echeances.mjs [--verifier]
import { readFileSync, writeFileSync, existsSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { JSDOM } from "jsdom"

const racine = join(dirname(fileURLToPath(import.meta.url)), "../..")
const atelier = join(racine, "docs/refonte-clairiere/atelier")
const sortie = join(racine, "src/lib/clairiere/echeances-atelier.json")

const doc = (f) => new JSDOM(readFileSync(join(atelier, f), "utf8").match(/<\/helmet>([\s\S]*?)<\/x-dc>/)[1]).window.document
const texte = (el) => el.textContent.replace(/[ \t\n\r\f]+/g, " ").trim()
const un = (racine, sel) => {
  const el = racine.querySelector(sel)
  if (!el) throw new Error(`absent : ${sel}`)
  return el
}
const demarche = (el) => {
  const c = [...el.classList].find((x) => ["ps", "bl", "re"].includes(x))
  if (!c) throw new Error(`démarche illisible : ${el.className}`)
  return c
}

const a1 = doc("Ech-1-annee-ordi.dc.html")
const a2 = doc("Ech-2-coche-ordi.dc.html")
const a3 = doc("Ech-3-bas-ordi.dc.html")
const t1 = doc("Ech-1-annee-tel.dc.html")
const t3 = doc("Ech-3-bas-tel.dc.html")

const CLES_FILTRES = { Parcoursup: "ps", "Bourse et logement": "bl", Rentrée: "re" }
const filtres = [...a1.querySelectorAll(".filtre")].map((b) => {
  const nom = texte(b)
  if (!(nom in CLES_FILTRES)) throw new Error(`filtre inconnu : ${nom}`)
  return { cle: CLES_FILTRES[nom], nom, couleur: b.querySelector("i").style.background, presse: b.getAttribute("aria-pressed") === "true" }
})

const etapes = [...a1.querySelectorAll("section.mois-e")].flatMap((s) =>
  [...s.querySelectorAll(".ech-ligne")].map((li) => ({
    mois: texte(un(s, "h2")),
    lib: texte(un(li, ".ech-quand small")),
    date: texte(un(li, ".ech-quand b")),
    titre: texte(un(li, ".ech-titre")),
    detail: texte(un(li, ".ech-quoi > span")),
    demarche: demarche(un(li, ".tag-e")),
  })),
)
const titreFaites = texte(un(a3, 'section.mois-e[aria-label="Déjà fait"] h2'))
const faites = [...a3.querySelectorAll('section.mois-e[aria-label="Déjà fait"] .ech-ligne')].map((li) => ({
  lib: texte(un(li, ".ech-quand small")),
  date: texte(un(li, ".ech-quand b")),
  titre: texte(un(li, ".ech-titre")),
  bouton: texte(un(li, ".btn-refaire")),
}))
// Les étapes du bas de 7.3 doivent être celles de 7.1 (même générateur) : sinon l'une des deux pages a changé.
for (const li of a3.querySelectorAll("section.mois-e:not([aria-label]) .ech-ligne")) {
  const t = texte(un(li, ".ech-titre"))
  const e = etapes.find((x) => x.titre === t)
  if (!e || e.detail !== texte(un(li, ".ech-quoi > span"))) throw new Error(`étape de 7.3 absente ou différente dans 7.1 : ${t}`)
}

const tete = (d) => {
  const s = un(d, "section.prochaine")
  return {
    lib: texte(un(s, ".pe-lib")),
    date: texte(un(s, ".pe-date")),
    titre: texte(un(s, "h2")),
    texte: texte(un(s, ".pe-quoi p")),
    bouton: texte(un(s, ".btn-pe.plein")),
    fait: texte(un(s, ".btn-pe.creux")),
  }
}
const tetes = [tete(a1), tete(a2)]

const fr = un(a1, ".frise-e")
const lignes = [...fr.querySelectorAll(".fe-ligne")]
const frise = {
  libelle: fr.getAttribute("aria-label"),
  mois: [...un(lignes[0], ".fe-mois").children].map((m) => texte(m)),
  pistes: lignes.slice(1).map((l) => ({
    lib: texte(un(l, ".fe-lib")),
    barres: [...l.querySelectorAll(".fe-barre")].map((b) => ({ texte: texte(b), demarche: demarche(b), left: b.style.left, width: b.style.width })),
  })),
  aujourdhui: un(fr, ".fe-auj").style.left,
}
// Barre cochée de 7.2 : seule différence attendue avec 7.1 (la coche, le texte grisé).
const fr2 = un(a2, ".frise-e")
const cochees = [...fr2.querySelectorAll(".fe-barre")].filter((b) => b.querySelector("svg")).map((b) => texte(b))

const t2 = un(a2, '[role="status"] .toast')
const toast = { texte: [...t2.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim(), annuler: texte(un(t2, "button")) }
const note = texte(un(a3, ".note-e"))
const datesTel = (d) => [...d.querySelectorAll("section.mois-e:not([aria-label]) .ech-ligne")].map((li) => ({ titre: texte(un(li, ".ech-titre")), date: texte(un(li, ".ech-date")) }))
const telephone = {
  dates: [...datesTel(t1), ...datesTel(t3)].filter((x, i, t) => t.findIndex((y) => y.titre === x.titre) === i),
  faite: texte(un(t3, '[aria-label="Déjà fait"] .ech-date')),
}

if (filtres.length !== 3 || etapes.length !== 10 || faites.length !== 1 || frise.pistes.length !== 3 || cochees.length !== 1) {
  throw new Error(`attendu 3 filtres, 10 étapes, 1 faite, 3 pistes, 1 barre cochée ; trouvé ${filtres.length}, ${etapes.length}, ${faites.length}, ${frise.pistes.length}, ${cochees.length}`)
}

const json =
  JSON.stringify(
    {
      source: "docs/refonte-clairiere/atelier/Ech-1-annee-ordi, Ech-2-coche-ordi, Ech-3-bas-ordi (écrans 7.1 à 7.3)",
      filtres,
      etapes,
      titreFaites,
      faites,
      tetes,
      frise: { ...frise, cochees },
      toast,
      note,
      telephone,
    },
    null,
    2,
  ) + "\n"
if (process.argv.includes("--verifier")) {
  if (!existsSync(sortie) || readFileSync(sortie, "utf8") !== json) {
    console.error("donnees-echeances.mjs --verifier : echeances-atelier.json est périmé.")
    process.exit(1)
  }
  console.log("donnees-echeances.mjs --verifier : à jour.")
} else {
  writeFileSync(sortie, json)
  console.log(`donnees-echeances.mjs : ${filtres.length} filtres, ${etapes.length} étapes, ${tetes.length} têtes, ${frise.pistes.length} pistes.`)
}
