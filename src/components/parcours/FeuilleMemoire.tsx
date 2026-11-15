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

function styles(cote: Cote) {
  const ordi = cote === "ordi"
  return {
    boite: { width: ordi ? "560px" : "calc(100% - 24px)", maxHeight: "calc(100% - 24px)", overflowY: "auto" as const, padding: ordi ? "28px" : "20px", borderRadius: ordi ? "26px" : "22px", display: "flex", flexDirection: "column" as const, gap: "12px" },
    tete: { display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "12px" },
    h2: { margin: "0", fontSize: ordi ? "26px" : "22px", fontWeight: "700", letterSpacing: "-.025em", lineHeight: "1.12", minWidth: 0, overflowWrap: "anywhere" as const },
    texte: { margin: "0", fontSize: "15.5px", lineHeight: "1.4", color: "#4A5C50" },
    rubrique: { margin: "10px 0 0", fontSize: "12.5px", fontWeight: "700", letterSpacing: ".08em", color: "#4A5C50" },
    note: { fontWeight: "500", letterSpacing: "0", textTransform: "none" as const },
    ligne: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", minHeight: "40px", padding: "6px 0", borderBottom: "1px solid rgba(20,53,42,.10)" },
    valeur: { minWidth: 0, flex: "1 1 auto", fontSize: "15.5px", lineHeight: "1.35", overflowWrap: "anywhere" as const },
    actions: { display: "flex", gap: "12px", flex: "0 0 auto" },
    lien: { fontSize: "14.5px" },
    champ: { maxWidth: "none", height: "42px", width: "100%" },
    plein: { background: "#14352A", color: "#FFFEFA" },
    danger: { background: "#A92409", color: "#FFFEFA" },
    nu: { background: "transparent", color: "#14352A" },
    sous: { margin: "2px 0 0", fontSize: "13.5px", lineHeight: "1.35", color: "#4A5C50" },
    erreur: { margin: 0, minHeight: "18px", fontSize: "14px", fontWeight: 600, color: "#A92409" },
  }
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

type Edition = { champ: string; ancienne: ElementVu["valeur"] | null; texte: string } | null

/** Le champ d'édition selon le genre de la rubrique (memoire-libelles.ts, GENRES) : liste déroulante, nombre, oui ou non, ou texte. */
function Saisie({ champ, texte, changer, valider, annuler, st, etiquette }: { champ: ChampMemoire; texte: string; changer: (t: string) => void; valider: () => void; annuler: () => void; st: ReturnType<typeof styles>; etiquette: string }) {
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
      <select ref={ref} className="co-f co-sel" style={st.champ} aria-label={etiquette} value={texte} onChange={(e) => changer(e.target.value)} onBlur={valider} onKeyDown={touche}>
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
    return <input ref={ref} className="co-f" style={st.champ} type="number" inputMode="decimal" min={g.min} max={g.max} step={g.pas} aria-label={etiquette} value={texte} onChange={(e) => changer(e.target.value)} onBlur={valider} onKeyDown={touche} />
  }
  return (
    <span style={{ display: "flex", flexDirection: "column", gap: "2px", flex: "1 1 auto", minWidth: 0 }}>
      <input ref={ref} className="co-f" style={st.champ} type="text" maxLength={g.genre === "texte" ? g.max : undefined} aria-label={etiquette} value={texte} onChange={(e) => changer(e.target.value)} onBlur={valider} onKeyDown={touche} autoComplete="off" />
      <small style={st.sous}>{SANTE}</small>
    </span>
  )
}

/** Ce qu'envoie un champ saisi, selon son genre : le code, un nombre, un booléen, ou le texte. */
function valeurSaisie(champ: ChampMemoire, texte: string): unknown {
  const g = GENRES[champ]
  if (g.genre === "nombre") return texte.trim() === "" ? null : Number(texte.replace(",", "."))
  if (g.genre === "booleen") return texte === "true"
  return texte
}

const ajoutables = (vue: Extract<VueMemoire, { allumee: true }>): ChampMemoire[] =>
  (Object.keys(GENRES) as ChampMemoire[]).filter((champ) => {
    const g = GENRES[champ]
    if (g.genre !== "texte") return false
    const r = vue.rubriques.find((x) => x.champ === champ)
    return !r || r.liste
  })

export function FeuilleMemoire({ vue: depart, classe, voie, actions, cote = "tel" }: { vue: VueMemoire; classe: string | null; voie: string | null; actions: ActionsMemoire; cote?: Cote }) {
  const st = styles(cote)
  const titre = useId()
  const [vue, setVue] = useState(depart)
  const [edition, setEdition] = useState<Edition>(null)
  const [ajout, setAjout] = useState<{ champ: ChampMemoire | ""; texte: string } | null>(null)
  const [erreur, setErreur] = useState("")
  const [toast, setToast] = useState<{ texte: string; trace?: string } | null>(null)
  const [confirmer, setConfirmer] = useState(false)
  const [occupe, setOccupe] = useState(false)
  const fermerRef = useRef<HTMLButtonElement>(null)
  useEffect(() => fermerRef.current?.focus(), [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 6000)
    return () => clearTimeout(t)
  }, [toast])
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
  const validerEdition = () => {
    if (!edition) return
    const e = edition
    setEdition(null)
    const champ = e.champ as ChampMemoire
    const valeur = valeurSaisie(champ, e.texte)
    if (e.ancienne !== null && String(valeur) === String(e.ancienne)) return
    if (valeur === null || (typeof valeur === "string" && !valeur.trim())) return
    const liste = vue.allumee && vue.rubriques.find((r) => r.champ === champ)?.liste
    void jouer(liste ? { geste: "modifier", champ, valeur, ancienne: e.ancienne } : { geste: "modifier", champ, valeur })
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

  const corps = () => {
    if (!vue.allumee)
      return <p style={st.texte}>Claire ne retient rien en ce moment. Rallumez « Claire se souvient de vous » pour qu&apos;elle retienne ce que vous lui dites.</p>
    const annee = new Set(["statut", "niveau_actuel"])
    const profil = vue.rubriques.filter((r) => !annee.has(r.champ))
    const selonClaire = vue.annee_differe ? vue.rubriques.filter((r) => annee.has(r.champ)) : []
    const changements = vue.changements
    const vide = !vue.rubriques.length && !vue.resumes.length && !changements.length
    const lignesDe = (r: RubriqueVue) =>
      r.elements.map((el, i) => {
        const enCours = edition && edition.champ === r.champ && String(edition.ancienne) === String(el.valeur)
        const g = GENRES[r.champ as ChampMemoire]
        const etiquette = `${RUBRIQUES[r.champ as ChampMemoire] ?? r.rubrique} : ${el.libelle}`
        return (
          <div key={`${r.champ}-${i}`} style={st.ligne}>
            {enCours ? (
              <Saisie champ={r.champ as ChampMemoire} texte={edition.texte} changer={(texte) => setEdition({ ...edition, texte })} valider={validerEdition} annuler={() => setEdition(null)} st={st} etiquette={etiquette} />
            ) : (
              <span style={st.valeur}>{el.libelle}</span>
            )}
            {enCours ? null : (
              <span style={st.actions}>
                {g && g.genre !== "lieu" ? (
                  <button type="button" className="co-l" style={st.lien} disabled={occupe} aria-label={`Modifier ${etiquette}`} onClick={() => setEdition({ champ: r.champ, ancienne: el.valeur, texte: String(el.valeur) })}>
                    Modifier
                  </button>
                ) : null}
                <button type="button" className="co-l" style={st.lien} disabled={occupe} aria-label={`Retirer ${etiquette}`} onClick={() => retirer(r.liste ? { geste: "retirer", champ: r.champ, valeur: el.valeur } : { geste: "retirer", champ: r.champ })}>
                  Retirer
                </button>
              </span>
            )}
          </div>
        )
      })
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
    const ajouts = ajoutables(vue)
    return (
      <>
        {vide ? <p style={st.texte}>Rien pour l&apos;instant. Claire retient ce que vous lui dites en parlant.</p> : null}
        {changements.length ? (
          <section aria-label="Ce qui a changé">
            <h3 style={st.rubrique}>CE QUI A CHANGÉ</h3>
            {changements.map((c) => (
              <div key={c.id} style={st.ligne}>
                <span style={st.valeur}>{texteChangement(c)}</span>
                {c.annulable ? (
                  <span style={st.actions}>
                    <button type="button" className="co-l" style={st.lien} disabled={occupe} onClick={() => void jouer({ geste: "annuler", trace: c.id })}>
                      Annuler
                    </button>
                  </span>
                ) : null}
              </div>
            ))}
          </section>
        ) : null}
        <section aria-label="Votre profil">
          <h3 style={st.rubrique}>
            VOTRE PROFIL <span style={st.note}>(classe et voie : dans « Vous »)</span>
          </h3>
          <div style={st.ligne}>
            <span style={st.valeur}>{classeEtVoie(classe, voie)}</span>
          </div>
        </section>
        {selonClaire.length ? (
          <section aria-label="Votre année, selon Claire">
            <h3 style={st.rubrique}>VOTRE ANNÉE, SELON CLAIRE</h3>
            {selonClaire.map((r) => (
              <Fragment key={r.champ}>{lignesDe(r)}</Fragment>
            ))}
          </section>
        ) : null}
        {parTitre(profil).map((g) => (
          <section key={g.titre} aria-label={g.titre}>
            <h3 style={st.rubrique}>{g.titre.toLocaleUpperCase("fr")}</h3>
            {g.rs.map((r) => (
              <Fragment key={r.champ}>{lignesDe(r)}</Fragment>
            ))}
          </section>
        ))}
        {ajout ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "6px" }}>
            <select className="co-f co-sel" style={st.champ} aria-label="Rubrique" value={ajout.champ} onChange={(e) => setAjout({ ...ajout, champ: e.target.value as ChampMemoire })}>
              <option value="" disabled>
                Choisir une rubrique
              </option>
              {ajouts.map((champ) => (
                <option key={champ} value={champ}>
                  {RUBRIQUES[champ]}
                </option>
              ))}
            </select>
            <input
              className="co-f"
              style={st.champ}
              type="text"
              aria-label="Ce que vous voulez ajouter"
              maxLength={ajout.champ ? (GENRES[ajout.champ] as { max?: number }).max : undefined}
              value={ajout.texte}
              onChange={(e) => setAjout({ ...ajout, texte: e.target.value })}
              onKeyDown={(e) => e.key === "Enter" && validerAjout()}
              autoComplete="off"
            />
            <small style={st.sous}>{SANTE}</small>
            <span style={st.actions}>
              <button type="button" className="co-l" style={st.lien} disabled={!ajout.champ || !ajout.texte.trim() || occupe} onClick={validerAjout}>
                Ajouter
              </button>
              <button type="button" className="co-l" style={st.lien} onClick={() => setAjout(null)}>
                Annuler
              </button>
            </span>
          </div>
        ) : ajouts.length ? (
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button type="button" className="co-l" style={st.lien} onClick={() => setAjout({ champ: "", texte: "" })}>
              + Ajouter
            </button>
          </div>
        ) : null}
        {vue.resumes.length ? (
          <section aria-label="Vos dernières conversations">
            <h3 style={st.rubrique}>VOS DERNIÈRES CONVERSATIONS</h3>
            {vue.resumes.map((r) => (
              <div key={r.id} style={st.ligne}>
                <span style={st.valeur}>{`${jourCourt(r.le)} ${r.texte}`}</span>
                <span style={st.actions}>
                  <button type="button" className="co-l" style={st.lien} disabled={occupe} onClick={() => retirer({ geste: "retirer_resume", resume: r.id })}>
                    Retirer
                  </button>
                </span>
              </div>
            ))}
          </section>
        ) : null}
        {vide ? null : (
          <button type="button" className="co-b" style={{ ...st.nu, marginTop: "10px", boxShadow: "inset 0 0 0 1.5px #A92409", color: "#A92409" }} onClick={() => setConfirmer(true)}>
            Tout oublier
          </button>
        )}
      </>
    )
  }

  return (
    <div className="co-boite" role="dialog" aria-modal="true" aria-labelledby={titre} style={st.boite}>
      <div style={st.tete}>
        <h2 id={titre} style={st.h2}>
          Ce que Claire sait de vous
        </h2>
        {/* Jamais rétréci par le titre : à 320 px, il passait 2 px sous son texte (break-ui du 15/11). */}
        <button ref={fermerRef} type="button" className="co-l" style={{ ...st.lien, flex: "0 0 auto" }} onClick={actions.fermer}>
          Fermer
        </button>
      </div>
      <p style={st.texte}>Claire s&apos;en sert pour vous répondre. Vous pouvez tout corriger.</p>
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
              style={{ ...st.lien, color: "#FFFEFA" }}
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
