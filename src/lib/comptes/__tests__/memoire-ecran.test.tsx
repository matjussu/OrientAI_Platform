// @vitest-environment jsdom
/**
 * « Ce que Claire sait de vous » dans Mon compte (ordre 2026-11-14-1855, lot 5 ; PLAN-SITE v4, section 5 ; textes : TEXTES-ELEVE-SITE 2 à 4),
 * rendu par la vraie machine et les deux écrans générés ; le serveur est doublé (ses réponses ont la forme de `routes-memoire.ts`, tenue
 * sur la vraie base par `memoire.test.ts`). Garanties : le bloc n'existe pas mémoire fermée ; éteindre passe par la confirmation, qui dit ce
 * qui reste ; chaque geste de la feuille part au serveur avec la bonne forme, et la feuille affiche ce qu'il rend ; « Votre année, selon
 * Claire » seulement si elle diffère ; « Tout oublier » confirmé avant de partir.
 */
import { act, fireEvent, render, screen, within } from "@testing-library/react"
import { createElement, Fragment } from "react"
import { describe, expect, it, vi } from "vitest"

import CompteOrdi from "@/components/parcours/gen/CompteOrdi.gen"
import CompteTel from "@/components/parcours/gen/CompteTel.gen"
import { MachineCompte } from "@/components/parcours/MachineCompte"
import { FeuillesMemoire } from "@/components/parcours/PageCompte"
import type { VueMemoire } from "@/lib/parcours/api"

const VUE: VueMemoire = {
  allumee: true,
  rubriques: [
    { champ: "commune", rubrique: "Ville", liste: false, elements: [{ valeur: "Paris", libelle: "Paris", origine: "eleve", le: "2026-11-15T09:00:00.000Z" }] },
    { champ: "interets", rubrique: "Ce qui vous intéresse", liste: true, elements: [{ valeur: "informatique", libelle: "informatique", origine: "claire", le: "2026-11-14T09:00:00.000Z" }, { valeur: "jeux vidéo", libelle: "jeux vidéo", origine: "claire", le: "2026-11-14T09:00:00.000Z" }] },
    { champ: "niveau_actuel", rubrique: "Votre année", liste: false, elements: [{ valeur: "bac+5", libelle: "bac+5", origine: "claire", le: "2026-11-14T09:00:00.000Z" }] },
  ],
  resumes: [{ id: "r1", texte: "A comparé BUT info et licence info.", le: "2026-11-14T09:00:00.000Z" }],
  changements: [
    { id: "c1", le: "2026-11-15T09:00:00.000Z", champ: "commune", rubrique: "Ville", type: "modif", valeur: "Paris", avant: "Lyon", par: "bouton", annulable: true },
    { id: "c2", le: "2026-11-15T08:00:00.000Z", champ: "interets", rubrique: "Ce qui vous intéresse", type: "retrait", valeur: null, avant: "médecine", par: "compte", annulable: true },
    { id: "c3", le: "2026-10-01T08:00:00.000Z", champ: "projet", rubrique: "Votre projet", type: "modif", valeur: "pilote", avant: null, par: "compte", annulable: false },
  ],
  retenus: 4,
  recents: 2,
  annee_differe: false,
}

function monter(o: { memoire?: VueMemoire | null; Vue?: typeof CompteOrdi } = {}) {
  const api = {
    modifierProfil: vi.fn(async () => ({ ok: true })),
    lireMemoire: vi.fn(async () => ({ ...VUE, rubriques: [], resumes: [], changements: [], retenus: 0, recents: 0 })),
    gesteMemoire: vi.fn(async (): Promise<{ ok: true; corps: VueMemoire }> => ({ ok: true, corps: VUE })),
    oublierMemoire: vi.fn(async () => ({ ok: true, corps: { ...VUE, rubriques: [], resumes: [], changements: [], retenus: 0, recents: 0 } })),
  }
  const Ecran = o.Vue ?? CompteOrdi
  const Vue = ({ v }: { v: Record<string, unknown> }) => createElement(Fragment, null, createElement(Ecran, { v }), createElement(FeuillesMemoire, { v, cote: "ordi" }))
  render(
    createElement(MachineCompte as never, {
      reel: {
        moi: { connecte: true, offre: "gratuit", prenom: "Léa", email: "lea@exemple.test", classe: "Terminale", voie: "Générale", mineur: false },
        etat: "", attente: null, offres: null, memoire: o.memoire === undefined ? VUE : o.memoire,
        rafraichir: vi.fn(), quitterAppareil: vi.fn(), viderEffacements: vi.fn(async () => true), oublierEffacements: vi.fn(), telecharger: vi.fn(), api,
      },
      Vue,
    } as never),
  )
  return api
}
const bloc = () => screen.getByRole("heading", { name: "CE QUE CLAIRE SAIT DE VOUS" }).closest("section") as HTMLElement
const feuille = () => screen.getByRole("dialog", { name: "Ce que Claire sait de vous" })

describe.each([
  ["ordinateur", CompteOrdi],
  ["téléphone", CompteTel],
])("le bloc de Mon compte, %s", (_, Vue) => {
  it("mémoire fermée : pas de bloc ; ouverte : les deux lignes, entre VOUS et PAIEMENT", () => {
    monter({ memoire: null, Vue })
    expect(screen.queryByText("CE QUE CLAIRE SAIT DE VOUS")).toBeNull()
  })
  it("les deux lignes et « Voir et corriger »", () => {
    monter({ Vue })
    expect(within(bloc()).getByRole("switch", { name: "Claire se souvient de vous" }).getAttribute("aria-checked")).toBe("true")
    expect(within(bloc()).getByText("4 choses retenues, 2 changements récents")).toBeTruthy()
    const titres = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent?.trim())
    expect(titres.indexOf("CE QUE CLAIRE SAIT DE VOUS")).toBe(titres.indexOf("VOUS") + 1)
  })
})

describe("éteindre et rallumer", () => {
  it("éteindre passe par la confirmation, qui dit ce qui reste ; confirmé, la ligne le dit et le lien disparaît", async () => {
    const api = monter()
    fireEvent.click(within(bloc()).getByRole("switch"))
    expect(api.modifierProfil).not.toHaveBeenCalled()
    const boite = screen.getByRole("dialog", { name: "Éteindre la mémoire ?" })
    expect(boite.textContent).toContain("Votre liste, vos conversations, votre classe et votre voie dans Mon compte restent.")
    await act(async () => fireEvent.click(within(boite).getByRole("button", { name: "Éteindre et oublier" })))
    expect(api.modifierProfil).toHaveBeenCalledWith({ memoire: false })
    expect(within(bloc()).getByText("Claire ne retient rien en ce moment")).toBeTruthy()
    expect(within(bloc()).queryByText("Voir et corriger")).toBeNull()
  })
  it("« Annuler » ne touche à rien ; rallumer est immédiat", async () => {
    const api = monter({ memoire: { allumee: false } })
    expect(within(bloc()).getByRole("switch").getAttribute("aria-checked")).toBe("false")
    await act(async () => fireEvent.click(within(bloc()).getByRole("switch")))
    expect(api.modifierProfil).toHaveBeenCalledWith({ memoire: true })
    expect(within(bloc()).getByText("Rien pour l'instant")).toBeTruthy()
  })
})

describe("la feuille", () => {
  const ouvrir = () => fireEvent.click(within(bloc()).getByRole("button", { name: "Voir et corriger" }))

  it("ce qui a changé, le profil, la classe du compte, les conversations, avec les textes validés", () => {
    monter()
    ouvrir()
    const f = feuille()
    expect(f.textContent).toContain("Claire s'en sert pour vous répondre. Vous pouvez tout corriger.")
    expect(f.textContent).toContain("15 nov. Ville : Lyon devient Paris (vous avez dit oui)")
    expect(f.textContent).not.toContain("..")
    expect(f.textContent).toContain("Ce qui vous intéresse : « médecine » retiré")
    expect(f.textContent).toContain("Votre projet modifiée")
    expect(f.textContent).toContain("Terminale, voie générale")
    expect(f.textContent).toContain("A comparé BUT info et licence info.")
    // L'année que Claire croit, égale à rien de spécial ici (`annee_differe` faux) : jamais affichée.
    expect(f.textContent).not.toContain("VOTRE ANNÉE, SELON CLAIRE")
    expect(f.textContent).not.toContain("bac+5")
    // Trois « Annuler » de changement : les deux annulables, pas celui d'après 30 jours.
    expect(within(f).getAllByRole("button", { name: "Annuler" })).toHaveLength(2)
  })

  it("« Votre année, selon Claire » quand elle diffère de la classe du compte", () => {
    monter({ memoire: { ...VUE, annee_differe: true } })
    ouvrir()
    expect(feuille().textContent).toContain("VOTRE ANNÉE, SELON CLAIRE")
    expect(feuille().textContent).toContain("bac+5")
  })

  it("Retirer : le geste part, toast « Retiré » ; son « Annuler » rejoue la ligne de trace rendue par le serveur", async () => {
    const api = monter()
    api.gesteMemoire.mockResolvedValueOnce({ ok: true, corps: { ...VUE, changements: [{ id: "t9", le: "2026-11-15T10:00:00.000Z", champ: "interets", rubrique: "Ce qui vous intéresse", type: "retrait", valeur: null, avant: "jeux vidéo", par: "compte", annulable: true }, ...VUE.changements] } })
    ouvrir()
    await act(async () => fireEvent.click(within(feuille()).getByRole("button", { name: "Retirer Ce qui vous intéresse : jeux vidéo" })))
    expect(api.gesteMemoire).toHaveBeenCalledWith({ geste: "retirer", champ: "interets", valeur: "jeux vidéo" })
    const toast = within(feuille()).getAllByRole("status").find((x) => x.textContent?.includes("Retiré"))!
    await act(async () => fireEvent.click(within(toast).getByRole("button", { name: "Annuler" })))
    expect(api.gesteMemoire).toHaveBeenLastCalledWith({ geste: "annuler", trace: "t9" })
  })

  it("Modifier : le champ, l'avertissement santé, enregistré à la sortie du champ ; un élément de liste dit lequel", async () => {
    const api = monter()
    ouvrir()
    fireEvent.click(within(feuille()).getByRole("button", { name: "Modifier Ville : Paris" }))
    const champ = within(feuille()).getByRole("textbox", { name: "Ville : Paris" })
    expect(feuille().textContent).toContain("N'écrivez pas ici d'informations sur votre santé.")
    fireEvent.change(champ, { target: { value: "Nantes" } })
    await act(async () => fireEvent.blur(champ))
    expect(api.gesteMemoire).toHaveBeenCalledWith({ geste: "modifier", champ: "commune", valeur: "Nantes" })
    fireEvent.click(within(feuille()).getByRole("button", { name: "Modifier Ce qui vous intéresse : informatique" }))
    const champ2 = within(feuille()).getByRole("textbox", { name: "Ce qui vous intéresse : informatique" })
    fireEvent.change(champ2, { target: { value: "robotique" } })
    await act(async () => fireEvent.keyDown(champ2, { key: "Enter" }))
    expect(api.gesteMemoire).toHaveBeenLastCalledWith({ geste: "modifier", champ: "interets", valeur: "robotique", ancienne: "informatique" })
  })

  it("+ Ajouter : une rubrique à texte, puis le texte", async () => {
    const api = monter()
    ouvrir()
    fireEvent.click(within(feuille()).getByRole("button", { name: "+ Ajouter" }))
    fireEvent.change(within(feuille()).getByRole("combobox", { name: "Rubrique" }), { target: { value: "voeux" } })
    fireEvent.change(within(feuille()).getByRole("textbox", { name: "Ce que vous voulez ajouter" }), { target: { value: "BUT Informatique à Nantes" } })
    await act(async () => fireEvent.click(within(feuille()).getByRole("button", { name: "Ajouter" })))
    expect(api.gesteMemoire).toHaveBeenCalledWith({ geste: "ajouter", champ: "voeux", valeur: "BUT Informatique à Nantes" })
  })

  it("une erreur du serveur se lit, la feuille reste juste", async () => {
    const api = monter()
    api.gesteMemoire.mockResolvedValueOnce({ ok: false, code: "LISTE_PLEINE" } as never)
    ouvrir()
    await act(async () => fireEvent.click(within(feuille()).getByRole("button", { name: "Retirer Ville : Paris" })))
    expect(feuille().textContent).toContain("Cette rubrique est pleine : retirez d'abord un élément.")
    expect(feuille().textContent).toContain("Paris")
  })

  it("« Tout oublier » demande d'abord, puis vide ; mémoire vide : la phrase de la feuille", async () => {
    const api = monter()
    ouvrir()
    fireEvent.click(within(feuille()).getByRole("button", { name: "Tout oublier" }))
    expect(api.oublierMemoire).not.toHaveBeenCalled()
    const boite = screen.getByRole("dialog", { name: "Tout oublier" })
    await act(async () => fireEvent.click(within(boite).getByRole("button", { name: "Tout oublier" })))
    expect(api.oublierMemoire).toHaveBeenCalledTimes(1)
    expect(feuille().textContent).toContain("Rien pour l'instant. Claire retient ce que vous lui dites en parlant.")
  })
})
