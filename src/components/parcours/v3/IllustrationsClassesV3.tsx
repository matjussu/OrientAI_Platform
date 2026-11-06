"use client"

import { type ReactNode, useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"

import { FAMILLES, PALETTE_V3, feuillu, plan, sapin } from "@/components/clairiere/base/motifs"

/**
 * Inscription au style de la V3 (ordre 2026-11-06-1826, vague 2, chantier a), page des classes, demande 1 de Matteo :
 * « les arbres à l'intérieur font un peu pauvre ». Chaque carte de classe reçoit un motif de la base commune
 * (motifs.tsx, familles de l'accueil V3), un paysage par groupe : les arbres au lycée, les collines pour les deux
 * années après le bac (BTS, BUT, Prépa), le lac pour la licence, la montagne pour le master, la mer pour « Autre ».
 * Les trois variantes d'une famille (celles des trois cartes de l'accueil) distinguent les cartes d'un même groupe.
 *
 * Le dessin des cartes vient de l'atelier par un fichier généré (gen/SceneOrdi.gen.tsx, « ne pas modifier à la main ») :
 * plutôt que de l'éditer, ce composant pose le motif dans chaque carte par un portail, et seulement sous ?style=recent3
 * (monté par ParcoursRoute dans ce seul cas). Les classes elles-mêmes (libellés, valeurs enregistrées, ordre du DOM et
 * des tabulations) ne changent pas. Le motif est décoratif (aria-hidden) : le nom de la classe reste le texte du bouton.
 */
const MOTIF_PAR_CLASSE: Record<string, ReactNode> = {
  Seconde: FAMILLES.arbres.rdv,
  Première: FAMILLES.arbres.possibilites,
  Terminale: FAMILLES.arbres.echeances,
  // Les deux collines de la base n'ont qu'un arbre chacune : quelques arbres de la base (sapin, feuillu) s'y ajoutent,
  // dans le plan de leur colline, pour qu'elles ne fassent pas plus pauvres que les autres cartes (capture du 06/11).
  BTS: (
    <>
      {FAMILLES.collines.possibilites}
      {plan(2, <>{sapin(134, 77, 22, PALETTE_V3.milieu)}{feuillu(150, 75, 20, PALETTE_V3.loin, PALETTE_V3.milieu)}</>)}
    </>
  ),
  BUT: (
    <>
      {FAMILLES.collines.rdv}
      {plan(1, <>{sapin(126, 73, 26, PALETTE_V3.milieu)}{sapin(140, 71, 18, PALETTE_V3.pres)}</>)}
    </>
  ),
  Prépa: FAMILLES.collines.echeances,
  "Licence 1": (
    <>
      {plan(0, sapin(114, 70, 36, PALETTE_V3.loin))}
      {FAMILLES.lac.rdv}
    </>
  ),
  "Licence 2": FAMILLES.lac.possibilites,
  "Licence 3": FAMILLES.lac.echeances,
  "Master 1": FAMILLES.montagne.possibilites,
  "Master 2": FAMILLES.montagne.rdv,
  Autre: FAMILLES.mer.possibilites,
}

const SELECTEUR = '.scene[data-ecran="classe"] button.ca'

export function IllustrationsClassesV3() {
  const ancre = useRef<HTMLSpanElement>(null)
  const [cartes, setCartes] = useState<HTMLElement[]>([])
  useEffect(() => {
    // Le conteneur de la V3 (data-v3-inscription, display: contents) : on n'observe que lui, pas toute la page.
    const zone = ancre.current?.parentElement
    if (!zone) return
    const lire = () => {
      const l = Array.from(zone.querySelectorAll<HTMLElement>(SELECTEUR))
      setCartes((a) => (a.length === l.length && a.every((c, i) => c === l[i]) ? a : l))
    }
    lire()
    const o = new MutationObserver(lire)
    o.observe(zone, { childList: true, subtree: true })
    return () => o.disconnect()
  }, [])
  return (
    <>
      <span ref={ancre} hidden />
      {cartes.map((carte, i) => {
        const motif = MOTIF_PAR_CLASSE[carte.querySelector(".ca-nom")?.textContent?.trim() ?? ""]
        return motif
          ? createPortal(
              <svg className="v3i-motif" viewBox="0 0 160 84" aria-hidden="true" focusable="false">
                {motif}
              </svg>,
              carte,
              `classe-${i}`,
            )
          : null
      })}
    </>
  )
}
