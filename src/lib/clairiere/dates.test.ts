/**
 * Dates de l'accueil (dates.ts), décisions D1 et D2 de Matteo (Telegram 15138, ordre 2026-11-11-2131). L'heure est
 * toujours passée aux fonctions, jamais lue à l'horloge. Leviers de falsification (CLAIRIERE_SABOTAGE), qui remettent la
 * règle de main (ca29295) et doivent faire rougir le test :
 *   CLAIRIERE_SABOTAGE=d1   même jour : l'ordre de main (tri stable, la date Parcoursup d'abord)
 *   CLAIRIERE_SABOTAGE=d2   le rendez-vous compte jusqu'à minuit (règle de main : date >= jour)
 */
import { describe, expect, it } from "vitest"

import { jourIso, prochainesDates as vraies, rendezVousAVenir as vraiAVenir, JALONS_ACCUEIL, type DateClairiere } from "./dates"
import type { RendezVous } from "./rendez-vous"

const SABOTAGE = process.env.CLAIRIERE_SABOTAGE

const aVenir: typeof vraiAVenir = SABOTAGE === "d2" ? (rdv, maintenant) => rdv.date >= jourIso(maintenant) : vraiAVenir

const prochainesDates: typeof vraies = (aujourdhui, n = 4, rdv) => {
  if (SABOTAGE !== "d1" && SABOTAGE !== "d2") return vraies(aujourdhui, n, rdv)
  const jour = jourIso(aujourdhui)
  const toutes: DateClairiere[] = [...JALONS_ACCUEIL]
  const garde = SABOTAGE === "d2" ? rdv && rdv.date >= jour : rdv && vraiAVenir(rdv, aujourdhui)
  if (rdv && garde) toutes.push({ date: rdv.date, libelle: rdv.libelle, quoi: rdv.quoi, demarche: "rendez-vous" })
  const rang = (d: DateClairiere) => (SABOTAGE === "d1" ? 0 : d.demarche === "rendez-vous" ? 0 : 1)
  return toutes
    .filter((d) => d.date >= jour)
    .sort((a, b) => a.date.localeCompare(b.date) || rang(a) - rang(b))
    .slice(0, n)
}

/** Heure locale, sans fuseau : celle du navigateur de l'élève. */
const le = (iso: string) => new Date(iso)
const rdv = (o: Partial<RendezVous> = {}): RendezVous => ({ date: "2027-01-18", libelle: "18 janv.", quoi: "Échange en visio avec Matteo", heure: "18:00", avec: "Matteo", ...o })

describe("D1 : rendez-vous et date Parcoursup le même jour", () => {
  it("au téléphone (une seule carte), le rendez-vous passe devant l'ouverture des vœux", () => {
    const [premiere] = prochainesDates(le("2027-01-18T10:00:00"), 1, rdv())
    expect(premiere.demarche).toBe("rendez-vous")
    expect(premiere.quoi).toBe("Échange en visio avec Matteo")
  })

  it("dans la frise, les deux restent, le rendez-vous d'abord", () => {
    const ds = prochainesDates(le("2027-01-10T10:00:00"), 4, rdv())
    expect(ds.slice(0, 2).map((d) => d.demarche)).toEqual(["rendez-vous", "parcoursup"])
    expect(ds.slice(0, 2).map((d) => d.date)).toEqual(["2027-01-18", "2027-01-18"])
  })

  it("un autre jour, l'ordre reste celui des dates", () => {
    const ds = prochainesDates(le("2027-01-10T10:00:00"), 4, rdv({ date: "2027-02-18", libelle: "18 févr." }))
    expect(ds.map((d) => d.date)).toEqual(["2027-01-18", "2027-02-18", "2027-03-11", "2027-04-01"])
  })
})

describe("D2 : le rendez-vous quitte l'accueil à sa fin", () => {
  const neuf = rdv({ date: "2027-03-12", libelle: "12 mars", heure: "9:00", duree: 20 })

  it("affiché jusqu'à début + durée, retiré à la minute de sa fin", () => {
    expect(aVenir(neuf, le("2027-03-12T08:00:00"))).toBe(true)
    expect(aVenir(neuf, le("2027-03-12T09:19:00"))).toBe(true)
    expect(aVenir(neuf, le("2027-03-12T09:20:00"))).toBe(false)
  })

  it("à 10 h, le rendez-vous de 9 h n'est plus « Votre rendez-vous » (cas du rapport break-ui)", () => {
    expect(aVenir(neuf, le("2027-03-12T10:00:00"))).toBe(false)
    const [premiere] = prochainesDates(le("2027-03-12T10:00:00"), 1, neuf)
    expect(premiere.demarche).toBe("parcoursup")
  })

  it("sans durée enregistrée : 20 minutes, la visio de l'équipe", () => {
    const sans = rdv({ date: "2027-03-12", heure: "9:00" })
    expect(aVenir(sans, le("2027-03-12T09:19:00"))).toBe(true)
    expect(aVenir(sans, le("2027-03-12T09:20:00"))).toBe(false)
  })

  it("le début enregistré (sous-lot 3c) prime sur la ligne d'heure", () => {
    const r = rdv({ date: "2027-03-12", heure: "texte libre", debut: "2027-03-12T14:30", duree: 20 })
    expect(aVenir(r, le("2027-03-12T14:49:00"))).toBe(true)
    expect(aVenir(r, le("2027-03-12T14:50:00"))).toBe(false)
  })

  it("heure illisible : gardé jusqu'à la fin de son jour, comme avant", () => {
    const r = rdv({ date: "2027-03-12", heure: "dans la matinée" })
    expect(aVenir(r, le("2027-03-12T23:59:00"))).toBe(true)
    expect(aVenir(r, le("2027-03-13T00:01:00"))).toBe(false)
  })

  it("un rendez-vous d'un autre jour reste devant l'élève", () => {
    expect(aVenir(rdv({ date: "2027-03-20" }), le("2027-03-12T23:00:00"))).toBe(true)
  })
})
