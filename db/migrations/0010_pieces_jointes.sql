-- Pièces jointes des e-mails affichés (mode `affiche`, hors production seulement) : la confirmation du contrat porte les conditions de
-- vente (ordre 2026-11-09-1455, pièce C). En production, la pièce part chez Brevo et rien n'est gardé ici.
ALTER TABLE courriels_affiches ADD COLUMN pieces jsonb;
