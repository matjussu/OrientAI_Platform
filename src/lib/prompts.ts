import {
  BookOpen,
  Briefcase,
  Building2,
  Compass,
  Euro,
  GraduationCap,
  type LucideIcon,
  Map,
  Star,
  TrendingUp,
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
 * Suggestions de prompts par audience — portées du design Direction A.
 * 4 prompts × 3 audiences. Affichés sur l'empty state du chat.
 */
export const PROMPTS: Record<Audience, readonly PromptDef[]> = {
  lyceen: [
    {
      text: "Quelles études après un bac S, SVT, maths ?",
      hint: "Voies générales",
      Icon: Compass,
    },
    {
      text: "Comment fonctionne Parcoursup en 2026 ?",
      hint: "Calendrier & vœux",
      Icon: GraduationCap,
    },
    {
      text: "Je n'ai aucune idée de ce que je veux faire.",
      hint: "Test d'orientation",
      Icon: Star,
    },
    {
      text: "BTS, BUT ou licence : quelles différences ?",
      hint: "Comparatif",
      Icon: Map,
    },
  ],
  etudiant: [
    {
      text: "Je veux me réorienter en cours d'année.",
      hint: "Démarches",
      Icon: BookOpen,
    },
    {
      text: "Quels masters après une licence d'éco-gestion ?",
      hint: "Mon Master",
      Icon: Building2,
    },
    {
      text: "Trouver une alternance dans le numérique.",
      hint: "Boost CV",
      Icon: Briefcase,
    },
    {
      text: "Partir étudier à l'étranger : Erasmus+ ?",
      hint: "Mobilité",
      Icon: Map,
    },
  ],
  salarie: [
    {
      text: "Reconversion vers un métier de l'environnement.",
      hint: "Métiers d'avenir",
      Icon: Briefcase,
    },
    {
      text: "Quels métiers recrutent en 2026 ?",
      hint: "France Travail",
      Icon: TrendingUp,
    },
    {
      text: "Salaire moyen junior data analyst en France ?",
      hint: "Benchmarks",
      Icon: Euro,
    },
    {
      text: "Je ne sais plus ce que je veux faire.",
      hint: "Bilan de compétences",
      Icon: Compass,
    },
  ],
} as const
