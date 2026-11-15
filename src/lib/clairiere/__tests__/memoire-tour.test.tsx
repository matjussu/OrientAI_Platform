// @vitest-environment jsdom
/**
 * Sous la réponse de Claire (ordre 2026-11-14-1855, lot 6 ; CONTRAT v1.8, 5.3, 5.5.4 ; PLAN-SITE v4, 7 ; TEXTES-ELEVE-SITE 1). Garanties :
 * `done.memoire` n'est jamais rangé, ni à l'écriture ni à la relecture (S1, M-PR15, levier `memoire_dans_historique`) ; les questions des
 * propositions ont les mots validés et les libellés des vecteurs ; le Oui attend l'envoi (409 réessayé, puis la phrase de Mon compte), 410
 * arrête ; les lignes de Ma liste nomment la formation. Les boutons ne vivent que dans l'écran (`use-tour.ts`, `useState`) : sans `memoire`
 * dans le message rangé, un rechargement ne peut pas les refaire (garantie structurelle, tenue par le premier bloc).
 */
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { createElement } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { SousLaReponse } from "@/components/clairiere/conversation/SousLaReponse"
import { DoneClairiereSchema } from "@/lib/clairiere/reponse"
import { DoneMemoireSchema, lireMemoireDuTour, texteProposition } from "@/lib/clairiere/memoire-tour"
import { VALEURS } from "@/lib/comptes/memoire-libelles"
import { StoredConversationSchema } from "@/lib/storage/conversations"

// `memoire_allumee` : `null` quand la mémoire est fermée sur le site (`/moi`, moi.ts) ; le test de la garde le change.
const droits = vi.hoisted(() => ({ moi: { classe: "Master 2", memoire_allumee: true as boolean | null } }))
vi.mock("@/contexts/droits-context", () => ({ useDroits: () => droits }))
vi.mock("next/link", () => ({ default: ({ children, href }: { children: unknown; href: string }) => createElement("a", { href }, children as never) }))

const MEMOIRE = { v: 1, lue: true, blocs_ecartes: [], a_change: true, liste_ajouts: ["psup:4345"], liste_retraits: [], propositions: [{ n: 1, champ: "niveau_actuel", type: "modif", valeur: "terminale", avant: "bac+5" }] }
const DONE = { type: "done", latency_ms: 1, tour_id: "tour-abcdefgh", memoire: MEMOIRE }

afterEach(() => {
  vi.unstubAllGlobals()
  delete process.env.CLAIRIERE_SABOTAGE_COMPTES
  droits.moi.memoire_allumee = true
})

describe("mémoire fermée sur le site (prod du 15/11 : CLAIRIERE_MEMOIRE absente)", () => {
  // Mesuré le 15/11 sur un build sans la variable : un `done.memoire` du moteur faisait paraître Confirmer et Ignorer, et Confirmer finissait
  // sur « Modification impossible » (404). L'absence ne doit pas tenir au seul moteur (CONTRAT M-F1).
  const monter = () => render(createElement(SousLaReponse, { conversationId: "conversation-a-0001", tourId: "tour-abcdefgh", memoire: DoneMemoireSchema.parse(MEMOIRE), ecart: 0 }))
  it("`memoire_allumee` null : rien sous la réponse, même avec des propositions et un ajout à Ma liste", () => {
    droits.moi.memoire_allumee = null
    const { container } = monter()
    expect(container.innerHTML).toBe("")
    expect(screen.queryByRole("button", { name: "Confirmer" })).toBeNull()
  })
  it("contre-épreuve : mémoire ouverte mais éteinte par l'élève (`false`), les boutons paraissent", () => {
    droits.moi.memoire_allumee = false
    monter()
    expect(screen.getByRole("button", { name: "Confirmer" })).toBeTruthy()
  })
})

describe("S1 : `memoire` n'est jamais rangé (M-PR15)", () => {
  it("à l'écriture (le schéma de `done`) et à la relecture (une conversation gardée qui l'aurait) ; levier `memoire_dans_historique`", () => {
    const ecrit = DoneClairiereSchema.parse(DONE)
    expect("memoire" in ecrit).toBe(false)
    expect(ecrit.tour_id).toBe("tour-abcdefgh")
    const garde = { id: "c1", title: "t", createdAt: "2026-11-15T00:00:00Z", updatedAt: "2026-11-15T00:00:00Z", messages: [{ id: "m1", role: "assistant", content: "x", createdAt: "2026-11-15T00:00:00Z", clairiere: DONE }] }
    expect(JSON.stringify(StoredConversationSchema.parse(garde))).not.toContain("terminale")
    process.env.CLAIRIERE_SABOTAGE_COMPTES = "memoire_dans_historique"
    expect(JSON.stringify(DoneClairiereSchema.parse(DONE))).toContain("terminale")
  })
})

describe("les mots des propositions (TEXTES-ELEVE-SITE 1)", () => {
  it("modification, retrait d'un élément, retrait d'une case entière (ton d'entreprise, ordre 2026-11-15-1330) ; valeurs par la table des libellés", () => {
    const L = VALEURS.niveau_actuel
    expect(L["bac+5"]).not.toBe("bac+5")
    expect(texteProposition({ n: 1, champ: "niveau_actuel", type: "modif", valeur: "terminale", avant: "bac+5" })).toBe(`Remplacer ${L["bac+5"]} par ${L.terminale} dans votre profil ?`)
    expect(texteProposition({ n: 1, champ: "commune", type: "modif", valeur: "Bordeaux", avant: "Lyon" })).toBe("Remplacer Lyon par Bordeaux dans votre profil ?")
    expect(texteProposition({ n: 2, champ: "interets", type: "retrait", valeur: "médecine" })).toBe("Retirer « médecine » de votre profil ?")
    expect(texteProposition({ n: 3, champ: "commune", type: "retrait", valeur: null, avant: "Lyon" })).toBe("Retirer « Lyon » de votre profil ?")
    // Sans valeur lisible : la rubrique en libellé complet, majuscule de la table (Jarvis, 15/11).
    expect(texteProposition({ n: 3, champ: "commune", type: "retrait", valeur: null })).toBe("Retirer Ville de votre profil ?")
  })
  it("une forme illisible ne casse rien : pas de ligne", () => {
    expect(lireMemoireDuTour({ memoire: { propositions: "x" } })).toBeNull()
    expect(lireMemoireDuTour({})).toBeNull()
  })
})

describe("le Oui et le Non", () => {
  const monter = (reponses: Response[]) => {
    const f = vi.fn(async () => reponses.shift() ?? new Response("{}", { status: 500 }))
    vi.stubGlobal("fetch", f)
    render(createElement(SousLaReponse, { conversationId: "conversation-a-0001", tourId: "tour-abcdefgh", memoire: DoneMemoireSchema.parse(MEMOIRE), ecart: 0, formations: { blocs: [{ plateforme: "parcoursup", forme: "liste", groupe_par_etablissement: false, formations: [{ id: "psup:4345", espace: "parcoursup", nom: "BUT Informatique", chiffres: [] }] }], tableaux_remplaces: [] } }))
    return f
  }
  const json = (statut: number, corps: unknown) => new Response(JSON.stringify(corps), { status: statut })

  it("409 puis 200 : « Enregistrement… », réessayé, puis « Profil mis à jour. Voir » et, sur l'année, la classe du compte qui reste", async () => {
    const f = monter([json(409, { code: "AVIS_ATTENDU" }), json(409, { code: "AVIS_ATTENDU" }), json(200, { reponse: "oui", allumee: true, deja: false })])
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Confirmer" })))
    await waitFor(() => expect(screen.queryByText(/Profil mis à jour\./)).toBeTruthy())
    expect(f).toHaveBeenCalledTimes(3)
    expect(JSON.parse(String((f.mock.calls[0] as unknown as [string, RequestInit])[1].body))).toEqual({ conversation_id: "conversation-a-0001", tour_id: "tour-abcdefgh", n: 1, reponse: "oui", champ: "niveau_actuel", type: "modif", valeur: "terminale" })
    expect(screen.getByText(/Profil mis à jour\./)).toBeTruthy()
    expect(screen.getByText(/Votre classe dans Mon compte reste Master 2\./)).toBeTruthy()
  })

  it("409 jusqu'au bout (5 essais) : « Modification impossible pour le moment » ; pendant l'attente, « Enregistrement… »", async () => {
    const f = monter(Array.from({ length: 5 }, () => json(409, { code: "AVIS_ATTENDU" })))
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Confirmer" })))
    expect(screen.getByText("Enregistrement…")).toBeTruthy()
    await waitFor(() => expect(screen.queryByText("Modification impossible pour le moment. Vous pouvez la faire depuis Mon compte.")).toBeTruthy())
    expect(f).toHaveBeenCalledTimes(5)
  })

  it("410 : « Cette modification n'est plus disponible » ; l'année : « Modifier » mène à Mon compte", async () => {
    monter([json(410, { code: "PROPOSITION_EXPIREE" })])
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Confirmer" })))
    expect(screen.getByText("Cette modification n'est plus disponible. Vous pouvez la faire depuis Mon compte.")).toBeTruthy()
  })

  it("Ignorer : « Aucune modification. » ; Confirmer mémoire éteinte : « Pris en compte pour cette conversation. »", async () => {
    monter([json(200, { reponse: "non", allumee: true, deja: false })])
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Ignorer" })))
    expect(screen.getByText("Aucune modification.")).toBeTruthy()
  })

  it("redite : un Confirmer réussi tait « Votre profil a été mis à jour. » ; un Ignorer la laisse", async () => {
    monter([json(200, { reponse: "oui", allumee: true, deja: false })])
    expect(screen.getByText(/Votre profil a été mis à jour\./)).toBeTruthy()
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Confirmer" })))
    await waitFor(() => expect(screen.queryByText(/Profil mis à jour\./)).toBeTruthy())
    expect(screen.queryByText(/Votre profil a été mis à jour\./)).toBeNull()
  })

  it("redite, contre-épreuve : Ignorer ne tait rien", async () => {
    monter([json(200, { reponse: "non", allumee: true, deja: false })])
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Ignorer" })))
    expect(screen.getByText("Aucune modification.")).toBeTruthy()
    expect(screen.getByText(/Votre profil a été mis à jour\./)).toBeTruthy()
  })

  it("Confirmer, mémoire éteinte : « Pris en compte pour cette conversation. », sans lien Voir ; la classe : lien « Modifier »", async () => {
    monter([json(200, { reponse: "oui", allumee: false, deja: false })])
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Confirmer" })))
    await waitFor(() => expect(screen.queryByText("Pris en compte pour cette conversation.")).toBeTruthy())
    expect(screen.getByText("Pris en compte pour cette conversation.").querySelector("a")).toBeNull()
    expect(screen.getByRole("link", { name: "Modifier" }).getAttribute("href")).toBe("/compte")
  })

  it("les lignes de la mémoire et de Ma liste : mise à jour (mémoire allumée), ajout nommé par la trame `formations`, Retirer puis la ligne du retrait", async () => {
    monter([])
    expect(screen.getByText(/Votre profil a été mis à jour\./)).toBeTruthy()
    expect(screen.getByText(/Ajouté à votre liste : BUT Informatique\./)).toBeTruthy()
    expect(screen.getByText(`Remplacer ${VALEURS.niveau_actuel["bac+5"]} par ${VALEURS.niveau_actuel.terminale} dans votre profil ?`)).toBeTruthy()
    // Aucun texte au ton de conversation ne reste (Matteo 15467).
    expect(document.body.textContent).not.toMatch(/C'est noté|D'accord|Un instant|Claire a ajouté|Claire a mis à jour/)
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Retirer" })))
    expect(screen.getByText("Retiré de votre liste : BUT Informatique.")).toBeTruthy()
  })
})
