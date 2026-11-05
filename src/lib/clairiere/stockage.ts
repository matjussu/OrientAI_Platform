/**
 * Toutes les clés que le site écrit sur l'appareil. « Tout effacer » (Réglages, lot 3) les retire
 * toutes ; une clé ajoutée ailleurs sans passer ici ne serait pas effacée, d'où le test qui compare
 * cette liste aux clés déclarées dans src (clairiere/stockage.test.ts).
 */
import { CLE_RENDEZ_VOUS } from "./rendez-vous"

export const CLES_STOCKAGE = [
  "orientai_history_v2",
  "orientai_profile_v1",
  "orientai_a11y_prefs_v1",
  "orientai_calendar_completions_v1",
  "orientai_possibilites_v1",
  "orientai_possibilites_v1_illisible",
  CLE_RENDEZ_VOUS,
  // Dernière lecture de /v1/moi (contrat, section 6) : confort d'affichage, jamais une garantie.
  "clairiere_droits_v1",
  "orientai_compte_marque_v1",
  "orientai_conversations_locales_v1",
  "orientai_effacements_en_attente_v1",
] as const
