"use client"

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react"
import type { Map as CarteMapLibre } from "maplibre-gl"

import { projeter } from "@/lib/clairiere/fiche"
import { CADRE_METROPOLE, FOND_DE_CARTE, MAPLIBRE_DOSSIER, NIVEAUX, echelle, styleFondDeCarte, zoomDuNiveau } from "@/lib/clairiere/fond-de-carte"

/**
 * Vue agrandie de la carte, ouverte depuis la vignette de la fiche (F3). Échap et le retour sont tenus par la fiche, qui
 * rend aussi son contenu inerte pendant l'ouverture. L'atelier ne la dessine pas ; le prototype la
 * dessine (`carte-grande`) : retour, ville, zoom, épingle nommée, échelle ; elle s'ouvre depuis la vignette, montre la
 * France puis zoome sur le lieu (240 ms, puis 420 ms ; mouvement réduit : directement zoomée).
 *
 * Fond : le contour SVG du prototype tout de suite, puis le vrai fond (MapLibre + PMTiles sur notre magasin Blob) dès
 * qu'il est prêt. MapLibre n'est chargé qu'ici, au geste de l'élève. Si le fond ne vient pas (Blob coupé, fichier
 * absent ou illisible), la vue reste sur le contour du prototype, sans message : c'est le repli.
 *
 * Écarts avec le prototype : pas de « Ouvrir dans Plans » ni d'épingle cliquable (rien n'envoie la position à un tiers
 * sans décision, Jarvis 16/10 18h07) ; une seule épingle, celle de la formation (les autres lieux de la réponse
 * demanderaient leurs fiches) ; la carte ne se déplace qu'aux boutons de zoom, comme le prototype ; mention
 * « © OpenStreetMap » (licence ODbL).
 */

const CONTOUR_FRANCE =
  "M74.0 3.5 L82.1 7.8 L91.9 18.5 L98.2 19.2 L108.5 25.6 L117.3 30.5 L131.0 33.4 L125.1 52.5 L118.3 55.4 L110.5 69.6 L117.3 76.7 L118.8 88.0 L118.3 98.0 L124.1 106.5 L121.7 107.9 L115.3 115.7 L108.5 116.4 L103.1 113.6 L95.8 112.2 L88.9 110.8 L81.1 123.5 L81.6 126.0 L67.4 125.0 L65.0 123.5 L56.7 122.1 L45.0 120.7 L33.4 112.6 L35.7 111.0 L38.6 95.1 L39.6 80.9 L39.6 73.1 L30.3 63.9 L29.3 57.5 L21.5 54.0 L17.6 51.1 L7.8 49.7 L4.4 46.9 L4.9 41.2 L11.7 36.9 L31.3 37.6 L36.2 37.6 L32.7 22.7 L35.2 23.4 L39.1 27.7 L47.9 28.4 L51.8 25.6 L54.7 22.0 L61.6 19.2 L66.5 12.8 L68.9 5.0 Z"
const CONTOUR_CORSE = "M142.7 117.9 L144.2 123.5 L143.2 132.1 L140.8 140.6 L136.8 137.7 L134.9 132.1 L135.9 123.5 L141.7 121.4 Z"

const DUREE_OUVERTURE = 240
const DUREE_ZOOM = 420
// Courbe « déplacement » du prototype, cubic-bezier(0.77, 0, 0.175, 1), approchée pour l'animation de la carte.
const deplacement = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const mouvementReduit = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

export interface LieuCarte {
  lat: number
  lon: number
  /** Titre de la vue, comme la vignette : « Toulouse (31) ». */
  titre: string
  /** Épingle : établissement, puis commune. */
  nom: string
  detail: string
}

export interface PropsCarteAgrandie {
  lieu: LieuCarte
  /** Point de départ de l'ouverture (centre de la vignette), en pourcentage de la fiche. */
  origine: { x: number; y: number }
  fermer: () => void
  /** Injection pour les vérifications ; par défaut le fichier du magasin. */
  url?: string
}

type Fond = "contour" | "carte"

const BOUTON: CSSProperties = { fontFamily: "inherit" }
const Svg = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
)

export function CarteAgrandie({ lieu, origine, fermer, url = FOND_DE_CARTE.url }: PropsCarteAgrandie) {
  const scene = useRef<HTMLDivElement>(null)
  const conteneur = useRef<HTMLDivElement>(null)
  const retour = useRef<HTMLButtonElement>(null)
  const carte = useRef<CarteMapLibre | null>(null)
  const zoomFrance = useRef(0)
  const [niveau, setNiveau] = useState(0)
  const niveauCourant = useRef(0)
  const fondPose = useRef(false)
  useEffect(() => {
    niveauCourant.current = niveau
  })
  const [fond, setFond] = useState<Fond>("contour")
  const [taille, setTaille] = useState({ l: 0, h: 0 })
  const [pin, setPin] = useState<{ x: number; y: number } | null>(null)
  const [ech, setEch] = useState<{ km: number; px: number }>({ km: 10, px: 8 })

  useEffect(() => retour.current?.focus(), [])

  // Taille de la scène : le contour du prototype se cadre sur elle.
  useLayoutEffect(() => {
    const el = scene.current
    if (!el) return
    const mesurer = () => setTaille({ l: el.clientWidth, h: el.clientHeight })
    mesurer()
    const ro = new ResizeObserver(mesurer)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Ouverture : la France, puis le zoom sur le lieu après l'ouverture (prototype : zoomer(app,2) à --d-moyen).
  useEffect(() => {
    const t = setTimeout(() => setNiveau(2), mouvementReduit() ? 0 : DUREE_OUVERTURE)
    return () => clearTimeout(t)
  }, [])

  // Vrai fond : chargé ici seulement. Toute panne laisse le contour (repli), sans erreur à la console.
  useEffect(() => {
    let fini = false
    let protocole: string | null = null
    let maplibre: typeof import("maplibre-gl") | null = null
    ;(async () => {
      try {
        if (!document.querySelector(`link[data-maplibre]`)) {
          const l = document.createElement("link")
          l.rel = "stylesheet"
          l.href = `${MAPLIBRE_DOSSIER}/maplibre-gl.css`
          l.dataset.maplibre = ""
          document.head.appendChild(l)
        }
        const [ml, pm] = await Promise.all([
          import(/* webpackIgnore: true */ /* turbopackIgnore: true */ `${MAPLIBRE_DOSSIER}/maplibre-gl.mjs`) as Promise<typeof import("maplibre-gl")>,
          import("pmtiles"),
        ])
        if (fini || !conteneur.current) return
        maplibre = ml
        // Lecture de l'en-tête d'abord : un fichier absent ou illisible se voit ici, avant la carte.
        const archive = new pm.PMTiles(url)
        await archive.getHeader()
        if (fini || !conteneur.current) return
        const p = new pm.Protocol()
        p.add(archive)
        protocole = "pmtiles"
        ml.addProtocol(protocole, p.tile)
        const m = new ml.Map({
          container: conteneur.current,
          style: styleFondDeCarte(url),
          bounds: CADRE_METROPOLE,
          fitBoundsOptions: { padding: 12 },
          interactive: false,
          attributionControl: false,
          maxZoom: 14,
          fadeDuration: 0,
        })
        carte.current = m
        // Le cadre de la France donne le zoom du niveau 0 ; la carte part ensuite du niveau déjà atteint par le contour,
        // sans repasser par la France : sinon elle demande puis annule les tuiles de chaque zoom traversé (32 requêtes
        // annulées sur 55 au premier passage du 16/10, Chromium).
        zoomFrance.current = m.getZoom()
        if (niveauCourant.current > 0) m.jumpTo({ center: [lieu.lon, lieu.lat], zoom: zoomDuNiveau(zoomFrance.current, niveauCourant.current) })
        // Écouter « error » remplace le journal par défaut de MapLibre : une tuile manquée ne va pas à la console.
        m.on("error", () => {})
        m.once("load", () => {
          if (!fini) setFond("carte")
        })
      } catch {
        // Repli : le contour du prototype reste affiché.
      }
    })()
    return () => {
      fini = true
      carte.current?.remove()
      carte.current = null
      if (protocole && maplibre) maplibre.removeProtocol(protocole)
    }
  }, [url, lieu.lat, lieu.lon])

  // Contour du prototype : cadre et zoom (fonction zoomer du prototype).
  const s0 = taille.l && taille.h ? Math.min(taille.l / 150, taille.h / 145) * 0.92 : 0
  const sc = s0 * NIVEAUX[niveau]
  const [px, py] = projeter(lieu.lat, lieu.lon)
  const centre = niveau === 0 ? [75, 72] : [px, py]
  const tx = taille.l / 2 - centre[0] * sc
  const ty = taille.h / 2 - centre[1] * sc

  // Vrai fond : même niveau, animé (ou direct en mouvement réduit) ; l'épingle et l'échelle suivent.
  const suivre = useCallback(() => {
    const m = carte.current
    if (!m) return
    const q = m.project([lieu.lon, lieu.lat])
    setPin({ x: q.x, y: q.y })
    setEch(echelle(lieu.lat, m.getZoom()))
  }, [lieu.lat, lieu.lon])
  useEffect(() => {
    const m = carte.current
    if (fond !== "carte" || !m) return
    m.on("move", suivre)
    // Premier passage après l'arrivée du fond : la carte est déjà au bon niveau ; ensuite, chaque zoom est animé.
    const duree = !fondPose.current || mouvementReduit() ? 0 : DUREE_ZOOM
    fondPose.current = true
    if (niveau === 0) {
      const cam = m.cameraForBounds(CADRE_METROPOLE, { padding: 12 })
      if (cam) m.easeTo({ ...cam, duration: duree, easing: deplacement })
    } else {
      m.easeTo({ center: [lieu.lon, lieu.lat], zoom: zoomDuNiveau(zoomFrance.current, niveau), duration: duree, easing: deplacement })
    }
    suivre()
    return () => {
      m.off("move", suivre)
    }
  }, [fond, niveau, lieu.lat, lieu.lon, suivre])

  const surCarte = fond === "carte" && pin
  const pos = surCarte ? pin : { x: px * sc + tx, y: py * sc + ty }
  const largeurEchelle = surCarte ? ech.px : Math.max(8, 1.28 * sc)
  const texteEchelle = surCarte ? `${ech.km} km` : "10 km"

  return (
    <div
      className="carte-grande"
      data-sans-glisser=""
      role="group"
      aria-label={`Carte : ${lieu.titre}`}
      style={{ "--ox": `${origine.x}%`, "--oy": `${origine.y}%` } as CSSProperties}
    >
      <div className="cg-tete">
        <button ref={retour} className="ico" type="button" aria-label="Revenir à la fiche" style={BOUTON} onClick={fermer}>
          <Svg d="M15 6l-6 6 6 6" />
        </button>
        <b>{lieu.titre}</b>
        <span className="cg-zoom">
          <button className="ico" type="button" aria-label="Dézoomer" style={BOUTON} disabled={niveau === 0} onClick={() => setNiveau((n) => Math.max(0, n - 1))}>
            <Svg d="M5 12h14" />
          </button>
          <button className="ico" type="button" aria-label="Zoomer" style={BOUTON} disabled={niveau === NIVEAUX.length - 1} onClick={() => setNiveau((n) => Math.min(NIVEAUX.length - 1, n + 1))}>
            <Svg d="M12 5v14M5 12h14" />
          </button>
        </span>
      </div>
      <div ref={scene} className="cg-scene" data-niveau={niveau} data-fond={fond}>
        <svg className="cg-svg" aria-hidden="true" viewBox={`0 0 ${taille.l || 1} ${taille.h || 1}`}>
          <g style={{ transformOrigin: "0 0", transform: `translate(${tx}px,${ty}px) scale(${sc})` }}>
            <path d={CONTOUR_FRANCE} fill="#FBF9F3" stroke="#B9C9AF" strokeWidth="1.2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
            <path d={CONTOUR_CORSE} fill="#FBF9F3" stroke="#B9C9AF" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
          </g>
        </svg>
        {/* Conteneur de MapLibre dans un cadre : sa feuille de style (hors couche, donc prioritaire) le pose en
            position relative. */}
        <div className="cg-fond" aria-hidden="true">
          <div ref={conteneur} style={{ width: "100%", height: "100%" }} />
        </div>
        <div className="cg-pins">
          <div className="cg-pin" style={{ left: `${pos.x}px`, top: `${pos.y}px` }}>
            <span className="etiquette">
              {lieu.nom}
              <small>{lieu.detail}</small>
            </span>
            <span className="point" />
          </div>
        </div>
        <div className="cg-echelle" aria-hidden="true">
          <i style={{ width: `${largeurEchelle}px` }} />
          <span>{texteEchelle}</span>
        </div>
        {fond === "carte" && (
          <a className="cg-osm" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
            © OpenStreetMap
          </a>
        )}
      </div>
    </div>
  )
}
