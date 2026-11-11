import type { Metadata, Viewport } from "next"

import { LienEvitement } from "@/components/clairiere/LienEvitement"
// PROTOTYPE (branche maquette/reglages-compte, ordre 2026-11-11-0050) : sélecteur des variantes de Réglages et Mon compte, hors production.
import { SelecteurRC } from "@/components/clairiere/prototype-rc/SelecteurRC"
import { CompletionsProvider } from "@/contexts/completions-context"
import { ConversationsProvider } from "@/contexts/conversations-context"
import { DroitsProvider } from "@/contexts/droits-context"
import { PossibilitesProvider } from "@/contexts/possibilites-context"
import { ProfileProvider } from "@/contexts/profile-context"
import { apercu, BASE_APERCU } from "@/lib/apercu"

import "./globals.css"

// Refonte Clairière, lot 0 : nom de la plateforme dans les métadonnées ; icônes par convention de fichier
// (src/app/icon.svg, icon.png, apple-icon.png, tirées du symbole officiel). Police : Atkinson Hyperlegible Next
// servie par src/styles/clairiere/police.css (importée dans globals.css), plus aucune police next/font.
// Aperçu des liens partagés : socle og et carte large de X (src/lib/apercu.ts). Texte de l'aperçu choisi par Matteo
// (14998, 10/11) pour les balises og et twitter ; la balise description, hors de cette décision, est inchangée.
export const metadata: Metadata = {
  metadataBase: BASE_APERCU,
  ...apercu(
    "Clairière",
    "Plateforme d'orientation augmentée par l'IA pour les étudiants : réponses sourcées, anti-hallucination, accessibilité RGAA 4.1. Aucune inscription, aucun tracking.",
    "Posez vos questions d'orientation à Claire, gratuitement.",
  ),
}

// Couleur de la barre du navigateur au téléphone, maintenant que la page va bord à bord (ordre 2026-10-16-2115) : le
// papier des pages (.lecture, #FBF9F3) ; l'accueil, vert, pose la sienne (src/app/page.tsx). Effet sur la barre de
// Safari de l'iPhone non mesuré ici (recette sur le téléphone de Matteo).
export const viewport: Viewport = { themeColor: "#FBF9F3" }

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
              <PossibilitesProvider>
                <DroitsProvider>
                  {children}
                  {process.env.NODE_ENV !== "production" && <SelecteurRC />}
                </DroitsProvider>
              </PossibilitesProvider>
            </ConversationsProvider>
          </CompletionsProvider>
        </ProfileProvider>
      </body>
    </html>
  )
}
