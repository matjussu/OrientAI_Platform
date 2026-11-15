// @vitest-environment node
/**
 * Les résumés des conversations passées (ordre 2026-11-14-1855, lot 4 ; CONTRAT v1.8, 6 et 3.1 bis point 6 ; PLAN-SITE v4, 8), sur un vrai
 * PostgreSQL ; le moteur (`/v2/court`) est doublé. Garanties : un résumé par dernier tour, fait du billet de ce tour ; les questions de
 * l'élève seules et les noms des formations ; ligne de secours sans le titre ; 5 au plus ; mémoire éteinte, rien ; jamais pour une
 * conversation marquée détresse ou santé, ni d'avant l'oubli (M-O5), levier `resume_conversation_sante` ; déclenché par la première
 * question d'une autre conversation, et rattrapé par la tâche quotidienne.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { base } from "../base"
import { cleSante } from "../conversations"
import { hacher } from "../compteur"
import { lireMemoire } from "../memoire"
import { ligneDeSecours, rattraperResumes, resumerUneConversation } from "../resumes-memoire"
import { avis, MAJEUR, monterMemoire, poserQuestion, saboter, type Eleve } from "./memoire-outils"
import { appeler, inscrire } from "./parcours"

const outils = monterMemoire()
beforeAll(outils.avant, 60_000)
afterAll(outils.apres)
beforeEach(outils.avantChaque)
afterEach(outils.apresChaque)

let suivant = 0
const conversation = () => `conversation-resume-${++suivant}-00000`

/** Une conversation gardée de deux échanges, dont les tours sont soldés. Titre volontairement « santé » : il ne doit jamais sortir. */
async function conversationGardee(e: Eleve, cid: string, questions = ["Je veux faire de l'informatique à Lyon", "Et le BUT ?"]) {
  const tours: string[] = []
  for (let i = 0; i < questions.length; i++) {
    const t = await poserQuestion(e, cid)
    expect(await avis(t)).toBe(200)
    tours.push(t)
  }
  const le = new Date().toISOString()
  const messages = questions.flatMap((q, i) => [
    { id: `u${i}`, role: "user", content: q, createdAt: le },
    { id: `a${i}`, role: "assistant", content: "Voici des pistes.", createdAt: le, formations: { blocs: [{ plateforme: "parcoursup", forme: "liste", groupe_par_etablissement: false, formations: [{ id: "psup:5482", espace: "parcoursup", nom: "BUT Informatique", chiffres: [] }] }], tableaux_remplaces: [] } },
  ])
  const donnees = { id: cid, title: "Ma dyslexie et l'informatique", messages, createdAt: le, updatedAt: le }
  const r = await appeler("PUT", `/v1/conversations/${cid}`, { donnees, modifie_le: le }, e.cookie)
  expect(r.statut).toBe(200)
  return tours
}
const resumes = async (e: Eleve) => (await lireMemoire(e.id)).resumes

describe("un résumé par dernier tour", () => {
  it("fait du billet du dernier tour, des seules questions de l'élève et des noms des formations ; rangé avec ce tour", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    const a = conversation()
    const tours = await conversationGardee(e, a)
    expect(await resumerUneConversation(e.id, "une-autre-conversation")).toBe("resume")
    const [appel] = outils.courts()
    expect(appel.corps).toEqual({ usage: "memoire", messages_eleve: ["Je veux faire de l'informatique à Lyon", "Et le BUT ?"], formations: ["BUT Informatique"] })
    expect(appel.billet!.tour_id).toBe(tours.at(-1))
    expect(await resumes(e)).toMatchObject([{ conversation: hacher(a), texte: "Cherchait un BUT informatique près de Lyon.", dernier_tour: tours.at(-1) }])
    // Déjà résumée à ce tour : rien. Un tour de plus dans la conversation : un nouveau résumé, qui remplace l'ancien.
    expect(await resumerUneConversation(e.id, null)).toBe("rien")
    const t3 = await poserQuestion(e, a)
    await avis(t3)
    outils.rendreCourt(200, "Hésitait entre BUT et BTS.")
    expect(await resumerUneConversation(e.id, null)).toBe("resume")
    expect((await resumes(e)).map((r) => [r.texte, r.dernier_tour])).toEqual([["Hésitait entre BUT et BTS.", t3]])
  })

  it("la conversation en cours n'est pas résumée ; mémoire éteinte : rien, aucun appel", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    const a = conversation()
    await conversationGardee(e, a)
    expect(await resumerUneConversation(e.id, a)).toBe("rien")
    await appeler("PATCH", "/v1/profil", { memoire: false }, e.cookie)
    expect(await resumerUneConversation(e.id, null)).toBe("eteinte")
    expect(outils.courts()).toEqual([])
  })

  it("le moteur ne rend pas de texte (null, 403, panne) : ligne de secours, date et formations, jamais le titre", async () => {
    expect(ligneDeSecours(new Date("2026-11-01T10:00:00Z"), ["BUT Informatique", "BTS SIO"])).toBe("Conversation du 1er novembre : BUT Informatique, BTS SIO.")
    for (const [statut, texte] of [[200, null], [403, null], [502, null]] as const) {
      const e = await inscrire(MAJEUR, "Terminale", "Générale")
      await conversationGardee(e, conversation())
      outils.rendreCourt(statut, texte)
      expect(await resumerUneConversation(e.id, null)).toBe("secours")
      const [r] = await resumes(e)
      expect(r.texte).toMatch(/^Conversation du .* : BUT Informatique\.$/)
      expect(r.texte).not.toMatch(/dyslexie/i)
    }
  })

  it("au plus 5 résumés, les plus récents", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    for (let i = 0; i < 6; i++) {
      await conversationGardee(e, conversation(), [`Question ${i}`])
      expect(await resumerUneConversation(e.id, null)).toBe("resume")
    }
    expect(await resumes(e)).toHaveLength(5)
  })
})

describe("jamais pour une conversation marquée (M-O5)", () => {
  it("santé, détresse, d'avant l'oubli : aucun appel, aucune ligne ; levier `resume_conversation_sante`", async () => {
    const jouer = async () => {
      const e = await inscrire(MAJEUR, "Terminale", "Générale")
      const sante = conversation()
      const avantOubli = conversation()
      await conversationGardee(e, sante)
      await base().query("INSERT INTO conversations_sante (cle) VALUES ($1)", [cleSante(hacher(sante))])
      await conversationGardee(e, avantOubli)
      expect((await appeler("POST", "/v1/memoire/oublier", {}, e.cookie)).statut).toBe(200)
      const issues = [await resumerUneConversation(e.id, null), await resumerUneConversation(e.id, null)]
      return { issues, appels: outils.courts().length }
    }
    expect(await jouer()).toEqual({ issues: ["rien", "rien"], appels: 0 })
    saboter("resume_conversation_sante")
    expect((await jouer()).appels).toBeGreaterThan(0)
  })
})

describe("quand", () => {
  it("la première question d'une nouvelle conversation résume la précédente, après le départ du flux", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    const a = conversation()
    await conversationGardee(e, a)
    await poserQuestion(e, conversation())
    for (let i = 0; i < 50 && !(await resumes(e)).length; i++) await new Promise((r) => setTimeout(r, 40))
    expect((await resumes(e)).map((r) => r.conversation)).toEqual([hacher(a)])
  })

  it("la tâche quotidienne rattrape, sans la variable elle ne fait rien", async () => {
    const e = await inscrire(MAJEUR, "Terminale", "Générale")
    await conversationGardee(e, conversation())
    delete process.env.CLAIRIERE_MEMOIRE
    expect(await rattraperResumes()).toEqual({ comptes: 0, resumes: 0, echecs: 0 })
    process.env.CLAIRIERE_MEMOIRE = "on"
    const r = await rattraperResumes()
    expect(r.resumes).toBeGreaterThanOrEqual(1)
    expect(r.echecs).toBe(0)
    expect(await resumes(e)).toHaveLength(1)
  })
})
