/**
 * Reprise d'une réponse (contrat docs/reponse-retrouvee/CONTRACT.md, 2). Fermée par défaut : seule la valeur exacte `on` de
 * `CLAIRIERE_REPRISE` ouvre, et `next.config.ts` la fige au build dans le nom public. Le navigateur et le serveur lisent cette même fonction.
 */
export const repriseOuverte = () => process.env.NEXT_PUBLIC_CLAIRIERE_REPRISE === "on"
