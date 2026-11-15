// @vitest-environment node
/**
 * Ma liste sur le compte (ordre 2026-11-14-1855, lot 2 ; PLAN-SITE v4, section 3), sur un vrai PostgreSQL et par les vraies routes.
 * Vecteurs côté site : M-L3 (liste pleine, ajout de Claire refusé et compté), M-L4 (fiche introuvable, refusé et compté, le reste appliqué).
 * Leviers (règle 9), chacun fait apparaître son défaut : `liste_en_clair`, `liste_sans_version`, `liste_sans_plafond`.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest"

import type { Instantane, Item } from "@/lib/storage/possibilites"

import { oublierAuth } from "../auth"
import { base } from "../base"
import { hacher } from "../compteur"
import { appliquerClaire, changerListe, lireListe, type ListeCompte } from "../liste"
import type { Sabotage } from "../sabotage"
import { creerBaseDeTest, monterEnv } from "./base-test"
import { appeler, inscrire } from "./parcours"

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
  process.env.CLAIRIERE_MEMOIRE = "on"
})
afterEach(() => {
  delete process.env.CLAIRIERE_MEMOIRE
  delete process.env.CLAIRIERE_SABOTAGE_COMPTES
  oublierAuth()
})
const saboter = (s: Sabotage) => (process.env.CLAIRIERE_SABOTAGE_COMPTES = s)

type Eleve = Awaited<ReturnType<typeof inscrire>>
const inst = (nom: string): Instantane => ({ nom, espace: "parcoursup", etablissement: "IUT de Lyon", commune: "Lyon" })
const item = (id: string, nom = `Formation ${id}`): Item => ({ id, ajoute_le: "2026-11-01T10:00:00.000Z", maj_le: "2026-11-01T10:00:00.000Z", instantane: inst(nom) })
const geste = (e: Eleve, corps: unknown) => appeler("POST", "/v1/liste/gestes", corps, e.cookie)
const ids = (corps: { items: { id: string }[] }) => corps.items.map((i) => i.id)
/** Une liste de `n` formations posée d'un coup, par l'import (plus court que 200 gestes). */
const remplir = (e: Eleve, n: number, prefixe = "psup:") => appeler("POST", "/v1/liste/import", { items: Array.from({ length: n }, (_, k) => item(`${prefixe}${k + 1}`)) }, e.cookie)

describe("fermée sans CLAIRIERE_MEMOIRE=on", () => {
  it("routes en 404, `/moi` dit `liste_compte: false` ; allumée : `true`", async () => {
    const e = await inscrire()
    delete process.env.CLAIRIERE_MEMOIRE
    expect((await appeler("GET", "/v1/liste", undefined, e.cookie)).statut).toBe(404)
    expect((await geste(e, { geste: "ajouter", id: "psup:1", instantane: inst("BUT") })).statut).toBe(404)
    expect((await appeler("GET", "/v1/moi", undefined, e.cookie)).corps.liste_compte).toBe(false)
    process.env.CLAIRIERE_MEMOIRE = "on"
    expect((await appeler("GET", "/v1/moi", undefined, e.cookie)).corps.liste_compte).toBe(true)
    expect((await appeler("GET", "/v1/moi")).corps.liste_compte).toBe(false)
  })
})

describe("les gestes de l'élève", () => {
  it("ajouter, doublon sans effet, retirer, remettre à sa place ; tout d'origine `eleve`", async () => {
    const e = await inscrire()
    await geste(e, { geste: "ajouter", id: "psup:1", instantane: inst("BUT informatique") })
    await geste(e, { geste: "ajouter", id: "psup:2", instantane: inst("BTS SIO") })
    expect(ids((await geste(e, { geste: "ajouter", id: "psup:1", instantane: inst("BUT informatique") })).corps)).toEqual(["psup:1", "psup:2"])
    const apres = (await geste(e, { geste: "retirer", id: "psup:1" })).corps
    expect(ids(apres)).toEqual(["psup:2"])
    const remis = (await geste(e, { geste: "remettre", item: { ...item("psup:1", "BUT informatique"), origine: "claire" }, rang: 0 })).corps
    expect(remis.items.map((i: { id: string; origine: string }) => [i.id, i.origine])).toEqual([["psup:1", "eleve"], ["psup:2", "eleve"]])
    expect(ids((await appeler("GET", "/v1/liste", undefined, e.cookie)).corps)).toEqual(["psup:1", "psup:2"])
  })

  it("rafraîchir : la route des fiches l'emporte, une fiche disparue est marquée, jamais retirée ; un id absent est ignoré", async () => {
    const e = await inscrire()
    await geste(e, { geste: "ajouter", id: "psup:1", instantane: inst("Ancien nom") })
    const r = (await geste(e, { geste: "rafraichir", items: [
      { id: "psup:1", instantane: inst("Nouveau nom"), maj_le: "2026-11-14T10:00:00.000Z", disparue_le: "2026-11-14T10:00:00.000Z" },
      { id: "psup:9", instantane: inst("Pas dans la liste"), maj_le: "2026-11-14T10:00:00.000Z" },
    ] })).corps
    expect(r.items).toEqual([expect.objectContaining({ id: "psup:1", instantane: inst("Nouveau nom"), disparue_le: "2026-11-14T10:00:00.000Z" })])
  })

  it("plafond 200 : le 201e est refusé, 409 `LISTE_PLEINE` avec la liste ; levier `liste_sans_plafond` : accepté", async () => {
    const e = await inscrire()
    expect((await remplir(e, 200)).corps).toMatchObject({ ajoutees: 200, refusees: 0 })
    const plein = await geste(e, { geste: "ajouter", id: "psup:201", instantane: inst("De trop") })
    expect([plein.statut, plein.corps.code, plein.corps.items.length]).toEqual([409, "LISTE_PLEINE", 200])
    saboter("liste_sans_plafond")
    expect((await geste(e, { geste: "ajouter", id: "psup:201", instantane: inst("De trop") })).corps.items.length).toBe(201)
  })

  it("un geste mal formé est refusé", async () => {
    const e = await inscrire()
    expect((await geste(e, { geste: "ajouter", id: "psup:1" })).statut).toBe(400)
    expect((await geste(e, { geste: "vider" })).statut).toBe(400)
    expect((await geste(e, { geste: "ajouter", id: "x".repeat(61), instantane: inst("BUT") })).statut).toBe(400)
  })
})

describe("la reprise de l'appareil (QS-8)", () => {
  it("union par identifiant, la liste du compte d'abord, plafond 200, origine `eleve`", async () => {
    const e = await inscrire()
    await geste(e, { geste: "ajouter", id: "psup:1", instantane: inst("Du compte") })
    const r = (await appeler("POST", "/v1/liste/import", { items: [item("psup:1", "De l'appareil"), item("mm:2"), item("univ:3")] }, e.cookie)).corps
    expect(r).toMatchObject({ ajoutees: 2, refusees: 0 })
    expect(r.items.map((i: { id: string; instantane: { nom: string }; origine: string }) => [i.id, i.instantane.nom, i.origine])).toEqual([
      ["psup:1", "Du compte", "eleve"],
      ["mm:2", "Formation mm:2", "eleve"],
      ["univ:3", "Formation univ:3", "eleve"],
    ])
    const f = await inscrire()
    await remplir(f, 199)
    expect((await remplir(f, 3, "mm:")).corps).toMatchObject({ ajoutees: 1, refusees: 2 })
  })
})

describe("stockage", () => {
  it("chiffrée ; levier `liste_en_clair` : le nom se lit dans la base", async () => {
    const e = await inscrire()
    await geste(e, { geste: "ajouter", id: "psup:1", instantane: inst("Licence de géographie") })
    const ligne = async () => (await base().query("SELECT donnees_chiffrees FROM listes WHERE compte_id = $1", [e.id])).rows[0].donnees_chiffrees as string
    expect(await ligne()).not.toContain("géographie")
    saboter("liste_en_clair")
    await geste(e, { geste: "ajouter", id: "psup:2", instantane: inst("Licence d'histoire") })
    expect(await ligne()).toContain("histoire")
  })

  /** Claire ajoute (envoi signé) pendant que l'élève retire : aucun des deux gestes ne se perd. */
  async function croisees(compteId: string) {
    await changerListe(compteId, (l, le) => ({ l: appliquerClaire(l, { ajouts: [{ id: "psup:1", instantane: inst("A") }], retraits: [] }, "c", le).l, r: null }))
    let fait = false
    await changerListe(compteId, (l, le) => ({ l: { ...l, items: l.items.filter((i) => i.id !== "psup:1") }, r: le }), {
      apresLecture: async () => {
        if (fait) return
        fait = true
        await changerListe(compteId, (l, le) => ({ l: appliquerClaire(l, { ajouts: [{ id: "psup:2", instantane: inst("B") }], retraits: [] }, "c", le).l, r: null }))
      },
    })
    return (await lireListe(compteId)).items.map((i) => i.id)
  }
  it("écriture conditionnelle ; levier `liste_sans_version` : l'ajout de Claire est écrasé", async () => {
    expect(await croisees((await inscrire()).id)).toEqual(["psup:2"])
    saboter("liste_sans_version")
    expect(await croisees((await inscrire()).id)).toEqual([])
  })
})

describe("ce que Claire fait (par l'envoi, lot 3)", () => {
  const le = "2026-11-14T10:00:00.000Z"
  const vide: ListeCompte = { version: 1, items: [] }

  it("M-L4 : fiche introuvable, ajout refusé et compté, le reste appliqué", () => {
    const { l, r } = appliquerClaire(vide, { ajouts: [{ id: "psup:1", instantane: inst("A") }, { id: "psup:404", instantane: null }], retraits: [] }, hacher("conv"), le)
    expect(r).toEqual({ ajoutees: ["psup:1"], pleine: [], introuvables: ["psup:404"], retirees: [] })
    expect(l.items).toEqual([expect.objectContaining({ id: "psup:1", origine: "claire", conversation: hacher("conv") })])
  })

  it("M-L3 : liste à 200, ajout refusé et compté ; un retrait passe ; levier `liste_sans_plafond` : ajouté", () => {
    const pleine: ListeCompte = { version: 1, items: Array.from({ length: 200 }, (_, k) => ({ ...item(`psup:${k + 1}`), origine: "eleve" as const, conversation: null })) }
    expect(appliquerClaire(pleine, { ajouts: [{ id: "mm:1", instantane: inst("A") }], retraits: [] }, "c", le).r).toMatchObject({ ajoutees: [], pleine: ["mm:1"] })
    expect(appliquerClaire(pleine, { ajouts: [], retraits: ["psup:3"] }, "c", le).r.retirees).toEqual(["psup:3"])
    saboter("liste_sans_plafond")
    expect(appliquerClaire(pleine, { ajouts: [{ id: "mm:1", instantane: inst("A") }], retraits: [] }, "c", le).r.ajoutees).toEqual(["mm:1"])
  })

  it("le navigateur voit « Ajoutée par Claire » (`origine`), jamais le hachage de la conversation", async () => {
    const e = await inscrire()
    await changerListe(e.id, (l, x) => ({ l: appliquerClaire(l, { ajouts: [{ id: "psup:1", instantane: inst("A") }], retraits: [] }, hacher("conv-secrete"), x).l, r: null }))
    const corps = (await appeler("GET", "/v1/liste", undefined, e.cookie)).corps
    expect(corps.items).toEqual([expect.objectContaining({ id: "psup:1", origine: "claire" })])
    expect(JSON.stringify(corps)).not.toContain(hacher("conv-secrete"))
    expect(corps.items[0]).not.toHaveProperty("conversation")
  })
})

describe("la liste reste", () => {
  it("à Tout oublier, à Éteindre, à l'effacement de l'historique ; et part avec le compte", async () => {
    const e = await inscrire()
    await geste(e, { geste: "ajouter", id: "psup:1", instantane: inst("A") })
    await appeler("POST", "/v1/memoire/oublier", undefined, e.cookie)
    await appeler("PATCH", "/v1/profil", { memoire: false }, e.cookie)
    await appeler("DELETE", "/v1/conversations", undefined, e.cookie)
    expect(ids((await appeler("GET", "/v1/liste", undefined, e.cookie)).corps)).toEqual(["psup:1"])
    await appeler("DELETE", "/v1/compte", undefined, e.cookie)
    expect((await base().query("SELECT count(*)::int AS n FROM listes WHERE compte_id = $1", [e.id])).rows[0].n).toBe(0)
  })
})
