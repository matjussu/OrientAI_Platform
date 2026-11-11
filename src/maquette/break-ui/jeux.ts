/**
 * MAQUETTE break-ui (ordre 2026-11-11-1835), branche maquette/break-ui, jamais poussée, jamais en prod.
 *
 * Jeux de données des pires cas, posés aux frontières de données de l'application et nulle part ailleurs :
 * le stockage du navigateur (profil, historique, étapes faites, rendez-vous, possibilités, réglages de lecture),
 * les réponses de /api (compte, état du paiement, offres, rétractation, conversations du serveur), le jour du
 * navigateur (Date), et, pour le seul jeu « contenu », les données de calendrier livrées avec le code (jalons de
 * l'accueil, étapes d'Échéances, noms des démarches). Aucun composant n'est modifié.
 *
 * Limites relevées dans le code (11/11, origin/main d6b0aca), utilisées pour rester PLAUSIBLE :
 * - prénom : 40 caractères au serveur (src/lib/comptes/profil.ts:41) ; aucun maxLength au champ de Réglages ;
 * - titre d'une conversation : la question coupée à 57 caractères + « … » (deriveTitle, src/lib/storage/conversations.ts:88),
 *   120 au schéma (même fichier, l.49) ; une question fait au moins 3 caractères (route ask, z.min(3)) ;
 * - historique : 50 au plus dans le navigateur (schéma .max(50), l.57) et 50 au serveur (PLAFOND_CONVERSATIONS) ;
 * - possibilités : 200 au plus (PLAFOND, src/lib/storage/possibilites.ts) ;
 * - adresse mail : aucune limite trouvée côté application (Better Auth) ; 60 caractères ici, sans tiret ni espace.
 */

export type JeuId =
  | "demo"
  | "pire"
  | "vide"
  | "un"
  | "hier"
  | "contenu"
  | "prenom-40"
  | "prenom-capitales"
  | "prenom-arabe"
  | "prenom-emoji"
  | "prenom-vietnamien"
  | "premium"
  | "pack"
  | "mineur-attente"
  | "historique-deux-appareils"

type Moi = {
  connecte: boolean
  offre: "gratuit" | "mois" | "pack"
  reste: number | null
  retour_le: string | null
  pause: null | { motif: string; leve_le: string | null }
  mineur: boolean | null
  payeur: "eleve" | "parent" | null
  resiliation_le: string | null
  fin_le: string | null
  onboarding: null
  email: string | null
  prenom: string | null
  classe: string | null
  voie: string | null
  notifications: boolean
  appareil_marque: string | null
}

type Conversation = { id: string; title: string; messages: unknown[]; createdAt: string; updatedAt: string }

export interface Jeu {
  id: JeuId
  libelle: string
  /** Jour du navigateur, AAAA-MM-JJ (10 h du matin). */
  jour: string
  moi: Moi
  /** Profil de l'appareil (orientai_profile_v1) ; null : aucun. */
  profil: { firstName: string; audience: "lyceen" } | null
  historique: Conversation[]
  /** Conversations rendues par GET /api/v1/conversations (jeu « deux appareils » seulement). */
  serveur?: Conversation[]
  /** Marque d'appareil posée des deux côtés (jeu « deux appareils ») : la synchro de l'arrivée tourne. */
  marque?: string
  faites: string[]
  rdv: { date: string; libelle: string; quoi: string; heure: string; avec: "Ella" | "Matteo" } | null
  possibilites: number
  etatPaiement: "attente" | "parentok" | "refuse" | "fin" | ""
  /** Données livrées avec le code, remplacées : jeu « contenu » seulement (inatteignable par un élève). */
  contenu?: {
    jalons?: { date: string; libelle: string; quoi: string; demarche: "parcoursup" }[]
    filtres?: { cle: "ps" | "bl" | "re"; nom: string; couleur: string; presse: boolean }[]
    etapes?: { id: string; titre: string; ouverture: string; fin: string; lien: string; demarche: "ps" | "bl" | "re"; lib: "JUSQU'AU" | "DÈS LE"; detail: string }[]
  }
}

// ---------- Fabriques ----------

const MOI_BASE: Moi = {
  connecte: true,
  offre: "gratuit",
  reste: 5,
  retour_le: null,
  pause: null,
  mineur: false,
  payeur: null,
  resiliation_le: null,
  fin_le: null,
  onboarding: null,
  email: "lea.martin@gmail.com",
  prenom: "Léa",
  classe: "Terminale",
  voie: "Générale",
  notifications: true,
  // Sans marque, la synchro de l'arrivée s'arrête avant tout appel (synchro.ts:215) : l'appareil garde le jeu tel quel.
  appareil_marque: null,
}

const moi = (m: Partial<Moi>): Moi => ({ ...MOI_BASE, ...m })

/** Instant ISO à `jours` jours et `heures` heures avant le jour du jeu (10 h). */
function avant(jour: string, jours: number, heures = 0): string {
  const t = new Date(`${jour}T10:00:00`).getTime() - jours * 86_400_000 - heures * 3_600_000
  return new Date(t).toISOString()
}

/** Titre tel que l'application le fabrique (deriveTitle) : 60 caractères au plus, sinon 57 + « … ». */
function titre(question: string): string {
  const t = question.trim().replace(/\s+/g, " ")
  return t.length <= 60 ? t : `${t.slice(0, 57)}…`
}

function conv(id: string, question: string, quand: string): Conversation {
  return {
    id,
    title: titre(question),
    messages: [
      { id: `${id}-q`, role: "user", content: question, createdAt: quand },
      { id: `${id}-r`, role: "assistant", content: "Réponse de démonstration.", createdAt: quand },
    ],
    createdAt: quand,
    updatedAt: quand,
  }
}

const QUESTIONS_DEMO = [
  "Licence ou BUT en informatique ?",
  "Devenir kiné : le parcours",
  "Prépa MPSI : mes chances ?",
  "Quelles écoles d'architecture publiques ?",
  "BTS SIO ou BUT informatique ?",
  "Comment marche la bourse du Crous ?",
]

/** Questions longues, vraies formes d'élève : la plus longue part coupée à 57 caractères, comme dans l'application. */
const QUESTIONS_PIRES = [
  // Lien collé : aucun espace, aucune coupure possible avant la coupe à 57 caractères.
  "https://www.parcoursup.gouv.fr/trouver-une-formation/fiche?g_ta_cod=32187&typeBac=1",
  "Est-ce que je peux faire une licence de psychologie à Lyon si j'ai pris SES et HGGSP en terminale ?",
  "QUELLES ÉCOLES D'INGÉNIEUR APRÈS UN BAC STI2D ??? JE SUIS PERDU",
  "😭😭 je sais pas du tout quoi faire après le bac, aidez moi svp",
  "BTS",
  "Kinésithérapeute",
  "Mon dossier Parcoursup est-il suffisant pour Sciences Po Paris avec 14 de moyenne en terminale générale ?",
  "j'ai 11 de moyenne est ce que je peux quand même faire médecine (PASS ou LAS) à Montpellier",
  "Classe préparatoire aux grandes écoles économique et commerciale voie générale (ECG) ou licence d'économie-gestion ?",
  "c koi la diff entre un BUT et un BTS",
]

function historique(jour: string, n: number, questions: string[], prefixe: string): Conversation[] {
  // Réparties comme un vrai usage : 3 aujourd'hui, 5 cette semaine, le reste plus ancien.
  return Array.from({ length: n }, (_, i) => {
    const q = questions[i % questions.length]
    const quand = i < 3 ? avant(jour, 0, i + 1) : i < 8 ? avant(jour, i - 2) : avant(jour, 7 + i)
    return conv(`${prefixe}-${String(i).padStart(3, "0")}`, i < questions.length ? q : `${q} (${Math.floor(i / questions.length) + 1})`, quand)
  })
}

const TOUTES_ETAPES = [
  "parcoursup-voeux-2027",
  "parcoursup-confirmation-2027",
  "dse-2027",
  "parcoursup-phase-principale-2027",
  "parcoursup-classement-attente-2027",
  "parcoursup-apprentissage-2027",
  "crous-logement-2027",
  "parcoursup-phase-complementaire-2027",
  "cvec-2027",
  "inscription-admin-2027",
  "aide-mobilite-parcoursup-2027",
]

// 60 caractères, sans tiret ni espace : rien où couper avant « @ » (vérifié par jeux.test, longueur exacte).
export const MAIL_60 = "mariaclementinebernadettelouisedelacroixdupon2009@outlook.fr"
export const PRENOM_30 = "Marie-Clémentine-Bernadette-Louna"
export const PRENOM_40 = "Marie-Clémentine-Bernadette-Louna-Anaïs"

// ---------- Jeux ----------

const JOUR_DEMO = "2026-11-11"

const demo: Jeu = {
  id: "demo",
  libelle: "Démo",
  jour: JOUR_DEMO,
  moi: moi({}),
  profil: { firstName: "Léa", audience: "lyceen" },
  historique: historique(JOUR_DEMO, 6, QUESTIONS_DEMO, "demo"),
  faites: [],
  rdv: null,
  possibilites: 3,
  etatPaiement: "",
}

// Pire cas : prénom composé de 30 lettres, adresse de 60 caractères, 50 questions (le plafond) aux titres longs,
// 200 possibilités (le plafond), Premium payé par un parent pour un mineur, et le 18 janvier : jour de l'ouverture des
// vœux ET d'un rendez-vous à 18 h (deux dates le même jour, et ce jour est aujourd'hui).
const JOUR_PIRE = "2027-01-18"
const pire: Jeu = {
  id: "pire",
  libelle: "Pire cas",
  jour: JOUR_PIRE,
  moi: moi({ prenom: PRENOM_30, email: MAIL_60, offre: "mois", mineur: true, payeur: "parent", reste: null }),
  profil: { firstName: PRENOM_30, audience: "lyceen" },
  historique: historique(JOUR_PIRE, 50, QUESTIONS_PIRES, "pire"),
  faites: ["dse-2027", "cvec-2027"],
  rdv: { date: "2027-01-18", libelle: "18 janv.", quoi: "Échange en visio avec Matteo", heure: "18:00", avec: "Matteo" },
  possibilites: 200,
  etatPaiement: "",
}

// Vide : compte connecté sans prénom, aucune question, aucune possibilité, classe inconnue, et le 15 juin : plus
// aucune date de l'accueil devant soi.
const JOUR_VIDE = "2027-06-15"
const vide: Jeu = {
  id: "vide",
  libelle: "Vide",
  jour: JOUR_VIDE,
  moi: moi({ prenom: null, classe: null, voie: null }),
  profil: null,
  historique: [],
  faites: [],
  rdv: null,
  possibilites: 0,
  etatPaiement: "",
}

// Un : prénom d'une lettre, une question, une possibilité, une seule date à l'accueil (15 avril : il ne reste que le
// 1er juin), toutes les étapes cochées, Pack.
const JOUR_UN = "2027-04-15"
const un: Jeu = {
  id: "un",
  libelle: "Un",
  jour: JOUR_UN,
  moi: moi({ prenom: "J", email: "j@free.fr", offre: "pack", reste: null }),
  profil: { firstName: "J", audience: "lyceen" },
  historique: historique(JOUR_UN, 1, ["BTS"], "un"),
  faites: TOUTES_ETAPES,
  rdv: null,
  possibilites: 1,
  etatPaiement: "",
}

// Hier : le 12 mars, les vœux ont fermé la veille et ne sont pas cochés ; rendez-vous aujourd'hui à 9 h.
const JOUR_HIER = "2027-03-12"
const hier: Jeu = {
  ...demo,
  id: "hier",
  libelle: "Date d'hier",
  jour: JOUR_HIER,
  historique: historique(JOUR_HIER, 6, QUESTIONS_DEMO, "hier"),
  rdv: { date: "2027-03-12", libelle: "12 mars", quoi: "Échange en visio avec Ella", heure: "9:00", avec: "Ella" },
}

// Contenu : calendrier d'une autre année (INATTEIGNABLE par un élève : ces données sont livrées avec le code). Quatre
// dates de l'accueil la même semaine, dix étapes le même mois, deux le même jour, un nom de démarche long.
const contenu: Jeu = {
  ...demo,
  id: "contenu",
  libelle: "Contenu (calendrier)",
  jour: "2027-05-28",
  contenu: {
    jalons: [
      { date: "2027-06-01", libelle: "1er juin", quoi: "Premières réponses des formations et début de la phase principale", demarche: "parcoursup" },
      { date: "2027-06-01", libelle: "1er juin", quoi: "Ouverture du dossier social étudiant", demarche: "parcoursup" },
      { date: "2027-06-02", libelle: "2 juin", quoi: "Classement des vœux en attente", demarche: "parcoursup" },
      { date: "2027-06-04", libelle: "4 juin", quoi: "Fin du classement", demarche: "parcoursup" },
    ],
    filtres: [
      { cle: "ps", nom: "Parcoursup", couleur: "rgb(185, 205, 172)", presse: true },
      { cle: "bl", nom: "Bourse, logement et aides de la vie étudiante (Crous)", couleur: "rgb(227, 201, 139)", presse: true },
      { cle: "re", nom: "Rentrée et inscription administrative", couleur: "rgb(207, 198, 174)", presse: true },
    ],
    etapes: Array.from({ length: 11 }, (_, i) => {
      const j = [2, 3, 3, 7, 9, 11, 14, 18, 22, 25, 30][i]
      const d = `2027-06-${String(j).padStart(2, "0")}`
      return {
        id: `contenu-${i}`,
        titre: [
          "Répondre aux propositions des formations",
          "Classer vos vœux en attente",
          "Demander une bourse sur critères sociaux et un logement en résidence universitaire du Crous",
          "Formuler des vœux sur les places restantes",
          "Demander l'aide à la mobilité (500 €)",
          "Obtenir votre attestation CVEC",
          "Vous inscrire dans votre formation",
          "Répondre aux offres de logement Crous",
          "Ajouter des vœux en apprentissage",
          "Compléter votre dossier",
          "Confirmer votre inscription administrative auprès de l'établissement d'accueil",
        ][i],
        ouverture: "2027-05-20",
        fin: d,
        lien: "https://www.parcoursup.gouv.fr/",
        demarche: (["ps", "ps", "bl", "ps", "bl", "re", "re", "bl", "ps", "ps", "re"] as const)[i],
        lib: "JUSQU'AU" as const,
        detail: "Détail de l'étape, une phrase comme celles du calendrier officiel, un peu plus longue que la moyenne.",
      }
    }),
  },
}

const variantePrenom = (id: JeuId, libelle: string, prenom: string, email = MOI_BASE.email): Jeu => ({
  ...demo,
  id,
  libelle,
  moi: moi({ prenom, email }),
  profil: { firstName: prenom, audience: "lyceen" },
})

const comptes = (id: JeuId, libelle: string, m: Partial<Moi>, etatPaiement: Jeu["etatPaiement"] = ""): Jeu => ({
  ...demo,
  id,
  libelle,
  moi: moi(m),
  etatPaiement,
})

// Deux appareils : 50 questions sur cet ordinateur (le plafond du navigateur), 10 posées depuis sur le téléphone. Le
// serveur rend ses 50 plus récentes (PLAFOND_CONVERSATIONS) : les 10 du téléphone et les 40 plus récentes de
// l'ordinateur. La fusion de l'arrivée (synchro.ts, fusionner) fait l'union : 60.
const JOUR_DEUX = JOUR_DEMO
const ORDI_50 = historique(JOUR_DEUX, 50, QUESTIONS_DEMO, "ordi")
const TEL_10 = historique(JOUR_DEUX, 10, QUESTIONS_PIRES, "tel").map((c) => ({ ...c, updatedAt: avant(JOUR_DEUX, 0, 0.5), createdAt: avant(JOUR_DEUX, 0, 0.5) }))
const deuxAppareils: Jeu = {
  ...demo,
  id: "historique-deux-appareils",
  libelle: "60 questions (deux appareils)",
  moi: moi({ appareil_marque: "appareil-breakui" }),
  marque: "appareil-breakui",
  historique: ORDI_50,
  serveur: [...TEL_10, ...ORDI_50.slice(0, 40)],
}

export const JEUX: Jeu[] = [
  demo,
  pire,
  vide,
  un,
  hier,
  contenu,
  variantePrenom("prenom-40", "Prénom de 40", PRENOM_40),
  variantePrenom("prenom-capitales", "Prénom en capitales", "LOUIS-MARIE", "LOUISMARIE.DURAND@GMAIL.COM"),
  variantePrenom("prenom-arabe", "Prénom en arabe", "محمد أمين"),
  variantePrenom("prenom-emoji", "Prénom avec emoji", "🌸 Inès"),
  variantePrenom("prenom-vietnamien", "Prénom vietnamien", "Ngọc Ánh"),
  comptes("premium", "Premium", { offre: "mois", payeur: "eleve", reste: null }),
  comptes("pack", "Pack Parcoursup", { offre: "pack", reste: null }),
  comptes("mineur-attente", "Mineur, parent attendu", { mineur: true, offre: "gratuit" }, "attente"),
  deuxAppareils,
]

export type Lecture = "normale" | "tres-grand-dys"
