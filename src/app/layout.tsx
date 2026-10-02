import type { Metadata } from "next"
import { Geist_Mono, Inter, Instrument_Serif } from "next/font/google"

import { OnboardingGate } from "@/components/onboarding/OnboardingGate"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { CompletionsProvider } from "@/contexts/completions-context"
import { ConversationsProvider } from "@/contexts/conversations-context"
import { PossibilitesProvider } from "@/contexts/possibilites-context"
import { ProfileProvider } from "@/contexts/profile-context"

import "./globals.css"

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
})

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
})

// TODO Marianne — `next/font/google` TypeScript bindings ne typent pas Marianne
// (version courante du package). Fallback Inter pour V1 page `/ai-grand-challenge-2026`
// (validation Matteo Q1 ordre 2026-05-14-1722 : "Inter fallback acceptable").
// Future iteration : `next/font/local` avec woff2 Marianne self-hosted (download
// depuis https://fonts.google.com/specimen/Marianne ou DSFR Etalab) + élargir
// CSP `font-src` si Google Fonts CDN choisi à la place du self-host.

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

export const metadata: Metadata = {
  title: "OrientAI — L'humain au centre, la technologie comme boussole",
  description:
    "Plateforme d'orientation augmentée par l'IA pour les étudiants : réponses sourcées, anti-hallucination, accessibilité RGAA 4.1. Aucune inscription, aucun tracking.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "256x256" },
    ],
    apple: { url: "/apple-icon.png", type: "image/png", sizes: "256x256" },
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="fr"
      className={`${inter.variable} ${instrumentSerif.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <a
          href="#main"
          className="sr-only z-50 m-2 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-2 focus:top-2"
        >
          Aller au contenu principal
        </a>
        <ProfileProvider>
          <CompletionsProvider>
            <ConversationsProvider>
              <TooltipProvider delay={150}>
                <PossibilitesProvider>
                  <OnboardingGate />
                  {children}
                </PossibilitesProvider>
              </TooltipProvider>
            </ConversationsProvider>
          </CompletionsProvider>
        </ProfileProvider>
        <Toaster position="bottom-right" richColors closeButton />
      </body>
    </html>
  )
}
