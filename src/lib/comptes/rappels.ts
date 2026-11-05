/**
 * Envoi des rappels de dates, une étape de la tâche quotidienne, et leur désinscription. La liste est dans `rappels-dates.ts`.
 *
 * - `CLAIRIERE_RAPPELS=on` ouvre l'envoi et retire « bientôt » des offres, ensemble : la promesse tient exactement quand la fonction tourne. Absente ou autre valeur : rien ne part, jusqu'au test de Matteo.
 * - Opt-in : seule la case `profils.notifications`, relue au moment de réserver l'envoi.
 * - Une seule fois : la clé primaire de `rappels_envoyes`, écrite avant l'envoi. Un envoi qui échoue rend sa ligne et se retente le lendemain. Une coupure entre les deux perd ce rappel plutôt que de le doubler.
 * - Aucun contenu de conversation, structurel : `courrielRappel` ne reçoit que l'adresse, un rappel de la liste et le lien. Rien ici ne lit `conversations`, ni le prénom.
 */
import { createHmac, timingSafeEqual } from "node:crypto"

import { alerterMatteo } from "./alertes"
import { base, transaction } from "./base"
import { enProduction, envoyerCourriel } from "./courriel"
import { courrielRappel } from "./gabarits"
import { classesAvecRappels, rappelDuJour, resteUnRappel, type RappelDate } from "./rappels-dates"
import { reglages } from "./reglages"
import { sabotage } from "./sabotage"

export const rappelsActifs = () => process.env.CLAIRIERE_RAPPELS === "on"

const JOUR_ISO = /^\d{4}-\d{2}-\d{2}$/

/** Le jour à Paris. `CLAIRIERE_RAPPELS_JOUR` sert au test de Matteo, hors production seulement : aucune fenêtre n'est ouverte avant le 18/01/2027. */
export function jourDesRappels(maintenant: () => number = Date.now): string {
  const force = process.env.CLAIRIERE_RAPPELS_JOUR
  if (force && JOUR_ISO.test(force) && !enProduction()) return force
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(maintenant())
}

export const rappelsPromis = (maintenant: () => number = Date.now) => rappelsActifs() && resteUnRappel(jourDesRappels(maintenant))

function signature(compteId: string): string {
  const secret = process.env.CLAIRIERE_SUJET_SECRET
  if (!secret) throw new Error("CLAIRIERE_SUJET_SECRET absente")
  return createHmac("sha256", secret).update(`desinscription:${compteId}`).digest("base64url")
}

/** Sans date d'expiration : un lien de désinscription doit marcher dans un vieil e-mail. Il ne permet rien d'autre. */
export function lienDesinscription(compteId: string): string {
  const site = process.env.BETTER_AUTH_URL
  if (!site) throw new Error("BETTER_AUTH_URL absente")
  return `${site}/api/v1/rappels/desinscription?c=${encodeURIComponent(compteId)}&s=${signature(compteId)}`
}

export function desinscriptionValide(compteId: string | undefined, sig: string | undefined): boolean {
  if (sabotage("desinscription_sans_signature")) return Boolean(compteId)
  if (!compteId || !sig) return false
  const attendu = Buffer.from(signature(compteId))
  const recu = Buffer.from(sig)
  return attendu.length === recu.length && timingSafeEqual(attendu, recu)
}

/** Idempotent : un second clic ne change rien et n'écrit pas de second consentement. Un compte effacé : rien à faire, même réponse. */
export async function desinscrire(compteId: string): Promise<void> {
  await transaction(async (client) => {
    const { rowCount } = await client.query("UPDATE profils SET notifications = false, modifie_le = now() WHERE compte_id = $1 AND notifications", [compteId])
    if (rowCount) await client.query("INSERT INTO consentements (compte_id, sujet, version_texte, valeur) VALUES ($1, 'notifications', 'lien-e-mail-v1', false)", [compteId])
  })
}

/**
 * Réserve l'envoi puis envoie. L'écriture conditionnelle fait foi, pas la lecture de la liste : un second passage, une désinscription ou un effacement arrivés entre-temps ne laissent rien partir.
 * `deja` : réservé par un autre passage, case décochée ou compte parti.
 */
export async function envoyerRappelA(rappel: RappelDate, compte: { id: string; email: string }): Promise<"envoye" | "deja" | "echec"> {
  const lien = lienDesinscription(compte.id)
  if (!sabotage("rappel_deux_fois")) {
    const { rowCount } = await base().query(
      `INSERT INTO rappels_envoyes (compte_id, rappel) SELECT compte_id, $2 FROM profils WHERE compte_id = $1 ${sabotage("rappel_sans_case") ? "" : "AND notifications"} ON CONFLICT DO NOTHING`,
      [compte.id, rappel.id],
    )
    if (!rowCount) return "deja"
  }
  try {
    await envoyerCourriel(courrielRappel(compte.email, rappel, lien))
    return "envoye"
  } catch (e) {
    console.error(JSON.stringify({ level: "error", tache: "rappels", erreur: (e as Error).message.slice(0, 160) }))
    await base().query("DELETE FROM rappels_envoyes WHERE compte_id = $1 AND rappel = $2", [compte.id, rappel.id])
    return "echec"
  }
}

export type BilanRappels = { actif: boolean; rappel: string | null; envoyes: number; echecs: number; restants: number }

/**
 * Le plafond laisse de la place aux codes de connexion : l'offre gratuite de Brevo donne 300 e-mails par jour, tous genres confondus (page des prix, lue le 05/11). Un rappel de masse qui l'épuise empêcherait les élèves de se connecter. Le reste part le lendemain, dans la fenêtre, et Matteo est prévenu.
 */
export async function envoyerRappels(maintenant: () => number = Date.now, reste: () => boolean = () => true): Promise<BilanRappels> {
  const bilan: BilanRappels = { actif: rappelsActifs(), rappel: null, envoyes: 0, echecs: 0, restants: 0 }
  if (!bilan.actif) return bilan
  const rappel = rappelDuJour(jourDesRappels(maintenant))
  if (!rappel) return bilan
  bilan.rappel = rappel.id
  const { rows } = await base().query<{ id: string; email: string }>(
    `SELECT c.id, c.email FROM profils p JOIN comptes c ON c.id = p.compte_id
     WHERE p.onboarding_fini_le IS NOT NULL
       ${sabotage("rappel_sans_case") ? "" : "AND p.notifications"}
       AND ${sabotage("rappel_toute_classe") ? "$2::text[] IS NOT NULL" : "p.classe = ANY($2)"}
       AND ${sabotage("rappel_deux_fois") ? "$1::text IS NOT NULL" : "NOT EXISTS (SELECT 1 FROM rappels_envoyes e WHERE e.compte_id = c.id AND e.rappel = $1)"}
     ORDER BY c.cree_le, c.id`,
    [rappel.id, classesAvecRappels()],
  )
  const plafond = reglages().rappelsParJour
  let tentes = 0
  for (const compte of rows) {
    if (bilan.envoyes + bilan.echecs >= plafond || !reste()) break
    tentes++
    const r = await envoyerRappelA(rappel, compte)
    if (r === "envoye") bilan.envoyes++
    if (r === "echec") bilan.echecs++
  }
  bilan.restants = rows.length - tentes
  if (bilan.restants > 0) await alerterMatteo("rappels-reportes", `Rappel ${rappel.id} : ${bilan.restants} compte(s) reportés au lendemain, dernier jour d'envoi le ${rappel.jusquau}. Plafond CLAIRIERE_RAPPELS_PAR_JOUR : ${plafond}.`)
  return bilan
}
