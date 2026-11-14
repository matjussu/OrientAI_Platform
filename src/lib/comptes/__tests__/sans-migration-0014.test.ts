// @vitest-environment node
/**
 * Le code du lot 1 de la mémoire sur une base SANS la migration 0014 (l'état d'une base d'avant le 14/11), et même avec CLAIRIERE_MEMOIRE=on :
 * rien ne doit casser, et rien de la mémoire ne s'ouvre. Même principe que `sans-migration-0013.test.ts`, qui joue aussi ce code sans la 0014.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest"

import { oublierAuth } from "../auth"
import { base } from "../base"
import { passerTacheQuotidienne } from "../taches"
import { creerBaseDeTest, DEFAIRE_0014, monterEnv } from "./base-test"
import { appeler, inscrire } from "./parcours"

let supprimer: () => Promise<void>
beforeAll(async () => {
  const b = await creerBaseDeTest()
  supprimer = b.supprimer
  monterEnv(b.url)
  await base().query(DEFAIRE_0014)
  process.env.CLAIRIERE_MEMOIRE = "on"
}, 60_000)
afterAll(async () => {
  delete process.env.CLAIRIERE_MEMOIRE
  oublierAuth()
  await supprimer()
})

describe("lot 1 de la mémoire sans la migration 0014, variable posée", () => {
  it("témoin : la base est bien à 0013, sans les tables de la mémoire", async () => {
    const { rows } = await base().query("SELECT to_regclass('memoires') AS memoires, (SELECT max(nom) FROM _migrations) AS derniere")
    expect(rows[0]).toEqual({ memoires: null, derniere: "0013_copies.sql" })
  })

  it("inscription et changement de classe : sans `classe_le`, rien ne casse", async () => {
    const c = await inscrire()
    expect((await appeler("PATCH", "/v1/profil", { classe: "Licence 1" }, c.cookie)).statut).toBe(200)
  })

  it("mémoire fermée : routes en 404, interrupteur refusé", async () => {
    const c = await inscrire()
    expect((await appeler("GET", "/v1/memoire", undefined, c.cookie)).statut).toBe(404)
    expect((await appeler("POST", "/v1/memoire/oublier", undefined, c.cookie)).statut).toBe(404)
    expect((await appeler("PATCH", "/v1/profil", { memoire: false }, c.cookie)).statut).toBe(400)
  })

  it("effacer une conversation, l'historique ; télécharger ses données ; supprimer son compte", async () => {
    const c = await inscrire()
    expect((await appeler("DELETE", "/v1/conversations/une-conversation", undefined, c.cookie)).statut).toBe(200)
    expect((await appeler("DELETE", "/v1/conversations", undefined, c.cookie)).statut).toBe(200)
    const exp = await appeler("GET", "/v1/donnees/export", undefined, c.cookie)
    expect([exp.statut, "memoire" in exp.corps, exp.corps.email]).toEqual([200, false, c.email])
    expect((await appeler("DELETE", "/v1/compte", undefined, c.cookie)).statut).toBe(200)
  })

  it("tâche quotidienne : étapes `memoire` et `traces` réussies, rien à élaguer", async () => {
    process.env.CRON_SECRET = "x"
    const p = await passerTacheQuotidienne()
    expect("etapes" in p && [p.etapes.memoire, p.etapes.traces.ok]).toEqual([{ ok: true, valeur: { comptes: 0, echecs: 0 } }, true])
  })
})
