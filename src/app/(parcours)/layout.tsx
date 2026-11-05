import { notFound } from "next/navigation"

import "@/styles/clairiere/parcours.css"

import { comptesOuverts } from "@/lib/comptes/interrupteur"

/** Le groupe du parcours : la scène et son style ne pèsent que sur ces routes (étude v2, section 6.1). Comptes fermés : ces adresses n'existent pas. */
export default function LayoutParcours({ children }: { children: React.ReactNode }) {
  if (!comptesOuverts()) notFound()
  return children
}
