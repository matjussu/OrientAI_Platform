/**
 * Rendez-vous enregistré sur l'appareil (refonte Clairière). Posé au lot 0 pour que l'accueil
 * (écran 1.6, lot 1) et la page Rendez-vous (lot 3) partagent le même type et la même clé.
 *
 * SOURCE PROVISOIRE : version équipe seulement (visio de 20 minutes avec Ella ou Matteo, Matteo 12674) ;
 * l'outil d'agenda réel est à choisir au lot 3. Rien n'écrit encore cette clé.
 */
export const CLE_RENDEZ_VOUS = "clairiere_rendez_vous_v1"

export interface RendezVous {
  /** Jour, AAAA-MM-JJ. */
  date: string
  /** Libellé court affiché dans « Vos dates » (« 18 févr. »). */
  libelle: string
  /** Ligne sous la date (« Échange en visio »). */
  quoi: string
  heure: string
  avec: "Ella" | "Matteo"
}

export function lireRendezVous(): RendezVous | null {
  try {
    const brut = localStorage.getItem(CLE_RENDEZ_VOUS)
    if (!brut) return null
    const v = JSON.parse(brut) as Partial<RendezVous>
    if (typeof v.date !== "string" || typeof v.libelle !== "string" || typeof v.quoi !== "string") return null
    return v as RendezVous
  } catch {
    return null
  }
}
