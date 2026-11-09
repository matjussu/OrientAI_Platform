-- Rétractation en ligne (ordre 2026-11-09-1455, pièce A ; L221-21 al. 3, D221-5, L221-24, L221-25). Lecture de droit : _orientai-ref/pages-legales-2026-11-09/.

-- La demande expresse de commencer tout de suite (L221-25 al. 1), posée au paiement par la case de la pièce B. Null : pas de demande, donc
-- remboursement intégral même après usage (L221-25 al. 3). Tant que la pièce B n'est pas en ligne, elle reste null partout.
ALTER TABLE droits ADD COLUMN demarrage_immediat_le timestamptz;

-- Une déclaration par achat. La ligne survit au compte et au droit (SET NULL) : un remboursement en cours doit aboutir même si l'élève
-- supprime son compte entre-temps, et tout ce qu'il faut pour le faire est ici (session Stripe, montants, dates).
-- Nom, prénom et adresse de l'accusé sont chiffrés par la clé du compte (chiffre.ts), comme le prénom du profil : la suppression du compte
-- les rend illisibles avec lui. Rien d'autre de personnel.
CREATE TABLE retractations (
  id bigserial PRIMARY KEY,
  droit_id bigint UNIQUE REFERENCES droits (id) ON DELETE SET NULL,
  compte_id text REFERENCES comptes (id) ON DELETE SET NULL,
  par text NOT NULL CHECK (par IN ('eleve', 'parent')),
  declaration_chiffree text NOT NULL,
  declaree_le timestamptz NOT NULL DEFAULT now(),
  offre text NOT NULL CHECK (offre IN ('mois', 'pack')),
  achete_le timestamptz NOT NULL,
  session_stripe text NOT NULL,
  abonnement_stripe text,
  demarrage_immediat boolean NOT NULL,
  accuse_envoye_le timestamptz,
  abonnement_annule_le timestamptz,
  montant_paye integer,
  montant_rembourse integer,
  remboursement_stripe text,
  rembourse_le timestamptz,
  derniere_erreur text
);
CREATE INDEX retractations_a_finir ON retractations (declaree_le) WHERE rembourse_le IS NULL OR accuse_envoye_le IS NULL;
