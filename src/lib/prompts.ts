import {
  Brain,
  Cpu,
  Euro,
  HeartPulse,
  KeyRound,
  Landmark,
  Leaf,
  type LucideIcon,
  Megaphone,
  Scale,
  ShieldCheck,
  Stethoscope,
  Wrench,
} from "lucide-react"

import type { Audience } from "@/contexts/profile-context"

export interface PromptDef {
  /** Question complète envoyée à OrientAI */
  text: string
  /** Eyebrow court affiché en haut de la card */
  hint: string
  Icon: LucideIcon
}

/**
 * Suggestions de prompts par audience — 4 prompts × 3 audiences.
 * Affichés sur l'empty state du chat.
 *
 * Refresh 2026-05-12 (ordre Jarvis 2026-05-12-1040) : les 12 questions
 * précédentes ont été auditées empiriquement sur le backend OrientAI
 * (faithfulness LLM-judge + audit humain intention question×réponse).
 * 11/12 remplacées pour aligner avec la couverture corpus v7 et garantir
 * que chaque starter question retourne une réponse avec substance
 * (chiffres concrets + sources cohérentes + matching intent).
 */
export const PROMPTS: Record<Audience, readonly PromptDef[]> = {
  lyceen: [
    {
      text: "Y a-t-il des logements CROUS à Lyon pour la rentrée ?",
      hint: "Logement étudiant",
      Icon: KeyRound,
    },
    {
      text: "Quelles écoles d'infirmière accessibles via Parcoursup ?",
      hint: "Métiers de santé",
      Icon: Stethoscope,
    },
    {
      text: "Quelles poursuites d'études après un BUT informatique ?",
      hint: "BUT & poursuites",
      Icon: Cpu,
    },
    {
      text: "Comment intégrer une école d'ingénieur directement après le bac ?",
      hint: "Voies post-bac",
      Icon: Wrench,
    },
  ],
  etudiant: [
    {
      text: "Quels masters en intelligence artificielle ?",
      hint: "Tech & IA",
      Icon: Brain,
    },
    {
      text: "Quels masters accessibles après une licence de droit ?",
      hint: "Après licence",
      Icon: Scale,
    },
    {
      text: "Quels masters en finance accessibles après une licence ?",
      hint: "Finance & banque",
      Icon: Euro,
    },
    {
      text: "Quels masters en marketing digital ?",
      hint: "Marketing digital",
      Icon: Megaphone,
    },
  ],
  salarie: [
    {
      text: "Quels masters spécialisés en cybersécurité ?",
      hint: "Cybersécurité",
      Icon: ShieldCheck,
    },
    {
      text: "Quels métiers de la transition écologique ?",
      hint: "Transition écolo",
      Icon: Leaf,
    },
    {
      text: "Quels masters en management public accessibles à un fonctionnaire ?",
      hint: "Secteur public",
      Icon: Landmark,
    },
    {
      text: "Quels masters en management de la santé ?",
      hint: "Management santé",
      Icon: HeartPulse,
    },
  ],
} as const
