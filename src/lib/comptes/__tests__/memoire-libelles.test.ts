// @vitest-environment node
/**
 * Les deux tables de « Ce que Claire sait de vous » face aux vecteurs du moteur (PLAN-SITE v4, 5.1 et 9.1 ; CONTRAT v1.7, 4 et 8.6).
 * Le fichier des vecteurs est copié à l'octet du dépôt du moteur (`docs/memoire/CONTRAT-memoire-vecteurs.json`, généré par
 * `gen_vecteurs_memoire.py`), jamais retapé : son sha est vérifié ici. Ce test rougit si les vecteurs gagnent ou perdent une clé de profil,
 * une liste fermée ou un code, sans que le site ait sa rubrique ou son libellé (même principe que M-P4 pour `listes.ts`).
 */
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import { CHAMPS_LISTES, CHAMPS_SIMPLES, valeurValide } from "../memoire"
import { CLASSE_VERS_PROFIL, GENRES, RUBRIQUES, VALEURS } from "../memoire-libelles"

const CHEMIN = join(process.cwd(), "docs/memoire/CONTRAT-memoire-vecteurs.json")
const brut = readFileSync(CHEMIN)
const vecteurs = JSON.parse(brut.toString("utf8"))

/** sha256 du fichier du moteur, OrientIA 8e22c0fd (PR #330), contrat v1.7. Le moteur change ses vecteurs : recopier le fichier ET cette valeur. */
const SHA_VECTEURS_MEMOIRE = "f52ad939384e8162e2691ddba81938556abf918b92732ddb2249cb6fb885f3d4"

/** M-F5 porte exprès un champ inconnu (« champ inconnu dans `profil` : ignoré, nommé ») : joué à part, le site le refuse aussi. */
const CHAMP_INCONNU = "M-F5"

/** Toutes les clés des objets rangés sous une clé `profil`, partout dans les vecteurs (envois, reprises, blocs mémoire), M-F5 à part. */
function clesDeProfil(x: unknown, sous = false, acc = new Set<string>()): Set<string> {
  if (Array.isArray(x)) x.forEach((y) => clesDeProfil(y, sous, acc))
  else if (x && typeof x === "object") {
    if ((x as { id?: unknown }).id === CHAMP_INCONNU) return acc
    for (const [k, v] of Object.entries(x)) {
      if (sous) acc.add(k)
      clesDeProfil(v, k === "profil", acc)
    }
  }
  return acc
}

describe("vecteurs de la mémoire, copie du moteur", () => {
  it("copie à l'octet, contrat v1.7", () => {
    expect(createHash("sha256").update(brut).digest("hex")).toBe(SHA_VECTEURS_MEMOIRE)
    expect(vecteurs.contrat).toBe("v1.7")
  })
})

describe("rubriques (table 5.1) et libellés (table 8.6)", () => {
  it("chaque clé de profil des vecteurs a sa rubrique, sauf `formations_citees` et `code_insee`, jamais affichés", () => {
    const cles = [...clesDeProfil(vecteurs)].filter((k) => k !== "formations_citees" && k !== "code_insee").sort()
    expect(cles.length).toBeGreaterThan(5) // une preuve sur zéro clé ne prouverait rien
    expect(cles.filter((k) => !(k in RUBRIQUES))).toEqual([])
  })

  it("M-F5 : le champ inconnu du vecteur n'a pas de rubrique, et le site refuse de l'écrire", () => {
    const v = vecteurs.forme.find((x: { id: string }) => x.id === CHAMP_INCONNU)
    const inconnus = Object.keys(v.entree.memoire.profil).filter((k) => !(k in RUBRIQUES))
    expect(inconnus).toEqual(["lycee"])
    expect(valeurValide("lycee", "Lycée du Parc")).toEqual({ ok: false })
  })

  it("les champs de la mémoire du site sont exactement les rubriques", () => {
    expect([...CHAMPS_SIMPLES, ...CHAMPS_LISTES].sort()).toEqual(Object.keys(RUBRIQUES).sort())
  })

  it("la table des valeurs est celle des vecteurs, à l'identique", () => {
    expect(VALEURS).toEqual(vecteurs.libelles)
  })

  it("chaque code de chaque liste fermée est accepté par le site, et un code inventé refusé", () => {
    const codes = Object.entries(vecteurs.libelles as Record<string, Record<string, string>>).flatMap(([champ, t]) => Object.keys(t).map((code) => [champ, code] as const))
    expect(codes.length).toBeGreaterThan(40)
    for (const [champ, code] of codes) {
      const valeur = champ === "pret_a_partir" ? code === "true" : code
      expect(valeurValide(champ, valeur), `${champ}=${code}`).toEqual({ ok: true, valeur })
    }
    for (const champ of Object.keys(vecteurs.libelles)) expect(valeurValide(champ, "code-invente").ok, champ).toBe(false)
  })

  it("les rubriques sont au vous (le site vouvoie) ; aucun tutoiement", () => {
    for (const r of Object.values(RUBRIQUES)) expect(r).not.toMatch(/(?<!\p{L})(tu|ton|ta|tes|toi)(?!\p{L})/iu)
  })
})

describe("ce que la feuille sait de chaque rubrique (lot 5)", () => {
  it("la classe du compte vue par le moteur : la table `correspondance.classes` des vecteurs, à l'identique", () => {
    const V = JSON.parse(readFileSync("docs/memoire/CONTRAT-memoire-vecteurs.json", "utf8"))
    expect(CLASSE_VERS_PROFIL).toEqual(Object.fromEntries(V.correspondance.classes.map((x: { classe: string; niveau_actuel: string | null; statut: string | null }) => [x.classe, { niveau_actuel: x.niveau_actuel, statut: x.statut }])))
  })

  it("chaque rubrique a son genre, et le genre dit vrai face aux schémas de memoire.ts (bornes comprises)", () => {
    expect(Object.keys(GENRES).sort()).toEqual(Object.keys(RUBRIQUES).sort())
    for (const [champ, g] of Object.entries(GENRES)) {
      if (g.genre === "texte") {
        expect([champ, valeurValide(champ, "é".repeat(g.max)).ok, valeurValide(champ, "é".repeat(g.max + 1)).ok]).toEqual([champ, true, false])
      } else if (g.genre === "fermee") {
        expect([champ, champ in VALEURS]).toEqual([champ, true])
      } else if (g.genre === "nombre") {
        expect([champ, valeurValide(champ, g.min).ok, valeurValide(champ, g.max).ok, valeurValide(champ, g.max + g.pas).ok]).toEqual([champ, true, true, false])
      } else if (g.genre === "booleen") {
        expect([champ, valeurValide(champ, true).ok, valeurValide(champ, "oui").ok]).toEqual([champ, true, false])
      } else {
        expect([champ, valeurValide(champ, { region: "Bretagne" }).ok]).toEqual([champ, true])
      }
    }
  })
})
