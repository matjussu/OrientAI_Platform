-- Effacement après 12 mois sans connexion, avec un e-mail 30 jours avant (décision du 03/11, étude du 03/11, 7.4).
ALTER TABLE profils ADD COLUMN avis_effacement_le timestamptz;
CREATE INDEX profils_activite ON profils (derniere_activite);
