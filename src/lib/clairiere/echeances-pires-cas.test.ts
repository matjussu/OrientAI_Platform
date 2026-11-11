/**
 * Échéances, décisions D3 et D6 de Matteo (Telegram 15138, ordre 2026-11-11-2131, rapport break-ui). Le jour est
 * toujours passé aux fonctions, jamais lu à l'horloge. Leviers de falsification (CLAIRIERE_SABOTAGE), qui remettent la
 * règle de main (ca29295) et doivent faire rougir le test :
 *   CLAIRIERE_SABOTAGE=d3   une étape dont la fin est passée quitte la liste le lendemain (filtre de main : fin >= jour)
 *   CLAIRIERE_SABOTAGE=d6   aucune règle « tout est fait » (main n'écrivait rien en tête)
 */
import { describe, expect, it } from "vitest"

import type { CompletionsMap } from "@/lib/calendar/completions"

import {
  ETAPES,
  JOURS_FERMEE,
  LIB_FERMEE,
  PHRASE_TOUT_FAIT,
  dateTelephone,
  etapesDeLaListe as vraieListe,
  parMois,
  prochaineEtape,
  toutEstFait as vraiToutFait,
} from "./echeances"

const SABOTAGE = process.env.CLAIRIERE_SABOTAGE
const etapesDeLaListe: typeof vraieListe = SABOTAGE === "d3" ? (aFaire, jour, sauf) => aFaire.filter((e) => e.id !== sauf && e.fin >= jour) : vraieListe
const toutEstFait: typeof vraiToutFait = SABOTAGE === "d6" ? () => false : vraiToutFait

/** La liste telle que la page la construit (usePage d'Echeances.tsx) : la prochaine étape en tête, le reste dessous. */
function liste(jour: string, faites: string[] = []) {
  const aFaire = ETAPES.filter((e) => !faites.includes(e.id))
  return etapesDeLaListe(aFaire, jour, prochaineEtape(aFaire, jour)?.etape.id)
}
const VOEUX = "parcoursup-voeux-2027"

describe("D3 : une étape fermée sans être cochée reste 7 jours, en ligne calme", () => {
  it("le 12 mars, les vœux fermés la veille sont dans la liste : « FERMÉ LE 11 mars », au mois de mars", () => {
    const voeux = liste("2027-03-12").find((e) => e.id === VOEUX)
    expect(voeux).toBeDefined()
    expect(voeux!.fermee).toBe(true)
    expect(voeux!.lib).toBe(LIB_FERMEE)
    expect(voeux!.jour).toBe("2027-03-11")
    expect(dateTelephone(voeux!)).toBe("Fermé le 11 mars")
    const mars = parMois(liste("2027-03-12")).find((m) => m.titre === "MARS")
    expect(mars?.etapes[0].id).toBe(VOEUX)
  })

  it("gardée du lendemain au 7e jour, retirée le 8e", () => {
    expect(JOURS_FERMEE).toBe(7)
    expect(liste("2027-03-18").some((e) => e.id === VOEUX)).toBe(true)
    expect(liste("2027-03-19").some((e) => e.id === VOEUX)).toBe(false)
  })

  it("le jour même de sa fin, l'étape est encore ouverte : rien de « fermé »", () => {
    const aFaire = [...ETAPES]
    const tous = etapesDeLaListe(aFaire, "2027-03-11")
    expect(tous.find((e) => e.id === VOEUX)?.fermee).toBeUndefined()
  })

  it("cochée, elle n'est pas dans la liste (elle est dans « Déjà fait »)", () => {
    expect(liste("2027-03-12", [VOEUX]).some((e) => e.id === VOEUX)).toBe(false)
  })

  it("une étape fermée n'est jamais proposée en tête", () => {
    expect(prochaineEtape(ETAPES, "2027-03-12")?.etape.id).not.toBe(VOEUX)
  })
})

describe("D6 : toutes les étapes cochées", () => {
  const toutes: CompletionsMap = Object.fromEntries(ETAPES.map((e) => [e.id, { completedAt: "2027-04-14T10:00:00.000Z" }]))

  it("toutes cochées : la phrase de tête, mot pour mot", () => {
    expect(toutEstFait(ETAPES, toutes)).toBe(true)
    expect(PHRASE_TOUT_FAIT.replace(/ /g, " ")).toBe("Bravo ! Tout est fait pour cette année.")
  })

  it("une seule étape à faire, ou aucune cochée : pas de phrase", () => {
    const sauf = { ...toutes }
    delete sauf["cvec-2027"]
    expect(toutEstFait(ETAPES, sauf)).toBe(false)
    expect(toutEstFait(ETAPES, {})).toBe(false)
  })
})
