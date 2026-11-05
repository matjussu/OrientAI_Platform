"use client"

import { memo, useEffect, useState } from "react"

/**
 * La forêt, servie à part et insérée une seule fois (étude v2, section 6.1) : les étapes pilotent le soleil, les lisières
 * et le ciel depuis la page, il faut donc le dessin dans le DOM, pas une image. Mémoïsée : la machine redessine la scène
 * à chaque étape, et ce dessin ne doit jamais repasser par React.
 */
function ForetBrute({ cote }: { cote: "ordi" | "tel" }) {
  const [svg, setSvg] = useState("")
  useEffect(() => {
    let vivant = true
    fetch(`/clairiere/parcours/foret-${cote}.svg`)
      .then((r) => (r.ok ? r.text() : ""))
      .then((t) => vivant && setSvg(t))
      .catch(() => {})
    return () => {
      vivant = false
    }
  }, [cote])
  return <div aria-hidden="true" data-foret={svg ? "prete" : "attente"} style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: svg }} />
}

export const Foret = memo(ForetBrute)
