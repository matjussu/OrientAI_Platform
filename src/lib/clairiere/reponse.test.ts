/**
 * Contrats C1 à C4, côté site : les vecteurs partagés (docs/refonte-clairiere/contrats/vecteurs/) rejoués
 * `trame -> affichage` par modeleReponse. Le moteur rejoue `entree -> trame` sur les mêmes fichiers (OrientIA
 * tests/api/test_clairiere.py) ; les empreintes sont épinglées des deux côtés.
 */
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import { DoneClairiereSchema, modeleReponse } from "./reponse"

const dossier = join(__dirname, "../../../docs/refonte-clairiere/contrats/vecteurs")
const EMPREINTES: Record<string, string> = {
  "C1-crise.json": "de0bc4ecd9a61404a59d341edbc79fb2da46bbbd19e242cf2d6a56dca7ba33c2",
  "C2-aide.json": "fc0603ac3f9899a05d4ff3800cad0f22ba72b930cb15e5aadc083e16ca7b1ea1",
  "C3-signalements.json": "fbb5bb32c960e8ce9c1b0945c89292f302664da84045724c564f9031f1c0ed4b",
  "C4-verifie.json": "27bebd6f7bbb8f652144b30ecc2b2848b1c21ec37e0dfc92831a765cfbfc3ddb",
}
type V = { id: string; trame: { token?: string; done: Record<string, unknown> }; affichage: Record<string, unknown> }
// Levier CLAIRIERE_SABOTAGE=affichage : chaque trame lue perd ou change une valeur (numéro, aide, tour, chiffre) ;
// chaque bloc du test doit rougir.
function saboter(v: V): V {
  if (process.env.CLAIRIERE_SABOTAGE !== "affichage" || !v.trame) return v
  const d = structuredClone(v.trame.done) as Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
  if (d.crise) d.crise.numeros[0].numero = "17"
  if (d.aide) d.aide.position = d.aide.position === "tete" ? "fin" : "tete"
  if ("tour_id" in d) delete d.tour_id
  else d.tour_id = "x"
  if (d.verification) d.verification.chiffres_verifies += 1
  return { ...v, trame: { ...v.trame, done: d } }
}
const vecteurs = (nom: string) =>
  Object.fromEntries((JSON.parse(readFileSync(join(dossier, nom), "utf8")).vecteurs as V[]).map((v) => [v.id, saboter(v)]))
const done = (v: V) => DoneClairiereSchema.parse(v.trame.done)

describe("copies des vecteurs", () => {
  it("ont les empreintes du contrat (même table que le moteur)", () => {
    expect(JSON.parse(readFileSync(join(dossier, "empreintes.json"), "utf8"))).toEqual(EMPREINTES)
    for (const [nom, sha] of Object.entries(EMPREINTES)) expect(createHash("sha256").update(readFileSync(join(dossier, nom))).digest("hex"), nom).toBe(sha)
  })
})

describe("C1 crise", () => {
  const C1 = vecteurs("C1-crise.json")
  it("C1-01 : encart structuré, titre neutre, pas de badge, token non affiché", () => {
    const v = C1["C1-01"]
    const m = modeleReponse(v.trame.token!, done(v))
    const a = v.affichage as { encart: { titre: string; numeros: string[]; tels: string[] }; texte_avant_encart: string; textes_apres_encart: string[] }
    expect(m.titreNeutre).toBe(true)
    expect(m.badge).toBeNull()
    expect(m.crise?.titre).toBe(a.encart.titre)
    expect(m.crise?.numeros.map((n) => n.numero)).toEqual(a.encart.numeros)
    expect(m.crise?.numeros.map((n) => n.tel)).toEqual(a.encart.tels)
    expect(m.crise?.intro).toBe(a.texte_avant_encart)
    expect([m.crise?.fin, m.crise?.mention]).toEqual(a.textes_apres_encart)
    expect(m.corps).toBe("")
  })
  for (const id of ["C1-02", "C1-03", "C1-R1"]) {
    it(`${id} : réponse simple, sans badge ni encart ; titre ${C1[id].affichage.titre_conversation}`, () => {
      const v = C1[id]
      const m = modeleReponse(v.trame.token!, done(v))
      expect(m.titreNeutre).toBe(v.affichage.titre_conversation === "Conversation")
      expect(m.badge).toBeNull()
      expect(m.crise).toBeNull()
      expect(m.corps).toBe(v.trame.token)
    })
  }
})

describe("C2 aide", () => {
  const C2 = vecteurs("C2-aide.json")
  for (const id of Object.keys(C2)) {
    it(id, () => {
      const v = C2[id]
      const a = v.affichage as { encart: string | null; numeros: string[]; corps: string; doux: string | null; encart_texte_moteur?: string }
      const m = modeleReponse(v.trame.token!, done(v))
      expect(m.corps).toBe(a.corps)
      expect(m.aide?.placement ?? null).toBe(a.encart)
      expect(m.aide?.structure?.numeros.map((n) => n.numero) ?? []).toEqual(a.numeros)
      expect(m.aide?.doux ?? null).toBe(a.doux)
      if (a.encart_texte_moteur) {
        expect(m.aide?.structure).toBeNull()
        expect(m.aide?.texteMoteur).toBe(a.encart_texte_moteur)
      }
    })
  }

  it("aide introuvable là où position le dit : texte rendu tel quel, sans encart séparé", () => {
    const v = C2["C2-01"]
    const m = modeleReponse(`Autre chose.\n\n${v.trame.token}`, done(v))
    expect(m.aide).toBeNull()
    expect(m.corps.startsWith("Autre chose.")).toBe(true)
  })
})

describe("C3 drapeau", () => {
  const C3 = vecteurs("C3-signalements.json")
  for (const id of ["C3-01", "C3-R1"]) {
    it(id, () => {
      const v = C3[id]
      expect(modeleReponse("Réponse.", done(v)).drapeau).toBe(v.affichage.drapeau)
    })
  }
})

type AffichageC4 = { resume: string; sections: string[]; lignes: { titre: string; sous: string; lien: boolean }[] }

/**
 * Renommage déclaré (Matteo 16308 : le mot « fiche » ne dit rien à un élève). Le vecteur C4 garde le texte des maquettes de
 * l'atelier, dont vecteurs-contrats.mjs le dérive, et il est un contrat partagé : le moteur en garde une copie et épingle la
 * même empreinte (OrientIA tests/api/test_clairiere.py:32). Le site affiche les nouveaux titres ; seuls ceux-ci changent.
 */
const RENOMMAGE_SECTIONS: Record<string, string> = { "FICHES LUES": "FORMATIONS CONSULTÉES", "FICHE LUE": "FORMATION CONSULTÉE" }
const sectionsAffichees = (sections: string[]) => sections.map((s) => RENOMMAGE_SECTIONS[s] ?? s)

describe("C4 Vérifié", () => {
  const C4 = vecteurs("C4-verifie.json")
  for (const id of Object.keys(C4)) {
    it(id, () => {
      const v = C4[id]
      // Décision de Matteo 12886 (nos pages, provenance « Clairière », hors des pages officielles) portée par le vecteur
      // lui-même depuis le 16/10 (vecteurs-contrats.mjs) : il est rejoué tel quel.
      const a = v.affichage as AffichageC4
      const p = modeleReponse("Réponse.", done(v)).verifie!
      expect(p.resume).toBe(a.resume)
      expect(p.sections.map((s) => s.titre)).toEqual(sectionsAffichees(a.sections))
      expect(p.sections.flatMap((s) => s.lignes.map(({ titre, sous, lien }) => ({ titre, sous, lien })))).toEqual(a.lignes)
    })
  }
  it("C4-02 range la page « Clairière » hors des pages officielles (décision 12886)", () =>
    expect((C4["C4-02"].affichage as AffichageC4).sections.at(-1)).toBe("INFORMATIONS DE CLAIRIÈRE"))
})

describe("secours (4.1)", () => {
  // Réponses réelles du moteur (une par genre), mêmes phrases que SECOURS_TETE, SECOURS_RIEN et SECOURS_FIN à 094f628
  // (comparées le 15/10).
  const reels = (JSON.parse(readFileSync(join(__dirname, "__fixtures__/secours-reels.json"), "utf8")).secours as { secours: string; texte: string }[])
  const texte = (g: string) => reels.find((r) => r.secours === g)!.texte
  const FIN = "Repose-moi la question, ou précise-la (une formation, une ville), et je reprends."

  it("fiches : phrase en gras, suite, invitation ; la liste n'est pas reprise", () => {
    const m = modeleReponse(texte("fiches"), { secours: "fiches", tour_id: "t" })
    expect(m.secours).toEqual({
      tete: "Je n'ai pas pu terminer ma réponse à temps.",
      suite: "Voici ce que j'ai déjà vérifié dans les données officielles :",
      fin: FIN,
    })
  })
  it("vide : phrase en gras et invitation, sans suite", () => {
    const m = modeleReponse(texte("vide"), { secours: "vide", tour_id: "t" })
    expect(m.secours).toEqual({ tete: "Je n'ai pas pu terminer ma réponse à temps.", suite: null, fin: FIN })
  })
  it("brouillon et aucun : réponse normale", () => {
    expect(modeleReponse(texte("fiches"), { secours: "brouillon" }).secours).toBeNull()
    expect(modeleReponse(texte("fiches"), { secours: "aucun" }).secours).toBeNull()
  })
  it("forme inattendue : null, le texte est rendu tel quel", () => {
    expect(modeleReponse(texte("fiches").replace("\n\n- ", "\n\nAutre chose\n- "), { secours: "fiches" }).secours).toBeNull()
    expect(modeleReponse("Une seule phrase", { secours: "vide" }).secours).toBeNull()
  })
})
