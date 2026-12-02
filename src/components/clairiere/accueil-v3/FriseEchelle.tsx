"use client"

import Link from "next/link"
import { useLayoutEffect, useMemo, useRef, useState } from "react"

import { jourIso, type DateClairiere } from "@/lib/clairiere/dates"
import { cransDegages, echelle, grouperParJour, placerDrapeaux, soleilLeve, type Drapeau } from "@/lib/clairiere/echelle"

/**
 * Frise « Vos dates » de l'accueil de l'ordinateur, dessin Échelle (choix de Matteo 15040, ordre 2026-11-10-2210 ;
 * prototype de l'ordre 2101, branche maquette/frise-accueil). Le trait est le temps : il commence aujourd'hui (petit
 * trait vertical et mot « aujourd'hui » au bord gauche) et finit un peu après la dernière date ; chaque date est posée
 * à sa vraie place, un cran par début de mois. Le texte d'une date est un drapeau accroché à son soleil, au-dessus ou
 * en dessous du trait, vers la droite ou la gauche : placerDrapeaux (echelle.ts) choisit, sur les largeurs mesurées,
 * une place où aucun texte n'en touche un autre. Mêmes données et même lien que la frise de main ; seul ajout de
 * contenu, le mot « aujourd'hui » (ordre 2210, point 2). Géométrie : accueil-v3.css, section « Frise Échelle ».
 * Les dates d'un même jour (un rendez-vous le jour d'une date Parcoursup) forment un seul drapeau (grouperParJour,
 * ordre 2026-11-11-2131, casse 7 du rapport break-ui).
 */
/** `mention` : le mot des dates reportées d'une autre année (regle-classe.ts ; éteint par Matteo 16271), à côté du titre. */
export function FriseEchelle({ id, dates, aujourdhui, heureRdv, mention = null }: { id: string; dates: DateClairiere[]; aujourdhui: Date; heureRdv: string | null; mention?: string | null }) {
  const jour = jourIso(aujourdhui)
  const cle = dates.map((d) => d.date + d.quoi).join(",")
  // eslint-disable-next-line react-hooks/exhaustive-deps -- la clé résume les dates
  const jalons = useMemo(() => grouperParJour(dates), [cle])
  const { x, crans } = useMemo(() => echelle(jour, jalons.map((d) => d.date)), [jour, jalons])
  const zone = useRef<HTMLDivElement>(null)
  const [plan, setPlan] = useState<{ drapeaux: Drapeau[]; serre: boolean; largeur: number } | null>(null)

  // Placement mesuré avant la première peinture, puis à chaque changement de largeur. En petit corps (data-serre) si
  // aucune place ne tient au corps normal : on mesure d'abord au corps normal, puis, au besoin, au petit.
  useLayoutEffect(() => {
    const el = zone.current
    if (!el) return
    const calculer = () => {
      const mesurer = () => {
        const w = el.clientWidth
        const textes = [...el.querySelectorAll<HTMLElement>(".ech-texte")]
        // Un texte ne dépasse jamais le plus grand côté de son soleil : plus large, il ne tiendrait d'aucun côté et
        // sortait de la fenêtre (rejeu break-ui du 11/11, jeu « Contenu » à 1024 px : deux dates du 1er juin réunies,
        // défilement de côté). Borné, il finit en points de suspension (accueil-v3.css). Sans effet sur un texte qui tient.
        textes.forEach((t, i) => {
          const px = (x[i] ?? 0) * w
          t.style.maxWidth = `${Math.max(px, w - px)}px`
        })
        const auj = el.querySelector<HTMLElement>(".ech-auj")
        return placerDrapeaux(
          x.map((v, i) => ({ px: v * w, largeur: textes[i]?.offsetWidth ?? 0 })),
          w,
          auj ? [{ cote: "bas", g: 0, d: auj.offsetWidth }] : [],
        )
      }
      el.removeAttribute("data-serre")
      let p = mesurer()
      if (p.serre) {
        el.setAttribute("data-serre", "")
        p = mesurer()
      }
      setPlan({ drapeaux: p.drapeaux, serre: el.hasAttribute("data-serre"), largeur: el.clientWidth })
    }
    calculer()
    const o = new ResizeObserver(calculer)
    o.observe(el)
    return () => o.disconnect()
  }, [x])

  return (
    <section className="frise ech" aria-labelledby={`fr-${id}`} style={{ height: "196px", flex: "none" }}>
      <div className="frise-tete">
        <h2 id={`fr-${id}`}>
          Vos dates
          {mention && <span data-mention-report="" style={{ fontWeight: "400", fontSize: ".8em", opacity: ".75" }}>{` (${mention})`}</span>}
        </h2>
        <Link href="/echeances">
          {"Calendrier complet "}
          <span aria-hidden="true" className="fleche">→</span>
        </Link>
      </div>
      <div ref={zone} className="ech-zone" data-serre={plan?.serre || undefined}>
        <div className="ech-trait" aria-hidden="true">
          {/* Aucun cran sous un soleil : le soleil marque déjà ce jour (ordre 2026-11-11-1246). Avant la mesure, aucun cran. */}
          {(plan ? cransDegages(crans, x, plan.largeur) : []).map((c) => (
            <i key={c} className="ech-cran" style={{ "--x": c } as React.CSSProperties} />
          ))}
        </div>
        <span className="ech-auj" aria-hidden="true">aujourd&apos;hui</span>
        <ol className="ech-dates">
          {jalons.map((d, i) => {
            const p = plan?.drapeaux[i] ?? { cote: i % 2 ? "bas" : "haut", ancre: "debut" }
            const prochaine = i === 0
            return (
              <li
                key={d.date}
                className="ech-date"
                data-cote={p.cote}
                data-ancre={p.ancre}
                data-prochaine={prochaine || undefined}
                style={{ "--x": x[i] } as React.CSSProperties}
              >
                <i className="ech-soleil" data-leve={(prochaine && soleilLeve(jour, d.date)) || undefined} aria-hidden="true" />
                <span className="ech-texte">
                  <span className="ech-jour">
                    {d.libelle}
                    {d.rdv && heureRdv && <span className="ech-heure">{` ${heureRdv}`}</span>}
                  </span>
                  <span className="ech-quoi">{d.quoi}</span>
                </span>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
