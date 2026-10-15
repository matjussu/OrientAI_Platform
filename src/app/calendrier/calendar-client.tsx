"use client"

import { useMemo } from "react"

import { EtudiantCalendar } from "@/components/calendar/EtudiantCalendar"
import { LyceenCalendar } from "@/components/calendar/LyceenCalendar"
import { SalarieStub } from "@/components/calendar/SalarieStub"
import { useProfile } from "@/contexts/profile-context"

/**
 * Switch persona pour la page /calendrier.
 *
 * - `OnboardingGate` (rendu au layout root) gère déjà la redirection si pas
 *   de profil — on n'a donc pas besoin de fallback redirect ici.
 * - Pendant l'hydration, on rend un skeleton minimal (évite le flash de
 *   contenu pour l'audience par défaut, qui serait incorrect).
 *
 * `today` est calculé une seule fois par render pour rester stable pendant
 * toute la session — pas de "tick" temps-réel (la date relative ne change
 * pas pendant qu'on regarde la page).
 */
export function CalendarClient() {
  const { profile, hydrated } = useProfile()

  // Today figé au premier rendu hydraté. Reset à chaque navigation/refresh.
  const today = useMemo(() => new Date(), [])

  if (!hydrated) {
    return <CalendarSkeleton />
  }

  // Refonte Clairière, lot 0 : plus d'onboarding ni de choix de profil (README de l'atelier l.53-54). Sans
  // profil, la vue lycéen sans prénom ; la page entière est remplacée par Échéances au lot 3.
  if (!profile) {
    return <LyceenCalendar today={today} firstName={null} />
  }

  const firstName = profile.firstName

  switch (profile.audience) {
    case "lyceen":
      return <LyceenCalendar today={today} firstName={firstName} />
    case "etudiant":
      return <EtudiantCalendar today={today} firstName={firstName} />
    case "salarie":
      return <SalarieStub firstName={firstName} />
  }
}

function CalendarSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[860px] px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 flex flex-col gap-3" aria-hidden="true">
        <div className="h-3 w-24 rounded bg-soft" />
        <div className="h-10 w-3/4 rounded bg-soft" />
        <div className="h-4 w-2/3 rounded bg-soft" />
      </div>
      <div className="flex flex-col gap-6" aria-hidden="true">
        <div className="h-48 rounded-3xl border border-border bg-soft/40" />
        <div className="h-32 rounded-2xl border border-border bg-soft/40" />
        <div className="h-32 rounded-2xl border border-border bg-soft/40" />
      </div>
      <p className="sr-only">Chargement du calendrier…</p>
    </div>
  )
}
