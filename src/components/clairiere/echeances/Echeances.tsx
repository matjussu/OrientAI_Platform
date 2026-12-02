"use client"

import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react"

import "@/styles/clairiere/v3-echeances.css"

import { useCompletions } from "@/contexts/completions-context"
import { useDroits } from "@/contexts/droits-context"
import { jourIso } from "@/lib/clairiere/dates"
import { DATES_MONMASTER_REPORTEES_2027 } from "@/lib/clairiere/monmaster-2026"
import { regleDe, type Echeances as Calendrier } from "@/lib/clairiere/regle-classe"
import {
  ETAPES,
  FILTRES,
  FRISE,
  NOM_DEMARCHE,
  TEXTES,
  dateCourte,
  dateLongue,
  dateTelephone,
  etatMois,
  faites as listeFaites,
  etapesDeLaListe,
  parMois,
  PHRASE_TOUT_FAIT,
  positionAujourdhui,
  positionFrise,
  prochaineEtape,
  toutEstFait,
  type Demarche,
  type Etape,
  type Tete,
} from "@/lib/clairiere/echeances"

import { PastilleV3 } from "../base/cartes"
import { ICONES_V3, MOTIFS_ARBRES, Motif } from "../base/motifs"
import { Coquille, useCoquille } from "../Coquille"
import { TitrePage } from "../TitrePage"

import { IcoMenuSigne } from "../SigneReponse"
import { useGlisser } from "../use-glisser"
import { dureeSortie, useSortie } from "./use-sortie"

/**
 * Page Échéances de la refonte Clairière (atelier : 7.1 Ech-1-annee, 7.2 Ech-2-coche, 7.3 Ech-3-bas, ordinateur et
 * téléphone). Classes et styles en ligne repris de la sortie de scripts/refonte-clairiere/vers-jsx.mjs ; textes de
 * l'atelier (echeances-atelier.json) ; dates et règles dans src/lib/clairiere/echeances.ts.
 *
 * Défilement : la page défile nativement (overflow auto, barre masquée comme dans l'atelier) dans un conteneur
 * posé à l'intérieur du cadre de l'atelier (.poss à l'ordinateur, .ech-page au téléphone), qui reste en
 * overflow hidden et porte les fondus. Le tramage d'un conteneur défilant diffère de celui de l'atelier sans rien
 * déplacer (mesure et accord : verify/clairiere/defilement.mjs) ; la comparaison le fige.
 */

const DUREE_TOAST_MS = 8000

function IcoCoche({ style }: { style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={style}>
      <path d="M5 12l5 5 9-10" />
    </svg>
  )
}

function IcoExterne() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </svg>
  )
}

/**
 * Titre lien de l'atelier : le dernier mot et l'icône ne se séparent pas (gen_ech_suite.py, titre_lien). Le lien est
 * étiré sur toute la ligne par un pseudo-élément (v3-echeances.css, « Carte entière cliquable », ordre 2026-11-11-1300) :
 * un clic n'importe où sur la carte l'ouvre ; la coche et « Remettre à faire » sont posées au-dessus, hors du lien. Une
 * étape sans lien n'a qu'un titre, ni lien ni carte cliquable.
 */
function TitreLien({ etape }: { etape: Etape }) {
  const i = etape.titre.lastIndexOf(" ")
  if (!etape.lien) return <span className="ech-titre">{etape.titre}</span>
  return (
    <a className="ech-titre" href={etape.lien} target="_blank" rel="noopener noreferrer">
      {etape.titre.slice(0, i + 1)}
      <span style={{ whiteSpace: "nowrap" }}>
        {etape.titre.slice(i + 1)}
        <IcoExterne />
      </span>
    </a>
  )
}

// ---------- État de la page ----------

function usePage() {
  const { aujourdhui } = useCoquille()
  const { completions, hydrated, markCompleted, markUncompleted } = useCompletions()
  const [filtres, setFiltres] = useState<Record<Demarche, boolean>>(() => Object.fromEntries(FILTRES.map((f) => [f.cle, f.presse])) as Record<Demarche, boolean>)
  const [toast, setToast] = useState<string | null>(null)
  const jour = jourIso(aujourdhui)

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), DUREE_TOAST_MS)
    return () => clearTimeout(t)
  }, [toast])

  // Tout ce qui dépend du jour ou des étapes faites attend le client : la page est pré-rendue au build, à une autre
  // date que celle du navigateur, et les étapes faites ne sont lues qu'au montage (completions-context).
  const visibles = hydrated ? ETAPES.filter((e) => filtres[e.demarche]) : []
  const aFaire = visibles.filter((e) => !completions[e.id])
  const tete = prochaineEtape(aFaire, jour)
  // Une étape qui quitte la liste (cochée, filtrée, devenue la prochaine étape) y reste le temps de sa sortie
  // (use-sortie.ts) : la case se remplit, la ligne s'apaise puis se replie, sans saut de mise en page.
  const duree = dureeSortie()
  // Fermées depuis 7 jours au plus sans être cochées : gardées en ligne calme (décision D3, etapesDeLaListe).
  const liste = useSortie(etapesDeLaListe(aFaire, jour, tete?.etape.id), (e) => e.id, (e) => ETAPES.findIndex((x) => x.id === e.id), duree)
  const sortants = new Set(liste.filter((p) => p.sortant).map((p) => p.item.id))
  const mois = parMois(liste.map((p) => p.item))
  const faites = useSortie(listeFaites(visibles, completions), (f) => f.etape.id, (f) => -Date.parse(f.le), duree)

  // Entrées animées (une étape qui revient dans sa liste, une étape qui rejoint « Déjà fait ») : seulement une fois la
  // page ouverte, sinon toute la page entrerait ligne par ligne. Une seconde : la montée d'arrivée des blocs du
  // téléphone dure 700 ms après 240 ms d'attente (v3-echeances.css), elle est finie.
  const [vivant, setVivant] = useState(false)
  useEffect(() => {
    if (!hydrated) return
    const t = setTimeout(() => setVivant(true), 1000)
    return () => clearTimeout(t)
  }, [hydrated])

  const faire = useCallback(
    (id: string) => {
      markCompleted(id)
      setToast(id)
    },
    [markCompleted],
  )
  const annuler = useCallback(() => {
    if (toast) markUncompleted(toast)
    setToast(null)
  }, [toast, markUncompleted])

  return {
    pret: hydrated,
    jour,
    filtres,
    basculer: (d: Demarche) => setFiltres((f) => ({ ...f, [d]: !f[d] })),
    tete,
    // Toutes les étapes cochées, filtres ignorés (décision D6) : la phrase de tête remplace la prochaine étape.
    toutFait: hydrated && toutEstFait(ETAPES, completions),
    mois,
    faites,
    vivant,
    sortant: (id: string) => sortants.has(id),
    moisSortant: (m: { etapes: Etape[] }) => m.etapes.every((e) => sortants.has(e.id)),
    estFaite: (id: string) => Boolean(hydrated && completions[id]),
    faire,
    refaire: markUncompleted,
    toast,
    annuler,
  }
}

type Page = ReturnType<typeof usePage>

/** Fondus du haut et du bas : montrés quand il reste de la page au-dessus ou au-dessous. */
function useFondus(ref: RefObject<HTMLElement | null>) {
  const [f, setF] = useState({ haut: false, bas: false })
  const lire = useCallback(() => {
    const el = ref.current
    if (!el) return
    const haut = el.scrollTop > 0
    const bas = el.scrollTop + el.clientHeight < el.scrollHeight - 1
    setF((p) => (p.haut === haut && p.bas === bas ? p : { haut, bas }))
  }, [ref])
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.addEventListener("scroll", lire, { passive: true })
    const ro = new ResizeObserver(lire)
    ro.observe(el)
    return () => {
      el.removeEventListener("scroll", lire)
      ro.disconnect()
    }
  }, [ref, lire])
  // Le contenu change de hauteur (étape cochée, filtre) sans que le conteneur change de taille : relire après rendu.
  useEffect(lire)
  return f
}

const FONDU_HAUT = { position: "absolute", left: "0", right: "0", top: "0", height: "70px", background: "linear-gradient(#FBF9F3 20%, rgba(251,249,243,0))", pointerEvents: "none", zIndex: "2" } as const
const fonduBas = (hauteur: string) => ({ position: "absolute", left: "0", right: "0", bottom: "0", height: hauteur, background: "linear-gradient(rgba(251,249,243,0), #FBF9F3 85%)", pointerEvents: "none" }) as const

// ---------- Morceaux communs ----------

function Filtres({ page, tel }: { page: Page; tel: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  // Téléphone (ordre 2026-11-07-2016, B1) : la rangée défile nativement au doigt, sans barre, comme sur la maquette
  // Ech-1-annee-tel (« Rentrée » coupé au bord, à faire glisser). Mesure du 07/11 sur main (travail/filtres-doigt.mjs,
  // traces/filtres-doigt-main.txt) : en overflow: hidden, le dernier filtre sort de l'écran (x 330 à 430 à 375 px)
  // dans un conteneur qui ne défile pas de côté. Le glissé du hook ne sert plus qu'à la souris : au doigt, il se battrait
  // avec le défilement natif (même choix que la rangée « Vos questions » du menu, use-glisser.ts). Le défilement ne
  // passe pas à la page : overscroll contenu, et les conteneurs de page sont en overflow-x hidden (coquille.css).
  // Bord à bord au téléphone hors du cadre de l'atelier : coquille.css (« Rangée de filtres bord à bord »).
  useGlisser(ref, { seulementSouris: tel })
  return (
    <div ref={ref} className="filtres" role="group" aria-label="Démarches affichées" style={tel ? { flexWrap: "nowrap", marginRight: "-16px", paddingRight: "16px", overflowX: "auto", overflowY: "hidden", scrollbarWidth: "none", overscrollBehaviorX: "contain", touchAction: "pan-x pan-y" } : undefined}>
      {FILTRES.map((f) => (
        <button key={f.cle} className="filtre" type="button" aria-pressed={page.filtres[f.cle]} style={tel ? { minHeight: "44px" } : undefined} onClick={() => page.basculer(f.cle)}>
          <i style={{ background: page.filtres[f.cle] ? f.couleur : "transparent" }} />
          {f.nom}
        </button>
      ))}
    </div>
  )
}

function Actions({ page, tete, style }: { page: Page; tete: Tete; style?: React.CSSProperties }) {
  return (
    <div className="pe-actions" style={style}>
      <a className="btn-pe plein" href={tete.etape.lien} target="_blank" rel="noopener noreferrer">
        {tete.etape.tete.bouton}
        <IcoExterne />
      </a>
      <button className="btn-pe creux" type="button" onClick={() => page.faire(tete.etape.id)}>
        <IcoCoche />
        {TEXTES.fait}
      </button>
    </div>
  )
}

function Coche({ page, etape }: { page: Page; etape: Etape }) {
  const faite = page.estFaite(etape.id)
  return (
    <button
      className={faite ? "coche faite" : "coche"}
      type="button"
      aria-pressed={faite}
      aria-label={`${faite ? TEXTES.faites.bouton : TEXTES.fait} : ${etape.titre}`}
      onClick={() => (faite ? page.refaire(etape.id) : page.faire(etape.id))}
    >
      <IcoCoche />
    </button>
  )
}

const ancre = (prefixe: string, texte: string) => `${prefixe}-${texte.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()}`

function Toast({ page, style }: { page: Page; style: React.CSSProperties }) {
  return (
    <div role="status" style={style}>
      {page.toast && (
        <p className="toast" style={{ margin: "0" }}>
          <IcoCoche />
          {TEXTES.toast.texte}
          <button className="annuler-t" type="button" onClick={page.annuler}>
            {TEXTES.toast.annuler}
          </button>
        </p>
      )}
    </div>
  )
}

// ---------- Ordinateur ----------

/**
 * Une barre du calendrier mène à sa ligne de la liste (ordre 2026-11-11-1300, point C, décision de Matteo 15080) :
 * défilement doux (instantané en mouvement réduit), ligne mise en évidence un instant, focus clavier sur son titre.
 * Une barre de plusieurs étapes (« CVEC et inscription ») mène à la première. Si cette étape est la prochaine, elle n'est
 * pas dans la liste : la barre mène au bloc « Prochaine étape ». Sans cible, le lien d'ancre garde son effet ordinaire.
 */
function allerA(id: string, e: React.MouseEvent) {
  const ligne = document.getElementById(`o-etape-${id}`)
  const tete = document.querySelector<HTMLElement>(`.cq-ordi .prochaine[data-etape="${id}"]`)
  const cible = ligne ?? tete
  if (!cible) return
  e.preventDefault()
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  cible.scrollIntoView({ behavior: reduit ? "auto" : "smooth", block: "center" })
  ;(cible.querySelector<HTMLElement>("a.ech-titre") ?? cible).focus({ preventScroll: true })
  cible.removeAttribute("data-repere")
  void cible.offsetWidth
  cible.setAttribute("data-repere", "")
  window.setTimeout(() => cible.removeAttribute("data-repere"), 1200)
}

/**
 * Calendrier de l'année, sur une grille (ordre 2026-11-11-1300) : une colonne de libellés de 172 px (« BOURSE ET
 * LOGEMENT » sur une ligne), puis dix colonnes égales, une par mois ; chaque étiquette commence au bord de sa colonne, les
 * filets des pistes sont ces bords, les barres sont posées au jour près dans les mêmes colonnes (positionFrise).
 * Aujourd'hui : le repère de la frise de l'accueil (FriseEchelle) : un trait vert qui traverse l'horizon des mois et
 * descend les pistes, et le mot « aujourd'hui » dessous.
 */
function Frise({ page }: { page: Page }) {
  const auj = positionAujourdhui(page.jour)
  const sections = new Set(page.mois.map((m) => m.titre))
  const faite = (ids: string[]) => ids.length > 0 && ids.every((id) => page.estFaite(id))
  return (
    <div className="frise-e" role="group" aria-label={FRISE.libelle}>
      <div className="fe-ligne">
        <span />
        <div className="fe-mois">
          {FRISE.mois.map((m, i) => {
            const etat = etatMois(i, page.jour)
            const cls = etat ? `fe-m ${etat}` : "fe-m"
            // Le titre de la frise est abrégé (« JUIL. ») ; la section de la liste porte le mois entier.
            const titre = sections.has(m) ? m : [...sections].find((s) => s.startsWith(m.replace(".", "")))
            const courant = etat === "actuel" ? { "aria-current": "date" as const } : {}
            return titre ? (
              <a key={m} className={cls} href={`#${ancre("o-mois", titre)}`} {...courant}>
                {m}
              </a>
            ) : (
              <span key={m} className={cls} {...courant}>
                {m}
              </span>
            )
          })}
          {auj !== null && <span className="fe-auj-cran" aria-hidden="true" style={{ left: `${auj}%` }} />}
        </div>
      </div>
      {FRISE.pistes
        .filter((p) => page.filtres[p.demarche])
        .map((p) => (
          <div key={p.lib} className="fe-ligne">
            <span className="fe-lib">{p.lib}</span>
            <div className="fe-piste">
              {p.barres.map((b) => {
                const g = positionFrise(b.debut)
                const largeur = Math.round((positionFrise(b.fin, true) - g) * 1000) / 1000
                const fait = faite(b.etapes)
                const cls = `fe-barre ${b.demarche}${fait || b.fin < page.jour ? " passe" : ""}`
                const style = { left: `${g}%`, width: `calc(${largeur}% - 3px)` }
                const contenu = (
                  <>
                    {fait && <IcoCoche style={{ width: "13px", height: "13px", marginRight: "4px", flex: "none" }} />}
                    <span className="fe-barre-t">{b.texte}</span>
                  </>
                )
                return b.etapes.length ? (
                  <a key={b.texte} className={cls} href={`#o-etape-${b.etapes[0]}`} style={style} title={b.texte} onClick={(e) => allerA(b.etapes[0], e)}>
                    {contenu}
                  </a>
                ) : (
                  <span key={b.texte} className={cls} style={style} title={b.texte}>
                    {contenu}
                  </span>
                )
              })}
              {auj !== null && <span className="fe-auj" aria-hidden="true" style={{ left: `${auj}%` }} />}
            </div>
          </div>
        ))}
      {auj !== null && (
        <div className="fe-ligne fe-pied" aria-hidden="true">
          <span />
          <div className="fe-pied-axe">
            <span className="fe-auj-mot" data-fin={auj > 85 || undefined} style={{ left: `${auj}%` }}>
              aujourd&apos;hui
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Une ligne de la liste : l'élément de liste (.ech-item) porte l'ancre et se replie à sa sortie ; la carte (.ech-ligne)
 * porte la grille. Colonnes de l'ordinateur : date 128 px, quoi, démarche 152 px calée à droite, coche 44 px : les dates
 * et les coches sont au même bord d'une carte à l'autre, quelle que soit la longueur de l'étiquette.
 */
function Item({ id, sortant, children }: { id: string; sortant: boolean; children: ReactNode }) {
  // Sortante, la ligne rend son identifiant : la même étape arrive au même moment dans l'autre liste (« Déjà fait » ou son
  // mois) avec le même, et une ancre ou une barre du calendrier doit viser celle qui reste.
  return (
    <li id={sortant ? undefined : id} className="ech-item" data-sortant={sortant || undefined}>
      {children}
    </li>
  )
}

function LigneOrdi({ page, etape }: { page: Page; etape: Etape }) {
  return (
    <Item id={`o-etape-${etape.id}`} sortant={page.sortant(etape.id)}>
      <div className="ech-ligne" data-fermee={etape.fermee || undefined}>
        <span className="ech-quand">
          <small>{etape.lib}</small>
          <b>{dateCourte(etape.jour)}</b>
        </span>
        <div className="ech-quoi">
          <TitreLien etape={etape} />
          <span>{etape.detail}</span>
        </div>
        <span className={`tag-e ${etape.demarche}`}>{NOM_DEMARCHE[etape.demarche]}</span>
        <Coche page={page} etape={etape} />
      </div>
    </Item>
  )
}

/** Une section de mois : elle se replie avec sa dernière ligne (data-sortant), et entre avec la première. */
function SectionMois({ id, sortant, label, titre, children }: { id?: string; sortant: boolean; label?: string; titre: string; children: ReactNode }) {
  return (
    <section id={id} className="mois-e" data-sortant={sortant || undefined} aria-label={label}>
      <div className="mois-e-corps">
        <h2>{titre}</h2>
        <ul className="liste-e">{children}</ul>
      </div>
    </section>
  )
}

/** Le site des démarches de bourse et de logement (echeances.ts, DSE), renvoi des classes sans campagne nationale. */
const BOURSE_LOGEMENT = "https://www.messervices.etudiant.gouv.fr/envole/"

/**
 * Classe sans calendrier Parcoursup (regle-classe.ts ; au téléphone aussi depuis l'ordre 2026-11-07-2016) : à la place des
 * filtres, de la tête, de la frise et de la liste, un bloc, l'état vide commun de la base (.v3-vide). Ordre 2026-12-02-0910,
 * point 2 (Matteo 16250, arbitrage de Jarvis C2) :
 * - Mon Master (Licence 3, BUT) : les dates du guide officiel 2026 reportées sur 2027 (monmaster-2026.ts ; C1, Matteo 16267),
 *   sans mention par défaut (Matteo 16271 ; la phrase de la règle s'affiche si on la rallume). Remplace la phrase « Les dates
 *   officielles de Mon Master 2027 n'ont pas encore été publiées. » (vocal 14540), seul contenu de la page jusque-là ;
 * - aucune campagne nationale : une phrase vraie et un renvoi. Les dates de bourse, Crous ou CVEC d'echeances.ts sont des
 *   dates de démonstration (rappels-dates.ts:5) : elles ne s'affichent pas ici.
 */
function SansParcoursup({ calendrier, mention, id = "ech-vide-titre" }: { calendrier: "monmaster" | "aucune"; mention: string | null; id?: string }) {
  // Les deux vues sont montées ensemble par la coquille : un identifiant par vue.
  return (
    <section className="v3-bloc v3-vide" aria-labelledby={id}>
      <PastilleV3 ton="soleil">{ICONES_V3.echeances}</PastilleV3>
      {calendrier === "monmaster" ? (
        <>
          <h2 id={id} className="v3-titre-bloc">
            Mon Master
          </h2>
          {mention && (
            <p className="v3-texte" data-mention-report="">
              {mention}
            </p>
          )}
          <ul className="v3-texte ech-mm">
            {DATES_MONMASTER_REPORTEES_2027.map((d) => (
              <li key={d.debut}>
                <strong>{d.quand}</strong> : {d.quoi.charAt(0).toLowerCase() + d.quoi.slice(1)}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <h2 id={id} className="v3-titre-bloc">
            Il n&apos;y a pas de calendrier national de candidature pour votre classe.
          </h2>
          <p className="v3-texte">
            Bourse et logement : <a className="v3-lien" href={BOURSE_LOGEMENT} target="_blank" rel="noopener noreferrer">messervices.etudiant.gouv.fr</a>.
          </p>
        </>
      )}
      <Motif>{MOTIFS_ARBRES.echeances}</Motif>
    </section>
  )
}

/** Toutes les étapes cochées (décision D6, Matteo 15138) : la phrase en tête, dans le bloc calme de la base (.v3-vide). */
function ToutFait({ id }: { id: string }) {
  return (
    <section className="v3-bloc v3-vide ech-bravo" aria-labelledby={id}>
      <PastilleV3 ton="soleil">{ICONES_V3.echeances}</PastilleV3>
      <h2 id={id} className="v3-titre-bloc">
        {PHRASE_TOUT_FAIT}
      </h2>
      <Motif>{MOTIFS_ARBRES.echeances}</Motif>
    </section>
  )
}

function PageOrdi({ page, calendrier, mention }: { page: Page; calendrier: Calendrier | null; mention: string | null }) {
  const ref = useRef<HTMLDivElement>(null)
  const fondus = useFondus(ref)
  const t = page.tete
  if (calendrier === "monmaster" || calendrier === "aucune")
    return (
      <main id="main" tabIndex={-1} data-vt-logo="" style={{ position: "relative", outline: "none", flex: "1", minWidth: "0", display: "flex", flexDirection: "column" }}>
        <section className="poss" aria-labelledby="ech-titre" style={{ gap: "22px" }}>
          <div ref={ref} className="ech-page ech-defile" style={{ position: "absolute", inset: "0", overflowY: "auto", scrollbarWidth: "none", padding: "30px 30px 24px", display: "flex", flexDirection: "column", gap: "22px" }}>
            <div className="ech-tete">
              <TitrePage id="ech-titre">Échéances</TitrePage>
            </div>
            {page.pret && <SansParcoursup calendrier={calendrier} mention={mention} />}
          </div>
        </section>
      </main>
    )
  return (
    <main id="main" tabIndex={-1} data-vt-logo="" style={{ position: "relative", outline: "none", flex: "1", minWidth: "0", display: "flex", flexDirection: "column" }}>
      <section className="poss" aria-labelledby="ech-titre" style={{ gap: "22px" }}>
        <div ref={ref} className="ech-page ech-defile" data-vivant={page.vivant || undefined} style={{ position: "absolute", inset: "0", overflowY: "auto", scrollbarWidth: "none", padding: "30px 30px 24px", display: "flex", flexDirection: "column", gap: "22px" }}>
          <div className="ech-tete">
            <TitrePage id="ech-titre">Échéances</TitrePage>
            <Filtres page={page} tel={false} />
          </div>
          {page.toutFait && <ToutFait id="ech-bravo-titre" />}
          {t && (
            // data-etape : cible d'une barre du calendrier quand son étape est la prochaine (allerA). Les deux blocs de
            // texte changent avec l'étape (key) : la suivante entre en fondu (v3-echeances.css, « Prochaine étape »).
            <section className="prochaine" aria-labelledby="pe-titre" data-etape={t.etape.id} tabIndex={-1}>
              <div key={`q-${t.etape.id}`} className="pe-quand">
                <span className="pe-lib">
                  <i className="v3-demi-soleil" data-sol="" aria-hidden="true" />
                  {TEXTES.prochaine}
                </span>
                {t.ouvre && <span className="pe-ouvre">Ouvre le</span>}
                <span className="pe-date">{dateCourte(t.date)}</span>
              </div>
              <div key={`t-${t.etape.id}`} className="pe-quoi">
                <h2 id="pe-titre">{t.titre}</h2>
                <p>{t.texte}</p>
              </div>
              <Actions page={page} tete={t} />
            </section>
          )}
          {page.pret && <Frise page={page} />}
          <div className="ech-listes" style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            {page.mois.map((m) => (
              <SectionMois key={m.titre} id={ancre("o-mois", m.titre)} sortant={page.moisSortant(m)} titre={m.titre}>
                {m.etapes.map((e) => (
                  <LigneOrdi key={e.id} page={page} etape={e} />
                ))}
              </SectionMois>
            ))}
            {page.faites.length > 0 && (
              <SectionMois sortant={page.faites.every((f) => f.sortant)} label="Déjà fait" titre={TEXTES.titreFaites}>
                {page.faites.map(({ item: { etape, le }, sortant }) => (
                  <Item key={etape.id} id={`o-etape-${etape.id}`} sortant={sortant}>
                    <div className="ech-ligne faite">
                      <span className="ech-quand">
                        <small>{TEXTES.faites.lib}</small>
                        <b>{dateCourte(jourIso(new Date(le)))}</b>
                      </span>
                      <div className="ech-quoi">
                        <TitreLien etape={etape} />
                      </div>
                      <button className="btn-refaire" type="button" onClick={() => page.refaire(etape.id)}>
                        {TEXTES.faites.bouton}
                      </button>
                      <Coche page={page} etape={etape} />
                    </div>
                  </Item>
                ))}
              </SectionMois>
            )}
            <p className="note-e">{TEXTES.note}</p>
          </div>
        </div>
        {fondus.haut && <div aria-hidden="true" data-fondu="haut" style={FONDU_HAUT} />}
        {fondus.bas && <div aria-hidden="true" data-fondu="bas" style={fonduBas("90px")} />}
      </section>
      {/* Atelier : left 276, right 12, bottom 36 dans l'écran de 1280 x 860, soit toute la largeur de cette zone, 24 px
          au-dessus de son bas. En position absolue comme dans l'atelier : en position fixe, le texte du toast est
          lissé autrement (175 pixels au compte strict sur 7.2 ordinateur, 15/10). */}
      <Toast page={page} style={{ position: "absolute", left: "0", right: "0", bottom: "24px", display: "flex", justifyContent: "center", zIndex: "5", pointerEvents: page.toast ? "auto" : "none" }} />
    </main>
  )
}

// ---------- Téléphone ----------

function LigneTel({ page, etape }: { page: Page; etape: Etape }) {
  return (
    <Item id={`t-etape-${etape.id}`} sortant={page.sortant(etape.id)}>
      <div className="ech-ligne mob" data-fermee={etape.fermee || undefined}>
        <div className="ech-quoi">
          <span className="ech-date">{dateTelephone(etape)}</span>
          <TitreLien etape={etape} />
          <span>{etape.detail}</span>
          <span className={`tag-e ${etape.demarche}`}>{NOM_DEMARCHE[etape.demarche]}</span>
        </div>
        <Coche page={page} etape={etape} />
      </div>
    </Item>
  )
}

function PageTel({ page, calendrier, mention }: { page: Page; calendrier: Calendrier | null; mention: string | null }) {
  const { ouvrirMenu } = useCoquille()
  const ref = useRef<HTMLDivElement>(null)
  const fondus = useFondus(ref)
  const t = page.tete
  // Classe sans calendrier Parcoursup : en-tête, puis le bloc, comme à l'ordinateur.
  const sansDates = calendrier === "monmaster" || calendrier === "aucune"
  return (
    <>
    <main id="main-tel" tabIndex={-1} className="lecture" aria-labelledby="ech-titre-tel" style={{ outline: "none", borderRadius: "30px" }}>
      <div style={{ flex: "none", height: "60px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px", padding: "0 6px", borderBottom: "1px solid #EDE8DC", position: "relative", zIndex: "3", background: "#FBF9F3" }}>
        <button className="ico" type="button" aria-label="Menu" style={{ width: "44px", height: "44px", color: "#1F3D2B" }} onClick={ouvrirMenu}>
          <IcoMenuSigne />
        </button>
        <h1 id="ech-titre-tel" style={{ margin: "0", flex: "1", minWidth: "0", textAlign: "center", fontSize: "15px", fontWeight: "700" }}>
          Échéances
        </h1>
        <span aria-hidden="true" style={{ width: "44px", height: "44px", flex: "none" }} />
      </div>
      <div style={{ flex: "1", minHeight: "0", overflow: "hidden", position: "relative" }}>
        <div ref={ref} className="ech-page ech-defile" data-vivant={page.vivant || undefined} style={{ position: "absolute", inset: "0", overflowY: "auto", scrollbarWidth: "none", padding: "16px 16px 20px", display: "flex", flexDirection: "column", gap: "16px" }}>
          {sansDates && page.pret && <SansParcoursup calendrier={calendrier} mention={mention} id="ech-vide-titre-tel" />}
          {!sansDates && <Filtres page={page} tel />}
          {!sansDates && page.toutFait && <ToutFait id="ech-bravo-titre-tel" />}
          {!sansDates && t && (
            <section className="prochaine" aria-labelledby="pe-titre-tel" style={{ gridTemplateColumns: "1fr", gap: "12px", padding: "20px 18px 18px", borderRadius: "22px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span className="pe-lib">
                  <i className="v3-demi-soleil" data-sol="" aria-hidden="true" />
                  {TEXTES.prochaine}
                </span>
              </div>
              <div key={`t-${t.etape.id}`} className="pe-quoi" style={{ gap: "4px" }}>
                {t.ouvre && <span className="pe-ouvre">Ouvre le</span>}
                <span className="pe-date" style={{ fontSize: "32px" }}>
                  {dateCourte(t.date)}
                </span>
                <h2 id="pe-titre-tel" style={{ fontSize: "18px" }}>
                  {t.titre}
                </h2>
                <p style={{ fontSize: "14.5px" }}>{t.texte}</p>
              </div>
              <Actions page={page} tete={t} style={{ marginTop: "4px" }} />
            </section>
          )}
          {!sansDates && page.mois.map((m) => (
            <SectionMois key={m.titre} id={ancre("t-mois", m.titre)} sortant={page.moisSortant(m)} titre={m.titre}>
              {m.etapes.map((e) => (
                <LigneTel key={e.id} page={page} etape={e} />
              ))}
            </SectionMois>
          ))}
          {!sansDates && page.faites.length > 0 && (
            <SectionMois sortant={page.faites.every((f) => f.sortant)} label="Déjà fait" titre={TEXTES.titreFaites}>
              {page.faites.map(({ item: { etape, le }, sortant }) => (
                <Item key={etape.id} id={`t-etape-${etape.id}`} sortant={sortant}>
                  <div className="ech-ligne mob faite">
                    <div className="ech-quoi">
                      <span className="ech-date">{`Fait le ${dateLongue(jourIso(new Date(le)))}`}</span>
                      <TitreLien etape={etape} />
                      {/* 44 px : la cible du doigt (36 avant, relevé du 11/11, ordre 0051 ; corrigé à l'ordre 1300). */}
                      <button className="btn-refaire" type="button" style={{ marginLeft: "-4px", minHeight: "44px" }} onClick={() => page.refaire(etape.id)}>
                        {TEXTES.faites.bouton}
                      </button>
                    </div>
                    <Coche page={page} etape={etape} />
                  </div>
                </Item>
              ))}
            </SectionMois>
          )}
          {!sansDates && <p className="note-e">{TEXTES.note}</p>}
        </div>
        {fondus.haut && <div aria-hidden="true" data-fondu="haut" style={FONDU_HAUT} />}
        {/* L'atelier allonge le fondu du bas sous la confirmation (110 px, 150 px en 7.2). */}
        {fondus.bas && <div aria-hidden="true" data-fondu="bas" style={fonduBas(page.toast ? "150px" : "110px")} />}
      </div>
    </main>
    {/* Comme dans l'atelier : en position absolue dans l'écran (styleTel le rend positionné), hors de la surface de
        lecture et hors du flux. Mesures du 15/10 sur 7.2 téléphone, boîtes identiques dans les trois cas : en
        position fixe, le texte est lissé en niveaux de gris au lieu des sous-pixels de l'atelier (3 544 pixels) ; en
        absolu dans la surface de lecture, l'ombre est coupée par ses coins arrondis (49 851). */}
    <Toast page={page} style={{ position: "absolute", left: "8px", right: "8px", bottom: "30px", display: "flex", justifyContent: "center", zIndex: "5", pointerEvents: page.toast ? "auto" : "none" }} />
    </>
  )
}

/**
 * Selon la classe, aux deux vues (V3 ; le téléphone depuis l'ordre 2026-11-07-2016) : celle du compte (useDroits) ;
 * classe inconnue, la page de Parcoursup.
 */
function Contenu({ vue }: { vue: "ordi" | "tel" }): ReactNode {
  const page = usePage()
  const { moi } = useDroits()
  const regle = regleDe(moi?.classe)
  const calendrier = regle?.echeances ?? null
  const mention = regle?.mention?.long ?? null
  return vue === "ordi" ? <PageOrdi page={page} calendrier={calendrier} mention={mention} /> : <PageTel page={page} calendrier={calendrier} mention={mention} />
}

export function Echeances() {
  return (
    <Coquille
      ecran="echeances"
      ordi={<Contenu vue="ordi" />}
      tel={<Contenu vue="tel" />}
      styleTel={{ position: "relative", overflow: "hidden", background: "#F4F1E8", padding: "8px", display: "flex", flexDirection: "column", gap: "8px" }}
    />
  )
}

