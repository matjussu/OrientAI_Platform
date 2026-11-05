/** Effacement après 12 mois sans connexion, e-mail 30 jours avant (décision du 03/11). Une connexion remet le compteur à zéro : `lireMoi` met à jour `derniere_activite`. */
import { base, transaction } from "./base"
import { envoyerCourriel } from "./courriel"
import { courrielAvantEffacement } from "./gabarits"
import { effacerCompte } from "./profil"

/** Une adresse qui échoue ne bloque ni les autres ni les effacements dus : elle n'est pas marquée, et se retente le lendemain (`echecs`). `reste` : la tâche a une échéance, le reliquat attend le lendemain. */
export async function effacerInactifs(reste: () => boolean = () => true): Promise<{ prevenus: number; effaces: number; echecs: number }> {
  const { rows: aPrevenir } = await base().query<{ id: string; email: string; le: string }>(
    `SELECT c.id, c.email, to_char(p.derniere_activite + interval '12 months', 'DD/MM/YYYY') AS le FROM profils p JOIN comptes c ON c.id = p.compte_id
     WHERE p.derniere_activite < now() - interval '11 months' AND p.avis_effacement_le IS NULL`,
  )
  let prevenus = 0
  let echecs = 0
  for (const c of aPrevenir) {
    if (!reste()) break
    try {
      await envoyerCourriel(courrielAvantEffacement(c.email, c.le))
    } catch (e) {
      console.error(JSON.stringify({ level: "error", tache: "avant_effacement", erreur: (e as Error).message.slice(0, 160) }))
      echecs++
      continue
    }
    await base().query("UPDATE profils SET avis_effacement_le = now() WHERE compte_id = $1", [c.id])
    prevenus++
  }
  const { rows: aEffacer } = await base().query<{ id: string; email: string }>(
    `SELECT c.id, c.email FROM profils p JOIN comptes c ON c.id = p.compte_id
     WHERE p.derniere_activite < now() - interval '12 months' AND p.avis_effacement_le IS NOT NULL AND p.avis_effacement_le < now() - interval '25 days'`,
  )
  let effaces = 0
  for (const c of aEffacer) {
    if (!reste()) break
    await transaction((client) => effacerCompte(client, c.id, c.email))
    effaces++
  }
  return { prevenus, effaces, echecs }
}
