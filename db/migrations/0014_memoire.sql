-- La mémoire de l'élève (ordre 2026-11-14-1855, lot 0 ; contrat site-moteur `_orientai-ref/memoire-eleve-2026-11-14/CONTRAT.md` v1.3, plus la
-- règle de l'oubli de la v1.4 tranchée par Jarvis le 14/11 ; plan du site PLAN-SITE.md v4, section 2). Jouée en prod AVANT le code qui s'en sert :
-- le code qui les lit ne s'ouvre qu'avec CLAIRIERE_MEMOIRE=on (PLAN-SITE 11). Test : migration-0014.test.ts (sur une base qui porte des comptes).
-- Chaque bloc est chiffré par compte (chiffre.ts, clé du compte sous la clé maîtresse), contexte lié au propriétaire : le serveur de base ne lit
-- rien de ce qu'il garde. Tout s'efface avec le compte (ON DELETE CASCADE, rejoué après une restauration par rejouerEffacements).

-- Ce que Claire sait de l'élève : profil retenu, résumés des 5 dernières conversations, trace des changements. Une ligne par compte.
-- `version` : écriture conditionnelle (UPDATE ... WHERE version = $v), l'élève et l'envoi du moteur pouvant écrire en même temps.
CREATE TABLE memoires (
  compte_id text PRIMARY KEY REFERENCES comptes (id) ON DELETE CASCADE,
  donnees_chiffrees text NOT NULL,
  version integer NOT NULL DEFAULT 0,
  modifie_le timestamptz NOT NULL DEFAULT now()
);

-- Ma liste sur le compte (décision 9 de Matteo) : à part de la mémoire, « Tout oublier » et Éteindre ne la touchent pas (QS-5, D4).
CREATE TABLE listes (
  compte_id text PRIMARY KEY REFERENCES comptes (id) ON DELETE CASCADE,
  donnees_chiffrees text NOT NULL,
  version integer NOT NULL DEFAULT 0,
  modifie_le timestamptz NOT NULL DEFAULT now()
);

-- L'état d'une conversation, pour qu'elle ne se perde plus après 2 h ou un redéploiement du moteur (CONTRAT 3.1, `reprise`).
-- Clé : le hachage de l'id de conversation, comme conversations.id_hache. Le bloc chiffré garde à part la partie venue du moteur (remplacée
-- à chaque envoi signé) et les réponses aux boutons (jamais écrasées par un envoi, M-PR16), plus `livre_jusqu_a` (CONTRAT 4.2).
CREATE TABLE reprises (
  compte_id text NOT NULL REFERENCES comptes (id) ON DELETE CASCADE,
  id_hache text NOT NULL,
  donnees_chiffrees text NOT NULL,
  modifie_le timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (compte_id, id_hache)
);

-- Une conversation où un avis v2 a vu la santé (`sante_ecartee`, ou illisible) : rien de ce qu'elle apprend n'entre plus dans la mémoire, et
-- ses boutons de proposition sont refusés (CONTRAT 7, M-S7, M-PR12). Indépendante de `conversations_ecartees` (0013), qui ne se pose que si
-- la relecture est configurée (copies.ts). Clé opaque comme conversations_sensibles (0003) : HMAC du hachage de la conversation, secret hors
-- base ; le jour seul. Purgée à 13 mois comme conversations_sensibles (profil.ts).
CREATE TABLE conversations_sante (
  cle text PRIMARY KEY,
  depuis date NOT NULL DEFAULT current_date
);

-- L'interrupteur « Claire se souvient de vous » (décision 5A : allumé par défaut, comptes existants compris, prévenus par un bandeau, QS-1).
-- Chaque geste écrit aussi une ligne `consentements` (sujet `memoire`), comme les notifications.
ALTER TABLE profils ADD COLUMN memoire boolean NOT NULL DEFAULT true;

-- La date du dernier changement de classe, envoyée au moteur (`compte.classe_le`, CONTRAT 3.1 et 4.3). `modifie_le` ne la donne pas : il bouge
-- aux notifications et à la désinscription des rappels. Pour les comptes existants, la vraie date n'est pas connue : la fin de l'inscription,
-- à défaut la création du compte (supposé suffisant : un changement de classe fait depuis dans Mon compte paraît plus ancien qu'il n'est).
ALTER TABLE profils ADD COLUMN classe_le timestamptz;
UPDATE profils SET classe_le = COALESCE(onboarding_fini_le, cree_le) WHERE classe IS NOT NULL;

-- Le dernier « Éteindre » ou « Tout oublier » (CONTRAT v1.4, 3.1 bis ; PLAN-SITE 4.1) : une conversation qui a un tour réservé avant cette heure
-- ne range plus jamais de reprise, aucun de ses changements ne s'écrit (même d'un tour d'après : Claire relirait l'ancien fait dans l'historique),
-- elle n'a plus de résumé, et ses propositions d'avant expirent. Même principe que conversations_effacees_le (0003).
ALTER TABLE profils ADD COLUMN oubli_le timestamptz;

-- Un tour n'écrit dans la mémoire qu'une fois (le moteur réessaie l'envoi comme la copie) : idempotence, comme tours.copie (0013).
ALTER TABLE tours ADD COLUMN memoire boolean NOT NULL DEFAULT false;

-- « Avis sûr » : avis v2 rendu, `sensible` faux, `sante_ecartee` faux. Posé dans le crochet de l'avis ; la table ne disait ni la version de
-- l'avis ni la santé (0001, 0013). Faux par défaut : un avis v1, un avis illisible, un tour sans avis ne valent jamais « sûr ». La réception de
-- la mémoire et le bouton Oui en dépendent (CONTRAT 5.5.4, point 2).
ALTER TABLE tours ADD COLUMN avis_sur boolean NOT NULL DEFAULT false;
