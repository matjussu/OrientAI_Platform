-- La réponse ne se perd plus (ordre 2026-11-16-1105 ; contrat docs/reponse-retrouvee/CONTRACT.md, 6.1). Jouée en prod AVANT d'allumer
-- CLAIRIERE_REPRISE : le code ne lit ni n'écrit ces colonnes tant que l'interrupteur est fermé (compteur.ts, `repriseOuverte`).
-- `texte_envoye` : de l'avis du moteur, vrai si la trame de la réponse est partie vers l'élève. `rendue_introuvable_le` : la question a été
-- rendue parce que sa réponse n'a pas pu être retrouvée (moteur redémarré, garde passée), une seule fois par tour.
ALTER TABLE tours ADD COLUMN texte_envoye boolean NOT NULL DEFAULT false;
ALTER TABLE tours ADD COLUMN rendue_introuvable_le timestamptz;
