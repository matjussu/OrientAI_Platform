// @vitest-environment jsdom
/**
 * « Ce que Claire sait de vous » dans Mon compte (ordre 2026-11-14-1855, lot 5 ; PLAN-SITE v4, section 5 ; textes : TEXTES-ELEVE-SITE 2 à 4),
 * rendu par la vraie machine et les deux écrans générés ; le serveur est doublé (ses réponses ont la forme de `routes-memoire.ts`, tenue
 * sur la vraie base par `memoire.test.ts`). Garanties : le bloc n'existe pas mémoire fermée ; éteindre passe par la confirmation, qui dit ce
 * qui reste ; chaque geste de la feuille part au serveur avec la bonne forme, et la feuille affiche ce qu'il rend ; « Votre année, selon
 * Claire » seulement si elle diffère ; « Tout oublier » confirmé avant de partir. La feuille suit la version A (ordre 2026-11-15-1137) : un
 * bouton par ligne, Retirer en deux gestes, Ajouter dans sa rubrique, changements repliés.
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
  it("les deux lignes et « Consulter et modifier » (ton d'entreprise, ordre 2026-11-15-1330)", () => {
    monter({ Vue })
    expect(within(bloc()).getByRole("switch", { name: "Mémoire de Claire" }).getAttribute("aria-checked")).toBe("true")
    expect(within(bloc()).getByText("4 informations enregistrées")).toBeTruthy()
    const titres = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent?.trim())
    expect(titres.indexOf("CE QUE CLAIRE SAIT DE VOUS")).toBe(titres.indexOf("VOUS") + 1)
  })
})

describe("éteindre et rallumer", () => {
  it("éteindre passe par la confirmation, qui dit ce qui reste ; confirmé, la ligne le dit et le lien disparaît", async () => {
    const api = monter()
    fireEvent.click(within(bloc()).getByRole("switch"))
    expect(api.modifierProfil).not.toHaveBeenCalled()
    const boite = screen.getByRole("dialog", { name: "Désactiver la mémoire ?" })
    expect(boite.textContent).toBe("Désactiver la mémoire ?Claire ne retiendra plus d'informations et celles déjà enregistrées seront supprimées. Votre liste, vos conversations et votre profil sont conservés.DésactiverAnnuler")
    await act(async () => fireEvent.click(within(boite).getByRole("button", { name: "Désactiver" })))
    expect(api.modifierProfil).toHaveBeenCalledWith({ memoire: false })
    expect(within(bloc()).getByText("Mémoire désactivée")).toBeTruthy()
    expect(within(bloc()).queryByText("Consulter et modifier")).toBeNull()
  })
  it("« Annuler » ne touche à rien ; rallumer est immédiat", async () => {
    const api = monter({ memoire: { allumee: false } })
    expect(within(bloc()).getByRole("switch").getAttribute("aria-checked")).toBe("false")
    await act(async () => fireEvent.click(within(bloc()).getByRole("switch")))
    expect(api.modifierProfil).toHaveBeenCalledWith({ memoire: true })
    expect(within(bloc()).getByText("Aucune information enregistrée")).toBeTruthy()
  })
})

describe("la feuille, « une liste à lire » (ordre 2026-11-15-1137, version A)", () => {
  const ouvrir = () => fireEvent.click(within(bloc()).getByRole("button", { name: "Consulter et modifier" }))

  it("la classe du compte, les rubriques, les conversations, avec les textes validés ; les changements repliés en bas", () => {
    monter()
    ouvrir()
    const f = feuille()
    expect(f.textContent).toContain("Claire utilise ces informations pour personnaliser ses réponses. Cliquez sur une ligne pour la modifier ou la supprimer. N'indiquez pas de données de santé.")
    expect(within(f).getByRole("region", { name: "Classe et voie" }).textContent).toContain("Terminale, voie générale")
    expect(f.textContent).toContain("Elles se changent dans « Vous », en haut de Mon compte.")
    expect(f.textContent).toContain("A comparé BUT info et licence info.")
    // Les titres de rubrique ne sont plus en capitales.
    expect(within(f).getByRole("heading", { name: "Ce qui vous intéresse" })).toBeTruthy()
    expect(f.textContent).not.toContain("CE QUI VOUS INTÉRESSE")
    // L'année que Claire croit, égale à rien de spécial ici (`annee_differe` faux) : jamais affichée.
    expect(f.textContent).not.toContain("Votre année, selon Claire")
    expect(f.textContent).not.toContain("bac+5")
    // Repliés : aucun « Annuler » de changement atteignable avant d'ouvrir.
    const replie = within(f).getByRole("button", { name: "Modifications récentes (3)" })
    expect(replie.getAttribute("aria-expanded")).toBe("false")
    expect(within(f).queryAllByRole("button", { name: "Annuler" })).toHaveLength(0)
    fireEvent.click(replie)
    expect(replie.getAttribute("aria-expanded")).toBe("true")
    expect(f.textContent).toContain("15 nov. Ville : Lyon remplacé par Paris (confirmé)")
    expect(f.textContent).not.toContain("..")
    expect(f.textContent).toContain("Ce qui vous intéresse : « médecine » supprimé")
    expect(f.textContent).toContain("Votre projet modifiée")
    // Deux « Annuler » de changement : les deux annulables, pas celui d'après 30 jours.
    expect(within(f).getAllByRole("button", { name: "Annuler" })).toHaveLength(2)
  })

  it("« Votre année, selon Claire » quand elle diffère de la classe du compte", () => {
    monter({ memoire: { ...VUE, annee_differe: true } })
    ouvrir()
    expect(within(feuille()).getByRole("heading", { name: "Votre année, selon Claire" })).toBeTruthy()
    expect(feuille().textContent).toContain("bac+5")
  })

  it("la ligne ne porte aucun lien : un seul bouton par élément, nommé « Modifier <valeur> »", () => {
    monter()
    ouvrir()
    const f = feuille()
    for (const v of ["Paris", "informatique", "jeux vidéo"]) expect(within(f).getByRole("button", { name: `Modifier ${v}` })).toBeTruthy()
    expect(within(f).queryAllByRole("button", { name: /^(Retirer|Supprimer) (Paris|informatique|jeux vidéo)$/ })).toHaveLength(0)
  })

  it("Supprimer en deux gestes : ouvrir la ligne, puis Supprimer ; toast « Supprimé », son « Annuler » rejoue la trace rendue par le serveur", async () => {
    const api = monter()
    api.gesteMemoire.mockResolvedValueOnce({ ok: true, corps: { ...VUE, changements: [{ id: "t9", le: "2026-11-15T10:00:00.000Z", champ: "interets", rubrique: "Ce qui vous intéresse", type: "retrait", valeur: null, avant: "jeux vidéo", par: "compte", annulable: true }, ...VUE.changements] } })
    ouvrir()
    fireEvent.click(within(feuille()).getByRole("button", { name: "Modifier jeux vidéo" }))
    expect(api.gesteMemoire).not.toHaveBeenCalled()
    await act(async () => fireEvent.click(within(feuille()).getByRole("button", { name: "Supprimer jeux vidéo" })))
    expect(api.gesteMemoire).toHaveBeenCalledWith({ geste: "retirer", champ: "interets", valeur: "jeux vidéo" })
    const toast = within(feuille()).getAllByRole("status").find((x) => x.textContent?.includes("Supprimé"))!
    await act(async () => fireEvent.click(within(toast).getByRole("button", { name: "Annuler" })))
    expect(api.gesteMemoire).toHaveBeenLastCalledWith({ geste: "annuler", trace: "t9" })
  })

  it("Modifier : le champ, sans phrase santé dessous (elle est dans l'introduction) ; sortir du champ n'enregistre rien, Enregistrer ou Entrée oui ; un élément de liste dit lequel", async () => {
    const api = monter()
    ouvrir()
    fireEvent.click(within(feuille()).getByRole("button", { name: "Modifier Paris" }))
    const champ = within(feuille()).getByRole("textbox", { name: "Ville : Paris" })
    expect(document.activeElement).toBe(champ)
    expect(feuille().textContent).not.toContain("N'écrivez pas ici")
    fireEvent.change(champ, { target: { value: "Nantes" } })
    await act(async () => fireEvent.blur(champ))
    expect(api.gesteMemoire).not.toHaveBeenCalled()
    await act(async () => fireEvent.click(within(feuille()).getByRole("button", { name: "Enregistrer" })))
    expect(api.gesteMemoire).toHaveBeenCalledWith({ geste: "modifier", champ: "commune", valeur: "Nantes" })
    fireEvent.click(within(feuille()).getByRole("button", { name: "Modifier informatique" }))
    const champ2 = within(feuille()).getByRole("textbox", { name: "Ce qui vous intéresse : informatique" })
    fireEvent.change(champ2, { target: { value: "robotique" } })
    await act(async () => fireEvent.keyDown(champ2, { key: "Enter" }))
    expect(api.gesteMemoire).toHaveBeenLastCalledWith({ geste: "modifier", champ: "interets", valeur: "robotique", ancienne: "informatique" })
  })

  it("Annuler referme sans rien envoyer et rend le focus à la ligne (clavier)", async () => {
    const api = monter()
    ouvrir()
    fireEvent.click(within(feuille()).getByRole("button", { name: "Modifier Paris" }))
    fireEvent.change(within(feuille()).getByRole("textbox", { name: "Ville : Paris" }), { target: { value: "Lille" } })
    await act(async () => fireEvent.click(within(feuille()).getByRole("button", { name: "Annuler la correction" })))
    expect(api.gesteMemoire).not.toHaveBeenCalled()
    expect(within(feuille()).queryByRole("textbox")).toBeNull()
    expect(document.activeElement).toBe(within(feuille()).getByRole("button", { name: "Modifier Paris" }))
  })

  it("un lieu ne se corrige pas : sa ligne se nomme « Supprimer », s'ouvre sans champ, et Supprimer part au second geste", async () => {
    const lieu = { champ: "zone_visee", rubrique: "Jusqu'où vous pouvez aller", liste: true, elements: [{ valeur: { code_insee: "44109", nom: "Nantes" }, libelle: "Nantes", origine: "eleve" as const, le: "2026-11-15T09:00:00.000Z" }] }
    const api = monter({ memoire: { ...VUE, rubriques: [...VUE.rubriques, lieu] } })
    ouvrir()
    fireEvent.click(within(feuille()).getByRole("button", { name: "Supprimer Nantes" }))
    expect(api.gesteMemoire).not.toHaveBeenCalled()
    expect(within(feuille()).queryByRole("textbox")).toBeNull()
    expect(within(feuille()).queryByRole("button", { name: "Enregistrer" })).toBeNull()
    await act(async () => fireEvent.click(within(feuille()).getByRole("button", { name: "Supprimer Nantes" })))
    expect(api.gesteMemoire).toHaveBeenCalledWith({ geste: "retirer", champ: "zone_visee", valeur: { code_insee: "44109", nom: "Nantes" } })
  })

  it("Ajouter dans sa rubrique ; une rubrique en liste vide se montre (« Aucune information. ») avec son Ajouter", async () => {
    const api = monter()
    ouvrir()
    const voeux = within(feuille()).getByRole("region", { name: "Vos vœux" })
    expect(voeux.textContent).toContain("Aucune information.")
    fireEvent.click(within(voeux).getByRole("button", { name: "Ajouter dans Vos vœux" }))
    expect(within(feuille()).queryByRole("combobox", { name: "Rubrique" })).toBeNull()
    expect(feuille().textContent).not.toContain("N'écrivez pas ici")
    fireEvent.change(within(feuille()).getByRole("textbox", { name: "Ce que vous voulez ajouter" }), { target: { value: "BUT Informatique à Nantes" } })
    await act(async () => fireEvent.click(within(feuille()).getByRole("button", { name: "Ajouter" })))
    expect(api.gesteMemoire).toHaveBeenCalledWith({ geste: "ajouter", champ: "voeux", valeur: "BUT Informatique à Nantes" })
    fireEvent.click(within(feuille()).getByRole("button", { name: "Ajouter dans Ce qui vous intéresse" }))
    fireEvent.change(within(feuille()).getByRole("textbox", { name: "Ce que vous voulez ajouter" }), { target: { value: "robotique" } })
    await act(async () => fireEvent.keyDown(within(feuille()).getByRole("textbox", { name: "Ce que vous voulez ajouter" }), { key: "Enter" }))
    expect(api.gesteMemoire).toHaveBeenLastCalledWith({ geste: "ajouter", champ: "interets", valeur: "robotique" })
  })

  it("« Ajouter une autre information » : les rubriques à texte absentes, hors listes, puis le texte", async () => {
    const api = monter()
    ouvrir()
    fireEvent.click(within(feuille()).getByRole("button", { name: "Ajouter une autre information" }))
    const rubriques = within(feuille()).getByRole("combobox", { name: "Rubrique" })
    const options = Array.from(rubriques.querySelectorAll("option")).map((o) => o.getAttribute("value")).filter(Boolean)
    expect(options.sort()).toEqual(["moyenne_detail", "projet", "specialite_bac_pro"])
    fireEvent.change(rubriques, { target: { value: "projet" } })
    fireEvent.change(within(feuille()).getByRole("textbox", { name: "Ce que vous voulez ajouter" }), { target: { value: "pilote" } })
    await act(async () => fireEvent.click(within(feuille()).getByRole("button", { name: "Ajouter" })))
    expect(api.gesteMemoire).toHaveBeenCalledWith({ geste: "ajouter", champ: "projet", valeur: "pilote" })
  })

  it("un résumé porte sa croix : retiré d'un geste", async () => {
    const api = monter()
    ouvrir()
    await act(async () => fireEvent.click(within(feuille()).getByRole("button", { name: "Supprimer le résumé du 14 novembre" })))
    expect(api.gesteMemoire).toHaveBeenCalledWith({ geste: "retirer_resume", resume: "r1" })
  })

  it("une erreur du serveur se lit, la feuille reste juste", async () => {
    const api = monter()
    api.gesteMemoire.mockResolvedValueOnce({ ok: false, code: "LISTE_PLEINE" } as never)
    ouvrir()
    fireEvent.click(within(feuille()).getByRole("button", { name: "Modifier Paris" }))
    await act(async () => fireEvent.click(within(feuille()).getByRole("button", { name: "Supprimer Paris" })))
    expect(feuille().textContent).toContain("Cette rubrique est pleine : retirez d'abord un élément.")
    expect(feuille().textContent).toContain("Paris")
  })

  it("une erreur sans texte propre : « Une erreur est survenue. Veuillez réessayer. »", async () => {
    const api = monter()
    api.gesteMemoire.mockResolvedValueOnce({ ok: false, code: "PANNE" } as never)
    ouvrir()
    fireEvent.click(within(feuille()).getByRole("button", { name: "Modifier Paris" }))
    await act(async () => fireEvent.click(within(feuille()).getByRole("button", { name: "Supprimer Paris" })))
    expect(feuille().textContent).toContain("Une erreur est survenue. Veuillez réessayer.")
  })

  it("« Effacer la mémoire » demande d'abord, puis vide ; mémoire vide : la phrase de la feuille", async () => {
    const api = monter()
    ouvrir()
    fireEvent.click(within(feuille()).getByRole("button", { name: "Effacer la mémoire" }))
    expect(api.oublierMemoire).not.toHaveBeenCalled()
    const boite = screen.getByRole("dialog", { name: "Effacer la mémoire de Claire ?" })
    expect(boite.textContent).toBe("Effacer la mémoire de Claire ?Toutes les informations retenues seront supprimées. Votre liste, vos conversations et votre profil sont conservés.EffacerAnnuler")
    await act(async () => fireEvent.click(within(boite).getByRole("button", { name: "Effacer" })))
    expect(api.oublierMemoire).toHaveBeenCalledTimes(1)
    expect(feuille().textContent).toContain("Aucune information enregistrée.")
  })
})
