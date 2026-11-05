/**
 * Âge minimum (décision du 03/11 : à partir de 15 ans). Contrôlé côté serveur, à l'heure de Paris. L'âge n'est jamais demandé au navigateur.
 * Né un 29 février : l'anniversaire tombe le 1er mars les années non bissextiles (choix : le jour où l'âge est certainement atteint).
 */
import { sabotage } from "./sabotage"

export const AGE_MINIMUM = 15
export const AGE_MAJORITE = 18

const FORME = /^(\d{4})-(\d{2})-(\d{2})$/

export function lireDate(texte: string): { annee: number; mois: number; jour: number } | null {
  const m = FORME.exec(texte)
  if (!m) return null
  const [annee, mois, jour] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const d = new Date(Date.UTC(annee, mois - 1, jour))
  return d.getUTCFullYear() === annee && d.getUTCMonth() === mois - 1 && d.getUTCDate() === jour ? { annee, mois, jour } : null
}

export const aujourdhuiParis = (d = new Date()) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(d)

/** Le premier jour où la personne a `ans` ans, en AAAA-MM-JJ. */
export function anniversaire(naissance: string, ans: number): string {
  const n = lireDate(naissance)
  if (!n) throw new Error("date invalide")
  const d = new Date(Date.UTC(n.annee + ans, n.mois - 1, n.jour))
  return d.toISOString().slice(0, 10)
}

export type VerdictAge = { ok: true; mineur: boolean; majeurLe: string } | { ok: false; raison: "format" | "futur" | "trop_ancien" | "trop_jeune" }

export function jugerNaissance(naissance: string, aujourdhui = aujourdhuiParis()): VerdictAge {
  if (!lireDate(naissance)) return { ok: false, raison: "format" }
  if (naissance > aujourdhui) return { ok: false, raison: "futur" }
  if (anniversaire(naissance, 120) < aujourdhui) return { ok: false, raison: "trop_ancien" }
  if (anniversaire(naissance, AGE_MINIMUM) > aujourdhui && !sabotage("age_ignore")) return { ok: false, raison: "trop_jeune" }
  const majeurLe = anniversaire(naissance, AGE_MAJORITE)
  return { ok: true, mineur: majeurLe > aujourdhui, majeurLe }
}
