-- Lien du parent annulé par l'élève (ordre 2026-11-11-2130, casse 1 bis du rapport break-ui ; go de Matteo 15142) : « Annuler la demande »,
-- et l'ancien lien quand « Renvoyer » ou « Changer d'adresse » en envoie un nouveau. Un lien annulé ne paie plus, ne se refuse plus, et part
-- avec la purge à 30 jours comme un lien expiré (décision D7, paiement.ts).
-- Pas de IF EXISTS : le nom est celui que PostgreSQL a donné au CHECK de 0001 (relevé le 11/11 sur la base locale). S'il diffère en prod, la
-- migration doit échouer, pas laisser l'ancien CHECK refuser 'annule' en silence.
ALTER TABLE liens_parent DROP CONSTRAINT liens_parent_etat_check;
ALTER TABLE liens_parent ADD CONSTRAINT liens_parent_etat_check CHECK (etat IN ('envoye', 'paye', 'refuse', 'expire', 'resilie', 'annule'));
