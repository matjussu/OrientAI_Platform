"use client"

import { useEffect, useRef } from "react"

import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { useConversations } from "@/contexts/conversations-context"

import { Sidebar } from "./Sidebar"

interface SidebarMobileProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SidebarMobile({ open, onOpenChange }: SidebarMobileProps) {
  const { activeId } = useConversations()
  const prevActiveIdRef = useRef(activeId)

  useEffect(() => {
    if (prevActiveIdRef.current !== activeId) {
      prevActiveIdRef.current = activeId
      if (open) onOpenChange(false)
    }
  }, [activeId, open, onOpenChange])

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        className="w-[300px] border-r border-primary/10 bg-secondary/30 p-0 sm:w-[320px]"
        showCloseButton={false}
      >
        <SheetTitle className="sr-only">Navigation OrientAI</SheetTitle>
        <SheetDescription className="sr-only">
          Liste des conversations enregistrées localement et accès aux pages annexes.
        </SheetDescription>
        <Sidebar className="h-full border-r-0" />
      </SheetContent>
    </Sheet>
  )
}
