import type { StyleSpecification } from "maplibre-gl"

/**
 * Fond de carte de la vue agrandie de la fiche (F3, décision de Matteo sur lot2/README.md section 5 ; vignette
 * inchangée, vrai fond dans la vue agrandie seulement, chargé au geste : Jarvis 16/10 18h07).
 *
 * Fichier : extrait Protomaps (build 20261015, OpenStreetMap) de la France métropolitaine au zoom 11, servi par le
 * magasin Vercel Blob clairiere-fond-de-carte (store_EJZV3aHVID01ign1, public, cdg1). Mesuré le 16/10 : sha256 du
 * fichier servi identique à celui de l'extrait local, 487 094 543 octets, sous le plafond de cache de 512 Mo par blob
 * (doc Vercel Blob, usage-and-pricing) ; Range 0-126 rendu en 206 depuis le cache (x-vercel-cache HIT).
 */
export const FOND_DE_CARTE = {
  url: "https://ejzv3ahvid01ign1.public.blob.vercel-storage.com/france-z11-20261015.pmtiles",
  hote: "https://ejzv3ahvid01ign1.public.blob.vercel-storage.com",
  octets: 487_094_543,
  sha256: "36a1572cb91a7528c6e70d7880f3884b511bdbc514d12b5a0b375bfa0e574025",
  zoomMax: 11,
} as const

/**
 * MapLibre est servi par nous, depuis public/, et chargé à l'ouverture de la vue agrandie seulement. Raison mesurée sur
 * la 6.11.2 : son worker est cherché à côté du module (`new URL("./maplibre-gl-worker.mjs", import.meta.url)`) et
 * importe `./maplibre-gl-shared.mjs` ; une fois mis en paquet par Next, le module ne sait plus où est son worker. Les
 * fichiers de public/ sont la copie à l'octet de node_modules (fond-de-carte.test.ts).
 */
export const MAPLIBRE_VERSION = "6.11.2"
export const MAPLIBRE_DOSSIER = `/vendor/maplibre-gl-${MAPLIBRE_VERSION}`
export const MAPLIBRE_FICHIERS = ["maplibre-gl.mjs", "maplibre-gl-shared.mjs", "maplibre-gl-worker.mjs", "maplibre-gl.css", "LICENSE.txt"] as const

/** Métropole et Corse, cadre de l'extrait (bbox de `pmtiles extract`, outils de clairiere-lot2). */
export const CADRE_METROPOLE: [[number, number], [number, number]] = [
  [-5.3, 41.3],
  [9.7, 51.2],
]

/** Rapports de zoom du prototype (`NIVEAUX=[1,6,34]`, prototype-clairiere.html), ici en niveaux de zoom de la carte. */
export const NIVEAUX = [1, 6, 34] as const
export const zoomDuNiveau = (zoomFrance: number, n: number) => zoomFrance + Math.log2(NIVEAUX[n])

/**
 * Échelle de la vue agrandie : le prototype écrit « 10 km » sous un trait qui suit le zoom. Sur un vrai fond, la
 * distance s'adapte pour garder un trait lisible : la plus grande de la liste dont le trait tient en 120 px.
 */
const DISTANCES_KM = [1, 2, 5, 10, 20, 50, 100, 200] as const
export function echelle(lat: number, zoom: number): { km: number; px: number } {
  // Tuiles de 512 px dans MapLibre : mètres par pixel à la latitude donnée.
  const mpp = (40_075_016.686 * Math.cos((lat * Math.PI) / 180)) / (512 * 2 ** zoom)
  const tient = DISTANCES_KM.filter((d) => (d * 1000) / mpp <= 120)
  const km = tient.at(-1) ?? DISTANCES_KM[0]
  return { km, px: Math.max(8, Math.round((km * 1000) / mpp)) }
}

/**
 * Style du fond, aux couleurs de la vue agrandie du prototype (scène #E9EEE3, terre #FBF9F3, trait #B9C9AF). Aucune
 * couche de texte ni d'icône : ni polices ni pictogrammes à servir, et le seul nom affiché est celui de l'épingle,
 * comme dans le prototype.
 */
export function styleFondDeCarte(url: string): StyleSpecification {
  return {
    version: 8,
    sources: {
      fond: { type: "vector", url: `pmtiles://${url}`, attribution: "© OpenStreetMap" },
    },
    layers: [
      { id: "mer", type: "background", paint: { "background-color": "#E9EEE3" } },
      { id: "terre", type: "fill", source: "fond", "source-layer": "earth", paint: { "fill-color": "#FBF9F3" } },
      {
        id: "verdure",
        type: "fill",
        source: "fond",
        "source-layer": "landuse",
        filter: ["in", ["get", "kind"], ["literal", ["park", "forest", "wood", "nature_reserve", "national_park", "grass", "meadow", "farmland"]]],
        paint: { "fill-color": "#EEF2E8" },
      },
      // La couche water porte aussi les rivières en lignes : remplies, elles dessinaient de grands coins à travers la
      // carte (mesuré le 16/10 autour de Toulouse, feature « La Louge », kind river). Surfaces seules, rivières en traits.
      { id: "eau", type: "fill", source: "fond", "source-layer": "water", filter: ["==", ["geometry-type"], "Polygon"], paint: { "fill-color": "#DCE6DA" } },
      {
        id: "rivieres",
        type: "line",
        source: "fond",
        "source-layer": "water",
        filter: ["==", ["geometry-type"], "LineString"],
        paint: { "line-color": "#DCE6DA", "line-width": ["interpolate", ["linear"], ["zoom"], 8, 0.6, 12, 1.6] },
      },
      {
        id: "frontieres",
        type: "line",
        source: "fond",
        "source-layer": "boundaries",
        paint: { "line-color": "#B9C9AF", "line-width": 1.2 },
      },
      {
        id: "routes",
        type: "line",
        source: "fond",
        "source-layer": "roads",
        filter: ["in", ["get", "kind"], ["literal", ["highway", "major_road", "medium_road", "minor_road"]]],
        paint: {
          "line-color": "#E4DFD1",
          "line-width": ["interpolate", ["linear"], ["zoom"], 6, 0.4, 10, 1.2, 13, 2.4],
        },
      },
    ],
  }
}
