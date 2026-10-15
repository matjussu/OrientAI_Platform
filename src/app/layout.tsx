import type { Metadata } from "next"

import { LienEvitement } from "@/components/clairiere/LienEvitement"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { CompletionsProvider } from "@/contexts/completions-context"
import { ConversationsProvider } from "@/contexts/conversations-context"
import { PossibilitesProvider } from "@/contexts/possibilites-context"
import { ProfileProvider } from "@/contexts/profile-context"

import "./globals.css"

// Refonte Clairière, lot 0 : nom de la plateforme dans les métadonnées ; icônes par convention de fichier
// (src/app/icon.svg, icon.png, apple-icon.png, tirées du symbole officiel). Police : Atkinson Hyperlegible Next
// servie par src/styles/clairiere/police.css (importée dans globals.css), plus aucune police next/font.
export const metadata: Metadata = {
  title: "Clairière",
  description:
    "Plateforme d'orientation augmentée par l'IA pour les étudiants : réponses sourcées, anti-hallucination, accessibilité RGAA 4.1. Aucune inscription, aucun tracking.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="fr">
      <body>
        <LienEvitement />
        <ProfileProvider>
          <CompletionsProvider>
            <ConversationsProvider>
              <TooltipProvider delay={150}>
                <PossibilitesProvider>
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
