// @vitest-environment node
/**
 * Contrat de reprise, 6.1 (docs/reponse-retrouvee/CONTRACT.md, ordre 2026-11-16-1105) : une question ne reste jamais comptée sans que sa
 * réponse ait pu être retrouvée, et ne devient jamais gratuite par une reprise. Vecteurs I1 à I9 (CONTRACT-vecteurs.json, `introuvables`) et
 * les trois scénarios de la relecture indépendante du 16/11 (A : reprise pendant `reserve` ; B : arrêt puis avis ; C : tour soldé avant
 * l'allumage), sur le vrai PostgreSQL.
 * Leviers : `introuvable_sans_rendu`, `introuvable_sans_conversation`, `introuvable_reserve_solde`, `texte_jamais_note`.
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"

import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { base } from "../base"
import { hacher, noterTexteLivre, solderAvis, solderIntrouvable } from "../compteur"
import { creerBaseDeTest } from "./base-test"

const V = JSON.parse(readFileSync(join(process.cwd(), "docs/reponse-retrouvee/CONTRACT-vecteurs.json"), "utf8"))
const ACTION: Record<string, string> = { rien: "rien", solder_en_panne: "panne", rendre_la_question: "rendue", en_preparation: "en_preparation" }
const SUJET = "sujet-reprise-test"
const FENETRE = "2026-11-14T05:00:00Z"
const CID = "conversation-reprise-0001"
const AUTRE = "conversation-autre-0002"

let supprimer: () => Promise<void>
beforeAll(async () => {
  ;({ supprimer } = await creerBaseDeTest())
  process.env.NEXT_PUBLIC_CLAIRIERE_COMPTES = "on"
})
afterAll(async () => {
  delete process.env.NEXT_PUBLIC_CLAIRIERE_COMPTES
  delete process.env.NEXT_PUBLIC_CLAIRIERE_REPRISE
  await supprimer()
})
beforeEach(() => {
  process.env.NEXT_PUBLIC_CLAIRIERE_REPRISE = "on"
  delete process.env.CLAIRIERE_SABOTAGE_COMPTES
})

const utilises = async () => Number((await base().query("SELECT utilises FROM quotas WHERE sujet = $1 AND fenetre = $2", [SUJET, FENETRE])).rows[0]?.utilises ?? 0)
const ligne = async (id: string) => (await base().query("SELECT etat, commercial, texte_envoye FROM tours WHERE tour_id = $1", [id])).rows[0]

/** Une ligne de tour dans l'état voulu, avec la question réservée au quota (utilises = 1). `texte_envoye` absent : le défaut de la base. */
async function poserTour(id: string, l: Record<string, unknown> | null) {
  await base().query("DELETE FROM quotas")
  await base().query("INSERT INTO quotas (sujet, fenetre, utilises) VALUES ($1, $2, 1)", [SUJET, FENETRE])
  if (!l) return
  const avecTexte = l.texte_envoye !== undefined
  await base().query(
    `INSERT INTO tours (tour_id, sujet, tour_cle, conversation_hache, classe, mode, etat, jour, fenetre, reserve_commercial, reserve_cout, commercial, rendue_introuvable_le${avecTexte ? ", texte_envoye" : ""})
     VALUES ($1, $2, $1, $3, 'gratuit', 'complet', $4, '2026-11-16', $5, $6, $6, $7, $8${avecTexte ? ", $9" : ""})`,
    [id, SUJET, hacher(CID), l.etat, FENETRE, l.etat === "reserve" || l.etat === "lance", l.commercial ?? null, l.rendue_introuvable_le ?? null, ...(avecTexte ? [l.texte_envoye] : [])],
  )
}
const nouvelId = (n: string) => `tour-${n}-${Math.random().toString(36).slice(2, 8)}`
const avis = (id: string, fin: "normale" | "quitte", texte: boolean) => ({ tour_id: id, fin, court_circuit: false, erreur: null, secours: "aucun", sensible: false, texte_envoye: texte, cout_usd: 0.1 })

describe("réponse introuvable (6.1), vecteurs", () => {
  it("le fichier porte les 10 vecteurs", () => expect(V.introuvables).toHaveLength(10))

  for (const v of V.introuvables) {
    it(v.nom, async () => {
      const id = nouvelId(v.nom.split(" ")[0])
      await poserTour(id, v.ligne)
      if (v.anciennete_min) await base().query(`UPDATE tours SET cree_le = now() - interval '${Number(v.anciennete_min)} minutes' WHERE tour_id = $1`, [id])
      const { issue } = await solderIntrouvable(id, v.autre_conversation ? AUTRE : CID)
      expect(issue).toBe(ACTION[v.attendu.action])
      const rendue = issue === "panne" || issue === "rendue"
      expect(await utilises()).toBe(rendue ? 0 : 1)
      // Une seule fois par tour : la deuxième reprise introuvable ne rend plus rien.
      if (rendue) {
        expect((await solderIntrouvable(id, CID)).issue).toBe("rien")
        expect(await utilises()).toBe(0)
      }
    })
  }

  it("reprise fermée : rien n'est lu ni écrit", async () => {
    process.env.NEXT_PUBLIC_CLAIRIERE_REPRISE = "off"
    await poserTour("tour-ferme-0001", { etat: "solde", commercial: 1, texte_envoye: false })
    expect(await solderIntrouvable("tour-ferme-0001", CID)).toEqual({ issue: "rien", compte: null })
    expect(await utilises()).toBe(1)
  })

  it("`compte` dit vrai : faux une fois rendue, vrai pour une question lue, null hors de la base", async () => {
    await poserTour("tour-compte-rendu", { etat: "solde", commercial: 1, texte_envoye: false })
    expect(await solderIntrouvable("tour-compte-rendu", CID)).toEqual({ issue: "rendue", compte: false })
    await poserTour("tour-compte-lu", { etat: "solde", commercial: 1, texte_envoye: true })
    expect(await solderIntrouvable("tour-compte-lu", CID)).toEqual({ issue: "rien", compte: true })
    expect((await solderIntrouvable("tour-jamais-vu", CID)).compte).toBeNull()
  })
})

describe("scénarios de la relecture du 16/11, permanents", () => {
  it("A : reprise pendant `reserve`, puis l'avis normal : la question compte (avant : gratuite)", async () => {
    const id = nouvelId("A")
    await poserTour(id, { etat: "reserve" })
    expect((await solderIntrouvable(id, CID)).issue).toBe("en_preparation")
    await base().query("UPDATE tours SET etat = 'lance' WHERE tour_id = $1", [id])
    expect(await solderAvis(avis(id, "normale", true))).toBe("solde")
    expect(await ligne(id)).toMatchObject({ etat: "solde", commercial: 1 })
    expect(await utilises()).toBe(1)
  })

  it("A bis : un `reserve` plus vieux que le délai de panne (fonction du relais morte avant le moteur) est une panne, pas une préparation sans fin", async () => {
    const id = nouvelId("Avieux")
    await poserTour(id, { etat: "reserve" })
    await base().query("UPDATE tours SET cree_le = now() - interval '11 minutes' WHERE tour_id = $1", [id])
    expect((await solderIntrouvable(id, CID)).issue).toBe("panne")
    expect(await utilises()).toBe(0)
    // Témoin : le même tour, réservé il y a 1 minute, reste en préparation.
    const jeune = nouvelId("Ajeune")
    await poserTour(jeune, { etat: "reserve" })
    await base().query("UPDATE tours SET cree_le = now() - interval '1 minute' WHERE tour_id = $1", [jeune])
    expect((await solderIntrouvable(jeune, CID)).issue).toBe("en_preparation")
  })

  it("A, levier introuvable_reserve_solde : la course rend de nouveau la question gratuite", async () => {
    process.env.CLAIRIERE_SABOTAGE_COMPTES = "introuvable_reserve_solde"
    const id = nouvelId("Alevier")
    await poserTour(id, { etat: "reserve" })
    expect((await solderIntrouvable(id, CID)).issue).toBe("panne")
    expect(await solderAvis(avis(id, "normale", true))).toBe("deja")
    expect(await utilises()).toBe(0)
  })

  it("B : un tour arrêté n'est jamais soldé par la reprise (le relais n'appelle pas la règle sur TOUR_ARRETE, relais.test.ts) ; l'avis `quitte` avec texte compte", async () => {
    const id = nouvelId("B")
    await poserTour(id, { etat: "lance" })
    expect(await solderAvis(avis(id, "quitte", true))).toBe("solde")
    expect(await ligne(id)).toMatchObject({ etat: "solde", commercial: 1 })
    expect(await utilises()).toBe(1)
  })

  it("C : un tour soldé avant l'allumage (texte au défaut de la base) n'est jamais rendu après", async () => {
    process.env.NEXT_PUBLIC_CLAIRIERE_REPRISE = "off"
    const id = nouvelId("C")
    await poserTour(id, { etat: "lance" })
    expect(await solderAvis(avis(id, "normale", true))).toBe("solde")
    process.env.NEXT_PUBLIC_CLAIRIERE_REPRISE = "on"
    expect((await solderIntrouvable(id, CID)).issue).toBe("rien")
    expect(await utilises()).toBe(1)
  })

  it("C, témoin : la colonne a bien le défaut vrai (sans lui, le scénario C rend la question)", async () => {
    const { rows } = await base().query("SELECT column_default FROM information_schema.columns WHERE table_name = 'tours' AND column_name = 'texte_envoye'")
    expect(rows[0].column_default).toBe("true")
    const id = nouvelId("Ctemoin")
    await poserTour(id, { etat: "solde", commercial: 1, texte_envoye: false })
    expect((await solderIntrouvable(id, CID)).issue).toBe("rendue")
  })
})

describe("« jamais rendue si lue » : le texte livré par une reprise (6.1)", () => {
  it("une réponse lue seulement par une reprise n'est plus rendue ensuite", async () => {
    const id = nouvelId("lue")
    await poserTour(id, { etat: "solde", commercial: 1, texte_envoye: false })
    await noterTexteLivre(id)
    expect((await solderIntrouvable(id, CID)).issue).toBe("rien")
    expect(await utilises()).toBe(1)
  })

  it("un avis arrivé APRÈS la note (avis relancé) ne l'efface pas (sonde du 16/11, cas proxy iPhone)", async () => {
    const id = nouvelId("noteavis")
    await poserTour(id, { etat: "lance", texte_envoye: false })
    await noterTexteLivre(id)
    expect(await solderAvis(avis(id, "normale", false))).toBe("solde")
    expect((await ligne(id)).texte_envoye).toBe(true)
    expect((await solderIntrouvable(id, CID)).issue).toBe("rien")
  })

  it("levier texte_jamais_note : la réponse lue redevient rendue", async () => {
    process.env.CLAIRIERE_SABOTAGE_COMPTES = "texte_jamais_note"
    const id = nouvelId("luelevier")
    await poserTour(id, { etat: "solde", commercial: 1, texte_envoye: false })
    await noterTexteLivre(id)
    expect((await solderIntrouvable(id, CID)).issue).toBe("rendue")
  })

  it("leviers : sans contrôle de la conversation, I9 rend ; sans rendu, I4 ne rend rien", async () => {
    process.env.CLAIRIERE_SABOTAGE_COMPTES = "introuvable_sans_conversation"
    const i9 = nouvelId("I9levier")
    await poserTour(i9, { etat: "solde", commercial: 1, texte_envoye: false })
    expect((await solderIntrouvable(i9, AUTRE)).issue).toBe("rendue")
    process.env.CLAIRIERE_SABOTAGE_COMPTES = "introuvable_sans_rendu"
    const i4 = nouvelId("I4levier")
    await poserTour(i4, { etat: "solde", commercial: 1, texte_envoye: false })
    expect((await solderIntrouvable(i4, CID)).issue).toBe("rien")
  })
})

describe("l'avis range texte_envoye (6.1)", () => {
  it("vrai quand la trame de la réponse est partie, faux sinon", async () => {
    for (const [n, texte] of [["lu", true], ["parti", false]] as const) {
      const id = nouvelId(`avis-${n}`)
      await poserTour(id, { etat: "lance" })
      expect(await solderAvis(avis(id, "normale", texte))).toBe("solde")
      expect((await ligne(id)).texte_envoye).toBe(texte)
    }
  })
})
