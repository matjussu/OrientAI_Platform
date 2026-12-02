/**
 * Aucune marque de l'atelier entre crochets (« [Prix] », « [date] ») ne sort d'un écran réel d'offre, de paiement, de merci ou de
 * Mon compte (ordre 2026-12-02-0910, point 1 : au test du 01/12, l'écran des offres d'un étudiant affichait « Pack Mon Master | [Prix] »
 * et « jusqu'au [date] »). Le serveur sert prix et fin (Pack Mon Master en vente : migration 0016 et prix Stripe) ; profils lycée et
 * hors lycée, ordinateur et téléphone.
 */
import { render } from "@testing-library/react"
import { createElement } from "react"
import { describe, expect, it, vi } from "vitest"

import CompteOrdi from "@/components/parcours/gen/CompteOrdi.gen"
import CompteTel from "@/components/parcours/gen/CompteTel.gen"
import SceneOrdi from "@/components/parcours/gen/SceneOrdi.gen"
import SceneTel from "@/components/parcours/gen/SceneTel.gen"
import { Machine } from "@/components/parcours/Machine"
import { MachineCompte } from "@/components/parcours/MachineCompte"

const OFFRES = {
  prix: { mois: "4,90 €", pack_parcoursup: "20 €", pack_monmaster: "20 €" },
  fin: { pack_parcoursup: "2027-09-09T21:59:59.000Z", pack_monmaster: "2027-08-30T21:59:59.000Z" },
  rappels: true,
}
const moi = (classe: string, offre = "gratuit") => ({
  connecte: true, offre, reste: 0, retour_le: "2026-12-05T05:00:00.000Z", quota_semaine: 5, mineur: false, prenom: "Inès", email: "ines@exemple.test", classe, voie: "Droit",
  fin_le: offre === "pack" ? OFFRES.fin.pack_monmaster : null,
})
const api = new Proxy({}, { get: () => vi.fn(async () => ({ ok: true })) })
const reel = (classe: string, offre = "gratuit") => ({ moi: moi(classe, offre), offres: OFFRES, retour: "/", api, rafraichir: vi.fn(), choisir: vi.fn(), naviguer: vi.fn(), entrer: vi.fn(), quitterAppareil: vi.fn(), viderEffacements: vi.fn(async () => true), oublierEffacements: vi.fn() })
const Foret: (p: { cote: string }) => null = () => null
const CROCHETS = /\[[^\]\n]{1,30}\]/g

describe.each([
  ["ordinateur", SceneOrdi],
  ["téléphone", SceneTel],
])("parcours d'achat, %s", (_, Scene) => {
  for (const classe of ["Licence 3", "Prépa", "Terminale"])
    for (const etape of ["bienvenue", "paiement", "merci"])
      for (const offre of ["pack", "mois"])
        it(`${classe}, ${etape}, ${offre} : aucune marque entre crochets`, () => {
          const depart = { etape, ctx: "mur", classe, voie: "Droit", prenom: "Inès", offre, sans_compte: false }
          const { container } = render(createElement(Machine as never, { depart, reel: reel(classe), Scene, version: 3 } as never))
          expect(container.textContent!.length).toBeGreaterThan(50)
          expect(container.textContent!.match(CROCHETS) ?? []).toEqual([])
          if (etape === "merci" && offre === "pack" && classe !== "Terminale") expect(container.textContent).toContain("30 août 2027")
        })
})

/**
 * Pack Mon Master PAS ENCORE en vente (ni prix ni fin servis, ou l'un sans l'autre : entre la fusion et la migration 0016, ou si
 * Stripe ne rend pas le prix). La carte garde son titre et la note « Pas encore en vente. », sans prix ni date à trou (Matteo 16290
 * relayé par Jarvis). Sur main, la carte écrivait « [Prix] » et « jusqu'au [date] » (capture de Karim, test du 01/12).
 */
const SANS_VENTE = [
  ["ni prix ni fin", { mois: "4,90 €", pack_parcoursup: "20 €", pack_monmaster: null }, { pack_parcoursup: OFFRES.fin.pack_parcoursup, pack_monmaster: null }],
  ["la fin sans le prix", { mois: "4,90 €", pack_parcoursup: "20 €", pack_monmaster: null }, OFFRES.fin],
  ["le prix sans la fin", OFFRES.prix, { pack_parcoursup: OFFRES.fin.pack_parcoursup, pack_monmaster: null }],
] as const

describe.each([
  ["ordinateur", SceneOrdi],
  ["téléphone", SceneTel],
])("Pack Mon Master pas encore en vente, %s", (_, Scene) => {
  for (const [cas, prix, fin] of SANS_VENTE)
    it(`${cas} : la note, aucune marque entre crochets`, () => {
      const r = { ...reel("Licence 3"), offres: { prix, fin, rappels: true } }
      const depart = { etape: "bienvenue", ctx: "mur", classe: "Licence 3", voie: "Droit", prenom: "Inès", offre: "mois", sans_compte: false }
      // Au téléphone, la machine ne pose l'enveloppe de la note que pour une forêt du téléphone (`cote`, Parcours.tsx).
      const foret = Scene === SceneTel ? createElement(Foret, { cote: "tel" }) : null
      const { container } = render(createElement(Machine as never, { depart, reel: r, Scene, version: 3, foret } as never))
      expect(container.textContent).toContain("Pack Mon Master")
      expect(container.textContent!.match(CROCHETS) ?? []).toEqual([])
      expect(container.textContent).not.toContain("pour vous aider pendant toute la période Mon Master")
      // La note : écrite dans la scène à l'ordinateur ; au téléphone, par une variable CSS de l'enveloppe (Machine.tsx, render).
      expect(container.innerHTML).toContain("Pas encore en vente.")
    })
})

describe.each([
  ["ordinateur", CompteOrdi],
  ["téléphone", CompteTel],
])("Mon compte d'un Pack Mon Master, %s", (_, Vue) => {
  it("la fin de l'accès en toutes lettres, aucune marque entre crochets", () => {
    const { container } = render(createElement(MachineCompte as never, { reel: reel("Licence 3", "pack"), Vue } as never))
    expect(container.textContent!.match(CROCHETS) ?? []).toEqual([])
    expect(container.textContent).toContain("Pack Mon Master")
  })
})
