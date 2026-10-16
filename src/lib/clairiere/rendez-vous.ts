/**
 * Rendez-vous enregistré sur l'appareil (refonte Clairière). Posé au lot 0 pour que l'accueil
 * (écran 1.6, lot 1) et la page Rendez-vous (lot 3) partagent le même type et la même clé.
 *
 * SOURCE PROVISOIRE : version équipe seulement (visio de 20 minutes avec Ella ou Matteo, Matteo 12674) ;
 * l'outil d'agenda réel est à choisir (options : _orientai-ref/clairiere-lot3-3c). Écrit par la page Rendez-vous
 * (sous-lot 3c) ; les champs facultatifs ajoutés au 3c (annoncés à Jarvis) ne changent rien aux champs lus par 1.6.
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
  /** Début, date et heure locales AAAA-MM-JJTHH:MM (sous-lot 3c). */
  debut?: string
  /** Durée en minutes (20 pour l'équipe). */
  duree?: number
  /** Résumé transmis, ou null si l'élève n'a rien transmis. */
  resume?: string | null
  /** Titre de la conversation résumée. */
  conversation?: string | null
  /** Identifiant de la réservation chez l'outil d'agenda (adaptateur de creneaux.ts). */
  reservation?: string
}

export function ecrireRendezVous(rdv: RendezVous | null): void {
  try {
    if (rdv) localStorage.setItem(CLE_RENDEZ_VOUS, JSON.stringify(rdv))
    else localStorage.removeItem(CLE_RENDEZ_VOUS)
    // Les lecteurs du même onglet (accueil, page Rendez-vous) suivent l'événement storage.
    window.dispatchEvent(new StorageEvent("storage", { key: CLE_RENDEZ_VOUS }))
  } catch {
    // stockage bloqué : le rendez-vous vit le temps de la visite (la page garde son état)
  }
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
