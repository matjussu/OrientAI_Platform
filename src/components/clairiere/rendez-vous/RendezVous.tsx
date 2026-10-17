"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react"

import { useConversations } from "@/contexts/conversations-context"
import { useSummarize } from "@/hooks/use-summarize"
import { serviceCreneaux, PERSONNES, DUREE_MINUTES, type IdPersonne, type Jour } from "@/lib/clairiere/creneaux"
import { jourIso } from "@/lib/clairiere/dates"
import { construireIcs, telechargerIcs } from "@/lib/clairiere/ics"
import { ecrireRendezVous, lireRendezVous, type RendezVous as Rdv } from "@/lib/clairiere/rendez-vous"
import {
  TEXTES_RDV as T,
  barreDate,
  barreQui,
  dateLongueRdv,
  enVisio,
  heureTexte,
  jourAbrege,
  jourHeure,
  libelleHeures,
  libelleJour,
  libelleJours,
  noteLecture,
  numeroJour,
  personne,
  quiRole,
  rendezVousEnregistre,
  resumeTransmis,
  texteConfirme,
  titreConfirme,
  transmisA,
} from "@/lib/clairiere/rendez-vous-textes"

import { Coquille, useCoquille } from "../Coquille"
import { IcoMenu, IcoReplier } from "../icones"

/**
 * Page Rendez-vous, version équipe (atelier : 8.4 Rdv-4-equipe ordinateur, téléphone haut et bas ; 8.5
 * Rdv-5-equipe-confirme ordinateur et téléphone ; grille du mois reprise de 8.1 bis, décision de Jarvis du 15/10 21h30).
 * La version CIO (8.1 à 8.3) est hors refonte (Matteo 12674).
 *
 * Créneaux : ServiceCreneaux (src/lib/clairiere/creneaux.ts), implémentation FICTIVE tant que l'outil réel (Google Agenda
 * avec un compte dédié, Matteo 12752) n'est pas branché. Résumé : route /api/v1/summarize existante (Mistral UE), lu et
 * modifiable ; il ne part pas chez l'outil d'agenda.
 *
 * États sans écran, décidés avec Jarvis (15/10 21h30) : Ella et le premier créneau libre présélectionnés ; « Résumé en
 * cours… » et « Le résumé n'a pas pu être préparé. » ; « Ne rien transmettre » ; pas d'historique, pas de bloc ;
 * « Déplacer ou annuler » ramène à la réservation pré-remplie, le rendez-vous actuel n'est remplacé qu'à la nouvelle
 * réservation, et « Annuler le rendez-vous » l'annule explicitement.
 */

const P = {
  calendrier: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  agenda: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5" />
    </>
  ),
  crayon: (
    <>
      <path d="M4 20h4L19 9l-4-4L4 16v4z" />
      <path d="M14 6l4 4" />
    </>
  ),
  cadenas: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  video: (
    <>
      <rect x="3" y="6" width="13" height="12" rx="2" />
      <path d="M16 10l5-3v10l-5-3" />
    </>
  ),
  personne: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
  document: (
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5M9 13h6M9 17h4" />
    </>
  ),
  bas: <path d="M6 9l6 6 6-6" />,
  gauche: <path d="M15 6l-6 6 6 6" />,
  droite: <path d="M9 6l6 6-6 6" />,
}
const Ico = ({ d }: { d: ReactNode }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
)

const MOIS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"]
const MOIS_MIN = MOIS.map((m) => m.toLowerCase())
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// ---------- État de la page ----------

type Resume = { etat: "aucun" } | { etat: "en-cours" } | { etat: "erreur" } | { etat: "pret"; texte: string }

// Un seul état pour les deux mises en page que la coquille monte ensemble : sinon le résumé serait demandé deux fois
// à Mistral et une réservation faite dans l'une ignorée par l'autre.
function usePage() {
  // Jour local lu au montage, comme la coquille (Coquille.tsx) ; rien de daté n'est rendu avant `pret`.
  const [aujourdhui] = useState(() => new Date())
  const { conversations } = useConversations()
  const resumeur = useSummarize()
  const jour = jourIso(aujourdhui)
  // L'instant, pour le délai minimum de la grille (24 h, Matteo 12755).
  const instant = aujourdhui.getTime()
  const [pret, setPret] = useState(false)
  const [rdv, setRdv] = useState<Rdv | null>(null)
  const [mode, setMode] = useState<"reserver" | "confirme">("reserver")
  const [qui, setQui] = useState<IdPersonne>("ella")
  const [dispo, setDispo] = useState<Jour[]>([])
  const [choix, setChoix] = useState<{ jour: string; heure: string } | null>(null)
  const [vue, setVue] = useState<"semaine" | "mois">("semaine")
  const [mois, setMois] = useState<[number, number] | null>(null)
  const [convId, setConvId] = useState<string | null>(null)
  const [transmettre, setTransmettre] = useState(true)
  const [edite, setEdite] = useState<string | null>(null)
  const [editer, setEditer] = useState(false)
  const [email, setEmail] = useState("")
  const [erreurEmail, setErreurEmail] = useState(false)
  const [envoi, setEnvoi] = useState(false)

  // Lu au montage seulement : le serveur ne voit pas le stockage, et la page dépend du jour du navigateur.
  useEffect(() => {
    const r = lireRendezVous()
    const avenir = r && r.date >= jour ? r : null
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRdv(avenir)
    if (avenir) setMode("confirme")
    setPret(true)
  }, [jour])

  const avecMessages = useMemo(() => conversations.filter((c) => c.messages.some((m) => m.content.trim())), [conversations])
  const conv = avecMessages.find((c) => c.id === convId) ?? avecMessages[0] ?? null

  useEffect(() => {
    let vivant = true
    serviceCreneaux.disponibilites(qui, new Date(instant)).then((d) => {
      if (!vivant) return
      setDispo(d)
      setChoix((c) => {
        const garde = c && d.some((j) => j.date === c.jour && j.heures.includes(c.heure))
        if (garde) return c
        const premier = d.find((j) => j.heures.length)
        return premier ? { jour: premier.date, heure: premier.heures[0] } : null
      })
    })
    return () => {
      vivant = false
    }
  }, [qui, instant])

  const generer = resumeur.generate
  // Un résumé par conversation choisie (route /api/v1/summarize) : l'appel pose son état « en cours » dans l'effet,
  // c'est voulu (une requête réseau à lancer quand la conversation change).
  useEffect(() => {
    if (!conv || mode !== "reserver") return
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEdite(null)
    generer({
      messages: conv.messages.filter((m) => m.content.trim()).slice(-20).map((m) => ({ role: m.role, content: m.content.slice(0, 8000) })),
      conversationTitle: conv.title,
      audience: "counselor",
    })
  }, [conv?.id, mode, generer]) // eslint-disable-line react-hooks/exhaustive-deps

  const resume: Resume = !conv
    ? { etat: "aucun" }
    : edite !== null
      ? { etat: "pret", texte: edite }
      : resumeur.status === "success" && resumeur.summary
        ? { etat: "pret", texte: resumeur.summary }
        : resumeur.status === "error"
          ? { etat: "erreur" }
          : { etat: "en-cours" }

  const jourChoisi = dispo.find((j) => j.date === choix?.jour) ?? null
  const p = personne(qui)
  const resumeEnvoye = conv && transmettre && resume.etat === "pret" ? resume.texte : null

  const reserver = useCallback(async () => {
    if (!choix) return
    if (!EMAIL.test(email.trim())) {
      setErreurEmail(true)
      return
    }
    setEnvoi(true)
    try {
      const { id } = await serviceCreneaux.reserver({ personne: qui, debut: `${choix.jour}T${choix.heure}`, email: email.trim() })
      // Le rendez-vous précédent n'est annulé qu'une fois le nouveau confirmé (Jarvis, 15/10 21h30).
      if (rdv?.reservation) await serviceCreneaux.annuler(rdv.reservation)
      const nouveau = rendezVousEnregistre({ id: qui, jour: choix.jour, heure: choix.heure, resume: resumeEnvoye, conversation: resumeEnvoye ? (conv?.title ?? null) : null, reservation: id })
      ecrireRendezVous(nouveau)
      setRdv(nouveau)
      setMode("confirme")
    } finally {
      setEnvoi(false)
    }
  }, [choix, email, qui, rdv, resumeEnvoye, conv])

  const annulerRdv = useCallback(async () => {
    if (rdv?.reservation) await serviceCreneaux.annuler(rdv.reservation)
    ecrireRendezVous(null)
    setRdv(null)
    setMode("reserver")
  }, [rdv])

  const deplacer = useCallback(() => {
    if (!rdv) return
    const id = PERSONNES.find((x) => x.prenom === rdv.avec)?.id ?? "ella"
    setQui(id)
    if (rdv.debut) setChoix({ jour: rdv.debut.slice(0, 10), heure: rdv.debut.slice(11, 16) })
    setMode("reserver")
    // Setters déclarés : sans eux, le compilateur React (lint preserve-manual-memoization) refuse ce mémo depuis que
    // l'effet des créneaux lit l'instant (mesure du 15/10 : 2 erreurs avec, 0 sans l'instant).
  }, [rdv, setQui, setChoix])

  const changerResumeTransmis = useCallback(
    (texte: string | null) => {
      if (!rdv) return
      const r = { ...rdv, resume: texte, conversation: texte ? rdv.conversation : null }
      ecrireRendezVous(r)
      setRdv(r)
    },
    [rdv],
  )

  const premierMois = dispo[0]?.date
  const moisAffiche: [number, number] = mois ?? (premierMois ? [Number(premierMois.slice(0, 4)), Number(premierMois.slice(5, 7))] : [Number(jour.slice(0, 4)), Number(jour.slice(5, 7))])

  return {
    pret,
    jour,
    mode,
    rdv,
    qui,
    choisirQui: setQui,
    p,
    dispo,
    choix,
    choisirJour: (j: string) => {
      const d = dispo.find((x) => x.date === j)
      if (d?.heures.length) setChoix({ jour: j, heure: d.heures.includes(choix?.heure ?? "") ? choix!.heure : d.heures[0] })
    },
    choisirHeure: (h: string) => choix && setChoix({ ...choix, heure: h }),
    jourChoisi,
    vue,
    basculerVue: () => setVue((v) => (v === "semaine" ? "mois" : "semaine")),
    moisAffiche,
    changerMois: (delta: number) => {
      const [a, m] = moisAffiche
      const d = new Date(a, m - 1 + delta, 1)
      setMois([d.getFullYear(), d.getMonth() + 1])
    },
    conversations: avecMessages,
    conv,
    choisirConv: setConvId,
    resume,
    transmettre,
    basculerTransmettre: () => setTransmettre((t) => !t),
    editer,
    setEditer,
    setEdite,
    email,
    setEmail: (v: string) => {
      setEmail(v)
      setErreurEmail(false)
    },
    erreurEmail,
    envoi,
    reserver,
    annulerRdv,
    deplacer,
    changerResumeTransmis,
    resumeEnvoye,
  }
}

type Page = ReturnType<typeof usePage>
const ContextePage = createContext<Page | null>(null)
const usePageRdv = () => useContext(ContextePage)!

/** Fondus du haut et du bas : montrés quand il reste de la page au-dessus ou au-dessous. */
function useFondus(ref: RefObject<HTMLElement | null>) {
  const [f, setF] = useState({ haut: false, bas: false })
  const lire = useCallback(() => {
    const el = ref.current
    if (!el) return
    const haut = el.scrollTop > 0
    const bas = el.scrollTop + el.clientHeight < el.scrollHeight - 1
    setF((x) => (x.haut === haut && x.bas === bas ? x : { haut, bas }))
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
  useEffect(lire)
  return f
}

const FONDU_HAUT = { position: "absolute", left: "0", right: "0", top: "0", height: "70px", background: "linear-gradient(#FBF9F3 20%, rgba(251,249,243,0))", pointerEvents: "none", zIndex: "2" } as const

// ---------- Blocs de la réservation (8.4) ----------

function AvecQui({ page, tel }: { page: Page; tel: boolean }) {
  const id = tel ? "r-avec-tel" : "r-avec"
  return (
    <section className="bloc-r" aria-labelledby={id}>
      <h2 id={id}>{T.avecQui}</h2>
      <div className="options-r" role="group" aria-labelledby={id} style={tel ? { gridTemplateColumns: "1fr", gap: "8px" } : undefined}>
        {PERSONNES.map((x) => (
          <button key={x.id} className="option-r" type="button" aria-pressed={page.qui === x.id} style={{ alignItems: "center" }} onClick={() => page.choisirQui(x.id)}>
            <span className="av-r" aria-hidden="true" style={{ background: x.couleur }}>
              {x.initiale}
            </span>
            <span>
              <b>{x.prenom}</b>
              <small>{x.role}</small>
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}

function Semaine({ page, tel }: { page: Page; tel: boolean }) {
  const jours = page.dispo.slice(0, 7)
  if (!jours.length) return null
  return (
    <div className="jours" role="group" aria-label={libelleJours(jours[0].date)} style={tel ? { gap: "6px" } : undefined}>
      {jours.map((j) => {
        const complet = j.heures.length === 0
        return (
          <button
            key={j.date}
            className="jour"
            style={tel ? { width: "auto", flex: "1", height: "60px" } : undefined}
            type="button"
            aria-pressed={page.choix?.jour === j.date}
            disabled={complet}
            aria-label={libelleJour(j.date, complet)}
            onClick={() => page.choisirJour(j.date)}
          >
            <small>{jourAbrege(j.date)}</small>
            <b>{numeroJour(j.date)}</b>
          </button>
        )
      })}
    </div>
  )
}

/** Grille du mois de l'atelier 8.1 bis (Rdv-1b-mois), reprise telle quelle pour la version équipe. */
function Mois({ page }: { page: Page }) {
  const [a, m] = page.moisAffiche
  const nb = new Date(a, m, 0).getDate()
  const decalage = (new Date(a, m - 1, 1).getDay() + 6) % 7
  const p2 = (n: number) => String(n).padStart(2, "0")
  const premier = page.dispo[0]?.date ?? page.jour
  const precedentPossible = a * 12 + m > Number(premier.slice(0, 4)) * 12 + Number(premier.slice(5, 7))
  const titre = `${MOIS[m - 1]} ${a}`
  return (
    <>
      <div className="mois-nav-r">
        <button className="ico" type="button" aria-label="Mois précédent" disabled={!precedentPossible} style={precedentPossible ? undefined : { opacity: ".4" }} onClick={() => page.changerMois(-1)}>
          <Ico d={P.gauche} />
        </button>
        <b>{titre}</b>
        <button className="ico" type="button" aria-label="Mois suivant" onClick={() => page.changerMois(1)}>
          <Ico d={P.droite} />
        </button>
      </div>
      <div className="mois-r" role="group" aria-label={titre}>
        {["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."].map((j) => (
          <span key={j} className="jsem" aria-hidden="true">
            {j}
          </span>
        ))}
        {Array.from({ length: decalage }, (_, i) => (
          <span key={`v${i}`} aria-hidden="true" />
        ))}
        {Array.from({ length: nb }, (_, i) => {
          const iso = `${a}-${p2(m)}-${p2(i + 1)}`
          const d = page.dispo.find((x) => x.date === iso)
          const nom = `${i + 1} ${MOIS_MIN[m - 1]}`
          if (!d)
            return (
              <button key={iso} className="jm" type="button" disabled aria-label={`${nom}, indisponible`}>
                {i + 1}
              </button>
            )
          if (!d.heures.length)
            return (
              <button key={iso} className="jm complet" type="button" disabled aria-label={`${nom}, complet`}>
                {i + 1}
              </button>
            )
          return (
            <button key={iso} className="jm" type="button" aria-pressed={page.choix?.jour === iso} aria-label={nom} onClick={() => page.choisirJour(iso)}>
              {i + 1}
            </button>
          )
        })}
      </div>
    </>
  )
}

function Quand({ page, tel }: { page: Page; tel: boolean }) {
  const id = tel ? "r-quand-tel" : "r-quand"
  return (
    <section className="bloc-r" aria-labelledby={id}>
      <div className="bloc-tete-r">
        <h2 id={id}>{T.quand}</h2>
        <button className="lien-r" type="button" aria-expanded={page.vue === "mois"} style={{ border: "0", background: "none", padding: "0", font: "inherit", fontSize: "13.5px", fontWeight: "600", cursor: "pointer" }} onClick={page.basculerVue}>
          <Ico d={P.calendrier} />
          {page.vue === "mois" ? "Voir la semaine" : T.voirLeMois}
        </button>
      </div>
      {page.vue === "mois" ? <Mois page={page} /> : <Semaine page={page} tel={tel} />}
      {page.jourChoisi && page.choix && (
        <div className="heures" role="group" aria-label={libelleHeures(page.choix.jour)}>
          {page.jourChoisi.heures.map((h) => (
            <button key={h} className="heure" type="button" aria-pressed={page.choix?.heure === h} onClick={() => page.choisirHeure(h)}>
              {heureTexte(h)}
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

function Transmet({ page, tel }: { page: Page; tel: boolean }) {
  if (!page.conv) return null
  const id = tel ? "r-transmet-tel" : "r-transmet"
  const r = page.resume
  return (
    <section className="bloc-r" aria-labelledby={id}>
      <h2 id={id}>{T.transmet}</h2>
      {/* Choix de la conversation : le bouton de l'atelier, et un sélecteur natif transparent posé dessus (Jarvis 21h30).
          Le sélecteur est rogné dans sa propre enveloppe : WebKit compte la largeur de l'option la plus longue dans le
          contenu défilant de la page, même sélecteur en position absolue et à largeur fixée (16/10, 390 px, titre de 52
          caractères : .rdv-defile large de 447 px pour 372 visibles, la page glissait de droite à gauche ; Chromium 372).
          Pas sur l'enveloppe du bouton : elle rognait l'anticrénelage de son bord (2 pixels, 8.4 ordinateur et téléphone). */}
      <span style={{ position: "relative", alignSelf: "flex-start", display: "inline-flex", maxWidth: "100%" }}>
        <span className="conv-choix" aria-hidden="true" style={{ maxWidth: "100%" }}>
          <span>
            <small>{T.resumeDe}</small> {page.conv.title}
          </span>
          <Ico d={P.bas} />
        </span>
        <span style={{ position: "absolute", inset: "0", overflow: "hidden" }}>
          <select
            aria-label="Conversation à résumer"
            value={page.conv.id}
            onChange={(e) => page.choisirConv(e.target.value)}
            style={{ position: "absolute", inset: "0", width: "100%", height: "100%", opacity: "0", cursor: "pointer" }}
          >
            {page.conversations.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </span>
      </span>
      {page.transmettre &&
        (page.editer && r.etat !== "en-cours" ? (
          <textarea
            className="resume-r"
            aria-label="Résumé transmis"
            defaultValue={r.etat === "pret" ? r.texte : ""}
            ref={(el) => el?.focus()}
            rows={6}
            style={{ font: "inherit", resize: "vertical" }}
            onBlur={(e) => {
              page.setEdite(e.target.value)
              page.setEditer(false)
            }}
          />
        ) : (
          <p className="resume-r" aria-live="polite">
            {r.etat === "pret" ? r.texte : r.etat === "erreur" ? "Le résumé n'a pas pu être préparé." : "Résumé en cours…"}
          </p>
        ))}
      <div className="resume-actions">
        {page.transmettre && (
          <button className="btn-r" type="button" disabled={r.etat === "en-cours"} onClick={() => page.setEditer(true)}>
            <Ico d={P.crayon} />
            {T.modifier}
          </button>
        )}
        <button className="btn-lien" type="button" onClick={page.basculerTransmettre}>
          {page.transmettre ? T.rienTransmettre : "Transmettre un résumé"}
        </button>
      </div>
      {page.transmettre && (
        <p className="note-r">
          <Ico d={P.cadenas} />
          <span>{noteLecture(page.p)}</span>
        </p>
      )}
    </section>
  )
}

function ChampEmail({ page, tel }: { page: Page; tel: boolean }) {
  const id = tel ? "r-mail-t" : "r-mail"
  return (
    <div className={tel ? "champ-r clair" : "champ-r"}>
      <label htmlFor={id}>{T.email}</label>
      <input
        id={id}
        type="email"
        placeholder={T.placeholder}
        autoComplete="email"
        value={page.email}
        aria-invalid={page.erreurEmail || undefined}
        aria-describedby={page.erreurEmail ? `${id}-err` : undefined}
        onChange={(e) => page.setEmail(e.target.value)}
      />
      {page.erreurEmail && (
        <small id={`${id}-err`} role="alert" style={{ fontSize: "13px", color: tel ? "#9A3B1E" : "#F2C9A8" }}>
          Indiquez une adresse e-mail valide.
        </small>
      )}
    </div>
  )
}

function Recap({ page }: { page: Page }) {
  const c = page.choix
  return (
    // <section> et non <aside> comme l'atelier : un repère complémentaire dans <main> est refusé par axe
    // (landmark-complementary-is-top-level) ; même classe, même rendu.
    <section className="recap-r" aria-label="Votre échange">
      <span className="recap-lib">{T.recapLib}</span>
      {c && (
        <div className="recap-date">
          <b>{dateLongueRdv(c.jour)}</b>
          <span>{jourHeure(c.jour, c.heure)}</span>
        </div>
      )}
      <ul className="recap-liste">
        <li>
          <Ico d={P.video} />
          <span>{enVisio()}</span>
        </li>
        <li>
          <Ico d={P.personne} />
          <span>{quiRole(page.p)}</span>
        </li>
        {page.conv && (
          <li>
            <Ico d={P.document} />
            <span>{page.resumeEnvoye ? resumeTransmis(page.conv.title) : "Aucun résumé transmis"}</span>
          </li>
        )}
      </ul>
      <ChampEmail page={page} tel={false} />
      <button className="btn-reserver creme" type="button" disabled={!c || page.envoi} onClick={page.reserver}>
        {T.reserver}
      </button>
      {page.rdv && (
        <button className="btn-lien" type="button" style={{ alignSelf: "center", color: "#CFDCC6" }} onClick={page.annulerRdv}>
          Annuler le rendez-vous
        </button>
      )}
    </section>
  )
}

// ---------- Confirmation (8.5) ----------

function Confirme({ page, tel }: { page: Page; tel: boolean }) {
  const r = page.rdv!
  const p = PERSONNES.find((x) => x.prenom === r.avec) ?? PERSONNES[0]
  const jour = r.debut?.slice(0, 10) ?? r.date
  const heure = r.debut?.slice(11, 16) ?? "00:00"
  const [editer, setEditer] = useState(false)
  const agenda = () => {
    const ics = construireIcs({
      debut: new Date(`${jour}T${heure}:00`),
      dureeMinutes: r.duree ?? DUREE_MINUTES,
      titre: `Échange avec ${p.prenom}, Clairière`,
      description: `${texteConfirme(p)}${r.resume ? `\n\n${transmisA(p)} :\n${r.resume}` : ""}`,
      lieu: "Visio",
      uid: r.reservation ?? `${jour}-${heure}-${p.id}`,
    })
    telechargerIcs(`clairiere-${jour}.ics`, ics)
  }
  const idT = tel ? "r-ok-tel" : "r-ok"
  const idR = tel ? "r-transmis-tel" : "r-transmis"
  const actions = (
    <div className="pe-actions" style={tel ? { marginTop: "4px" } : undefined}>
      <a
        className="btn-pe plein"
        href={`#agenda-${jour}`}
        onClick={(e) => {
          e.preventDefault()
          agenda()
        }}
      >
        <Ico d={P.agenda} />
        {T.confirme.agenda}
      </a>
      <button className="btn-pe creux" type="button" onClick={page.deplacer}>
        {T.confirme.deplacer}
      </button>
    </div>
  )
  return (
    <>
      {tel ? (
        <section className="prochaine" aria-labelledby={idT} style={{ gridTemplateColumns: "1fr", gap: "12px", padding: "20px 18px 18px", borderRadius: "22px" }}>
          <span className="pe-lib">{T.confirme.lib}</span>
          <div className="pe-quoi" style={{ gap: "4px" }}>
            <span className="pe-date" style={{ fontSize: "32px" }}>
              {dateLongueRdv(jour)}
            </span>
            <h2 id={idT} style={{ fontSize: "18px" }}>
              {titreConfirme(jour, heure, p)}
            </h2>
            <p style={{ fontSize: "14.5px" }}>{texteConfirme(p)}</p>
          </div>
          {actions}
        </section>
      ) : (
        <section className="prochaine" aria-labelledby={idT}>
          <div className="pe-quand">
            <span className="pe-lib">{T.confirme.lib}</span>
            <span className="pe-date">{dateLongueRdv(jour)}</span>
          </div>
          <div className="pe-quoi">
            <h2 id={idT}>{titreConfirme(jour, heure, p)}</h2>
            <p>{texteConfirme(p)}</p>
          </div>
          {actions}
        </section>
      )}
      {r.resume && (
        <section className="bloc-r" aria-labelledby={idR} style={tel ? undefined : { maxWidth: "760px" }}>
          <h2 id={idR}>{transmisA(p)}</h2>
          {editer ? (
            <textarea
              className="resume-r"
              aria-label="Résumé transmis"
              defaultValue={r.resume}
              ref={(el) => el?.focus()}
              rows={6}
              style={{ font: "inherit", resize: "vertical" }}
              onBlur={(e) => {
                page.changerResumeTransmis(e.target.value.trim() || null)
                setEditer(false)
              }}
            />
          ) : (
            <p className="resume-r">{r.resume}</p>
          )}
          <div className="resume-actions">
            <button className="btn-r" type="button" onClick={() => setEditer(true)}>
              <Ico d={P.crayon} />
              {T.modifier}
            </button>
            <button className="btn-lien" type="button" onClick={() => page.changerResumeTransmis(null)}>
              {T.confirme.retirer}
            </button>
          </div>
        </section>
      )}
    </>
  )
}

// ---------- Ordinateur ----------

function PageOrdi() {
  const page = usePageRdv()
  const { repliee, basculerRepli } = useCoquille()
  const ref = useRef<HTMLDivElement>(null)
  const fondus = useFondus(ref)
  const confirme = page.mode === "confirme" && page.rdv
  return (
    <main id="main" tabIndex={-1} style={{ outline: "none", flex: "1", minWidth: "0", display: "flex", flexDirection: "column" }}>
      <section className="poss" aria-labelledby="rdv-titre" style={{ gap: "22px" }}>
        <div ref={ref} className="ech-page rdv-defile" style={{ position: "absolute", inset: "0", overflowY: "auto", scrollbarWidth: "none", padding: "30px 30px 24px", display: "flex", flexDirection: "column", gap: "22px" }}>
          <div className="poss-tete">
            <div>
              <h1 id="rdv-titre">
                {repliee && (
                  <button className="ico titre-bouton" type="button" aria-label="Afficher le menu" onClick={basculerRepli} style={{ marginRight: "8px", verticalAlign: "middle" }}>
                    <IcoReplier />
                  </button>
                )}
                Rendez-vous
              </h1>
              <p>{T.intro}</p>
            </div>
          </div>
          {page.pret &&
            (confirme ? (
              <Confirme page={page} tel={false} />
            ) : (
              <div className="rdv-grille">
                <div className="rdv-blocs" style={{ gap: "18px" }}>
                  <AvecQui page={page} tel={false} />
                  <Quand page={page} tel={false} />
                  <Transmet page={page} tel={false} />
                </div>
                <Recap page={page} />
              </div>
            ))}
        </div>
        {fondus.haut && <div aria-hidden="true" data-fondu="haut" style={FONDU_HAUT} />}
        {fondus.bas && <div aria-hidden="true" data-fondu="bas" style={{ position: "absolute", left: "0", right: "0", bottom: "0", height: "90px", background: "linear-gradient(rgba(251,249,243,0), #FBF9F3 85%)", pointerEvents: "none" }} />}
      </section>
    </main>
  )
}

// ---------- Téléphone ----------

function PageTel() {
  const page = usePageRdv()
  const { ouvrirMenu } = useCoquille()
  const ref = useRef<HTMLDivElement>(null)
  const fondus = useFondus(ref)
  const confirme = page.mode === "confirme" && page.rdv
  const c = page.choix
  return (
    <main id="main-tel" tabIndex={-1} className="lecture" aria-labelledby="rdv-titre-tel" style={{ outline: "none", borderRadius: "30px" }}>
      <div style={{ flex: "none", height: "60px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px", padding: "0 6px", borderBottom: "1px solid #EDE8DC", position: "relative", zIndex: "3", background: "#FBF9F3" }}>
        <button className="ico" type="button" aria-label="Menu" style={{ width: "44px", height: "44px", color: "#1F3D2B" }} onClick={ouvrirMenu}>
          <IcoMenu />
        </button>
        <h1 id="rdv-titre-tel" style={{ margin: "0", flex: "1", minWidth: "0", textAlign: "center", fontSize: "15px", fontWeight: "700" }}>
          Rendez-vous
        </h1>
        <span aria-hidden="true" style={{ width: "44px", height: "44px", flex: "none" }} />
      </div>
      <div style={{ flex: "1", minHeight: "0", overflow: "hidden", position: "relative" }}>
        <div ref={ref} className="ech-page rdv-defile" style={{ position: "absolute", inset: "0", overflowY: "auto", scrollbarWidth: "none", padding: confirme ? "16px 16px 20px" : "16px 16px 100px", display: "flex", flexDirection: "column", gap: "20px" }}>
          {page.pret &&
            (confirme ? (
              <Confirme page={page} tel />
            ) : (
              <>
                <p style={{ margin: "0", fontSize: "15px", lineHeight: "1.45", color: "#4D5C51" }}>{T.intro}</p>
                <AvecQui page={page} tel />
                <Quand page={page} tel />
                <Transmet page={page} tel />
                <ChampEmail page={page} tel />
                {page.rdv && (
                  <button className="btn-lien" type="button" style={{ alignSelf: "flex-start" }} onClick={page.annulerRdv}>
                    Annuler le rendez-vous
                  </button>
                )}
              </>
            ))}
        </div>
        {fondus.haut && <div aria-hidden="true" data-fondu="haut" style={FONDU_HAUT} />}
      </div>
      {page.pret && !confirme && (
        <div className="barre-r">
          <p>
            {c && <b>{barreDate(c.jour, c.heure)}</b>}
            {barreQui(page.p)}
          </p>
          <button className="btn-reserver" type="button" disabled={!c || page.envoi} onClick={page.reserver}>
            {T.reserver}
          </button>
        </div>
      )}
    </main>
  )
}

export function RendezVous() {
  const page = usePage()
  return (
    <ContextePage.Provider value={page}>
      <Coquille
        ordi={<PageOrdi />}
        tel={<PageTel />}
        styleTel={{ position: "relative", overflow: "hidden", background: "#F4F1E8", padding: "8px", display: "flex", flexDirection: "column", gap: "8px" }}
      />
    </ContextePage.Provider>
  )
}
