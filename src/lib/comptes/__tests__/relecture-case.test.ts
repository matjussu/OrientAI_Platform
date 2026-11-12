// @vitest-environment node
/**
 * La case « Aider à améliorer Claire » (ordre 2026-11-12-1325, lot 0), sur un vrai PostgreSQL et par les vraies routes. Garanties : majeur coché
 * d'avance, 15-17 ans vide, case jamais montrée ni écrite à un mineur tant que `CLAIRIERE_RELECTURE` n'est pas posée, chaque geste écrit dans
 * `consentements` avec la version du texte, la dernière ligne fait foi. Leviers : `relecture_mineur_cochee`, `relecture_fermee_ecrite` (règle 9).
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { anniversaire, aujourdhuiParis } from "../age"
import { oublierAuth } from "../auth"
import { base } from "../base"
import { VERSION_RELECTURE } from "../relecture"
import type { Sabotage } from "../sabotage"
import { creerBaseDeTest, monterEnv } from "./base-test"
import { appeler, connecter, inscrire } from "./parcours"

let supprimer: () => Promise<void>
let url: string
beforeAll(async () => {
  const b = await creerBaseDeTest()
  supprimer = b.supprimer
  url = b.url
}, 60_000)
afterAll(async () => supprimer())
beforeEach(() => {
  monterEnv(url)
  delete process.env.CLAIRIERE_RELECTURE
})
afterEach(() => {
  vi.restoreAllMocks()
  delete process.env.CLAIRIERE_RELECTURE
  delete process.env.CLAIRIERE_SABOTAGE_COMPTES
  oublierAuth()
})
const saboter = (s: Sabotage) => (process.env.CLAIRIERE_SABOTAGE_COMPTES = s)

/** Une naissance `ans` années avant aujourd'hui, décalée de `moisEnPlus` mois (MINEUR : 16 ans et demi). */
const neIlYa = (ans: number, moisEnPlus = 0) => {
  const [a, m, j] = aujourdhuiParis().split("-").map(Number)
  const d = new Date(Date.UTC(a - ans, m - 1 - moisEnPlus, Math.min(j, 28)))
  return d.toISOString().slice(0, 10)
}
const MAJEUR = () => neIlYa(25)
const MINEUR = () => neIlYa(17, -6)

const moi = async (cookie: string) => (await appeler("GET", "/v1/moi", undefined, cookie)).corps
const lignes = async (compteId: string) =>
  (await base().query("SELECT sujet, version_texte, valeur FROM consentements WHERE compte_id = $1 AND sujet = 'relecture' ORDER BY id", [compteId])).rows

describe("majeur : cochée d'avance, décochable", () => {
  it("cochée sans aucune ligne écrite : personne n'a coché à sa place", async () => {
    const c = await inscrire(MAJEUR(), "Licence 3", "Droit")
    expect(await moi(c.cookie)).toMatchObject({ relecture: true, relecture_montree: true })
    expect(await lignes(c.id)).toEqual([])
  })

  it("décocher puis recocher : chaque geste écrit avec la version du texte, la dernière ligne fait foi", async () => {
    const c = await inscrire(MAJEUR(), "Licence 3", "Droit")
    const off = await appeler("PATCH", "/v1/profil", { relecture: false }, c.cookie)
    expect(off.statut).toBe(200)
    expect(off.corps).toMatchObject({ relecture: false, relecture_montree: true })
    expect(await moi(c.cookie)).toMatchObject({ relecture: false })
    await appeler("PATCH", "/v1/profil", { relecture: true }, c.cookie)
    expect(await moi(c.cookie)).toMatchObject({ relecture: true })
    expect(await lignes(c.id)).toEqual([
      { sujet: "relecture", version_texte: VERSION_RELECTURE, valeur: false },
      { sujet: "relecture", version_texte: VERSION_RELECTURE, valeur: true },
    ])
  })

  it("variable posée ou non, la règle des majeurs ne change pas", async () => {
    process.env.CLAIRIERE_RELECTURE = "on"
    const c = await inscrire(MAJEUR(), "Licence 3", "Droit")
    expect(await moi(c.cookie)).toMatchObject({ relecture: true, relecture_montree: true })
  })
})

describe("15-17 ans : case vide, qu'ils cochent eux-mêmes", () => {
  it("variable absente : case pas montrée, et un appel direct ne l'écrit pas", async () => {
    const c = await inscrire(MINEUR())
    expect(await moi(c.cookie)).toMatchObject({ mineur: true, relecture: false, relecture_montree: false })
    const r = await appeler("PATCH", "/v1/profil", { relecture: true }, c.cookie)
    expect(r.statut).toBe(400)
    expect(await lignes(c.id)).toEqual([])
    expect(await moi(c.cookie)).toMatchObject({ relecture: false })
  })

  it("variable posée : case montrée et vide, cochée par l'élève, puis décochée", async () => {
    process.env.CLAIRIERE_RELECTURE = "on"
    const c = await inscrire(MINEUR())
    expect(await moi(c.cookie)).toMatchObject({ mineur: true, relecture: false, relecture_montree: true })
    expect((await appeler("PATCH", "/v1/profil", { relecture: true }, c.cookie)).corps).toMatchObject({ relecture: true })
    expect((await appeler("PATCH", "/v1/profil", { relecture: false }, c.cookie)).corps).toMatchObject({ relecture: false })
    expect((await lignes(c.id)).map((l) => l.valeur)).toEqual([true, false])
  })

  it("une coche de mineur ne vaut plus rien si la variable retombe", async () => {
    process.env.CLAIRIERE_RELECTURE = "on"
    const c = await inscrire(MINEUR())
    await appeler("PATCH", "/v1/profil", { relecture: true }, c.cookie)
    delete process.env.CLAIRIERE_RELECTURE
    expect(await moi(c.cookie)).toMatchObject({ relecture: false, relecture_montree: false })
  })

  it("à 18 ans, la règle des majeurs : sans geste, cochée ; un refus d'avant 18 ans tient", async () => {
    process.env.CLAIRIERE_RELECTURE = "on"
    const sans = await inscrire(MINEUR())
    const refus = await inscrire(MINEUR())
    await appeler("PATCH", "/v1/profil", { relecture: false }, refus.cookie)
    await base().query("UPDATE profils SET majeur_le = (now() AT TIME ZONE 'Europe/Paris')::date WHERE compte_id = ANY($1)", [[sans.id, refus.id]])
    delete process.env.CLAIRIERE_RELECTURE
    expect(await moi(sans.cookie)).toMatchObject({ relecture: true, relecture_montree: true })
    expect(await moi(refus.cookie)).toMatchObject({ relecture: false, relecture_montree: true })
  })

  it("18 ans depuis quelques jours : `majeur_le` arrondi au mois suivant, la règle des 15-17 ans tient jusque-là", async () => {
    const [a, m, j] = aujourdhuiParis().split("-").map(Number)
    if (j === 1) return // le 1er du mois, l'arrondi tombe aujourd'hui : rien à mesurer ce jour-là
    const naissance = `${a - 18}-${String(m).padStart(2, "0")}-01`
    expect(anniversaire(naissance, 18) <= aujourdhuiParis()).toBe(true)
    const c = await inscrire(naissance, "Licence 1", "Droit")
    expect(await moi(c.cookie)).toMatchObject({ mineur: false, relecture: false, relecture_montree: false })
  })
})

describe("âge inconnu", () => {
  it("inscription pas finie : ni montrée, ni écrite", async () => {
    const c = await connecter()
    expect(await moi(c.cookie)).toMatchObject({ relecture: false, relecture_montree: false })
    expect((await appeler("PATCH", "/v1/profil", { relecture: true }, c.cookie)).statut).toBe(400)
    expect(await lignes(c.id)).toEqual([])
  })
})

describe("leviers (règle 9) : chaque garantie rougit sur son défaut", () => {
  it("relecture_mineur_cochee : un 15-17 ans sans geste passe coché", async () => {
    process.env.CLAIRIERE_RELECTURE = "on"
    saboter("relecture_mineur_cochee")
    const c = await inscrire(MINEUR())
    expect(await moi(c.cookie)).toMatchObject({ mineur: true, relecture: true })
  })

  it("relecture_fermee_ecrite : la case d'un mineur s'écrit sans la variable", async () => {
    saboter("relecture_fermee_ecrite")
    const c = await inscrire(MINEUR())
    expect((await appeler("PATCH", "/v1/profil", { relecture: true }, c.cookie)).statut).toBe(200)
    expect(await lignes(c.id)).toHaveLength(1)
  })
})
