"use client"

import { useCallback, useState } from "react"

import { A11ySettings } from "@/components/a11y/A11ySettings"
import { ConversationsProvider } from "@/contexts/conversations-context"

import { Sidebar } from "./Sidebar"
import { SidebarMobile } from "./SidebarMobile"
import { TopBar } from "./TopBar"

interface AppShellProps {
  children: React.ReactNode
}

export function AppShell({ children }: AppShellProps) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [a11yOpen, setA11yOpen] = useState(false)

  const handleMenuClick = useCallback(() => setMobileSidebarOpen(true), [])
  const handleSettingsClick = useCallback(() => setA11yOpen(true), [])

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
            className="bg-grain relative flex flex-1 flex-col bg-gradient-to-br from-background via-background to-secondary/10 outline-none"
          >
            {children}
          </main>
        </div>
        <A11ySettings open={a11yOpen} onOpenChange={setA11yOpen} />
      </div>
    </ConversationsProvider>
  )
}
