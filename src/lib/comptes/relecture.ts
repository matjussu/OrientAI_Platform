/**
 * La case « Aider à améliorer Claire » (ordre 2026-11-12-1325, lot 0 ; conception `_orientai-ref/recuperation-conversations-2026-11-12`,
 * décisions 2 et 3 de Matteo, messages 15193 à 15200). Une seule règle, lue partout de la même façon :
 * - majeur : cochée d'avance, la dernière ligne de `consentements` au sujet `relecture` fait foi (un refus la décoche) ;
 * - 15-17 ans : vide tant que l'élève ne l'a pas cochée lui-même ;
 * - âge inconnu (inscription pas finie) : non.
 * Le « coché d'avance » n'est pas une ligne écrite : une ligne dit un geste de l'élève, et personne n'a coché à sa place. La version du texte
 * part avec chaque geste.
 *
 * L'âge se lit dans `profils.majeur_le`, arrondi au 1er du mois suivant les 18 ans (`profil.ts`) : il ne dit jamais majeur trop tôt, donc
 * la règle des majeurs ne s'applique jamais avant 18 ans. Pendant ce mois, l'élève reste sous la règle des 15-17 ans : le côté prudent.
 * L'écran lit la valeur rendue par `GET /api/v1/moi`, jamais un âge calculé chez lui.
 */
import type { PoolClient } from "pg"

import { base } from "./base"
import { sabotage } from "./sabotage"

/** Version du texte de la case, écrite avec chaque geste : le texte change, la version change. */
export const VERSION_RELECTURE = "relecture-v1"

/**
 * `CLAIRIERE_RELECTURE=on` ouvre la case aux 15-17 ans (et, aux lots suivants, le bit du billet et la réception des copies). Absente ou
 * autre valeur : les mineurs gardent « Vos questions ne sont jamais relues », vrai tant que rien n'est copié, et rien n'est gardé.
 * Le choix d'un majeur s'enregistre dans les deux cas : il ne déclenche rien tant que la variable n'est pas posée.
 */
export const relectureOuverte = () => process.env.CLAIRIERE_RELECTURE === "on"

const SQL_ETAT = `
  SELECT p.majeur_le IS NOT NULL AS age_connu, p.majeur_le IS NOT NULL AND p.majeur_le <= (now() AT TIME ZONE 'Europe/Paris')::date AS majeur,
    (SELECT c.valeur FROM consentements c WHERE c.compte_id = p.compte_id AND c.sujet = 'relecture' ORDER BY c.id DESC LIMIT 1) AS geste
  FROM profils p WHERE p.compte_id = $1`

export interface EtatRelecture {
  /** La case vaut oui maintenant. */
  relecture: boolean
  /** La case est montrée à ce compte : majeur, ou mineur quand `CLAIRIERE_RELECTURE` est posée. Sinon l'écran dit « jamais relues ». */
  montree: boolean
}

/**
 * La case telle qu'elle vaut maintenant pour ce compte. Pas de profil ou âge inconnu : non, et pas montrée. Un mineur dont la case n'est pas
 * montrée vaut non même s'il a une ligne : elle n'a pu venir que d'un appel direct, refusé par `modifierProfil`, ou d'avant une fermeture.
 */
export async function etatRelecture(compteId: string, client: Pick<PoolClient, "query"> = base()): Promise<EtatRelecture> {
  const { rows } = await client.query<{ age_connu: boolean; majeur: boolean; geste: boolean | null }>(SQL_ETAT, [compteId])
  const l = rows[0]
  if (!l?.age_connu) return { relecture: false, montree: false }
  const montree = l.majeur || relectureOuverte()
  return { relecture: montree && (l.geste ?? (l.majeur || sabotage("relecture_mineur_cochee"))), montree }
}

/** Écrit le geste de l'élève. Appelée dans la transaction du profil : l'effacement des copies (lot 3) rejoindra cette transaction. */
export async function noterRelecture(client: Pick<PoolClient, "query">, compteId: string, valeur: boolean): Promise<void> {
  await client.query("INSERT INTO consentements (compte_id, sujet, version_texte, valeur) VALUES ($1, 'relecture', $2, $3)", [compteId, VERSION_RELECTURE, valeur])
}
