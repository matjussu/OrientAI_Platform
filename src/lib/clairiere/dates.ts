/**
 * Dates de la refonte Clairière : module unique lu par la frise « Vos dates » de l'accueil (lot 1)
 * et par Échéances (lot 3).
 *
 * SOURCE PROVISOIRE : dates de démo 2027 présentées comme officielles (décision du 14/10, README de
 * l'atelier l.147-148), à remplacer par le calendrier officiel 2027 dès sa publication. Les jalons
 * de l'accueil viennent de l'écran 1.1 par scripts/refonte-clairiere/donnees.mjs, jamais retapés.
 * Les étapes d'Échéances s'ajoutent au lot 3.
 */
import donnees from "./donnees-atelier.json"
import type { RendezVous } from "./rendez-vous"

export interface DateClairiere {
  /** Jour, AAAA-MM-JJ. */
  date: string
  /** Libellé affiché tel que dans l'atelier (« 20 janv. », « 1er avril »). */
  libelle: string
  quoi: string
  demarche: "parcoursup" | "rendez-vous"
}

export const JALONS_ACCUEIL: readonly DateClairiere[] = donnees.jalons as DateClairiere[]

/**
 * Jour fictif des écrans 1.1 à 1.5 et 1.7 : ils montrent le 20 janvier comme prochaine date. Choisi
 * par calcul (retour de Jarvis du 15/10 17h01) : aucune date de démo ne tombe en janvier avant le 20
 * (grep des générateurs de l'atelier, 15/10 : « 20 janv. » est la seule date de janvier), donc tout
 * jour jusqu'au 20/01/2027 donne la même frise ; on prend le 15. Le 10/02/2027 sert à 1.6, Échéances
 * et Rendez-vous (README de l'atelier l.148 et 171).
 */
export const JOUR_FICTIF_ACCUEIL = "2027-01-15"
export const JOUR_FICTIF_ECHEANCES = "2027-02-10"

/** AAAA-MM-JJ du jour local. */
export function jourIso(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/**
 * Les n prochaines dates à partir d'aujourd'hui inclus, rendez-vous à venir compris (écran 1.6 :
 * il devient la date proche).
 */
export function prochainesDates(aujourdhui: Date, n = 4, rdv?: RendezVous | null): DateClairiere[] {
  const jour = jourIso(aujourdhui)
  const toutes: DateClairiere[] = [...JALONS_ACCUEIL]
  if (rdv && rdv.date >= jour) toutes.push({ date: rdv.date, libelle: rdv.libelle, quoi: rdv.quoi, demarche: "rendez-vous" })
  return toutes
    .filter((d) => d.date >= jour)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, n)
}

/** « 20 janv. : ouverture des vœux » (carte « Prochaine date » du téléphone, écran 1.1). */
export function phraseDate(d: DateClairiere): string {
  return `${d.libelle} : ${d.quoi.charAt(0).toLowerCase()}${d.quoi.slice(1)}`
}
