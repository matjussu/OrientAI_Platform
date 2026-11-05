// @vitest-environment node
/**
 * L2 du chantier comptes, sur un vrai PostgreSQL et par les vraies routes (docs/comptes/CONTRACT.md). Garanties : âge, refus avec suppression, chiffrement,
 * code haché, suppression du compte. Levier de chaque garantie : `CLAIRIERE_SABOTAGE_COMPTES` (règle 9).
 */
import { getMigrations } from "better-auth/db/migration"
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { anniversaire, aujourdhuiParis, jugerNaissance } from "../age"
import { auth, oublierAuth } from "../auth"
import { base } from "../base"
import { chiffrer, cleDuCompte, dechiffrer } from "../chiffre"
import { droitOuvert, evenementDejaTraite, fermerDroit, ouvrirDroit, programmerFin } from "../droits"
import { etapeDe } from "../profil"
import { creerBaseDeTest, monterEnv } from "./base-test"
import { adresse, appeler, connecter, dernierCode, inscrire } from "./parcours"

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
  vi.spyOn(console, "error").mockImplementation(() => {})
  vi.spyOn(console, "warn").mockImplementation(() => {})
})
afterEach(() => {
  vi.restoreAllMocks()
  oublierAuth()
})

const sabotage = (s: string) => {
  process.env.CLAIRIERE_SABOTAGE_COMPTES = s
  oublierAuth()
}
const compter = async (table: string, colonne: string, valeur: string) =>
  (await base().query(`SELECT count(*)::int AS n FROM ${table} WHERE ${colonne} = $1`, [valeur])).rows[0].n as number
const dateIlYA = (ans: number, jours = 0) => {
  const d = new Date(`${aujourdhuiParis()}T12:00:00Z`)
  d.setUTCFullYear(d.getUTCFullYear() - ans)
  d.setUTCDate(d.getUTCDate() + jours)
  return d.toISOString().slice(0, 10)
}

describe("schéma", () => {
  it("la migration couvre exactement ce que Better Auth attend, tables et colonnes", async () => {
    const m = await getMigrations(auth().options)
    expect(m.toBeCreated.map((t) => t.table)).toEqual([])
    expect(m.toBeAdded.map((t) => t.table)).toEqual([])
  })
})

describe("connexion par code", () => {
  it("connecte par e-mail et code, et crée le compte sans âge", async () => {
    const c = await connecter()
    const moi = await appeler("GET", "/v1/moi", undefined, c.cookie)
    expect(moi.statut).toBe(200)
    expect(moi.brut.headers.get("cache-control")).toBe("no-store")
    expect(moi.corps).toMatchObject({ connecte: true, offre: "gratuit", email: c.email, onboarding: "naissance", mineur: null, prenom: null })
  })

  it("le même e-mail retrouve le même compte", async () => {
    const c = await connecter()
    const d = await connecter(c.email)
    expect(d.id).toBe(c.id)
  })

  it("sans session : /moi dit « non connecté », le profil refuse", async () => {
    expect((await appeler("GET", "/v1/moi")).corps).toMatchObject({ connecte: false, offre: "gratuit", onboarding: null })
    const r = await appeler("PATCH", "/v1/profil", { classe: "Terminale" })
    expect(r.statut).toBe(401)
    expect(r.corps.code).toBe("SESSION_REQUISE")
  })

  it("le code est haché en base : jamais lisible par qui lit la table", async () => {
    const email = adresse()
    await appeler("POST", "/auth/email-otp/send-verification-otp", { email, type: "sign-in" })
    const code = await dernierCode(email)
    const { rows } = await base().query("SELECT valeur FROM codes WHERE identifiant LIKE $1", [`%${email}%`])
    expect(rows).toHaveLength(1)
    expect(rows[0].valeur).not.toContain(code)
  })

  it("levier code_en_clair : le code se lit dans la table (la garantie sait échouer)", async () => {
    sabotage("code_en_clair")
    const email = adresse()
    await appeler("POST", "/auth/email-otp/send-verification-otp", { email, type: "sign-in" })
    const code = await dernierCode(email)
    const { rows } = await base().query("SELECT valeur FROM codes WHERE identifiant LIKE $1", [`%${email}%`])
    expect(rows[0].valeur).toContain(code)
  })

  it("code faux : CODE_INVALIDE, puis TROP_D_ESSAIS au-delà de 3", async () => {
    const email = adresse()
    await appeler("POST", "/auth/email-otp/send-verification-otp", { email, type: "sign-in" })
    const bon = await dernierCode(email)
    const faux = bon === "000000" ? "111111" : "000000"
    for (let i = 0; i < 3; i++) {
      const r = await appeler("POST", "/auth/sign-in/email-otp", { email, otp: faux })
      expect([r.statut, r.corps.code]).toEqual([400, "CODE_INVALIDE"])
    }
    const r = await appeler("POST", "/auth/sign-in/email-otp", { email, otp: bon })
    expect(r.corps.code).toBe("TROP_D_ESSAIS")
    expect(r.cookie).toBeNull()
  })

  it("code expiré : CODE_EXPIRE", async () => {
    const email = adresse()
    await appeler("POST", "/auth/email-otp/send-verification-otp", { email, type: "sign-in" })
    const code = await dernierCode(email)
    await base().query("UPDATE codes SET expire_le = now() - interval '1 minute' WHERE identifiant LIKE $1", [`%${email}%`])
    const r = await appeler("POST", "/auth/sign-in/email-otp", { email, otp: code })
    expect([r.statut, r.corps.code]).toEqual([400, "CODE_EXPIRE"])
  })

  it("trop de codes pour une adresse : TROP_DE_CODES, et rien ne part", async () => {
    const email = adresse()
    for (let i = 0; i < 3; i++) expect((await appeler("POST", "/auth/email-otp/send-verification-otp", { email, type: "sign-in" })).statut).toBe(200)
    const r = await appeler("POST", "/auth/email-otp/send-verification-otp", { email, type: "sign-in" })
    expect([r.statut, r.corps.code]).toEqual([429, "TROP_DE_CODES"])
    expect((await appeler("GET", `/dev/courriels?a=${encodeURIComponent(email)}`)).corps.courriels).toHaveLength(3)
  })

  it("session expirée ou révoquée : plus connecté. Aucun cache de cookie", async () => {
    const c = await connecter()
    await base().query("DELETE FROM sessions WHERE compte_id = $1", [c.id])
    expect((await appeler("GET", "/v1/moi", undefined, c.cookie)).corps.connecte).toBe(false)
  })

  it("session de 30 jours", async () => {
    const c = await connecter()
    const { rows } = await base().query("SELECT expire_le FROM sessions WHERE compte_id = $1", [c.id])
    const jours = (new Date(rows[0].expire_le).getTime() - Date.now()) / 86_400_000
    expect(jours).toBeGreaterThan(29.9)
    expect(jours).toBeLessThan(30.1)
  })
})

describe("âge, par les bornes", () => {
  it.each([
    ["15 ans aujourd'hui", () => dateIlYA(15), true],
    ["15 ans demain", () => dateIlYA(15, 1), false],
    ["14 ans", () => dateIlYA(14), false],
    ["naissance aujourd'hui", () => aujourdhuiParis(), false],
  ])("%s", (_n, date, ok) => {
    const v = jugerNaissance(date())
    expect(v.ok).toBe(ok)
    if (!ok && !v.ok) expect(v.raison).toBe("trop_jeune")
  })

  it("majeur et mineur, à un jour près", () => {
    expect(jugerNaissance(dateIlYA(18))).toMatchObject({ ok: true, mineur: false })
    expect(jugerNaissance(dateIlYA(18, 1))).toMatchObject({ ok: true, mineur: true })
  })

  it.each(["2008-02-30", "14/03/2008", "20080314", "", "2008-13-01"])("date illisible : %s", (d) => expect(jugerNaissance(d)).toEqual({ ok: false, raison: "format" }))

  it("date future, date absurde", () => {
    expect(jugerNaissance("2999-01-01")).toEqual({ ok: false, raison: "futur" })
    expect(jugerNaissance("1800-01-01")).toEqual({ ok: false, raison: "trop_ancien" })
  })

  it("le 29 février devient le 1er mars une année non bissextile", () => expect(anniversaire("2008-02-29", 15)).toBe("2023-03-01"))

  it("jour de Paris, pas d'UTC : 23h30 UTC le 05/11 vaut le 06/11", () => expect(aujourdhuiParis(new Date("2026-11-05T23:30:00Z"))).toBe("2026-11-06"))
})

describe("refus sous 15 ans", () => {
  it("supprime le compte créé par le code, sa session et sa clé, sans trace nominative", async () => {
    const c = await connecter()
    const r = await appeler("PATCH", "/v1/profil", { naissance: dateIlYA(14) }, c.cookie)
    expect([r.statut, r.corps.code]).toEqual([403, "AGE_REFUSE"])
    for (const [t, k] of [["comptes", "id"], ["sessions", "compte_id"], ["profils", "compte_id"], ["cles_comptes", "compte_id"]]) expect(await compter(t, k, c.id)).toBe(0)
    expect(await compter("comptes", "email", c.email)).toBe(0)
    expect(r.brut.headers.getSetCookie().some((x) => /session_token=;.*Max-Age=0/.test(x))).toBe(true)
    expect((await appeler("GET", "/v1/moi", undefined, c.cookie)).corps.connecte).toBe(false)
    const { rows } = await base().query("SELECT compte_hache FROM effacements")
    expect(JSON.stringify(rows)).not.toContain(c.email)
    expect(JSON.stringify(rows)).not.toContain(c.id)
  })

  it("levier age_ignore : un enfant de 12 ans passe (la garantie sait échouer)", async () => {
    sabotage("age_ignore")
    const c = await connecter()
    expect((await appeler("PATCH", "/v1/profil", { naissance: dateIlYA(12) }, c.cookie)).statut).toBe(200)
  })

  it("levier refus_sans_suppression : le compte reste (la garantie sait échouer)", async () => {
    sabotage("refus_sans_suppression")
    const c = await connecter()
    expect((await appeler("PATCH", "/v1/profil", { naissance: dateIlYA(14) }, c.cookie)).statut).toBe(403)
    expect(await compter("comptes", "id", c.id)).toBe(1)
  })
})

describe("onboarding", () => {
  it("avance étape par étape, et reprend où il en était", async () => {
    const c = await connecter()
    const etape = async () => (await appeler("GET", "/v1/moi", undefined, c.cookie)).corps.onboarding
    expect(await etape()).toBe("naissance")
    await appeler("PATCH", "/v1/profil", { naissance: "2008-03-14" }, c.cookie)
    expect(await etape()).toBe("classe")
    await appeler("PATCH", "/v1/profil", { classe: "Terminale" }, c.cookie)
    expect(await etape()).toBe("filiere")
    await appeler("PATCH", "/v1/profil", { voie: "Générale" }, c.cookie)
    expect(await etape()).toBe("prenom")
    const fin = await appeler("PATCH", "/v1/profil", { prenom: "Léa", notifications: true, fini: true }, c.cookie)
    expect(fin.corps).toMatchObject({ onboarding: null, prenom: "Léa", notifications: true, classe: "Terminale", voie: "Générale", mineur: expect.any(Boolean) })
    const { rows } = await base().query("SELECT sujet, valeur FROM consentements WHERE compte_id = $1", [c.id])
    expect(rows).toEqual([{ sujet: "notifications", valeur: true }])
  })

  it("refuse une fin d'onboarding sans âge", async () => {
    const c = await connecter()
    expect((await appeler("PATCH", "/v1/profil", { fini: true }, c.cookie)).statut).toBe(400)
  })

  it("la date ne se change pas une fois posée", async () => {
    const c = await connecter()
    await appeler("PATCH", "/v1/profil", { naissance: "2008-03-14" }, c.cookie)
    expect((await appeler("PATCH", "/v1/profil", { naissance: "2000-01-01" }, c.cookie)).statut).toBe(409)
  })

  it.each([
    [{ classe: "Maternelle" }],
    [{ inconnu: 1 }],
    [{ naissance: "pas une date" }],
  ])("refuse %j", async (p) => {
    const c = await connecter()
    expect((await appeler("PATCH", "/v1/profil", p, c.cookie)).statut).toBe(400)
  })

  it("la voie suit la classe : un domaine au lycée est refusé, changer de classe redemande la voie", async () => {
    const c = await connecter()
    await appeler("PATCH", "/v1/profil", { naissance: "2008-03-14", classe: "Terminale" }, c.cookie)
    expect((await appeler("PATCH", "/v1/profil", { voie: "Santé" }, c.cookie)).statut).toBe(400)
    await appeler("PATCH", "/v1/profil", { voie: "Générale" }, c.cookie)
    const r = await appeler("PATCH", "/v1/profil", { classe: "Licence 1" }, c.cookie)
    expect(r.corps.voie).toBeNull()
    expect(r.corps.onboarding).toBe("filiere")
  })

  it("abandon : effacé après 7 jours par la tâche protégée, jamais avant", async () => {
    process.env.CRON_SECRET = "secret-taches-assez-long"
    const vieux = await connecter()
    const recent = await connecter()
    const fini = await inscrire()
    await base().query("UPDATE comptes SET cree_le = now() - interval '8 days' WHERE id = ANY($1)", [[vieux.id, fini.id]])
    expect((await appeler("GET", "/v1/taches/quotidienne")).statut).toBe(401)
    expect((await appeler("GET", "/v1/taches/quotidienne", undefined, null, { authorization: "Bearer secret-taches-assez-long" })).statut).toBe(200)
    expect(await compter("comptes", "id", vieux.id)).toBe(0)
    expect(await compter("comptes", "id", recent.id)).toBe(1)
    expect(await compter("comptes", "id", fini.id)).toBe(1)
  })

  it("etapeDe sur zéro profil", () => expect(etapeDe(null)).toBe("naissance"))
})

describe("chiffrement", () => {
  it("prénom et date ne sont jamais en clair en base, `majeur_le` si", async () => {
    const c = await connecter()
    await appeler("PATCH", "/v1/profil", { naissance: "2008-03-14", prenom: "Philomène" }, c.cookie)
    const { rows } = await base().query("SELECT * FROM profils WHERE compte_id = $1", [c.id])
    const brut = JSON.stringify(rows[0])
    expect(brut).not.toContain("Philomène")
    expect(brut).not.toContain("2008-03-14")
    expect(rows[0].majeur_le).toBe("2026-04-01")
  })

  it("levier profil_en_clair : le prénom se lit dans la table (la garantie sait échouer)", async () => {
    sabotage("profil_en_clair")
    const c = await connecter()
    await appeler("PATCH", "/v1/profil", { prenom: "Philomène" }, c.cookie)
    expect(JSON.stringify((await base().query("SELECT * FROM profils WHERE compte_id = $1", [c.id])).rows[0])).toContain("Philomène")
  })

  it("une clé par compte, enveloppée : la table seule ne déchiffre rien", async () => {
    const a = await connecter()
    const b = await connecter()
    const [ca, cb] = [await cleDuCompte(base(), a.id), await cleDuCompte(base(), b.id)]
    expect(ca.equals(cb)).toBe(false)
    const { rows } = await base().query("SELECT cle_chiffree FROM cles_comptes WHERE compte_id = $1", [a.id])
    expect(rows[0].cle_chiffree).not.toContain(ca.toString("base64"))
  })

  it("le texte d'un compte recopié sur un autre ne se déchiffre pas, ni une valeur modifiée", async () => {
    const cle = Buffer.alloc(32, 1)
    const c = chiffrer("Léa", cle, "prenom:a")
    expect(dechiffrer(c, cle, "prenom:a")).toBe("Léa")
    expect(() => dechiffrer(c, cle, "prenom:b")).toThrow()
    expect(() => dechiffrer(c, Buffer.alloc(32, 2), "prenom:a")).toThrow()
    const [v, iv, tag, corps] = c.split(".")
    expect(() => dechiffrer([v, iv, tag, `A${corps.slice(1)}`].join("."), cle, "prenom:a")).toThrow()
  })

  it("sans clé maîtresse : l'écriture échoue, jamais de repli en clair", async () => {
    const c = await connecter()
    delete process.env.CLAIRIERE_CLE_MAITRESSE
    await expect(appeler("PATCH", "/v1/profil", { prenom: "Léa" }, c.cookie).then((r) => r.statut)).resolves.toBe(500)
    expect((await base().query("SELECT prenom_chiffre FROM profils WHERE compte_id = $1", [c.id])).rows[0]?.prenom_chiffre ?? null).toBeNull()
  })
})

describe("changement d'adresse", () => {
  it("code à la nouvelle adresse, avis à l'ancienne, et l'ancienne ne connecte plus", async () => {
    const c = await connecter()
    const nouvelle = adresse()
    expect((await appeler("POST", "/v1/compte/email", { email: nouvelle }, c.cookie)).statut).toBe(200)
    const code = await dernierCode(nouvelle)
    expect((await appeler("POST", "/v1/compte/email/confirmer", { email: nouvelle, code: code === "000000" ? "111111" : "000000" }, c.cookie)).corps.code).toBe("CODE_INVALIDE")
    expect((await appeler("POST", "/v1/compte/email/confirmer", { email: nouvelle, code }, c.cookie)).statut).toBe(200)
    expect((await base().query("SELECT email FROM comptes WHERE id = $1", [c.id])).rows[0].email).toBe(nouvelle)
    const avis = (await appeler("GET", `/dev/courriels?a=${encodeURIComponent(c.email)}`)).corps.courriels
    expect(avis[0].genre).toBe("changement_adresse_avis")
    expect((await appeler("GET", "/v1/moi", undefined, c.cookie)).corps.email).toBe(nouvelle)
  })

  it("exige une session, et ne dit pas si l'adresse est déjà prise", async () => {
    expect((await appeler("POST", "/v1/compte/email", { email: adresse() })).statut).toBe(401)
    const a = await connecter()
    const b = await connecter()
    expect((await appeler("POST", "/v1/compte/email", { email: b.email }, a.cookie)).statut).toBe(200)
    expect((await appeler("GET", `/dev/courriels?a=${encodeURIComponent(b.email)}`)).corps.courriels[0].genre).not.toBe("changement_adresse_code")
  })
})

describe("suppression du compte", () => {
  it("efface tout, sessions et droits compris, et prévient l'adresse", async () => {
    const c = await inscrire()
    await ouvrirDroit({ compteId: c.id, source: "attribution", offre: "mois", payeur: "eleve", cleIdempotence: `t-${c.id}` })
    const r = await appeler("DELETE", "/v1/compte", undefined, c.cookie)
    expect(r.statut).toBe(200)
    for (const [t, k] of [["comptes", "id"], ["sessions", "compte_id"], ["profils", "compte_id"], ["cles_comptes", "compte_id"], ["droits", "compte_id"], ["consentements", "compte_id"]]) expect(await compter(t, k, c.id)).toBe(0)
    expect((await appeler("GET", "/v1/moi", undefined, c.cookie)).corps.connecte).toBe(false)
    expect((await appeler("GET", `/dev/courriels?a=${encodeURIComponent(c.email)}`)).corps.courriels[0].genre).toBe("suppression")
    expect((await appeler("DELETE", "/v1/compte", undefined, c.cookie)).statut).toBe(401)
  })

  it("le même e-mail repart de zéro : rien de l'ancien compte", async () => {
    const c = await inscrire()
    await appeler("DELETE", "/v1/compte", undefined, c.cookie)
    await base().query("DELETE FROM envois_codes WHERE cle = $1", [c.email])
    const d = await connecter(c.email)
    expect(d.id).not.toBe(c.id)
    expect((await appeler("GET", "/v1/moi", undefined, d.cookie)).corps).toMatchObject({ onboarding: "naissance", prenom: null, classe: null })
  })

  it("efface aussi l'adresse dans les journaux de Brevo, et un refus de Brevo n'empêche pas l'effacement", async () => {
    const c = await inscrire()
    const appels: string[] = []
    vi.stubGlobal("fetch", vi.fn(async (u: string, init: RequestInit) => {
      appels.push(`${init.method} ${u}`)
      return new Response("{}", { status: init.method === "DELETE" ? 500 : 201 })
    }))
    process.env.CLAIRIERE_COURRIEL = "brevo"
    process.env.BREVO_CLE_API = "cle-de-test"
    process.env.CLAIRIERE_COURRIEL_DE = "bonjour@clairiere.eu"
    vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      expect((await appeler("DELETE", "/v1/compte", undefined, c.cookie)).statut).toBeLessThan(300)
      await new Promise((r) => setTimeout(r, 0))
      expect(appels).toContain(`DELETE https://api.brevo.com/v3/smtp/log/${encodeURIComponent(c.email)}`)
      expect((await base().query("SELECT 1 FROM comptes WHERE id = $1", [c.id])).rows).toHaveLength(0)
    } finally {
      vi.unstubAllGlobals()
      process.env.CLAIRIERE_COURRIEL = "affiche"
      delete process.env.BREVO_CLE_API
      delete process.env.CLAIRIERE_COURRIEL_DE
    }
  })

  it("levier suppression_partielle : le profil reste (la garantie sait échouer)", async () => {
    sabotage("suppression_partielle")
    const c = await inscrire()
    await appeler("DELETE", "/v1/compte", undefined, c.cookie)
    expect(await compter("profils", "compte_id", c.id)).toBe(1)
  })

  it("un compte ne supprime que lui-même", async () => {
    const a = await inscrire()
    const b = await inscrire()
    await appeler("DELETE", "/v1/compte", undefined, a.cookie)
    expect(await compter("comptes", "id", b.id)).toBe(1)
  })
})

describe("e-mails affichés sans envoi", () => {
  it("la route des e-mails est refusée en production, et le mode d'affichage aussi", async () => {
    const email = adresse()
    await appeler("POST", "/auth/email-otp/send-verification-otp", { email, type: "sign-in" })
    process.env.VERCEL_ENV = "production"
    expect((await appeler("GET", `/dev/courriels?a=${encodeURIComponent(email)}`)).statut).toBe(404)
    const { envoyerCourriel, modeCourriel } = await import("../courriel")
    expect(() => modeCourriel()).toThrow(/refusé en production/)
    await expect(envoyerCourriel({ a: email, sujet: "x", texte: "x", html: "x", genre: "x" })).rejects.toThrow()
  })

  it("sans réglage, la production vise le vrai transport, jamais l'affichage", async () => {
    const { modeCourriel } = await import("../courriel")
    delete process.env.CLAIRIERE_COURRIEL
    process.env.VERCEL_ENV = "production"
    expect(modeCourriel()).toBe("brevo")
    delete process.env.VERCEL_ENV
    expect(modeCourriel()).toBe("affiche")
  })

  it("levier courriel_prod_affiche : l'affichage reste ouvert (la garantie sait échouer)", async () => {
    const { modeCourriel } = await import("../courriel")
    process.env.VERCEL_ENV = "production"
    sabotage("courriel_prod_affiche")
    expect(modeCourriel()).toBe("affiche")
  })
})

describe("droits, pour Claudette 2", () => {
  it("ouvre, relit, ferme. /moi suit", async () => {
    const c = await inscrire()
    const d = await ouvrirDroit({ compteId: c.id, source: "paiement", offre: "mois", payeur: "parent", cleIdempotence: `d1-${c.id}` })
    expect(d.offre).toBe("mois")
    expect((await appeler("GET", "/v1/moi", undefined, c.cookie)).corps).toMatchObject({ offre: "mois", payeur: "parent", reste: null })
    await fermerDroit({ compteId: c.id, motif: "resilie", cleIdempotence: "f" })
    expect((await appeler("GET", "/v1/moi", undefined, c.cookie)).corps).toMatchObject({ offre: "gratuit", payeur: null })
  })

  it("idempotent, même en même temps : le webhook et le retour de paiement n'ouvrent qu'un droit", async () => {
    const c = await inscrire()
    const cle = `x-${c.id}`
    const r = await Promise.all(Array.from({ length: 8 }, () => ouvrirDroit({ compteId: c.id, source: "paiement", offre: "pack", payeur: "eleve", finLe: new Date(Date.now() + 86_400_000), cleIdempotence: cle })))
    expect(new Set(r.map((x) => x.id)).size).toBe(1)
    expect(await compter("droits", "compte_id", c.id)).toBe(1)
  })

  it("double achat, clés différentes : un seul droit ouvert, par contrainte de la base", async () => {
    const c = await inscrire()
    await ouvrirDroit({ compteId: c.id, source: "paiement", offre: "mois", payeur: "eleve", cleIdempotence: `a-${c.id}` })
    const b = await ouvrirDroit({ compteId: c.id, source: "paiement", offre: "pack", payeur: "eleve", cleIdempotence: `b-${c.id}` })
    expect(b.offre).toBe("mois")
    // La garantie est structurelle : une écriture directe est refusée par l'index, sans passer par le code.
    await expect(base().query("INSERT INTO droits (compte_id, source, offre, cle_idempotence) VALUES ($1, 'code', 'mois', $2)", [c.id, `direct-${c.id}`])).rejects.toThrow(/droits_un_seul_ouvert/)
  })

  it("un droit expiré n'ouvre plus rien, et n'empêche pas le suivant", async () => {
    const c = await inscrire()
    await ouvrirDroit({ compteId: c.id, source: "code", offre: "pack", payeur: "eleve", finLe: new Date(Date.now() - 1000), cleIdempotence: `e-${c.id}` })
    expect(await droitOuvert(c.id)).toBeNull()
    const n = await ouvrirDroit({ compteId: c.id, source: "code", offre: "mois", payeur: "eleve", cleIdempotence: `n-${c.id}` })
    expect(n.offre).toBe("mois")
  })

  it("programmer la fin, puis la reprendre", async () => {
    const c = await inscrire()
    await ouvrirDroit({ compteId: c.id, source: "paiement", offre: "mois", payeur: "eleve", cleIdempotence: `p-${c.id}` })
    const fin = new Date(Date.now() + 10 * 86_400_000)
    await programmerFin({ compteId: c.id, finLe: fin })
    expect((await appeler("GET", "/v1/moi", undefined, c.cookie)).corps.resiliation_le).toBe(fin.toISOString())
    await programmerFin({ compteId: c.id, finLe: null })
    expect((await appeler("GET", "/v1/moi", undefined, c.cookie)).corps.resiliation_le).toBeNull()
  })

  it("un événement Stripe se traite une seule fois", async () => {
    expect(await evenementDejaTraite("evt_1")).toBe(false)
    expect(await evenementDejaTraite("evt_1")).toBe(true)
  })
})
