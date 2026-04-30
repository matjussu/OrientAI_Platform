"use client"

import { useCallback } from "react"

import { Sidebar } from "./Sidebar"
import { TopBar } from "./TopBar"

interface AppShellProps {
  children: React.ReactNode
}

export function AppShell({ children }: AppShellProps) {
  const handleNewConversation = useCallback(() => {
    // Story 4 — handled by useConversations hook
  }, [])

  const handleMenuClick = useCallback(() => {
    // Story 5 — opens SidebarMobile via Sheet
  }, [])

  const handleSettingsClick = useCallback(() => {
    // Story 6 — opens A11ySettings drawer
  }, [])

  return (
    <div className="flex h-full min-h-screen flex-col md:grid md:grid-cols-[280px_1fr]">
      <Sidebar
        className="hidden md:flex"
        onNewConversation={handleNewConversation}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onMenuClick={handleMenuClick} onSettingsClick={handleSettingsClick} />
        <main
          id="main"
          tabIndex={-1}
          className="relative flex flex-1 flex-col outline-none"
        >
          {children}
        </main>
      </div>
    </div>
  )
}
