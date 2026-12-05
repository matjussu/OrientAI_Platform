/**
 * Le mot « fiche » face à l'élève (go C de Matteo 16305, mots validés 16308) : le surtitre du panneau, le badge des réponses et
 * le titre de la section du panneau Vérifié disent « formation ». Les noms de documents officiels (« Fiche Parcoursup »…) et la
 * rubrique « PAGES OFFICIELLES » ne changent pas.
 */
import { render } from "@testing-library/react"
import { createElement } from "react"
import { describe, expect, it, vi } from "vitest"

import { Machine } from "@/components/parcours/Machine"
import SceneOrdi from "@/components/parcours/gen/SceneOrdi.gen"

import { SURTITRE_FICHE } from "./fiche"
import { badgeVerifie, panneauVerifie } from "./reponse"

const verif = (fiches: number, lues = fiches) =>
  ({
    chiffres_verifies: 2,
    fiches,
    pages_procedure: 0,
    fiches_lues: Array.from({ length: lues }, (_, i) => ({ id: `psup:${i}`, etablissement: `Lycée ${i}`, formation: "BTS SIO", commune: "Lyon", session: "Parcoursup 2025" })),
    pages: [{ provenance: "Parcoursup", titre: "Calendrier", lien: "https://www.parcoursup.gouv.fr/" }],
    recherches_vides: [],
  }) as never

describe("le mot « fiche » face à l'élève", () => {
  it("surtitre du panneau : « LA FORMATION »", () => {
    expect(SURTITRE_FICHE).toBe("LA FORMATION")
  })

  it("badge (M1, C6 : Matteo 16456, choix 8 ; singulier : Jarvis 05/12) : « des N formations citées », à 1 « de la formation citée »", () => {
    expect(badgeVerifie(verif(1))).toBe("D'après les données officielles de la formation citée")
    expect(badgeVerifie(verif(4))).toBe("D'après les données officielles des 4\u00a0formations citées")
    expect(badgeVerifie(verif(16))).toBe("D'après les données officielles des 16\u00a0formations citées")
    // Inchangé : les sources officielles, quand aucune formation n'est lue.
    expect(badgeVerifie({ ...(verif(0) as object), pages: undefined, pages_procedure: 3 } as never)).toBe("D'après 3 sources officielles")
  })

  it("panneau Vérifié : « FORMATION CONSULTÉE / FORMATIONS CONSULTÉES », « PAGES OFFICIELLES » inchangée", () => {
    expect(panneauVerifie(verif(1)).sections.map((s) => s.titre)).toEqual(["FORMATION CONSULTÉE", "PAGE OFFICIELLE"])
    expect(panneauVerifie(verif(3)).sections.map((s) => s.titre)).toEqual(["FORMATIONS CONSULTÉES", "PAGE OFFICIELLE"])
  })

  it("plus aucun « fiche » dans ces trois textes", () => {
    const textes = [SURTITRE_FICHE, badgeVerifie(verif(1)), badgeVerifie(verif(4)), ...panneauVerifie(verif(3)).sections.map((s) => s.titre)]
    for (const t of textes) expect(t ?? "").not.toMatch(/fiche/i)
  })
})

describe("B816 : sous « Rester en gratuit », rien pour un compte qui n'est pas en gratuit", () => {
  const rendre = (offre: string, retour_le: string | null) => {
    const reel = { moi: { connecte: true, offre, reste: null, retour_le, quota_semaine: 5, classe: "Terminale", prenom: "Léa" }, offres: null, retour: "/", api: new Proxy({}, { get: () => vi.fn(async () => ({ ok: true })) }), rafraichir: vi.fn() }
    const depart = { etape: "bienvenue", ctx: "mur", classe: "Terminale", voie: "Générale", prenom: "Léa", offre: "mois", sans_compte: false }
    const { container } = render(createElement(Machine as never, { depart, reel, Scene: SceneOrdi, version: 3 } as never))
    return container.querySelector("article[data-o='gratuit'] .of-sous")?.textContent ?? null
  }
  it("Premium (retour_le nul par conception) : pas de ligne, jamais « bientôt »", () => {
    expect(rendre("mois", null)).toBe("")
    expect(rendre("pack", null)).toBe("")
  })
  it("gratuit : « 5 nouvelles questions samedi », lu au serveur, comme avant", () => {
    expect(rendre("gratuit", "2026-12-05T05:00:00.000Z")).toBe("5 nouvelles questions samedi")
  })
})
