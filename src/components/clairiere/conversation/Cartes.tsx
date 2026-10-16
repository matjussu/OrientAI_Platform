"use client"

import type { CSSProperties } from "react"

import { usePossibilites } from "@/contexts/possibilites-context"
import type { FormationBloc, Formations } from "@/lib/api/forme-schemas"
import { typographie } from "@/lib/clairiere/corps"
import { placer, texteDuree } from "@/lib/panneau/durees"
import { instantaneDuBloc } from "@/lib/storage/possibilites"

import type { Variante } from "./Reponse"

/**
 * Cartes de formation d'une réponse (atelier : écran 2.3 Conv-3-formations, ordinateur et téléphone). Balisage et
 * styles en ligne recopiés par scripts/refonte-clairiere/vers-jsx.mjs ; données de la trame `formations` (moteur).
 *
 * Q16 (décision de Matteo 12739, 15/10) : ni coût annuel, ni « Non sélective », ni « Prépa intégrée » au lot 1 (la
 * trame ne les porte pas : 0 sur 419 formations réelles) ; ils arrivent au lot 2 avec C5.
 * Étiquettes (ordinateur seulement, comme l'atelier) : le type (libellé de la base, partie avant la parenthèse ;
 * « École d'ingénieurs » pour ce type, mot de l'atelier) et la durée (lib/panneau/durees.ts).
 */
const PLATEFORME = { parcoursup: "Parcoursup", monmaster: "MonMaster" } as const

function etiquetteType(f: FormationBloc): string | null {
  if (f.type === "ecole_ingenieur") return "École d'ingénieurs"
  return f.type_libelle ? f.type_libelle.split(" (")[0].trim() : null
}

function faits(f: FormationBloc): { valeur: string; legende: string }[] {
  const out: { valeur: string; legende: string }[] = []
  const places = f.chiffres.find((c) => c.champ === "places")
  const taux = f.chiffres.find((c) => c.champ === "taux_acces")
  if (places) out.push({ valeur: String(places.valeur), legende: "places" })
  if (taux) out.push({ valeur: typographie(`${taux.valeur} %`), legende: "ont reçu une proposition" })
  return out
}

const Signet = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 4h12v16l-6-4-6 4z" />
  </svg>
)

function Carte({ f, bloc, plateforme, tel }: { f: FormationBloc; bloc: FormationBloc[]; plateforme: keyof typeof PLATEFORME; tel: boolean }) {
  const possibilites = usePossibilites()
  const garde = possibilites?.estEnregistree(f.id) ?? false
  const lieu = [f.etablissement, f.commune].filter(Boolean).join(", ")
  const fs = faits(f)
  const placement = placer(f)
  const etiqs = [etiquetteType(f), placement ? texteDuree(placement) : null].filter((e): e is string => Boolean(e))
  const lien = (
    // Le nom ouvre le panneau de fiche (PossibilitesProvider), parcourable sur toute la liste, comme le bloc de fb1ca08.
    // Balise <a> de l'atelier gardée ; sans fournisseur (tests isolés), le lien ne mène nulle part et ne fait rien.
    <a
      href={`#fiche-${f.id}`}
      aria-haspopup="dialog"
      onClick={(e) => {
        e.preventDefault()
        possibilites?.ouvrir(f.id, bloc.map((x) => ({ id: x.id, instantane: instantaneDuBloc(x) })), e.currentTarget)
      }}
      style={{ display: "block", color: "inherit", textDecoration: "none", minWidth: "0" }}
    >
      {/* h4 de l'atelier (clairiere.css le stylise, copie à l'octet) ; niveau 3 pour les lecteurs d'écran, sous le h2 du
          titre de la conversation (axe heading-order, conversation-a11y.verif.mjs). */}
      <h4 aria-level={3} style={tel ? { fontSize: "15.5px" } : undefined}>
        {f.nom}
      </h4>
      <p className="lieu" style={tel ? { fontSize: "13px" } : undefined}>
        {lieu}
      </p>
      {!tel && etiqs.length > 0 && (
        <span className="etiqs">
          {etiqs.map((e) => (
            <span key={e} className="etiq">
              {e}
            </span>
          ))}
        </span>
      )}
    </a>
  )
  // Autant de colonnes que de chiffres affichés (atelier 4.1 : 2 chiffres, repeat(2) ; 3.4 et 2.3 : 3, repeat(3)).
  // Accord Jarvis 15/10 23h36 (point 8) : la dérivée de 2.3 téléphone, qui retire le 3e chiffre (Q16), passe sa grille à 2.
  const styleFaits: CSSProperties | undefined = tel ? { gridColumn: "1 / -1", gridTemplateColumns: `repeat(${Math.max(fs.length, 1)}, minmax(0, 1fr))`, marginRight: "6px" } : undefined
  const blocFaits = (
    <span className="faits" style={styleFaits}>
      {fs.length ? (
        fs.map((x) => (
          <span key={x.legende} className="fait">
            <strong>{x.valeur}</strong>
            <span>{x.legende}</span>
          </span>
        ))
      ) : (
        <span className="fait vide" style={{ gridColumn: "1 / -1" }}>
          <strong>Pas de chiffres ici</strong>
          <span>Voir sa fiche {PLATEFORME[plateforme]}</span>
        </span>
      )}
    </span>
  )
  const garder = (
    <button
      className="garder"
      type="button"
      aria-pressed={garde}
      // Nom de la formation dans l'étiquette (l'atelier dit « Sauvegarder dans Mes possibilités » pour toutes les cartes :
      // quatre boutons homonymes pour un lecteur d'écran).
      aria-label={garde ? `Retirer ${f.nom} de Mes possibilités` : `Sauvegarder ${f.nom} dans Mes possibilités`}
      onClick={() => possibilites?.basculer(f.id, instantaneDuBloc(f))}
    >
      <Signet />
    </button>
  )
  return (
    <li className="carte-f" style={tel ? { gridTemplateColumns: "minmax(0,1fr) auto", gap: "10px 8px", padding: "14px 8px 12px 14px" } : undefined}>
      {lien}
      {tel ? (
        <>
          {garder}
          {blocFaits}
        </>
      ) : (
        <>
          {blocFaits}
          {garder}
        </>
      )}
    </li>
  )
}

export function CartesFormations({ formations, variante }: { formations: Formations; variante: Variante }) {
  const liste = formations.blocs.flatMap((b) => b.formations.map((f) => ({ f, plateforme: b.plateforme })))
  const toutes = liste.map((x) => x.f)
  if (!liste.length) return null
  const tel = variante === "tel"
  return (
    <>
      <div className="form-tete">
        <b>
          {liste.length} formation{liste.length > 1 ? "s" : ""}
        </b>
      </div>
      <ul className="cartes-f">
        {liste.map(({ f, plateforme }) => (
          <Carte key={f.id} f={f} bloc={toutes} plateforme={plateforme} tel={tel} />
        ))}
      </ul>
    </>
  )
}
