-- Revue à froid du 05/11 (RAPPORT-revue-froid.md).
-- Une liste « compte, conversation sensible » disait en clair quels élèves avaient exprimé une détresse, avec la date. La clé devient opaque : HMAC du hachage de l'id avec un
-- secret hors de la base (`conversations.ts`, `cleSensible`). Elle suffit à refuser une écriture, et aucune requête ne remonte au compte. Aucune donnée en prod à reprendre.
DROP TABLE conversations_sensibles;
CREATE TABLE conversations_sensibles (
  cle text PRIMARY KEY,
  depuis date NOT NULL DEFAULT current_date
);

-- Un second appareil ne fait pas revenir ce qui a été effacé : seul le hachage de l'id reste, le temps que vit le compte.
CREATE TABLE conversations_effacees (
  compte_id text NOT NULL REFERENCES comptes (id) ON DELETE CASCADE,
  id_hache text NOT NULL,
  efface_le timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (compte_id, id_hache)
);
-- « Tout effacer » : ce qui a commencé avant cette date ne s'écrit plus.
ALTER TABLE profils ADD COLUMN conversations_effacees_le timestamptz;

CREATE INDEX tours_conversation ON tours (conversation_hache) WHERE conversation_hache IS NOT NULL;
