-- La case au paiement (ordre 2026-11-09-1455, pièce B ; L221-25 al. 1 : la demande expresse de commencer tout de suite). Texte arrêté par
-- Matteo (14837 à 14841). Chaque coche ou décoche s'écrit dans `consentements`, rattachée à la session Stripe qu'elle précède : la
-- dernière ligne avant le paiement fait foi, et passe sur le droit (`droits.demarrage_immediat_le`, migration 0008) quand il s'ouvre.
ALTER TABLE consentements ADD COLUMN reference text;
CREATE INDEX consentements_reference ON consentements (reference) WHERE reference IS NOT NULL;
