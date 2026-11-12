-- Les conversations gardées (ordre 2026-11-12-1325, lot 3 ; contrat v2, docs/comptes/CONTRACT.md sections 12.3 et 12.4). Une ligne par tour
-- copié, écrite par le site seulement quand CLAIRIERE_RELECTURE=on, après revérification en base (copies.ts).
-- Ni id de compte, ni tour_id, ni conversation en clair, ni heure : deux clés opaques, HMAC avec CLAIRIERE_RELECTURE_SECRET (hors base),
-- le rang dans la conversation au lieu de l'heure, le jour seul pour la durée de 12 mois. Donnée pseudonymisée, pas anonyme : la politique
-- le dit. Le texte (question, réponse, étapes, fiches, retraits) est chiffré avec CLAIRIERE_CLE_RELECTURE, jamais la clé maîtresse.
-- Clé aléatoire posée par le code (crypto.randomUUID), comme comptages : aucune colonne ne suit l'ordre d'arrivée.
CREATE TABLE copies (
  id uuid PRIMARY KEY,
  cle_eleve text NOT NULL,
  cle_conversation text NOT NULL,
  rang integer NOT NULL CHECK (rang >= 1),
  recue_le date NOT NULL,
  theme text NOT NULL,
  classe text NOT NULL,
  version text,
  consigne_classement_sha text NOT NULL,
  caviardage_sha text NOT NULL,
  contenu_chiffre text NOT NULL,
  -- La relecture de Matteo (page Relecture de la console) : sa note libre et son statut pour ce tour. Pas une donnée de l'élève.
  note text,
  statut text CHECK (statut IN ('bien', 'a_corriger', 'fausse_information')),
  UNIQUE (cle_conversation, rang)
);
CREATE INDEX copies_eleve ON copies (cle_eleve);
CREATE INDEX copies_recue_le ON copies (recue_le);

-- Un tour ne se copie qu'une fois (le moteur réessaie une fois à 5 s sur une erreur réseau). Sur la ligne du tour, qui porte déjà le compte
-- et s'efface avec lui : la table des copies, elle, ne garde rien qui mène au tour.
ALTER TABLE tours ADD COLUMN copie boolean NOT NULL DEFAULT false;

-- Une conversation où l'élève a parlé de sa santé, ou dont un tour est soldé en panne sans avis : ses copies sont effacées et les suivantes
-- refusées (contrat, 12.4). La détresse a déjà sa marque, `conversations_sensibles` (0003). Clé : HMAC de conversation_hache.
CREATE TABLE conversations_ecartees (
  cle text PRIMARY KEY,
  le date NOT NULL DEFAULT (now() AT TIME ZONE 'Europe/Paris')::date
);

-- Les refus à la réception, comptés sans rien qui mène à un tour : « refus du filet » (un e-mail ou un téléphone encore lisible) et chaque
-- condition qui manque. La console les montrera ; le moteur, lui, reçoit 204 dans tous les cas.
CREATE TABLE relecture_refus (
  jour date NOT NULL,
  motif text NOT NULL,
  nombre integer NOT NULL DEFAULT 0,
  PRIMARY KEY (jour, motif)
);
