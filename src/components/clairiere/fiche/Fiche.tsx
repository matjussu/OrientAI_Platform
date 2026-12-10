"use client"

import { useEffect, useId, useRef, useState, type CSSProperties, type RefObject } from "react"

import type { EntreePanneau, EtatFiche } from "@/contexts/possibilites-context"
import type { Fiche as FicheRoute, SelonUniversite } from "@/lib/api/fiches-schemas"
import { etablissementLisible, nomLisible } from "@/lib/panneau/noms"
import {
  admission, apres, ariaMentions, cout, etiquettes, libellePlateforme, lieuCarte, mentions, morceaux, noteSources, selonEcole, selonUniversite,
  promo, SURTITRE_FICHE, vignette,
} from "@/lib/clairiere/fiche"

import { useRebond } from "../use-rebond"
// Style de l'accueil retenu (ordre 2026-11-06-1603, D) : sous [data-version="3"][data-ecran], c'est-à-dire seulement dans
// une page hôte portée en V3 ; ailleurs, la fiche de main.
import "@/styles/clairiere/v3-fiche.css"
import "@/styles/clairiere/ecole-b.css"
import { ecoleDe, etiquetteReconnaissance, titreEcole } from "@/lib/clairiere/ecole-b"
import { BandeauEcole, SectionsEcole } from "./EcoleB"
import { CarteAgrandie } from "./CarteAgrandie"

/**
 * Fiche formation de la refonte Clairière (atelier : 2.4 Conv-5-fiche, ordinateur et téléphone). Classes et styles en
 * ligne repris de la sortie de scripts/refonte-clairiere/vers-jsx.mjs ; blocs calculés par lib/clairiere/fiche.ts.
 *
 * Ordinateur : colonne de 440 px à droite de la page, non modale (accord Jarvis 16/10). Téléphone : feuille du bas,
 * modale. Écart de balisage avec l'atelier, sans écart de pixel : la vignette (un lien vide dans l'atelier) est un bouton qui ouvre la vue
 * agrandie du prototype (CarteAgrandie, F3). Pendant que la carte est ouverte, le reste de la fiche est inerte, Échap
 * ferme la carte avant la fiche, et le focus revient à la vignette.
 */

const CONTOUR_FRANCE =
  "M74.0 3.5 L82.1 7.8 L91.9 18.5 L98.2 19.2 L108.5 25.6 L117.3 30.5 L131.0 33.4 L125.1 52.5 L118.3 55.4 L110.5 69.6 L117.3 76.7 L118.8 88.0 L118.3 98.0 L124.1 106.5 L121.7 107.9 L115.3 115.7 L108.5 116.4 L103.1 113.6 L95.8 112.2 L88.9 110.8 L81.1 123.5 L81.6 126.0 L67.4 125.0 L65.0 123.5 L56.7 122.1 L45.0 120.7 L33.4 112.6 L35.7 111.0 L38.6 95.1 L39.6 80.9 L39.6 73.1 L30.3 63.9 L29.3 57.5 L21.5 54.0 L17.6 51.1 L7.8 49.7 L4.4 46.9 L4.9 41.2 L11.7 36.9 L31.3 37.6 L36.2 37.6 L32.7 22.7 L35.2 23.4 L39.1 27.7 L47.9 28.4 L51.8 25.6 L54.7 22.0 L61.6 19.2 L66.5 12.8 L68.9 5.0 Z"
const CONTOUR_CORSE = "M142.7 117.9 L144.2 123.5 L143.2 132.1 L140.8 140.6 L136.8 137.7 L134.9 132.1 L135.9 123.5 L141.7 121.4 Z"

const Svg = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
)

/** Bouton à la place d'un élément de l'atelier : la police de la page, la taille et la graisse restent celles de la classe. */
const BOUTON_NEUTRE: CSSProperties = { fontFamily: "inherit", cursor: "pointer" }

export interface PropsFiche {
  vue: "ordi" | "tel"
  entree: EntreePanneau
  etat: EtatFiche
  sauvegardee: boolean
  basculer: () => void
  fermer: () => void
  /** Racine prêtée par l'hôte du téléphone, qui la fait monter, glisser et sortir (HoteFiche, FeuilleTel). */
  racineRef?: RefObject<HTMLElement | null>
}

/** Parties fixes de la feuille du téléphone : le glissé vertical y est à la feuille (useGlisserFeuille), jamais au navigateur. */
const SANS_DEFILEMENT: CSSProperties = { touchAction: "none" }

export function Fiche({ vue, entree, etat, sauvegardee, basculer, fermer, racineRef }: PropsFiche) {
  const tel = vue === "tel"
  const titre = useId()
  const fermerRef = useRef<HTMLButtonElement>(null)
  const racineLocale = useRef<HTMLElement>(null)
  const racine = racineRef ?? racineLocale
  const [carte, setCarte] = useState<{ x: number; y: number } | null>(null)
  const carteOuverte = useRef(false)
  const vignetteRef = useRef<HTMLButtonElement>(null)
  const signet = useRebond<HTMLButtonElement>(sauvegardee)
  useEffect(() => {
    carteOuverte.current = Boolean(carte)
  })
  const fermerCarte = () => {
    setCarte(null)
    requestAnimationFrame(() => vignetteRef.current?.focus())
  }
  const ouvrirCarte = () => {
    const r = vignetteRef.current?.getBoundingClientRect()
    const rf = racine.current?.getBoundingClientRect()
    setCarte(r && rf && rf.width && rf.height ? { x: ((r.left + r.width / 2 - rf.left) / rf.width) * 100, y: ((r.top + r.height / 2 - rf.top) / rf.height) * 100 } : { x: 90, y: 12 })
  }
  const f: FicheRoute | null = etat.statut === "ok" ? etat.fiche : null
  // Nom et établissement par la règle unique de tous les affichages (lib/panneau/noms.ts) ; la route reste brute.
  const nom = nomLisible(f ?? entree.instantane)
  const brut = f?.etablissement ?? entree.instantane.etablissement ?? null
  const etab = brut ? etablissementLisible(brut) : null

  // Focus à la fiche à l'ouverture (accord Jarvis 16/10) ; Échap ferme. Le retour au déclencheur est fait par l'hôte.
  // Téléphone, feuille modale : Tab tourne dans la fiche, comme la confirmation de Réglages et Signaler. Sans ce piège,
  // le focus sortait vers le lien d'évitement, hors de la page inerte (mesuré le 16/10).
  useEffect(() => {
    fermerRef.current?.focus()
    const touche = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (carteOuverte.current) fermerCarte()
        else fermer()
      }
      if (!tel || e.key !== "Tab" || !racine.current) return
      const f = [...racine.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex="0"]')].filter((x) => !x.closest("[inert]"))
      const i = f.indexOf(document.activeElement as HTMLElement)
      if (e.shiftKey && i <= 0) {
        e.preventDefault()
        f.at(-1)?.focus()
      } else if (!e.shiftKey && (i === f.length - 1 || i < 0)) {
        e.preventDefault()
        f[0].focus()
      }
    }
    document.addEventListener("keydown", touche)
    return () => document.removeEventListener("keydown", touche)
  }, [fermer, tel, racine])

  const v = f ? vignette(f) : null
  const lieu = f ? lieuCarte(f) : null
  const inerte = carte ? true : undefined
  const adm = f ? admission(f) : null
  const men = f ? mentions(f) : null
  const pro = f ? promo(f) : []
  const co = f ? cout(f) : null
  const ap = f ? apres(f) : null
  const note = f ? noteSources(f) : null
  // F1 (lot Dauphine) : valeurs lues sur le site de l'université, chacune avec sa page.
  const selon = f ? selonUniversite(f) : []
  // V3b (B536) : lignes de la fiche d'une école, données par le back ; absentes de toute fiche avant son déploiement.
  const ecole = f ? selonEcole(f) : null
  const etiqs = f ? etiquettes(f) : []
  // Fiche d'école, variante B : titre « type, école » et intitulé dessous, quand la route porte le bloc `ecole`.
  const eb = ecoleDe(f)
  const teb = eb ? titreEcole(eb) : null
  // Relecture E1, C7 : ce que le grade change (« Grade de master », « Visé, sans valeur de master »), en étiquette.
  const reco = eb ? etiquetteReconnaissance(eb) : null
  if (reco) etiqs.unshift({ texte: reco })

  // Téléphone : feuille modale, donc un div (role dialog, qu'aside n'admet pas : axe aria-allowed-role, mesuré le 16/10) ;
  // ordinateur : colonne non modale, l'aside de l'atelier.
  const Racine = tel ? "div" : "aside"
  return (
    <Racine
      ref={racine as React.RefObject<HTMLDivElement>}
      id={`fiche-formation-${vue}`}
      className="fiche"
      aria-labelledby={titre}
      {...(tel ? { role: "dialog", "aria-modal": true } : {})}
      style={
        tel
          ? { position: "absolute", left: "8px", right: "8px", bottom: "8px", top: "64px", width: "auto", borderRadius: "30px", border: "0", boxShadow: "0 -16px 50px rgba(5,14,9,.35)", zIndex: "6" }
          : { width: "440px" }
      }
    >
      {tel && <div aria-hidden="true" inert={inerte} style={{ alignSelf: "center", width: "38px", height: "5px", borderRadius: "9px", background: "#DAD5C6", marginTop: "10px", ...SANS_DEFILEMENT }} />}
      <div className="fiche-tete" inert={inerte} style={tel ? { padding: "4px 8px 0 20px", ...SANS_DEFILEMENT } : undefined}>
        <span className="sur">{SURTITRE_FICHE}</span>
        <button ref={fermerRef} className="ico" type="button" aria-label="Fermer la fiche" style={tel ? { width: "44px", height: "44px", color: "#1F3D2B" } : { color: "#1F3D2B" }} onClick={fermer}>
          <Svg>
            <path d="M6 6l12 12M18 6L6 18" />
          </Svg>
        </button>
      </div>
      {/* Le corps défile (lot2.css) : focalisable et nommé, sinon une fiche sans bouton ni lien dans son corps ne se fait
          pas défiler au clavier (psup:10053 du contrat C5, mesuré le 16/10). */}
      {/* Téléphone : overscroll contain, le défilement du corps ne passe jamais à la page sous la feuille ; tiré vers le bas
          depuis tout en haut, le corps rend le geste à la feuille (useGlisserFeuille). */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- zone qui défile : focalisable pour le clavier (axe scrollable-region-focusable) */}
      <div className="fiche-corps2" inert={inerte} tabIndex={0} role="region" aria-label="Contenu de la fiche" style={tel ? { padding: "0 20px 16px", gap: "16px", overscrollBehaviorY: "contain" } : undefined}>
        <div className="f-entete">
          <div>
            <h3 id={titre} style={tel ? { fontSize: "22px" } : undefined}>
              {teb ? teb.titre : nom}
            </h3>
            {teb ? teb.sous && <p className="lieu-f">{teb.sous}</p> : etab && <p className="lieu-f">{etab}</p>}
            {teb?.lieu && <p className="lieu-f">{teb.lieu}</p>}
            {etiqs.length > 0 && (
              <span className="etiqs">
                {etiqs.map((e) => (
                  <span key={e.texte} className="etiq">
                    {e.texte}
                  </span>
                ))}
              </span>
            )}
          </div>
          {v && (
            <button
              ref={vignetteRef}
              className="f-carte"
              type="button"
              aria-label={v.aria}
              style={{ font: "inherit", color: "inherit", border: "0", padding: "0", cursor: "pointer" }}
              onClick={ouvrirCarte}
            >
              <svg viewBox="0 0 150 145" aria-hidden="true">
                <path d={CONTOUR_FRANCE} fill="#FBF9F3" stroke="#CFDCC6" strokeWidth="1.5" strokeLinejoin="round" />
                <path d={CONTOUR_CORSE} fill="#FBF9F3" stroke="#CFDCC6" strokeWidth="1.5" />
                <circle cx={String(v.repere[0])} cy={String(v.repere[1])} r="11" fill="rgba(232,176,75,.30)" />
                <circle cx={String(v.repere[0])} cy={String(v.repere[1])} r="5.5" fill="#1F3D2B" stroke="#FBF9F3" strokeWidth="2" />
              </svg>
              <span>{v.texte}</span>
            </button>
          )}
        </div>

        {f && eb && <BandeauEcole e={eb} f={f} />}

        {/* Fiche d'école (C7 v3) : un bloc Admission sans taux ne fait que répéter les places du bandeau. */}
        {adm && !(eb && adm.taux === null) && (
          <div className="f-section">
            <h4>{adm.titre}</h4>
            <div className="f-acces">
              {adm.taux !== null && (
                // Dégradé dans fiche-ouverture.css : l'anneau s'y remplit jusqu'à --taux à l'ouverture (ordinateur).
                <div className="anneau" style={{ "--taux": `${adm.taux}%` } as CSSProperties} role="img" aria-label={adm.aria ?? undefined}>
                  <b>{adm.taux} %</b>
                </div>
              )}
              <div>
                {adm.phrase && <p>{adm.phrase}</p>}
                {adm.detail && <small>{adm.detail}</small>}
                {/* M1, C1 : phrase et note de l'apprentissage, telles que le moteur les écrit. */}
                {adm.apprentissage && (
                  <div data-bloc="apprentissage" style={adm.phrase || adm.detail ? { marginTop: "10px" } : undefined}>
                    <p>
                      <Phrase texte={adm.apprentissage.phrase} />
                    </p>
                    {adm.apprentissage.note && (
                      <small>
                        <Phrase texte={adm.apprentissage.note} />
                      </small>
                    )}
                  </div>
                )}
                {adm.tendance && (
                  <>
                    <div className="tendance-lib" style={{ marginTop: "8px", fontWeight: "700", color: "#1F3D2B" }}>
                      {adm.tendance.valeurs.map((x, i) => (
                        // « 100 % » (32 px, insécable) déborde la colonne de 30 px : centré sur sa barre, il déborde des deux
                        // côtés au lieu de pousser à droite (209 fiches sur 2 682 à tendance ont un 100 %, mesure du 16/10).
                        // Sans effet sous la largeur de la colonne (2.4 à 0 pixel).
                        <span key={i} style={{ display: "flex", justifyContent: "center", whiteSpace: "nowrap" }}>{x}</span>
                      ))}
                    </div>
                    <div className="tendance" style={{ marginTop: "2px" }} role="img" aria-label={adm.tendance.aria}>
                      {adm.tendance.hauteurs.map((h, i) => (
                        <i key={i} className={i === 2 ? "der" : undefined} style={{ height: `${h}px` }} />
                      ))}
                    </div>
                    <div className="tendance-lib">
                      {adm.tendance.annees.map((a) => (
                        <span key={a}>{a}</span>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {(men || pro.length > 0) && (
          <div className="f-section">
            <h4>QUI EST ADMIS</h4>
            {men && (
              <>
                <div className="barre-empilee" role="img" aria-label={ariaMentions(men)}>
                  {men.map((s) => (
                    <i key={s.legende} style={{ width: `${s.valeur}%`, background: s.couleur }} />
                  ))}
                </div>
                <div className="legende" aria-hidden="true">
                  {men.map((s) => (
                    <span key={s.legende}>
                      <i style={{ background: s.couleur }} />
                      {`${s.legende} `}
                      <b>{s.valeur} %</b>
                    </span>
                  ))}
                </div>
              </>
            )}
            {pro.length > 0 && (
              <div className="f-promo">
                {pro.map((p) => (
                  <span key={p.libelle} className="fait">
                    <strong>{p.valeur}</strong>
                    <span>{p.libelle}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Fiche d'école (C4 v3) : une seule section Coût, celle du bloc `ecole`. */}
        {co && !eb && (
          <div className="f-section">
            <h4>COÛT</h4>
            <p style={{ margin: "0", fontSize: "15px" }}>
              {co.morceaux.map((m, i) => (m.fort ? <b key={i}>{m.texte}</b> : <span key={i}>{m.texte}</span>))}
            </p>
          </div>
        )}

        {selon.length > 0 && (
          <div className="f-section" data-section="selon-universite">
            <h4>{"SELON L'UNIVERSITÉ"}</h4>
            <ul style={{ listStyle: "none", margin: "0", padding: "0", display: "grid", gap: "8px", fontSize: "14.5px" }}>
              {selon.map((x) => (
                <li key={x.champ}>
                  <b>{x.libelle.replace(/\s*\(selon l'université\)\s*$/i, "")}</b>{" : "}
                  {texteSelon(x)}
                  {x.source?.url && (
                    <>
                      {" "}
                      <a href={x.source.url} target="_blank" rel="noopener noreferrer">
                        voir la page<span className="sr-only">{", sur le site de l'université, dans un nouvel onglet"}</span>
                      </a>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {f && eb && <SectionsEcole e={eb} f={f} />}
        {ecole && !eb && (
          <div className="f-section" data-section="selon-ecole">
            <h4>{"L'ÉCOLE ET SON DIPLÔME"}</h4>
            <ul style={{ listStyle: "none", margin: "0", padding: "0", display: "grid", gap: "8px", fontSize: "14.5px" }}>
              {ecole.lignes.map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ul>
            {ecole.sources.length > 0 && (
              <p style={{ margin: "8px 0 0", fontSize: "13px" }}>
                {"Sources : "}
                {ecole.sources.map((x, i) => (
                  <span key={i}>
                    {i > 0 && " ; "}
                    {x.url ? (
                      <a href={x.url} target="_blank" rel="noopener noreferrer">
                        {x.libelle}
                        <span className="sr-only">{", dans un nouvel onglet"}</span>
                      </a>
                    ) : (
                      x.libelle
                    )}
                  </span>
                ))}
              </p>
            )}
          </div>
        )}

        {/* B592 : ni chiffre ni ligne d'absence (fiche d'école), pas de bloc : un titre seul serait une section vide. */}
        {ap && f && (ap.vide || ap.phrases || ap.faits.length > 0) && (
          <div className="f-section" data-section="insertion">
            <h4>{ap.titre}</h4>
            {ap.phrases ? (
              // M1 : la phrase du moteur, puis la précision et le périmètre en petit, tels que reçus (aucune tuile).
              // M1 BTS : une série par bloc, la première puis les suivantes dans l'ordre du moteur, séparées d'un filet.
              [ap.phrases, ...ap.autres].map((s, i) => (
                <div key={i} className="f-phrases" data-serie={i + 1}>
                  <p>
                    <Phrase texte={s.phrase} />
                  </p>
                  {s.precision && (
                    <small>
                      <Phrase texte={s.precision} />
                    </small>
                  )}
                  {s.perimetre && (
                    <small>
                      <Phrase texte={s.perimetre} />
                    </small>
                  )}
                </div>
              ))
            ) : ap.vide ? (
              <p className="f-vide">
                <Svg>
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" />
                </Svg>
                {ap.vide}
              </p>
            ) : (
              <div className="f-promo">
                {ap.faits.map((x) => (
                  <span key={x.libelle} className="fait">
                    <strong>{x.valeur}</strong>
                    <span>{x.libelle}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {note && <p className="note-chiffres">{note}</p>}
      </div>
      <div className="fiche-pied" inert={inerte} style={tel ? { paddingBottom: "26px", ...SANS_DEFILEMENT } : undefined}>
        <button ref={signet} className="btn-f plein" type="button" aria-pressed={sauvegardee} style={BOUTON_NEUTRE} onClick={basculer}>
          <svg viewBox="0 0 24 24" fill={sauvegardee ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 4h12v16l-6-4-6 4z" />
          </svg>
          {sauvegardee ? (tel ? "Sauvegardée" : "Sauvegardée dans Mes possibilités") : tel ? "Sauvegarder" : "Sauvegarder dans Mes possibilités"}
        </button>
        {f?.lien && (
          <a className="btn-f ligne" href={f.lien} target="_blank" rel="noopener noreferrer" style={{ flex: "none", padding: "0 16px" }}>
            <Svg>
              <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
            </Svg>
            {libellePlateforme(f, tel)}
          </a>
        )}
      </div>
      {carte && lieu && v && (
        <CarteAgrandie
          lieu={{ lat: lieu.lat, lon: lieu.lon, titre: v.texte, nom: etab ?? nom, detail: lieu.commune }}
          origine={carte}
          fermer={fermerCarte}
        />
      )}
    </Racine>
  )
}

/** Une phrase du moteur, à l'octet : seuls les nombres et leur unité sont tenus d'un tenant (`morceaux`, fiche.ts). */
function Phrase({ texte }: { texte: string }) {
  return (
    <>
      {morceaux(texte).map((m, i) =>
        m.lie ? (
          <span key={i} style={{ whiteSpace: "nowrap" }}>
            {m.texte}
          </span>
        ) : (
          m.texte
        ),
      )}
    </>
  )
}

/** Une valeur du site, lisible dans le panneau : le programme en nombre d'unités d'enseignement, un texte long coupé
 * (la page de l'université, liée à côté, porte le reste). */
function texteSelon(x: SelonUniversite): string {
  if (x.champ === "site_programme_ue" && typeof x.nombre === "number") return `${x.nombre} unités d'enseignement`
  const t = x.valeur === null ? "" : String(x.valeur)
  return t.length > 220 ? `${t.slice(0, 217).trimEnd()}…` : t
}
