/**
 * Rendez-vous équipe (sous-lot 3c) : textes composés confrontés à ceux de l'atelier (Ella, jeudi 18 février 2027,
 * 18 h 00), créneaux fictifs, fichier .ics. Levier de falsification :
 *   CLAIRIERE_SABOTAGE=rdv   l'heure confrontée devient 18:30
 */
import { describe, expect, it } from "vitest"

import atelier from "./rendez-vous-atelier.json"
import { PERSONNES, creneauxFictifs, heuresPossibles, joursDeLaGrille } from "./creneaux"
import { construireIcs } from "./ics"
import {
  barreDate,
  barreQui,
  dateLongueRdv,
  enVisio,
  heureTexte,
  jourAbrege,
  jourHeure,
  libelleHeures,
  libelleJour,
  libelleJours,
  noteLecture,
  numeroJour,
  personne,
  quiRole,
  rendezVousEnregistre,
  resumeTransmis,
  texteConfirme,
  titreConfirme,
  transmisA,
} from "./rendez-vous-textes"
import { JOUR_FICTIF_ECHEANCES } from "./dates"

const HEURE = process.env.CLAIRIERE_SABOTAGE === "rdv" ? "18:30" : "18:00"
const JOUR = "2027-02-18"
const ella = personne("ella")

describe("textes de l'atelier (8.4 et 8.5)", () => {
  it("personnes : nom, rôle, initiale", () => {
    expect(PERSONNES.map((p) => [p.prenom, p.role, p.initiale])).toEqual(atelier.personnes.map((p) => [p.prenom, p.role, p.initiale]))
  })

  it("récapitulatif, barre du téléphone, note, confirmation", () => {
    expect([dateLongueRdv(JOUR), jourHeure(JOUR, HEURE)]).toEqual([atelier.recapDate, atelier.recapJour])
    // L'atelier ouvre « Informatique… » avec une espace ordinaire et le ferme avec une insécable ; le site met l'insécable
    // des deux côtés (typographie française, Jarvis 16/10). Seule l'ouverture est ramenée à l'insécable dans l'attendu.
    expect([enVisio(), quiRole(ella), resumeTransmis(atelier.conversation)]).toEqual(atelier.recap.map((t: string) => t.replace("« ", "«\u00a0")))
    expect([barreDate(JOUR, HEURE), barreQui(ella)]).toEqual([atelier.barreDate, atelier.barreQui])
    expect(noteLecture(ella)).toBe(atelier.note)
    expect([dateLongueRdv(JOUR), titreConfirme(JOUR, HEURE, ella), texteConfirme(ella), transmisA(ella)]).toEqual([
      atelier.confirme.date,
      atelier.confirme.titre,
      atelier.confirme.texte,
      atelier.confirme.transmis,
    ])
    expect(libelleHeures(JOUR)).toBe(atelier.heuresLibelle)
    expect(atelier.heures.map((h) => h.texte)).toEqual(["17:30", "18:00", "18:30"].map(heureTexte))
  })

  it("au jour fictif (10/02/2027), les créneaux fictifs donnent la semaine de l'atelier, ven. 12 complet", async () => {
    const semaine = (await creneauxFictifs.disponibilites("ella", new Date(`${JOUR_FICTIF_ECHEANCES}T12:00:00`))).slice(0, 7)
    expect(semaine.map((j) => [jourAbrege(j.date), numeroJour(j.date), libelleJour(j.date, j.heures.length === 0), j.heures.length === 0])).toEqual(
      atelier.jours.map((j) => [j.abrege, j.numero, j.libelle, j.complet]),
    )
    expect(libelleJours(semaine[0].date)).toBe(atelier.joursLibelle)
  })
})

describe("grille de l'équipe (Matteo 12755)", () => {
  it("lundi à vendredi sur deux semaines à partir du lendemain", () => {
    expect(joursDeLaGrille(new Date("2027-02-12T12:00:00"))).toEqual(["2027-02-15", "2027-02-16", "2027-02-17", "2027-02-18", "2027-02-19", "2027-02-22", "2027-02-23", "2027-02-24", "2027-02-25", "2027-02-26"])
  })
  it("au moins 24 h à l'avance : le 10/02 à 18 h, le 11 à 17 h 30 n'est plus proposé, 18 h 00 l'est", () => {
    expect(heuresPossibles("2027-02-11", new Date("2027-02-10T18:00:00"))).toEqual(["18:00", "18:30"])
    expect(heuresPossibles("2027-02-11", new Date("2027-02-10T12:00:00"))).toEqual(["17:30", "18:00", "18:30"])
  })
})

describe("rendez-vous enregistré pour l'accueil (1.6)", () => {
  it("« 18 févr. », « Visio avec Ella », « 18 h 00 »", () => {
    const r = rendezVousEnregistre({ id: "ella", jour: JOUR, heure: HEURE, resume: "x", conversation: "t", reservation: "r" })
    expect([r.date, r.libelle, r.quoi, r.heure, r.avec, r.debut]).toEqual([JOUR, "18 févr.", "Visio avec Ella", "18 h 00", "Ella", "2027-02-18T18:00"])
  })
})

describe(".ics", () => {
  it("événement de 20 minutes en UTC, texte échappé, sans domaine inventé", () => {
    const ics = construireIcs(
      { debut: new Date("2027-02-18T18:00:00+01:00"), dureeMinutes: 20, titre: "Échange avec Ella, Clairière", description: "Résumé; ligne\nsuite", lieu: "Visio", uid: "abc" },
      new Date("2027-02-10T10:00:00Z"),
    )
    expect(ics).toContain("DTSTART:20270218T170000Z")
    expect(ics).toContain("DTEND:20270218T172000Z")
    expect(ics).toContain("SUMMARY:Échange avec Ella\\, Clairière")
    expect(ics).toContain("DESCRIPTION:Résumé\; ligne\\nsuite")
    expect(ics).not.toMatch(/gouv\.fr/)
    expect(ics.split("\r\n")[0]).toBe("BEGIN:VCALENDAR")
  })
})
