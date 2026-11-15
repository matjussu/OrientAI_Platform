// @vitest-environment node
/**
 * Ce que le site envoie au moteur (ordre 2026-11-14-1855, lot 4 ; CONTRAT v1.8, 3, 3.1, 3.1 bis, 3.3, 4.1, 4.2 ; PLAN-SITE v4, 6.1), sur un
 * vrai PostgreSQL et par la vraie route de la question ; le moteur est doublé, et on lit le corps qu'il reçoit.
 *
 * Vecteurs du site joués ici : M-R3 (entier), M-F10 (part jamais coupée, sérialisation du site, depuis le fichier des vecteurs), M-F13,
 * M-F14, M-P4 (`listes.ts`), M-C1, M-C3, M-C4, M-PR13, M-PR14 (`reponses` en règle 2 et 3), M-PR18, « jamais plus de 5 résumés ni de
 * 6 000 caractères » (3.3). Leviers (règle 9), chacun doit faire rougir son test : `allumee_omise`, `coupe_ordre_v12`, `livraison_sur_le`,
 * `propositions_anciennes`, `reponses_sur_reprise`.
 */
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { base } from "../base"
import { hacher } from "../compteur"
import { couper, echeancesPour, MEMOIRE_MAX, taille, type BlocMemoire } from "../envoi-memoire"
import { CLASSES, voiesDe } from "../listes"
import { ecrireReprise, lireRepriseVerrou } from "../reprises"
import { aj, avis, ecrit, envoyer, MAJEUR, monterMemoire, poserQuestion, saboter, type Eleve } from "./memoire-outils"
import { appeler, inscrire } from "./parcours"

const V = JSON.parse(readFileSync("docs/memoire/CONTRAT-memoire-vecteurs.json", "utf8"))
const vecteur = (id: string) => V.forme.find((x: { id: string }) => x.id === id)

const outils = monterMemoire()
beforeAll(outils.avant, 60_000)
afterAll(outils.apres)
beforeEach(outils.avantChaque)
afterEach(outils.apresChaque)

let suivant = 0
const conversation = () => `conversation-envoi-${++suivant}-00000`
/** Le bloc `memoire` reçu par le moteur pour la dernière question posée. */
const recu = () => outils.corps().at(-1)?.memoire as BlocMemoire | undefined
async function question(e: Eleve | null, cid: string) {
  const t = await poserQuestion(e, cid)
  return { tour: t, memoire: recu() }
}
async function tourComplet(e: Eleve, cid: string, champs: Record<string, unknown> = {}) {
  const r = await question(e, cid)
  expect(await avis(r.tour)).toBe(200)
  expect(await envoyer(r.tour, champs)).toBe(204)
  return r
}
const geste = (e: Eleve, corps: unknown) => appeler("POST", "/v1/memoire/gestes", corps, e.cookie)

describe("qui reçoit quoi", () => {
  it("variable absente, visiteur : aucun bloc ; compte, mémoire allumée : v, allumee, compte, profil, liste (même vide), liste_pleine", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    delete process.env.CLAIRIERE_MEMOIRE
    expect((await question(e, conversation())).memoire).toBeUndefined()
    process.env.CLAIRIERE_MEMOIRE = "on"
    expect((await question(null, conversation())).memoire).toBeUndefined()
    const m = (await question(e, conversation())).memoire!
    expect(m).toMatchObject({ v: 1, allumee: true, compte: { classe: "Terminale", voie: "Générale" }, profil: {}, liste: [], liste_pleine: false })
    expect(m.reprise).toBeUndefined()
  })

  it("M-F14 côté site : mémoire éteinte, le bloc n'a que v, allumee faux, reprise et reponses ; levier `allumee_omise`", async () => {
    const jouer = async () => {
      const e = await inscrire(MAJEUR, "Terminale", "Générale")
      expect((await appeler("PATCH", "/v1/profil", { memoire: false }, e.cookie)).statut).toBe(200)
      const cid = conversation()
      await tourComplet(e, cid, { profil: { commune: "Lyon" } })
      return (await question(e, cid)).memoire!
    }
    const m = await jouer()
    expect(Object.keys(m).sort()).toEqual(["allumee", "reprise", "v"])
    expect(m.allumee).toBe(false)
    saboter("allumee_omise")
    expect(Object.keys(await jouer()).sort()).toEqual(["reprise", "v"])
  })

  it("M-R3 : éteinte puis rallumée, Ma liste de 5 : au tour suivant, profil et résumés vides, la liste avec les 5, allumee vrai", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    const ids = ["psup:5482", "psup:32042", "psup:32116", "psup:5469", "psup:39126"]
    for (const id of ids) await appeler("POST", "/v1/liste/gestes", { geste: "ajouter", id, instantane: { nom: id, espace: "parcoursup" } }, e.cookie)
    await tourComplet(e, conversation(), { changements: [aj("commune", "Lyon")] })
    await appeler("PATCH", "/v1/profil", { memoire: false }, e.cookie)
    await appeler("PATCH", "/v1/profil", { memoire: true }, e.cookie)
    const m = (await question(e, conversation())).memoire!
    expect(m).toMatchObject({ allumee: true, profil: {}, liste_pleine: false })
    expect(m.resumes ?? []).toEqual([])
    expect([...m.liste!].sort()).toEqual([...ids].sort())
  })

  it("M-F13 : un identifiant hors motif dans Ma liste ne part pas ; `psup_app:10010` part", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    for (const id of ["psup_app:10010", "local:une formation"]) await appeler("POST", "/v1/liste/gestes", { geste: "ajouter", id, instantane: { nom: id, espace: "parcoursup" } }, e.cookie)
    expect((await question(e, conversation())).memoire!.liste).toEqual(["psup_app:10010"])
  })

  it("M-P4 : `listes.ts` est celui des vecteurs (sha), et la correspondance couvre ses 12 classes et toutes ses voies", () => {
    expect(createHash("sha256").update(readFileSync("src/lib/comptes/listes.ts")).digest("hex").slice(0, 12)).toBe(V.sources.listes_ts)
    expect(V.correspondance.classes.map((x: { classe: string }) => x.classe).sort()).toEqual([...CLASSES].sort())
    const voies = new Set(CLASSES.flatMap((c) => voiesDe(c)))
    expect(V.correspondance.voies.map((x: { voie: string }) => x.voie).sort()).toEqual([...voies].sort())
  })

  it("échéances : Terminale, au plus 3 dans les 21 jours, de la plus proche ; une autre classe : aucune", () => {
    expect(echeancesPour("Terminale", new Date("2027-03-01T08:00:00Z")).map((x) => [x.id, x.date])).toEqual([["parcoursup-voeux-fin-2027", "2027-03-11"]])
    expect(echeancesPour("Terminale", new Date("2027-05-25T08:00:00Z")).map((x) => x.id)).toEqual(["parcoursup-admission-debut-2027", "parcoursup-classement-2027", "parcoursup-complementaire-debut-2027"])
    expect(echeancesPour("Licence 1", new Date("2027-03-01T08:00:00Z"))).toEqual([])
  })
})

describe("bornes et coupe (3.3)", () => {
  it("M-F10 : la part jamais coupée, à ses bornes (vecteur), tient sous 6 000 en sérialisation du site et sort de la coupe intacte", () => {
    const fixe = vecteur("M-F10").entree.memoire as BlocMemoire
    expect(taille(fixe)).toBeLessThanOrEqual(MEMOIRE_MAX)
    const gros: BlocMemoire = { ...fixe, resumes: Array.from({ length: 5 }, () => ({ date: "2026-11-12", texte: "é".repeat(240) })), liste: Array.from({ length: 30 }, (_, i) => `psup:${10000 + i}`) }
    expect(taille(gros)).toBeGreaterThan(MEMOIRE_MAX)
    const coupe = couper(gros)
    expect(taille(coupe)).toBeLessThanOrEqual(MEMOIRE_MAX)
    for (const k of ["v", "allumee", "liste_pleine", "reprise", "reponses"] as const) expect(coupe[k]).toEqual(fixe[k])
  })

  it("ordre de coupe : résumés, puis échéances, puis liste par la fin, puis profil du plus ancien, puis compte ; levier `coupe_ordre_v12`", () => {
    const bloc = (): BlocMemoire => ({
      v: 1, allumee: true, compte: { classe: "Terminale", voie: "Générale", classe_le: "2026-09-03" },
      profil: { projet: { valeur: "é".repeat(120), maj_le: "2026-11-01" }, commune: { valeur: "é".repeat(80), maj_le: "2026-11-10" } },
      liste: Array.from({ length: 30 }, (_, i) => `psup_app:${String(i).padStart(20, "0")}`),
      liste_pleine: false,
      resumes: Array.from({ length: 5 }, (_, i) => ({ date: `2026-11-0${i + 1}`, texte: "é".repeat(240) })),
      echeances: [{ id: "a", date: "2027-03-01", libelle: "é".repeat(160), source: "é".repeat(120) }, { id: "b", date: "2027-03-11", libelle: "é".repeat(160), source: "é".repeat(120) }],
    })
    const plein = taille(bloc())
    const apres = (max: number) => couper(bloc(), max)
    // Juste sous la taille pleine : un résumé part, le plus ancien (le dernier du tableau, rangé du plus récent au plus ancien).
    expect(apres(plein - 1).resumes!.map((r) => r.date)).toEqual(["2026-11-01", "2026-11-02", "2026-11-03", "2026-11-04"])
    const sansResumes = taille({ ...bloc(), resumes: undefined })
    const x = apres(sansResumes - 1)
    expect([x.resumes, x.echeances!.map((e) => e.id), x.liste!.length]).toEqual([undefined, ["a"], 30])
    const y = apres(taille({ ...bloc(), resumes: undefined, echeances: undefined }) - 1)
    expect(y.liste!.length).toBe(29)
    expect(y.liste!.at(-1)).toBe(bloc().liste![28])
    const z = apres(taille({ ...bloc(), resumes: undefined, echeances: undefined, liste: [] }) - 1)
    expect(Object.keys(z.profil!)).toEqual(["commune"])
    saboter("coupe_ordre_v12")
    expect(apres(sansResumes - 1).echeances).toHaveLength(2)
  })
})

describe("la reprise et ce qui change ailleurs (4.2)", () => {
  it("M-C1 : l'élève corrige sa ville dans Mon compte après `livre_jusqu_a` : la reprise envoyée porte la correction, une fois lue elle ne repart plus", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    const a = conversation()
    await tourComplet(e, a, { profil: { commune: "Lyon" }, changements: [aj("commune", "Lyon")] })
    expect((await geste(e, { geste: "modifier", champ: "commune", valeur: "Paris" })).statut).toBe(200)
    const r2 = await question(e, a)
    expect(r2.memoire!.reprise!.profil).toMatchObject({ commune: "Paris" })
    await avis(r2.tour)
    await envoyer(r2.tour, { depart: "reprise", profil: { commune: "Paris" } })
    expect((await lireRepriseVerrou(base(), e.id, hacher(a)))!.livre_jusqu_a).not.toBeNull()
  })

  it("M-C3 : l'envoi de N est perdu, l'élève corrige Lyon en Paris ; N+1 `etat` laisse `livre_jusqu_a` ; N+2 porte encore Paris ; levier `livraison_sur_le`", async () => {
    const jouer = async () => {
      const e = await inscrire(MAJEUR, "Terminale", "Générale")
      const a = conversation()
      await tourComplet(e, a, { profil: { commune: "Lyon" }, changements: [aj("commune", "Lyon")] })
      const n = await question(e, a)
      await avis(n.tour) // l'envoi de N ne vient jamais
      await geste(e, { geste: "modifier", champ: "commune", valeur: "Paris" })
      const n1 = await question(e, a)
      expect(n1.memoire!.reprise!.profil).toMatchObject({ commune: "Paris" })
      await avis(n1.tour)
      await envoyer(n1.tour, { depart: "etat", profil: { commune: "Lyon" } })
      return (await question(e, a)).memoire!.reprise!.profil.commune
    }
    expect(await jouer()).toBe("Paris")
    saboter("livraison_sur_le")
    expect(await jouer()).toBe("Lyon")
  })

  it("M-C4 : « oui » pour Bordeaux confirmé par écrit dans B ; la reprise de A, ouverte avec Lyon, porte Bordeaux, sans proposition", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    const a = conversation()
    const b = conversation()
    await tourComplet(e, a, { profil: { commune: "Lyon" }, changements: [aj("commune", "Lyon", { code_insee: "69123" })] })
    await tourComplet(e, b, { changements: [{ ...ecrit("commune", "modif", "Bordeaux", "Lyon"), lies: { code_insee: "33063" } }] })
    const m = (await question(e, a)).memoire!
    expect(m.reprise!.profil).toMatchObject({ commune: "Bordeaux", code_insee: "33063" })
    expect(m.reprise!.propositions).toEqual([])
  })

  it("M-PR13 : Oui au bouton sur `commune` : la reprise envoyée porte Bordeaux, la proposition retirée, même `tour_id`", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    const a = conversation()
    const proposition = { n: 1, champ: "commune", type: "modif", valeur: "Bordeaux", lies: { code_insee: "33063" } }
    const t = await tourComplet(e, a, { profil: { commune: "Lyon" }, propositions: [proposition] })
    const r = (await lireRepriseVerrou(base(), e.id, hacher(a)))!
    await ecrireReprise(base(), e.id, hacher(a), { ...r, reponses: [{ tour_id: t.tour, n: 1, reponse: "oui", le: new Date().toISOString(), proposition }] })
    const m = (await question(e, a)).memoire!
    expect(m.reprise).toMatchObject({ tour_id: t.tour, profil: { commune: "Bordeaux", code_insee: "33063" }, propositions: [] })
    expect(m.reponses).toEqual({ tour_id: t.tour, items: [{ n: 1, reponse: "oui" }] })
  })

  it("M-PR14 et M-PR18 : `reponses` du dernier tour, même quand la reprise est d'un tour plus ancien ; propositions d'un tour qui n'est pas le dernier : non envoyées ; leviers `reponses_sur_reprise`, `propositions_anciennes`", async () => {
    const p1 = { n: 1, champ: "commune", type: "modif", valeur: "Bordeaux" }
    const p2 = { n: 2, champ: "projet", type: "modif", valeur: "pilote" }
    const jouer = async () => {
      const e = await inscrire(MAJEUR, "Terminale", "Générale")
      const a = conversation()
      const n = await tourComplet(e, a, { profil: { commune: "Lyon" }, propositions: [p1, p2] })
      const repondre = async (tour: string, prop: typeof p1) => {
        const r = (await lireRepriseVerrou(base(), e.id, hacher(a)))!
        await ecrireReprise(base(), e.id, hacher(a), { ...r, reponses: [...r.reponses, { tour_id: tour, n: prop.n, reponse: "non", le: new Date().toISOString(), proposition: prop }] })
      }
      await repondre(n.tour, p1)
      // Règle 2 : la reprise est celle du dernier tour, N.
      const n1 = await question(e, a)
      // L'avis de N+1 est sûr, son envoi n'est pas arrivé ; l'élève répond Non à une proposition de N+1 (Non permis dès l'avis, 5.5.4).
      await avis(n1.tour)
      await repondre(n1.tour, p1)
      // Règle 3 côté moteur : la reprise est restée celle de N, le dernier tour est N+1.
      const n2 = await question(e, a)
      return { n: n.tour, n1: n1.tour, regle2: n1.memoire!, regle3: n2.memoire! }
    }
    const x = await jouer()
    expect(x.regle2.reponses).toEqual({ tour_id: x.n, items: [{ n: 1, reponse: "non" }] })
    expect(x.regle2.reprise!.propositions).toEqual([p2])
    expect(x.regle3.reprise!.tour_id).toBe(x.n)
    expect(x.regle3.reponses).toEqual({ tour_id: x.n1, items: [{ n: 1, reponse: "non" }] })
    expect(x.regle3.reprise!.propositions).toEqual([])
    saboter("reponses_sur_reprise")
    const y = await jouer()
    expect(y.regle3.reponses!.tour_id).toBe(y.n)
    saboter("propositions_anciennes")
    expect((await jouer()).regle3.reprise!.propositions).toEqual([p2])
  })
})
