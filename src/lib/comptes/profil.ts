/**
 * Profil et onboarding (docs/comptes/CONTRACT.md, section 7). Prénom et date de naissance chiffrés ; `majeur_le` en clair pour les règles sans déchiffrer.
 * Refus sous 15 ans : le compte vient d'être créé par le code (l'e-mail passe avant la date), il est supprimé dans la même transaction, sans trace nominative.
 */
import { createHash } from "node:crypto"

import type { PoolClient } from "pg"
import { z } from "zod"

import { jugerNaissance } from "./age"
import { base, transaction } from "./base"
import { chiffrer, cleDuCompte, dechiffrer } from "./chiffre"
import { CLASSES, voiesDe } from "./listes"
import { memoireOuverte, poserInterrupteur, tablesMemoire } from "./memoire"
import { effacerCopiesEleve } from "./copies"
import { oublierChezLeTransport } from "./courriel"
import { etatRelecture, noterRelecture } from "./relecture"
import { sabotage } from "./sabotage"

export type Etape = "naissance" | "classe" | "filiere" | "prenom" | null

export interface LigneProfil {
  naissance_chiffree: string | null
  prenom_chiffre: string | null
  majeur_le: string | null
  classe: string | null
  voie: string | null
  onboarding_fini_le: Date | null
  notifications: boolean
}

export const etapeDe = (p: LigneProfil | null): Etape => {
  if (!p?.naissance_chiffree) return "naissance"
  if (!p.classe) return "classe"
  if (!p.voie) return "filiere"
  return p.onboarding_fini_le ? null : "prenom"
}

export const PatchProfilSchema = z
  .object({
    naissance: z.string().optional(),
    classe: z.enum(CLASSES).optional(),
    voie: z.string().max(60).optional(),
    prenom: z.string().trim().max(40).optional(),
    notifications: z.boolean().optional(),
    relecture: z.boolean().optional(),
    /** L'interrupteur « Claire se souvient de vous » (memoire.ts) : refusé tant que CLAIRIERE_MEMOIRE n'est pas `on`. */
    memoire: z.boolean().optional(),
    fini: z.literal(true).optional(),
  })
  .strict()
export type PatchProfil = z.infer<typeof PatchProfilSchema>

export type ResultatProfil =
  | { ok: true; profil: LigneProfil }
  | { ok: false; statut: 400 | 403 | 409; code: "VALIDATION_ERROR" | "AGE_REFUSE"; message: string; supprime?: boolean }

/**
 * `majeur_le` reste en clair pour les règles sans déchiffrement, mais au jour près c'était la date de naissance, recopiée (naissance + 18 ans). Le 1er du mois suivant ne dit plus que le mois,
 * et ne dit jamais majeur trop tôt. L'exact se lit dans la date chiffrée (`moi.ts`).
 */
export function auMoisSuivant(jour: string): string {
  const d = new Date(`${jour}T00:00:00Z`)
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)).toISOString().slice(0, 10)
}

const hacherCompte = (id: string) => createHash("sha256").update(`compte:${id}`).digest("hex")

/** Supprime le compte et tout ce qui en dépend (clés étrangères en cascade). `effacements` garde le seul hachage, 8 jours (étude du 03/11, 7.4). */
export async function effacerCompte(client: Pick<PoolClient, "query">, compteId: string, email: string): Promise<void> {
  await client.query("INSERT INTO effacements (compte_hache, purger_le) VALUES ($1, now() + interval '8 days') ON CONFLICT (compte_hache) DO NOTHING", [hacherCompte(compteId)])
  if (sabotage("suppression_partielle")) {
    await client.query("DELETE FROM sessions WHERE compte_id = $1", [compteId])
    return
  }
  // `position`, pas `LIKE` : le _ d'une adresse y serait un joker, et le code d'une autre adresse partirait avec.
  // Les copies ne pointent pas vers le compte (clé opaque) : la cascade ne les atteint pas, on les efface ici, dans la même transaction.
  await effacerCopiesEleve(client, compteId)
  await client.query("DELETE FROM codes WHERE position($1 in identifiant) > 0", [email.toLowerCase()])
  await client.query("DELETE FROM envois_codes WHERE cle = $1", [email.toLowerCase()])
  await client.query("DELETE FROM me_prevenir WHERE email = $1", [email.toLowerCase()])
  await client.query("DELETE FROM comptes WHERE id = $1", [compteId])
  oublierChezLeTransport(email)
}

export async function modifierProfil(compteId: string, email: string, p: PatchProfil): Promise<ResultatProfil> {
  return transaction(async (client) => {
    await client.query("INSERT INTO profils (compte_id) VALUES ($1) ON CONFLICT (compte_id) DO NOTHING", [compteId])
    const { rows } = await client.query<LigneProfil>("SELECT * FROM profils WHERE compte_id = $1 FOR UPDATE", [compteId])
    const actuel = rows[0]
    const cle = await cleDuCompte(client, compteId)
    const sets: string[] = []
    const vals: unknown[] = []
    const poser = (colonne: string, valeur: unknown) => {
      vals.push(valeur)
      sets.push(`${colonne} = $${vals.length + 1}`)
    }

    if (p.naissance !== undefined) {
      if (actuel.naissance_chiffree) return { ok: false as const, statut: 409 as const, code: "VALIDATION_ERROR" as const, message: "Date de naissance déjà renseignée." }
      const verdict = jugerNaissance(p.naissance)
      if (!verdict.ok) {
        if (verdict.raison === "trop_jeune") {
          if (!sabotage("refus_sans_suppression")) await effacerCompte(client, compteId, email)
          return { ok: false as const, statut: 403 as const, code: "AGE_REFUSE" as const, message: "Clairière est ouvert à partir de 15 ans.", supprime: !sabotage("refus_sans_suppression") }
        }
        return { ok: false as const, statut: 400 as const, code: "VALIDATION_ERROR" as const, message: "Date de naissance invalide." }
      }
      poser("naissance_chiffree", chiffrer(p.naissance, cle, `naissance:${compteId}`))
      poser("majeur_le", auMoisSuivant(verdict.majeurLe))
    }
    const classe = p.classe ?? actuel.classe
    if (p.classe !== undefined) {
      poser("classe", p.classe)
      // La date de la classe part au moteur (`compte.classe_le`, CONTRAT 3.1 et 4.3) ; colonne de la 0014, absente des bases d'avant elle.
      if (p.classe !== actuel.classe && (await tablesMemoire(client))) sets.push("classe_le = now()")
      // Changer de classe peut rendre la voie invalide : elle se redemande.
      if (actuel.voie && !voiesDe(p.classe).includes(actuel.voie)) poser("voie", null)
    }
    if (p.voie !== undefined) {
      if (!classe || !voiesDe(classe).includes(p.voie)) return { ok: false as const, statut: 400 as const, code: "VALIDATION_ERROR" as const, message: "Voie invalide pour cette classe." }
      poser("voie", p.voie)
    }
    if (p.prenom !== undefined) poser("prenom_chiffre", p.prenom ? (sabotage("profil_en_clair") ? p.prenom : chiffrer(p.prenom, cle, `prenom:${compteId}`)) : null)
    if (p.notifications !== undefined) {
      poser("notifications", p.notifications)
      await client.query("INSERT INTO consentements (compte_id, sujet, version_texte, valeur) VALUES ($1, 'notifications', 'v1', $2)", [compteId, p.notifications])
    }
    if (p.relecture !== undefined) {
      // La case n'est pas montrée à ce compte (âge inconnu, ou mineur sans CLAIRIERE_RELECTURE) : un appel direct ne l'écrit pas non plus.
      if (!(await etatRelecture(compteId, client)).montree && !sabotage("relecture_fermee_ecrite")) return { ok: false as const, statut: 400 as const, code: "VALIDATION_ERROR" as const, message: "Réglage indisponible." }
      await noterRelecture(client, compteId, p.relecture)
      // Décocher efface toutes ses copies, dans la même transaction que le geste (contrat, 12.4).
      if (!p.relecture && !sabotage("decocher_sans_effacer")) await effacerCopiesEleve(client, compteId)
    }
    if (p.memoire !== undefined) {
      if (!memoireOuverte() || !(await tablesMemoire(client))) return { ok: false as const, statut: 400 as const, code: "VALIDATION_ERROR" as const, message: "Réglage indisponible." }
      // Éteindre efface ce que Claire sait et les reprises, dans la même transaction que le geste (QS-2 A, CONTRAT 3.1 bis).
      await poserInterrupteur(client, compteId, p.memoire)
    }
    if (p.fini) {
      const apres = { ...actuel, naissance_chiffree: actuel.naissance_chiffree ?? (p.naissance ? "x" : null), classe, voie: p.voie ?? actuel.voie }
      if (etapeDe(apres) !== "prenom") return { ok: false as const, statut: 400 as const, code: "VALIDATION_ERROR" as const, message: "Onboarding incomplet." }
      sets.push("onboarding_fini_le = now()")
    }
    if (!sets.length) return { ok: true as const, profil: actuel }
    const { rows: maj } = await client.query<LigneProfil>(`UPDATE profils SET ${sets.join(", ")}, modifie_le = now() WHERE compte_id = $1 RETURNING *`, [compteId, ...vals])
    return { ok: true as const, profil: maj[0] }
  })
}

export async function lireProfil(compteId: string): Promise<LigneProfil | null> {
  const { rows } = await base().query<LigneProfil>("SELECT * FROM profils WHERE compte_id = $1", [compteId])
  return rows[0] ?? null
}

export async function prenomDe(compteId: string, chiffre: string | null): Promise<string | null> {
  if (!chiffre) return null
  return dechiffrer(chiffre, await cleDuCompte(base(), compteId), `prenom:${compteId}`)
}

/** Onboarding abandonné : aucune question ne part sans âge connu, et le compte s'efface après 7 jours (supposé, étude v2, section 4). */
export async function nettoyerAbandons(jours = 7, reste: () => boolean = () => true): Promise<number> {
  const { rows } = await base().query<{ id: string; email: string }>(
    `SELECT c.id, c.email FROM comptes c LEFT JOIN profils p ON p.compte_id = c.id
     WHERE c.cree_le < now() - ($1 || ' days')::interval AND (p.compte_id IS NULL OR p.naissance_chiffree IS NULL)`,
    [String(jours)],
  )
  let n = 0
  for (const c of rows) {
    if (!reste()) break
    await transaction((client) => effacerCompte(client, c.id, c.email))
    n++
  }
  return n
}

/**
 * Ce qui avait été effacé le redevient (étude du 03/11, 7.4) : même effacement complet qu'à la demande, adresses et codes compris. Rend le nombre de comptes retirés, 0 en temps normal : un id n'est jamais réattribué.
 * **`effacements` vit dans la base restaurée** : un instantané ne connaît pas les effacements faits après lui, et seul l'export pris avant la restauration les rend (`reinjecterEffacements`, mesuré dans `taches.test.ts`).
 */
export async function rejouerEffacements(): Promise<number> {
  if (sabotage("rejeu_inerte")) return 0
  const { rows } = await base().query<{ id: string; email: string }>(
    `SELECT c.id, c.email FROM comptes c JOIN effacements e ON e.compte_hache = encode(sha256(convert_to('compte:' || c.id, 'UTF8')), 'hex')`,
  )
  for (const c of rows) await transaction((client) => effacerCompte(client, c.id, c.email))
  return rows.length
}

/** Les hachages passés 8 jours : les instantanés en gardent 7 (étude du 03/11, 7.4). */
export async function purgerEffacements(): Promise<void> {
  await base().query("DELETE FROM effacements WHERE purger_le < now()")
}

/** Ce qui ne sert qu'un moment ne reste pas : adresses qui ont demandé un code, IP des limites de Better Auth, codes périmés, plafonds d'hier. Les clés sensibles suivent l'effacement après 12 mois. */
export async function purgerTraces(): Promise<void> {
  await base().query("DELETE FROM codes WHERE expire_le < now() - interval '1 day'")
  await base().query("DELETE FROM envois_codes WHERE fenetre < now() - interval '1 day'")
  await base().query("DELETE FROM limites WHERE dernier_appel < $1", [Date.now() - 86_400_000])
  await base().query("DELETE FROM plafonds_visiteurs WHERE jour < (now() AT TIME ZONE 'Europe/Paris')::date - 1")
  await base().query("DELETE FROM conversations_sensibles WHERE depuis < now() - interval '13 months'")
  // La marque santé de la mémoire (0014), même durée que la marque détresse.
  if (await tablesMemoire(base())) await base().query("DELETE FROM conversations_sante WHERE depuis < current_date - interval '13 months'")
  // Rétention du 05/11 (ordre 2026-11-05-0535) : ces tables n'avaient aucune purge. Durées supposées, sauf les lignes qui ne servent plus à rien, à relire avec l'avis juridique (QUESTIONS-MATTEO, 12).
  await base().query("DELETE FROM sessions WHERE expire_le < now()") // IP et navigateur d'une session morte
  await base().query("DELETE FROM quotas WHERE fenetre < now() - interval '14 days'") // la fenêtre court du samedi au samedi
  await base().query("DELETE FROM couts_jour WHERE jour < (now() AT TIME ZONE 'Europe/Paris')::date - 7") // seul le jour courant est lu
  await base().query("UPDATE tours SET adresse_hachee = NULL WHERE adresse_hachee IS NOT NULL AND etat NOT IN ('reserve', 'lance') AND jour < (now() AT TIME ZONE 'Europe/Paris')::date - 1") // ne sert qu'à rendre le plafond du jour
  await base().query("DELETE FROM tours WHERE cree_le < now() - interval '13 months'")
  await base().query("DELETE FROM pauses WHERE leve_le < now() - interval '13 months'")
  await base().query("DELETE FROM evenements_stripe WHERE recu_le < now() - interval '90 days'")
  await base().query("DELETE FROM me_prevenir WHERE cree_le < now() - interval '12 months'")
  await base().query("DELETE FROM rappels_envoyes WHERE envoye_le < now() - interval '13 months'") // durée supposée, comme `tours` : une fenêtre d'envoi tient en quelques jours
}
