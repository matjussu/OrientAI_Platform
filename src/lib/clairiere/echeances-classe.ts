import { CLASSES, CLASSES_LYCEE } from "@/lib/comptes/listes"

/**
 * Échéances selon la classe (liste de Matteo, ordre 2026-11-05-1915, points 4 et 8) : Parcoursup pour tous les lycéens,
 * Mon Master pour toutes les autres classes. Même partage que l'offre (paiement.ts, offreDeLaClasse) et que l'écran des
 * offres (Machine.tsx, Matteo 14210). Classe absente ou hors de la liste fermée de l'onboarding (listes.ts) : null, la
 * page reste celle de main, toutes démarches.
 *
 * Mon Master n'a aucune date 2027 dans le code (rappels-dates.ts, inventaire du 05/11 ligne 123) : la page le dit,
 * elle n'en invente aucune.
 */
export type Campagne = "parcoursup" | "monmaster"

const forme = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, "")

/** La classe de la liste fermée, lue telle que le profil l'enregistre (« Licence 2 ») ou sous une forme d'adresse (« licence2 »). */
export function classeConnue(v: string | null | undefined): (typeof CLASSES)[number] | null {
  if (!v) return null
  return CLASSES.find((c) => forme(c) === forme(v)) ?? null
}

export function campagneDe(v: string | null | undefined): Campagne | null {
  const c = classeConnue(v)
  if (!c) return null
  return (CLASSES_LYCEE as readonly string[]).includes(c) ? "parcoursup" : "monmaster"
}
