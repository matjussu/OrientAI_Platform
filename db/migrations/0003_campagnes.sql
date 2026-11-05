-- Fin d'accès des packs (étude v2, 8.1). Parcoursup : fin de la phase complémentaire, calendrier officiel 2027 lu le 04/11, écran 13.1b.
-- Mon Master : aucune date 2027 trouvée le 04/11, donc pas de ligne : le pack n'est pas en vente (route /v1/paiement/session).
INSERT INTO campagnes (pack, fin_acces, fin_vente) VALUES ('pack_parcoursup', '2027-09-09 23:59:59+02', '2027-09-09 23:59:59+02') ON CONFLICT DO NOTHING;
