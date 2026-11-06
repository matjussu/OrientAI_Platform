"use client"

import "@/styles/clairiere/accueil-recent.css"

import { createContext, type ReactNode, useContext } from "react"

import { useDroits } from "@/contexts/droits-context"
import type { Moi } from "@/lib/parcours/api"

import { LISIERE_DROITE, LISIERE_GAUCHE } from "./scene.gen"

/**
 * Accueil au style récent, ordre 2026-11-05-1950 : la structure de main ne change pas (Accueil.tsx), seuls l'habillage,
 * les motifs et le mouvement. Ce module porte les pièces nouvelles : les lisières du bloc du haut, la feuille des
 * jalons et la carte « Vos dates » d'un visiteur sans compte.
 */

/** État de compte forcé par l'adresse (maquette) : aucune session ni base, clairiere-dev n'est pas touché. */
export function droitsMaquette(connecte: boolean): Moi {
  return {
    connecte,
    offre: "gratuit",
    reste: null,
    retour_le: null,
    pause: null,
    mineur: null,
    payeur: null,
    resiliation_le: null,
    fin_le: null,
    onboarding: null,
    email: null,
    prenom: connecte ? "Matteo" : null,
    classe: connecte ? "terminale" : null,
    voie: null,
    notifications: false,
    appareil_marque: null,
  }
}

/** Les deux lisières et le soleil, dessinés avec les arbres des offres (scripts/maquette-accueil/gen_scenes.py). */
export function LisieresAccueil() {
  return (
    <div className="ar-scene" aria-hidden="true">
      <div className="ar-lisiere ar-gauche" dangerouslySetInnerHTML={{ __html: LISIERE_GAUCHE }} />
      <div className="ar-lisiere ar-droite" dangerouslySetInnerHTML={{ __html: LISIERE_DROITE }} />
      <svg className="ar-sol" viewBox="0 0 1280 60" preserveAspectRatio="none">
        <path d="M0 60V38C220 30 420 44 640 40C860 36 1060 22 1280 30V60Z" fill="#0B5733" />
      </svg>
    </div>
  )
}

/** Point d'un jalon : la feuille des offres (offres_a.py, FEUILLE). */
export function FeuilleJalon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 1.5C19 7 20 15.5 12 22.5C4 15.5 5 7 12 1.5Z" fill="currentColor" />
    </svg>
  )
}

/**
 * Les chiffres de la carte du visiteur, lus par la page (composant serveur) dans reglages() de src/lib/comptes : ce sont
 * ceux que le compteur applique (compteur.ts), jamais une valeur tapée ici (ordre 2026-11-06-1509).
 */
export type ChiffresCompte = { questionsSansCompte: number; quotaSemaine: number }
export const ChiffresCompteContext = createContext<ChiffresCompte | null>(null)

/** Ce qu'apporte un compte. Sans question offerte au visiteur (réglage à 0), la première case n'a pas lieu d'être. */
function apports({ questionsSansCompte: n, quotaSemaine: q }: ChiffresCompte) {
  return [
    ...(n > 0 ? [{ titre: n === 1 ? "Votre première question" : `Vos ${n} premières questions`, texte: "tout de suite, sans compte" }] : []),
    { titre: `${q} question${q > 1 ? "s" : ""} par semaine`, texte: "avec un compte gratuit" },
    { titre: "Vos formations gardées", texte: "dans Mes possibilités" },
    { titre: "Vos dates", texte: "selon votre classe, ici même" },
  ]
}

/**
 * La carte « Vos dates » d'un visiteur : même place, même titre, sans frise. Ce qu'apporte un compte, sur la grille des
 * jalons ; `point` est le repère de la version (la feuille par défaut). Servie aux V1 et V2 ; la V3 sans compte montre
 * depuis l'ordre 2026-11-06-1535 les trois cartes de la maquette (RaccourcisV3), et cette carte y est gardée de côté :
 * plus personne ne passe `point` (le soleil de la frise, essayé au lot 1509, refusé par Matteo 14507).
 */
export function CarteSansCompte({ point = <FeuilleJalon /> }: { point?: ReactNode }) {
  const { ouvrirInvitation } = useDroits()
  const chiffres = useContext(ChiffresCompteContext)
  if (!chiffres) throw new Error("CarteSansCompte : chiffres du compteur absents (ChiffresCompteContext, posé par HomeChat)")
  return (
    <section className="frise ar-sans-compte" aria-labelledby="fr-sans-compte" style={{ height: "196px", flex: "none" }}>
      <div className="frise-tete">
        <h2 id="fr-sans-compte">Vos dates</h2>
        <button type="button" className="ar-creer" onClick={() => ouvrirInvitation({ retour: "/" })}>
          Créer mon compte
        </button>
      </div>
      <p className="ar-sans-compte-texte">Elles s&apos;affichent ici une fois votre classe connue. Ce qu&apos;apporte un compte :</p>
      <ul className="jalons ar-apports" style={{ listStyle: "none", margin: "16px 0 0", padding: "0" }}>
        {apports(chiffres).map((a, i) => (
          <li key={a.titre} className={i === 0 ? "jalon proche" : "jalon"}>
            <span className="pt">{point}</span>
            <span className="quoi">{a.titre}</span>
            <span className="dans">{a.texte}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
