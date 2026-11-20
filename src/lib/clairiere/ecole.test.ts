/**
 * V3b, B536 (OrientIA docs/catalogue/v3b/PLAN-construction-couche1.md, C4) : les fiches d'écoles privées hors Parcoursup.
 * Fixtures tirées de VRAIES sorties du back (OrientIA docs/catalogue/v3b/front/fixtures_front_v3b.py), jamais écrites
 * à la main.
 *
 * Exigence de la mise en prod (Jarvis, 18/11) : ce front part AVANT le back, sans rien changer pour l'élève. Une valeur
 * de plus est acceptée (« ecole ») et jamais reçue tant que le back n'est pas déployé : les fiches et trames d'avant
 * passent à l'identique, et aucune ne porte de bloc d'école.
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import { FichesReponseSchema, FicheSchema, type Fiche } from "@/lib/api/fiches-schemas"
import { FormationsSchema } from "@/lib/api/forme-schemas"
import { placer } from "@/lib/panneau/durees"

import { libellePlateforme, selonEcole, selonUniversite } from "./fiche"

const lire = (nom: string) => JSON.parse(readFileSync(join(__dirname, "../api/__fixtures__", nom), "utf8"))
const REPONSE = lire("fiches_ecole_v3b.json")
const TRAME = lire("trame_ecole_v3b.json")
const fiche = (id: string): Fiche => FicheSchema.parse(REPONSE.fiches.find((f: { id: string }) => f.id === id))

const NEUVE = "univ:e503246ef39" // ESSEC, programme grande école, fiche neuve d'école
const ENRICHIE = "psup:26156" // bachelor de l'ESSEC, fiche Parcoursup enrichie
const APPRENTI = "psup_app:48138" // ASCENCIA, gratuit pour l'apprenti
const DAUPHINE = "univ:df136697919"
const SANS = "psup:25821" // fiche Parcoursup sans couche 1

describe("avant le déploiement du back : rien ne change pour l'élève", () => {
  const anciennes = ["fiches_reelles.json", "fiches_reelles_m2.json", "fiches_universite_v2t.json", "fiches_domaines_cas.json"]

  it.each(anciennes)("%s passe, sans bloc d'école, et chaque fiche garde son libellé de plateforme", (nom) => {
    const r = FichesReponseSchema.parse(lire(nom))
    for (const f of r.fiches) {
      expect(f.plateforme).not.toBe("ecole")
      expect(selonEcole(f)).toBeNull()
      expect(["MonMaster", "Parcoursup"].includes(libellePlateforme(f)) || libellePlateforme(f).startsWith("Voir sur le site de")).toBe(true)
    }
  })

  it("la trame d'avant passe, sans bloc « ecole »", () => {
    const t = FormationsSchema.parse(lire("trame_universite_v2t.json"))
    expect(t.blocs.map((b) => b.plateforme)).toEqual(["parcoursup", "monmaster", "universite"])
  })

  it("témoin : une plateforme inconnue reste refusée, l'énumération n'est pas ouverte à tout", () => {
    expect(FicheSchema.safeParse({ ...REPONSE.fiches[0], plateforme: "autre" }).success).toBe(false)
  })
})

describe("après le déploiement du back : les écoles s'affichent", () => {
  it("la réponse entière passe (sans « ecole » dans l'énumération, tout le lot tombait à null)", () => {
    expect(FichesReponseSchema.safeParse(REPONSE).success).toBe(true)
    expect(REPONSE.inconnus).toEqual([])
  })

  it("une fiche neuve d'école renvoie vers sa page Onisep, et porte ses lignes et ses sources", () => {
    const f = fiche(NEUVE)
    expect(f.plateforme).toBe("ecole")
    expect(libellePlateforme(f)).toBe("Voir sur l'Onisep")
    expect(libellePlateforme(f, true)).toBe("Onisep")
    expect(f.lien).toMatch(/^https:\/\/www\.onisep\.fr\//)
    const e = selonEcole(f)
    expect(e?.lignes[0]).toMatch(/^On y entre après/)
    expect(e?.lignes.some((l) => l.startsWith("Ce que vaut le diplôme"))).toBe(true)
    expect(e?.sources.length).toBeGreaterThan(0)
    expect(selonUniversite(f)).toEqual([])
  })

  it("le panneau ne montre jamais la consigne réservée au modèle (date du visa, D2)", () => {
    for (const f of REPONSE.fiches) for (const l of f.selon_ecole?.lignes ?? []) expect(l).not.toMatch(/à ne donner que si/)
  })

  it("une fiche Parcoursup enrichie garde Parcoursup et porte le bloc d'école ; une fiche sans couche 1 n'en porte pas", () => {
    expect(fiche(ENRICHIE).plateforme).toBe("parcoursup")
    expect(selonEcole(fiche(ENRICHIE))?.lignes.join(" ")).toMatch(/même valeur qu'une licence/)
    expect(selonEcole(fiche(SANS))).toBeNull()
    expect(fiche(DAUPHINE).plateforme).toBe("universite")
  })

  it("apprentissage : « gratuit pour l'apprenti » d'abord (R2)", () => {
    const prix = selonEcole(fiche(APPRENTI))?.lignes.find((l) => l.startsWith("Prix"))
    expect(prix).toMatch(/^Prix : gratuit pour l'apprenti/)
  })

  it("la trame a un bloc « ecole » à côté des autres", () => {
    const t = FormationsSchema.parse(TRAME)
    expect(t.blocs.map((b) => b.plateforme)).toEqual(["parcoursup", "universite", "ecole"])
  })

  it("une école n'a pas de barre sur la frise : le back n'envoie pas son année d'entrée (K3)", () => {
    const f = fiche(NEUVE)
    expect(f.annee ?? null).toBeNull()
    expect(placer({ type: f.type, type_libelle: f.type_libelle, espace: f.espace, annee: f.annee, lien: f.lien })).toBeNull()
  })
})
