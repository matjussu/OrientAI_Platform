-- Le comptage (ordre 2026-11-12-1325, lot 1 ; contrat v2, docs/comptes/CONTRACT.md section 12.2). Une ligne par tour soldé avec un avis v2,
-- écrite par le site seulement quand CLAIRIERE_COMPTAGE=on. Aucune colonne ne mène à quelqu'un : ni texte, ni compte, ni sujet, ni tour_id,
-- ni conversation, ni heure (le jour seul). C'est la table qui le garantit, pas le code : relecture-comptage.test.ts lit ses colonnes.
-- Gardée sans limite (décision de Matteo 15229 ; supposé : une ligne sans lien n'est pas une donnée personnelle, à confirmer par l'avis).
CREATE TABLE comptages (
  id bigserial PRIMARY KEY,
  jour date NOT NULL,
  version text,
  -- La classe scolaire du profil (« Terminale »), « sans_compte » pour un visiteur. Pas `tours.classe`, qui est la classe du billet.
  classe text NOT NULL,
  theme text NOT NULL,
  sante_ecartee boolean NOT NULL,
  outils text[] NOT NULL,
  fiches_lues integer NOT NULL CHECK (fiches_lues >= 0),
  rien_trouve boolean NOT NULL,
  reformulation boolean NOT NULL,
  fin text NOT NULL,
  court_circuit boolean NOT NULL,
  sensible boolean NOT NULL
);
CREATE INDEX comptages_jour_theme ON comptages (jour, theme);

-- Les signalements, comptés à part (point E1, choix b) : par semaine, thème rendu par le moteur et classe. Jamais reliés à une ligne de
-- comptage ni à un compte. « inconnu » : le moteur ne savait plus le thème du tour.
CREATE TABLE comptages_signalements (
  semaine date NOT NULL,
  theme text NOT NULL,
  classe text NOT NULL,
  nombre integer NOT NULL DEFAULT 0,
  PRIMARY KEY (semaine, theme, classe)
);
