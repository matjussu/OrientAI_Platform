// @vitest-environment node
/**
 * Migration 0014 (mémoire de l'élève, lot 0 de l'ordre 2026-11-14-1855 ; PLAN-SITE v4, section 2). Jouée sur une base qui porte déjà des comptes
 * (l'état de la prod : 0013 jouée, des profils et des tours existants), puis vérifiée colonne par colonne, et sur sa cascade.
 * La cascade est une garantie d'effacement : le test la casse lui-même (clé étrangère remise sans ON DELETE CASCADE) et exige de rougir.
 */
import { execFileSync } from "node:child_process"

import { afterAll, beforeAll, describe, expect, it } from "vitest"

import { base } from "../base"
import { creerBaseDeTest, DEFAIRE_0014 } from "./base-test"

let supprimer: () => Promise<void>
let url: string

const migrer = () => execFileSync("node", ["scripts/comptes/migrer.mjs"], { env: { ...process.env, DATABASE_URL: url }, stdio: "pipe" }).toString()

async function compte(id: string) {
  await base().query("INSERT INTO comptes (id, email, cree_le) VALUES ($1, $2, '2026-06-01T10:00:00Z')", [id, `${id}@exemple.test`])
}
async function colonnes(table: string) {
  const { rows } = await base().query<{ column_name: string; data_type: string; is_nullable: string; column_default: string | null }>(
    "SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_name = $1 ORDER BY column_name",
    [table],
  )
  return Object.fromEntries(rows.map((r) => [r.column_name, `${r.data_type}${r.is_nullable === "NO" ? " not null" : ""}${r.column_default ? ` = ${r.column_default}` : ""}`]))
}

beforeAll(async () => {
  const b = await creerBaseDeTest()
  supprimer = b.supprimer
  url = b.url
  // La prod d'avant 0014 : 0013 jouée, puis des comptes, des profils et des tours.
  await base().query(DEFAIRE_0014)
  await compte("avec-classe")
  await compte("sans-inscription-finie")
  await compte("sans-classe")
  await base().query(
    `INSERT INTO profils (compte_id, classe, voie, onboarding_fini_le, cree_le) VALUES
       ('avec-classe', 'Terminale', 'Générale', '2026-09-03T08:00:00Z', '2026-09-01T08:00:00Z'),
       ('sans-inscription-finie', 'Licence 1', NULL, NULL, '2026-10-02T08:00:00Z'),
       ('sans-classe', NULL, NULL, NULL, '2026-10-05T08:00:00Z')`,
  )
  await base().query(
    "INSERT INTO tours (tour_id, sujet, compte_id, tour_cle, conversation_hache, classe, mode, etat, jour) VALUES ('tour-ancien-0001', 'sujet', 'avec-classe', 'cle', 'conv', 'gratuit', 'normal', 'solde', current_date)",
  )
  expect(migrer()).toContain("jouée : 0014_memoire.sql")
}, 60_000)
afterAll(async () => {
  await supprimer()
})

describe("migration 0014", () => {
  it("une seule fois : la rejouer ne fait rien", () => {
    expect(migrer()).toContain("0 migration(s) jouée(s)")
  })

  it("tables neuves : rien en clair, rien qui mène au compte dans la marque santé", async () => {
    const bloc = { compte_id: "text not null", donnees_chiffrees: "text not null", modifie_le: "timestamp with time zone not null = now()" }
    expect(await colonnes("memoires")).toEqual({ ...bloc, version: "integer not null = 0" })
    expect(await colonnes("listes")).toEqual({ ...bloc, version: "integer not null = 0" })
    expect(await colonnes("reprises")).toEqual({ ...bloc, id_hache: "text not null" })
    expect(await colonnes("conversations_sante")).toEqual({ cle: "text not null", depuis: "date not null = CURRENT_DATE" })
  })

  it("colonnes ajoutées à profils et tours, avec leurs défauts", async () => {
    const p = await colonnes("profils")
    expect([p.memoire, p.classe_le, p.oubli_le]).toEqual(["boolean not null = true", "timestamp with time zone", "timestamp with time zone"])
    const t = await colonnes("tours")
    expect([t.memoire, t.avis_sur]).toEqual(["boolean not null = false", "boolean not null = false"])
  })

  it("comptes existants : mémoire allumée (décision 5A), classe datée, aucun oubli", async () => {
    const { rows } = await base().query(
      "SELECT compte_id, memoire, classe_le, oubli_le FROM profils ORDER BY compte_id",
    )
    expect(rows).toEqual([
      { compte_id: "avec-classe", memoire: true, classe_le: new Date("2026-09-03T08:00:00Z"), oubli_le: null },
      { compte_id: "sans-classe", memoire: true, classe_le: null, oubli_le: null },
      { compte_id: "sans-inscription-finie", memoire: true, classe_le: new Date("2026-10-02T08:00:00Z"), oubli_le: null },
    ])
  })

  it("tours existants : ni écrits dans la mémoire, ni « avis sûr »", async () => {
    const { rows } = await base().query("SELECT memoire, avis_sur FROM tours WHERE tour_id = 'tour-ancien-0001'")
    expect(rows).toEqual([{ memoire: false, avis_sur: false }])
  })

  async function effacementEnCascade(id: string) {
    await compte(id)
    await base().query("INSERT INTO memoires (compte_id, donnees_chiffrees) VALUES ($1, 'x')", [id])
    await base().query("INSERT INTO listes (compte_id, donnees_chiffrees) VALUES ($1, 'x')", [id])
    await base().query("INSERT INTO reprises (compte_id, id_hache, donnees_chiffrees) VALUES ($1, 'a', 'x'), ($1, 'b', 'x')", [id])
    await base().query("DELETE FROM comptes WHERE id = $1", [id])
    const { rows } = await base().query(
      "SELECT (SELECT count(*) FROM memoires WHERE compte_id = $1)::int + (SELECT count(*) FROM listes WHERE compte_id = $1)::int + (SELECT count(*) FROM reprises WHERE compte_id = $1)::int AS restes",
      [id],
    )
    return rows[0].restes as number
  }

  it("supprimer le compte efface mémoire, liste et reprises", async () => {
    expect(await effacementEnCascade("efface-moi")).toBe(0)
  })

  it.each(["memoires", "listes", "reprises"])("témoin : %s sans ON DELETE CASCADE, la suppression du compte échoue", async (table) => {
    const c = await base().connect()
    try {
      await c.query("BEGIN")
      await c.query(`ALTER TABLE ${table} DROP CONSTRAINT ${table}_compte_id_fkey, ADD CONSTRAINT ${table}_compte_id_fkey FOREIGN KEY (compte_id) REFERENCES comptes (id)`)
      await c.query("INSERT INTO comptes (id, email) VALUES ('temoin', 'temoin@exemple.test')")
      await c.query(`INSERT INTO ${table} (compte_id, ${table === "reprises" ? "id_hache, " : ""}donnees_chiffrees) VALUES ('temoin', ${table === "reprises" ? "'a', " : ""}'x')`)
      await expect(c.query("DELETE FROM comptes WHERE id = 'temoin'")).rejects.toThrow(new RegExp(`${table}_compte_id_fkey`))
    } finally {
      await c.query("ROLLBACK")
      c.release()
    }
    // La base est revenue à la cascade : la garantie tient de nouveau.
    expect(await effacementEnCascade(`efface-${table}`)).toBe(0)
  })
})
