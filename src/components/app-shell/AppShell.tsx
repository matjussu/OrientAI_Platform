"use client"

import { useCallback, useState } from "react"

import { A11ySettings } from "@/components/a11y/A11ySettings"
import { cn } from "@/lib/utils"

import { Sidebar } from "./Sidebar"
import { SidebarMobile } from "./SidebarMobile"
import { TopBar } from "./TopBar"

interface AppShellProps {
  children: React.ReactNode
}

/**
 * Coquille de l'application authentifiée.
 *
 * Layout :
 * - Mobile (< md) : sidebar cachée par défaut, ouverte via Sheet sur burger.
 * - Desktop (≥ md) : sidebar 256px visible par défaut, togglable via burger.
 *
 * Le burger appelle un seul handler qui inspecte la matchMedia au runtime pour
 * router vers l'état mobile ou desktop. Évite un useMediaQuery custom.
 *
 * Les providers (Profile, Conversations, OnboardingGate) sont au root layout.
 */
export function AppShell({ children }: AppShellProps) {
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true)
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false)
  const [a11yOpen, setA11yOpen] = useState(false)

  const handleToggleSidebar = useCallback(() => {
    if (typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches) {
      setDesktopSidebarOpen((s) => !s)
    } else {
      setMobileSheetOpen((s) => !s)
    }
  }, [])

  const handleSettingsClick = useCallback(() => setA11yOpen(true), [])

  return (
    <div className="flex h-screen w-full overflow-hidden">
      {/* Desktop sidebar — fixe à 100vh, ne scrolle jamais avec le contenu. */}
      <div
        className={cn(
          "hidden shrink-0 transition-[width] duration-300 ease-out md:block",
          desktopSidebarOpen ? "w-[280px]" : "w-0",
        )}
      >
        {desktopSidebarOpen && <Sidebar onSettingsClick={handleSettingsClick} />}
      </div>

      {/* Mobile sheet */}
      <SidebarMobile
        open={mobileSheetOpen}
        onOpenChange={setMobileSheetOpen}
        onSettingsClick={handleSettingsClick}
      />

      {/* Main column — TopBar en tête, <main> scrollable interne pour le contenu long
          (page Rendez-vous, conversation chat). La sidebar reste immobile. */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <TopBar onMenuClick={handleToggleSidebar} onSettingsClick={handleSettingsClick} />
        <main
          id="main"
          tabIndex={-1}
          className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overflow-x-hidden outline-none"
        >
          {children}
        </main>
      </div>

      <A11ySettings open={a11yOpen} onOpenChange={setA11yOpen} />
    </div>
  )
}
