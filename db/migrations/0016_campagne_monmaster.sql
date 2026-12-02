-- Mise en vente du Pack Mon Master (ordre 2026-12-02-0910, point 1 ; Matteo 16250 et 16261 ; conditions de vente validées,
-- Matteo 16277). Fin d'accès au 30 août 2027 : c'est l'ENGAGEMENT de Clairière, pas une date officielle (le calendrier Mon Master
-- 2027 n'est pas publié au 02/12) ; même fin de vente. `fin_vente` n'est lu par aucun code (grep du 02/12), posée comme la ligne
-- Parcoursup (0004). La route de paiement vend le pack dès que cette ligne existe (routes-paiement.ts, PACK_INDISPONIBLE sinon),
-- et le prix vient de Stripe par sa clé `clairiere_pack_monmaster` (stripe.ts) : jouer cette migration APRÈS avoir créé le prix.
-- Rejouable : ON CONFLICT DO NOTHING.
INSERT INTO campagnes (pack, fin_acces, fin_vente) VALUES ('pack_monmaster', '2027-08-30 23:59:59+02', '2027-08-30 23:59:59+02') ON CONFLICT DO NOTHING;
