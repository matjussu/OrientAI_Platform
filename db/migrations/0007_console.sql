-- Console d'administration de Matteo (ordre 2026-11-08-1238, décisions 14668 ; cadrage : _orientai-ref/console-admin-2026-11-08/).
-- Aucune table ici ne porte de texte de conversation, de prénom ni de date de naissance.

-- Codes revisibles (décision 14668, point 2) : le code entier, chiffré par une clé à lui (`CLAIRIERE_CLE_CODES`), jamais par la clé maîtresse
-- qui ouvre les conversations. Les codes d'avant restent hachés seulement : `code_chiffre` à null, ils ne se revoient pas.
ALTER TABLE codes_premium ADD COLUMN code_chiffre text;
-- Désactiver : plus aucune nouvelle utilisation. Les droits déjà ouverts par le code restent ouverts (ils se ferment compte par compte).
ALTER TABLE codes_premium ADD COLUMN desactive_le timestamptz;

-- Actifs par jour (décision 14668, point 5) : un nombre par jour de Paris, aucune ligne par élève. Écrit par `lireMoi` (moi.ts) dans la même
-- requête que `derniere_activite`. La courbe démarre au déploiement de cette migration.
CREATE TABLE activite_jours (
  jour date PRIMARY KEY,
  comptes integer NOT NULL DEFAULT 0 CHECK (comptes >= 0)
);
-- Le dernier jour de Paris où le compte a été compté : sans lui, un compte vu à 10 h puis à 9 h le lendemain ne compterait pas (la règle
-- « plus de 24 h » de `derniere_activite`), et un compte créé dans la journée non plus. Une date, rien d'autre.
ALTER TABLE profils ADD COLUMN compte_le date;

-- Journal de la console (décision 14668, point 3) : une ligne par geste et par fiche de compte ouverte, écrite dans la même transaction que le geste.
-- Jamais d'adresse, jamais de code en clair : l'id du compte (qui ne mène plus à rien une fois le compte effacé) et le hachage du code.
CREATE TABLE journal_console (
  id bigserial PRIMARY KEY,
  le timestamptz NOT NULL DEFAULT now(),
  action text NOT NULL,
  compte_id text,
  code_hache text,
  details jsonb
);
CREATE INDEX journal_console_le ON journal_console (le DESC);

-- Connexion de Matteo à la console : un code à usage unique envoyé à la seule adresse posée chez le site (`CLAIRIERE_CONSOLE_EMAIL`), puis une session.
-- Le code et le jeton sont hachés. Le secret de la console seul n'ouvre rien : il faut aussi une session, donc la boîte de Matteo.
CREATE TABLE console_codes (
  id bigserial PRIMARY KEY,
  code_hache text NOT NULL,
  expire_le timestamptz NOT NULL,
  essais integer NOT NULL DEFAULT 0,
  utilise_le timestamptz,
  cree_le timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE console_sessions (
  jeton_hache text PRIMARY KEY,
  expire_le timestamptz NOT NULL,
  revoque_le timestamptz,
  cree_le timestamptz NOT NULL DEFAULT now()
);
