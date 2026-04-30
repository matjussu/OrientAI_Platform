"use client"

import { useCallback, useState } from "react"

import { ConversationsProvider } from "@/contexts/conversations-context"

import { Sidebar } from "./Sidebar"
import { SidebarMobile } from "./SidebarMobile"
import { TopBar } from "./TopBar"

interface AppShellProps {
  children: React.ReactNode
}

export function AppShell({ children }: AppShellProps) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)

  const handleMenuClick = useCallback(() => setMobileSidebarOpen(true), [])
  const handleSettingsClick = useCallback(() => {
    // Story 6 — opens A11ySettings drawer
  }, [])

  return (
    <ConversationsProvider>
      <div className="flex h-full min-h-screen flex-col md:grid md:grid-cols-[280px_1fr] lg:grid-cols-[320px_1fr]">
        <Sidebar className="hidden md:flex" />
        <SidebarMobile open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen} />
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
    </ConversationsProvider>
  )
}
