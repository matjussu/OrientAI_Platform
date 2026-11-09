/**
 * La case au paiement (ordre 2026-11-09-1455, pièce B). Texte arrêté par Matteo (14837 à 14841), une seule case, jamais cochée d'avance :
 * « J'accepte les conditions de vente et je veux que mon abonnement prenne effet dès maintenant. » (« mon accès » pour un pack), et dessous
 * « Une demande de remboursement sous 14 jours est possible. ». Elle porte la demande expresse de L221-25 al. 1 ; l'information de
 * L221-5 9° (la part utilisée reste due) est dans les conditions de vente, section 6.
 */
import { base } from "./base"

/** Version du texte, écrite avec chaque coche : le texte change, la version change. */
export const VERSION_CASE = "case-demarrage-v1"

/** Les lignes de confirmation (L221-13 : sur support durable), dans le remerciement de l'élève et la lettre au parent. */
export const lignesDemarrage = (sujet: string, d: { date: string; heure: string }, ou: string) => [
  `Vous avez accepté les conditions de vente et demandé que ${sujet} prenne effet dès maintenant, le ${d.date} à ${d.heure} (heure de Paris).`,
  `Vous pouvez encore y renoncer pendant 14 jours, ${ou} : la part déjà utilisée reste alors due, le reste vous est remboursé.`,
]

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
