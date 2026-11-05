-- Comptes et abonnements (docs/comptes/CONTRACT.md). Un seul auteur pour ce schéma : Claudette 1.
-- Chiffrés par l'application, jamais en clair ici : prénom, date de naissance, conversations, titres (étude du 03/11, section 7.2).
-- En clair : e-mail (la connexion en a besoin), majeur_le, droits, comptages.
-- Les quatre premières tables sont celles de Better Auth 1.7.17, renommées dans src/lib/comptes/auth.ts ; un test compare ce fichier
-- à ce qu'il attend (getMigrations).

CREATE TABLE comptes (
  id text PRIMARY KEY,
  nom text NOT NULL DEFAULT '',
  email text NOT NULL UNIQUE,
  email_verifie boolean NOT NULL DEFAULT false,
  image text,
  cree_le timestamptz NOT NULL DEFAULT now(),
  modifie_le timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  id text PRIMARY KEY,
  compte_id text NOT NULL REFERENCES comptes (id) ON DELETE CASCADE,
  jeton text NOT NULL UNIQUE,
  expire_le timestamptz NOT NULL,
  adresse text,
  navigateur text,
  cree_le timestamptz NOT NULL DEFAULT now(),
  modifie_le timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sessions_compte ON sessions (compte_id);

CREATE TABLE comptes_fournisseurs (
  id text PRIMARY KEY,
  compte_id text NOT NULL REFERENCES comptes (id) ON DELETE CASCADE,
  fournisseur_compte text NOT NULL,
  fournisseur text NOT NULL,
  jeton_acces text,
  jeton_renouvellement text,
  jeton_identite text,
  jeton_acces_expire_le timestamptz,
  jeton_renouvellement_expire_le timestamptz,
  portee text,
  mot_de_passe text,
  cree_le timestamptz NOT NULL DEFAULT now(),
  modifie_le timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX comptes_fournisseurs_compte ON comptes_fournisseurs (compte_id);

CREATE TABLE codes (
  id text PRIMARY KEY,
  identifiant text NOT NULL,
  valeur text NOT NULL,
  expire_le timestamptz NOT NULL,
  cree_le timestamptz NOT NULL DEFAULT now(),
  modifie_le timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX codes_identifiant ON codes (identifiant);

CREATE TABLE limites (
  id text PRIMARY KEY,
  cle text NOT NULL UNIQUE,
  compte integer NOT NULL,
  dernier_appel bigint NOT NULL
);

-- Limite d'envoi de codes par adresse : personne ne bombarde une boîte depuis notre domaine (étude du 03/11, section 4).
CREATE TABLE envois_codes (
  cle text NOT NULL,
  fenetre timestamptz NOT NULL,
  envois integer NOT NULL DEFAULT 1,
  PRIMARY KEY (cle, fenetre)
);

CREATE TABLE cles_comptes (
  compte_id text PRIMARY KEY REFERENCES comptes (id) ON DELETE CASCADE,
  cle_chiffree text NOT NULL,
  version_maitresse integer NOT NULL DEFAULT 1,
  cree_le timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE profils (
  compte_id text PRIMARY KEY REFERENCES comptes (id) ON DELETE CASCADE,
  naissance_chiffree text,
  prenom_chiffre text,
  majeur_le date,
  classe text,
  voie text,
  onboarding_fini_le timestamptz,
  notifications boolean NOT NULL DEFAULT false,
  derniere_activite timestamptz NOT NULL DEFAULT now(),
  cree_le timestamptz NOT NULL DEFAULT now(),
  modifie_le timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE consentements (
  id bigserial PRIMARY KEY,
  compte_id text NOT NULL REFERENCES comptes (id) ON DELETE CASCADE,
  sujet text NOT NULL,
  version_texte text NOT NULL,
  valeur boolean NOT NULL,
  donne_le timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX consentements_compte ON consentements (compte_id);

-- Droit séparé du paiement : le compteur ne lit que cette table, jamais Stripe. Écrite par src/lib/comptes/droits.ts seulement.
CREATE TABLE droits (
  id bigserial PRIMARY KEY,
  compte_id text NOT NULL REFERENCES comptes (id) ON DELETE CASCADE,
  source text NOT NULL CHECK (source IN ('paiement', 'code', 'attribution')),
  offre text NOT NULL CHECK (offre IN ('mois', 'pack')),
  payeur text NOT NULL DEFAULT 'eleve' CHECK (payeur IN ('eleve', 'parent')),
  debut_le timestamptz NOT NULL DEFAULT now(),
  fin_le timestamptz,
  fin_prevue timestamptz,
  ferme_le timestamptz,
  motif_fermeture text,
  stripe_abonnement text,
  stripe_client text,
  cle_idempotence text NOT NULL UNIQUE,
  cree_le timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX droits_compte ON droits (compte_id) WHERE ferme_le IS NULL;
CREATE UNIQUE INDEX droits_un_seul_ouvert ON droits (compte_id) WHERE ferme_le IS NULL;

CREATE TABLE codes_premium (
  code_hache text PRIMARY KEY,
  offre text NOT NULL CHECK (offre IN ('mois', 'pack')),
  fin_le timestamptz,
  utilisations_max integer NOT NULL DEFAULT 1,
  utilisations integer NOT NULL DEFAULT 0,
  note text,
  expire_le timestamptz,
  cree_le timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE campagnes (
  pack text PRIMARY KEY,
  fin_acces timestamptz,
  fin_vente timestamptz
);

CREATE TABLE liens_parent (
  id text PRIMARY KEY,
  jeton_hache text NOT NULL UNIQUE,
  compte_id text NOT NULL REFERENCES comptes (id) ON DELETE CASCADE,
  email_parent text NOT NULL,
  offre text NOT NULL,
  etat text NOT NULL DEFAULT 'envoye' CHECK (etat IN ('envoye', 'paye', 'refuse', 'expire', 'resilie')),
  expire_le timestamptz NOT NULL,
  cree_le timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX liens_parent_compte ON liens_parent (compte_id);

CREATE TABLE evenements_stripe (
  id text PRIMARY KEY,
  recu_le timestamptz NOT NULL DEFAULT now()
);

-- Une ligne par tour : le coût, jamais le texte (contrat, section 4).
CREATE TABLE tours (
  tour_id text PRIMARY KEY,
  sujet text NOT NULL,
  -- Le lien au compte se coupe à la suppression ; la ligne de coût reste, anonyme.
  compte_id text REFERENCES comptes (id) ON DELETE SET NULL,
  tour_cle text NOT NULL,
  conversation_hache text,
  classe text NOT NULL,
  mode text NOT NULL,
  etat text NOT NULL DEFAULT 'reserve' CHECK (etat IN ('reserve', 'lance', 'solde', 'rendu', 'panne')),
  reserve_commercial boolean NOT NULL DEFAULT false,
  reserve_cout boolean NOT NULL DEFAULT false,
  fenetre timestamptz,
  jour date NOT NULL,
  fin text,
  commercial integer,
  cout integer,
  cout_usd numeric(10, 6),
  sensible boolean,
  reserve_plafond boolean NOT NULL DEFAULT false,
  adresse_hachee text,
  cree_le timestamptz NOT NULL DEFAULT now(),
  solde_le timestamptz,
  UNIQUE (sujet, tour_cle)
);
CREATE INDEX tours_a_solder ON tours (cree_le) WHERE etat IN ('reserve', 'lance');
CREATE INDEX tours_sujet ON tours (sujet, cree_le);

-- Compteurs atomiques : la condition est dans l'écriture, jamais une lecture suivie d'une écriture (étude v2, 7.3).
CREATE TABLE quotas (
  sujet text NOT NULL,
  fenetre timestamptz NOT NULL,
  utilises integer NOT NULL DEFAULT 0 CHECK (utilises >= 0),
  PRIMARY KEY (sujet, fenetre)
);

CREATE TABLE couts_jour (
  sujet text NOT NULL,
  jour date NOT NULL,
  tours integer NOT NULL DEFAULT 0 CHECK (tours >= 0),
  PRIMARY KEY (sujet, jour)
);

-- Sans compte : par adresse hachée avec le sel du jour, et un plafond global. Clé `adresse:<hachage>` ou `global`.
CREATE TABLE plafonds_visiteurs (
  cle text NOT NULL,
  jour date NOT NULL,
  tours integer NOT NULL DEFAULT 0 CHECK (tours >= 0),
  PRIMARY KEY (cle, jour)
);

CREATE TABLE pauses (
  id bigserial PRIMARY KEY,
  compte_id text REFERENCES comptes (id) ON DELETE CASCADE,
  sujet text NOT NULL,
  motif text NOT NULL CHECK (motif IN ('quarante', 'blocage')),
  depuis timestamptz NOT NULL DEFAULT now(),
  leve_le timestamptz,
  levee_par text
);
CREATE INDEX pauses_actives ON pauses (sujet) WHERE leve_le IS NULL;

CREATE TABLE conversations (
  compte_id text NOT NULL REFERENCES comptes (id) ON DELETE CASCADE,
  id text NOT NULL,
  id_hache text NOT NULL,
  donnees_chiffrees text NOT NULL,
  modifie_le timestamptz NOT NULL,
  enregistre_le timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (compte_id, id)
);

-- Une conversation sensible n'est jamais en base : seul le hachage de son id reste, pour refuser les écritures suivantes (contrat, 7.2).
CREATE TABLE conversations_sensibles (
  compte_id text NOT NULL REFERENCES comptes (id) ON DELETE CASCADE,
  id_hache text NOT NULL,
  depuis timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (compte_id, id_hache)
);

-- Identifiant haché, 8 jours : à rejouer après une restauration de sauvegarde (étude du 03/11, section 7.4).
CREATE TABLE effacements (
  compte_hache text PRIMARY KEY,
  efface_le timestamptz NOT NULL DEFAULT now(),
  purger_le timestamptz NOT NULL
);

CREATE TABLE me_prevenir (
  id bigserial PRIMARY KEY,
  compte_id text REFERENCES comptes (id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  sujet text NOT NULL DEFAULT 'rendez-vous',
  cree_le timestamptz NOT NULL DEFAULT now()
);

-- Mode `affiche` seulement : hors prod, pour voir les e-mails sans rien envoyer (contrat, section 9).
CREATE TABLE courriels_affiches (
  id bigserial PRIMARY KEY,
  a text NOT NULL,
  sujet text NOT NULL,
  texte text NOT NULL,
  html text NOT NULL,
  genre text NOT NULL,
  cree_le timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX courriels_affiches_a ON courriels_affiches (a, id DESC);

-- Dernier samedi à l'heure dite, à Paris (étude v2, 7.4 : fenêtre calculée, sans tâche planifiée). Le changement d'heure tombe un dimanche, donc ce samedi existe et est unique.
-- Testé sur chaque heure de deux ans dans src/lib/comptes/__tests__/l3.test.ts.
CREATE FUNCTION fenetre_samedi(instant timestamptz, heure integer) RETURNS timestamptz AS $$
  SELECT (date_trunc('week', (instant AT TIME ZONE 'Europe/Paris') + interval '2 days' - make_interval(hours => heure)) - interval '2 days' + make_interval(hours => heure)) AT TIME ZONE 'Europe/Paris'
$$ LANGUAGE sql STABLE;
