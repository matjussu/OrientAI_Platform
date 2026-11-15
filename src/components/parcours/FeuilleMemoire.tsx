"use client"

import { Fragment, useEffect, useId, useRef, useState } from "react"

import "@/styles/clairiere/compte.css"

import { GENRES, RUBRIQUES, VALEURS, type ChampMemoire } from "@/lib/comptes/memoire-libelles"
import type { ChangementVu, ElementVu, GesteMemoire, RubriqueVue, VueMemoire } from "@/lib/parcours/api"

/**
 * « Ce que Claire sait de vous » (ordre 2026-11-14-1855, lot 5 ; PLAN-SITE v4, section 5 ; textes : TEXTES-ELEVE-SITE, sections 3 et 4).
 * La feuille ouverte par « Voir et corriger » dans Mon compte, et la confirmation d'« Éteindre ». Écrite à la main, hors de l'atelier, avec
 * les classes des feuilles de Mon compte (`co-boite`, `co-f`, `co-b`, `co-l`), montée comme `FeuilleRetractation` (PageCompte.tsx).
 *
 * Mise en page « une liste à lire » (ordre 2026-11-15-1137, version A choisie par Matteo, Telegram 15452, sur les planches de
 * docs/memoire/planches-feuille/) : la ligne ne porte aucun lien ; on la touche pour l'ouvrir (le champ, Enregistrer, Retirer, Annuler),
 * Retirer reste à deux gestes. « Ajouter » à côté du titre de sa rubrique, les changements repliés en bas.
 *
 * Le navigateur ne décide de rien : chaque geste part au serveur (`routes-memoire.ts`) et la feuille affiche la vue qu'il rend.
 */
type Cote = "ordi" | "tel"
type Reponse = { ok: true; corps: VueMemoire } | { ok: false; code: string }
export type ActionsMemoire = {
  geste: (g: GesteMemoire) => Promise<Reponse>
  oublier: () => Promise<Reponse>
  fermer: () => void
}

const SANTE = "N'écrivez pas ici d'informations sur votre santé."
const ERREURS: Record<string, string> = {
  VALIDATION_ERROR: "Cette valeur n'est pas acceptée. Vérifiez-la.",
  LISTE_PLEINE: "Cette rubrique est pleine : retirez d'abord un élément.",
  NON_ANNULABLE: "Ce changement ne peut plus être annulé.",
  INTROUVABLE: "Cela a déjà changé ailleurs. La feuille est à jour.",
  MEMOIRE_ETEINTE: "Claire ne retient rien en ce moment.",
}
const erreurDe = (code: string) => ERREURS[code] ?? "Cela n'a pas marché. Réessayez."

/** « 15 nov. », « 12 mai. » : la date suivie de son point, sans le doubler (le mois abrégé en porte déjà un). */
const jourCourt = (iso: string) => {
  const d = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "Europe/Paris" }).format(new Date(iso))
  return d.endsWith(".") ? d : `${d}.`
}
/** « 12 novembre », pour les noms lus par le lecteur d'écran. */
const jourLong = (iso: string) => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" }).format(new Date(iso))

const ENCRE = "#1F3D2B"
const GRIS = "#4A5C50"
const VERT = "#127A49"
const ROUGE = "#A92409"
const TRAIT = "1px solid rgba(20,53,42,.10)"

function styles(cote: Cote) {
  const ordi = cote === "ordi"
  return {
    boite: { width: ordi ? "560px" : "calc(100% - 24px)", maxHeight: "calc(100% - 24px)", overflowY: "auto" as const, padding: ordi ? "28px" : "20px", borderRadius: ordi ? "26px" : "22px", display: "flex", flexDirection: "column" as const, gap: "12px" },
    tete: { display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "12px" },
    h2: { margin: "0", fontSize: ordi ? "26px" : "22px", fontWeight: "700", letterSpacing: "-.025em", lineHeight: "1.12", minWidth: 0, overflowWrap: "anywhere" as const },
    texte: { margin: "0", fontSize: "15.5px", lineHeight: "1.4", color: GRIS },
    teteRubrique: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", minHeight: "32px" },
    rubrique: { margin: "0", fontSize: "14px", fontWeight: "600", lineHeight: "1.3", color: GRIS, minWidth: 0, overflowWrap: "anywhere" as const },
    // La ligne entière est le bouton : `co-l` pour son contour au clavier, sans son soulignement ni son `nowrap`.
    ligne: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", width: "100%", minHeight: "48px", padding: "8px 0", borderBottom: TRAIT, fontWeight: "400", textDecoration: "none", whiteSpace: "normal" as const, textAlign: "left" as const, color: ENCRE },
    fixe: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", minHeight: "44px", padding: "8px 0", borderBottom: TRAIT },
    valeur: { minWidth: 0, flex: "1 1 auto", fontSize: "15.5px", lineHeight: "1.35", overflowWrap: "anywhere" as const },
    ouverte: { display: "flex", flexDirection: "column" as const, gap: "8px", padding: "12px", margin: "4px 0", borderRadius: "12px", background: "#F4F1E8" },
    gestes: { display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" as const },
    lien: { fontSize: "14.5px", color: VERT, minHeight: "44px", display: "inline-flex", alignItems: "center" },
    enregistrer: { width: "auto", height: "44px", padding: "0 18px", background: "#14352A", color: "#FFFEFA", fontSize: "15px" },
    icone: { flex: "0 0 auto", width: "44px", height: "44px", display: "flex", alignItems: "center", justifyContent: "center", color: "#6A7A6F", textDecoration: "none" },
    champ: { maxWidth: "none", height: "44px", width: "100%" },
    danger: { background: ROUGE, color: "#FFFEFA" },
    nu: { background: "transparent", color: "#14352A" },
    sous: { margin: "0", fontSize: "13.5px", lineHeight: "1.35", color: GRIS },
    erreur: { margin: 0, minHeight: "18px", fontSize: "14px", fontWeight: 600, color: ROUGE },
  }
}
type Styles = ReturnType<typeof styles>

function Crayon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" style={{ flex: "none", color: "#6A7A6F" }}>
      <path d="M10.6 2.6l2.8 2.8-7.9 7.9H2.7v-2.8l7.9-7.9z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  )
}
function Croix() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

function useEchap(fermer: () => void, actif: boolean) {
  useEffect(() => {
    const echap = (e: KeyboardEvent) => e.key === "Escape" && actif && fermer()
    window.addEventListener("keydown", echap)
    return () => window.removeEventListener("keydown", echap)
  }, [fermer, actif])
}

/** La ligne d'un changement (TEXTES-ELEVE-SITE 3). Après 30 jours l'ancienne valeur n'est plus gardée : « {rubrique} modifiée », sans lien. */
export function texteChangement(c: ChangementVu): string {
  const d = jourCourt(c.le)
  if (c.avant === null) return `${d} ${c.rubrique} modifiée`
  if (c.type === "retrait") return `${d} ${c.rubrique} : « ${c.avant} » retiré`
  return `${d} ${c.rubrique} : ${c.avant} devient ${c.valeur} (${c.par === "compte" ? "modifié par vous" : "vous avez dit oui"})`
}

/** « Terminale, voie générale » ; dans le supérieur, la voie est un domaine : « Licence 3, Droit ». */
export function classeEtVoie(classe: string | null, voie: string | null): string {
  if (!classe) return "Non renseignées"
  if (!voie) return classe
  return ["Générale", "Technologique", "Professionnelle", "Générale et technologique"].includes(voie) ? `${classe}, voie ${voie.toLowerCase()}` : `${classe}, ${voie}`
}

/** La ligne ouverte : sa clé (`champ` et valeur), ce qu'elle valait, et le texte en cours. */
type Ouverte = { cle: string; champ: ChampMemoire; liste: boolean; ancienne: ElementVu["valeur"]; libelle: string; texte: string } | null
/** Un ajout : dans une rubrique nommée (`fixe`), ou par « Ajouter une autre information », qui demande la rubrique. */
type Ajout = { champ: ChampMemoire | ""; texte: string; fixe: boolean } | null

const cleDe = (champ: string, valeur: unknown) => `${champ}|${typeof valeur === "string" ? valeur : JSON.stringify(valeur)}`

/** Le champ d'édition selon le genre de la rubrique (memoire-libelles.ts, GENRES) : liste déroulante, nombre, ou texte. Entrée enregistre, Échap referme. */
function Saisie({ champ, texte, changer, valider, annuler, st, etiquette }: { champ: ChampMemoire; texte: string; changer: (t: string) => void; valider: () => void; annuler: () => void; st: Styles; etiquette: string }) {
  const g = GENRES[champ]
  const ref = useRef<HTMLInputElement & HTMLSelectElement>(null)
  useEffect(() => ref.current?.focus(), [])
  const touche = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault()
      valider()
    }
    if (e.key === "Escape") {
      e.stopPropagation()
      annuler()
    }
  }
  if (g.genre === "fermee" || g.genre === "booleen") {
    const options = Object.entries((VALEURS as Record<string, Record<string, string>>)[champ] ?? {})
    return (
      <select ref={ref} className="co-f co-sel" style={st.champ} aria-label={etiquette} value={texte} onChange={(e) => changer(e.target.value)} onKeyDown={touche}>
        <option value="" disabled>
          Choisir
        </option>
        {options.map(([code, libelle]) => (
          <option key={code} value={code}>
            {libelle}
          </option>
        ))}
      </select>
    )
  }
  if (g.genre === "nombre") {
    return <input ref={ref} className="co-f" style={st.champ} type="number" inputMode="decimal" min={g.min} max={g.max} step={g.pas} aria-label={etiquette} value={texte} onChange={(e) => changer(e.target.value)} onKeyDown={touche} />
  }
  return (
    <>
      <input ref={ref} className="co-f" style={st.champ} type="text" maxLength={g.genre === "texte" ? g.max : undefined} aria-label={etiquette} value={texte} onChange={(e) => changer(e.target.value)} onKeyDown={touche} autoComplete="off" />
      <small style={st.sous}>{SANTE}</small>
    </>
  )
}

/** Ce qu'envoie un champ saisi, selon son genre : le code, un nombre, un booléen, ou le texte. */
function valeurSaisie(champ: ChampMemoire, texte: string): unknown {
  const g = GENRES[champ]
  if (g.genre === "nombre") return texte.trim() === "" ? null : Number(texte.replace(",", "."))
  if (g.genre === "booleen") return texte === "true"
  return texte
}

/** Les rubriques où l'élève peut écrire : à texte, absentes ou en liste. */
const ajoutables = (vue: Extract<VueMemoire, { allumee: true }>): ChampMemoire[] =>
  (Object.keys(GENRES) as ChampMemoire[]).filter((champ) => {
    const g = GENRES[champ]
    if (g.genre !== "texte") return false
    const r = vue.rubriques.find((x) => x.champ === champ)
    return !r || r.liste
  })
/** Les rubriques en liste montrées même vides (« Rien pour l'instant. » et leur Ajouter) : elles disent où l'on ajoute. */
const LISTES_MONTREES: ChampMemoire[] = ["interets", "a_eviter", "voeux"]

export function FeuilleMemoire({ vue: depart, classe, voie, actions, cote = "tel" }: { vue: VueMemoire; classe: string | null; voie: string | null; actions: ActionsMemoire; cote?: Cote }) {
  const st = styles(cote)
  const titre = useId()
  const idChangements = useId()
  const [vue, setVue] = useState(depart)
  const [ouverte, setOuverte] = useState<Ouverte>(null)
  const [ajout, setAjout] = useState<Ajout>(null)
  const [changementsOuverts, setChangementsOuverts] = useState(false)
  const [erreur, setErreur] = useState("")
  const [toast, setToast] = useState<{ texte: string; trace?: string } | null>(null)
  const [confirmer, setConfirmer] = useState(false)
  const [occupe, setOccupe] = useState(false)
  const fermerRef = useRef<HTMLButtonElement>(null)
  const boiteRef = useRef<HTMLDivElement>(null)
  /** La ligne à qui rendre le focus quand elle se referme (clavier) ; si elle a disparu (retirée), personne. */
  const retour = useRef<string | null>(null)
  useEffect(() => fermerRef.current?.focus(), [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 6000)
    return () => clearTimeout(t)
  }, [toast])
  useEffect(() => {
    if (ouverte || !retour.current) return
    const cle = retour.current
    retour.current = null
    const b = Array.from(boiteRef.current?.querySelectorAll<HTMLElement>("[data-cle]") ?? []).find((x) => x.dataset.cle === cle)
    b?.focus()
  }, [ouverte, vue])
  useEchap(confirmer ? () => setConfirmer(false) : actions.fermer, !occupe)

  const jouer = async (g: GesteMemoire, apres?: (v: Extract<VueMemoire, { allumee: true }>) => void) => {
    setOccupe(true)
    setErreur("")
    const r = await actions.geste(g)
    setOccupe(false)
    if (!r.ok) {
      setErreur(erreurDe(r.code))
      return false
    }
    setVue(r.corps)
    if (r.corps.allumee) apres?.(r.corps)
    return true
  }
  const retirer = (g: GesteMemoire) =>
    void jouer(g, (v) => {
      const ligne = v.changements[0]
      setToast({ texte: "Retiré", trace: ligne && ligne.type === "retrait" && ligne.annulable ? ligne.id : undefined })
    })
  const refermer = () => {
    if (ouverte) retour.current = ouverte.cle
    setOuverte(null)
  }
  const enregistrer = () => {
    if (!ouverte) return
    const o = ouverte
    const valeur = valeurSaisie(o.champ, o.texte)
    refermer()
    if (String(valeur) === String(o.ancienne)) return
    if (valeur === null || (typeof valeur === "string" && !valeur.trim())) return
    void jouer(o.liste ? { geste: "modifier", champ: o.champ, valeur, ancienne: o.ancienne } : { geste: "modifier", champ: o.champ, valeur })
  }
  const retirerOuverte = () => {
    if (!ouverte) return
    const o = ouverte
    setOuverte(null)
    retirer(o.liste ? { geste: "retirer", champ: o.champ, valeur: o.ancienne } : { geste: "retirer", champ: o.champ })
  }
  const validerAjout = () => {
    if (!ajout?.champ || !ajout.texte.trim()) return setAjout(null)
    const { champ, texte } = ajout
    setAjout(null)
    void jouer({ geste: "ajouter", champ, valeur: texte })
  }

  if (confirmer) {
    return (
      <div className="co-boite" role="dialog" aria-modal="true" aria-labelledby={titre} style={{ ...st.boite, width: cote === "ordi" ? "460px" : st.boite.width }}>
        <h2 id={titre} style={st.h2}>
          Tout oublier
        </h2>
        <p style={st.texte}>Claire oublie tout ce qu&apos;elle sait de vous. Votre liste, vos conversations, votre classe et votre voie dans Mon compte restent. Si une conversation est en cours, Claire peut encore s&apos;en servir jusqu&apos;à la fin de celle-ci.</p>
        <button
          type="button"
          className="co-b"
          style={{ ...st.danger, marginTop: "8px" }}
          disabled={occupe}
          onClick={async () => {
            setOccupe(true)
            const r = await actions.oublier()
            setOccupe(false)
            setConfirmer(false)
            if (r.ok) setVue(r.corps)
            else setErreur(erreurDe(r.code))
          }}
        >
          Tout oublier
        </button>
        <button type="button" className="co-b" style={st.nu} onClick={() => setConfirmer(false)}>
          Annuler
        </button>
      </div>
    )
  }

  /** Le panneau d'un ajout : le champ, l'avertissement santé, Ajouter et Annuler ; la rubrique se choisit seulement hors d'une rubrique. */
  const panneauAjout = (choix: ChampMemoire[]) =>
    ajout ? (
      <div style={st.ouverte}>
        {ajout.fixe ? null : (
          <select className="co-f co-sel" style={st.champ} aria-label="Rubrique" value={ajout.champ} onChange={(e) => setAjout({ ...ajout, champ: e.target.value as ChampMemoire })}>
            <option value="" disabled>
              Choisir une rubrique
            </option>
            {choix.map((champ) => (
              <option key={champ} value={champ}>
                {RUBRIQUES[champ]}
              </option>
            ))}
          </select>
        )}
        <input
          className="co-f"
          style={st.champ}
          type="text"
          aria-label="Ce que vous voulez ajouter"
          maxLength={ajout.champ ? (GENRES[ajout.champ] as { max?: number }).max : undefined}
          value={ajout.texte}
          ref={(el) => {
            if (el && ajout.fixe && !el.dataset.vu) {
              el.dataset.vu = "1"
              el.focus()
            }
          }}
          onChange={(e) => setAjout({ ...ajout, texte: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === "Enter") validerAjout()
            if (e.key === "Escape") {
              e.stopPropagation()
              setAjout(null)
            }
          }}
          autoComplete="off"
        />
        <small style={st.sous}>{SANTE}</small>
        <div style={st.gestes}>
          <button type="button" className="co-b" style={st.enregistrer} disabled={!ajout.champ || !ajout.texte.trim() || occupe} onClick={validerAjout}>
            Ajouter
          </button>
          <button type="button" className="co-l" style={{ ...st.lien, color: ENCRE }} aria-label="Annuler l'ajout" onClick={() => setAjout(null)}>
            Annuler
          </button>
        </div>
      </div>
    ) : null

  const corps = () => {
    if (!vue.allumee)
      return <p style={st.texte}>Claire ne retient rien en ce moment. Rallumez « Claire se souvient de vous » pour qu&apos;elle retienne ce que vous lui dites.</p>
    const annee = new Set(["statut", "niveau_actuel"])
    const profil = vue.rubriques.filter((r) => !annee.has(r.champ))
    const selonClaire = vue.annee_differe ? vue.rubriques.filter((r) => annee.has(r.champ)) : []
    const changements = vue.changements
    const vide = !vue.rubriques.length && !vue.resumes.length && !changements.length
    const ajouts = ajoutables(vue)
    const vides: RubriqueVue[] = LISTES_MONTREES.filter((champ) => ajouts.includes(champ) && !vue.rubriques.some((r) => r.champ === champ)).map((champ) => ({ champ, rubrique: RUBRIQUES[champ], liste: true, elements: [] }))
    const autres = ajouts.filter((champ) => !LISTES_MONTREES.includes(champ))

    const lignesDe = (r: RubriqueVue) =>
      r.elements.map((el) => {
        const champ = r.champ as ChampMemoire
        const cle = cleDe(r.champ, el.valeur)
        const g = GENRES[champ]
        const modifiable = Boolean(g) && g.genre !== "lieu"
        if (ouverte && ouverte.cle === cle) {
          const etiquette = `${RUBRIQUES[champ] ?? r.rubrique} : ${el.libelle}`
          return (
            <div key={cle} style={st.ouverte}>
              {modifiable ? (
                <Saisie champ={champ} texte={ouverte.texte} changer={(texte) => setOuverte({ ...ouverte, texte })} valider={enregistrer} annuler={refermer} st={st} etiquette={etiquette} />
              ) : (
                <span style={st.valeur}>{el.libelle}</span>
              )}
              <div style={st.gestes}>
                {modifiable ? (
                  <button type="button" className="co-b" style={st.enregistrer} disabled={occupe} onClick={enregistrer}>
                    Enregistrer
                  </button>
                ) : null}
                <button
                  type="button"
                  className="co-l"
                  style={{ ...st.lien, color: ROUGE }}
                  disabled={occupe}
                  aria-label={`Retirer ${el.libelle}`}
                  ref={(b) => {
                    if (b && !modifiable && !b.dataset.vu) {
                      b.dataset.vu = "1"
                      b.focus()
                    }
                  }}
                  onClick={retirerOuverte}
                >
                  Retirer
                </button>
                <button type="button" className="co-l" style={{ ...st.lien, color: ENCRE }} aria-label="Annuler la correction" onClick={refermer}>
                  Annuler
                </button>
              </div>
            </div>
          )
        }
        return (
          <button
            key={cle}
            type="button"
            className="co-l"
            data-cle={cle}
            style={st.ligne}
            disabled={occupe}
            aria-label={`${modifiable ? "Modifier" : "Retirer"} ${el.libelle}`}
            onClick={() => {
              setAjout(null)
              setOuverte({ cle, champ, liste: r.liste, ancienne: el.valeur, libelle: el.libelle, texte: String(el.valeur) })
            }}
          >
            <span style={st.valeur}>{el.libelle}</span>
            <Crayon />
          </button>
        )
      })

    /** Une rubrique : son titre en minuscules, « Ajouter » à sa droite si l'élève peut y écrire, ses lignes. */
    const rubrique = (titreRubrique: string, rs: RubriqueVue[]) => {
      const champAjout = rs.map((r) => r.champ as ChampMemoire).find((c) => ajouts.includes(c))
      const ajoutIci = ajout && ajout.fixe && champAjout && ajout.champ === champAjout
      return (
        <section key={titreRubrique} aria-label={titreRubrique}>
          <div style={st.teteRubrique}>
            <h3 style={st.rubrique}>{titreRubrique}</h3>
            {champAjout ? (
              <button
                type="button"
                className="co-l"
                style={{ ...st.lien, fontSize: "14px" }}
                aria-label={`Ajouter dans ${titreRubrique}`}
                onClick={() => {
                  setOuverte(null)
                  setAjout({ champ: champAjout, texte: "", fixe: true })
                }}
              >
                Ajouter
              </button>
            ) : null}
          </div>
          {rs.map((r) => (
            <Fragment key={r.champ}>{lignesDe(r)}</Fragment>
          ))}
          {rs.every((r) => !r.elements.length) && !ajoutIci ? <p style={{ ...st.sous, padding: "6px 0 10px", borderBottom: TRAIT }}>Rien pour l&apos;instant.</p> : null}
          {ajoutIci ? panneauAjout([]) : null}
        </section>
      )
    }
    // Une rubrique peut couvrir plusieurs champs (« Jusqu'où vous pouvez aller ») : un seul titre.
    const parTitre = (rs: RubriqueVue[]) => {
      const groupes: { titre: string; rs: RubriqueVue[] }[] = []
      for (const r of rs) {
        const g = groupes.find((x) => x.titre === r.rubrique)
        if (g) g.rs.push(r)
        else groupes.push({ titre: r.rubrique, rs: [r] })
      }
      return groupes
    }
    return (
      <>
        {vide ? <p style={st.texte}>Rien pour l&apos;instant. Claire retient ce que vous lui dites en parlant.</p> : null}
        <section aria-label="Classe et voie">
          <h3 style={st.rubrique}>Classe et voie</h3>
          <p style={{ margin: "2px 0 0", fontSize: "15.5px", lineHeight: 1.4 }}>{classeEtVoie(classe, voie)}</p>
          <p style={st.sous}>Elles se changent dans « Vous », en haut de Mon compte.</p>
        </section>
        {selonClaire.length ? rubrique("Votre année, selon Claire", selonClaire) : null}
        {parTitre(profil).map((g) => rubrique(g.titre, g.rs))}
        {vides.map((r) => rubrique(r.rubrique, [r]))}
        {autres.length ? (
          ajout && !ajout.fixe ? (
            panneauAjout(autres)
          ) : (
            <div>
              <button
                type="button"
                className="co-l"
                style={st.lien}
                onClick={() => {
                  setOuverte(null)
                  setAjout({ champ: "", texte: "", fixe: false })
                }}
              >
                Ajouter une autre information
              </button>
            </div>
          )
        ) : null}
        {vue.resumes.length ? (
          <section aria-label="Vos dernières conversations">
            <h3 style={{ ...st.rubrique, minHeight: "32px", display: "flex", alignItems: "center" }}>Vos dernières conversations</h3>
            {vue.resumes.map((r) => (
              <div key={r.id} style={st.fixe}>
                <span style={{ ...st.valeur, fontSize: "15px" }}>{`${jourCourt(r.le)} ${r.texte}`}</span>
                <button type="button" className="co-l" style={st.icone} disabled={occupe} aria-label={`Retirer le résumé du ${jourLong(r.le)}`} onClick={() => retirer({ geste: "retirer_resume", resume: r.id })}>
                  <Croix />
                </button>
              </div>
            ))}
          </section>
        ) : null}
        {changements.length ? (
          <section aria-label="Changements récents">
            <button type="button" className="co-l" aria-expanded={changementsOuverts} aria-controls={idChangements} style={{ ...st.lien, gap: "8px", fontSize: "15px", color: ENCRE, textDecoration: "none" }} onClick={() => setChangementsOuverts(!changementsOuverts)}>
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" style={{ transform: changementsOuverts ? "rotate(90deg)" : "none" }}>
                <path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {`Changements récents (${changements.length})`}
            </button>
            <div id={idChangements} hidden={!changementsOuverts}>
              {changements.map((c) => (
                <div key={c.id} style={st.fixe}>
                  <span style={{ ...st.valeur, fontSize: "14.5px", color: GRIS }}>{texteChangement(c)}</span>
                  {c.annulable ? (
                    <button type="button" className="co-l" style={{ ...st.lien, fontSize: "14px", flex: "0 0 auto" }} disabled={occupe} onClick={() => void jouer({ geste: "annuler", trace: c.id })}>
                      Annuler
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          </section>
        ) : null}
        {vide ? null : (
          <button type="button" className="co-b" style={{ ...st.nu, marginTop: "6px", boxShadow: "inset 0 0 0 1.5px #A92409", color: ROUGE }} onClick={() => setConfirmer(true)}>
            Tout oublier
          </button>
        )}
      </>
    )
  }

  return (
    <div ref={boiteRef} className="co-boite" role="dialog" aria-modal="true" aria-labelledby={titre} style={st.boite}>
      <div style={st.tete}>
        <h2 id={titre} style={st.h2}>
          Ce que Claire sait de vous
        </h2>
        {/* Jamais rétréci par le titre : à 320 px, il passait 2 px sous son texte (break-ui du 15/11). */}
        <button ref={fermerRef} type="button" className="co-l" style={{ fontSize: "14.5px", flex: "0 0 auto" }} onClick={actions.fermer}>
          Fermer
        </button>
      </div>
      <p style={st.texte}>{`Claire s'en sert pour vous répondre. ${cote === "ordi" ? "Cliquez sur" : "Touchez"} une ligne pour la corriger ou la retirer.`}</p>
      {corps()}
      <p role="status" style={st.erreur}>
        {erreur}
      </p>
      {toast ? (
        <div role="status" style={{ position: "sticky", bottom: 0, display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", padding: "10px 14px", borderRadius: "14px", background: "#14352A", color: "#FFFEFA", fontSize: "15px" }}>
          <span>{toast.texte}</span>
          {toast.trace ? (
            <button
              type="button"
              className="co-l"
              style={{ fontSize: "14.5px", color: "#FFFEFA" }}
              onClick={() => {
                const trace = toast.trace!
                setToast(null)
                void jouer({ geste: "annuler", trace })
              }}
            >
              Annuler
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

/** La confirmation d'« Éteindre » (TEXTES-ELEVE-SITE 4) : Claire oublie tout et ne retiendra plus rien. */
export function ConfirmerEteindre({ eteindre, annuler, cote = "tel" }: { eteindre: () => void; annuler: () => void; cote?: Cote }) {
  const st = styles(cote)
  const titre = useId()
  useEchap(annuler, true)
  return (
    <div className="co-boite" role="dialog" aria-modal="true" aria-labelledby={titre} style={{ ...st.boite, width: cote === "ordi" ? "460px" : st.boite.width }}>
      <h2 id={titre} style={st.h2}>
        Éteindre la mémoire ?
      </h2>
      <p style={st.texte}>Claire oublie tout ce qu&apos;elle sait de vous et ne retiendra plus rien. Votre liste, vos conversations, votre classe et votre voie dans Mon compte restent. Si une conversation est en cours, Claire peut encore s&apos;en servir jusqu&apos;à la fin de celle-ci.</p>
      <button type="button" className="co-b" style={{ ...st.danger, marginTop: "8px" }} onClick={eteindre}>
        Éteindre et oublier
      </button>
      <button type="button" className="co-b" style={st.nu} onClick={annuler}>
        Annuler
      </button>
    </div>
  )
}
