/**
 * F1 du lot Dauphine (OrientIA docs/universites/dauphine/lot/CONCEPTION-F1.md) : les fiches lues sur le site d'une
 * université s'affichent comme les autres. Fixtures tirées de VRAIES sorties du back v2t
 * (OrientIA scripts/universites/fixtures_front_f1.py), jamais écrites à la main.
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import { FichesReponseSchema, FicheSchema, type Fiche } from "@/lib/api/fiches-schemas"
import { FormationsSchema } from "@/lib/api/forme-schemas"
import { placer } from "@/lib/panneau/durees"

import { etiquettes, libellePlateforme, selonUniversite } from "./fiche"

const lire = (nom: string) => JSON.parse(readFileSync(join(__dirname, "../api/__fixtures__", nom), "utf8"))
const REPONSE = lire("fiches_universite_v2t.json")
const TRAME = lire("trame_universite_v2t.json")
const fiche = (id: string): Fiche => FicheSchema.parse(REPONSE.fiches.find((f: { id: string }) => f.id === id))

const L2 = "univ:df136697919"
const M1_FINANCE = "univ:d4dd8ad0ceb"
const MIAGE = "mm:2500012P38ZU"

describe("route des fiches : une fiche d'université passe le schéma, et le lot avec elle", () => {
  it("la réponse entière passe (avant F1, une seule fiche « universite » faisait rendre null à tout le lot)", () => {
    expect(FichesReponseSchema.safeParse(REPONSE).success).toBe(true)
    expect(REPONSE.inconnus).toEqual([])
  })

  it("témoin : une plateforme inconnue reste refusée, l'énumération n'est pas ouverte à tout", () => {
    const f = { ...REPONSE.fiches.find((x: { id: string }) => x.id === L2), plateforme: "autre" }
    expect(FicheSchema.safeParse(f).success).toBe(false)
  })

  it("les fiches publiées avant F1 passent toujours (aucun champ obligatoire ajouté)", () => {
    const anciennes = JSON.parse(readFileSync(join(__dirname, "../api/__fixtures__/fiches_reelles.json"), "utf8"))
    expect(FichesReponseSchema.safeParse(anciennes).success).toBe(true)
  })

  it("le bouton du pied renvoie vers le site de l'université, à la page de la fiche", () => {
    const f = fiche(L2)
    expect(f.plateforme).toBe("universite")
    expect(libellePlateforme(f)).toBe("Voir sur le site de Dauphine")      // nom d'usage lu dans la donnée (13863)
    expect(libellePlateforme(f, true)).toBe("Site de Dauphine")             // téléphone : forme courte
    expect(f.lien).toMatch(/^https:\/\/dauphine\.psl\.eu\/formations\//)
    expect(libellePlateforme(fiche(MIAGE))).toBe("MonMaster")
  })

  it("chaque valeur « selon l'université » a sa page en source, aussi pour une fiche MonMaster présente sur le site", () => {
    for (const id of [L2, M1_FINANCE, MIAGE]) {
      const selon = selonUniversite(fiche(id))
      expect(selon.length).toBeGreaterThan(0)
      for (const x of selon) expect(x.source?.url).toMatch(/^https:\/\/dauphine\.psl\.eu\//)
    }
  })

  it("la capacité du site n'est jamais une rubrique nationale (« places ») d'une fiche d'université", () => {
    expect(fiche(L2).rubriques.places).toBeUndefined()
    expect(fiche(MIAGE).rubriques.places).toBeDefined()                  // la capacité MonMaster reste la sienne
  })
})

describe("trame : un bloc « universite » à côté des autres", () => {
  it("la trame entière passe, avec un bloc par plateforme", () => {
    const t = FormationsSchema.parse(TRAME)
    expect(t.blocs.map((b) => b.plateforme)).toEqual(["parcoursup", "monmaster", "universite"])
  })
})

describe("frise : une fiche d'université est placée par son année, sourcée par sa page", () => {
  it("L2 = bac+2, avec la page de la fiche pour source", () => {
    const f = fiche(L2)
    const p = placer({ type: f.type, type_libelle: f.type_libelle, espace: f.espace, annee: f.annee, lien: f.lien })
    expect(p?.annees).toEqual([2, 2])
    expect(p?.source.url).toBe(f.lien)
    expect(etiquettes(f).map((e) => e.texte)).toContain("bac+2")
  })

  it("sans année lue, pas de barre (K3 : jamais une durée sans source)", () => {
    expect(placer({ type: "autre", espace: "univ", annee: null, lien: "https://dauphine.psl.eu/x" })).toBeNull()
  })
})
