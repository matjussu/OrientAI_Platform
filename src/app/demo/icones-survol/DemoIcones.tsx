"use client"

import { useEffect, type ReactNode } from "react"

import { Grain } from "@/components/clairiere/Decor"
import { IcoEnvoyer, IcoLoupe, IcoMicro, IcoPersonne, IcoSignet } from "@/components/clairiere/icones"

import "./demo-icones.css"

/**
 * Démo des animations de survol des six boutons de l'accueil (retour n°3 de Matteo, 16/10) : deux ou trois variantes
 * par icône, chacune dans son contexte réel (champ de question sur le vert de l'accueil, barre latérale). Classes du
 * site (.envoyer, .micro, .nav a i, .hist-tete .ico) et icônes de icones.tsx ; seul le calendrier est redessiné ici,
 * même tracé découpé en trois (corps, trait, anneaux) pour animer les anneaux seuls.
 *
 * Page jetable : la variante choisie sera posée dans le site par un ordre suivant, avec les jetons de mouvement.css.
 */

// Calendrier de icones.tsx (IcoCalendrier), tracé identique, découpé ; la pastille du jour n'existe que pour la
// variante « Un jour s'allume » et reste invisible au repos.
function IcoCalendrierDecoupe() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect className="di-cal-corps" x="3" y="5" width="18" height="16" rx="2" />
      <path className="di-cal-trait" d="M3 10h18" />
      <path className="di-cal-anneaux" d="M8 3v4M16 3v4" />
      <circle className="di-cal-jour" cx="8.5" cy="15.5" r="2.3" fill="#E8B04B" stroke="none" />
    </svg>
  )
}

// Rendez-vous : IcoPersonne plus un cercle de présence autour de la tête, invisible au repos (variante B).
function IcoPersonnePresence() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle className="di-pers-aura" cx="12" cy="8" r="6.5" strokeWidth="1.4" />
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  )
}

interface Variante {
  cle: string
  nom: string
  intention: string
}

const ENVOYER: Variante[] = [
  { cle: "envoyer-a", nom: "Envoyer A : la flèche s'élance", intention: "La flèche monte d'un cran et attend le clic, prête à partir." },
  { cle: "envoyer-b", nom: "Envoyer B : la flèche part et revient", intention: "Elle file vers le haut et réapparaît par le bas : la question s'envoie." },
  { cle: "envoyer-c", nom: "Envoyer C : le bouton s'avance", intention: "Le bouton se soulève, sa lueur d'ocre s'élargit, la flèche suit." },
]
const MICRO: Variante[] = [
  { cle: "micro-a", nom: "Micro A : les ondes", intention: "Deux ondes partent du bouton, comme un son qui se propage." },
  { cle: "micro-b", nom: "Micro B : le micro se lève", intention: "La capsule monte sur son pied : il est prêt à écouter." },
  { cle: "micro-c", nom: "Micro C : il tend l'oreille", intention: "Un léger balancement, comme une oreille qui se tourne vers vous." },
]
const POSSIBILITES: Variante[] = [
  { cle: "poss-a", nom: "Mes possibilités A : le signet se remplit", intention: "Le signet se colore : ce que vous gardez est là." },
  { cle: "poss-b", nom: "Mes possibilités B : le signet se pose", intention: "Il descend se glisser à sa place, comme entre deux pages." },
  { cle: "poss-c", nom: "Mes possibilités C : le ruban s'allonge", intention: "Le ruban s'étire vers le bas, sans bouger son attache." },
]
const ECHEANCES: Variante[] = [
  { cle: "ech-a", nom: "Échéances A : les anneaux se lèvent", intention: "Les deux anneaux montent, comme une page qu'on s'apprête à tourner." },
  { cle: "ech-b", nom: "Échéances B : un jour s'allume", intention: "Une pastille d'ocre apparaît dans la grille : une date vous attend." },
  { cle: "ech-c", nom: "Échéances C : la page se tourne", intention: "Le calendrier se replie un instant depuis sa reliure, puis revient." },
]
const RENDEZ_VOUS: Variante[] = [
  { cle: "rdv-a", nom: "Rendez-vous A : un signe de tête", intention: "La tête s'incline puis se relève : un bonjour discret." },
  { cle: "rdv-b", nom: "Rendez-vous B : présence", intention: "Un halo s'ouvre autour de la tête, comme quelqu'un qui rejoint la visio." },
  { cle: "rdv-c", nom: "Rendez-vous C : il se tourne vers vous", intention: "La silhouette se balance doucement sur ses épaules." },
]
const LOUPE: Variante[] = [
  { cle: "loupe-a", nom: "Loupe A : elle cherche", intention: "Elle décrit un petit cercle, comme un regard qui parcourt la liste." },
  { cle: "loupe-b", nom: "Loupe B : le verre grossit", intention: "Seul le verre s'agrandit, le manche reste en main." },
  { cle: "loupe-c", nom: "Loupe C : elle s'incline", intention: "Elle se penche et reste penchée tant que la souris est dessus." },
]

function Carte({ v, fond, children }: { v: Variante; fond: "champ" | "side"; children: ReactNode }) {
  return (
    <figure className="di-carte" data-variante={v.cle}>
      <div className={`di-scene di-scene-${fond} di-${v.cle}`}>
        <Grain style={{ opacity: ".16" }} />
        {children}
      </div>
      <figcaption>
        <strong>{v.nom}</strong>
        <span>{v.intention}</span>
      </figcaption>
    </figure>
  )
}

function LienNav({ href, icone, libelle, compte }: { href: string; icone: ReactNode; libelle: string; compte?: number }) {
  return (
    <div className="nav">
      <a href={href} data-demo="">
        <i>{icone}</i>
        {libelle}
        {compte !== undefined && <span className="compte">{compte}</span>}
      </a>
    </div>
  )
}

function Groupe({ id, titre, sous, children }: { id: string; titre: string; sous: string; children: ReactNode }) {
  return (
    <section className="di-groupe" aria-labelledby={id}>
      <div className="di-groupe-tete">
        <h2 id={id}>{titre}</h2>
        <p>{sous}</p>
      </div>
      <div className="di-grille">{children}</div>
    </section>
  )
}

export function DemoIcones() {
  // Les liens de la barre latérale portent leur vraie adresse, mais un clic ne quitte pas la démo.
  useEffect(() => {
    const retenir = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest?.("a[data-demo]")) e.preventDefault()
    }
    document.addEventListener("click", retenir)
    return () => document.removeEventListener("click", retenir)
  }, [])

  return (
    <main id="main" className="demo-icones">
      <header className="di-tete">
        <p className="di-surtitre">Démo interne, jamais en production</p>
        <h1>Survol des icônes : une animation par bouton</h1>
        <p>
          Passez la souris sur chaque carte, ou parcourez-les au clavier avec Tab (même animation au focus). Pour chaque
          bouton, gardez la lettre qui vous plaît, par exemple « Envoyer B, Micro A ».
        </p>
        <p>
          Durées et courbes de la charte du mouvement (100 à 420 ms). Au toucher, il n&apos;y a pas de survol : rien ne
          bouge. Avec le réglage « réduire les animations » du système, les déplacements sont retirés.
        </p>
        <label className="di-lent">
          <input id="di-lent" type="checkbox" />
          Ralentir quatre fois, pour bien voir
        </label>
      </header>

      <Groupe id="g-envoyer" titre="Envoyer" sous="Champ de question de l'accueil">
        {ENVOYER.map((v) => (
          <Carte key={v.cle} v={v} fond="champ">
            <div className="champ di-champ">
              <p className="di-champ-texte">Ex. : quelles licences d&apos;informatique près de Lyon ?</p>
              <div className="champ-pied">
                <button className="envoyer" type="button">
                  Envoyer
                  <IcoEnvoyer />
                </button>
              </div>
            </div>
          </Carte>
        ))}
      </Groupe>

      <Groupe id="g-micro" titre="Micro" sous="Champ de question de l'accueil">
        {MICRO.map((v) => (
          <Carte key={v.cle} v={v} fond="champ">
            <div className="champ di-champ">
              <p className="di-champ-texte">Ex. : quelles licences d&apos;informatique près de Lyon ?</p>
              <div className="champ-pied">
                <button className="micro" type="button" aria-label="Dicter votre question">
                  <IcoMicro />
                </button>
              </div>
            </div>
          </Carte>
        ))}
      </Groupe>

      <Groupe id="g-possibilites" titre="Mes possibilités" sous="Barre latérale">
        {POSSIBILITES.map((v) => (
          <Carte key={v.cle} v={v} fond="side">
            <LienNav href="/mes-possibilites" icone={<IcoSignet />} libelle="Mes possibilités" compte={3} />
          </Carte>
        ))}
      </Groupe>

      <Groupe id="g-echeances" titre="Échéances" sous="Barre latérale">
        {ECHEANCES.map((v) => (
          <Carte key={v.cle} v={v} fond="side">
            <LienNav href="/echeances" icone={<IcoCalendrierDecoupe />} libelle="Échéances" />
          </Carte>
        ))}
      </Groupe>

      <Groupe id="g-rdv" titre="Rendez-vous" sous="Barre latérale">
        {RENDEZ_VOUS.map((v) => (
          <Carte key={v.cle} v={v} fond="side">
            <LienNav href="/rendez-vous" icone={v.cle === "rdv-b" ? <IcoPersonnePresence /> : <IcoPersonne />} libelle="Rendez-vous" />
          </Carte>
        ))}
      </Groupe>

      <Groupe id="g-loupe" titre="Loupe" sous="Barre latérale, en tête de « Vos questions »">
        {LOUPE.map((v) => (
          <Carte key={v.cle} v={v} fond="side">
            <div className="hist-tete">
              <p className="side-lib">Vos questions</p>
              <button className="ico" type="button" aria-label="Rechercher dans vos questions">
                <IcoLoupe />
              </button>
            </div>
          </Carte>
        ))}
      </Groupe>
    </main>
  )
}
