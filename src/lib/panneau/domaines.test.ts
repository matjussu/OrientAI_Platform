/**
 * Domaines affichés (marche M2) : libellés gardés contre OrientIA `data/reference/domaines/affichage.csv` (copie et
 * sha), rangement depuis le bloc `domaines` ou, à défaut, l'affichage d'avant.
 */
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import { FichesReponseSchema } from "@/lib/api/fiches-schemas"
import { instantaneDeLaFiche } from "@/lib/storage/possibilites"

import { estDomaine, LIBELLE_DOMAINE, ORDRE_DOMAINES, rangement } from "./domaines"

// sha256 de OrientIA data/reference/domaines/affichage.csv (branche feat/domaines-m2, 03/10 : 12 libellés relus par
// Matteo, 11302). Si le back change ses libellés, recopier le fichier et mettre ce sha à jour, dans la même PR.
const SHA_AFFICHAGE_BACK = "27b8f3d45a38571cd7fe9b6ab228b2ef7ec31a749fb12bd47b23575b9053445b"
const BRUT = readFileSync(join(__dirname, "__fixtures__/affichage.csv"))
const LIGNES = BRUT.toString("utf8").trim().split("\n").slice(1).map((l) => l.split(";"))

const cas = FichesReponseSchema.parse(
  JSON.parse(readFileSync(join(__dirname, "../api/__fixtures__/fiches_domaines_cas.json"), "utf8")),
).fiches
const fiche = (id: string) => cas.find((f) => f.id === id)!

describe("libellés relus (P12)", () => {
  it("la copie est celle du back (sha256)", () => {
    expect(createHash("sha256").update(BRUT).digest("hex")).toBe(SHA_AFFICHAGE_BACK)
  })

  it("chaque libellé du front est celui du fichier relu, tous relus par Matteo, dans son ordre", () => {
    expect(LIGNES).toHaveLength(12)
    for (const [cle, libelle, , statut, relu_par] of LIGNES) {
      expect(estDomaine(cle)).toBe(true)
      expect(LIBELLE_DOMAINE[cle as keyof typeof LIBELLE_DOMAINE]).toBe(libelle)
      expect(statut).toBe("valide")
      expect(relu_par).toMatch(/^Matteo \(/)
    }
    const ordre = [...LIGNES].sort((a, b) => Number(a[2]) - Number(b[2])).map((l) => l[0])
    expect(ORDRE_DOMAINES.filter((d) => d !== "sci")).toEqual(ordre)
  })
})

describe("rangement", () => {
  it("cas de Matteo : principal Économie et gestion, Informatique en secondaire (psup:35342)", () => {
    expect(rangement(instantaneDeLaFiche(fiche("psup:35342")))).toEqual({
      principaux: ["eco_gestion"], secondaires: ["info"], double: false,
    })
  })

  it("licence de maths avec de l'info : Maths d'abord (psup:11638)", () => {
    const r = rangement(instantaneDeLaFiche(fiche("psup:11638")))
    expect(r.principaux).toEqual(["maths"])
    expect(r.secondaires).toContain("info")
  })

  it("double licence : deux principaux au même rang, et la marque", () => {
    // Ordre de l'intitulé, « Mathématiques / Informatique » (Matteo 11313), gardé tel que le back le rend.
    const r = rangement(instantaneDeLaFiche(fiche("psup:11477")))
    expect(r.principaux).toEqual(["maths", "info"])
    expect(r.double).toBe(true)
  })

  it("sans bloc : l'affichage d'avant (K2), et rien quand la base ne dit rien", () => {
    expect(rangement({ domaine: "sciences_fondamentales" })).toEqual({ principaux: ["sci"], secondaires: [], double: false })
    expect(rangement({ domaine: "cyber", domaines: null })).toEqual({ principaux: ["info"], secondaires: [], double: false })
    expect(rangement({})).toEqual({ principaux: [], secondaires: [], double: false })
  })

  it("clé inconnue du front : ignorée ; si elle laisse le bloc sans principal, l'affichage d'avant", () => {
    const bloc = { principaux: [{ cle: "astronomie" }], secondaires: [{ cle: "info" }], double_diplome: false }
    expect(rangement({ domaine: "sante", domaines: bloc })).toEqual({ principaux: ["sante"], secondaires: [], double: false })
  })

  it("un secondaire ne répète jamais un principal, et « double » exige deux principaux", () => {
    const bloc = {
      principaux: [{ cle: "info" }], secondaires: [{ cle: "info" }, { cle: "maths" }], double_diplome: true,
    }
    expect(rangement({ domaines: bloc })).toEqual({ principaux: ["info"], secondaires: ["maths"], double: false })
  })
})

