/** Effacement après 12 mois sans connexion, e-mail 30 jours avant (décision du 03/11). Une connexion remet le compteur à zéro : `lireMoi` met à jour `derniere_activite`. */
import { base, transaction } from "./base"
import { envoyerCourriel } from "./courriel"
import { courrielAvantEffacement } from "./gabarits"
import { effacerCompte } from "./profil"

export async function effacerInactifs(): Promise<{ prevenus: number; effaces: number }> {
  const { rows: aPrevenir } = await base().query<{ id: string; email: string; le: string }>(
    `SELECT c.id, c.email, to_char(p.derniere_activite + interval '12 months', 'DD/MM/YYYY') AS le FROM profils p JOIN comptes c ON c.id = p.compte_id
     WHERE p.derniere_activite < now() - interval '11 months' AND p.avis_effacement_le IS NULL`,
  )
  let prevenus = 0
  for (const c of aPrevenir) {
    await envoyerCourriel(courrielAvantEffacement(c.email, c.le))
    await base().query("UPDATE profils SET avis_effacement_le = now() WHERE compte_id = $1", [c.id])
    prevenus++
  }
  const { rows: aEffacer } = await base().query<{ id: string; email: string }>(
    `SELECT c.id, c.email FROM profils p JOIN comptes c ON c.id = p.compte_id
     WHERE p.derniere_activite < now() - interval '12 months' AND p.avis_effacement_le IS NOT NULL AND p.avis_effacement_le < now() - interval '25 days'`,
  )
  for (const c of aEffacer) await transaction((client) => effacerCompte(client, c.id, c.email))
  return { prevenus, effaces: aEffacer.length }
}
