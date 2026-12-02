/**
 * Dates de la refonte Clairière : module unique lu par la frise « Vos dates » de l'accueil (lot 1)
 * et par Échéances (lot 3).
 *
 * SOURCE : calendrier officiel Parcoursup 2026-2027 (calendrier-parcoursup-2027-805_1.pdf,
 * parcoursup.gouv.fr, relu le 04/11/2026, ordre 2026-11-04-1605). Les jalons de l'accueil viennent de
 * l'écran 1.1 par scripts/refonte-clairiere/donnees.mjs, jamais retapés : une date se corrige dans
 * l'atelier, puis se régénère.
 * Les étapes d'Échéances s'ajoutent au lot 3.
 */
import donnees from "./donnees-atelier.json"
import { JALONS_MONMASTER_REPORTES } from "./monmaster-2026"
import type { RendezVous } from "./rendez-vous"

export interface DateClairiere {
  /** Jour, AAAA-MM-JJ. */
  date: string
  /** Libellé affiché tel que dans l'atelier (« 18 janv. », « 1er avril »). */
  libelle: string
  quoi: string
  /** « monmaster » : dates de 2026 reportées sur 2027, non officielles (monmaster-2026.ts). */
  demarche: "parcoursup" | "monmaster" | "rendez-vous"
}

export const JALONS_ACCUEIL: readonly DateClairiere[] = donnees.jalons as DateClairiere[]

/**
 * Jour fictif des écrans 1.1 à 1.5 et 1.7 : ils montrent le 18 janvier comme prochaine date. Choisi
 * par calcul (retour de Jarvis du 15/10 17h01) : aucune date ne tombe en janvier avant le 18
 * (grep des générateurs de l'atelier, 15/10, date corrigée le 04/11 : « 18 janv. » est la seule date
 * de janvier), donc tout jour jusqu'au 18/01/2027 donne la même frise ; on prend le 15. Le 10/02/2027 sert à 1.6, Échéances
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
 * Durée d'un rendez-vous qui n'en a pas d'enregistrée : 20 minutes, la visio de l'équipe (rendez-vous.ts, Matteo 12674).
 */
export const DUREE_RDV_DEFAUT_MIN = 20

/**
 * Fin d'un rendez-vous, heure locale : son début (`debut`, sinon `date` et `heure`) plus sa durée. null si l'heure ne se
 * lit pas : le rendez-vous reste alors affiché jusqu'à la fin de son jour, comme avant la décision D2.
 */
export function finRendezVous(rdv: RendezVous): Date | null {
  const d = rdv.debut?.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{1,2}):(\d{2})/)
  const h = d ? null : rdv.heure?.trim().match(/^(\d{1,2})\s*[h:]\s*(\d{2})$/)
  const [a, mo, j] = d ? [d[1], d[2], d[3]].map(Number) : rdv.date.split("-").map(Number)
  const heure = d ? [Number(d[4]), Number(d[5])] : h ? [Number(h[1]), Number(h[2])] : null
  if (!heure || !a || !mo || !j) return null
  const duree = typeof rdv.duree === "number" && rdv.duree > 0 ? rdv.duree : DUREE_RDV_DEFAUT_MIN
  return new Date(a, mo - 1, j, heure[0], heure[1] + duree)
}

/**
 * Le rendez-vous est encore devant l'élève (décision D2, Matteo 15138 : retiré de l'accueil à sa fin, plus à minuit).
 * Sans heure lisible, il compte jusqu'à la fin de son jour.
 */
export function rendezVousAVenir(rdv: RendezVous, maintenant: Date): boolean {
  const fin = finRendezVous(rdv)
  return fin ? maintenant.getTime() < fin.getTime() : rdv.date >= jourIso(maintenant)
}

/**
 * Les n prochaines dates à partir d'aujourd'hui inclus, rendez-vous à venir compris (écran 1.6 :
 * il devient la date proche). Un rendez-vous le jour d'une date Parcoursup passe devant elle (décision D1, Matteo
 * 15138) : il a une heure précise, c'est lui qu'on rate. `aujourdhui` porte l'heure : un rendez-vous fini n'est plus
 * rendu (D2).
 */
/**
 * Les jalons d'une frise (regle-classe.ts, `frise`) : Parcoursup, ceux de l'atelier ; Mon Master, les dates de 2026 reportées
 * sur 2027 (ordre 2026-12-02-0910, C1, Matteo 16267). Seul chemin des dates reportées vers un écran (fuites-monmaster.test.ts).
 */
export const jalonsDe = (frise: "parcoursup" | "monmaster"): readonly DateClairiere[] => (frise === "monmaster" ? JALONS_MONMASTER_REPORTES : JALONS_ACCUEIL)

export function prochainesDates(aujourdhui: Date, n = 4, rdv?: RendezVous | null, jalons: readonly DateClairiere[] = JALONS_ACCUEIL): DateClairiere[] {
  const jour = jourIso(aujourdhui)
  const toutes: DateClairiere[] = [...jalons]
  if (rdv && rendezVousAVenir(rdv, aujourdhui)) toutes.push({ date: rdv.date, libelle: rdv.libelle, quoi: rdv.quoi, demarche: "rendez-vous" })
  const rang = (d: DateClairiere) => (d.demarche === "rendez-vous" ? 0 : 1)
  return toutes
    .filter((d) => d.date >= jour)
    .sort((a, b) => a.date.localeCompare(b.date) || rang(a) - rang(b))
    .slice(0, n)
}

/** « 18 janv. : ouverture des vœux » (carte « Prochaine date » du téléphone, écran 1.1). */
export function phraseDate(d: DateClairiere): string {
  return `${d.libelle} : ${d.quoi.charAt(0).toLowerCase()}${d.quoi.slice(1)}`
}
