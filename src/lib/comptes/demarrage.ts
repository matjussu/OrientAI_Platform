/**
 * La case au paiement (ordre 2026-11-09-1455, pièce B). Texte arrêté par Matteo (14837 à 14841), une seule case, jamais cochée d'avance :
 * « J'accepte les conditions de vente et je veux que mon abonnement prenne effet dès maintenant. » (« mon accès » pour un pack). La ligne
 * de dessous a été retirée (Matteo 14892). Elle porte la demande expresse de L221-25 al. 1 ; l'information de L221-5 9° (la part
 * utilisée reste due) est dans les conditions de vente, section 6.
 */
import { base } from "./base"

/** Version du texte, écrite avec chaque coche : le texte change, la version change. */
export const VERSION_CASE = "case-demarrage-v1"

/**
 * Le bloc discret de la case, en fin du remerciement de l'élève et de la lettre au parent (Matteo 14892, 14894, 14896) : la confirmation
 * de la demande, date et heure (L221-13 al. 2, support durable), puis « Vous pouvez l'annuler pendant 14 jours [où]. ». L'e-mail le met en
 * petit et en gris ; la phrase sur la part utilisée est retirée (14892), l'information reste dans les conditions de vente, section 6.
 */
export const blocDemarrage = (sujet: string, d: { date: string; heure: string }, ou: string) =>
  `Vous avez accepté les conditions de vente et demandé que ${sujet} prenne effet dès maintenant, le ${d.date} à ${d.heure} (heure de Paris). Vous pouvez l'annuler pendant 14 jours ${ou}.`

const PARIS = "Europe/Paris"
export const dateEtHeure = (le: Date) => ({
  date: new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: PARIS }).format(le),
  heure: new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: PARIS }).format(le),
})

/**
 * Reporte la case sur le droit ouvert par cette session : la dernière ligne écrite avant le paiement fait foi (cochée puis décochée,
 * c'est non). Rend la date de la demande, ou null. Rejouable : n'écrit que si le droit n'a pas encore de date.
 */
export async function reporterDemarrage(sessionId: string): Promise<Date | null> {
  const { rows } = await base().query<{ demarrage_immediat_le: Date | null }>(
    `UPDATE droits d SET demarrage_immediat_le = COALESCE(d.demarrage_immediat_le, (
       SELECT CASE WHEN c.valeur THEN c.donne_le END FROM consentements c
       WHERE c.reference = $1 AND c.sujet = 'demarrage_immediat' AND c.donne_le <= d.debut_le ORDER BY c.id DESC LIMIT 1))
     WHERE d.cle_idempotence = $2 RETURNING d.demarrage_immediat_le`,
    [sessionId, `session:${sessionId}`],
  )
  return rows[0]?.demarrage_immediat_le ?? null
}

/** La confirmation du contrat est jointe (pièce C, L221-13) : dite dans le même bloc discret, en dernier. */
export const PHRASE_CONDITIONS_JOINTES = "Vos conditions de vente, avec le formulaire de rétractation, sont jointes à cet e-mail."
