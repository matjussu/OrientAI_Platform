-- La tâche quotidienne (src/lib/comptes/taches.ts). Vercel ne promet ni l'arrivée ni l'unicité d'un cron (doc lue le 05/11, « Cron job delivery and idempotency ») : cette ligne sert de verrou
-- entre deux appels simultanés, et de témoin quand plus aucun appel n'arrive. Jamais d'adresse ni de texte : des noms d'étapes et des nombres.
CREATE TABLE taches_passages (
  tache text PRIMARY KEY,
  debut_le timestamptz NOT NULL,
  fin_le timestamptz,
  reussi_le timestamptz NOT NULL,
  etapes jsonb,
  alerte_retard_le timestamptz
);
-- Point de départ du retard : une tâche jamais lancée (secret absent, cron coupé) doit se voir, et il n'y aurait sinon aucune ligne à lire.
INSERT INTO taches_passages (tache, debut_le, fin_le, reussi_le) VALUES ('quotidienne', now(), now(), now());
