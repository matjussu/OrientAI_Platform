"use client"

import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"

import { useProfile } from "@/contexts/profile-context"

/**
 * Pages dispensées de l'obligation d'onboarding.
 * - /onboarding : la page elle-même (sinon redirect loop)
 *
 * Note 2026-05-13 : /inria et /demo retirés (pages éditoriales supprimées,
 * décision Matteo post-soumission INRIA).
 */
const EXEMPT_PATHNAMES = new Set<string>(["/onboarding"])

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
