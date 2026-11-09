# Limite de débit par élève : phase 1 (mesure, inventaire, options)

> **Périmé le 09/11 : l'état à jour est `limite-de-debit-etat-2026-11-09.md`.** Depuis : Vercel Pro, fonctions en cdg1,
> billet signé exigé par le moteur, titre et résumé passés par le moteur, compteur des comptes en base. Ce fichier reste
> comme trace de la mesure du 16/10.

Ordre 2026-10-16-1605 (Jarvis), phase 1 seule, sans code. Périmètre réduit par Matteo (12902) : la limite n'est pas
nécessaire pour la mise en prod de test (Matteo seul sur la prod) ; elle passe **avant diffusion publique**. La phase 2
attend un go.

> **Correction du 16/10 (après fusion de #98) : l'option A n'est PAS disponible sur Hobby.** Mesure de Jarvis, 16/10
> 16h25 : `vercel firewall rules add ... --action rate_limit --rate-limit-action log` rend « Rate limiting is not
> available for this plan (401) », rien n'a été posé. La version fusionnée disait « oui » sur la foi de la doc seule,
> sans essai. Phrase qui a induit l'erreur : l'en-tête de la page Vercel « WAF Rate Limiting » (mise à jour
> 28/08/2026), « WAF Rate Limiting is available on all plans », avec la colonne Hobby du tableau des limites
> (« 1 per project », « 1,000,000 Allowed requests ») et le lien du changelog « Rate limiting now available on Hobby ».
> La doc décrit l'offre, pas ce que notre compte accepte : seul le geste le mesure. Sections 2 à 4 corrigées.

## 1. Ce que voit le moteur : mesuré

Mesure du 16/10/2026, 13:48Z. Trois appels gratuits `GET /api/v2/fiches?ids=psup:4345` (aucun modèle appelé) lancés
depuis un vrai navigateur sur https://orientai-platform.fr (curl est arrêté avant le relais par le point de contrôle
anti-bot de Vercel : 429, `x-vercel-mitigated: challenge`). Lecture : `railway logs --http --json` du déploiement
moteur 9004c48c.

| | Valeur |
|---|---|
| IP publique du poste qui a fait les appels | relevée par `api.ipify.org`, différente de la suivante (non recopiée ici : adresse du domicile) |
| `srcIp` vu par Railway pour les 3 appels `/v2/fiches` | 54.165.165.137, les trois fois, agent `node` |
| Chemin Vercel (`x-vercel-id`) | `cdg1::iad1` : entrée à Paris, fonction exécutée à Washington (iad1) |
| IP de l'élève présente dans la requête au moteur | non : le relais n'envoie que `content-type`, `accept`, `x-request-id`, `authorization` (route.ts, fiches l.51-56, flux l.193-205, signalements l.608-615) |

Conclusion : le moteur compte par **adresse de sortie de la fonction Vercel**, pas par élève. Tous les élèves servis
par la même instance de fonction partagent un seul compteur. Trois appels espacés de 2 s sont sortis par la même
adresse ; la stabilité de cette adresse sur la durée et entre instances n'est **pas mesurée** (Vercel ne publie pas
d'adresses fixes pour l'offre Hobby, à vérifier si ça compte).

Témoins et limites de la mesure :
- témoin positif des journaux : `railway logs --http` rend bien les lignes du déploiement courant (5 sur 5
  demandées) ; il rend **0 ligne** pour les déploiements retirés (01630809, 5c62d19e, 1cc32b76), donc aucun
  historique de trafic réel n'est lisible ;
- le moteur lit le premier élément de `x-forwarded-for` (server.py l.168-173 sur 534703e), Railway expose `srcIp`.
  Que les deux coïncident est **supposé** (pas de route d'écho au moteur) ; c'est le comportement documenté d'un
  proxy qui pose `x-forwarded-for`, et le relais n'en envoie aucun.

Effet aujourd'hui : en diffusion publique, la 11e question de la minute, tous élèves confondus sur une instance, rend
429 à tout le monde. Pour la prod de test (Matteo seul), sans effet.

## 2. Inventaire des routes (site refonte/clairiere 8ff27a2, moteur main 534703e)

| Route du site | Va vers | Limite aujourd'hui | Coût d'un appel |
|---|---|---|---|
| POST /api/v1/ask/stream | moteur /v2/answer/stream | moteur : 10 / 60 s par clé d'IP (l.304), donc par instance Vercel | un tour Mistral du moteur |
| GET /api/v2/fiches | moteur /v2/fiches | moteur : 60 / 60 s, compteur séparé `fiches:` (l.327, 335) | aucun modèle |
| POST /api/v1/signalements | moteur /v2/signalements | moteur : 10 / 60 s, compteur `signalements:` (l.352, 359) | écriture sur le volume, aucun modèle |
| **POST /api/v1/titre** | **Mistral UE en direct** (`MISTRAL_API_KEY` du site) | **aucune** | un appel mistral-small-2603, 350 jetons de sortie au plus |
| **POST /api/v1/summarize** | **Mistral UE en direct** | **aucune** (bornes de taille seulement : 20 messages x 8000 caractères) | un appel mistral-small-2603 |
| POST /api/v1/ask | rien | 410 | aucun |
| GET /api/v1/sonde-duree | rien | 404 en production | aucun |
| GET /api/health | rien | aucune | aucun |

Recherche de toute autre limite côté site : `git grep -iE "ratelimit|rate.?limit|upstash|429"` sur src hors tests :
seulement des codes d'erreur (`RATE_LIMITED` dans les schémas), aucun limiteur. Pas de middleware, pas de vercel.json.
Pare-feu Vercel du projet : `GET /v1/security/firewall/config/active` rend 404 « Seawall Config not found » (mesuré
deux fois le 16/10, par moi puis par Jarvis) ; ce que signifie ce 404 (pas de configuration, ou pas de pare-feu
configurable sur Hobby) n'est pas établi. Le point de contrôle anti-bot qui arrête curl est la protection par défaut
de la plateforme.

Point qui contredit la prémisse « la limite actuelle protège la clé » : elle protège la clé du **moteur**. Les routes
titre et résumé dépensent la clé Mistral **du site** sans aucune limite ; seul le point de contrôle anti-bot les
protège, et il laisse passer un navigateur automatisé (c'est par là que la mesure ci-dessus est passée).

## 3. Options chiffrées

Contrainte commune à toutes les options fondées sur l'IP : une classe derrière le NAT d'un lycée partage une seule
adresse publique. Une limite par IP calibrée pour un élève bloque la classe. Le seuil dépend donc de l'usage visé
(diffusion en classe ou non), question ouverte pour Matteo.

| | A. Règle WAF Vercel par IP | B. Empreinte HMAC de l'IP vers le moteur | C. Limiteur partagé (Upstash Redis) côté site |
|---|---|---|---|
| Principe | 1 règle de pare-feu : chemins /api/v1/* en POST, clé IP, fenêtre fixe, 429 | le relais calcule HMAC(secret, IP) et l'envoie dans un en-tête ; le moteur compte sur cet en-tête au lieu de `x-forwarded-for` | `@upstash/ratelimit` dans le relais, compteur par IP (ou empreinte) |
| Disponible sur notre offre | **non, mesuré** : refus « Rate limiting is not available for this plan (401) » à la création d'une règle en mode Log (Jarvis, 16/10 16h25), équipe en `hobby`, malgré la doc qui l'annonce sur toutes les offres ; disponible au passage en Pro (prévu avant diffusion publique), à remesurer alors par le même geste | oui, rien à acheter | service tiers nouveau : accord requis ; offre gratuite à vérifier |
| Coût | l'abonnement Pro (décision de passage déjà prévue avant diffusion publique) ; facturation de la limite à l'usage en Pro selon la doc, montant à vérifier | 0 EUR | 0 EUR si l'offre gratuite suffit (à vérifier) |
| Code | aucun pour la limite ; message 429 côté site (corps du 429 du WAF non mesuré, supposé différent de notre JSON) | site : en-tête + secret (Vercel env) ; moteur : clé du compteur, ~20 lignes + tests ; déploiement Railway (go Matteo) | site : ~40 lignes + tests, secret Upstash |
| Couvre titre et résumé | oui | **non** (ils ne passent pas par le moteur) | oui |
| IP de l'élève | reste chez Vercel, jamais dans notre code ni nos journaux | jamais en clair au moteur ; secret tournant possible (clé du jour dérivée du secret, les compteurs ne vivent que 60 s) | en clair chez Upstash sauf si on envoie l'empreinte |
| Limites | une seule règle, donc un seul compteur pour toutes les routes ciblées ; compteurs par région Vercel (élèves en France : une région) ; config hors dépôt (tableau de bord ou API) | un moteur à un seul worker garde ses compteurs en mémoire (vrai aujourd'hui, `--workers 1`, Dockerfile l.62) ; garde les quotas différenciés par route déjà en place | une dépendance et un aller-retour réseau par requête |
| Effort estimé | après passage en Pro : 30 min (règle en mode Log d'abord, puis 429) + message 429 | une demi-journée, falsification comprise | une demi-journée, plus l'accord |

Option écartée : clé par navigateur (identifiant anonyme en cookie). Elle résout le NAT de classe mais se contourne en
effaçant le cookie ; utile seulement en complément d'une limite par IP large.

## 4. Recommandation

**A + B, avant diffusion publique ; A attend le passage en Pro.**
- Filet en attendant (prod de test, Matteo seul) : un plafond de dépense sur la clé Mistral, posé par Matteo dans la
  console Mistral. Il borne la perte sans distinguer les élèves ; c'est le seul garde des routes titre et résumé tant
  que A n'est pas posé.
- A dès le passage en Pro, seul geste qui couvre titre et résumé (clé Mistral du site, aujourd'hui sans limite) et
  qui ne fait entrer aucune IP dans notre code. Seuil large, compatible avec une classe (à fixer avec Matteo selon
  l'usage visé), d'abord en action « Log » pour lire le trafic réel, puis 429. Sa disponibilité se mesure par ce
  geste en Log, pas par la doc.
- B ensuite, pour rendre aux quotas existants du moteur (10 questions, 60 fiches, 10 signalements) leur sens « par
  élève » au lieu de « par instance Vercel ». Ne touche que la clé du compteur ; le moteur reste derrière son Bearer,
  donc l'en-tête ne peut venir que du relais.
- C seulement si on veut un jour des quotas fins par route côté site, après accord.
- Message 429 côté site : une phrase pour l'élève (« Beaucoup de questions en peu de temps : attends une minute et
  renvoie la tienne. »), à poser en planche faute de maquette, et qui doit lire aussi le 429 du WAF (forme du corps à mesurer).

## 5. Hors périmètre, signalé

La fonction du relais s'exécute en **iad1 (Washington)** : `x-vercel-id` = `cdg1::iad1` sur les 3 appels mesurés,
aucune région configurée dans le dépôt (pas de vercel.json, pas de `preferredRegion`). Les questions des élèves
transitent donc par une fonction aux États-Unis avant le moteur (Railway europe-west4) et Mistral (UE). Le choix C6
(28/09) avait retiré la passerelle IA de Vercel justement comme « intermédiaire américain » (commentaire de /v1/summarize, route.ts l.364-366). À arbitrer : une région
UE (cdg1 ou fra1) pour les fonctions ; possibilité sur l'offre Hobby à mesurer par le geste, la doc ne suffit pas (cf. correction en tête).
