"use client"

/**
 * Lien « Aller au contenu principal ». La coquille rend deux mises en page (ordinateur et téléphone), donc deux
 * <main> dont un seul est visible : le lien donne le focus à celui qui l'est (fb1ca08 visait #main, unique).
 * Sans JavaScript, l'ancre #main reste valable à l'ordinateur.
 */
export function LienEvitement() {
  return (
    <a
      href="#main"
      className="sr-only z-50 m-2 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-2 focus:top-2"
      onClick={(e) => {
        const visible = [...document.querySelectorAll<HTMLElement>("main")].find((m) => m.offsetParent !== null || getComputedStyle(m).position === "fixed")
        if (!visible) return
        e.preventDefault()
        visible.focus()
      }}
    >
      Aller au contenu principal
    </a>
  )
}
