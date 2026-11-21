/**
 * Fiche d'école, variante B, version 2 : les vecteurs du contrat, partagés avec le moteur (OrientIA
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
  affichage: { titre: string; sous_titre: string; etiquette: string | null; bandeau: { valeur: string; libelle: string }[] }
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
  return { titre: t.titre, sous_titre: t.sous ?? "", etiquette: etiquetteReconnaissance(g.ecole!), bandeau: bandeau(g.ecole!, g).map(({ valeur, libelle }) => ({ valeur, libelle })) }
}
const ecarts = () => VECTEURS.filter((v) => JSON.stringify(vu(v)) !== JSON.stringify(v.affichage)).map((v) => v.id)

afterEach(() => __sabotage(null))

describe("vecteurs du contrat, version 2 (partagés avec le moteur)", () => {
  it("14 vecteurs, tirés de la base des vecteurs du moteur", () => {
    expect(VECTEURS.length).toBe(14)
    expect(V._origine.base_sha_fichier).toBe("6c6761484548")
    expect(VECTEURS.every((v) => (v.ecole as { version: string }).version === "2")).toBe(true)
  })
  it.each(VECTEURS.map((v) => [v.id, v] as const))("%s : titre, intitulé, étiquette et bandeau exactement ceux de l'oracle", (_, v) => {
    expect(vu(v)).toEqual(v.affichage)
  })
  it.each([
    ["portes_sans_entree", ["univ:ea785331ae9"]],
    ["devenir_sans_condition", ["psup:26129"]],
    ["niveau_sortie_seule", ["psup:26156"]],
    ["parcours_efface", ["psup:51917"]],
    ["peu_suivi", ["univ:ed51e2fcf34"]],
    ["partiel_par_an", ["univ:eb39fbd029e"]],
  ])("levier %s : les vecteurs rougissent, dont %j", (levier, dont) => {
    expect(ecarts()).toEqual([])
    __sabotage(levier)
    const e = ecarts()
    for (const id of dont) expect(e).toContain(id)
  })
})

describe("sections", () => {
  it("TBS : la section des places dit d'abord la portée, la fiche garde sa porte d'entrée", () => {
    const g = f("univ:ea785331ae9")
    const p = placesEcole(g.ecole!, g)!
    expect(p.avant).toEqual(["Aux concours de 2026, pour tout le programme, tous campus (ministère) :"])
    expect(p.lignes.find((l) => l.quand === "Après un bac+3")?.voies).toContain("380 au concours propre AST2")
  })
  it("bachelor de l'ESSEC : Parcoursup d'abord, près des places du ministère ; coût au total et par an", () => {
    const g = f("psup:26156")
    expect(placesEcole(g.ecole!, g)!.avant[0]).toBe("Sur Parcoursup, cette formation offrait 290 places en 2025.")
    expect(coutEcole(g.ecole!)).toEqual({ fort: "72 253 €", texte: " pour les 4 ans, soit 18 100 € par an en moyenne (tarif 2026).", apprentissage: null })
    expect(titreApres(g.ecole!)).toBe("APRÈS LE BACHELOR")
  })
  it("ISC Sport-Études : « dont 200 à Paris » sous sa porte, et les places dites celles du programme, pas du parcours", () => {
    const g = f("psup:51917")
    const p = placesEcole(g.ecole!, g)!
    expect(p.lignes[0].voies[0]).toBe("300 au concours propre (dont 200 à Paris)")
    expect(p.notes).toContain("Ces places sont celles de tout le programme, pas de ce parcours.")
    expect(p.notes).toContain(DEF_SUR_TITRES)
  })
  it("EGC : parts sans campus, la note dit que le ministère ne dit pas si elles s'ajoutent ; sans devenir ; « visé » expliqué", () => {
    const g = f("psup:12043")
    expect(placesEcole(g.ecole!, g)!.notes).toContain("Le ministère ne dit pas si les admissions sur titres s'ajoutent aux places du concours.")
    expect(devenirEcole(g.ecole!)).toBeNull()
    expect(SANS_DEVENIR).not.toMatch(/école ne publie/)
    expect(valeurEcole(g.ecole!)).toContain(DEF_VISE)
    expect(valeurEcole(g.ecole!).join(" ")).not.toMatch(/Code de l'éducation/)
  })
  it("GEM : prix partiel, années suivantes non publiées ; EM Strasbourg : gratuit en apprentissage ; ESSEC visé : fourchette", () => {
    expect(coutEcole(f("univ:eb39fbd029e").ecole!)?.texte).toMatch(/2 premières années .* années suivantes n'est pas publié/)
    expect(coutEcole(f("psup:26268").ecole!)?.apprentissage).toBe("Gratuit en apprentissage (selon l'école).")
    expect(coutEcole(f("univ:ed51e2fcf34").ecole!)?.fort).toBe("29 240 à 42 630 €")
  })
  it("devenir mal connu : l'avertissement, sans le mot « suivis » ; part non détaillée expliquée", () => {
    const d = devenirEcole(f("univ:ed51e2fcf34").ecole!)!
    expect(d.avertissement).toBe(MAL_CONNU)
    expect(d.note).not.toMatch(/suivis/)
    expect(d.definitions.length).toBe(1)
  })
  it("mode base seule : niveau et intitulé absents, pas de tuile de niveau ni de places du ministère", () => {
    const v = VECTEURS[3]
    const g = fiche({ ...v, ecole: { ...(v.ecole as object), niveau: null, titre: { ...(v.ecole as { titre: object }).titre, intitule: null } } })
    expect(titreEcole(g.ecole!).sous).toBeNull()
    expect(bandeau(g.ecole!, g).map((t) => t.libelle).some((l) => l.startsWith("places"))).toBe(false)
  })
})
