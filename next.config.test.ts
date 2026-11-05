import { readFileSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it, vi } from "vitest"

import nextConfig, { ENTETES_PAIEMENT, REDIRECTIONS, ROUTES_PAIEMENT, SECURITY_HEADERS } from "./next.config"

/**
 * Tests snapshot + assertions ciblées sur la config Next 16 hardening
 * (cf next.config.ts). Vitest snapshot évite Playwright E2E pour vérifier des
 * headers statiques (over-engineering — décision Jarvis 2026-05-13).
 *
 * Régénérer le snapshot si ajout/retrait d'un header :
 *   pnpm vitest run next.config.test.ts -u
 */
describe("next.config.ts hardening", () => {
  it("exposes 6 SECURITY_HEADERS entries", () => {
    expect(SECURITY_HEADERS).toHaveLength(6)
  })

  it("matches snapshot of SECURITY_HEADERS", () => {
    expect(SECURITY_HEADERS).toMatchSnapshot()
  })

  it("CSP includes default-src 'self', frame-ancestors 'none', object-src 'none'", () => {
    const csp = SECURITY_HEADERS.find((h) => h.key === "Content-Security-Policy")
    expect(csp).toBeDefined()
    expect(csp!.value).toContain("default-src 'self'")
    expect(csp!.value).toContain("frame-ancestors 'none'")
    expect(csp!.value).toContain("object-src 'none'")
    expect(csp!.value).toContain("base-uri 'self'")
    // Pas de wildcard '*' nulle part — tout est explicit self ou data:
    expect(csp!.value).not.toMatch(/(^|\s)\*/)
  })

  it("connect-src : 'self' et le seul hôte exact du magasin du fond de carte (F3)", () => {
    const csp = SECURITY_HEADERS.find((h) => h.key === "Content-Security-Policy")!.value
    const connect = csp.split("; ").find((d) => d.startsWith("connect-src "))
    expect(connect).toBe("connect-src 'self' https://ejzv3ahvid01ign1.public.blob.vercel-storage.com")
  })

  it("HSTS uses 2-year max-age + includeSubDomains + preload", () => {
    const hsts = SECURITY_HEADERS.find((h) => h.key === "Strict-Transport-Security")
    expect(hsts).toBeDefined()
    expect(hsts!.value).toContain("max-age=63072000") // 2 ans (jours × 86400)
    expect(hsts!.value).toContain("includeSubDomains")
    expect(hsts!.value).toContain("preload")
  })

  it("Permissions-Policy allows microphone=(self) only, denies camera/geo/payment", () => {
    const perms = SECURITY_HEADERS.find((h) => h.key === "Permissions-Policy")
    expect(perms).toBeDefined()
    // microphone autorisé pour SpeechRecognition fr-FR (MessageInput.tsx)
    expect(perms!.value).toContain("microphone=(self)")
    // camera, geolocation, payment explicitement refusés
    expect(perms!.value).toContain("camera=()")
    expect(perms!.value).toContain("geolocation=()")
    expect(perms!.value).toContain("payment=()")
  })

  it("X-Frame-Options DENY + X-Content-Type-Options nosniff + Referrer-Policy strict-origin", () => {
    expect(
      SECURITY_HEADERS.find((h) => h.key === "X-Frame-Options")?.value,
    ).toBe("DENY")
    expect(
      SECURITY_HEADERS.find((h) => h.key === "X-Content-Type-Options")?.value,
    ).toBe("nosniff")
    expect(
      SECURITY_HEADERS.find((h) => h.key === "Referrer-Policy")?.value,
    ).toBe("strict-origin-when-cross-origin")
  })

  it("headers() wires SECURITY_HEADERS pour toutes les routes via /(.*)", async () => {
    // Comptes ouverts : fermés, ces routes n'ont pas de politique à part (`comptes/__tests__/interrupteur.test.tsx`).
    vi.resetModules()
    process.env.CLAIRIERE_COMPTES = "on"
    const ouvert = (await import("./next.config")).default
    delete process.env.CLAIRIERE_COMPTES
    const headers = await ouvert.headers!()
    expect(headers[0].source).toBe("/(.*)")
    expect(headers[0].headers).toEqual(SECURITY_HEADERS)
    // Routes de paiement, après la règle générale : Stripe ne s'ouvre que là (étude v2, 6.4).
    const paiement = headers.filter((h) => ROUTES_PAIEMENT.includes(h.source))
    expect(paiement.map((h) => h.source)).toEqual(ROUTES_PAIEMENT)
    for (const h of paiement) expect(h.headers).toEqual(ENTETES_PAIEMENT)
    expect(headers[0].headers.find((h) => h.key === "Permissions-Policy")?.value).toContain("payment=()")
    expect(JSON.stringify(headers[0].headers)).not.toContain("stripe")
    // Cache immuable du seul dossier versionné de MapLibre (F3).
    expect(headers.at(-1)).toEqual({ source: "/vendor/maplibre-gl-6.11.2/:fichier*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] })
  })

  it("optimizePackageImports cible les gros packages tree-shake-friendly", () => {
    const optims = nextConfig.experimental?.optimizePackageImports
    expect(optims).toEqual(["lucide-react", "@base-ui/react"])
    // Chaque paquet listé doit être une dépendance déclarée : la liste nommait encore motion, react-markdown et sonner
    // après leur dernier import (16/10).
    const dependances = Object.keys(JSON.parse(readFileSync(join(__dirname, "package.json"), "utf8")).dependencies)
    for (const p of optims ?? []) expect(dependances, p).toContain(p)
  })
})

describe("routes retirées de l'ancienne interface (décision Jarvis 16/10)", () => {
  it("redirigées en 308 vers l'accueil, et rien d'autre", async () => {
    expect(await nextConfig.redirects?.()).toEqual([
      { source: "/ai-grand-challenge-2026", destination: "/", permanent: true },
      { source: "/onboarding", destination: "/", permanent: true },
      { source: "/recit", destination: "/", permanent: true },
    ])
    expect(REDIRECTIONS.every((r) => r.permanent)).toBe(true)
  })
})
