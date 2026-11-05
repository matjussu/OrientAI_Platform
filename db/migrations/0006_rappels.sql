-- Rappels de dates par e-mail (décision 14292 de Matteo, étude v2 D22). Une ligne par compte et par rappel : c'est elle qui garantit l'envoi unique, par la clé primaire.
-- Aucun contenu : l'identifiant du rappel et la date d'envoi. La ligne part avec le compte.
CREATE TABLE rappels_envoyes (
  compte_id text NOT NULL REFERENCES comptes (id) ON DELETE CASCADE,
  rappel text NOT NULL,
  envoye_le timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (compte_id, rappel)
);
CREATE INDEX rappels_envoyes_date ON rappels_envoyes (envoye_le);
