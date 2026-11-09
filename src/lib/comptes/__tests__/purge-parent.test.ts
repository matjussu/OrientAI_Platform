/**
 * Le parent (ordre 2026-11-09-1455, pièce E) : son adresse, sans achat, part 30 jours après l'expiration du lien (décision D7 de Matteo) ;
 * avec un achat, elle reste. Et le parent qui a payé résilie sans créer de compte, par le seul jeton de son lien (D215-1 : pas d'espace
 * personnel imposé). Vrai PostgreSQL, Stripe doublé.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { base } from "../base"
import { hacherJeton, purgerLiensParentSansAchat } from "../paiement"
import type { Sabotage } from "../sabotage"
import { stripe } from "../stripe"
import { passerTacheQuotidienne } from "../taches"
import { creerBaseDeTest, monterEnv } from "./base-test"
import { appeler, inscrire } from "./parcours"

let supprimer: () => Promise<void>
let url: string
beforeAll(async () => {
  const b = await creerBaseDeTest()
  url = b.url
  supprimer = b.supprimer
  monterEnv(url)
})
afterAll(async () => supprimer())
beforeEach(() => {
  monterEnv(url)
  process.env.STRIPE_SECRET_KEY = `sk_test_${"x".repeat(24)}`
})
afterEach(() => {
  vi.restoreAllMocks()
  delete process.env.CLAIRIERE_SABOTAGE_COMPTES
})
const saboter = (s: Sabotage) => (process.env.CLAIRIERE_SABOTAGE_COMPTES = s)

let n = 0
async function lien(compte: string, etat: string, expireIlYaJours: number) {
  const id = `lien-purge-${++n}`
  await base().query(
    "INSERT INTO liens_parent (id, jeton_hache, compte_id, email_parent, offre, etat, expire_le, cree_le) VALUES ($1, $2, $3, $4, 'mois', $5, now() - ($6 || ' days')::interval, now() - ($6 || ' days')::interval - interval '7 days')",
    [id, hacherJeton(`jeton-${id}`), compte, `parent-${n}@exemple.test`, etat, String(expireIlYaJours)],
  )
  return id
}
const restants = async (ids: string[]) => (await base().query<{ id: string }>("SELECT id FROM liens_parent WHERE id = ANY($1) ORDER BY id", [ids])).rows.map((r) => r.id)

describe("adresse du parent sans achat : effacée 30 jours après l'expiration du lien", () => {
  it("sans achat au-delà de 30 jours : effacée ; avant 30 jours, ou avec un achat : gardée", async () => {
    const e = await inscrire(`${new Date().getFullYear() - 16}-03-14`)
    const vieuxEnvoye = await lien(e.id, "envoye", 31)
    const vieuxRefuse = await lien(e.id, "refuse", 45)
    const recent = await lien(e.id, "envoye", 29)
    const paye = await lien(e.id, "paye", 200)
    const resilie = await lien(e.id, "resilie", 200)
    expect(await purgerLiensParentSansAchat()).toBe(2)
    expect(await restants([vieuxEnvoye, vieuxRefuse, recent, paye, resilie])).toEqual([recent, paye, resilie].sort())
  })

  it("la tâche quotidienne la joue (étape « liens_parent »)", async () => {
    const e = await inscrire(`${new Date().getFullYear() - 16}-03-14`)
    const vieux = await lien(e.id, "envoye", 60)
    await base().query("UPDATE taches_passages SET fin_le = now() WHERE tache = 'quotidienne'")
    const passage = await passerTacheQuotidienne()
    expect(passage).toMatchObject({ deja_en_cours: false, etapes: { liens_parent: { ok: true } } })
    expect(await restants([vieux])).toEqual([])
  })

  it("leviers : l'adresse reste ; la purge emporte aussi celle d'un parent qui a payé", async () => {
    const e = await inscrire(`${new Date().getFullYear() - 16}-03-14`)
    const vieux = await lien(e.id, "envoye", 60)
    saboter("purge_parent_inerte")
    await purgerLiensParentSansAchat()
    expect(await restants([vieux])).toEqual([vieux])
    const paye = await lien(e.id, "paye", 60)
    saboter("purge_parent_achats")
    await purgerLiensParentSansAchat()
    expect(await restants([paye])).toEqual([])
  })
})

describe("le parent qui a payé résilie sans compte (D215-1)", () => {
  it("le jeton de son lien payé suffit, sans session ; un lien non payé ne résilie rien", async () => {
    const e = await inscrire(`${new Date().getFullYear() - 16}-03-14`)
    const id = await lien(e.id, "paye", -7)
    await base().query("INSERT INTO droits (compte_id, source, offre, payeur, stripe_abonnement, stripe_client, cle_idempotence) VALUES ($1, 'paiement', 'mois', 'parent', $2, 'cus_p', $3)", [e.id, `sub_${id}`, `session:cs_${id}`])
    const maj = vi.spyOn(stripe().subscriptions, "update").mockResolvedValue({ items: { data: [{ current_period_end: Math.floor(Date.now() / 1000) + 20 * 86400 }] } } as never)
    const r = await appeler("POST", `/v1/parent/jeton-${id}/resilier`, {})
    expect(r.statut).toBe(200)
    expect(maj).toHaveBeenCalledWith(`sub_${id}`, { cancel_at_period_end: true })
    const nonPaye = await lien(e.id, "envoye", -7)
    expect((await appeler("POST", `/v1/parent/jeton-${nonPaye}/resilier`, {})).statut).toBe(404)
  })
})
