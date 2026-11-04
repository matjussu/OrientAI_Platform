/**
 * Échéances (lot 3) : chaque date et chaque règle du module confrontée au texte que l'atelier affiche.
 * Levier de falsification (CLAIRIERE_SABOTAGE) :
 *   CLAIRIERE_SABOTAGE=echeance   la fin de la confirmation des vœux glisse d'un jour (2 avril)
 *   CLAIRIERE_SABOTAGE=ouverture  la tête affiche à nouveau les ouvertures absentes du PDF officiel (« Ouvre le 11 mars »)
 */
import { describe, expect, it } from "vitest"

import atelier from "./echeances-atelier.json"
import {
  ETAPES,
  FRISE,
  dateCourte,
  dateLongue,
  dateTelephone,
  etatMois,
  faites,
  moisDe,
  parMois,
  positionAujourdhui,
  positionFrise,
  prochaineEtape,
  type Etape,
} from "./echeances"
import { JALONS_ACCUEIL, JOUR_FICTIF_ECHEANCES } from "./dates"

const SABOTAGE = process.env.CLAIRIERE_SABOTAGE
const etapes: Etape[] = ETAPES.map((e) =>
  SABOTAGE === "echeance" && e.id === "parcoursup-confirmation-2027"
    ? { ...e, fin: "2027-04-02", jour: "2027-04-02" }
    : SABOTAGE === "ouverture"
      ? { ...e, ouvertureRangSeul: false }
      : e,
)
const jour = JOUR_FICTIF_ECHEANCES
const voeux = "parcoursup-voeux-2027"

// Recopié du PDF officiel (calendrier-parcoursup-2027-805_1.pdf, parcoursup.gouv.fr, lu le 04/11/2026), pas de l'atelier :
// les autres tests confrontent le code à l'atelier, ils resteraient verts si les deux portaient la même date fausse.
describe("calendrier officiel Parcoursup 2027", () => {
  const borne = (id: string) => {
    const e = etapes.find((x) => x.id === id)!
    return [e.ouverture, e.fin]
  }

  it("étapes : les dates écrites dans le PDF", () => {
    expect(borne(voeux)).toEqual(["2027-01-18", "2027-03-11"])
    expect(borne("parcoursup-confirmation-2027")[1]).toBe("2027-04-01")
    expect(borne("parcoursup-phase-principale-2027")).toEqual(["2027-06-01", "2027-07-10"])
    expect(borne("parcoursup-classement-attente-2027")).toEqual(["2027-06-04", "2027-06-07"])
    expect(borne("parcoursup-phase-complementaire-2027")).toEqual(["2027-06-10", "2027-09-09"])
  })

  it("aucune ouverture absente du PDF n'est affichée : ni dans le détail, ni dans la tête", () => {
    const sansOuverture = ["parcoursup-confirmation-2027", "parcoursup-apprentissage-2027"]
    const vues = etapes.filter((e) => sansOuverture.includes(e.id))
    expect(vues).toHaveLength(2) // une liste vide ne prouverait rien
    for (const e of vues) {
      expect(e.detail, e.id).not.toMatch(/ouvre le/i)
      // L'étape seule en lice, avant sa valeur de rang : la tête annonce son dernier jour, pas une ouverture.
      const t = prochaineEtape([e], "2027-02-10")!
      expect([t.ouvre, t.date, t.titre, t.texte], e.id).toEqual([false, e.fin, e.titre, e.detail])
    }
  })

  it("frise de l'accueil : les quatre jalons du PDF", () => {
    expect(JALONS_ACCUEIL.map((j) => j.date)).toEqual(["2027-01-18", "2027-03-11", "2027-04-01", "2027-06-01"])
  })
})

describe("étapes et textes de l'atelier", () => {
  it("chaque étape de la liste de l'atelier a son étape, et réciproquement (les vœux sont dans « Déjà fait »)", () => {
    expect(atelier.etapes).toHaveLength(10) // une liste vide ne prouverait rien
    expect(etapes.map((e) => e.titre).sort()).toEqual([...atelier.etapes.map((e) => e.titre), atelier.faites[0].titre].sort())
  })

  it("date affichée, « JUSQU'AU » ou « DÈS LE », mois et démarche : ceux de l'écran 7.1", () => {
    for (const a of atelier.etapes) {
      const e = etapes.find((x) => x.titre === a.titre)!
      expect([e.lib, dateCourte(e.jour), moisDe(e.jour), e.demarche], a.titre).toEqual([a.lib, a.date, a.mois, a.demarche])
    }
  })

  it("l'ouverture et la fin dites dans le détail sont celles des dates", () => {
    let vues = 0
    for (const e of etapes) {
      const ouvre = e.detail?.match(/(?:Ouvre le|ouvert dès le|dès le) (\S+) (\S+?)[.,:\s]/)
      if (ouvre) {
        expect(`${ouvre[1]} ${ouvre[2]}`, e.titre).toBe(dateCourte(e.ouverture))
        vues++
      }
      const jusque = e.detail?.match(/jusqu'au (\S+) (\S+?)\./)
      if (jusque) {
        expect(`${jusque[1]} ${jusque[2]}`, e.titre).toBe(dateCourte(e.fin))
        vues++
      }
    }
    expect(vues).toBe(8) // compté le 04/11/2026, après le retrait des deux ouvertures absentes du PDF officiel
  })

  it("dates de la liste du téléphone et « Fait le »", () => {
    for (const t of atelier.telephone.dates) expect(dateTelephone(etapes.find((e) => e.titre === t.titre)!), t.titre).toBe(t.date)
    expect(`Fait le ${dateLongue(jour)}`).toBe(atelier.telephone.faite)
    expect(dateCourte(jour)).toBe(atelier.faites[0].date)
  })
})

describe("prochaine étape et liste (jour fictif du 10/02/2027)", () => {
  it("7.1 : les vœux en tête, au 11 mars ; la liste, sans eux, est celle de l'atelier mois par mois", () => {
    const t = prochaineEtape(etapes, jour)!
    expect([t.etape.id, dateCourte(t.date), t.etape.tete.titre]).toEqual([voeux, atelier.tetes[0].date, atelier.tetes[0].titre])
    const liste = parMois(etapes.filter((e) => e.id !== t.etape.id))
    expect(liste.flatMap((m) => m.etapes.map((e) => [m.titre, e.titre]))).toEqual(atelier.etapes.map((a) => [a.mois, a.titre]))
  })

  it("7.2 : vœux faits, la bourse passe en tête au 1er mars (ouverture), avant la confirmation", () => {
    const t = prochaineEtape(etapes.filter((e) => e.id !== voeux), jour)!
    expect([dateCourte(t.date), t.etape.tete.titre, t.etape.tete.texte, t.etape.tete.bouton]).toEqual([
      atelier.tetes[1].date,
      atelier.tetes[1].titre,
      atelier.tetes[1].texte,
      atelier.tetes[1].bouton,
    ])
  })

  it("une étape dont la fin est passée n'est plus proposée ; rien à proposer : null", () => {
    expect(prochaineEtape(etapes, "2027-03-12")!.etape.id).toBe("parcoursup-confirmation-2027")
    expect(prochaineEtape(etapes, "2027-10-01")).toBeNull()
  })

  // Planches réelles du 16/10, défaut 8 : avant l'ouverture des vœux, la tête montrait leur date d'ouverture avec le titre écrit pour
  // les vœux ouverts (« Dernier jour pour formuler vos vœux »). Tous les états de la tête, jours simulés ; la tête de
  // l'atelier n'est gardée que pour l'état qu'elle dessine (7.1 vœux ouverts, 7.2 bourse à venir).
  it("tête selon le jour : ce que chaque transition affiche", () => {
    const tete = (j: string, liste = etapes) => {
      const t = prochaineEtape(liste, j)
      return t ? [t.ouvre ? "Ouvre le" : "", dateCourte(t.date), t.titre, t.texte] : null
    }
    // Avant toute étape (jour réel du relevé) : les vœux à venir, tête générée.
    expect(tete("2026-10-16")).toEqual(["Ouvre le", "18 janv.", "Formuler vos vœux sur Parcoursup", "Jusqu'à 10 vœux, et 10 de plus en apprentissage."])
    expect(tete("2027-01-17")).toEqual(tete("2026-10-16"))
    // Jour d'ouverture et 7.1 : les vœux ouverts, tête de l'atelier, date de fin.
    expect(tete("2027-01-18")).toEqual(["", atelier.tetes[0].date, atelier.tetes[0].titre, atelier.tetes[0].texte])
    expect(tete(jour)).toEqual(tete("2027-01-18"))
    // 7.2 : vœux faits, bourse à venir, tête de l'atelier (dessinée pour cet état), sans « Ouvre le ».
    expect(tete(jour, etapes.filter((e) => e.id !== voeux))).toEqual(["", atelier.tetes[1].date, atelier.tetes[1].titre, atelier.tetes[1].texte])
    // Vœux fermés : la confirmation, ouverte, fin la plus proche ; pas de tête dans l'atelier, titre et détail de l'étape.
    const confirmation = etapes.find((e) => e.id === "parcoursup-confirmation-2027")!
    expect(tete("2027-03-12")).toEqual(["", dateCourte(confirmation.fin), confirmation.titre, confirmation.detail])
    // Vœux et bourse faits, avant le 11 mars : la confirmation en tête à son dernier jour, sans « Ouvre le » (absent du PDF officiel).
    expect(tete(jour, etapes.filter((e) => e.id !== voeux && e.id !== "dse-2027"))).toEqual(["", "1er avril", confirmation.titre, confirmation.detail])
    // Bourse ouverte, sa tête d'atelier gardée avec sa date de fin (comportement d'avant, inchangé).
    expect(tete("2027-04-02")!.slice(1, 3)).toEqual(["31 mai", atelier.tetes[1].titre])
    // Dernière étape passée : pas de tête.
    expect(tete("2027-10-01")).toBeNull()
  })

  it("« Déjà fait » : la plus récente d'abord", () => {
    const f = faites(etapes, { [voeux]: { completedAt: "2027-02-10T10:00:00" }, "dse-2027": { completedAt: "2027-02-11T10:00:00" } })
    expect(f.map((x) => x.etape.id)).toEqual(["dse-2027", voeux])
  })
})

describe("frise de l'année", () => {
  it("positions et largeurs des barres : celles que l'atelier écrit", () => {
    const pct = (x: number) => `${x}%`
    for (const [i, p] of FRISE.pistes.entries()) {
      for (const [j, b] of p.barres.entries()) {
        const a = atelier.frise.pistes[i].barres[j]
        const g = positionFrise(b.debut)
        const largeur = Math.round((positionFrise(b.fin, true) - g) * 1000) / 1000
        expect([pct(g), `calc(${largeur}% - 3px)`], b.texte).toEqual([a.left, a.width])
      }
    }
    expect(pct(positionAujourdhui(jour)!)).toBe(atelier.frise.aujourdhui)
  })

  it("mois passés, actuel et à venir au 10 février", () => {
    expect(FRISE.mois.map((_, i) => etatMois(i, jour))).toEqual(["passe", "passe", "actuel", "", "", "", "", "", "", ""])
  })

  it("la barre des vœux porte l'étape des vœux (la seule cochée en 7.2)", () => {
    const cochees = FRISE.pistes.flatMap((p) => p.barres).filter((b) => b.etapes.length && b.etapes.every((id) => id === voeux))
    expect(cochees.map((b) => b.texte)).toEqual(atelier.frise.cochees)
  })
})
