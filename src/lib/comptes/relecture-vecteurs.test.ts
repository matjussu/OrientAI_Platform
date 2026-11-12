// @vitest-environment node
/**
 * Contrat v2 (comptage et conversations gardées) : les vecteurs de Claudette 2 (docs/comptes/CONTRACT-vecteurs-relecture.json, sha256
 * eb9495419e8b, ordre 2026-11-12-1325), rejoués contre le code du site. Billets : même signature, même charge, et le bit tel que le site
 * l'émet. Avis : signature, solde (champs v1) et comptage (champs v2) lus à part. Copies : signature avec leur propre secret, taille, forme
 * stricte, filet.
 */
import { createHash, createHmac } from "node:crypto"
import { readFileSync } from "node:fs"

import { afterEach, describe, expect, it, vi } from "vitest"

import { AvisSchema, avisSigneValide, lireComptage, lireThemeSignalement, signatureValide, THEMES, THEMES_SIGNALEMENT } from "./avis"
import { billetDuTour } from "./billet"
import { COPIE_MAX_OCTETS, ETIQUETTES, lireCopie } from "./copie"

const BRUT = readFileSync("docs/comptes/CONTRACT-vecteurs-relecture.json")
const V = JSON.parse(BRUT.toString("utf8"))
const S = V.secrets_de_test as { billet: string; avis: string; copie: string }
const T = V.maintenant as number

type Billet = { id: string; billet: string; charge: unknown; valide: boolean; relecture_effective?: boolean; anomalie?: string | null; motif?: string }
type Avis = { id: string; corps: string; signature: string; site: "200" | "400" | "401"; solde: boolean; comptage: boolean }
type Copie = { id: string; corps: string; signature: string; entete: string; site: "204" | "400" | "401" | "413"; ecrit: boolean }

const lire = (b: string) => JSON.parse(Buffer.from(b.split(".")[1], "base64url").toString("utf8"))
const billetSigne = (b: string) => {
  const [v, corps, sig] = b.split(".")
  return createHmac("sha256", S.billet).update(`${v}.${corps}`).digest("base64url") === sig
}

/** Ce que la route des avis répond, sans base : signature, puis lecture. */
function recevoirAvis(a: Avis): { statut: number; comptage: boolean } {
  if (!avisSigneValide(a.corps, a.signature, T)) return { statut: 401, comptage: false }
  const brut = JSON.parse(a.corps)
  if (!AvisSchema.safeParse(brut).success) return { statut: 400, comptage: false }
  return { statut: 200, comptage: lireComptage(brut) !== null }
}

/** Ce que la route des copies répondra avant la base : taille, signature, forme, filet. `ecrit` : rien n'arrête la copie avant la revérification. */
function recevoirCopie(c: Copie): { statut: number; ecrit: boolean } {
  const l = lireCopie(c.corps)
  if (l.statut === 413) return { statut: 413, ecrit: false }
  if (!signatureValide(c.corps, c.signature, process.env.CLAIRIERE_COPIE_SECRET, T)) return { statut: 401, ecrit: false }
  if (l.statut === 400) return { statut: 400, ecrit: false }
  return { statut: 204, ecrit: l.filet.length === 0 }
}

describe("vecteurs du contrat v2", () => {
  afterEach(() => vi.unstubAllEnvs())

  it("sont ceux validés le 12/11 (une version changée se revalide), et en nombre : une preuve sur zéro élément ne prouve rien", () => {
    expect(createHash("sha256").update(BRUT).digest("hex").slice(0, 12)).toBe("eb9495419e8b")
    expect([V.billets.length, V.avis.length, V.copies.length, V.envois.length, V.effacements.length, V.signalements.length]).toEqual([11, 25, 14, 21, 7, 6])
    expect(V.themes_signalement).toEqual([...THEMES_SIGNALEMENT])
    expect(V.themes).toEqual([...THEMES])
    expect(Object.keys(V.etiquettes).sort()).toEqual([...ETIQUETTES].sort())
    expect(V.copie_max_octets).toBe(COPIE_MAX_OCTETS)
  })

  describe("billets", () => {
    it.each((V.billets as Billet[]).filter((b) => b.valide).map((b) => [b.id, b] as const))("%s : même signature, même charge", (_, b) => {
      expect(billetSigne(b.billet)).toBe(true)
      expect(lire(b.billet)).toEqual(b.charge)
    })

    it("le site n'émet que v 1, et un bit booléen ou rien (BR4, BR8 à BR11)", () => {
      vi.stubEnv("CLAIRIERE_BILLET_SECRET", S.billet)
      vi.stubEnv("CLAIRIERE_SUJET_SECRET", "secret-sujet")
      const base = { tourCle: "cle-du-tour-0001", cid: V.cid, entreeSujet: "compte:x", mode: "complet" as const, maintenant: T }
      const sans = lire(billetDuTour({ ...base, classe: "gratuit" }).billet!)
      expect(sans.v).toBe(1)
      expect("relecture" in sans).toBe(false)
      for (const relecture of [true, false]) {
        const c = lire(billetDuTour({ ...base, classe: "premium", relecture }).billet!)
        expect(c).toMatchObject({ v: 1, relecture })
        expect(typeof c.relecture).toBe("boolean")
      }
    })

    it("un visiteur ou un témoin ne porte jamais le bit levé, même demandé (BR5, BR6)", () => {
      vi.stubEnv("CLAIRIERE_BILLET_SECRET", S.billet)
      vi.stubEnv("CLAIRIERE_SUJET_SECRET", "secret-sujet")
      for (const classe of ["sans_compte", "temoin"] as const) {
        const c = lire(billetDuTour({ tourCle: "cle-du-tour-0001", cid: V.cid, entreeSujet: "ip:x", classe, mode: "complet", relecture: true, maintenant: T }).billet!)
        expect(c.relecture).toBe(false)
      }
    })
  })

  describe("avis", () => {
    it.each((V.avis as Avis[]).map((a) => [a.id, a] as const))("%s", (_, a) => {
      vi.stubEnv("CLAIRIERE_AVIS_SECRET", S.avis)
      const r = recevoirAvis(a)
      expect(String(r.statut)).toBe(a.site)
      expect(r.statut === 200).toBe(a.solde)
      expect(r.comptage).toBe(a.comptage)
    })
  })

  describe("copies", () => {
    it.each((V.copies as Copie[]).map((c) => [c.id, c] as const))("%s", (_, c) => {
      vi.stubEnv("CLAIRIERE_COPIE_SECRET", S.copie)
      expect(c.entete).toBe("x-clairiere-copie")
      const r = recevoirCopie(c)
      expect(String(r.statut)).toBe(c.site)
      expect(r.ecrit).toBe(c.ecrit)
    })

    it("une copie ne porte plus `outils` : une seule source, etapes[].outil (remarque a)", () => {
      const cp1 = V.copies.find((c: Copie) => c.id === "CP1")
      expect("outils" in JSON.parse(cp1.corps)).toBe(false)
      expect(lireCopie(JSON.stringify({ ...JSON.parse(cp1.corps), outils: ["lire_fiche"] })).statut).toBe(400)
    })

    it("amendement H : les deux empreintes sont requises et portées par chaque copie valide (CP-R9, CP-R10 refusées)", () => {
      for (const id of ["CP1", "CP2", "CP3", "CP4"]) {
        const corps = JSON.parse(V.copies.find((c: Copie) => c.id === id).corps)
        expect(corps.consigne_classement_sha).toMatch(/^[0-9a-f]{12}$/)
        expect(corps.caviardage_sha).toMatch(/^[0-9a-f]{12}$/)
      }
      const cp1 = JSON.parse(V.copies.find((c: Copie) => c.id === "CP1").corps)
      delete cp1.caviardage_sha
      expect(lireCopie(JSON.stringify(cp1)).statut).toBe(400)
    })

    it("le filet ne prend ni une note, ni une année, ni une étiquette (CP1 à CP4 passent)", () => {
      for (const id of ["CP1", "CP2", "CP3", "CP4"]) {
        const l = lireCopie(V.copies.find((c: Copie) => c.id === id).corps)
        expect(l.statut === 204 && l.filet).toEqual([])
      }
    })
  })

  describe("signalements (E1, choix b)", () => {
    type Sig = { cas: string; reponse: { theme?: string } }
    it.each((V.signalements as Sig[]).map((x) => [x.cas, x] as const))("%s : le site lit le thème rendu", (_, x) => {
      // Sans clé `theme` (moteur en `off`, réponse du contrat C3) : rien n'est compté.
      expect(lireThemeSignalement(x.reponse)).toBe(x.reponse.theme ?? null)
    })
    it("« inconnu » seulement dans la réponse à un signalement, jamais dans un avis", () => {
      expect(lireThemeSignalement({ id: "x", theme: "inconnu" })).toBe("inconnu")
      const av1 = JSON.parse(V.avis.find((a: Avis) => a.id === "AV1").corps)
      expect(lireComptage({ ...av1, theme: "inconnu" })).toBeNull()
      expect(lireThemeSignalement({ id: "x", theme: "sante" })).toBeNull()
      expect(lireThemeSignalement({ id: "x" })).toBeNull()
    })
  })
})
