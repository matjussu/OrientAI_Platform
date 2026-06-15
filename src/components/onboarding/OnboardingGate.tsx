"use client"

import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"

import { useProfile } from "@/contexts/profile-context"

/**
 * Pages dispensées de l'obligation d'onboarding.
 * - /onboarding : la page elle-même (sinon redirect loop)
 * - /ai-grand-challenge-2026 : dossier de présentation INRIA, publique
 *   par nature, partageable sans login pour la campagne de votes du concours
 *   (ajouté 2026-05-25 — visiteur arrive directement sur le dossier, le funnel
 *   onboarding se déclenche normalement s'il tente d'utiliser l'app ensuite).
 *
 * Note 2026-05-13 : /inria et /demo retirés (pages éditoriales supprimées,
 * décision Matteo post-soumission INRIA).
 */
const EXEMPT_PATHNAMES = new Set<string>([
  "/onboarding",
  "/ai-grand-challenge-2026",
  // /recit : preview interne du mode recit (noindex), sans etat applicatif.
  // Pas de funnel onboarding pour visualiser et capturer les composants.
  "/recit",
])

function isExempt(pathname: string): boolean {
  return EXEMPT_PATHNAMES.has(pathname)
}

/**
 * Garde de routage : redirige vers /onboarding si l'utilisateur n'a pas de
 * profil enregistré (firstName + audience). Onboarding obligatoire (décision
 * Matteo 2026-05-06).
 *
 * Rendu invisible (renvoie null) — c'est juste un effet de bord.
 */
export function OnboardingGate() {
  const router = useRouter()
  const pathname = usePathname()
  const { profile, hydrated } = useProfile()

  useEffect(() => {
    if (!hydrated) return
    if (profile) return
    if (isExempt(pathname)) return
    router.replace("/onboarding")
  }, [hydrated, profile, pathname, router])

  return null
}
