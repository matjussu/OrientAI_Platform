// @vitest-environment node
/**
 * Tâche quotidienne et route des e-mails affichés (ordre 2026-11-05-0535), sur un vrai PostgreSQL et par les vraies routes. Levier de chaque garantie : `CLAIRIERE_SABOTAGE_COMPTES`.
 * La restauration se joue pour de vrai : une copie de la base (`CREATE DATABASE ... TEMPLATE`) prise avant l'effacement, et sur laquelle le site est ensuite rebranché.
 */
import { createHmac } from "node:crypto"
import { readFileSync } from "node:fs"
import { join } from "node:path"

import pg from "pg"
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { oublierAuth } from "../auth"
import { base, fermerBase } from "../base"
import { passerTacheQuotidienne, signalerTacheEnRetard } from "../taches"
import { creerBaseDeTest, monterEnv } from "./base-test"
import { appeler, inscrire } from "./parcours"

const SECRET = "secret-de-tache-assez-long"
const BEARER = { authorization: `Bearer ${SECRET}` }
const ALERTES = "matteo@exemple.test"
const CHEMIN = "/v1/taches/quotidienne"

let supprimer: () => Promise<void>
let url: string

beforeAll(async () => {
  const b = await creerBaseDeTest()
  supprimer = b.supprimer
  url = b.url
}, 60_000)
afterAll(async () => supprimer())

beforeEach(async () => {
  monterEnv(url)
  process.env.CRON_SECRET = SECRET
  process.env.CLAIRIERE_ALERTE_EMAIL = ALERTES
  delete process.env.CLAIRIERE_COURRIEL_DE
  vi.spyOn(console, "error").mockImplementation(() => {})
  vi.spyOn(console, "warn").mockImplementation(() => {})
  await base().query("UPDATE taches_passages SET fin_le = now(), reussi_le = now(), alerte_retard_le = NULL")
  await base().query("DELETE FROM courriels_affiches WHERE a = $1", [ALERTES])
})

const alertes = async () => (await base().query<{ sujet: string; texte: string }>("SELECT sujet, texte FROM courriels_affiches WHERE a = $1 ORDER BY id", [ALERTES])).rows
const existe = async (id: string) => (await base().query("SELECT 1 FROM comptes WHERE id = $1", [id])).rows.length === 1
const sabotage = (s: string) => {
  process.env.CLAIRIERE_SABOTAGE_COMPTES = s
}

describe("le cron tel que Vercel le lira", () => {
  const { crons } = JSON.parse(readFileSync(join(process.cwd(), "vercel.json"), "utf8")) as { crons: { path: string; schedule: string }[] }

  it("une fois par jour au plus : au-delà, l'offre Hobby fait échouer le déploiement (doc lue le 05/11)", () => {
    expect(crons.length).toBeGreaterThan(0)
    for (const c of crons) expect(c.schedule).toMatch(/^\d{1,2} \d{1,2} \* \* \*$/)
  })

  it("chaque chemin existe, en GET : une faute de frappe rendrait 404 sans rien signaler", async () => {
    expect(crons.length).toBeGreaterThan(0)
    for (const c of crons) {
      expect(c.path.startsWith("/api/")).toBe(true)
      expect((await appeler("GET", c.path.slice("/api".length))).statut).toBe(401)
    }
  })
})

describe("le secret", () => {
  const INTRUS = "198.51.100.77|/intrus"
  const posee = () => base().query("INSERT INTO limites (id, cle, compte, dernier_appel) VALUES ('limite-intrus', $1, 1, 1) ON CONFLICT (id) DO NOTHING", [INTRUS])
  const restee = async () => (await base().query("SELECT 1 FROM limites WHERE id = 'limite-intrus'")).rows.length === 1

  it("sans lui, rien ne tourne ; avec lui, tout tourne et rien n'est mis en cache", async () => {
    await posee()
    expect((await appeler("GET", CHEMIN)).statut).toBe(401)
    expect((await appeler("GET", CHEMIN, undefined, null, { authorization: "Bearer un-autre-secret-assez-long" })).statut).toBe(401)
    expect(await restee()).toBe(true)
    const r = await appeler("GET", CHEMIN, undefined, null, BEARER)
    expect(r.statut).toBe(200)
    expect(r.brut.headers.get("cache-control")).toBe("no-store")
    expect(await restee()).toBe(false)
  })

  it("variable absente, ou trop courte : refus, jamais `Bearer undefined`", async () => {
    await posee()
    delete process.env.CRON_SECRET
    expect((await appeler("GET", CHEMIN, undefined, null, { authorization: "Bearer undefined" })).statut).toBe(401)
    process.env.CRON_SECRET = "court"
    expect((await appeler("GET", CHEMIN, undefined, null, { authorization: "Bearer court" })).statut).toBe(401)
    expect(await restee()).toBe(true)
  })

  it("les routes de restauration sont derrière le même secret", async () => {
    expect((await appeler("GET", "/v1/taches/effacements")).statut).toBe(401)
    expect((await appeler("POST", "/v1/taches/effacements", { effacements: [] })).statut).toBe(401)
    expect((await appeler("POST", "/v1/taches/effacements", { effacements: [{ compte_hache: "x", efface_le: "y", purger_le: "z" }] }, null, BEARER)).statut).toBe(400)
  })

  it("levier : `tache_sans_secret` ouvre la route, ce test sait donc rougir", async () => {
    sabotage("tache_sans_secret")
    expect((await appeler("GET", CHEMIN)).statut).toBe(200)
  })
})

describe("la rétention", () => {
  it("retire ce qui a fait son temps, et garde le récent des mêmes tables", async () => {
    const c = await inscrire()
    const q = (sql: string, v: unknown[] = []) => base().query(sql, v)
    await q("INSERT INTO sessions (id, compte_id, jeton, expire_le, adresse, navigateur) VALUES ('s-morte', $1, 'j-morte', now() - interval '1 day', '198.51.100.1', 'x')", [c.id])
    await q("INSERT INTO quotas (sujet, fenetre, utilises) VALUES ('sujet-vieux', now() - interval '15 days', 1), ('sujet-recent', now() - interval '6 days', 1)")
    await q("INSERT INTO couts_jour (sujet, jour, tours) VALUES ('sujet-vieux', current_date - 8, 1), ('sujet-recent', current_date - 1, 1)")
    const tour = (id: string, cle: string, age: string, adresse: string | null, etat: string) =>
      q(`INSERT INTO tours (tour_id, sujet, tour_cle, classe, mode, etat, jour, cree_le, adresse_hachee) VALUES ($1, 'sujet-t', $2, 'gratuit', 'complet', $3, (now() - $4::interval)::date, now() - $4::interval, $5)`, [id, cle, etat, age, adresse])
    await tour("tour-13m", "c1", "14 months", null, "solde")
    await tour("tour-3j", "c2", "3 days", "adr-a", "solde")
    await tour("tour-auj", "c3", "1 minute", "adr-b", "solde")
    await q("INSERT INTO pauses (sujet, motif, leve_le) VALUES ('sujet-p-vieux', 'blocage', now() - interval '14 months'), ('sujet-p-actif', 'blocage', NULL)")
    await q("INSERT INTO evenements_stripe (id, recu_le) VALUES ('evt_vieux', now() - interval '91 days'), ('evt_recent', now() - interval '89 days')")
    await q("INSERT INTO me_prevenir (email, cree_le) VALUES ('vieille@exemple.test', now() - interval '13 months'), ('recente@exemple.test', now())")

    expect((await appeler("GET", CHEMIN, undefined, null, BEARER)).statut).toBe(200)

    const lignes = async (sql: string) => (await q(sql)).rows.map((r) => Object.values(r)[0])
    expect(await lignes("SELECT id FROM sessions WHERE id = 's-morte'")).toEqual([])
    expect(await lignes("SELECT sujet FROM quotas WHERE sujet LIKE 'sujet-%'")).toEqual(["sujet-recent"])
    expect(await lignes("SELECT sujet FROM couts_jour WHERE sujet LIKE 'sujet-%'")).toEqual(["sujet-recent"])
    expect(await lignes("SELECT tour_id FROM tours WHERE sujet = 'sujet-t' ORDER BY tour_id")).toEqual(["tour-3j", "tour-auj"])
    expect(await lignes("SELECT adresse_hachee FROM tours WHERE tour_id = 'tour-3j'")).toEqual([null])
    expect(await lignes("SELECT adresse_hachee FROM tours WHERE tour_id = 'tour-auj'")).toEqual(["adr-b"])
    expect(await lignes("SELECT sujet FROM pauses WHERE sujet LIKE 'sujet-p-%'")).toEqual(["sujet-p-actif"])
    expect(await lignes("SELECT id FROM evenements_stripe")).toEqual(["evt_recent"])
    expect(await lignes("SELECT email FROM me_prevenir WHERE email LIKE '%@exemple.test' AND compte_id IS NULL")).toEqual(["recente@exemple.test"])
    // La session vivante de l'élève ne bouge pas.
    expect((await appeler("GET", "/v1/moi", undefined, c.cookie)).corps.connecte).toBe(true)
  })

  it("un tour encore en vol garde son adresse, sans quoi son plafond ne serait plus rendu", async () => {
    await base().query(`INSERT INTO tours (tour_id, sujet, tour_cle, classe, mode, etat, jour, cree_le, adresse_hachee) VALUES ('tour-vol', 'sujet-v', 'cv', 'sans_compte', 'complet', 'reserve', current_date - 3, now(), 'adr-v')`)
    await appeler("GET", CHEMIN, undefined, null, BEARER)
    expect((await base().query("SELECT adresse_hachee FROM tours WHERE tour_id = 'tour-vol'")).rows[0].adresse_hachee).toBe("adr-v")
  })
})

describe("une panne ne cache rien, et n'arrête pas le reste", () => {
  // Une table que seule la purge lit : `codes`, elle, sert aussi à effacer un compte, et casserait l'étape voisine.
  const casserTraces = () => base().query("ALTER TABLE evenements_stripe RENAME TO evenements_casse")
  const reparerTraces = () => base().query("ALTER TABLE evenements_casse RENAME TO evenements_stripe")
  const inactif = async () => {
    const c = await inscrire()
    await base().query("UPDATE profils SET derniere_activite = now() - interval '12 months 1 day', avis_effacement_le = now() - interval '30 days' WHERE compte_id = $1", [c.id])
    return c
  }

  it("une étape en panne : 500, alerte qui la nomme, les étapes suivantes ont tourné, et le passage ne compte pas comme réussi", async () => {
    const c = await inactif()
    const avant = (await base().query("UPDATE taches_passages SET reussi_le = now() - interval '1 hour' RETURNING reussi_le")).rows[0].reussi_le
    await casserTraces()
    try {
      const r = await appeler("GET", CHEMIN, undefined, null, BEARER)
      expect(r.statut).toBe(500)
      expect(r.corps.etapes.traces.ok).toBe(false)
      expect(r.corps.etapes.inactifs.ok).toBe(true)
    } finally {
      await reparerTraces()
    }
    expect((await alertes())[0].texte).toContain("traces")
    expect(await existe(c.id)).toBe(false)
    expect((await base().query("SELECT reussi_le FROM taches_passages")).rows[0].reussi_le).toEqual(avant)
  })

  it("levier : `tache_panne_muette` fait passer la même panne pour un succès", async () => {
    await casserTraces()
    try {
      sabotage("tache_panne_muette")
      expect((await appeler("GET", CHEMIN, undefined, null, BEARER)).statut).toBe(200)
    } finally {
      await reparerTraces()
    }
    expect(await alertes()).toEqual([])
  })

  it("le transport d'e-mail en panne : l'avis se retentera, il n'est pas marqué, et l'effacement déjà dû a lieu", async () => {
    const du = await inactif()
    const aPrevenir = await inscrire()
    await base().query("UPDATE profils SET derniere_activite = now() - interval '11 months 2 days' WHERE compte_id = $1", [aPrevenir.id])
    process.env.CLAIRIERE_COURRIEL = "scaleway"
    delete process.env.SCALEWAY_TEM_CLE
    const r = await appeler("GET", CHEMIN, undefined, null, BEARER)
    process.env.CLAIRIERE_COURRIEL = "affiche"
    expect(r.statut).toBe(500)
    expect(r.corps.etapes.inactifs.ok).toBe(false)
    expect(r.corps.etapes.inactifs.valeur.prevenus).toBe(0)
    expect(r.corps.etapes.inactifs.valeur.effaces).toBeGreaterThanOrEqual(1)
    expect(r.corps.etapes.inactifs.valeur.echecs).toBeGreaterThanOrEqual(1)
    expect(await existe(du.id)).toBe(false)
    expect((await base().query("SELECT avis_effacement_le FROM profils WHERE compte_id = $1", [aPrevenir.id])).rows[0].avis_effacement_le).toBeNull()
    // Le lendemain, tout est rentré.
    const r2 = await appeler("GET", CHEMIN, undefined, null, BEARER)
    expect(r2.statut).toBe(200)
    expect(r2.corps.etapes.inactifs.valeur.prevenus).toBeGreaterThanOrEqual(1)
    expect((await base().query("SELECT avis_effacement_le FROM profils WHERE compte_id = $1", [aPrevenir.id])).rows[0].avis_effacement_le).not.toBeNull()
  })

  it("la réponse et le relevé ne portent aucune adresse", async () => {
    const c = await inactif()
    const r = await appeler("GET", CHEMIN, undefined, null, BEARER)
    expect(JSON.stringify(r.corps)).not.toContain(c.email)
    expect(JSON.stringify((await base().query("SELECT etapes FROM taches_passages")).rows[0])).not.toContain(c.email)
  })
})

describe("les appels que Vercel double ou perd", () => {
  it("deux appels ensemble : un seul tourne, et un seul avis part", async () => {
    const c = await inscrire()
    await base().query("UPDATE profils SET derniere_activite = now() - interval '11 months 2 days' WHERE compte_id = $1", [c.id])
    const [a, b] = await Promise.all([appeler("GET", CHEMIN, undefined, null, BEARER), appeler("GET", CHEMIN, undefined, null, BEARER)])
    expect([a.corps.deja_en_cours, b.corps.deja_en_cours].sort()).toEqual([false, true])
    expect((await base().query("SELECT 1 FROM courriels_affiches WHERE a = $1 AND genre = 'avant_effacement'", [c.email])).rows).toHaveLength(1)
    // Rejoué juste après, rien ne change : une étape déjà faite ne se refait pas.
    const r = await appeler("GET", CHEMIN, undefined, null, BEARER)
    expect(r.corps.deja_en_cours).toBe(false)
    expect((await base().query("SELECT 1 FROM courriels_affiches WHERE a = $1 AND genre = 'avant_effacement'", [c.email])).rows).toHaveLength(1)
  })

  it("un passage tué en route ne bloque pas le suivant, une fois le verrou expiré", async () => {
    await base().query("UPDATE taches_passages SET fin_le = NULL, debut_le = now() - interval '1 minute'")
    expect((await appeler("GET", CHEMIN, undefined, null, BEARER)).corps.deja_en_cours).toBe(true)
    await base().query("UPDATE taches_passages SET debut_le = now() - interval '11 minutes'")
    expect((await appeler("GET", CHEMIN, undefined, null, BEARER)).corps.deja_en_cours).toBe(false)
  })

  it("l'échéance passée, le reste attend le lendemain, sans rien perdre", async () => {
    const a = await inscrire()
    const b = await inscrire()
    await base().query("UPDATE profils SET derniere_activite = now() - interval '12 months 1 day', avis_effacement_le = now() - interval '30 days' WHERE compte_id = ANY($1)", [[a.id, b.id]])
    let t = 0
    const horloge = () => {
      t += 300_000 // le premier appel fixe l'échéance, chacun des suivants la dépasse
      return t
    }
    const p = await passerTacheQuotidienne(horloge)
    expect(p.deja_en_cours).toBe(false)
    expect(await existe(a.id)).toBe(true)
    expect(await existe(b.id)).toBe(true)
    const r = await appeler("GET", CHEMIN, undefined, null, BEARER)
    expect(r.corps.etapes.inactifs.valeur.effaces).toBeGreaterThanOrEqual(2)
    expect(await existe(a.id)).toBe(false)
    expect(await existe(b.id)).toBe(false)
  })
})

describe("quand plus rien n'arrive", () => {
  const avisSigne = (tourId: string) => {
    const corps = JSON.stringify({ v: 1, tour_id: tourId, fin: "normale", court_circuit: false, erreur: null, secours: "aucun", sensible: false, cout_usd: 0.1 })
    const t = Math.floor(Date.now() / 1000)
    return new Request("http://front.test/api/v1/moteur/avis", {
      method: "POST",
      body: corps,
      headers: { "x-clairiere-avis": `t=${t},v1=${createHmac("sha256", process.env.CLAIRIERE_AVIS_SECRET ?? "").update(`${t}.${corps}`).digest("hex")}` },
    })
  }
  const envoyerAvis = async () => {
    const { POST } = await import("@/app/api/[[...route]]/route")
    return POST(avisSigne("tour-inconnu-du-test"))
  }

  it("la ligne de départ existe dès la migration : une tâche jamais lancée se voit aussi", async () => {
    const b = await creerBaseDeTest()
    await fermerBase()
    const c = new pg.Client({ connectionString: b.url })
    await c.connect()
    const { rows } = await c.query("SELECT tache, reussi_le FROM taches_passages")
    await c.end()
    expect(rows).toHaveLength(1)
    expect(rows[0].reussi_le).toBeInstanceOf(Date)
    monterEnv(url)
    await b.supprimer()
  })

  it("plus de 48 h sans réussite : le prochain avis prévient Matteo, une fois par jour", async () => {
    await base().query("UPDATE taches_passages SET reussi_le = now() - interval '49 hours'")
    expect((await envoyerAvis()).status).toBe(404)
    await envoyerAvis()
    expect(await alertes()).toHaveLength(1)
    expect((await alertes())[0].sujet).toContain("tache-en-retard")
    await base().query("UPDATE taches_passages SET alerte_retard_le = now() - interval '25 hours'")
    await envoyerAvis()
    expect(await alertes()).toHaveLength(2)
  })

  it("un seul appel perdu n'alerte pas : la doc de Vercel dit que cela arrive", async () => {
    await base().query("UPDATE taches_passages SET reussi_le = now() - interval '47 hours'")
    await envoyerAvis()
    expect(await alertes()).toEqual([])
  })

  it("la surveillance en panne ne touche jamais à l'avis", async () => {
    await base().query("ALTER TABLE taches_passages RENAME TO taches_casse")
    try {
      expect((await envoyerAvis()).status).toBe(404)
    } finally {
      await base().query("ALTER TABLE taches_casse RENAME TO taches_passages")
    }
  })

  it("levier : `tache_retard_muet` laisse le retard passer sans un mot", async () => {
    await base().query("UPDATE taches_passages SET reussi_le = now() - interval '49 hours'")
    sabotage("tache_retard_muet")
    await signalerTacheEnRetard()
    expect(await alertes()).toEqual([])
  })

  it("l'outil de Matteo montre l'état de la tâche", async () => {
    process.env.CLAIRIERE_OUTIL_SECRET = "secret-outil"
    await base().query("UPDATE taches_passages SET reussi_le = now() - interval '49 hours'")
    const r = await appeler("GET", "/v1/outil/jour", undefined, null, { authorization: "Bearer secret-outil" })
    expect(r.corps.tache_quotidienne.en_retard).toBe(true)
  })
})

describe("restaurer une sauvegarde", () => {
  const admin = async (sql: string) => {
    const c = new pg.Client({ connectionString: url })
    await c.connect()
    await c.query(sql)
    await c.end()
  }
  const NOM_COPIE = `clairiere_copie_${process.pid}`
  const urlCopie = () => {
    const u = new URL(url)
    u.pathname = `/${NOM_COPIE}`
    return u.toString()
  }
  /** Un instantané pris maintenant, puis un effacement après lui, puis le site rebranché sur l'instantané. Rend ce que la base courante savait, tel que la fiche demande de le lire avant de restaurer. */
  async function perdreLEffacement() {
    const a = await inscrire()
    const temoin = await inscrire()
    await fermerBase()
    oublierAuth()
    const nom = new URL(url).pathname.slice(1)
    await admin(`DROP DATABASE IF EXISTS ${NOM_COPIE}`).catch(() => {})
    const c = new pg.Client({ connectionString: urlCopie().replace(NOM_COPIE, "postgres") })
    await c.connect()
    await c.query(`CREATE DATABASE ${NOM_COPIE} TEMPLATE ${nom}`)
    await c.end()
    expect((await appeler("DELETE", "/v1/compte", undefined, a.cookie)).statut).toBe(200)
    const exporte = (await appeler("GET", "/v1/taches/effacements", undefined, null, BEARER)).corps
    await fermerBase()
    oublierAuth()
    process.env.DATABASE_URL = urlCopie()
    return { a, temoin, exporte }
  }
  async function revenir() {
    await fermerBase()
    oublierAuth()
    process.env.DATABASE_URL = url
    const c = new pg.Client({ connectionString: urlCopie().replace(NOM_COPIE, "postgres") })
    await c.connect()
    await c.query(`DROP DATABASE IF EXISTS ${NOM_COPIE} WITH (FORCE)`)
    await c.end()
  }

  it("l'instantané ne connaît pas l'effacement : sans l'export d'avant, le compte reste. Avec lui, il part, et lui seul", async () => {
    const { a, temoin, exporte } = await perdreLEffacement()
    try {
      // Le trou, mesuré : la liste est restaurée avec la base, sans la ligne.
      expect(await existe(a.id)).toBe(true)
      const seul = await appeler("GET", CHEMIN, undefined, null, BEARER)
      expect(seul.corps.etapes.rejeu_effacements.valeur).toBe(0)
      expect(await existe(a.id)).toBe(true)
      // La fiche : l'export pris avant la restauration, remis après.
      const r = await appeler("POST", "/v1/taches/effacements", exporte, null, BEARER)
      expect(r.statut).toBe(200)
      expect(r.corps.retires).toBe(1)
      expect(await existe(a.id)).toBe(false)
      expect(await existe(temoin.id)).toBe(true)
      expect((await base().query("SELECT 1 FROM codes WHERE position($1 in identifiant) > 0", [a.email])).rows).toEqual([])
      // Rejoué : rien de plus.
      expect((await appeler("POST", "/v1/taches/effacements", exporte, null, BEARER)).corps.retires).toBe(0)
    } finally {
      await revenir()
    }
  })

  it("levier : `rejeu_inerte` laisse le compte revenu en place", async () => {
    const { a, exporte } = await perdreLEffacement()
    try {
      sabotage("rejeu_inerte")
      expect((await appeler("POST", "/v1/taches/effacements", exporte, null, BEARER)).corps.retires).toBe(0)
      expect(await existe(a.id)).toBe(true)
    } finally {
      await revenir()
    }
  })

  it("le passage du jour rejoue la liste avant de la purger, et prévient : un compte effacé ne revient pas tout seul", async () => {
    const a = await inscrire()
    const { rows } = await base().query("SELECT * FROM comptes WHERE id = $1", [a.id])
    await appeler("DELETE", "/v1/compte", undefined, a.cookie)
    await base().query("INSERT INTO comptes (id, email, nom) VALUES ($1, $2, $3)", [rows[0].id, rows[0].email, rows[0].nom])
    // Le hachage est périmé : la purge le retirerait. L'ordre des étapes décide.
    await base().query("UPDATE effacements SET purger_le = now() - interval '1 day'")
    const r = await appeler("GET", CHEMIN, undefined, null, BEARER)
    expect(r.corps.etapes.rejeu_effacements.valeur).toBe(1)
    expect(await existe(a.id)).toBe(false)
    expect((await alertes()).map((x) => x.sujet).join()).toContain("rejeu-effacements")
    expect((await base().query("SELECT 1 FROM effacements")).rows).toHaveLength(0)
  })
})

describe("/api/dev/courriels", () => {
  const lire = async () => (await appeler("GET", "/dev/courriels?a=x%40exemple.test")).statut

  it("fermée par défaut, préversion comprise", async () => {
    delete process.env.CLAIRIERE_DEV_COURRIELS
    expect(await lire()).toBe(404)
    process.env.VERCEL_ENV = "preview"
    expect(await lire()).toBe(404)
  })

  it("ouverte seulement par son drapeau, et sa valeur exacte", async () => {
    process.env.CLAIRIERE_DEV_COURRIELS = "1"
    expect(await lire()).toBe(200)
    process.env.VERCEL_ENV = "preview"
    expect(await lire()).toBe(200)
    delete process.env.VERCEL_ENV
    process.env.CLAIRIERE_DEV_COURRIELS = "true"
    expect(await lire()).toBe(404)
  })

  it("jamais en production, drapeau posé ou non, ni quand les e-mails partent vraiment", async () => {
    process.env.CLAIRIERE_DEV_COURRIELS = "1"
    process.env.VERCEL_ENV = "production"
    expect(await lire()).toBe(404)
    delete process.env.VERCEL_ENV
    process.env.CLAIRIERE_COURRIEL = "scaleway"
    expect(await lire()).toBe(404)
  })

  it("levier : `courriels_ouverts` l'ouvre sans drapeau, et même là, pas en production", async () => {
    delete process.env.CLAIRIERE_DEV_COURRIELS
    sabotage("courriels_ouverts")
    expect(await lire()).toBe(200)
    process.env.VERCEL_ENV = "production"
    expect(await lire()).toBe(404)
  })
})
