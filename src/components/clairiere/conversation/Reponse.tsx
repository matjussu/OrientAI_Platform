"use client"

import { Fragment, useId, useState, type CSSProperties, type ReactNode } from "react"

import { useTextToSpeech } from "@/hooks/use-text-to-speech"
import type { Formations } from "@/lib/api/forme-schemas"

import { blocs, sansIdentifiants, segments, source, typographie, type Ouverture, type Segment } from "@/lib/clairiere/corps"
import { majuscule, type ModeleReponse, type Numero, type Secours } from "@/lib/clairiere/reponse"

import { noteChiffres, sourcesDesCartes } from "@/lib/clairiere/cartes"

import { CartesFormations } from "./Cartes"
import { IcoReessayer } from "./LignePanne"

/**
 * Réponse de Claire (atelier : écrans 2.2 Conv-2C-reponse, 2.3, 6.1 Ver-1-ouvert, 6.2 Ver-2-absence ; encarts 3.1 à
 * 3.4). Balisage, classes et tracés recopiés par scripts/refonte-clairiere/vers-jsx.mjs ; le contenu vient de
 * lib/clairiere/reponse.ts (contrats C1 à C4) et lib/clairiere/corps.ts.
 *
 * `tel` : variante du téléphone (tailles en ligne de l'atelier, Conv-2C-reponse-tel).
 */
export type Variante = "ordi" | "tel"

const Chevron = ({ haut }: { haut: boolean }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={haut ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"} />
  </svg>
)

function Texte({ texte }: { texte: string }) {
  return (
    <>
      {segments(texte).map((s: Segment, i) =>
        s.gras ? (
          <b key={i}>{s.texte}</b>
        ) : s.lien ? (
          <a key={i} href={s.lien} target="_blank" rel="noopener noreferrer">
            {s.texte}
          </a>
        ) : (
          <Fragment key={i}>{s.texte}</Fragment>
        ),
      )}
    </>
  )
}

export function Corps({ corps, variante, apresEssentiel, ouverture = "essentiel" }: { corps: string; variante: Variante; apresEssentiel?: ReactNode; ouverture?: Ouverture }) {
  const tel = variante === "tel"
  return (
    <>
      {blocs(corps, ouverture).map((b, i) => {
        if (b.type === "essentiel")
          return (
            <Fragment key={i}>
              <p className="essentiel" style={tel ? { fontSize: "18px" } : undefined}>
                <Texte texte={b.texte} />
              </p>
              {apresEssentiel}
            </Fragment>
          )
        if (b.type === "inter")
          return (
            <p key={i} className="inter">
              {typographie(b.texte)}
            </p>
          )
        if (b.type === "liste")
          return (
            <ul key={i} className="liste" style={tel ? { fontSize: "16px" } : undefined}>
              {b.items.map((it, j) => (
                <li key={j}>
                  <Texte texte={it} />
                </li>
              ))}
            </ul>
          )
        return (
          <p key={i} className="texte" style={tel ? { fontSize: "16px" } : undefined}>
            <Texte texte={b.texte} />
          </p>
        )
      })}
    </>
  )
}

function Sources({ pastilles }: { pastilles: { nom: string; lien: string | null }[] }) {
  if (!pastilles.length) return null
  return (
    <div className="sources-ligne">
      <span>Sources</span>
      {pastilles.map((s, i) => (
        <a key={i} className="pastille" href={s.lien ?? undefined} target={s.lien ? "_blank" : undefined} rel={s.lien ? "noopener noreferrer" : undefined}>
          <b>{i + 1}</b>
          {s.nom}
        </a>
      ))}
    </div>
  )
}

/**
 * Taille du badge : celle de la classe (14 px) partout. L'atelier met 13,5 px en ligne au téléphone sur 2.2 seulement
 * (14 px sur 2.3, 6.1 et 6.2 téléphone, relevé du 15/10 par vers-jsx) : un même composant suit la majorité.
 */
function Verifie({ libelle, panneau, ouvertAuDepart }: { libelle: string; panneau: NonNullable<ModeleReponse["verifie"]>; ouvertAuDepart: boolean; tel: boolean }) {
  const [ouvert, setOuvert] = useState(ouvertAuDepart)
  const id = useId()
  return (
    <>
      <button className="verifie" type="button" aria-expanded={ouvert} aria-controls={id} onClick={() => setOuvert((o) => !o)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- symbole officiel servi tel quel, taille de l'atelier */}
        <img src="/clairiere/symbole-clair.svg" alt="" />
        {libelle}
        <Chevron haut={ouvert} />
      </button>
      {ouvert && (
        <div className="verif-panneau" id={id}>
          {panneau.resume && (
            <p className="verif-resume">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M8 12l3 3 5-6" />
              </svg>
              <span>{panneau.resume}</span>
            </p>
          )}
          {panneau.sections.map((s) => (
            <Fragment key={s.titre}>
              <p className="verif-titre">{s.titre}</p>
              <ul className="verif-liste">
                {s.lignes.map((l, i) => (
                  <li key={i}>
                    {s.titre === "CHERCHÉ SANS RÉSULTAT" ? (
                      <div className="verif-ligne sans fixe">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <circle cx="11" cy="11" r="7" />
                          <path d="M20 20l-3.5-3.5" />
                        </svg>
                        <span>
                          <b>{l.titre}</b>
                          <small>{l.sous}</small>
                        </span>
                      </div>
                    ) : l.lien ? (
                      <a className="verif-ligne" href={l.href} {...(l.href?.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                        <span>
                          <b>{l.titre}</b>
                          <small>{l.sous}</small>
                        </span>
                        {l.href?.startsWith("http") ? (
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
                          </svg>
                        ) : (
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M9 6l6 6-6 6" />
                          </svg>
                        )}
                      </a>
                    ) : (
                      <div className="verif-ligne fixe">
                        <span>
                          <b>{l.titre}</b>
                          <small>{l.sous}</small>
                        </span>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </Fragment>
          ))}
        </div>
      )}
    </>
  )
}

const Combine = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
  </svg>
)

function Appels({ numeros, deux }: { numeros: Numero[]; deux?: boolean }) {
  return (
    <ul className={deux ? "appels deux" : "appels"}>
      {numeros.map((n) => (
        <li key={n.tel}>
          <a className="appel" href={n.tel}>
            <span className="appel-txt">
              <b>{n.libelle}</b>
              <span>
                <strong>{n.numero}</strong>
                {n.detail}
              </span>
            </span>
            <span className="appel-btn" aria-hidden="true">
              <Combine />
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}

/**
 * Encart d'aide (écrans 3.2, 3.3) : structuré (C2), ou le texte du moteur dans l'encart (repli C2-R1). `section` nommée
 * au lieu de l'`aside` de l'atelier (même rendu, aucune règle ne vise la balise) : un `aside` est un repère
 * complémentaire qui doit être de premier niveau, et l'encart vit dans la conversation (axe
 * landmark-complementary-is-top-level sur la crise à l'ordinateur, 16/10).
 */
export function EncartAide({ aide, montre = false }: { aide: NonNullable<ModeleReponse["aide"]>; montre?: boolean }) {
  const s = aide.structure
  // Arrivée d'un tour joué en direct (lot1.css) : l'encart entre avec la réponse.
  const classe = montre ? `aide montre${aide.placement === "apres_sources" ? " apres" : ""}` : "aide"
  if (!s)
    return (
      <section className={classe} aria-label="Besoin d'en parler ?">
        <Corps corps={aide.texteMoteur} variante="ordi" />
      </section>
    )
  return (
    <section className={classe} aria-label={s.titre}>
      <p className="aide-titre">{s.titre}</p>
      <p className="aide-sous">{s.intro}</p>
      <Appels numeros={s.numeros} />
      <p className="aide-autour">{s.autour}</p>
    </section>
  )
}

function Crise({ crise, tel }: { crise: NonNullable<ModeleReponse["crise"]>; tel: boolean }) {
  return (
    <>
      <p className="texte" style={tel ? { fontSize: "16px" } : undefined}>
        <Texte texte={crise.intro} />
      </p>
      <section className="aide" aria-label={crise.titre}>
        <p className="aide-titre">{crise.titre}</p>
        <Appels numeros={crise.numeros} deux={!tel} />
      </section>
      <p className="texte" style={tel ? { fontSize: "16px" } : undefined}>
        {crise.fin}
      </p>
      <p className="mention">{crise.mention}</p>
    </>
  )
}

const ACTION_TEL: CSSProperties = { width: "44px", height: "44px" }

export interface ActionsProps {
  texte: string
  drapeau: boolean
  signale?: boolean
  onSignaler?: () => void
}

/** Texte lu à voix haute : la réponse sans les marques du markdown (titres, gras, tableaux, citations). */
export const texteALire = (texte: string) =>
  sansIdentifiants(texte)
    .replace(/[*_`]+/g, "")
    .replace(/:?-{3,}:?|[#>|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()

function Actions({ texte, drapeau, signale, onSignaler, tel }: ActionsProps & { tel: boolean }) {
  const style = tel ? ACTION_TEL : undefined
  // Lecture à voix haute (synthèse du navigateur), reprise du TTSButton de fb1ca08 ; bouton absent si non prise en charge.
  const voix = useTextToSpeech()
  return (
    <div className="actions-rep">
      <button className="ico" type="button" style={style} aria-label="Copier la réponse" onClick={() => void navigator.clipboard?.writeText(sansIdentifiants(texte))}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="9" y="9" width="11" height="11" rx="2" />
          <path d="M5 15V5a2 2 0 0 1 2-2h8" />
        </svg>
      </button>
      {voix.supported && (
        <button
          className="ico"
          type="button"
          style={style}
          aria-label={voix.isSpeaking ? "Arrêter la lecture" : "Écouter la réponse"}
          aria-pressed={voix.isSpeaking}
          onClick={() => (voix.isSpeaking ? voix.stop() : voix.speak(texteALire(texte)))}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M11 5L6 9H3v6h3l5 4z" />
            <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
          </svg>
        </button>
      )}
      {drapeau && (
        <button className={signale ? "ico signale" : "ico"} type="button" style={style} aria-label="Signaler une erreur" aria-pressed={signale || undefined} onClick={onSignaler}>
          <svg viewBox="0 0 24 24" fill={signale ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 21V4h11l-1.5 4L16 12H5" />
          </svg>
        </button>
      )}
    </div>
  )
}

/**
 * Réponse de secours (écran 4.1, Pan-1-reponse-incomplete) : la phrase du moteur en gras, ce qui est vérifié en cartes
 * (trame `formations`), l'invitation, « Reprendre la question ». La liste du texte n'est pas reprise (reponse.ts).
 */
function ReponseSecours({ secours, variante, formations, onReprendre }: { secours: Secours; variante: Variante; formations?: Formations; onReprendre?: () => void }) {
  const tel = variante === "tel"
  const note = formations ? noteChiffres(formations) : null
  return (
    <>
      <p className="essentiel" style={tel ? { fontSize: "18px" } : undefined}>
        {typographie(secours.tete)}
      </p>
      {secours.suite && (
        <p className="texte" style={tel ? { fontSize: "16px" } : undefined}>
          {typographie(secours.suite)}
        </p>
      )}
      {formations && <CartesFormations formations={formations} variante={variante} />}
      {note && <p className="note-chiffres">{note}</p>}
      <p className="texte" style={tel ? { fontSize: "16px" } : undefined}>
        {typographie(secours.fin)}
      </p>
      <div>
        <button className="btn-reessayer" type="button" onClick={onReprendre}>
          <IcoReessayer />
          Reprendre la question
        </button>
      </div>
    </>
  )
}

export function ReponseClaire({
  modele,
  texte,
  variante,
  ouvrirVerifie,
  formations,
  montre = false,
  onReprendre,
  ...actions
}: {
  modele: ModeleReponse
  texte: string
  variante: Variante
  ouvrirVerifie: boolean
  formations?: Formations
  montre?: boolean
  /** « Reprendre la question » d'une réponse de secours (4.1) : la même question, en nouveau tour. */
  onReprendre?: () => void
} & Omit<ActionsProps, "texte" | "drapeau">) {
  const tel = variante === "tel"
  const m = modele
  return (
    // Écart entre blocs : celui de la classe (14 px), sur tous les écrans de réponse (2.2 téléphone corrigé dans
    // l'atelier par Jarvis le 15/10). `montre` : arrivée en cascade d'un tour joué en direct (lot1.css).
    <>
      {/* Encart d'aide HORS de la réponse (README de l'atelier, Cas sensibles) : frère du bloc de Claire dans le fil, avant
          lui pour un mal-être fort (3.2), après sa rangée d'actions pour un léger (3.3). */}
      {m.aide?.placement === "avant" && <EncartAide aide={m.aide} montre={montre} />}
      {/* Nommée comme l'article « Réponse OrientAI » de fb1ca08 (Message.tsx:129), sans son aria-atomic : ouvrir
          « Vérifié » ajoute des nœuds au fil, et un bloc atomique ferait relire toute la réponse. */}
      <div className={montre ? "claire montre" : "claire"} role="article" aria-label="Réponse de Claire">
        {m.badge && m.verifie ? (
          <Verifie libelle={m.badge} panneau={m.verifie} ouvertAuDepart={ouvrirVerifie} tel={tel} />
        ) : (
          // Sans badge (crise, hors sujet : 3.1, 3.5), l'atelier nomme Claire en tête de sa réponse.
          <p className="claire-tete" style={{ margin: "0" }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- symbole officiel servi tel quel, taille de l'atelier */}
            <img src="/clairiere/symbole-clair.svg" alt="" />
            Claire
          </p>
        )}
        {m.crise ? (
          <Crise crise={m.crise} tel={tel} />
        ) : m.secours ? (
          <ReponseSecours secours={m.secours} variante={variante} formations={formations} onReprendre={onReprendre} />
        ) : (
          <Corps
            corps={m.corps}
            variante={variante}
            ouverture={m.ouverture}
            apresEssentiel={
              formations ? (
                <>
                  <CartesFormations formations={formations} variante={variante} />
                  {noteChiffres(formations) && <p className="note-chiffres">{noteChiffres(formations)}</p>}
                </>
              ) : undefined
            }
          />
        )}
        {m.aide?.doux && <p className="doux">{typographie(m.aide.doux)}</p>}
        {/* Secours : le texte n'a pas de « Sources : », les pastilles sont les sources des chiffres des cartes (4.1). */}
        <Sources pastilles={m.secours && !m.sources.length && formations ? sourcesDesCartes(formations) : m.sources.map(source)} />
        <Actions texte={texte} drapeau={m.drapeau} tel={tel} {...actions} />
      </div>
      {m.aide?.placement === "apres_sources" && <EncartAide aide={m.aide} montre={montre} />}
    </>
  )
}

export { majuscule }
