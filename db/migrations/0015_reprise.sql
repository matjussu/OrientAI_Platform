-- La réponse ne se perd plus (ordre 2026-11-16-1105 ; contrat docs/reponse-retrouvee/CONTRACT.md, 6.1). Jouée en prod AVANT d'allumer
-- CLAIRIERE_REPRISE : le code ne lit ni n'écrit ces colonnes tant que l'interrupteur est fermé (compteur.ts, `repriseOuverte`). Rejouable.
-- `texte_envoye` : de l'avis du moteur, vrai si la trame de la réponse est partie vers l'élève, et marqué par le relais quand une reprise
-- l'a livrée. DÉFAUT VRAI, et il le reste : un tour dont on ne sait rien (soldé avant l'allumage, ou sans avis de la reprise) compte
-- pour lu, donc n'est jamais rendu (relecture du 16/11 : avec un défaut faux, une ancienne `tour_cle` rendait une question lue).
-- `texte_livre_le` : une reprise a livré le texte (relais). L'avis ne peut plus l'effacer : un avis relancé arrive parfois APRÈS la reprise
-- (sonde du 16/11, cas proxy iPhone : le site injoignable 47 s, l'avis relancé à 30 s réécrivait `texte_envoye` à faux).
-- `rendue_introuvable_le` : la question a été rendue parce que sa réponse n'a pas pu être retrouvée, une seule fois par tour.
ALTER TABLE tours ADD COLUMN IF NOT EXISTS texte_envoye boolean NOT NULL DEFAULT true;
ALTER TABLE tours ADD COLUMN IF NOT EXISTS texte_livre_le timestamptz;
ALTER TABLE tours ADD COLUMN IF NOT EXISTS rendue_introuvable_le timestamptz;
