/**
 * Stockage de « Mes possibilités » (OrientIA docs/panneau/CONTRAT-panneau.md, section 5.5 ; garanties G-P8 et G-P9).
 *
 * Chaque garantie a son contrôle (`ecarts*`), qui doit rendre une liste vide sur le code, et non vide sur une
 * implémentation sabotée injectée (règle 9) : stockage qui écrase l'illisible, rafraîchissement qui ignore la route
 * ou qui retire les formations disparues.
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import { FichesReponseSchema, type Fiche } from "@/lib/api/fiches-schemas"

import {
  basculer,
  CLE,
  CLE_ILLISIBLE,
  ecrire,
  instantaneDeLaFiche,
  lire,
  PLAFOND,
  rafraichir,
  remettre,
  type Possibilites,
  type Stockage,
} from "./possibilites"

const REPONSE = FichesReponseSchema.parse(
  JSON.parse(readFileSync(join(__dirname, "../api/__fixtures__/fiches_reelles.json"), "utf-8")),
)
const FICHES = new Map(REPONSE.fiches.map((f) => [f.id, f]))
const F = (id: string) => FICHES.get(id) as Fiche
const T0 = "2026-10-02T10:00:00.000Z"
const T1 = "2026-10-03T10:00:00.000Z"

function memoire(initial: Record<string, string> = {}): Stockage & { valeurs: Record<string, string> } {
  const valeurs = { ...initial }
  return { valeurs, getItem: (k) => valeurs[k] ?? null, setItem: (k, v) => void (valeurs[k] = v) }
}

const bloque: Stockage = {
  getItem: () => {
    throw new DOMException("bloqué", "SecurityError")
  },
  setItem: () => {
    throw new DOMException("bloqué", "SecurityError")
  },
}

function avec(...ids: string[]): Possibilites {
  return ids.reduce<Possibilites>((d, id) => basculer(d, id, instantaneDeLaFiche(F(id)), T0)!, { version: 1, items: [] })
}

// ─────────────────────────── G-P8 : lecture et écriture ───────────────────────────

type Lire = typeof lire
type Ecrire = typeof ecrire

function ecartsStockage(lireF: Lire, ecrireF: Ecrire): string[] {
  const out: string[] = []
  // Valeur illisible : lue comme vide, jamais écrasée sans copie préalable.
  for (const brut of ["{pas du json", JSON.stringify({ version: 99, items: [] }), JSON.stringify({ version: 1, items: "x" })]) {
    const s = memoire({ [CLE]: brut })
    const l = lireF(s)
    if (l.etat !== "illisible" || l.donnees.items.length !== 0) out.push(`lu autrement qu'illisible : ${brut}`)
    if (s.valeurs[CLE] !== brut) out.push("la lecture a modifié la valeur")
    ecrireF(s, avec("psup:5482"), l.etat)
    if (s.valeurs[CLE_ILLISIBLE] !== brut) out.push(`l'illisible n'a pas été copié avant écrasement : ${brut}`)
  }
  // Copie unique : un second écrasement ne remplace pas la première copie.
  const s = memoire({ [CLE]: "{a", [CLE_ILLISIBLE]: "{premiere" })
  ecrireF(s, avec("psup:5482"), "illisible")
  if (s.valeurs[CLE_ILLISIBLE] !== "{premiere") out.push("la copie de l'illisible a été remplacée")
  // Stockage bloqué : lu comme tel, écriture refusée sans lever.
  try {
    if (lireF(bloque).etat !== "bloque") out.push("stockage bloqué non reconnu")
    if (ecrireF(bloque, avec("psup:5482"), "bloque") !== false) out.push("écriture bloquée annoncée réussie")
    if (lireF(null).etat !== "bloque") out.push("stockage absent non reconnu")
  } catch {
    out.push("un stockage bloqué fait lever")
  }
  // Aller-retour.
  const ok = memoire()
  ecrireF(ok, avec("psup:5482", "mm:1603218DIU47"), "vide")
  const relu = lireF(ok)
  if (relu.etat !== "ok" || relu.donnees.items.map((i) => i.id).join() !== "psup:5482,mm:1603218DIU47") out.push("aller-retour faux")
  return out
}

describe("G-P8 : stockage illisible, bloqué, version inconnue", () => {
  it("le code tient chaque cas", () => {
    expect(ecartsStockage(lire, ecrire)).toEqual([])
  })

  it("levier : une écriture qui écrase l'illisible sans copie fait rougir le contrôle", () => {
    const ecraseur: Ecrire = (s, d) => {
      s?.setItem(CLE, JSON.stringify(d))
      return true
    }
    expect(ecartsStockage(lire, ecraseur).length).toBeGreaterThanOrEqual(3)
  })

  it("levier : une lecture qui lève sur un stockage bloqué fait rougir le contrôle", () => {
    const fragile: Lire = (s) => {
      if (!s) throw new Error("pas de stockage")
      return lire(s)
    }
    expect(ecartsStockage(fragile, ecrire)).toContain("un stockage bloqué fait lever")
  })
})

// ─────────────────────────── G-P9 : la route l'emporte, rien ne disparaît seul ───────────────────────────

type Rafraichir = typeof rafraichir

function ecartsRafraichir(r: Rafraichir): string[] {
  const out: string[] = []
  const vieux = avec("psup:5482", "psup:32042", "mm:1603218DIU47")
  // Instantané périmé : la route doit l'emporter.
  vieux.items[0] = { ...vieux.items[0], instantane: { ...vieux.items[0].instantane, taux_acces: { valeur: 1, session: "2019" } } }
  const fiches = new Map([["psup:5482", F("psup:5482")]])
  const apres = r(vieux, fiches, new Set(["psup:32042"]), T1)
  const a = apres.items.find((i) => i.id === "psup:5482")
  if (!a || a.instantane.taux_acces?.valeur !== F("psup:5482").rubriques.taux_acces?.valeur || a.maj_le !== T1) {
    out.push("la route n'a pas remplacé l'instantané")
  }
  const disparue = apres.items.find((i) => i.id === "psup:32042")
  if (!disparue) out.push("une formation inconnue de la base a été retirée")
  else if (disparue.disparue_le !== T1) out.push("une formation inconnue n'est pas marquée disparue")
  const nonTraitee = apres.items.find((i) => i.id === "mm:1603218DIU47")
  if (!nonTraitee || nonTraitee.maj_le !== T0 || nonTraitee.disparue_le) out.push("une formation non traitée a changé")
  if (apres.items.map((i) => i.id).join() !== "psup:5482,psup:32042,mm:1603218DIU47") out.push("ordre changé")
  // Une formation qui revient perd sa marque.
  const retour = r(apres, new Map([["psup:32042", F("psup:32042")]]), new Set(), T1)
  if (retour.items.find((i) => i.id === "psup:32042")?.disparue_le) out.push("la marque disparue reste après retour")
  return out
}

describe("G-P9 : rafraîchissement des instantanés", () => {
  it("le code : la route l'emporte, l'inconnue est marquée et gardée", () => {
    expect(ecartsRafraichir(rafraichir)).toEqual([])
  })

  it("levier : un rafraîchissement qui ignore la route fait rougir le contrôle", () => {
    expect(ecartsRafraichir((d) => d)).toContain("la route n'a pas remplacé l'instantané")
  })

  it("levier : un rafraîchissement qui retire les inconnues fait rougir le contrôle", () => {
    const retire: Rafraichir = (d, f, inconnus, t) => {
      const r = rafraichir(d, f, inconnus, t)
      return { ...r, items: r.items.filter((i) => !inconnus.has(i.id)) }
    }
    expect(ecartsRafraichir(retire)).toContain("une formation inconnue de la base a été retirée")
  })
})

describe("basculer, remettre, plafond", () => {
  it("ajoute en fin, retire, remet à sa place", () => {
    const d = avec("psup:5482", "psup:32042", "psup:32116")
    const retiree = basculer(d, "psup:32042", instantaneDeLaFiche(F("psup:32042")), T1)!
    expect(retiree.items.map((i) => i.id)).toEqual(["psup:5482", "psup:32116"])
    expect(remettre(retiree, d.items[1], 1).items.map((i) => i.id)).toEqual(["psup:5482", "psup:32042", "psup:32116"])
  })

  it(`au-delà de ${PLAFOND}, rien n'est ajouté`, () => {
    const plein: Possibilites = {
      version: 1,
      items: Array.from({ length: PLAFOND }, (_, k) => ({ id: `psup:${k}`, ajoute_le: T0, maj_le: T0, instantane: { nom: "x", espace: "psup" } })),
    }
    expect(basculer(plein, "psup:5482", instantaneDeLaFiche(F("psup:5482")), T1)).toBeNull()
  })

  it("instantané de la fiche réelle : type, domaine, taux et places de la base", () => {
    const i = instantaneDeLaFiche(F("psup:5482"))
    expect([i.type, i.domaine, i.taux_acces?.valeur, i.places?.valeur]).toEqual(["but", "informatique", 30, 78])
  })
})
