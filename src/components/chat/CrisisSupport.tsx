"use client"

import ReactMarkdown, { defaultUrlTransform } from "react-markdown"
import remarkGfm from "remark-gfm"
import { HeartHandshake, Phone } from "lucide-react"

import { linkifyCrisisPhoneNumbers } from "@/lib/crisis"

interface CrisisSupportProps {
  content: string
}

/**
 * Encart dédié à la réponse de crise (détresse psychologique grave).
 *
 * Remplace le rendu markdown standard pour cette réponse : cadre visuellement
 * distinct (ce n'est pas une réponse d'orientation comme les autres), ton
 * rassurant (bleu institutionnel, pas de rouge anxiogène), et numéros
 * d'écoute transformés en liens `tel:` tapables (mobile-first).
 */
export function CrisisSupport({ content }: CrisisSupportProps) {
  return (
    <aside
      role="note"
      aria-label="Soutien immédiat - numéros d'écoute"
      className="flex flex-col gap-3 rounded-xl border-2 border-primary/40 bg-paper p-4 shadow-sm"
    >
      <p className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wide text-primary">
        <HeartHandshake aria-hidden="true" className="size-4 shrink-0" />
        Soutien immédiat
      </p>

      <div className="prose prose-sm max-w-none text-[14.5px] leading-relaxed text-ink prose-p:my-2 prose-ul:my-2 prose-ul:pl-5 prose-li:my-1.5 prose-li:marker:text-primary prose-strong:font-semibold prose-strong:text-ink">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          // La sanitization par défaut strippe les protocoles hors
          // http/https/mailto : il faut autoriser tel: explicitement.
          urlTransform={(url) =>
            url.startsWith("tel:") ? url : defaultUrlTransform(url)
          }
          components={{
            a: ({ href, children, ...rest }) => {
              const isTel = !!href && href.startsWith("tel:")
              if (!isTel) {
                return (
                  <a href={href} className="focus-ring-strong" {...rest}>
                    {children}
                  </a>
                )
              }
              // Cible tactile généreuse (RGAA / WCAG 2.5.8) : un tap = un appel.
              return (
                <a
                  href={href}
                  className="focus-ring-strong inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-primary px-2.5 py-1 font-semibold text-primary-foreground no-underline hover:bg-primary/90"
                  {...rest}
                >
                  <Phone aria-hidden="true" className="size-3.5 shrink-0" />
                  {children}
                  <span className="sr-only"> (appeler)</span>
                </a>
              )
            },
          }}
        >
          {linkifyCrisisPhoneNumbers(content)}
        </ReactMarkdown>
      </div>
    </aside>
  )
}
