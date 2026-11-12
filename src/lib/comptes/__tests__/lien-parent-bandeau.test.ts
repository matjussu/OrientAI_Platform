/**
 * Le bandeau « En attente de votre parent » (ordre 2026-11-11-2130, casses 1 et 1 bis du rapport break-ui du 11/11). Il disait
 * « parent@exemple.fr » et « 7 jours » à tous. Le serveur rend maintenant l'adresse masquée et la vraie fin du lien, jamais l'adresse
 * en clair : ni dans la réponse, ni dans un journal. Vrai PostgreSQL ; leviers joués dans le même fichier (règle 9).
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { base } from "../base"
import { DUREE_LIEN_MS, masquerAdresse, purgerLiensParentSansAchat } from "../paiement"
import type { Sabotage } from "../sabotage"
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
const MINEUR = `${new Date().getFullYear() - 16}-03-14`

describe("la règle de masquage", () => {
  it("première lettre, trois points, domaine entier", () => {
    expect(masquerAdresse("parent@gmail.com")).toBe("p•••@gmail.com")
  })
  it("une adresse d'une lettre : les trois points ne disent pas la longueur", () => {
    expect(masquerAdresse("a@free.fr")).toBe("a•••@free.fr")
    expect(masquerAdresse("a@free.fr").length).toBe(masquerAdresse("anne-sophie@free.fr").length)
  })
  it("sans point avant l'arobase, comme avec", () => {
    expect(masquerAdresse("jean@orange.fr")).toBe("j•••@orange.fr")
    expect(masquerAdresse("jean.dupont@orange.fr")).toBe("j•••@orange.fr")
  })
  it("sans point dans le domaine (le serveur n'en enverrait pas, la règle tient quand même)", () => {
    expect(masquerAdresse("jean@localhost")).toBe("j•••@localhost")
  })
  it("60 caractères : le domaine reste entier, le reste tient en quatre signes", () => {
    const longue = "jean-baptiste.de-la-tour-du-pin@lycee-international.ac-paris.fr"
    expect(longue.length).toBeGreaterThanOrEqual(60)
    expect(masquerAdresse(longue)).toBe("j•••@lycee-international.ac-paris.fr")
  })
  it("une première lettre accentuée n'est pas coupée en deux", () => {
    expect(masquerAdresse("élodie@exemple.fr")).toBe("é•••@exemple.fr")
  })
  it("illisible : trois points seuls, jamais l'adresse", () => {
    for (const a of ["", "sans-arobase", "@exemple.fr", "jean@"]) expect(masquerAdresse(a)).toBe("•••")
  })
  it("levier adresse_parent_en_clair : l'adresse sort entière", () => {
    saboter("adresse_parent_en_clair")
    expect(masquerAdresse("parent@gmail.com")).toBe("parent@gmail.com")
  })
})

describe("ce que le serveur rend à l'élève", () => {
  const ADRESSE = "jean-baptiste.durand@exemple.test"
  async function enAttente() {
    const e = await inscrire(MINEUR)
    expect((await appeler("POST", "/v1/parent/lien", { offre: "mois", email: ADRESSE }, e.cookie)).statut).toBe(200)
    return e
  }

  it("l'adresse masquée et la vraie fin du lien", async () => {
    const e = await enAttente()
    const avant = Date.now()
    const r = await appeler("GET", "/v1/paiement/etat", undefined, e.cookie)
    expect(r.statut).toBe(200)
    expect(r.corps).toMatchObject({ etat: "attente", parent: "j•••@exemple.test" })
    const fin = new Date((r.corps as { expire_le: string }).expire_le).getTime()
    expect(Math.abs(fin - (avant + DUREE_LIEN_MS))).toBeLessThan(60_000)
    // Elle se lit en base, pas recalculée : on la recule, la réponse suit.
    await base().query("UPDATE liens_parent SET expire_le = now() + interval '2 days' WHERE compte_id = $1", [e.id])
    const r2 = await appeler("GET", "/v1/paiement/etat", undefined, e.cookie)
    expect(Math.abs(new Date((r2.corps as { expire_le: string }).expire_le).getTime() - (Date.now() + 2 * 86400_000))).toBeLessThan(60_000)
  })

  it("l'adresse en clair ne sort ni dans la réponse ni dans un journal", async () => {
    const journal: string[] = []
    for (const n of ["log", "info", "warn", "error", "debug"] as const) vi.spyOn(console, n).mockImplementation((...a: unknown[]) => void journal.push(a.map(String).join(" ")))
    const e = await enAttente()
    const r = await appeler("GET", "/v1/paiement/etat", undefined, e.cookie)
    expect(JSON.stringify(r.corps)).not.toContain("jean-baptiste")
    expect(journal.join("\n")).not.toContain("jean-baptiste")
  })

  it("levier adresse_parent_en_clair : la réponse la porte (le contrôle ci-dessus sait rougir)", async () => {
    const e = await enAttente()
    saboter("adresse_parent_en_clair")
    const r = await appeler("GET", "/v1/paiement/etat", undefined, e.cookie)
    expect(JSON.stringify(r.corps)).toContain(ADRESSE)
  })

  it("sans session : rien", async () => {
    expect((await appeler("GET", "/v1/paiement/etat")).statut).toBe(401)
  })

  it("un élève ne lit que son lien", async () => {
    await enAttente()
    const autre = await inscrire(MINEUR)
    const r = await appeler("GET", "/v1/paiement/etat", undefined, autre.cookie)
    expect(r.corps).toEqual({ etat: "" })
  })
})

// ---- Casse 1 bis : Annuler, Renvoyer, Changer d'adresse (go de Matteo 15142 : Q1 a, Q2 a, Q3 laisser faire). ----
describe("les trois gestes du bandeau", () => {
  const jetonDe = async (adresse: string) => {
    const { rows } = await base().query<{ texte: string }>("SELECT texte FROM courriels_affiches WHERE a = $1 ORDER BY id DESC LIMIT 1", [adresse])
    return rows[0].texte.match(/\/parent\/([A-Za-z0-9_-]+)/)![1]
  }
  const etatDuJeton = async (jeton: string) => ((await appeler("GET", `/v1/parent/${jeton}`)).corps as { etat: string }).etat
  let n = 0
  async function envoye() {
    const e = await inscrire(MINEUR)
    const adresse = `parent-geste-${++n}@exemple.test`
    expect((await appeler("POST", "/v1/parent/lien", { offre: "mois", email: adresse }, e.cookie)).statut).toBe(200)
    return { ...e, adresse, jeton: await jetonDe(adresse) }
  }

  it("Annuler : le lien ne paie plus, le bandeau part, le parent voit le lien périmé", async () => {
    const e = await envoye()
    expect(await etatDuJeton(e.jeton)).toBe("ouvert")
    expect((await appeler("POST", "/v1/parent/lien/annuler", {}, e.cookie)).statut).toBe(200)
    expect((await appeler("GET", "/v1/paiement/etat", undefined, e.cookie)).corps).toEqual({ etat: "" })
    expect(await etatDuJeton(e.jeton)).toBe("annule")
    const s = await appeler("POST", `/v1/parent/${e.jeton}/session`, {})
    expect(s.statut).toBe(409)
    expect((s.corps as { code: string }).code).toBe("LIEN_FERME")
    // Le parent ne peut plus non plus le « refuser » : il reste annulé.
    await appeler("POST", `/v1/parent/${e.jeton}/refus`, {})
    expect(await etatDuJeton(e.jeton)).toBe("annule")
  })

  it("levier lien_annule_ouvert : le lien annulé redevient payable (le contrôle sait rougir)", async () => {
    const e = await envoye()
    await appeler("POST", "/v1/parent/lien/annuler", {}, e.cookie)
    saboter("lien_annule_ouvert")
    expect(await etatDuJeton(e.jeton)).toBe("ouvert")
  })

  it("levier annulation_inerte : le bandeau reste en attente après Annuler", async () => {
    const e = await envoye()
    saboter("annulation_inerte")
    await appeler("POST", "/v1/parent/lien/annuler", {}, e.cookie)
    expect((await appeler("GET", "/v1/paiement/etat", undefined, e.cookie)).corps).toMatchObject({ etat: "attente" })
  })

  it("Renvoyer : un nouveau lien à la même adresse, l'ancien annulé, une nouvelle fin", async () => {
    const e = await envoye()
    await base().query("UPDATE liens_parent SET expire_le = now() + interval '1 day' WHERE compte_id = $1", [e.id])
    const r = await appeler("POST", "/v1/parent/lien/renvoyer", {}, e.cookie)
    expect(r.statut).toBe(200)
    expect(r.corps).toMatchObject({ ok: true, parent: "p•••@exemple.test" })
    const nouveau = await jetonDe(e.adresse)
    expect(nouveau).not.toBe(e.jeton)
    expect(await etatDuJeton(e.jeton)).toBe("annule")
    expect(await etatDuJeton(nouveau)).toBe("ouvert")
    const etat = (await appeler("GET", "/v1/paiement/etat", undefined, e.cookie)).corps as { expire_le: string }
    expect(Math.abs(new Date(etat.expire_le).getTime() - (Date.now() + DUREE_LIEN_MS))).toBeLessThan(60_000)
    // Même offre que le lien d'origine.
    const { rows } = await base().query<{ offre: string }>("SELECT DISTINCT offre FROM liens_parent WHERE compte_id = $1", [e.id])
    expect(rows).toHaveLength(1)
  })

  it("Renvoyer est limité : 3 envois par jour en tout, création comprise", async () => {
    const e = await envoye()
    expect((await appeler("POST", "/v1/parent/lien/renvoyer", {}, e.cookie)).statut).toBe(200)
    expect((await appeler("POST", "/v1/parent/lien/renvoyer", {}, e.cookie)).statut).toBe(200)
    const quatrieme = await appeler("POST", "/v1/parent/lien/renvoyer", {}, e.cookie)
    expect(quatrieme.statut).toBe(429)
    expect((quatrieme.corps as { code: string }).code).toBe("TROP_DE_LIENS")
    // Refusé, il n'a rien annulé : le dernier lien marche encore.
    expect(await etatDuJeton(await jetonDe(e.adresse))).toBe("ouvert")
  })

  it("levier renvoi_sans_limite : le quatrième part (le contrôle sait rougir)", async () => {
    const e = await envoye()
    await appeler("POST", "/v1/parent/lien/renvoyer", {}, e.cookie)
    await appeler("POST", "/v1/parent/lien/renvoyer", {}, e.cookie)
    saboter("renvoi_sans_limite")
    expect((await appeler("POST", "/v1/parent/lien/renvoyer", {}, e.cookie)).statut).toBe(200)
  })

  it("deux clics en même temps ne contournent pas la limite", async () => {
    const e = await envoye()
    await appeler("POST", "/v1/parent/lien/renvoyer", {}, e.cookie)
    const deux = await Promise.all([appeler("POST", "/v1/parent/lien/renvoyer", {}, e.cookie), appeler("POST", "/v1/parent/lien/renvoyer", {}, e.cookie)])
    expect(deux.map((r) => r.statut).sort()).toEqual([200, 429])
    const { rows } = await base().query<{ n: string }>("SELECT count(*) AS n FROM liens_parent WHERE compte_id = $1 AND etat = 'envoye'", [e.id])
    expect(Number(rows[0].n)).toBe(1)
  })

  it("Changer d'adresse : l'envoi à la nouvelle adresse annule l'ancien lien", async () => {
    const e = await envoye()
    expect((await appeler("POST", "/v1/parent/lien", { offre: "mois", email: "maman.durand@exemple.test" }, e.cookie)).statut).toBe(200)
    expect(await etatDuJeton(e.jeton)).toBe("annule")
    expect(await etatDuJeton(await jetonDe("maman.durand@exemple.test"))).toBe("ouvert")
    expect((await appeler("GET", "/v1/paiement/etat", undefined, e.cookie)).corps).toMatchObject({ etat: "attente", parent: "m•••@exemple.test" })
  })

  it("un e-mail qui ne part pas ne casse pas l'ancien lien", async () => {
    const e = await envoye()
    process.env.CLAIRIERE_COURRIEL = "brevo"
    delete process.env.BREVO_CLE_API
    const r = await appeler("POST", "/v1/parent/lien/renvoyer", {}, e.cookie).catch(() => ({ statut: 500 }))
    monterEnv(url)
    expect(r.statut).toBeGreaterThanOrEqual(500)
    expect(await etatDuJeton(e.jeton)).toBe("ouvert")
  })

  it("chacun son lien : un élève n'annule ni ne renvoie celui d'un autre ; sans session, rien", async () => {
    const a = await envoye()
    const b = await inscrire(MINEUR)
    await appeler("POST", "/v1/parent/lien/annuler", {}, b.cookie)
    expect(await etatDuJeton(a.jeton)).toBe("ouvert")
    expect((await appeler("POST", "/v1/parent/lien/renvoyer", {}, b.cookie)).statut).toBe(404)
    expect((await appeler("POST", "/v1/parent/lien/annuler", {})).statut).toBe(401)
    expect((await appeler("POST", "/v1/parent/lien/renvoyer", {})).statut).toBe(401)
    // Renvoyer ne prend aucune adresse du client : rien à énumérer.
    await appeler("POST", "/v1/parent/lien/renvoyer", { email: "autre@exemple.test" }, a.cookie)
    const { rows } = await base().query("SELECT 1 FROM courriels_affiches WHERE a = 'autre@exemple.test'")
    expect(rows).toHaveLength(0)
  })

  it("la purge à 30 jours emporte aussi un lien annulé", async () => {
    const e = await envoye()
    await appeler("POST", "/v1/parent/lien/annuler", {}, e.cookie)
    await base().query("UPDATE liens_parent SET expire_le = now() - interval '31 days' WHERE compte_id = $1", [e.id])
    await purgerLiensParentSansAchat()
    const { rows } = await base().query("SELECT 1 FROM liens_parent WHERE compte_id = $1", [e.id])
    expect(rows).toHaveLength(0)
  })
})
