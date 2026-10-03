"use client"

/**
 * Panneau de fiche (lot du panneau, OrientIA docs/panneau/CONTRAT-panneau.md, section 5.1). Notre fiche, tirée de la
 * base par la route `GET /v2/fiches`, qui glisse de la droite sur ordinateur et monte du bas sur téléphone. La fiche
 * officielle s'ouvre dans un onglet : Parcoursup interdit l'iframe (`frame-ancestors`, mesuré le 01/10).
 *
 * Dialogue Base UI : `aria-modal`, focus piégé, Échap et toucher du fond ferment, le focus revient à l'élément
 * d'origine. S'y ajoutent précédent/suivant (boutons et flèches), et le glissement au doigt (90 px, maquette v1).
 *
 * Le panneau s'ouvre sur ce que le front sait déjà (instantané du bloc ou de l'enregistrement), puis se complète quand
 * la route répond. Aucun chiffre sans sa source ; une rubrique absente dit la raison de la base, ou « non publié ».
 * Pas de débouchés : hors du lot (Matteo, 11140).
 */
import { Dialog } from "@base-ui/react/dialog"
import { Bookmark, BookmarkCheck, ChevronLeft, ChevronRight, ExternalLink, Info, X } from "lucide-react"
import { useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react"

import { formaterValeur, texteSource } from "@/components/chat/forme/decouper"
import { usePossibilites, type EntreePanneau } from "@/contexts/possibilites-context"
import type { Fiche } from "@/lib/api/fiches-schemas"
import type { Chiffre } from "@/lib/api/forme-schemas"
import { teinte } from "@/components/possibilites/commun"
import { LIBELLE_DOMAINE, rangement } from "@/lib/panneau/domaines"
import { nomLisible } from "@/lib/panneau/noms"
import { placer, SANS_DUREE, type Placement } from "@/lib/panneau/durees"
import { poursuites } from "@/lib/panneau/poursuites"
import { suitesGenerales } from "@/lib/panneau/suites"
import { instantaneDeLaFiche, type Instantane } from "@/lib/storage/possibilites"
import { cn } from "@/lib/utils"

const SEUIL_GLISSEMENT_PX = 90
const DEFINITION_TAUX =
  "La part des candidats qui ont reçu une proposition, jusqu'au rang du dernier appelé. Ce n'est pas ta chance personnelle d'être pris."

interface Props {
  /** Élément qui a ouvert le panneau : le focus y revient à la fermeture (un clic ne donne pas le focus à un bouton
   * sous Safari, le « dernier élément focalisé » de Base UI ne suffit donc pas). */
  declencheur: HTMLElement | null
  ouvert: boolean
  contexte: EntreePanneau[]
  position: number
  allerA: (position: number) => void
  fermer: () => void
}

function LienSource({ c }: { c: Chiffre }) {
  const texte = texteSource(c)
  return c.source.url ? (
    <a href={c.source.url} target="_blank" rel="noopener noreferrer" className="focus-ring-strong rounded hover:text-ink">
      {texte}
      <span className="sr-only"> (ouvre dans un nouvel onglet)</span>
    </a>
  ) : (
    <span>{texte}</span>
  )
}

function raisonDe(fiche: Fiche | null, rubrique: string): string | null {
  return fiche?.absences.find((a) => a.rubrique === rubrique)?.raison ?? null
}

function Stat({ libelle, c, raison, info }: { libelle: string; c?: Chiffre; raison: string | null; info?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-xl border border-border bg-card px-3 py-2.5">
      <span className="text-[20px] font-semibold tabular-nums leading-tight text-ink">
        {c ? formaterValeur(c.valeur, c.unite) : <span aria-hidden="true">·</span>}
      </span>
      <span className="flex items-center gap-1 text-[12px] text-muted-foreground">
        {libelle}
        {info}
      </span>
      <span className="font-mono text-[10.5px] leading-snug text-muted-foreground">
        {c ? <LienSource c={c} /> : raison ?? "non publié"}
      </span>
    </div>
  )
}

const COULEURS_MENTIONS = ["bg-primary", "bg-primary/75", "bg-primary/50", "bg-primary/30", "bg-ink/15"]

function Barres({ titre, chiffres, libelles }: { titre: string; chiffres: Chiffre[]; libelles: Record<string, string> }) {
  const parts = chiffres
    .filter((c) => typeof c.valeur === "number")
    .map((c, k) => ({ c, libelle: libelles[c.champ] ?? c.libelle, couleur: COULEURS_MENTIONS[k % COULEURS_MENTIONS.length] }))
  const resume = parts.map((p) => `${p.libelle} ${formaterValeur(p.c.valeur, p.c.unite)}`).join(", ")
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-[12px] text-muted-foreground">
        {titre} (<LienSource c={chiffres[0]} />)
      </p>
      <div role="img" aria-label={`${titre} : ${resume}`} className="flex h-2.5 w-full overflow-hidden rounded-full bg-soft">
        {parts.map((p) => (
          <span key={p.c.champ} className={p.couleur} style={{ width: `${Number(p.c.valeur)}%` }} />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-ink">
        {parts.map((p) => (
          <li key={p.c.champ} className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className={cn("size-2 rounded-full", p.couleur)} />
            {p.libelle} <b className="tabular-nums">{formaterValeur(p.c.valeur, p.c.unite)}</b>
          </li>
        ))}
      </ul>
    </div>
  )
}

const LIBELLES_MENTIONS: Record<string, string> = {
  part_mention_tbf: "Félicitations", part_mention_tb: "Très bien", part_mention_b: "Bien",
  part_mention_ab: "Assez bien", part_mention_sans_mention: "Sans mention",
}
const LIBELLES_BAC: Record<string, string> = {
  repartition_admis_bac_general: "Général", repartition_admis_bac_techno: "Technologique", repartition_admis_bac_pro: "Professionnel",
}

function texteCout(cout: Chiffre[]): string | null {
  const par = Object.fromEntries(cout.map((c) => [c.champ, c]))
  const eur = (champ: string) => (par[champ] ? formaterValeur(par[champ].valeur, "EUR") : null)
  if (par["cout.gratuit_pour_l_apprenti"]?.valeur === 1) return "Gratuit pour l'apprenti"
  if (par["cout.droits_inscription_eur"]) {
    const droits = Number(par["cout.droits_inscription_eur"].valeur)
    if (droits === 0) return "Gratuit en établissement public"
    return `${eur("cout.droits_inscription_eur")} de droits d'inscription par an${par["cout.cvec_eur"] ? `, plus ${eur("cout.cvec_eur")} de CVEC` : ""}`
  }
  if (par["cout.scolarite_annuel_eur"]) return `${eur("cout.scolarite_annuel_eur")} de frais de scolarité par an`
  if (par["cout.scolarite_total_eur"]) return `${eur("cout.scolarite_total_eur")} de frais de scolarité au total`
  if (par["cout.texte_source"]) return String(par["cout.texte_source"].valeur)
  return null
}

function texteDureeFiche(p: Placement): string {
  const [a, b] = p.annees
  const n = b - a + 1
  const ans = `${n} ${n > 1 ? "ans" : "an"}`
  return a === 1 ? `${ans} après le bac` : `${ans}, de bac+${a} à bac+${b}`
}

/** Durée de la frise, avec sa source (G-P10) : texte officiel, ou déduction déclarée. */
function Duree({ placement }: { placement: Placement | null }) {
  if (!placement) return <p className="text-[14px] text-ink">{SANS_DUREE}.</p>
  const s = placement.source
  const reference = s.url ? (
    <a href={s.url} target="_blank" rel="noopener noreferrer" className="focus-ring-strong rounded hover:text-ink">
      {s.reference}
      <span className="sr-only"> (ouvre dans un nouvel onglet)</span>
    </a>
  ) : (
    <span>{s.reference}</span>
  )
  return (
    <>
      <p className="text-[14px] text-ink">{texteDureeFiche(placement)}</p>
      <p className="font-mono text-[10.5px] leading-snug text-muted-foreground">
        {s.genre === "deduction" ? <>{s.mention} : </> : null}
        {reference}
      </p>
    </>
  )
}

function Contenu({ entree, fiche, etat }: { entree: EntreePanneau; fiche: Fiche | null; etat: string }) {
  const possibilites = usePossibilites()
  const i: Instantane = fiche ? instantaneDeLaFiche(fiche) : entree.instantane
  // Domaines (marche M2) : principaux en badges aux couleurs de la frise, secondaires en « Avec aussi » ; sans bloc
  // relu, le domaine d'avant. Libellés « Avec aussi : » et « Double licence : A et B » relus par Matteo (11313) ; les
  // principaux d'un double diplôme viennent dans l'ordre de l'intitulé (le back les rend ainsi).
  const rg = rangement(i)
  const nomsPrincipaux = rg.principaux.map((d) => LIBELLE_DOMAINE[d])
  const mm = i.espace === "mm"
  const plateforme = mm ? "MonMaster" : "Parcoursup"
  const enregistree = possibilites?.estEnregistree(entree.id) ?? false
  const r = fiche?.rubriques
  const [definition, setDefinition] = useState(false)
  const cout = r?.cout ? texteCout(r.cout) : null
  const suites = suitesGenerales(i.type, i.type_libelle)
  const placement = placer(i)
  // Poursuites parmi les formations enregistrées (contrat 5.3) : dans la fiche, donc atteignables au doigt et au
  // clavier, sur téléphone comme sur ordinateur.
  const liens = poursuites(
    { id: entree.id, ...i },
    (possibilites?.donnees.items ?? []).map((it) => ({ id: it.id, ...it.instantane })),
  )
  const lieu = [i.etablissement, i.commune].filter(Boolean).join(" · ")

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-1.5 text-[11.5px]">
        {rg.double ? (
          <span className="rounded-full bg-soft px-2.5 py-0.5 font-medium text-ink">
            {i.type === "licence" ? "Double licence" : "Double diplôme"} : {nomsPrincipaux.join(" et ")}
          </span>
        ) : (
          rg.principaux.map((d) => (
            <span key={d} className={cn("rounded-full px-2.5 py-0.5 font-medium", teinte(d).fond, teinte(d).texte)}>
              {LIBELLE_DOMAINE[d]}
            </span>
          ))
        )}
        <span className="rounded-full bg-soft px-2.5 py-0.5 text-ink">{plateforme}</span>
        {fiche?.statut && <span className="rounded-full bg-soft px-2.5 py-0.5 text-ink">{fiche.statut}</span>}
        {i.apprentissage && <span className="rounded-full bg-soft px-2.5 py-0.5 text-ink">Apprentissage</span>}
      </div>

      <div>
        <Dialog.Title className="font-heading text-[26px] italic leading-tight text-ink">{nomLisible(i)}</Dialog.Title>
        {nomLisible(i) !== i.nom && (
          <p className="mt-1 text-[12.5px] text-muted-foreground">
            Intitulé officiel : <span className="text-ink/80">{i.nom}</span>
          </p>
        )}
        {i.specialite && <p className="mt-1 text-[14px] text-ink/80">{i.specialite}</p>}
        {lieu && <p className="mt-0.5 text-[13.5px] text-muted-foreground">{lieu}</p>}
        {rg.secondaires.length > 0 && (
          <p className="mt-1.5 text-[13px] text-ink/80">
            Avec aussi : {rg.secondaires.map((d) => LIBELLE_DOMAINE[d]).join(", ")}
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {possibilites && (
          <button
            type="button"
            aria-pressed={enregistree}
            onClick={() => possibilites.basculer(entree.id, i)}
            className="focus-ring-strong inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-4 text-[14px] font-medium text-ink hover:bg-soft"
          >
            {enregistree ? <BookmarkCheck aria-hidden="true" className="size-4 text-primary" /> : <Bookmark aria-hidden="true" className="size-4" />}
            {enregistree ? "Enregistrée" : "Enregistrer"}
          </button>
        )}
        {i.lien && (
          <a
            href={i.lien}
            target="_blank"
            rel="noopener noreferrer"
            className="focus-ring-strong inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-4 text-[14px] font-medium text-ink hover:bg-soft"
          >
            Fiche officielle
            <ExternalLink aria-hidden="true" className="size-4" />
            <span className="sr-only"> {plateforme}, dans un nouvel onglet</span>
          </a>
        )}
      </div>

      {etat === "chargement" && (
        <p role="status" className="text-[13px] text-muted-foreground">
          Chargement de la fiche complète…
        </p>
      )}
      {etat === "indisponible" && (
        <p role="status" className="rounded-lg bg-soft px-3 py-2 text-[13px] text-ink">
          Fiche complète indisponible pour l&apos;instant.{i.lien ? " La fiche officielle reste accessible ci-dessus." : ""}
        </p>
      )}
      {etat === "inconnue" && (
        <p role="status" className="rounded-lg bg-soft px-3 py-2 text-[13px] text-ink">
          Cette formation n&apos;est plus dans nos données.{i.lien ? " La fiche officielle reste accessible ci-dessus." : ""}
        </p>
      )}

      {fiche && (
        <>
          <div className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-3">
            <Stat
              libelle="Taux d'accès"
              c={r?.taux_acces}
              raison={raisonDe(fiche, "taux_acces")}
              info={
                <button
                  type="button"
                  aria-expanded={definition}
                  aria-label="Définition du taux d'accès"
                  onClick={() => setDefinition((d) => !d)}
                  className="focus-ring-strong inline-flex size-6 items-center justify-center rounded-full text-muted-foreground hover:text-ink"
                >
                  <Info aria-hidden="true" className="size-3.5" />
                </button>
              }
            />
            <Stat libelle={mm ? "Capacité d'accueil" : "Places"} c={r?.places} raison={raisonDe(fiche, "places")} />
            <Stat libelle={mm ? "Candidatures" : "Candidats"} c={r?.candidats} raison={raisonDe(fiche, "candidats")} />
          </div>
          {definition && <p className="-mt-3 rounded-lg bg-soft px-3 py-2 text-[12.5px] text-ink">{DEFINITION_TAUX}</p>}

          <section className="flex flex-col gap-3" aria-labelledby="panneau-admis">
            <h3 id="panneau-admis" className="text-[13px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
              Qui a été admis
            </h3>
            {r?.mentions_admis?.length ? (
              <Barres titre="Mention au bac des admis néo-bacheliers" chiffres={r.mentions_admis} libelles={LIBELLES_MENTIONS} />
            ) : null}
            {r?.bac_admis?.length ? <Barres titre="Type de bac des admis" chiffres={r.bac_admis} libelles={LIBELLES_BAC} /> : null}
            {!r?.mentions_admis?.length && !r?.bac_admis?.length && (
              <p className="text-[13px] text-muted-foreground">
                {mm ? "MonMaster ne publie pas le profil des admis." : raisonDe(fiche, "mentions_admis") ?? "Non publié pour cette formation."}
              </p>
            )}
          </section>

          <section className="flex flex-col gap-1.5" aria-labelledby="panneau-cout">
            <h3 id="panneau-cout" className="text-[13px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
              Coût
            </h3>
            {cout && r?.cout ? (
              <>
                <p className="text-[14px] text-ink">{cout}</p>
                <p className="font-mono text-[10.5px] text-muted-foreground">
                  {[...new Map(r.cout.map((c) => [c.source.id, c])).values()].map((c, k) => (
                    <span key={c.source.id}>
                      {k > 0 ? " · " : ""}
                      <LienSource c={c} />
                    </span>
                  ))}
                </p>
              </>
            ) : (
              <p className="text-[13px] text-muted-foreground">Non renseigné dans nos données : à vérifier sur la fiche officielle.</p>
            )}
          </section>
        </>
      )}

      <section className="flex flex-col gap-1.5" aria-labelledby="panneau-duree">
        <h3 id="panneau-duree" className="text-[13px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
          Durée
        </h3>
        <Duree placement={placement} />
      </section>

      {(suites.length > 0 || liens) && (
        <section className="flex flex-col gap-1.5" aria-labelledby="panneau-apres">
          <h3 id="panneau-apres" className="text-[13px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">
            Et après
          </h3>
          {suites.length > 0 && (
            <>
              <ul className="list-disc pl-5 text-[14px] text-ink">
                {suites.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
              <p className="text-[12px] text-muted-foreground">Repères généraux, à vérifier sur la fiche officielle.</p>
            </>
          )}
          {liens && (
            <div className="mt-1.5 flex flex-col gap-1 rounded-xl bg-primary/10 px-3 py-2.5">
              <p className="text-[13px] text-ink">
                {liens.sens === "vers"
                  ? "Parmi tes formations enregistrées, elle peut mener à :"
                  : "Parmi tes formations enregistrées, elle peut se préparer après :"}
              </p>
              <ul className="list-disc pl-5 text-[13.5px] text-ink">
                {liens.liees.map((g) => (
                  <li key={g.id}>
                    {nomLisible(g)}
                    {g.etablissement ? <span className="text-muted-foreground">, {g.etablissement}</span> : null}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {i.lien && (
        <a
          href={i.lien}
          target="_blank"
          rel="noopener noreferrer"
          className="focus-ring-strong flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-[14px] font-medium text-ink hover:bg-soft"
        >
          <span className="flex flex-col">
            Voir la fiche officielle
            <small className="text-[12px] font-normal text-muted-foreground">{plateforme}, dans un nouvel onglet</small>
          </span>
          <ExternalLink aria-hidden="true" className="size-4 shrink-0" />
        </a>
      )}
    </div>
  )
}

export function PanneauFiche({ declencheur, ouvert, contexte, position, allerA, fermer }: Props) {
  const possibilites = usePossibilites()
  const entree = contexte[position]
  const corps = useRef<HTMLDivElement>(null)
  const geste = useRef<{ x: number; y: number; axe: "x" | "y" | null; bas: boolean } | null>(null)
  const popup = useRef<HTMLDivElement>(null)
  const fermerRef = useRef<HTMLButtonElement>(null)
  const etat = entree ? (possibilites?.fiche(entree.id) ?? { statut: "chargement" as const }) : null
  const fiche = etat?.statut === "ok" ? etat.fiche : null

  const aller = (p: number) => {
    if (p < 0 || p >= contexte.length) return
    allerA(p)
    if (corps.current) corps.current.scrollTop = 0
  }

  // Glissement au doigt : vers la droite sur ordinateur et tablette, vers le bas en feuille sur téléphone.
  const debut = (e: ReactPointerEvent) => {
    if (e.pointerType === "mouse") return
    geste.current = { x: e.clientX, y: e.clientY, axe: null, bas: !window.matchMedia("(min-width: 640px)").matches }
  }
  const deplacer = (e: ReactPointerEvent) => {
    const g = geste.current
    if (!g || !popup.current) return
    const dx = e.clientX - g.x
    const dy = e.clientY - g.y
    if (g.axe === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) g.axe = Math.abs(dx) > Math.abs(dy) ? "x" : "y"
    const utile = g.bas ? (g.axe === "y" ? Math.max(0, dy) : 0) : g.axe === "x" ? Math.max(0, dx) : 0
    if (g.bas && corps.current && corps.current.scrollTop > 0) return     // la feuille défile d'abord
    popup.current.style.transform = utile ? (g.bas ? `translateY(${utile}px)` : `translateX(${utile}px)`) : ""
  }
  const fin = (e: ReactPointerEvent) => {
    const g = geste.current
    geste.current = null
    if (!g || !popup.current) return
    const d = g.bas ? e.clientY - g.y : e.clientX - g.x
    popup.current.style.transform = ""
    if ((g.bas ? g.axe === "y" : g.axe === "x") && d > SEUIL_GLISSEMENT_PX) fermer()
  }

  return (
    <Dialog.Root open={ouvert} onOpenChange={(o) => !o && fermer()}>
      <Dialog.Portal>
        <Dialog.Backdrop
          data-testid="panneau-fond"
          className="fixed inset-0 z-50 bg-ink/25 transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none"
        />
        <Dialog.Popup
          ref={popup}
          initialFocus={fermerRef}
          finalFocus={() => (declencheur?.isConnected ? declencheur : true)}
          data-testid="panneau-fiche"
          onPointerDown={debut}
          onPointerMove={deplacer}
          onPointerUp={fin}
          onPointerCancel={fin}
          onKeyDown={(e) => {
            const cible = e.target as HTMLElement
            if (cible.tagName === "INPUT" || cible.tagName === "TEXTAREA") return
            if (e.key === "ArrowLeft") aller(position - 1)
            if (e.key === "ArrowRight") aller(position + 1)
          }}
          className={cn(
            "fixed z-50 flex flex-col bg-background text-ink shadow-2xl outline-none",
            "transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
            // Téléphone : feuille qui monte du bas.
            "inset-x-0 bottom-0 max-h-[90dvh] rounded-t-2xl data-ending-style:translate-y-full data-starting-style:translate-y-full",
            // À partir de 640 px : panneau qui glisse de la droite.
            "sm:inset-y-0 sm:right-0 sm:left-auto sm:bottom-auto sm:h-dvh sm:max-h-none sm:w-[460px] sm:rounded-none sm:border-l sm:border-border",
            "sm:data-ending-style:translate-x-full sm:data-ending-style:translate-y-0 sm:data-starting-style:translate-x-full sm:data-starting-style:translate-y-0",
          )}
        >
          <span aria-hidden="true" className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-ink/20 sm:hidden" />
          <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
            <div className="flex items-center gap-1">
              {contexte.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => aller(position - 1)}
                    disabled={position === 0}
                    aria-label="Formation précédente"
                    className="focus-ring-strong inline-flex size-11 items-center justify-center rounded-full text-ink hover:bg-soft disabled:opacity-35"
                  >
                    <ChevronLeft aria-hidden="true" className="size-5" />
                  </button>
                  <span className="min-w-12 text-center font-mono text-[12px] text-muted-foreground" aria-live="polite">
                    {position + 1} / {contexte.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => aller(position + 1)}
                    disabled={position >= contexte.length - 1}
                    aria-label="Formation suivante"
                    className="focus-ring-strong inline-flex size-11 items-center justify-center rounded-full text-ink hover:bg-soft disabled:opacity-35"
                  >
                    <ChevronRight aria-hidden="true" className="size-5" />
                  </button>
                </>
              )}
            </div>
            <Dialog.Close
              ref={fermerRef}
              aria-label="Fermer la fiche"
              className="focus-ring-strong inline-flex size-11 items-center justify-center rounded-full text-ink hover:bg-soft"
            >
              <X aria-hidden="true" className="size-5" />
            </Dialog.Close>
          </div>
          <div ref={corps} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-4 pb-8">
            {entree && etat && <Contenu key={entree.id} entree={entree} fiche={fiche} etat={etat.statut} />}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
