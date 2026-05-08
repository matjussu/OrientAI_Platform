"use client"

import { useCallback, useEffect, useRef } from "react"

import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { useConversations } from "@/contexts/conversations-context"

import { Sidebar } from "./Sidebar"

interface SidebarMobileProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSettingsClick?: () => void
}

export function SidebarMobile({ open, onOpenChange, onSettingsClick }: SidebarMobileProps) {
  const { activeId } = useConversations()
  const prevActiveIdRef = useRef(activeId)

  useEffect(() => {
    if (prevActiveIdRef.current !== activeId) {
      prevActiveIdRef.current = activeId
      if (open) onOpenChange(false)
    }
  }, [activeId, open, onOpenChange])

  const handleNavigate = useCallback(() => {
    onOpenChange(false)
  }, [onOpenChange])

  const handleSettingsClick = useCallback(() => {
    onOpenChange(false)
    onSettingsClick?.()
  }, [onOpenChange, onSettingsClick])

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        className="w-[280px] border-r-0 bg-transparent p-0 text-sidebar-foreground sm:w-[300px]"
        showCloseButton={false}
      >
        <SheetTitle className="sr-only">Navigation OrientAI</SheetTitle>
        <SheetDescription className="sr-only">
          Liste des ressources et conversations enregistrées localement.
        </SheetDescription>
        <Sidebar
          className="h-full"
          onSettingsClick={handleSettingsClick}
          onNavigate={handleNavigate}
        />
      </SheetContent>
    </Sheet>
  )
}
