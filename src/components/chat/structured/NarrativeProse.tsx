"use client"

import { ExternalLink } from "lucide-react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

import { cn } from "@/lib/utils"

interface NarrativeProseProps {
  children: string
  className?: string
  /** Variante de taille : "body" (defaut) ou "lead" (intro, legerement plus grand). */
  tone?: "body" | "lead"
}

/**
 * Rendu markdown factorise pour le mode recit, aligne sur le styling prose
 * existant de Message.tsx (gras -> primary, italique -> chip soft, liens primary
 * souligne, blockquote accent). Reutilise les memes conventions pour que le
 * structure et le markdown_full de fallback se ressemblent visuellement.
 *
 * Les liens externes ouvrent un nouvel onglet de facon securisee, avec icone +
 * texte SR (RGAA 13.8 / WCAG 3.2.4) et focus-ring-strong, exactement comme le
 * rendu assistant standard.
 */
export function NarrativeProse({
  children,
  className,
  tone = "body",
}: NarrativeProseProps) {
  return (
    <div
      className={cn(
        "prose prose-sm max-w-none text-ink",
        tone === "lead"
          ? "text-[15px] leading-relaxed prose-p:my-2"
          : "text-[14.5px] leading-relaxed prose-p:my-2 prose-p:leading-relaxed",
        "prose-headings:font-semibold prose-headings:text-ink",
        "prose-strong:text-primary prose-strong:font-semibold",
        "prose-em:not-italic prose-em:text-muted-foreground prose-em:bg-soft prose-em:px-1 prose-em:py-0.5 prose-em:rounded",
        "prose-ul:my-2 prose-ul:pl-5 prose-li:my-0.5 prose-li:marker:text-accent",
        "prose-ol:my-2 prose-ol:pl-5 prose-ol:marker:text-accent",
        "prose-a:text-primary prose-a:underline prose-a:decoration-primary/40 prose-a:underline-offset-2 hover:prose-a:decoration-primary",
        "prose-code:bg-soft prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:text-[13px] prose-code:before:content-[''] prose-code:after:content-['']",
        "prose-blockquote:border-l-2 prose-blockquote:border-accent prose-blockquote:pl-3 prose-blockquote:italic prose-blockquote:text-muted-foreground",
        "prose-hr:my-4 prose-hr:border-border",
        className,
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children: linkChildren, ...rest }) => {
            const isExternal = !!href && /^https?:\/\//i.test(href)
            return (
              <a
                href={href}
                target={isExternal ? "_blank" : undefined}
                rel={isExternal ? "noopener noreferrer" : undefined}
                className="focus-ring-strong"
                {...rest}
              >
                {linkChildren}
                {isExternal && (
                  <>
                    <ExternalLink
                      aria-hidden="true"
                      className="ml-0.5 inline-block size-3 align-[-1px]"
                    />
                    <span className="sr-only"> (ouvre dans un nouvel onglet)</span>
                  </>
                )}
              </a>
            )
          },
          // La page porte deja un h1/h2 structurels : on rebase les headings
          // markdown 2 niveaux plus bas (RGAA 9.1), comme Message.tsx.
          h1: ({ children: c, ...rest }) => <h4 {...rest}>{c}</h4>,
          h2: ({ children: c, ...rest }) => <h5 {...rest}>{c}</h5>,
          h3: ({ children: c, ...rest }) => <h6 {...rest}>{c}</h6>,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  )
}
