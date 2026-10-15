"use client"

import type { ReactNode } from "react"

/**
 * Ligne de panne sous la question (atelier : 4.2 Pan-2-connexion-perdue, 4.3 Pan-3-claire-indisponible, 4.4
 * Pan-4-reponse-arretee ; README de l'atelier, Pannes) : jamais de rouge ni de message technique, une phrase calme, une
 * seule action. Balisage et tracés recopiés par scripts/refonte-clairiere/vers-jsx.mjs. Elle remplace l'encadré rouge
 * de fb1ca08 (home-chat.tsx, Conversation.tsx), qui montrait le message brut et l'identifiant technique.
 *
 * `vide` (réponse vide, trame REPONSE_VIDE ou `done` sans texte) n'a pas d'écran : il prend la ligne de 4.3, le tour n'a
 * rien rendu côté Claire.
 */
export type GenrePanne = "reseau" | "indisponible" | "arretee" | "vide"

const trace = (enfants: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {enfants}
  </svg>
)

const RESEAU = trace(
  <>
    <path d="M12 20h.01" />
    <path d="M8.5 16.43a5 5 0 0 1 7 0" />
    <path d="M5 12.86a10 10 0 0 1 5.17-2.69" />
    <path d="M19 12.86a10 10 0 0 0-2-1.54" />
    <path d="M2 8.82a15 15 0 0 1 4.18-2.65" />
    <path d="M22 8.82a15 15 0 0 0-11.29-3.76" />
    <path d="M2 2l20 20" />
  </>,
)
const HORLOGE = trace(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </>,
)
const ARRET = trace(<rect x="6" y="6" width="12" height="12" rx="2" />)
export const IcoReessayer = () =>
  trace(
    <>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </>,
  )

const TEXTES: Record<GenrePanne, { icone: ReactNode; phrase: string; bouton: string }> = {
  reseau: { icone: RESEAU, phrase: "Connexion perdue. Vérifiez votre connexion : votre question est sauvegardée.", bouton: "Réessayer" },
  indisponible: { icone: HORLOGE, phrase: "Claire ne répond pas pour le moment. Réessayez dans un instant.", bouton: "Réessayer" },
  vide: { icone: HORLOGE, phrase: "Claire ne répond pas pour le moment. Réessayez dans un instant.", bouton: "Réessayer" },
  arretee: { icone: ARRET, phrase: "Vous avez arrêté la réponse.", bouton: "Relancer" },
}

/** Ligne `.panne` dans le fil ; `onReessayer` rejoue la même question. */
export function LignePanne({ genre, onReessayer }: { genre: GenrePanne; onReessayer: () => void }) {
  const t = TEXTES[genre]
  return (
    <div className="panne" role="status">
      <p className="panne-txt">
        {t.icone}
        <span>{t.phrase}</span>
      </p>
      <button className="btn-reessayer" type="button" onClick={onReessayer}>
        <IcoReessayer />
        {t.bouton}
      </button>
    </div>
  )
}

/** Ligne `.panne` seule (sans bouton) : échec d'envoi d'un signalement dans la fenêtre Signaler (Q11, Matteo 12697). */
export function PhrasePanne({ children }: { children: ReactNode }) {
  return (
    <div className="panne" role="alert">
      <p className="panne-txt">
        {HORLOGE}
        <span>{children}</span>
      </p>
    </div>
  )
}
