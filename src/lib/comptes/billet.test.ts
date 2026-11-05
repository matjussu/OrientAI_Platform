// @vitest-environment node
/** Le site signe ce que le moteur vérifie : mêmes vecteurs des deux côtés (contrat comptes, section 2). */
import { createHmac } from "node:crypto"
import { readFileSync } from "node:fs"

import { afterEach, describe, expect, it, vi } from "vitest"

import { billetDuTour, entreeAdresse, jourDeParis, signerBillet, sujetDe, tourIdDe } from "./billet"

const V = JSON.parse(readFileSync("docs/comptes/CONTRACT-vecteurs.json", "utf8"))
const SECRET = V.secrets_de_test.billet as string

const lire = (billet: string) => JSON.parse(Buffer.from(billet.split(".")[1], "base64url").toString("utf8"))
const signatureValide = (billet: string, secret: string) => {
  const [v, corps, sig] = billet.split(".")
  return createHmac("sha256", secret).update(`${v}.${corps}`).digest("base64url") === sig
}

describe("billet", () => {
  afterEach(() => vi.unstubAllEnvs())

  it("les vecteurs existent : une preuve sur zéro élément ne prouve rien", () => {
    expect(V.billets.filter((b: { valide: boolean }) => b.valide).length).toBe(6)
    expect(V.sujets.length).toBe(2)
  })

  it("rend les sujets et les tours des vecteurs", () => {
    for (const s of V.sujets) {
      expect(sujetDe(s.entree, V.secrets_de_test.sujet)).toBe(s.sujet)
      expect(tourIdDe(s.sujet, s.tour_cle, V.secrets_de_test.sujet)).toBe(s.tour_id)
    }
  })

  it("relit les vecteurs valides avec la même signature", () => {
    for (const b of V.billets.filter((x: { valide: boolean; id: string }) => x.valide && x.id !== "B5")) {
      expect(signatureValide(b.billet, SECRET)).toBe(true)
      expect(lire(b.billet)).toEqual(b.charge)
    }
    const b5 = V.billets.find((x: { id: string }) => x.id === "B5")
    expect(signatureValide(b5.billet, SECRET)).toBe(false)
    expect(signatureValide(b5.billet, V.secrets_de_test.billet_precedent)).toBe(true)
  })

  it("signe un billet qui respecte le contrat", () => {
    vi.stubEnv("CLAIRIERE_BILLET_SECRET", SECRET)
    vi.stubEnv("CLAIRIERE_SUJET_SECRET", V.secrets_de_test.sujet)
    const { billet, tourId, sujet } = billetDuTour({ tourCle: "cle-du-tour-1", cid: V.cid, entreeSujet: "compte:1", classe: "gratuit", mode: "quota", motifPause: "quarante", maintenant: 1000 })
    expect(signatureValide(billet!, SECRET)).toBe(true)
    expect(lire(billet!)).toEqual({ v: 1, tour_id: tourId, sujet, cid: V.cid, classe: "gratuit", mode: "quota", motif_pause: "quarante", iat: 1000, exp: 1300 })
  })

  it("garde un accent intact sous la signature", () => {
    const b = signerBillet({ note: "été" }, SECRET)
    expect(signatureValide(b, SECRET)).toBe(true)
    expect(lire(b).note).toBe("été")
  })

  it("la même clé donne le même tour, une autre clé un autre tour", () => {
    vi.stubEnv("CLAIRIERE_BILLET_SECRET", SECRET)
    vi.stubEnv("CLAIRIERE_SUJET_SECRET", V.secrets_de_test.sujet)
    const d = { cid: V.cid, entreeSujet: "compte:1", classe: "gratuit" as const, mode: "complet" as const }
    expect(billetDuTour({ ...d, tourCle: "a" }).tourId).toBe(billetDuTour({ ...d, tourCle: "a" }).tourId)
    expect(billetDuTour({ ...d, tourCle: "a" }).tourId).not.toBe(billetDuTour({ ...d, tourCle: "b" }).tourId)
  })

  it("sans secret : pas de billet, le moteur en décide", () => {
    vi.stubEnv("CLAIRIERE_BILLET_SECRET", "")
    expect(billetDuTour({ tourCle: "a", cid: V.cid, entreeSujet: "x", classe: "gratuit", mode: "complet" }).billet).toBeNull()
  })

  it("le jour est celui de Paris, et l'adresse réelle vient de l'en-tête de Vercel", () => {
    expect(jourDeParis(new Date("2026-11-05T23:30:00Z"))).toBe("2026-11-06")
    const h = new Headers({ "x-vercel-forwarded-for": "203.0.113.9", "x-forwarded-for": "1.1.1.1" })
    expect(entreeAdresse(h)).toContain("ip:203.0.113.9:")
  })
})
