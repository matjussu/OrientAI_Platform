"use client"

import "@/styles/clairiere/accueil-v3.css"

import { useEffect, useRef } from "react"

import { CarteV3, CartesV3 } from "../base/cartes"
import { FAMILLES, ICONES_V3 } from "../base/motifs"

import { FOND_V3 } from "./fond-v3.gen"
import { FOND_V3_PORTRAIT } from "./fond-v3-portrait.gen"

/**
 * Pièces de l'accueil de l'ordinateur au style V3 (accueil retenu par Matteo, en prod par l'ordre 2026-11-07-1603). La
 * structure reste celle de main (Accueil.tsx) ; seuls changent la palette, le fond du bloc du haut, les points de la
 * frise (FriseEchelle.tsx depuis l'ordre 2026-11-10-2210) et les cartes d'un visiteur sans compte.
 */

/** Cadre du dessin (gen_fond_v3.py : viewBox 0 0 1600 800, xMidYMax slice) et débord des couches (accueil-v3.css, .v3f-couche). */
const CADRE = { l: 1600, h: 800 }
const DEBORD = 56
/** Le vol d'oiseaux dérive jusqu'à 18 px vers le haut (accueil-v3.css, @keyframes v3f-vol). */
const DERIVE_VOL = 18

/**
 * Ciel du fond (nuages, vol d'oiseaux) : le cadre est calé en bas, donc la part de ciel visible dépend des proportions du
 * bloc. Un élément à cheval sur le bord du haut était coupé net (défaut vu par Jarvis le 07/11 sur la préversion, fenêtre
 * de 1920 x 911 px CSS : nuage de gauche coupé, 35 px visibles ; mesuré aussi pour les oiseaux à 1920 x 760). Il est
 * masqué dans ce cas seulement : entier, il reste ; hors du bloc, il ne se voyait pas. Calcul sur la boîte de mise en
 * page (offsetWidth et offsetHeight), pas sur le rendu, que l'arrivée et la parallaxe déplacent.
 *
 * Le verdict se pose sur la scène (data-coupes : la classe propre de chaque élément coupé), pas sur l'élément : le dessin
 * est remplacé dans le DOM après ce premier jugement (mesuré le 07/11 : les nœuds jugés finissent isConnected=false,
 * la scène reste), et un attribut posé sur lui se perdait.
 */
function useCielEntier(scene: React.RefObject<HTMLDivElement | null>, portrait = false) {
  useEffect(() => {
    const el = scene.current
    if (!el) return
    // Cadre portrait du téléphone (fond-v3-portrait.gen.ts, 600 x 900) : ses couches ne débordent pas (pas de parallaxe).
    const cadre = portrait ? { l: FOND_V3_PORTRAIT.cadre[0], h: FOND_V3_PORTRAIT.cadre[1] } : CADRE
    const debord = portrait ? 0 : DEBORD
    const juger = () => {
      const h = el.offsetHeight
      const s = Math.max((el.offsetWidth + debord) / cadre.l, h / cadre.h)
      const coupes: string[] = []
      for (const f of el.querySelectorAll<SVGGraphicsElement>(".v3f-nuage, .v3f-vol")) {
        const b = f.getBBox()
        const haut = h - (cadre.h - b.y) * s - (f.classList.contains("v3f-vol") ? DERIVE_VOL : 0)
        const bas = h - (cadre.h - b.y - b.height) * s
        // Classe propre : v3f-nuage-1, v3f-nuage-2 (gen_fond_v3.py), v3f-vol.
        if (haut < 0 && bas > 0) coupes.push(f.classList[f.classList.length - 1])
      }
      el.setAttribute("data-coupes", coupes.join(" "))
      // Avant ce premier jugement (rendu serveur, avant l'hydratation), le ciel reste masqué : sans cela, le nuage coupé se
      // voyait le temps de l'hydratation (témoin du 07/11, mesure à 400 ms).
      el.setAttribute("data-ciel", "")
    }
    juger()
    const o = new ResizeObserver(juger)
    o.observe(el)
    return () => o.disconnect()
  }, [scene, portrait])
}

/**
 * Fond du bloc du haut : le 11 en vert (ordre 2026-11-06-1418), dessiné par scripts/clairiere-v3/gen_fond_v3.py. Les
 * plans partagent un cadre calé en bas ; ils se décalent un peu sous la souris (le plus lointain le moins), jamais sous
 * un mouvement réduit. `portrait` : le même 11 vert recomposé pour le téléphone (décision Matteo 14631), même générateur,
 * cadre 600 x 900 ; l'ordinateur ne le passe pas et rend le même DOM qu'avant.
 */
export function FondV3({ portrait = false }: { portrait?: boolean } = {}) {
  const scene = useRef<HTMLDivElement>(null)
  useCielEntier(scene, portrait)
  const fond = portrait ? FOND_V3_PORTRAIT : FOND_V3
  useEffect(() => {
    const el = scene.current
    const bloc = el?.closest<HTMLElement>(".heros")
    if (!el || !bloc || !window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return
    let image = 0
    const bouge = (e: PointerEvent) => {
      const r = bloc.getBoundingClientRect()
      const x = ((e.clientX - r.left) / r.width - 0.5) * 2
      cancelAnimationFrame(image)
      image = requestAnimationFrame(() => el.style.setProperty("--px", x.toFixed(3)))
    }
    const repos = () => el.style.setProperty("--px", "0")
    bloc.addEventListener("pointermove", bouge)
    bloc.addEventListener("pointerleave", repos)
    return () => {
      cancelAnimationFrame(image)
      bloc.removeEventListener("pointermove", bouge)
      bloc.removeEventListener("pointerleave", repos)
    }
  }, [])
  return (
    <div ref={scene} className={portrait ? "v3-scene v3f v3f-portrait" : "v3-scene v3f"} data-fond="11v" aria-hidden="true">
      {fond.couches.map((c, i) => (
        <div
          key={i}
          className={c.role === "soleil" ? "v3f-couche v3f-soleil" : c.role === "ciel" ? "v3f-couche v3f-ciel" : "v3f-couche"}
          style={{ "--d": `${c.profondeur}px`, "--k": i } as React.CSSProperties}
          dangerouslySetInnerHTML={{ __html: c.svg }}
        />
      ))}
    </div>
  )
}

/** Durée de la petite vie jouée au toucher d'une carte (accueil-v3.css, section Téléphone : la plus longue, 1,4 s). */
const DUREE_VIE = 1500
const CIBLES_APPUI = ".raccourci, .acc-date"

/**
 * Toucher au téléphone (ordre 2026-11-07-2016, décision Matteo 14619) : pas de survol, donc au toucher d'une carte un
 * léger appui tant que le doigt est posé (data-appui) et sa petite vie jouée une fois (data-vie : le voilier tangue, le
 * soleil se lève, la vague ondule ; le demi-soleil de la carte de date se lève). Un attribut plutôt que :active, que
 * Safari sur iPhone ne pose pas sans écouteur de toucher (supposé, non vérifié ici : WebKit hors des vérifications).
 * Souris exclue (l'ordinateur garde son survol). Rien sous un mouvement réduit.
 */
export function useAppuiTel(zone: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = zone.current
    if (!el) return
    let tenue: HTMLElement | null = null
    const minuteurs = new Map<HTMLElement, number>()
    const lache = () => {
      tenue?.removeAttribute("data-appui")
      tenue = null
    }
    const pose = (e: PointerEvent) => {
      if (e.pointerType === "mouse" || !window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return
      const carte = (e.target as Element).closest<HTMLElement>(CIBLES_APPUI)
      if (!carte || !el.contains(carte)) return
      lache()
      tenue = carte
      carte.setAttribute("data-appui", "")
      // Rejouée à chaque toucher : l'attribut retiré puis reposé après une mise en page relance l'animation.
      clearTimeout(minuteurs.get(carte))
      carte.removeAttribute("data-vie")
      void carte.offsetWidth
      carte.setAttribute("data-vie", "")
      minuteurs.set(carte, window.setTimeout(() => carte.removeAttribute("data-vie"), DUREE_VIE))
    }
    el.addEventListener("pointerdown", pose)
    window.addEventListener("pointerup", lache)
    window.addEventListener("pointercancel", lache)
    return () => {
      el.removeEventListener("pointerdown", pose)
      window.removeEventListener("pointerup", lache)
      window.removeEventListener("pointercancel", lache)
      for (const m of minuteurs.values()) clearTimeout(m)
    }
  }, [zone])
}

/*
 * Accueil sans compte (ordre 2026-11-06-1535, Matteo 14507) : sous le bloc du haut, les trois cartes de l'écran 1.3 de
 * l'atelier (Raccourcis.tsx, Home-1c-calendrier-vide-ordi), même structure et mêmes textes, portées au style de la V3.
 * Cartes, pastilles et motifs viennent de la base commune (../base). Raccourcis.tsx reste celui d'un compte sans date.
 */
const CARTES = [
  { cle: "possibilites", href: "/mes-possibilites", titre: "Mes possibilités", texte: "Sauvegardez les formations qui vous intéressent pour les retrouver ici.", lien: "Ajouter mes formations" },
  // Phrase retenue par Matteo (ordre 2026-11-06-1603) : pour un visiteur, « aucune date à venir » n'était pas établi, on ne connaît pas sa classe.
  { cle: "echeances", href: "/echeances", titre: "Échéances", texte: "Les dates clés de votre année s'afficheront ici une fois votre classe connue.", lien: "Voir mes échéances" },
  // Texte de main (décision Matteo 12697, 15/10, confirmé à l'ordre 2026-11-06-1603) : le rendez-vous de la prod est avec l'équipe.
  { cle: "rdv", href: "/rendez-vous", titre: "Rendez-vous", texte: "Échangez 20 minutes en visio avec l'équipe de Clairière.", lien: "Prendre rendez-vous" },
] as const

/**
 * Carte Échéances d'un élève connecté dont la classe n'a pas de frise (regle-classe.ts ; ordre 2026-12-02-0910, point C3) :
 * sa classe est connue, la phrase du visiteur serait fausse. Vraie dans les deux cas de la page : dates Mon Master de 2026,
 * ou pas de calendrier national et le renvoi bourse et logement. À juger par Matteo sur capture.
 */
export const TEXTE_ECHEANCES_CLASSE_CONNUE = "Les dates officielles qui concernent votre classe, et où les trouver."

/** Les trois cartes, famille de motifs retenue par Matteo (14524) : la mer. `classeConnue` : la carte Échéances d'un élève connecté. */
export function RaccourcisV3({ classeConnue = false }: { classeConnue?: boolean }) {
  return (
    <CartesV3 label="Pour commencer" style={{ height: "196px", flex: "none" }} famille="mer">
      {CARTES.map((c) => (
        <CarteV3 key={c.cle} cle={c.cle} href={c.href} titre={c.titre} texte={classeConnue && c.cle === "echeances" ? TEXTE_ECHEANCES_CLASSE_CONNUE : c.texte} lien={c.lien} icone={ICONES_V3[c.cle]} motif={FAMILLES.mer[c.cle]} />
      ))}
    </CartesV3>
  )
}
