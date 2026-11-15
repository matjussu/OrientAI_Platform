// @vitest-environment node
/**
 * La mémoire de l'élève, côté Mon compte (ordre 2026-11-14-1855, lot 1 ; PLAN-SITE v4, sections 1, 2, 4, 5 et 9 ; CONTRAT v1.7, 3.1 bis),
 * sur un vrai PostgreSQL et par les vraies routes. Chaque garantie a son levier (règle 9), et chaque levier doit faire rougir son test :
 * `memoire_sans_variable`, `memoire_en_clair`, `memoire_sans_version`, `memoire_sans_filet` (M-E5), `avant_garde_30j`, `eteindre_garde_memoire`,
 * `oubli_garde_reprises`, `historique_garde_memoire`, `export_sans_memoire`. La cascade à la suppression du compte est tenue par
 * `migration-0014.test.ts` (clé étrangère cassée par le test lui-même).
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { oublierAuth } from "../auth"
import { base } from "../base"
import { chiffrer, cleDuCompte } from "../chiffre"
import { hacher } from "../compteur"
import {
  changerMemoire,
  conversationAvantOubli,
  ctxListe,
  ctxReprise,
  elaguer,
  elaguerMemoires,
  lireMemoire,
  memoireVide,
  type Memoire,
} from "../memoire"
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
const q = (sql: string, v: unknown[] = []) => base().query(sql, v)

type Eleve = Awaited<ReturnType<typeof inscrire>>
const geste = (e: Eleve, corps: unknown) => appeler("POST", "/v1/memoire/gestes", corps, e.cookie)
const voir = async (e: Eleve) => (await appeler("GET", "/v1/memoire", undefined, e.cookie)).corps
const rubrique = (vue: { rubriques: { champ: string; elements: { libelle: string }[] }[] }, champ: string) =>
  vue.rubriques.find((r) => r.champ === champ)?.elements.map((x) => x.libelle)

/** Une ligne de Ma liste et des reprises, chiffrées comme les lots 2 et 3 les écriront (contextes de memoire.ts). */
async function poserListeEtReprises(e: Eleve, conversations: string[]) {
  const cle = await cleDuCompte(base(), e.id)
  await q("INSERT INTO listes (compte_id, donnees_chiffrees) VALUES ($1, $2)", [e.id, chiffrer(JSON.stringify({ v: 1, formations: [{ id: "psup:8343" }] }), cle, ctxListe(e.id))])
  for (const conv of conversations) {
    const h = hacher(conv)
    await q("INSERT INTO reprises (compte_id, id_hache, donnees_chiffrees) VALUES ($1, $2, $3)", [e.id, h, chiffrer(JSON.stringify({ moteur: { profil: { commune: `Ville de ${conv}` } } }), cle, ctxReprise(e.id, h))])
  }
}
const compter = async (table: string, compteId: string) => Number((await q(`SELECT count(*) AS n FROM ${table} WHERE compte_id = $1`, [compteId])).rows[0].n)
const avecResumes = (compteId: string, conversations: string[]) =>
  changerMemoire(compteId, (m) => ({
    ...m,
    resumes: conversations.map((c, i) => ({ id: `r${i}`, conversation: hacher(c), texte: `Résumé de ${c}`, le: "2026-11-12", dernier_tour: null })),
  }))

describe("fermée sans CLAIRIERE_MEMOIRE=on", () => {
  it("routes en 404, interrupteur refusé ; levier `memoire_sans_variable` : ouvertes", async () => {
    const e = await inscrire()
    delete process.env.CLAIRIERE_MEMOIRE
    expect((await appeler("GET", "/v1/memoire", undefined, e.cookie)).statut).toBe(404)
    expect((await geste(e, { geste: "ajouter", champ: "commune", valeur: "Lyon" })).statut).toBe(404)
    expect((await appeler("POST", "/v1/memoire/oublier", undefined, e.cookie)).statut).toBe(404)
    expect((await appeler("PATCH", "/v1/profil", { memoire: false }, e.cookie)).statut).toBe(400)
    expect(await compter("memoires", e.id)).toBe(0)
    saboter("memoire_sans_variable")
    expect((await appeler("GET", "/v1/memoire", undefined, e.cookie)).statut).toBe(200)
  })

  // La prod du 15/11 : 0014 jouée, variable absente. Mesuré ce jour-là sur un build : chaque export disait `memoire: { allumee: true, ... }`.
  it("export d'un compte sans rien : aucune clé de la mémoire, ni interrupteur", async () => {
    const e = await inscrire()
    delete process.env.CLAIRIERE_MEMOIRE
    const corps = (await appeler("GET", "/v1/donnees/export", undefined, e.cookie)).corps
    expect(corps).toHaveProperty("conversations")
    expect(corps).not.toHaveProperty("memoire")
    expect(corps).not.toHaveProperty("ma_liste")
    expect(corps).not.toHaveProperty("reprises")
  })

  it("export d'un compte qui garde des données : elles sortent toujours, sans `allumee`", async () => {
    const e = await inscrire()
    await geste(e, { geste: "ajouter", champ: "commune", valeur: "Lyon" })
    await poserListeEtReprises(e, ["c1"])
    delete process.env.CLAIRIERE_MEMOIRE
    const corps = (await appeler("GET", "/v1/donnees/export", undefined, e.cookie)).corps
    expect(corps.memoire.profil).toMatchObject({ commune: { valeur: "Lyon" } })
    expect(corps.memoire).not.toHaveProperty("allumee")
    expect(corps.ma_liste).toEqual({ v: 1, formations: [{ id: "psup:8343" }] })
    expect(corps.reprises).toHaveLength(1)
  })
})

describe("Voir et corriger : les gestes de l'élève", () => {
  it("ajouter, modifier, annuler : la trace dit ce qui a changé, l'ancienne valeur revient une fois", async () => {
    const e = await inscrire()
    expect(await voir(e)).toMatchObject({ allumee: true, rubriques: [], resumes: [], changements: [], retenus: 0 })
    expect((await geste(e, { geste: "ajouter", champ: "commune", valeur: "  Lyon " })).statut).toBe(200)
    const apres = (await geste(e, { geste: "modifier", champ: "commune", valeur: "Paris" })).corps
    expect(rubrique(apres, "commune")).toEqual(["Paris"])
    expect(apres.changements).toEqual([expect.objectContaining({ champ: "commune", rubrique: "Ville", type: "modif", valeur: "Paris", avant: "Lyon", par: "compte", annulable: true })])
    const annule = (await geste(e, { geste: "annuler", trace: apres.changements[0].id })).corps
    expect(rubrique(annule, "commune")).toEqual(["Lyon"])
    expect(annule.changements.map((c: { annulable: boolean }) => c.annulable)).toEqual([true, false])
    const encore = await geste(e, { geste: "annuler", trace: apres.changements[0].id })
    expect([encore.statut, encore.corps.code]).toEqual([409, "NON_ANNULABLE"])
  })

  it("listes : doublon sans effet, bornes du moteur (10 éléments, 60 caractères), retrait annulable", async () => {
    const e = await inscrire()
    await geste(e, { geste: "ajouter", champ: "interets", valeur: "maths" })
    const doublon = (await geste(e, { geste: "ajouter", champ: "interets", valeur: " Maths" })).corps
    expect(rubrique(doublon, "interets")).toEqual(["maths"])
    expect((await geste(e, { geste: "ajouter", champ: "interets", valeur: "x".repeat(61) })).statut).toBe(400)
    for (let i = 2; i <= 10; i++) expect((await geste(e, { geste: "ajouter", champ: "interets", valeur: `intérêt ${i}` })).statut).toBe(200)
    const plein = await geste(e, { geste: "ajouter", champ: "interets", valeur: "un de trop" })
    expect([plein.statut, plein.corps.code]).toEqual([409, "LISTE_PLEINE"])
    const retire = (await geste(e, { geste: "retirer", champ: "interets", valeur: "maths" })).corps
    expect(rubrique(retire, "interets")).not.toContain("maths")
    expect(retire.changements[0]).toMatchObject({ type: "retrait", valeur: null, avant: "maths", annulable: true })
    expect(rubrique((await geste(e, { geste: "annuler", trace: retire.changements[0].id })).corps, "interets")).toContain("maths")
  })

  it("listes fermées : un code hors de la table `libelles` est refusé ; le libellé affiché vient de la table", async () => {
    const e = await inscrire()
    expect((await geste(e, { geste: "ajouter", champ: "niveau_actuel", valeur: "master2" })).statut).toBe(400)
    expect(rubrique((await geste(e, { geste: "ajouter", champ: "niveau_actuel", valeur: "bac+5" })).corps, "niveau_actuel")).toEqual(["5e année après le bac"])
    expect((await geste(e, { geste: "ajouter", champ: "specialites", valeur: "dessin" })).statut).toBe(400)
    expect(rubrique((await geste(e, { geste: "ajouter", champ: "specialites", valeur: "nsi" })).corps, "specialites")).toEqual(["NSI"])
  })

  it("un lieu visé ne s'écrit que par Claire (résolu par le moteur) ; rubrique inconnue refusée", async () => {
    const e = await inscrire()
    expect((await geste(e, { geste: "ajouter", champ: "zone_visee", valeur: { region: "Bretagne" } })).statut).toBe(400)
    expect((await geste(e, { geste: "ajouter", champ: "prenom", valeur: "Léa" })).statut).toBe(400)
    expect((await geste(e, { geste: "ajouter", champ: "formations_citees", valeur: "psup:1" })).statut).toBe(400)
  })

  it("M-E5 : une adresse e-mail ou un téléphone dans une valeur est refusé ; levier `memoire_sans_filet` : accepté", async () => {
    const e = await inscrire()
    expect((await geste(e, { geste: "ajouter", champ: "commune", valeur: "lea.martin@exemple.fr" })).statut).toBe(400)
    expect((await geste(e, { geste: "ajouter", champ: "projet", valeur: "appelez-moi au 06 12 34 56 78" })).statut).toBe(400)
    expect((await geste(e, { geste: "ajouter", champ: "moyenne_detail", valeur: "16 en maths, 12 de moyenne" })).statut).toBe(200)
    saboter("memoire_sans_filet")
    expect((await geste(e, { geste: "ajouter", champ: "commune", valeur: "lea.martin@exemple.fr" })).statut).toBe(200)
  })

  it("retirer un résumé de conversation", async () => {
    const e = await inscrire()
    await avecResumes(e.id, ["c1", "c2"])
    const vue = (await geste(e, { geste: "retirer_resume", resume: "r0" })).corps
    expect(vue.resumes.map((r: { texte: string }) => r.texte)).toEqual(["Résumé de c2"])
    expect(JSON.stringify(vue)).not.toContain(hacher("c2"))
  })
})

describe("stockage", () => {
  it("chiffrée, liée à son compte ; levier `memoire_en_clair` : la ville se lit dans la base", async () => {
    const e = await inscrire()
    const autre = await inscrire()
    await geste(e, { geste: "ajouter", champ: "commune", valeur: "Montbrison" })
    const { rows } = await q("SELECT donnees_chiffrees FROM memoires WHERE compte_id = $1", [e.id])
    expect(rows[0].donnees_chiffrees).not.toContain("Montbrison")
    await q("INSERT INTO memoires (compte_id, donnees_chiffrees) VALUES ($1, $2)", [autre.id, rows[0].donnees_chiffrees])
    await expect(lireMemoire(autre.id)).rejects.toThrow()
    saboter("memoire_en_clair")
    await geste(e, { geste: "modifier", champ: "commune", valeur: "Feurs" })
    expect((await q("SELECT donnees_chiffrees FROM memoires WHERE compte_id = $1", [e.id])).rows[0].donnees_chiffrees).toContain("Feurs")
  })

  /** Une écriture passe entre la lecture et l'écriture de l'autre (le moteur et l'élève en même temps) : aucune ne se perd. */
  async function deuxEcrituresCroisees(compteId: string) {
    const ajouter = (valeur: string) => (m: Memoire, maintenant: Date) => {
      const elements = (m.profil.interets as { elements: Memoire["profil"][string][] } | undefined)?.elements ?? []
      return { ...m, profil: { ...m.profil, interets: { elements: [...elements, { valeur, le: maintenant.toISOString(), origine: "eleve" as const, conversation: null }] } } } as Memoire
    }
    await changerMemoire(compteId, ajouter("premier"))
    let fait = false
    await changerMemoire(compteId, ajouter("lent"), {
      apresLecture: async () => {
        if (fait) return
        fait = true
        await changerMemoire(compteId, ajouter("rapide"))
      },
    })
    return ((await lireMemoire(compteId)).profil.interets as { elements: { valeur: string }[] }).elements.map((x) => x.valeur).sort()
  }
  it("écriture conditionnelle : deux écritures croisées gardent les deux ; levier `memoire_sans_version` : l'une écrase l'autre", async () => {
    const e = await inscrire()
    expect(await deuxEcrituresCroisees(e.id)).toEqual(["lent", "premier", "rapide"])
    const f = await inscrire()
    saboter("memoire_sans_version")
    expect(await deuxEcrituresCroisees(f.id)).toEqual(["lent", "premier"])
  })
})

describe("trace : l'ancienne valeur à 30 jours, la ligne à 13 mois (QS-9)", () => {
  const ligne = (id: string, le: Date) => ({ id, le: le.toISOString(), champ: "commune", type: "modif" as const, valeur: "Paris", avant: "Lyon", origine: "eleve" as const, par: "compte" as const, conversation: null })
  const maintenant = new Date("2026-11-14T12:00:00Z")
  const ilYa = (jours: number) => new Date(maintenant.getTime() - jours * 86_400_000)
  const m: Memoire = { ...memoireVide(), trace: [ligne("vieille", ilYa(400)), ligne("31j", ilYa(31)), ligne("29j", ilYa(29))] }

  it("élaguer : 400 jours partie, 31 jours sans son ancienne valeur, 29 jours entière ; levier `avant_garde_30j` : gardée", () => {
    expect(elaguer(m, maintenant).trace.map((l) => [l.id, l.avant])).toEqual([["31j", undefined], ["29j", "Lyon"]])
    saboter("avant_garde_30j")
    expect(elaguer(m, maintenant).trace.map((l) => [l.id, l.avant])).toEqual([["31j", "Lyon"], ["29j", "Lyon"]])
  })

  it("la tâche quotidienne élague même si l'élève ne revient pas", async () => {
    const e = await inscrire()
    saboter("avant_garde_30j")
    await changerMemoire(e.id, (x) => ({ ...x, trace: [ligne("31j", new Date(Date.now() - 31 * 86_400_000))] }))
    delete process.env.CLAIRIERE_SABOTAGE_COMPTES
    expect((await lireMemoire(e.id)).trace[0].avant).toBe("Lyon")
    expect((await elaguerMemoires()).comptes).toBeGreaterThanOrEqual(1)
    expect((await lireMemoire(e.id)).trace[0]).not.toHaveProperty("avant")
    expect((await voir(e)).changements[0]).toMatchObject({ avant: null, annulable: false })
  })
})

describe("l'oubli (CONTRAT 3.1 bis) : Tout oublier et Éteindre", () => {
  async function eleveQuiSaitDesChoses() {
    const e = await inscrire()
    await geste(e, { geste: "ajouter", champ: "commune", valeur: "Lyon" })
    await avecResumes(e.id, ["c1"])
    await poserListeEtReprises(e, ["c1", "c2"])
    return e
  }
  const etat = async (e: Eleve) => ({
    memoires: await compter("memoires", e.id),
    reprises: await compter("reprises", e.id),
    listes: await compter("listes", e.id),
    ...(await q("SELECT memoire, oubli_le IS NOT NULL AS oubli, classe, voie FROM profils WHERE compte_id = $1", [e.id])).rows[0],
  })

  it("Tout oublier : mémoire et reprises de toutes les conversations parties ; liste, classe, voie, interrupteur restent", async () => {
    const e = await eleveQuiSaitDesChoses()
    const vue = (await appeler("POST", "/v1/memoire/oublier", undefined, e.cookie)).corps
    expect(vue).toMatchObject({ allumee: true, rubriques: [], resumes: [] })
    expect(await etat(e)).toEqual({ memoires: 0, reprises: 0, listes: 1, memoire: true, oubli: true, classe: "Terminale", voie: "Générale" })
  })

  it.each([
    ["eteindre_garde_memoire", { memoires: 1 }],
    ["oubli_garde_reprises", { reprises: 2 }],
  ] as const)("levier `%s` : Tout oublier laisse ce qu'il devait effacer", async (levier, reste) => {
    const e = await eleveQuiSaitDesChoses()
    saboter(levier)
    await appeler("POST", "/v1/memoire/oublier", undefined, e.cookie)
    expect(await etat(e)).toMatchObject(reste)
  })

  it("Éteindre : la même chose, interrupteur éteint, une ligne de consentement ; gestes refusés ; rallumer repart vide, la liste reste (M-R3)", async () => {
    const e = await eleveQuiSaitDesChoses()
    expect((await appeler("PATCH", "/v1/profil", { memoire: false }, e.cookie)).statut).toBe(200)
    expect(await etat(e)).toMatchObject({ memoires: 0, reprises: 0, listes: 1, memoire: false, oubli: true })
    expect(await voir(e)).toEqual({ allumee: false })
    const refuse = await geste(e, { geste: "ajouter", champ: "commune", valeur: "Lyon" })
    expect([refuse.statut, refuse.corps.code]).toEqual([409, "MEMOIRE_ETEINTE"])
    expect((await appeler("PATCH", "/v1/profil", { memoire: true }, e.cookie)).statut).toBe(200)
    expect(await voir(e)).toMatchObject({ allumee: true, rubriques: [], resumes: [] })
    expect(await etat(e)).toMatchObject({ listes: 1, memoire: true })
    const { rows } = await q("SELECT version_texte, valeur FROM consentements WHERE compte_id = $1 AND sujet = 'memoire' ORDER BY id", [e.id])
    expect(rows).toEqual([{ version_texte: "memoire-v1", valeur: false }, { version_texte: "memoire-v1", valeur: true }])
  })

  it("une conversation d'avant l'oubli : un tour réservé avant `oubli_le` ; commencée après : non", async () => {
    const e = await inscrire()
    const tour = (id: string, conv: string, age: string) =>
      q(`INSERT INTO tours (tour_id, sujet, compte_id, tour_cle, conversation_hache, classe, mode, etat, jour, cree_le) VALUES ($1, 's', $2, $1, $3, 'gratuit', 'normal', 'solde', current_date, now() - $4::interval)`, [id, e.id, hacher(conv), age])
    await tour("tour-avant-0001", "avant", "2 hours")
    await tour("tour-apres-0001", "apres", "1 minute")
    expect(await conversationAvantOubli(base(), e.id, hacher("avant"))).toBe(false)
    await q("UPDATE profils SET oubli_le = now() - interval '1 hour' WHERE compte_id = $1", [e.id])
    await tour("tour-avant-0002", "avant", "1 minute")
    expect(await conversationAvantOubli(base(), e.id, hacher("avant"))).toBe(true)
    expect(await conversationAvantOubli(base(), e.id, hacher("apres"))).toBe(false)
    expect(await conversationAvantOubli(base(), e.id, hacher("jamais-vue"))).toBe(false)
  })
})

describe("effacements (PLAN-SITE 9)", () => {
  async function eleve() {
    const e = await inscrire()
    await geste(e, { geste: "ajouter", champ: "commune", valeur: "Lyon" })
    await avecResumes(e.id, ["c1", "c2"])
    await poserListeEtReprises(e, ["c1", "c2"])
    return e
  }
  const resumes = async (id: string) => (await lireMemoire(id)).resumes.map((r) => r.texte)

  it("supprimer une conversation : son résumé et sa reprise partent ; le profil retenu et les autres restent", async () => {
    const e = await eleve()
    expect((await appeler("DELETE", "/v1/conversations/c1", undefined, e.cookie)).statut).toBe(200)
    expect(await resumes(e.id)).toEqual(["Résumé de c2"])
    expect((await q("SELECT id_hache FROM reprises WHERE compte_id = $1", [e.id])).rows).toEqual([{ id_hache: hacher("c2") }])
    expect((await lireMemoire(e.id)).profil.commune).toMatchObject({ valeur: "Lyon" })
  })

  it("effacer l'historique : tous les résumés et toutes les reprises ; le profil retenu et Ma liste restent", async () => {
    const e = await eleve()
    expect((await appeler("DELETE", "/v1/conversations", undefined, e.cookie)).statut).toBe(200)
    expect(await resumes(e.id)).toEqual([])
    expect(await compter("reprises", e.id)).toBe(0)
    expect(await compter("listes", e.id)).toBe(1)
    expect((await lireMemoire(e.id)).profil.commune).toMatchObject({ valeur: "Lyon" })
  })

  it("levier `historique_garde_memoire` : résumés et reprises restent, par les deux chemins", async () => {
    const e = await eleve()
    saboter("historique_garde_memoire")
    await appeler("DELETE", "/v1/conversations/c1", undefined, e.cookie)
    await appeler("DELETE", "/v1/conversations", undefined, e.cookie)
    expect(await resumes(e.id)).toEqual(["Résumé de c1", "Résumé de c2"])
    expect(await compter("reprises", e.id)).toBe(2)
  })

  it("export : mémoire, Ma liste et le profil de chaque reprise, sans hachage de conversation ; levier `export_sans_memoire` : absents", async () => {
    const e = await eleve()
    const corps = (await appeler("GET", "/v1/donnees/export", undefined, e.cookie)).corps
    expect(corps.memoire).toMatchObject({ allumee: true, dernier_oubli: null, profil: { commune: { valeur: "Lyon", origine: "eleve" } }, resumes: [{ texte: "Résumé de c1" }, { texte: "Résumé de c2" }] })
    expect(corps.memoire.changements).toEqual([expect.objectContaining({ champ: "commune", type: "ajout", valeur: "Lyon" })])
    expect(corps.ma_liste).toEqual({ v: 1, formations: [{ id: "psup:8343" }] })
    expect(corps.reprises.map((r: { profil: unknown }) => r.profil).sort((a: { commune: string }, b: { commune: string }) => a.commune.localeCompare(b.commune))).toEqual([{ commune: "Ville de c1" }, { commune: "Ville de c2" }])
    expect(JSON.stringify(corps)).not.toContain(hacher("c1"))
    saboter("export_sans_memoire")
    const sans = (await appeler("GET", "/v1/donnees/export", undefined, e.cookie)).corps
    expect(sans).not.toHaveProperty("memoire")
  })
})

describe("la date de la classe (`classe_le`, CONTRAT 3.1)", () => {
  it("posée quand la classe change, pas quand elle reste", async () => {
    const e = await inscrire()
    const lire = async () => (await q("SELECT classe_le FROM profils WHERE compte_id = $1", [e.id])).rows[0].classe_le as Date | null
    const premiere = await lire()
    expect(premiere).toBeInstanceOf(Date)
    await q("UPDATE profils SET classe_le = now() - interval '3 days' WHERE compte_id = $1", [e.id])
    const vieille = await lire()
    await appeler("PATCH", "/v1/profil", { classe: "Terminale" }, e.cookie)
    expect(await lire()).toEqual(vieille)
    await appeler("PATCH", "/v1/profil", { classe: "Licence 1" }, e.cookie)
    expect((await lire())!.getTime()).toBeGreaterThan(vieille!.getTime())
  })
})

describe("la vue de la feuille (lot 5)", () => {
  it("`annee_differe` : vrai seulement si la mémoire dit une autre année ou un autre statut que la classe du compte (CONTRAT 4.4)", async () => {
    const e = await inscrire("1990-05-14", "Terminale", "Générale")
    expect((await voir(e)).annee_differe).toBe(false)
    await geste(e, { geste: "ajouter", champ: "niveau_actuel", valeur: "terminale" })
    await geste(e, { geste: "ajouter", champ: "statut", valeur: "lyceen" })
    expect((await voir(e)).annee_differe).toBe(false)
    await geste(e, { geste: "modifier", champ: "niveau_actuel", valeur: "bac+5" })
    expect((await voir(e)).annee_differe).toBe(true)
  })
})
