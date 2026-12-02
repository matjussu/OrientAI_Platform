"use client"

import "@/styles/clairiere/parcours.css"
import "@/styles/clairiere/v3-compte.css"

import { useRouter } from "next/navigation"
import { useEffect, useState, type ReactNode } from "react"

import { useDroits } from "@/contexts/droits-context"
import { packParcoursup } from "@/lib/clairiere/regle-classe"
import { sortieDouce } from "@/lib/clairiere/sortie-v3"
import { entrerParcours } from "@/lib/parcours/routes"

import { CarteAccueil as AccueilOrdi, CarteConversation as ConvOrdi, Pastilles as PastillesOrdi } from "./gen/MurOrdi.gen"
import { CarteAccueil as AccueilTel, CarteConversation as ConvTel, Pastilles as PastillesTel } from "./gen/MurTel.gen"

/**
 * Vers les offres (ordre 2026-11-06-1826, b) : depuis le site de l'ordinateur (V3), après une sortie douce de la page
 * (sortie-v3.ts) ; au téléphone, le geste de main.
 */
const versOffres = (variante: "ordi" | "tel", chemin: string, garde?: { retour: string; texte?: string }) =>
  variante === "ordi" ? sortieDouce(() => entrerParcours(chemin, garde)) : entrerParcours(chemin, garde)

export type MurOuvert = { code: "COMPTE_REQUIS" | "QUOTA_EPUISE" | "PAUSE"; motif?: string | null; aide?: boolean; question?: string }

/**
 * Le retour des questions gratuites, dit avec les nombres du serveur (ordre 2026-12-02-0910, point 4 : « connectez-vous le
 * samedi » n'était pas compris au test du 01/12). Le nombre vient du réglage (`moi.quota_semaine`, CLAIRIERE_QUOTA_SEMAINE),
 * le jour de `moi.retour_le` (prochain samedi 6 h, CONTRACT.md section 6) ; l'un absent, la phrase s'en passe plutôt que de
 * figer une valeur. Texte de Matteo 16250 : « Vos 5 questions gratuites reviennent samedi. Pour continuer dès maintenant,
 * changez d'offre. »
 */
export function phraseRetour(quota: number | undefined, retourLe: string | null | undefined): string {
  const jour = retourLe ? new Intl.DateTimeFormat("fr-FR", { weekday: "long", timeZone: "Europe/Paris" }).format(new Date(retourLe)) : null
  return `Vos ${quota ? `${quota} ` : ""}questions gratuites reviennent${jour ? ` ${jour}` : " bientôt"}.`
}

/**
 * Textes de la pause. L'atelier ne dessine que les 40 questions du jour (19.6) ; budget, blocage et panne de la base n'ont pas
 * d'écran : même carte, texte sobre, noté dans ECARTS.md. Rien ici ne promet une heure que le serveur n'a pas donnée.
 */
function textes(mur: MurOuvert, quota?: number, retourLe?: string | null) {
  if (mur.code !== "PAUSE") return { titre: "Vous avez épuisé votre nombre de questions", texte: `${phraseRetour(quota, retourLe)} Pour continuer dès maintenant, changez d'offre.` }
  if (mur.motif === "quarante") return { titre: "Vous avez beaucoup demandé à Claire aujourd'hui", texte: "Vos questions reprennent à minuit. Ce que vous avez écrit reste dans la barre." }
  return { titre: "Claire fait une pause", texte: "Réessayez un peu plus tard. Ce que vous avez écrit reste dans la barre." }
}

const souffle = (e: React.MouseEvent<HTMLElement>) => {
  const a = (e.target as HTMLElement).closest<HTMLElement>(".of-esc")
  if (!a) return
  const l = a.dataset.souffle === "a" ? "b" : "a"
  a.dataset.souffle = l
  setTimeout(() => {
    if (a.dataset.souffle === l) delete a.dataset.souffle
  }, 1700)
}
const penche = (e: React.MouseEvent<HTMLElement>) => {
  const a = (e.target as HTMLElement).closest<HTMLElement>(".of-esc")
  if (!a || !window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return
  const r = a.getBoundingClientRect()
  const x = (e.clientX - r.left) / r.width - 0.5
  const y = (e.clientY - r.top) / r.height - 0.5
  a.style.transform = `perspective(1100px) translateY(-10px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg)`
}
const repos = (e: React.MouseEvent<HTMLElement>) => {
  const a = (e.target as HTMLElement).closest<HTMLElement>(".of-esc")
  if (a) a.style.transform = ""
}

/** La barre ouverte en carte (14.3, 19.5, 19.6). La carte ne s'ouvre qu'à l'envoi (D13 A), jamais à la prise de focus. */
export function BarreMur({ mur, variante, lieu, retour, onFermer, children, style }: { mur: MurOuvert; variante: "ordi" | "tel"; lieu: "conversation" | "accueil"; retour: string; onFermer: () => void; children: ReactNode; style?: React.CSSProperties }) {
  const [ouvert, setOuvert] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setOuvert(true))
    const t = setTimeout(() => document.querySelector<HTMLElement>(`[data-parcours="${variante}"] .mu-offres`)?.focus({ preventScroll: true }), 60)
    return () => {
      cancelAnimationFrame(id)
      clearTimeout(t)
    }
  }, [variante])
  const { moi } = useDroits()
  const { titre, texte } = textes(mur, moi?.quota_semaine, moi?.retour_le)
  const fermer = (e?: React.SyntheticEvent) => {
    e?.stopPropagation()
    setOuvert(false)
    setTimeout(onFermer, 260)
  }
  const v = {
    mur_titre: titre,
    mur_txt: texte,
    mur_offres: mur.code !== "PAUSE",
    mur_pause: mur.code === "PAUSE",
    voir_offres: () => versOffres(variante, `/offres?depuis=mur&retour=${encodeURIComponent(retour)}`, { retour, texte: mur.question }),
    fermer_mur: fermer,
    touche_mur: (e: React.KeyboardEvent) => {
      if (e.key === "Escape") fermer()
    },
    souffle,
    penche,
    repos,
  }
  const Carte = variante === "ordi" ? (lieu === "accueil" ? AccueilOrdi : ConvOrdi) : lieu === "accueil" ? AccueilTel : ConvTel
  return (
    <div data-parcours={variante} style={{ display: "contents" }}>
      <div className="mu-barre" data-mur={ouvert ? "oui" : "non"} style={style}>
        {children}
        <Carte v={v} />
      </div>
    </div>
  )
}

/** La petite carte de l'en-tête (17.8) : ce que l'élève a, dit par le serveur. Droits inconnus : rien plutôt qu'un état faux. */
export function Pastille({ variante, classeLycee }: { variante: "ordi" | "tel"; classeLycee?: boolean }) {
  const router = useRouter()
  const { moi, ouvrirInvitation } = useDroits()
  if (!moi) return null
  // Le pack de la classe, lu dans la règle par classe (regle-classe.ts, ordre 2026-12-02-0910, C8).
  const lyc = classeLycee ?? packParcoursup(moi.classe)
  const retour = typeof window === "undefined" ? "/" : window.location.pathname
  const v = {
    etat_inscrire: !moi.connecte,
    etat_offres: moi.connecte && moi.offre === "gratuit",
    etat_premium: moi.connecte && moi.offre === "mois",
    etat_sup: moi.connecte && moi.offre === "pack" && lyc,
    etat_mas: moi.connecte && moi.offre === "pack" && !lyc,
    voir_invit: () => ouvrirInvitation({ retour }),
    voir_offres: () => versOffres(variante, `/offres?depuis=${moi.reste === 0 ? "mur" : "visite"}&retour=${encodeURIComponent(retour)}`),
    voir_compte: () => router.push("/compte"),
  }
  const Vue = variante === "ordi" ? PastillesOrdi : PastillesTel
  return (
    <div data-parcours={variante} style={{ display: "contents" }}>
      <Vue v={v} />
    </div>
  )
}
