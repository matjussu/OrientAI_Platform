// @vitest-environment node
/**
 * Le Oui et le Non des boutons sous la réponse (ordre 2026-11-14-1855, lot 6 ; CONTRAT v1.8, 5.5.4 et 3.1 bis point 7 ; PLAN-SITE v4, 7.3),
 * sur un vrai PostgreSQL et par les vraies routes (question, avis, envoi signé, réponse). Vecteurs du site : M-PR16 (clic), M-PR12,
 * M-S8 bis, M-O5 (bouton d'avant l'oubli), M-PR13 (côté mémoire du compte). Levier (règle 9) : `oui_avant_envoi`.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { base } from "../base"
import { hacher } from "../compteur"
import { lireMemoire, type Fait } from "../memoire"
import { lireRepriseVerrou } from "../reprises"
import { aj, appeler, avis, envoyer, MAJEUR, monterMemoire, poserQuestion, saboter, type Eleve } from "./memoire-outils"
import { inscrire } from "./parcours"

const outils = monterMemoire()
beforeAll(outils.avant, 60_000)
afterAll(outils.apres)
beforeEach(outils.avantChaque)
afterEach(outils.apresChaque)

let suivant = 0
const conversation = () => `conversation-bouton-${++suivant}-00000`
const BORDEAUX = { n: 1, champ: "commune", type: "modif", valeur: "Bordeaux", lies: { code_insee: "33063" } }
const repondre = (e: Eleve, cid: string, tour: string, reponse: "oui" | "non", p: Record<string, unknown> = BORDEAUX) =>
  appeler("POST", "/v1/memoire/reponse", { conversation_id: cid, tour_id: tour, reponse, ...p }, e.cookie)
const commune = async (e: Eleve) => ((await lireMemoire(e.id)).profil.commune as Fait | undefined)

/** Un élève qui habite Lyon (appris au premier tour), et un second tour qui propose Bordeaux, soldé, envoi pas encore arrivé. */
async function situation() {
  const e = await inscrire(MAJEUR, "Terminale", "Générale")
  const cid = conversation()
  const t1 = await poserQuestion(e, cid)
  await avis(t1)
  await envoyer(t1, { profil: { commune: "Lyon" }, changements: [aj("commune", "Lyon")] })
  const t2 = await poserQuestion(e, cid)
  expect(await avis(t2)).toBe(200)
  return { e, cid, t2 }
}

describe("le Oui attend l'envoi signé de son tour (v1.7, M-PR16, M-S8 bis)", () => {
  it("avant l'envoi : 409 `AVIS_ATTENDU`, rien d'écrit ; après, avec la proposition : écrit comme une correction de l'élève, `par: bouton`", async () => {
    const { e, cid, t2 } = await situation()
    const avant = await repondre(e, cid, t2, "oui")
    expect([avant.statut, avant.corps.code]).toEqual([409, "AVIS_ATTENDU"])
    expect((await commune(e))!.valeur).toBe("Lyon")
    await envoyer(t2, { depart: "reprise", profil: { commune: "Lyon" }, propositions: [BORDEAUX] })
    const apres = await repondre(e, cid, t2, "oui")
    expect([apres.statut, apres.corps]).toEqual([200, { reponse: "oui", allumee: true, deja: false }])
    expect(await commune(e)).toMatchObject({ valeur: "Bordeaux", origine: "eleve", lies: { code_insee: "33063" } })
    expect((await lireMemoire(e.id)).trace.at(-1)).toMatchObject({ champ: "commune", type: "modif", avant: "Lyon", par: "bouton", origine: "eleve" })
    const r = (await lireRepriseVerrou(base(), e.id, hacher(cid)))!
    expect(r.reponses).toMatchObject([{ tour_id: t2, n: 1, reponse: "oui", proposition: { champ: "commune", valeur: "Bordeaux" } }])
  })

  it("M-S8 bis : l'envoi arrive sans la proposition (refusée par le contrôle santé) : 410 au Oui ; le Non reste accepté", async () => {
    const { e, cid, t2 } = await situation()
    await envoyer(t2, { depart: "reprise", profil: { commune: "Lyon" }, propositions: [], ecartes: ["commune"] })
    expect((await repondre(e, cid, t2, "oui")).statut).toBe(410)
    expect((await commune(e))!.valeur).toBe("Lyon")
    expect((await repondre(e, cid, t2, "non")).statut).toBe(200)
  })

  it("levier `oui_avant_envoi` : le Oui s'écrit avant l'envoi (M-PR16 et M-S8 bis rougissent)", async () => {
    saboter("oui_avant_envoi")
    const { e, cid, t2 } = await situation()
    expect((await repondre(e, cid, t2, "oui")).statut).toBe(200)
    expect((await commune(e))!.valeur).toBe("Bordeaux")
  })
})

describe("refus", () => {
  it("M-PR12 : tour pas encore soldé, 409 ; avis qui a vu la santé, 410 ; Non compris", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    const cid = conversation()
    const t = await poserQuestion(e, cid)
    expect((await repondre(e, cid, t, "non")).statut).toBe(409)
    await avis(t, { sante_ecartee: true })
    expect((await repondre(e, cid, t, "non")).statut).toBe(410)
    expect((await repondre(e, cid, t, "oui")).statut).toBe(410)
  })

  it("un tour qui n'est plus le dernier : 410 ; la conversation d'un autre : 404 ; une valeur avec une adresse : 400", async () => {
    const { e, cid, t2 } = await situation()
    const t3 = await poserQuestion(e, cid)
    await avis(t3)
    expect((await repondre(e, cid, t2, "non")).statut).toBe(410)
    const autre = await inscrire(MAJEUR, "Terminale", "Générale")
    expect((await repondre(autre, cid, t3, "non")).statut).toBe(404)
    expect((await repondre(e, cid, t3, "non", { ...BORDEAUX, valeur: "lea@exemple.fr" })).statut).toBe(400)
  })

  it("M-O5 : une proposition d'un tour d'avant l'oubli : 410, rien d'écrit", async () => {
    const { e, cid, t2 } = await situation()
    await envoyer(t2, { depart: "reprise", profil: { commune: "Lyon" }, propositions: [BORDEAUX] })
    expect((await appeler("POST", "/v1/memoire/oublier", {}, e.cookie)).statut).toBe(200)
    expect((await repondre(e, cid, t2, "oui")).statut).toBe(410)
    expect(await commune(e)).toBeUndefined()
  })
})

describe("ce qui est rangé", () => {
  it("la première réponse compte : un second clic ne réécrit rien", async () => {
    const { e, cid, t2 } = await situation()
    await envoyer(t2, { depart: "reprise", profil: { commune: "Lyon" }, propositions: [BORDEAUX] })
    expect((await repondre(e, cid, t2, "non")).corps).toEqual({ reponse: "non", allumee: true, deja: false })
    expect((await repondre(e, cid, t2, "oui")).corps).toEqual({ reponse: "non", allumee: true, deja: true })
    expect((await commune(e))!.valeur).toBe("Lyon")
  })

  it("mémoire éteinte : le Oui ne touche que la conversation (rangé pour la reprise), rien dans la mémoire du compte", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    expect((await appeler("PATCH", "/v1/profil", { memoire: false }, e.cookie)).statut).toBe(200)
    const cid = conversation()
    const t = await poserQuestion(e, cid)
    await avis(t)
    await envoyer(t, { profil: { commune: "Lyon" }, propositions: [BORDEAUX] })
    expect((await repondre(e, cid, t, "oui")).corps).toEqual({ reponse: "oui", allumee: false, deja: false })
    expect(await lireMemoire(e.id)).toMatchObject({ profil: {} })
    expect((await lireRepriseVerrou(base(), e.id, hacher(cid)))!.reponses).toHaveLength(1)
  })

  it("QS-11 A : un Oui sur l'année ne change jamais la classe du compte", async () => {
    const e = await inscrire(MAJEUR, "Master 2", "Droit")
    const cid = conversation()
    const t = await poserQuestion(e, cid)
    await avis(t)
    const annee = { n: 1, champ: "niveau_actuel", type: "modif", valeur: "terminale" }
    await envoyer(t, { profil: {}, propositions: [annee] })
    expect((await repondre(e, cid, t, "oui", annee)).statut).toBe(200)
    expect(((await lireMemoire(e.id)).profil.niveau_actuel as Fait).valeur).toBe("terminale")
    expect((await base().query("SELECT classe FROM profils WHERE compte_id = $1", [e.id])).rows[0].classe).toBe("Master 2")
  })
})
