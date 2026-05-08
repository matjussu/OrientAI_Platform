import type { Metadata } from "next"

import { OnboardingClient } from "./onboarding-client"

export const metadata: Metadata = {
  title: "Bienvenue sur OrientAI",
  description:
    "Deux questions pour adapter les suggestions à votre situation. Aucune donnée n'est partagée sans votre accord.",
}

export default function OnboardingPage() {
  return <OnboardingClient />
}
