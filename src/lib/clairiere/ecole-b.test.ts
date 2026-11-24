/**
 * Fiche d'école, variante B, version 3 : les vecteurs du contrat, partagés avec le moteur (OrientIA
 * docs/catalogue/v3b/fiche_ecole_b/vecteurs.json, copie dans __fixtures__). Le site doit afficher exactement `affichage`
 * (titre, intitulé dessous, étiquette de reconnaissance, tuiles du bandeau) à partir de `ecole` et des places Parcoursup.
 * Chaque mécanisme de la version 2 (relecture du 21/11) a son levier (`__sabotage`) : sous lui, au moins un vecteur
 * doit ROUGIR.
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { afterEach, describe, expect, it } from "vitest"

import { FicheSchema, type Fiche } from "@/lib/api/fiches-schemas"

import {
  __sabotage, bandeau, coutEcole, DEF_SUR_TITRES, DEF_VISE, devenirEcole, etiquetteReconnaissance, MAL_CONNU, placesEcole, SANS_DEVENIR, titreApres, titreEcole,
  valeurEcole,
} from "./ecole-b"

const V = JSON.parse(readFileSync(join(__dirname, "../api/__fixtures__/fiche_ecole_b_vecteurs.json"), "utf8"))
type Vecteur = {
  id: string
  ecole: unknown
  places_parcoursup: unknown
  etablissement: string
  affichage: { titre: string; sous_titre: string; lieu: string | null; etiquette: string | null; bandeau: { valeur: string; libelle: string }[] }
}
const VECTEURS: Vecteur[] = V.vecteurs

const fiche = (v: Vecteur): Fiche =>
  FicheSchema.parse({
    id: v.id, espace: v.id.split(":")[0], plateforme: v.id.startsWith("univ:") ? "ecole" : "parcoursup", nom: "x", specialite: null,
    etablissement: v.etablissement, commune: null, statut: "Privé", apprentissage: false, type: "autre", type_libelle: null, domaine: null,
    lien: null, rubriques: v.places_parcoursup ? { places: v.places_parcoursup } : {}, absences: [], ecole: { ...(v.ecole as object), mode: "reference" },
  })
const f = (id: string) => fiche(VECTEURS.find((v) => v.id === id)!)
const vu = (v: Vecteur) => {
  const g = fiche(v)
  const t = titreEcole(g.ecole!)
  return { titre: t.titre, sous_titre: t.sous ?? "", lieu: t.lieu, etiquette: etiquetteReconnaissance(g.ecole!), bandeau: bandeau(g.ecole!, g).map(({ valeur, libelle }) => ({ valeur, libelle })) }
}
const ecarts = () => VECTEURS.filter((v) => JSON.stringify(vu(v)) !== JSON.stringify(v.affichage)).map((v) => v.id)

afterEach(() => __sabotage(null))

describe("vecteurs du contrat, bloc version 3, affichage version 4 (partagés avec le moteur)", () => {
  it("21 vecteurs, tirés de la base des vecteurs du moteur, dont 3 diplômes délivrés par une autre école (B571)", () => {
    expect(VECTEURS.length).toBe(21)
    expect(V._origine.base_sha_fichier).toBe("6c6761484548")
    expect(VECTEURS.every((v) => (v.ecole as { version: string }).version === "3")).toBe(true)
    expect(VECTEURS.filter((v) => v.affichage.lieu !== null).map((v) => v.id).sort()).toEqual(["psup:43298", "univ:e3bd9db5c24", "univ:ebb1200083c"])
  })
  it.each(VECTEURS.map((v) => [v.id, v] as const))("%s : titre, intitulé, étiquette et bandeau exactement ceux de l'oracle", (_, v) => {
    expect(vu(v)).toEqual(v.affichage)
  })
  it.each([
    ["portes_sans_entree", ["univ:ea785331ae9"]],
    ["prepa_en_bac2", ["univ:e503246ef39"]],
    ["somme_des_portes", ["univ:e264d66baf4", "univ:ef185526a77"]],
    ["devenir_sans_condition", ["psup:26129"]],
    ["niveau_sortie_seule", ["psup:26156"]],
    ["parcours_efface", ["psup:51917"]],
    ["peu_suivi", ["univ:ed51e2fcf34"]],
    ["reserve_remplacee", ["psup:26443", "univ:e4293d13080"]],
    ["partiel_par_an", ["univ:eb39fbd029e"]],
    ["lieu_efface", ["univ:ebb1200083c", "psup:43298", "univ:e3bd9db5c24"]],
  ])("levier %s : les vecteurs rougissent, dont %j", (levier, dont) => {
    expect(ecarts()).toEqual([])
    __sabotage(levier)
    const e = ecarts()
    for (const id of dont) expect(e).toContain(id)
  })
})

describe("sections", () => {
  it("TBS : la section dit quelle entrée décrit la fiche, et les admissions sur titres disent « sur titres »", () => {
    const g = f("univ:ea785331ae9")
    const p = placesEcole(g.ecole!, g)!
    expect(p.avant).toEqual(["Cette fiche décrit l'entrée après un bac+3.", "Places offertes en 2026 pour tout le programme, tous campus (ministère) :"])
    expect(p.lignes.find((l) => l.quand === "Après un bac+3")?.voies).toContain("380 sur titres (Concours propre AST2)")
    expect(p.lignes.find((l) => l.quand === "Après une prépa")?.voies).toEqual(["360 au concours BCE", "30 au concours Littéraires"])
    expect(p.notes).toContain(DEF_SUR_TITRES)
  })
  it("bachelor de l'ESSEC : Parcoursup d'abord ; une seule ligne de coût ; devenir : effectif et portée en tête de la note", () => {
    const g = f("psup:26156")
    expect(placesEcole(g.ecole!, g)!.avant[0]).toBe("Sur Parcoursup, cette formation offrait 290 places en 2025.")
    expect(coutEcole(g.ecole!)).toEqual([{ fort: "72\u00a0253\u00a0€", texte: " pour les 4 ans, soit 18\u00a0100\u00a0€ par an en moyenne (tarif 2026)." }])
    expect(devenirEcole(g.ecole!)!.note).toMatch(/^596 diplômés, promotion 2024 : .* pour ce diplôme, tous campus\./)
    expect(titreApres(g.ecole!)).toBe("APRÈS LE BACHELOR")
  })
  it("ISC Sport-Études : « dont 200 à Paris » sous sa porte, et les places dites celles du programme, pas du parcours", () => {
    const g = f("psup:51917")
    const p = placesEcole(g.ecole!, g)!
    expect(p.lignes[0].voies[0]).toBe("300 au concours propre (dont 200 à Paris)")
    expect(p.notes).toContain("Ces places sont celles de tout le programme, pas de ce parcours.")
  })
  it("EGC : parts sans campus, note d'ambiguïté ; sans devenir ; « visé » expliqué, sans référence juridique", () => {
    const g = f("psup:12043")
    expect(placesEcole(g.ecole!, g)!.notes).toContain("Le ministère ne dit pas si les admissions sur titres s'ajoutent aux places du concours.")
    expect(devenirEcole(g.ecole!)).toBeNull()
    expect(SANS_DEVENIR).not.toMatch(/école ne publie/)
    expect(valeurEcole(g.ecole!)).toContain(DEF_VISE)
    expect(valeurEcole(g.ecole!).join(" ")).not.toMatch(/Code de l'éducation/)
  })
  it("coût : partiel (GEM), gratuité en apprentissage (Strasbourg), fourchette (ESSEC visé), 1re année et suite (EGC Guyane)", () => {
    expect(coutEcole(f("univ:eb39fbd029e").ecole!)![0].texte).toMatch(/2 premières années .* années suivantes n'est pas publié/)
    expect(coutEcole(f("psup:26268").ecole!)!.at(-1)!.texte).toBe("Gratuit en apprentissage (selon l'école).")
    expect(coutEcole(f("univ:ed51e2fcf34").ecole!)![0].fort).toBe("29\u00a0240 à 42\u00a0630\u00a0€")
    const guyane = coutEcole(f("psup:12047").ecole!)!
    expect(guyane[0]).toEqual({ fort: "5\u00a0500\u00a0€", texte: " la 1re année (tarif 2026)." })
    expect(guyane[1].texte).toBe("Suite du cursus : 2e et 3e années gratuites en apprentissage (selon l'Onisep).")
  })
  it("apprentissage gratuit pour l'apprenti (ASCENCIA) : la gratuité en tête, puis le prix hors apprentissage", () => {
    const c = coutEcole(f("psup_app:48138").ecole!)!
    expect(c[0]).toEqual({ fort: "Gratuit pour l'apprenti", texte: " (selon la fiche Parcoursup)." })
    expect(c[1].texte).toBe("Hors apprentissage :")
  })
  it("devenir mal connu : l'avertissement, sans le mot « suivis » ; part non détaillée expliquée", () => {
    const d = devenirEcole(f("univ:ed51e2fcf34").ecole!)!
    expect(d.avertissement).toBe(MAL_CONNU)
    expect(d.note).not.toMatch(/suivis/)
    expect(d.definitions.length).toBe(1)
  })
  it("étiquettes du bandeau : 48 caractères au plus en demi-largeur, 72 en pleine largeur (approximation de deux lignes à 390 px ; la mesure réelle est dans verify/ecole-b.verif.mjs)", () => {
    for (const v of VECTEURS) {
      const g = fiche(v)
      for (const t of bandeau(g.ecole!, g)) expect(t.libelle.length, `${v.id} : ${t.libelle}`).toBeLessThanOrEqual(t.large ? 72 : 48)
    }
  })
  it("mode base seule : niveau et intitulé absents, pas de tuile de niveau ni de places du ministère", () => {
    const v = VECTEURS[3]
    const g = fiche({ ...v, ecole: { ...(v.ecole as object), niveau: null, titre: { ...(v.ecole as { titre: object }).titre, intitule: null } } })
    expect(titreEcole(g.ecole!).sous).toBeNull()
    expect(bandeau(g.ecole!, g).map((t) => t.libelle).some((l) => l.startsWith("places"))).toBe(false)
  })
})
