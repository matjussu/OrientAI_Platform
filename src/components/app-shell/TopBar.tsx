"use client"

import Link from "next/link"
import { Menu, Settings2, Sparkles } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

interface TopBarProps {
  className?: string
  onMenuClick?: () => void
  onSettingsClick?: () => void
}

export function TopBar({ className, onMenuClick, onSettingsClick }: TopBarProps) {
  return (
    <header
      className={cn(
        "sticky top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-border/60 bg-background/80 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60",
        className,
      )}
    >
      <div className="flex items-center gap-2">
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={onMenuClick}
                aria-label="Ouvrir le menu"
                className="md:hidden"
              />
            }
          >
            <Menu aria-hidden="true" className="size-5" />
          </TooltipTrigger>
          <TooltipContent>Menu</TooltipContent>
        </Tooltip>

        <Link
          href="/"
          className="flex items-baseline gap-1.5 font-bold tracking-tight text-primary outline-none focus-visible:underline md:hidden"
        >
          OrientAI
          <Sparkles aria-hidden="true" className="size-3.5 text-accent" />
        </Link>
      </div>

      <div className="flex items-center gap-2">
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={onSettingsClick}
                aria-label="Paramètres d'accessibilité"
              />
            }
          >
            <Settings2 aria-hidden="true" className="size-5" />
          </TooltipTrigger>
          <TooltipContent>Accessibilité</TooltipContent>
        </Tooltip>
      </div>
    </header>
  )
}
