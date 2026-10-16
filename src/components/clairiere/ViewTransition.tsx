import { ViewTransition as ViewTransitionReact, type ViewTransitionProps } from "react"

/**
 * <ViewTransition> de React quand le React chargé l'exporte, sinon les enfants tels quels (transitions de navigation,
 * src/lib/clairiere/scene.ts). Mesure du 16/10/2026 : Next 16.2.6 sert son React canary embarqué
 * (next/dist/compiled/react), qui l'exporte ; vitest charge le react 19.2.4 stable de node_modules, où l'import vaut
 * undefined (« Element type is invalid », use-dictee.test.tsx). Sans transition, l'écran est le même.
 */
export function ViewTransition({ children, ...props }: ViewTransitionProps) {
  if (!ViewTransitionReact) return <>{children}</>
  return <ViewTransitionReact {...props}>{children}</ViewTransitionReact>
}
