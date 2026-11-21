/**
 * Fiche d'école, variante B : les vecteurs du contrat, partagés avec le moteur (OrientIA
 * docs/catalogue/v3b/fiche_ecole_b/vecteurs.json, copie dans __fixtures__). Le site doit afficher exactement
 * `affichage` (titre, intitulé dessous, tuiles du bandeau) à partir de `ecole` et des places Parcoursup.
 * Levier CLAIRIERE_SABOTAGE=bandeau_additionne : la tuile des places additionne Parcoursup et le ministère (la faute
 * de la maquette, « 885 ») ; le test des vecteurs doit ROUGIR.
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import { EcoleSchema, FicheSchema, type Fiche } from "@/lib/api/fiches-schemas"

import { bandeau, coutEcole, devenirEcole, placesEcole, SANS_DEVENIR, titreApres, titreEcole } from "./ecole-b"

const V = JSON.parse(readFileSync(join(__dirname, "../api/__fixtures__/fiche_ecole_b_vecteurs.json"), "utf8"))
type Vecteur = { id: string; ecole: unknown; places_parcoursup: unknown; etablissement: string; affichage: { titre: string; sous_titre: string; bandeau: { valeur: string; libelle: string }[] } }
const VECTEURS: Vecteur[] = V.vecteurs

/** Une fiche minimale de la route qui porte le bloc du vecteur. */
const fiche = (v: Vecteur): Fiche =>
  FicheSchema.parse({
    id: v.id, espace: v.id.split(":")[0], plateforme: v.id.startsWith("univ:") ? "ecole" : "parcoursup", nom: "x", specialite: null,
    etablissement: v.etablissement, commune: null, statut: "Privé", apprentissage: false, type: "autre", type_libelle: null, domaine: null,
    lien: null, rubriques: v.places_parcoursup ? { places: v.places_parcoursup } : {}, absences: [], ecole: { ...(v.ecole as object), mode: "reference" },
  })

const bandeauVu = (f: Fiche) => {
  const b = bandeau(f.ecole!, f).map(({ valeur, libelle }) => ({ valeur, libelle }))
  if (process.env.CLAIRIERE_SABOTAGE !== "bandeau_additionne") return b
  const ps = f.rubriques.places?.valeur
  const ministere = (f.ecole!.places?.voies ?? []).reduce((s, x) => s + (x.nombre ?? 0), 0)
  return b.map((t) => (t.libelle.startsWith("places") && typeof ps === "number" ? { ...t, valeur: String(ps + ministere) } : t))
}

describe("vecteurs du contrat (partagés avec le moteur)", () => {
  it("7 vecteurs, tirés de la base des vecteurs du moteur", () => {
    expect(VECTEURS.map((v) => v.id)).toEqual(["psup:26156", "psup:26129", "psup:12043", "univ:e503246ef39", "psup:26125", "univ:ef185526a77", "univ:ed51e2fcf34"])
    expect(V._origine.base_sha_fichier).toBe("6c6761484548")
  })
  it.each(VECTEURS.map((v) => [v.id, v] as const))("%s : titre, intitulé et bandeau exactement ceux de l'oracle", (_, v) => {
    const f = fiche(v)
    expect(titreEcole(f.ecole!)).toEqual({ titre: v.affichage.titre, sous: v.affichage.sous_titre })
    expect(bandeauVu(f)).toEqual(v.affichage.bandeau)
  })
})

describe("sections", () => {
  const f = (id: string) => fiche(VECTEURS.find((v) => v.id === id)!)
  it("bachelor de l'ESSEC : coût, places par moment d'entrée, devenir en trois parts", () => {
    const e = f("psup:26156").ecole!
    expect(coutEcole(e)).toEqual({ fort: "72 253 €", texte: " pour les 4 ans, environ 18 000 € par an" })
    expect(placesEcole(e, f("psup:26156"))?.groupes).toEqual([
      { quand: "Après le bac", voies: ["620 au concours SESAME", "265 en admission internationale"] },
      { quand: "Après un bac+2", voies: ["10 sur titres (AST)"] },
    ])
    expect(devenirEcole(e)?.faits.map((x) => x.valeur)).toEqual(["8 %", "64 %", "28 %"])
    expect(titreApres(e)).toBe("APRÈS LE BACHELOR")
  })
  it("EGC sans devenir : pas de chiffres, la phrase d'absence ; repli du titre", () => {
    const e = f("psup:12043").ecole!
    expect(devenirEcole(e)).toBeNull()
    expect(SANS_DEVENIR).toMatch(/ne publie pas encore/)
    expect(titreApres(e)).toBe("APRÈS LE DIPLÔME")
    expect(e.titre.libelle.startsWith("Diplôme visé par l'État")).toBe(true)
  })
  it("fourchette de prix : la phrase de l'Onisep, sans total inventé ; « autre » > 50 % : avertissement", () => {
    const e = f("univ:ed51e2fcf34").ecole!
    expect(coutEcole(e)?.fort).toBeNull()
    expect(coutEcole(e)?.texte).toMatch(/^entre .* euros/)
    expect(devenirEcole(e)?.avertissement).toMatch(/Plus de la moitié/)
  })
  it("une porte sans nombre est dite « non communiqué », jamais 0", () => {
    const e = EcoleSchema.parse({ ...(VECTEURS[0].ecole as object), places: { portee: "programme", session: 2026, toute_ecole: false, voies: [{ colonne: "ast_2e_annee", voie: "non communiqué par l'école", nombre: null, debut_programme: 0, campus: null }] } })
    expect(placesEcole(e, fiche(VECTEURS[0]))?.groupes[0].voies).toEqual(["non communiqué"])
  })
  it("fiche hors Parcoursup : pas de renvoi au bloc Admission ; une admission sur dossier n'est pas un concours", () => {
    const g = f("univ:ed51e2fcf34")
    const p = placesEcole(g.ecole!, g)!
    expect(p.notes.join(" ")).not.toMatch(/bloc Admission/)
    expect(p.groupes.flatMap((x) => x.voies)).toEqual(["100 en admission sur dossier"])
    const b = f("psup:26156")
    expect(placesEcole(b.ecole!, b)!.notes.join(" ")).toMatch(/bloc Admission/)
  })
  it("mode base seule : niveau et intitulé absents, la tuile de niveau disparaît", () => {
    const v = VECTEURS[0]
    const g = fiche({ ...v, ecole: { ...(v.ecole as object), niveau: null, titre: { ...(v.ecole as { titre: object }).titre, intitule: null } } })
    expect(titreEcole(g.ecole!).sous).toBeNull()
    expect(bandeau(g.ecole!, g)[0].libelle).toBe("par an environ")
  })
})
