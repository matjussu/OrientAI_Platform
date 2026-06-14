/**
 * Constantes partagees du mode recit. Isolees ici pour eviter les imports
 * circulaires entre StructuredAnswer et ses enfants.
 */

/** Easing easeOutExpo canonique de Direction A (cf globals.css .booking-enter). */
export const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const

/** Pas de cascade entre elements (ms). Aligne sur la cascade 70ms du projet. */
export const STAGGER_STEP_MS_LOCAL = 70
