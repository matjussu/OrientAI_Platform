import type { NextConfig } from "next"

import { FOND_DE_CARTE, MAPLIBRE_DOSSIER } from "./src/lib/clairiere/fond-de-carte"

/**
 * En-têtes de sécurité appliqués à toutes les routes — durcissement modéré
 * pour MVP démo INRIA. Strictesse réévaluée post-démo (nonce-based CSP via
 * middleware en P+1 si un audit fine du jury le demande).
 *
 * Notes :
 * - `'unsafe-inline'` et `'unsafe-eval'` sur `script-src` sont nécessaires
 *   pour HMR Next.js dev + Server Actions inline. Acceptable MVP, à tighten
 *   via nonce + strict-dynamic ultérieurement.
 * - `microphone=(self)` autorise la dictée vocale dans `MessageInput.tsx`
 *   (Web Speech API fr-FR). Caméra/géo/payment explicitement refusés.
 * - `connect-src 'self'` : tous les appels API client passent par notre
 *   route Hono `/api/v1/*` (pas d'appel client→OrientIA backend directement).
 *   Seule exception, l'hôte EXACT du magasin Blob du fond de carte (F3) : la
 *   vue agrandie de la fiche y lit le fichier PMTiles par plages.
 *
 * Source de vérité de la liste : si tu ajoutes/retires un header, mets aussi
 * à jour le test snapshot `next.config.test.ts`.
 */
export const SECURITY_HEADERS = [
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      `connect-src 'self' ${FOND_DE_CARTE.hote}`,
      "frame-ancestors 'none'",
      "form-action 'self'",
      "base-uri 'self'",
      "object-src 'none'",
    ].join("; "),
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(self), geolocation=(), payment=()",
  },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
] as const

/**
 * Routes de l'ancienne interface (fb1ca08), retirées par la refonte Clairière : redirigées en 308 vers l'accueil
 * (décision de Jarvis du 16/10, rapport de bascule). L'ancienne barre latérale et l'avis « prototype » pointaient vers
 * /ai-grand-challenge-2026 : des favoris peuvent exister. /calendrier, lui, mène à /echeances (src/app/calendrier).
 */
export const REDIRECTIONS = ["/ai-grand-challenge-2026", "/onboarding", "/recit"].map((source) => ({
  source,
  destination: "/",
  permanent: true,
}))

/**
 * Routes où Stripe s'affiche (étude v2, section 6.4) : la politique s'ouvre là seulement, et le reste du site garde la sienne.
 * Liste du guide de sécurité de Stripe (docs.stripe.com/security/guide, lu le 04/11). `payment=` ouvert à Stripe : sinon
 * `payment=()` interdirait les portefeuilles dans son cadre (supposé d'après la doc, à mesurer sur un vrai téléphone).
 */
export const ENTETES_PAIEMENT = [
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com https://*.js.stripe.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://*.stripe.com",
      "font-src 'self' data:",
      "connect-src 'self' https://api.stripe.com https://*.stripe.com",
      "frame-src https://js.stripe.com https://*.js.stripe.com https://hooks.stripe.com",
      "frame-ancestors 'none'",
      "form-action 'self'",
      "base-uri 'self'",
      "object-src 'none'",
    ].join("; "),
  },
  { key: "Permissions-Policy", value: 'camera=(), microphone=(self), geolocation=(), payment=(self "https://js.stripe.com")' },
] as const

/**
 * Tout le groupe du parcours, pas le seul paiement : la politique est celle du document chargé, et une navigation interne n'en change pas.
 * Mesuré le 05/11 : arrivé sur /offres puis passé à /paiement sans rechargement, Chromium refuse js.stripe.com. Depuis le reste du site, on
 * entre donc dans le groupe par un vrai chargement (entrerParcours, src/lib/parcours/routes.ts).
 */
export const ROUTES_PAIEMENT = ["/inscription/:etape*", "/connexion/:etape*", "/bienvenue/:etape*", "/offres/:etape*", "/paiement/:etape*", "/parent/:jeton*", "/essai-scene/paiement"]

/** Fermés par défaut, décision 14333 : seule la valeur exacte `on` ouvre. Posée ici et nulle part ailleurs : le nom public, écrit à la main, ne contourne rien. */
const comptesOuverts = process.env.CLAIRIERE_COMPTES === "on"

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_CLAIRIERE_COMPTES: comptesOuverts ? "on" : "off",
    // Contrat de reprise (docs/reponse-retrouvee/CONTRACT.md, 2) : fermé par défaut, seule la valeur exacte `on` ouvre.
    NEXT_PUBLIC_CLAIRIERE_REPRISE: process.env.CLAIRIERE_REPRISE === "on" ? "on" : "off",
    // Levier de falsification des lots de reprise, jamais en prod : vide sur un build de production Vercel.
    NEXT_PUBLIC_CLAIRIERE_SABOTAGE_REPRISE: process.env.VERCEL_ENV === "production" ? "" : (process.env.CLAIRIERE_SABOTAGE_REPRISE ?? ""),
  },
  async redirects() {
    return REDIRECTIONS
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [...SECURITY_HEADERS],
      },
      // Après la règle générale : pour une même clé, c'est la dernière règle qui gagne (doc de Next, à vérifier sur la route servie).
      ...(comptesOuverts ? ROUTES_PAIEMENT.map((source) => ({ source, headers: [...ENTETES_PAIEMENT] })) : []),
      // Le cadre de Stripe charge notre police depuis son domaine : il lui faut l'en-tête CORS.
      ...(comptesOuverts ? [{ source: "/fonts/atkinson-hyperlegible-next/:fichier*", headers: [{ key: "Access-Control-Allow-Origin", value: "*" }] }] : []),
      // MapLibre servi par nous (F3), dans un dossier qui porte sa version : contenu immuable. Mesuré le 16/10 (relais
      // journalisé devant next start, deux ouvertures de la vue dans le même navigateur) : avec l'en-tête par défaut de
      // public/ (max-age=0), mêmes octets mais chaque fichier est revalidé, 1 requête 304 à la première ouverture et 5 à
      // la suivante ; avec celui-ci, 0.
      {
        source: `${MAPLIBRE_DOSSIER}/:fichier*`,
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ]
  },
  experimental: {
    // Transitions de navigation (src/lib/clairiere/scene.ts), go de Matteo 12823 (16/10/2026).
    viewTransition: true,
    /**
     * Tree-shaking pour les gros packages — réduit le bundle final + speed-up
     * dev compile. Liste calibrée sur l'inventaire des dépendances utilisées :
     * - `lucide-react` : ~1500 icônes exportées, on en utilise ~50
     * - `@base-ui/react` : primitives shadcn base-nova
     * (`motion`, `react-markdown` et `sonner` retirés le 16/10 avec les anciens écrans : plus importés nulle part.)
     */
    optimizePackageImports: ["lucide-react", "@base-ui/react"],
  },
}

export default nextConfig
