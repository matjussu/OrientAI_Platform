/**
 * Ce que la réponse de Claire dit de la mémoire (CONTRAT v1.8, 5.3 ; PLAN-SITE v4, 7 ; textes : TEXTES-ELEVE-SITE 1). `done.memoire` ne sert
 * qu'à l'écran : il porte les seules valeurs du profil qui sortent du serveur (`propositions[].valeur` et `avant`, pour écrire « Lyon devient
 * Bordeaux »). Il n'est jamais rangé : ni dans `orientai_history_v2`, ni dans la conversation gardée sur le serveur (S1, vecteur M-PR15).
 * `sansMemoire` est la seule fonction qui le retire, appliquée par le schéma de `done` à l'écriture comme à la relecture (reponse.ts).
 */
import { z } from "zod"

import { libelleValeur, RUBRIQUES, type ChampMemoire } from "@/lib/comptes/memoire-libelles"
import { sabotage } from "@/lib/comptes/sabotage"

const Valeur = z.union([z.string(), z.number(), z.boolean(), z.record(z.string(), z.string()), z.array(z.unknown())]).nullable()

export const PropositionSchema = z.object({
  n: z.number().int().min(1).max(3),
  champ: z.string(),
  type: z.enum(["modif", "retrait"]),
  valeur: Valeur,
  lies: z.object({ code_insee: z.string() }).optional(),
  avant: Valeur.optional(),
})
export type Proposition = z.infer<typeof PropositionSchema>

export const DoneMemoireSchema = z.object({
  a_change: z.boolean().default(false),
  liste_ajouts: z.array(z.string()).max(3).default([]),
  liste_retraits: z.array(z.string()).max(3).default([]),
  propositions: z.array(PropositionSchema).max(3).default([]),
})
export type DoneMemoire = z.infer<typeof DoneMemoireSchema>

/** `done` sans `memoire`, avant de ranger le message (S1). Levier `memoire_dans_historique` : il reste. */
export function sansMemoire<T extends Record<string, unknown>>(done: T): T {
  if (!("memoire" in done) || sabotage("memoire_dans_historique")) return done
  const x = { ...done }
  delete x.memoire
  return x
}

/** Lit `done.memoire` sans jamais faire échouer la réponse : illisible, rien sous la réponse. */
export function lireMemoireDuTour(done: unknown): DoneMemoire | null {
  const brut = (done as { memoire?: unknown } | null)?.memoire
  if (!brut) return null
  const lu = DoneMemoireSchema.safeParse(brut)
  return lu.success ? lu.data : null
}

const affiche = (champ: string, v: unknown): string => {
  if (v === null || v === undefined) return ""
  if (Array.isArray(v)) return v.map((x) => affiche(champ, x)).join(", ")
  if (typeof v === "object") {
    const o = v as Record<string, string>
    return o.commune ?? o.region ?? (o.departement ? `département ${o.departement}` : "")
  }
  return libelleValeur(champ as ChampMemoire, v)
}
/**
 * La question d'une proposition (TEXTES-ELEVE-SITE 1, réécrits au ton d'entreprise : ordre 2026-11-15-1330, Matteo 15470) :
 * « Remplacer {avant} par {valeur} dans votre profil ? », « Retirer « {valeur} » de votre profil ? », ou, pour une case entière,
 * « Retirer « {avant} » de votre profil ? » (sans valeur lisible : « Retirer {Rubrique} de votre profil ? »). Valeurs par la table `libelles` des vecteurs.
 */
export function texteProposition(p: Proposition): string {
  if (p.type === "modif") return `Remplacer ${affiche(p.champ, p.avant)} par ${affiche(p.champ, p.valeur)} dans votre profil ?`
  if (p.valeur !== null) return `Retirer « ${affiche(p.champ, p.valeur)} » de votre profil ?`
  // Case entière (Jarvis, 15/11) : sur le modèle de l'élément, « Retirer « Lyon » de votre profil ? » ; sans valeur lisible, la rubrique en
  // libellé complet, avec la majuscule de la table : « Retirer Ville de votre profil ? ».
  const avant = affiche(p.champ, p.avant)
  return avant ? `Retirer « ${avant} » de votre profil ?` : `Retirer ${RUBRIQUES[p.champ as ChampMemoire] ?? p.champ} de votre profil ?`
}

export const ANNEE: ReadonlySet<string> = new Set(["niveau_actuel", "statut"])
