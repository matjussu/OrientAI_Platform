"use client"

import { useCallback } from "react"

import "@/styles/clairiere/v3-compte.css"

import { Coquille, useCoquille } from "@/components/clairiere/Coquille"
import { avecStyleV3 } from "@/lib/clairiere/maquette"

import CompteOrdi from "./gen/CompteOrdi.gen"
import CompteTel from "./gen/CompteTel.gen"
import { MachineCompte as MachineBrute } from "./MachineCompte"

// La machine vient de l'atelier, sans types, jusqu'à son branchement au réel (LD).
const Machine = MachineBrute as unknown as React.ComponentType<Record<string, unknown>>

type Vals = Record<string, unknown>

function Tel({ v }: { v: Vals }) {
  const { ouvrirMenu } = useCoquille()
  return <CompteTel v={{ ...v, ouvrir_menu: ouvrirMenu }} />
}

/**
 * Mon compte vit dans la coquille du site (étude v2, section 6.1), sans scène : une machine, deux mises en page.
 * `version` 3 (?style=recent3, ordre 2026-11-06-1826, b) : la coquille porte l'écran au style de l'accueil retenu
 * (v3-compte.css, deux colonnes au lieu de trois) et le lien vers les offres garde la V3. Sans elle, l'écran de main.
 */
function Vue({ v, version }: { v: Vals; version?: 3 }) {
  const vals = version && typeof v.lien_conversation === "string" ? { ...v, lien_conversation: avecStyleV3(v.lien_conversation) } : v
  return (
    <Coquille
      version={version}
      ecran={version ? "compte" : undefined}
      ordi={
        <main data-compte="ordi" style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
          <CompteOrdi v={vals} />
        </main>
      }
      tel={
        <div data-compte="tel" style={{ display: "contents" }}>
          <Tel v={v} />
        </div>
      }
      styleTel={{ position: "relative", overflow: "hidden", background: "#F4F1E8", padding: "8px", display: "flex", flexDirection: "column", color: "#1F3D2B" }}
    />
  )
}

export function PageCompte({ depart, reel, version }: { depart?: Vals; reel?: unknown; version?: 3 }) {
  const VueStable = useCallback(({ v }: { v: Vals }) => <Vue v={v} version={version} />, [version])
  return <Machine key={depart ? JSON.stringify(depart) : "reel"} depart={depart} reel={reel} Vue={VueStable} />
}
