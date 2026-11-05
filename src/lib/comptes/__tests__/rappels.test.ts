// @vitest-environment node
/**
 * Rappels de dates (ordre 2026-11-05-1345), sur un vrai PostgreSQL et par les vraies routes. Aucun vrai e-mail : transport `affiche`.
 * Chaque garantie a son levier `CLAIRIERE_SABOTAGE_COMPTES`, et un test qui exige le défaut quand il est posé. Une date fausse se prouve sur une liste altérée, dans le test même.
 */
import { readFileSync } from "node:fs"

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { oublierAuth } from "../auth"
import { base, fermerBase, transaction } from "../base"
import { CLASSES } from "../listes"
import { effacerCompte, purgerTraces } from "../profil"
import { desinscriptionValide, envoyerRappelA, envoyerRappels, jourDesRappels, lienDesinscription } from "../rappels"
import { RAPPELS, rappelDuJour, rappelsPourClasse, resteUnRappel, type RappelDate } from "../rappels-dates"
import { passerTacheQuotidienne } from "../taches"
import { creerBaseDeTest, monterEnv } from "./base-test"
import { appeler, inscrire } from "./parcours"

const texteOfficiel = readFileSync("docs/comptes/sources/calendrier-parcoursup-2027.txt", "utf8").replace(/\s+/g, " ")
const LE = (jour: string) => () => Date.parse(`${jour}T03:00:00Z`)
const VOEUX = RAPPELS.find((r) => r.id === "parcoursup-voeux-fin-2027")!
const DANS_LA_FENETRE = LE("2027-03-05")

/** La forme française d'une date, depuis le calendrier réel : « jeudi 1er avril 2027 ». */
const enFrancais = (iso: string) => new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`)).replace(/ 1 /, " 1er ")

function ecartsAvecLaSource(liste: readonly RappelDate[]): string[] {
  const ecarts: string[] = []
  for (const r of liste) {
    for (const d of r.dates) {
      if (!texteOfficiel.includes(d.source)) ecarts.push(`${r.id} : « ${d.source} » absent du calendrier`)
      const long = enFrancais(d.iso)
      if (!d.source.toLowerCase().includes(long.slice(0, long.lastIndexOf(" ")).toLowerCase())) {
        // « Entre le vendredi 4 juin » et « LUNDI 18 JANVIER » n'ont pas l'année : le jour et le mois suffisent, l'année est vérifiée ailleurs.
        const sansSemaine = long.split(" ").slice(0, 3).join(" ")
        if (!d.source.toLowerCase().includes(sansSemaine.toLowerCase())) ecarts.push(`${r.id} : ${d.iso} est un ${long}, la source dit « ${d.source} »`)
      }
    }
  }
  return ecarts
}

describe("la liste vient du calendrier officiel", () => {
  it("chaque date est écrite dans le calendrier, et tombe le bon jour de la semaine", () => {
    expect(RAPPELS.length).toBe(8) // une liste vide ne prouverait rien
    expect(RAPPELS.flatMap((r) => r.dates).length).toBeGreaterThan(8)
    expect(ecartsAvecLaSource(RAPPELS)).toEqual([])
  })

  it("témoin : une date décalée d'un jour, ou une phrase hors du calendrier, sont vues", () => {
    const decale = [{ ...VOEUX, dates: [{ iso: "2027-03-12", source: VOEUX.dates[0].source }] }]
    const invente = [{ ...VOEUX, dates: [{ iso: "2027-03-11", source: "JEUDI 11 MARS 2027 - Fermeture de Mon Master" }] }]
    expect(ecartsAvecLaSource(decale)).toHaveLength(1)
    expect(ecartsAvecLaSource(invente)).toHaveLength(1)
  })

  it("le texte envoyé cite la date telle quelle, avec son année, sur tous les rappels datés d'un jour", () => {
    for (const r of RAPPELS.filter((x) => x.dates.length === 1)) expect(r.lignes.join(" ").toLowerCase(), r.id).toContain(enFrancais(r.dates[0].iso))
  })

  it("aucune date de démo ni Mon Master : rien d'autre que Parcoursup", () => {
    for (const r of RAPPELS) expect(`${r.sujet} ${r.lignes.join(" ")}`, r.id).not.toMatch(/master|crous|bourse|cvec|mobilité|apprentissage/i)
  })

  it("les fenêtres sont en ordre et ne se chevauchent pas : au plus un rappel par jour", () => {
    for (let i = 0; i < RAPPELS.length; i++) {
      expect(RAPPELS[i].envoi <= RAPPELS[i].jusquau, RAPPELS[i].id).toBe(true)
      if (i) expect(RAPPELS[i - 1].jusquau < RAPPELS[i].envoi, RAPPELS[i].id).toBe(true)
    }
  })

  it("Terminale seule, sur la liste fermée des classes", () => {
    expect(CLASSES.length).toBe(12)
    expect(CLASSES.filter((c) => rappelsPourClasse(c))).toEqual(["Terminale"])
    expect([rappelsPourClasse(null), rappelsPourClasse("")]).toEqual([false, false])
  })

  it("une fenêtre n'existe qu'à ses dates, et la promesse s'arrête après la dernière", () => {
    expect(rappelDuJour("2026-11-05")).toBeNull()
    expect(rappelDuJour("2027-03-03")).toBeNull()
    expect(rappelDuJour("2027-03-04")?.id).toBe(VOEUX.id)
    expect(rappelDuJour("2027-03-11")?.id).toBe(VOEUX.id)
    expect(rappelDuJour("2027-03-12")).toBeNull()
    expect([resteUnRappel("2027-09-09"), resteUnRappel("2027-09-10")]).toEqual([true, false])
  })
})

describe("le jour des rappels", () => {
  it("à Paris, pas en UTC : 23 h 30 UTC un soir d'hiver, c'est déjà le lendemain", () => {
    expect(jourDesRappels(() => Date.parse("2027-03-03T23:30:00Z"))).toBe("2027-03-04")
  })

  it("le jour forcé sert au test, jamais en production", () => {
    vi.stubEnv("CLAIRIERE_RAPPELS_JOUR", "2027-03-05")
    expect(jourDesRappels(LE("2026-11-05"))).toBe("2027-03-05")
    vi.stubEnv("VERCEL_ENV", "production")
    expect(jourDesRappels(LE("2026-11-05"))).toBe("2026-11-05")
    vi.unstubAllEnvs()
  })
})

describe("l'envoi, la désinscription", () => {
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
    process.env.CLAIRIERE_RAPPELS = "on"
    process.env.CLAIRIERE_ALERTE_EMAIL = "matteo@exemple.test"
    delete process.env.CLAIRIERE_RAPPELS_JOUR
    delete process.env.CLAIRIERE_RAPPELS_PAR_JOUR
    delete process.env.CLAIRIERE_COURRIEL_DE
    vi.spyOn(console, "error").mockImplementation(() => {})
    vi.spyOn(console, "warn").mockImplementation(() => {})
    oublierAuth()
    await fermerBase()
    // Chaque test part sans autre compte : ceux d'avant recevraient aussi le rappel.
    await base().query("DELETE FROM comptes")
    await base().query("DELETE FROM courriels_affiches")
  })

  const eleve = async (classe = "Terminale", voie = "Générale", notifications = true) => {
    const c = await inscrire("2008-03-14", classe, voie)
    if (notifications) await appeler("PATCH", "/v1/profil", { notifications: true }, c.cookie)
    return c
  }
  const rappelsDe = async (email: string) => (await base().query("SELECT sujet, texte, html, genre FROM courriels_affiches WHERE a = $1 AND genre = 'rappel_date'", [email])).rows
  const lienDe = (id: string) => lienDesinscription(id).replace("http://front.test/api", "")

  it("réglage absent : rien ne part, c'est l'état tant que Matteo n'a pas testé", async () => {
    delete process.env.CLAIRIERE_RAPPELS
    const a = await eleve()
    expect(await envoyerRappels(DANS_LA_FENETRE)).toMatchObject({ actif: false, envoyes: 0 })
    expect(await rappelsDe(a.email)).toEqual([])
  })

  it.each(["off", "ON", "1"])("réglage à « %s » : rien ne part, seul « on » exact ouvre", async (v) => {
    process.env.CLAIRIERE_RAPPELS = v
    const a = await eleve()
    expect(await envoyerRappels(DANS_LA_FENETRE)).toMatchObject({ actif: false, envoyes: 0 })
    expect(await rappelsDe(a.email)).toEqual([])
  })

  it("Terminale avec la case : le bon rappel, sa date, Parcoursup et le lien de désinscription", async () => {
    const a = await eleve()
    expect(await envoyerRappels(DANS_LA_FENETRE)).toMatchObject({ actif: true, rappel: VOEUX.id, envoyes: 1, echecs: 0, restants: 0 })
    const [m] = await rappelsDe(a.email)
    expect(m.sujet).toBe(VOEUX.sujet)
    expect(m.texte).toContain("jeudi 11 mars 2027")
    expect(m.texte).toContain("https://www.parcoursup.gouv.fr/")
    expect(m.texte).toContain(lienDesinscription(a.id))
    expect(m.html).toContain("Ne plus les recevoir")
  })

  it("une seule fois : le second passage n'envoie rien", async () => {
    const a = await eleve()
    await envoyerRappels(DANS_LA_FENETRE)
    expect(await envoyerRappels(LE("2027-03-06"))).toMatchObject({ envoyes: 0 })
    expect(await rappelsDe(a.email)).toHaveLength(1)
  })

  it("levier rappel_deux_fois : le double envoi se voit", async () => {
    const a = await eleve()
    process.env.CLAIRIERE_SABOTAGE_COMPTES = "rappel_deux_fois"
    await envoyerRappels(DANS_LA_FENETRE)
    await envoyerRappels(LE("2027-03-06"))
    expect(await rappelsDe(a.email)).toHaveLength(2)
  })

  it("deux passages en même temps : un seul e-mail, par l'écriture conditionnelle", async () => {
    const a = await eleve()
    const r = await Promise.all([envoyerRappelA(VOEUX, a), envoyerRappelA(VOEUX, a), envoyerRappelA(VOEUX, a)])
    expect(r.filter((x) => x === "envoye")).toHaveLength(1)
    expect(await rappelsDe(a.email)).toHaveLength(1)
  })

  it("rappel suivant : il part aussi, une fois chacun", async () => {
    const a = await eleve()
    await envoyerRappels(DANS_LA_FENETRE)
    await envoyerRappels(LE("2027-03-26"))
    expect((await rappelsDe(a.email)).map((m) => m.sujet).sort()).toEqual([VOEUX.sujet, RAPPELS.find((r) => r.id === "parcoursup-confirmation-fin-2027")!.sujet].sort())
  })

  it("sans la case : rien, et le levier montre que c'est bien elle qui retient", async () => {
    const sans = await eleve("Terminale", "Générale", false)
    await envoyerRappels(DANS_LA_FENETRE)
    expect(await rappelsDe(sans.email)).toEqual([])
    process.env.CLAIRIERE_SABOTAGE_COMPTES = "rappel_sans_case"
    await envoyerRappels(LE("2027-03-06"))
    expect(await rappelsDe(sans.email)).toHaveLength(1)
  })

  it("selon la classe : seule la Terminale reçoit, et le levier montre que c'est le filtre qui retient", async () => {
    const t = await eleve()
    const autres = [await eleve("Seconde", "Générale et technologique"), await eleve("Première", "Générale"), await eleve("Licence 3", "Droit"), await eleve("Master 1", "Droit"), await eleve("Autre", "Autre")]
    await envoyerRappels(DANS_LA_FENETRE)
    expect(await rappelsDe(t.email)).toHaveLength(1)
    for (const a of autres) expect(await rappelsDe(a.email)).toEqual([])
    process.env.CLAIRIERE_SABOTAGE_COMPTES = "rappel_toute_classe"
    await envoyerRappels(LE("2027-03-06"))
    for (const a of autres) expect(await rappelsDe(a.email)).toHaveLength(1)
  })

  it("onboarding pas fini : rien, même avec la case", async () => {
    const a = await eleve()
    await base().query("UPDATE profils SET onboarding_fini_le = NULL WHERE compte_id = $1", [a.id])
    await envoyerRappels(DANS_LA_FENETRE)
    expect(await rappelsDe(a.email)).toEqual([])
  })

  it("hors fenêtre : rien. En retard dans la fenêtre : il part encore, avec sa date", async () => {
    const a = await eleve()
    expect(await envoyerRappels(LE("2027-03-12"))).toMatchObject({ rappel: null, envoyes: 0 })
    expect(await envoyerRappels(LE("2026-11-05"))).toMatchObject({ rappel: null, envoyes: 0 })
    expect(await rappelsDe(a.email)).toEqual([])
    expect(await envoyerRappels(LE("2027-03-10"))).toMatchObject({ envoyes: 1 })
  })

  it("compte fermé : aucun rappel, ni au passage suivant, ni s'il part entre la liste et l'envoi", async () => {
    const a = await eleve()
    const b = await eleve()
    expect((await appeler("DELETE", "/v1/compte", undefined, a.cookie)).statut).toBe(200)
    await envoyerRappels(DANS_LA_FENETRE)
    expect(await rappelsDe(a.email)).toEqual([])
    expect(await rappelsDe(b.email)).toHaveLength(1) // témoin : l'envoi tournait

    const c = await eleve()
    await transaction((client) => effacerCompte(client, c.id, c.email))
    expect(await envoyerRappelA(VOEUX, c)).toBe("deja")
    expect(await rappelsDe(c.email)).toEqual([])
  })

  it("levier rappel_deux_fois : sans la réservation, un compte parti entre la liste et l'envoi recevrait le rappel", async () => {
    const c = await eleve()
    await transaction((client) => effacerCompte(client, c.id, c.email))
    process.env.CLAIRIERE_SABOTAGE_COMPTES = "rappel_deux_fois"
    expect(await envoyerRappelA(VOEUX, c)).toBe("envoye")
    expect(await rappelsDe(c.email)).toHaveLength(1)
  })

  it("case décochée entre la liste et l'envoi : rien ne part", async () => {
    const a = await eleve()
    await appeler("PATCH", "/v1/profil", { notifications: false }, a.cookie)
    expect(await envoyerRappelA(VOEUX, a)).toBe("deja")
    expect(await rappelsDe(a.email)).toEqual([])
  })

  it("aucun contenu de conversation ni prénom dans l'e-mail, alors qu'ils sont en base", async () => {
    const a = await eleve()
    await appeler("PATCH", "/v1/profil", { prenom: "PRENOMCANARI" }, a.cookie)
    const maj = "2026-11-05T10:00:00.000Z"
    const donnees = {
      id: "conversation-canari-1", title: "TITRECANARI", createdAt: maj, updatedAt: maj,
      messages: [
        { id: "m1", role: "user", content: "QUESTIONCANARI", createdAt: maj },
        { id: "m2", role: "assistant", content: "REPONSECANARI", createdAt: maj, clairiere: { court_circuit: false } },
      ],
    }
    expect((await appeler("PUT", `/v1/conversations/${donnees.id}`, { donnees, modifie_le: maj }, a.cookie)).statut).toBe(200)
    const { rows } = await base().query("SELECT count(*)::int AS n FROM conversations WHERE compte_id = $1", [a.id])
    expect(rows[0].n).toBe(1) // témoin : la conversation est bien là
    await envoyerRappels(DANS_LA_FENETRE)
    const [m] = await rappelsDe(a.email)
    expect(JSON.stringify(m)).not.toMatch(/CANARI/)
  })

  it("un envoi qui échoue rend sa ligne, se dit, et repart le lendemain", async () => {
    const a = await eleve()
    process.env.CLAIRIERE_COURRIEL = "brevo" // sans clé : l'envoi échoue, et rien ne part
    expect(await envoyerRappels(DANS_LA_FENETRE)).toMatchObject({ envoyes: 0, echecs: 1 })
    expect((await base().query("SELECT 1 FROM rappels_envoyes WHERE compte_id = $1", [a.id])).rowCount).toBe(0)
    process.env.CLAIRIERE_COURRIEL = "affiche"
    expect(await envoyerRappels(LE("2027-03-06"))).toMatchObject({ envoyes: 1, echecs: 0 })
  })

  it("plafond du jour : le reste part le lendemain, et Matteo est prévenu", async () => {
    process.env.CLAIRIERE_RAPPELS_PAR_JOUR = "1"
    const a = await eleve()
    const b = await eleve()
    expect(await envoyerRappels(DANS_LA_FENETRE)).toMatchObject({ envoyes: 1, restants: 1 })
    const alertes = await base().query("SELECT sujet FROM courriels_affiches WHERE a = 'matteo@exemple.test'")
    expect(alertes.rows.map((r) => r.sujet)).toEqual(["Clairière : rappels-reportes"])
    expect(await envoyerRappels(LE("2027-03-06"))).toMatchObject({ envoyes: 1, restants: 0 })
    expect(await rappelsDe(a.email)).toHaveLength(1)
    expect(await rappelsDe(b.email)).toHaveLength(1)
  })

  it("dans la tâche quotidienne, en dernière étape, et sans jamais la bloquer", async () => {
    const a = await eleve()
    const p = await passerTacheQuotidienne(DANS_LA_FENETRE)
    if (p.deja_en_cours) throw new Error("verrou pris")
    expect(Object.keys(p.etapes).at(-1)).toBe("rappels")
    expect(p.etapes.rappels).toMatchObject({ ok: true, valeur: { envoyes: 1 } })
    expect(await rappelsDe(a.email)).toHaveLength(1)
  })

  it("le lien : GET ne désinscrit pas (un antivirus ouvre les liens), le POST oui, et une seule trace de consentement", async () => {
    const a = await eleve()
    const notif = async () => (await base().query("SELECT notifications FROM profils WHERE compte_id = $1", [a.id])).rows[0].notifications
    const page = await appeler("GET", lienDe(a.id))
    expect(page.statut).toBe(200)
    expect(String(page.corps)).toContain("<form")
    expect(page.brut.headers.get("cache-control")).toBe("no-store")
    expect(await notif()).toBe(true)

    expect((await appeler("POST", lienDe(a.id))).statut).toBe(200)
    expect(await notif()).toBe(false)
    expect((await appeler("POST", lienDe(a.id))).statut).toBe(200)
    const { rows } = await base().query("SELECT version_texte, valeur FROM consentements WHERE compte_id = $1 AND version_texte = 'lien-e-mail-v1'", [a.id])
    expect(rows).toEqual([{ version_texte: "lien-e-mail-v1", valeur: false }])

    expect((await appeler("GET", "/v1/moi", undefined, a.cookie)).corps.notifications).toBe(false)
    await envoyerRappels(DANS_LA_FENETRE)
    expect(await rappelsDe(a.email)).toEqual([])
  })

  it("signature fausse, ou celle d'un autre : 404, et rien ne change. Le levier montre que c'est elle qui retient", async () => {
    const a = await eleve()
    const b = await eleve()
    const notif = async () => (await base().query("SELECT notifications FROM profils WHERE compte_id = $1", [a.id])).rows[0].notifications
    const signatureDeB = new URL(lienDesinscription(b.id)).searchParams.get("s")!
    for (const chemin of [`/v1/rappels/desinscription?c=${a.id}&s=${signatureDeB}`, `/v1/rappels/desinscription?c=${a.id}&s=faux`, `/v1/rappels/desinscription?c=${a.id}`, "/v1/rappels/desinscription"]) {
      expect((await appeler("POST", chemin)).statut, chemin).toBe(404)
      expect((await appeler("GET", chemin)).statut, chemin).toBe(404)
    }
    expect(await notif()).toBe(true)
    expect(desinscriptionValide(a.id, new URL(lienDesinscription(a.id)).searchParams.get("s")!)).toBe(true)

    process.env.CLAIRIERE_SABOTAGE_COMPTES = "desinscription_sans_signature"
    expect((await appeler("POST", `/v1/rappels/desinscription?c=${a.id}&s=faux`)).statut).toBe(200)
    expect(await notif()).toBe(false)
  })

  it("compte effacé : son lien répond pareil, sans rien créer", async () => {
    const a = await eleve()
    const lien = lienDe(a.id)
    await transaction((client) => effacerCompte(client, a.id, a.email))
    expect((await appeler("POST", lien)).statut).toBe(200)
    expect((await base().query("SELECT 1 FROM consentements WHERE compte_id = $1", [a.id])).rowCount).toBe(0)
  })

  it("sans secret ni adresse du site : l'envoi refuse plutôt que de partir sans lien de désinscription", async () => {
    const a = await eleve()
    delete process.env.BETTER_AUTH_URL
    await expect(envoyerRappelA(VOEUX, a)).rejects.toThrow(/BETTER_AUTH_URL/)
    monterEnv(url)
    delete process.env.CLAIRIERE_SUJET_SECRET
    await expect(envoyerRappelA(VOEUX, a)).rejects.toThrow(/CLAIRIERE_SUJET_SECRET/)
    monterEnv(url)
    expect(await rappelsDe(a.email)).toEqual([])
  })

  it("offres : la promesse suit le réglage, et s'arrête après la dernière date", async () => {
    delete process.env.CLAIRIERE_RAPPELS
    expect((await appeler("GET", "/v1/offres")).corps.rappels).toBe(false)
    process.env.CLAIRIERE_RAPPELS = "on"
    process.env.CLAIRIERE_RAPPELS_JOUR = "2027-03-05"
    expect((await appeler("GET", "/v1/offres")).corps.rappels).toBe(true)
    process.env.CLAIRIERE_RAPPELS_JOUR = "2027-09-10"
    expect((await appeler("GET", "/v1/offres")).corps.rappels).toBe(false)
  })

  it("export et rétention : la ligne d'envoi s'exporte, part avec le compte, et se purge après 13 mois", async () => {
    const a = await eleve()
    const b = await eleve()
    await envoyerRappels(DANS_LA_FENETRE)
    const { corps } = await appeler("GET", "/v1/donnees/export", undefined, a.cookie)
    expect(corps.rappels_envoyes.map((r: { rappel: string }) => r.rappel)).toEqual([VOEUX.id])

    await transaction((client) => effacerCompte(client, a.id, a.email))
    expect((await base().query("SELECT 1 FROM rappels_envoyes WHERE compte_id = $1", [a.id])).rowCount).toBe(0)

    await purgerTraces()
    expect((await base().query("SELECT 1 FROM rappels_envoyes WHERE compte_id = $1", [b.id])).rowCount).toBe(1)
    await base().query("UPDATE rappels_envoyes SET envoye_le = now() - interval '14 months' WHERE compte_id = $1", [b.id])
    await purgerTraces()
    expect((await base().query("SELECT 1 FROM rappels_envoyes WHERE compte_id = $1", [b.id])).rowCount).toBe(0)
  })
})
