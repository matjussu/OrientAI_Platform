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

const nextConfig: NextConfig = {
  async redirects() {
    return REDIRECTIONS
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [...SECURITY_HEADERS],
      },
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
