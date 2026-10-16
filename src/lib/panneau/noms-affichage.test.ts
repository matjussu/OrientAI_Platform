/**
 * Une seule règle pour afficher le nom d'une formation et son lieu (voie b de Matteo, 11169, étendue à tous les
 * affichages le 16/10) : mesurée sur les formations réelles des trames du moteur, et sur les noms écrits à la main dans
 * l'atelier, qui doivent passer inchangés (sinon les écrans comparés changeraient).
 *
 * NOMS_MESURE=<fichier.json> : écrit aussi le tableau avant/après (comptes par motif, 20 exemples, graine écrite).
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import { etablissementLisible, lieuLisible, nomLisible, type SourceNom } from "./noms"

type Carte = SourceNom & { id: string; etablissement?: string | null; commune?: string | null }

const RACINE = join(__dirname, "../../..")
const cartes = new Map<string, Carte>()
const parcourir = (x: unknown): void => {
  if (Array.isArray(x)) return x.forEach(parcourir)
  if (x && typeof x === "object") {
    const o = x as Record<string, unknown>
    if (o.type === "formations") for (const b of o.blocs as { formations: Carte[] }[]) for (const f of b.formations) cartes.set(f.id, f)
    Object.values(o).forEach(parcourir)
  }
}
for (const l of readFileSync(join(RACINE, "src/lib/api/__fixtures__/trames_v2f_72.jsonl"), "utf8").split("\n").filter(Boolean)) parcourir(JSON.parse(l))
const REELLES = [...cartes.values()]

/** Tirage reproductible (graine écrite) : générateur congruentiel de Park et Miller. */
function tirer<T>(t: T[], n: number, graine: number): T[] {
  let x = graine
  const copie = [...t]
  const out: T[] = []
  while (out.length < n && copie.length) {
    x = (x * 48271) % 2147483647
    out.push(copie.splice(x % copie.length, 1)[0])
  }
  return out
}
const GRAINE = 20261016

describe("Noms lisibles sur les formations réelles des trames (313)", () => {
  it("aucun nom ni lieu vide, et la règle est idempotente", () => {
    expect(REELLES.length).toBeGreaterThan(300)
    for (const f of REELLES) {
      const n = nomLisible(f)
      expect(n.trim(), f.id).not.toBe("")
      expect(nomLisible({ ...f, nom: n }), f.id).toBe(n)
      const l = lieuLisible(f.etablissement, f.commune)
      expect(lieuLisible(l, f.commune), f.id).toBe(l)
      if (f.etablissement) expect(etablissementLisible(f.etablissement).trim(), f.id).not.toBe("")
    }
  })

  it("comptes par motif (tableau écrit si NOMS_MESURE)", () => {
    const motif = {
      tiret: REELLES.filter((f) => / - /.test(f.nom) && nomLisible(f) !== f.nom).length,
      sigle: REELLES.filter((f) => f.etablissement && etablissementLisible(f.etablissement) !== f.etablissement).length,
      ville_en_double: REELLES.filter((f) => f.commune && !lieuLisible(f.etablissement, f.commune).endsWith(`, ${f.commune}`)).length,
      nom_inchange: REELLES.filter((f) => nomLisible(f) === f.nom).length,
    }
    expect(motif.tiret).toBeGreaterThan(0)
    if (process.env.NOMS_MESURE) {
      const exemples = tirer(REELLES, 20, GRAINE).map((f) => ({
        id: f.id, avant: { nom: f.nom, lieu: [f.etablissement, f.commune].filter(Boolean).join(", ") },
        apres: { nom: nomLisible(f), lieu: lieuLisible(f.etablissement, f.commune) },
      }))
      writeFileSync(process.env.NOMS_MESURE, JSON.stringify({ formations: REELLES.length, motif, graine: GRAINE, exemples }, null, 1))
    }
  })
})

describe("Noms et lieux écrits à la main dans l'atelier", () => {
  // Cartes (ordinateur et téléphone), barres de la frise, lignes du téléphone, carrousel de la page vide.
  const TYPES: Record<string, string> = { Licence: "licence", BUT: "but", "École d'ingénieurs": "ecole_ingenieur", licence: "licence", but: "but", ecole: "ecole_ingenieur" }
  const MOTIFS: [RegExp, string][] = [
    [/<p class="lieu"[^>]*>([^<]+)</g, ".carte-f .lieu"],
    [/class="barre [^"]*"[^>]*><b>[^<]+<\/b><span>([^<]+)</g, ".barre > span"],
    [/<span class="lieu-p">([^<]+)</g, ".lieu-p"],
    [/class="mini-carte"><div><b>[^<]+<\/b><span>([^<]+)</g, ".mini-carte span"],
  ]
  const ATELIER = join(RACINE, "docs/refonte-clairiere/atelier")
  const noms: { fichier: string; nom: string; type: string }[] = []
  const lieux: { fichier: string; selecteur: string; lieu: string }[] = []
  for (const fichier of readdirSync(ATELIER).filter((n) => n.endsWith(".dc.html"))) {
    const html = readFileSync(join(ATELIER, fichier), "utf8")
    for (const m of html.matchAll(/<li class="carte-f[^"]*">[\s\S]*?<h4[^>]*>([^<]+)<\/h4>[\s\S]*?class="etiq">([^<]+)</g))
      noms.push({ fichier, nom: m[1], type: TYPES[m[2]] ?? m[2] })
    for (const m of html.matchAll(/class="barre (licence|but|ecole)"[^>]*><b>([^<]+)<\/b>/g)) noms.push({ fichier, nom: m[2], type: TYPES[m[1]] })
    for (const [re, selecteur] of MOTIFS) for (const m of html.matchAll(re)) lieux.push({ fichier, selecteur, lieu: m[1] })
  }

  it("chaque nom de l'atelier passe tel quel", () => {
    expect(noms.length).toBeGreaterThan(10)
    const changes = noms.filter((r) => nomLisible({ nom: r.nom, type: r.type, espace: "psup" }) !== r.nom)
    expect(changes.map((r) => `${r.fichier} : ${r.nom} -> ${nomLisible({ nom: r.nom, type: r.type, espace: "psup" })}`)).toEqual([])
  })

  it("chaque lieu que la règle change est déclaré, avec le texte de la règle, dans la référence dérivée de son écran", () => {
    // Ville répétée retirée même là où l'atelier la répète (décision Jarvis 16/10) : l'écran comparé l'est contre
    // l'atelier dérivé (ecarts-acceptes-lot*.json, remplacer_texte). Un écran que la spec ne compare pas n'a pas d'entrée.
    // `lieux_invisibles` : lieux changés que l'écran comparé ne montre pas (mini-cartes cachées en mouvement réduit) ; les
    // remplacer ne change aucun pixel, la dérivation ne les porte donc pas (elle serait non minimale).
    type Remplacement = { selecteur: string; texte: string; par: string }
    const ecarts: Record<string, { derivation?: { remplacer_texte?: Remplacement[] }; lieux_invisibles?: Remplacement[] }> = {}
    for (const n of readdirSync(join(RACINE, "verify/clairiere")).filter((n) => /^ecarts-acceptes.*\.json$/.test(n)))
      Object.assign(ecarts, JSON.parse(readFileSync(join(RACINE, "verify/clairiere", n), "utf8")))
    // Levier de falsification : NOMS_ECARTS_SABOTAGE=1 retire la première déclaration de lieu ; le test doit rougir.
    if (process.env.NOMS_ECARTS_SABOTAGE) ecarts["Conv-3-formations-ordi.dc.html"].derivation!.remplacer_texte!.splice(-4, 1)
    const regle = (lieu: string) => {
      const k = lieu.lastIndexOf(", ")
      return k < 0 ? lieu : lieuLisible(lieu.slice(0, k), lieu.slice(k + 2))
    }
    const changes = lieux.filter((r) => regle(r.lieu) !== r.lieu)
    expect(changes.length, "aucun lieu changé : le relevé est-il aveugle ?").toBeGreaterThan(0)
    const declarations = (e: (typeof ecarts)[string]) => [...(e.derivation?.remplacer_texte ?? []), ...(e.lieux_invisibles ?? [])]
    const nonDeclares = changes.filter((r) => ecarts[r.fichier] && !declarations(ecarts[r.fichier]).some((d) => d.selecteur === r.selecteur && d.texte === r.lieu && d.par === regle(r.lieu)))
    expect(nonDeclares.map((r) => `${r.fichier} : ${r.lieu}`)).toEqual([])
    const declares = Object.entries(ecarts).flatMap(([fichier, e]) => declarations(e).filter((d) => lieux.some((r) => r.fichier === fichier && r.lieu === d.texte)).map((d) => ({ fichier, ...d })))
    expect(declares.filter((d) => d.par !== regle(d.texte)).map((d) => `${d.fichier} : ${d.texte} -> ${d.par}`)).toEqual([])
    expect(declares.length).toBe(changes.filter((r) => ecarts[r.fichier]).length)
  })
})
