# Carte de la refonte Clairière

Fichier PRODUIT par `node scripts/refonte-clairiere/carte.mjs` : ne pas l'éditer à la main. Les identifiants
viennent de `docs/refonte-clairiere/atelier/canvas.json` (copie de la sauvegarde du 15/10, atelier version 116),
les annotations de `docs/refonte-clairiere/annotations.mjs`. `--verifier` échoue si ce fichier est périmé.

Compte : 80 écrans retenus sur 9 pages, 16 explorations archivées (non implémentées), 96 fichiers au total.

| Page | Écrans | Lots |
|---|---|---|
| 1. Home | 13 | 0 (coquille) puis 1 (contenu) ; 0 ; 1 ; 0 (feuille) puis 1 (historique en cartes glissantes) |
| 2. Conversation | 8 | 1 ; 2 |
| 3. Cas sensibles | 10 | 1 (sous-lot 1c) |
| 4. Pannes | 12 | 1 (sous-lot 1c) |
| 5. Mes possibilités | 6 | 2 |
| 6. Vérifié | 4 | 1 |
| 7. Échéances | 6 | 3 (sous-lot 3a) |
| 8. Rendez-vous | 14 | hors refonte, plus tard (version CIO, Matteo 12674) ; 3 (sous-lot 3c) |
| 9. Réglages | 7 | 3 (sous-lot 3b) ; 3, après le lot 1 (agit sur la conversation) |

Écrans par lot (premier lot cité) : hors refonte, plus tard (version CIO, Matteo 12674) : 9, lot 0 : 5, lot 1 : 40, lot 2 : 8, lot 3 : 18.

## 1. Home

| N° | Écran (fichier) | Artboard | Route | Lot |
|---|---|---|---|---|
| 1.1 | 1.1 Première visite : ordinateur (validé)<br>`Dir-1-matiere.dc.html` | 1280x860 (ordinateur) | / | 0 (coquille) puis 1 (contenu) |
| 1.1 | 1.1 Première visite : téléphone<br>`Home-1-tel-d1.dc.html` | 390x844 (téléphone) | / | 0 (coquille) puis 1 (contenu) |
| 1.2 | 1.2 Barre latérale masquée : ordinateur (sur téléphone le menu est toujours masqué)<br>`Home-1b-sans-menu-ordi.dc.html` | 1280x860 (ordinateur) | / | 0 |
| 1.3 | 1.3 Calendrier vide : ordinateur (raccourcis vers les pages)<br>`Home-1c-calendrier-vide-ordi.dc.html` | 1280x860 (ordinateur) | / | 1 |
| 1.3 | 1.3 Calendrier vide : téléphone (sans carte de date)<br>`Home-1c-calendrier-vide-tel.dc.html` | 390x844 (téléphone) | / | 1 |
| 1.4 | 1.4 Menu ouvert sur téléphone : feuille du bas verte (validée)<br>`Home-1d-menu-tel-feuille-verte.dc.html` | 390x844 (téléphone) | / | 0 |
| 1.5 | 1.5 Retour : ordinateur (prénom, historique, compteurs)<br>`Home-2-retour-ordi.dc.html` | 1280x860 (ordinateur) | / | 1 |
| 1.5 | 1.5 Retour : téléphone<br>`Home-2-retour-tel.dc.html` | 390x844 (téléphone) | / | 1 |
| 1.5 | 1.5 Retour : menu ouvert, historique en cartes glissantes<br>`Home-2-menu-tel-retour.dc.html` | 390x844 (téléphone) | / | 0 (feuille) puis 1 (historique en cartes glissantes) |
| 1.6 | 1.6 Retour avec un rendez-vous pris : ordinateur (visio avec l'équipe, il devient la date proche de « Vos dates »)<br>`Home-3-rdv-ordi.dc.html` | 1280x860 (ordinateur) | / | 1 |
| 1.6 | 1.6 Retour avec un rendez-vous pris : téléphone (visio avec l'équipe, la carte de la prochaine date)<br>`Home-3-rdv-tel.dc.html` | 390x844 (téléphone) | / | 1 |
| 1.7 | 1.7 Recherche dans l'historique : ordinateur (la loupe de « Vos questions », titres et texte)<br>`Home-4-recherche-ordi.dc.html` | 1280x860 (ordinateur) | / | 1 |
| 1.7 | 1.7 Recherche dans l'historique : téléphone (page « Vos questions », ouverte par « Tout voir »)<br>`Home-4-recherche-tel.dc.html` | 390x844 (téléphone) | /questions (nouvelle, téléphone, ouverte par « Tout voir ») | 1 |

### 1.1 Première visite : ordinateur (validé)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Accueil : nouveau (remplace S src/app/home-chat.tsx état vide l.333-347, EmptyStateHero, PrototypeNotice) ; Champ de question : remplacé (S MessageInput.tsx) ; Frise « Vos dates » : nouvelle
- Données : `profil`, `historique`, `possibilites`, `dates`, `fixe`
- Manques : `S-dates-2027`

### 1.1 Première visite : téléphone

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Accueil : nouveau (remplace S src/app/home-chat.tsx état vide l.333-347, EmptyStateHero, PrototypeNotice) ; Champ de question : remplacé (S MessageInput.tsx) ; Frise « Vos dates » : nouvelle ; Carte « Prochaine date Parcoursup » : nouvelle
- Données : `profil`, `historique`, `possibilites`, `dates`, `fixe`
- Manques : `S-dates-2027`

### 1.2 Barre latérale masquée : ordinateur (sur téléphone le menu est toujours masqué)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Accueil : nouveau (remplace S src/app/home-chat.tsx état vide l.333-347, EmptyStateHero, PrototypeNotice) ; Champ de question : remplacé (S MessageInput.tsx) ; Frise « Vos dates » : nouvelle ; Repli de la barre latérale : repris de S AppShell.tsx:46-53, présentation nouvelle ; Symbole : logos/symbole-sombre.svg sur le site ; pour la référence, la pièce de l'atelier en ligne déposée par Jarvis le 15/10 (atelier/_blob/6e925716….svg, mêmes 81 cercles, sérialisation différente)
- Données : `profil`, `historique`, `possibilites`, `dates`, `fixe`
- Manques : `S-dates-2027`

### 1.3 Calendrier vide : ordinateur (raccourcis vers les pages)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Accueil : nouveau (remplace S src/app/home-chat.tsx état vide l.333-347, EmptyStateHero, PrototypeNotice) ; Champ de question : remplacé (S MessageInput.tsx) ; Frise « Vos dates » : nouvelle ; 3 cartes vers Mes possibilités, Échéances, Rendez-vous : nouvelles
- Données : `profil`, `historique`, `possibilites`, `dates`, `fixe`, `completions`
- Manques : `S-dates-2027`

### 1.3 Calendrier vide : téléphone (sans carte de date)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Accueil : nouveau (remplace S src/app/home-chat.tsx état vide l.333-347, EmptyStateHero, PrototypeNotice) ; Champ de question : remplacé (S MessageInput.tsx) ; Frise « Vos dates » : nouvelle
- Données : `profil`, `historique`, `possibilites`, `dates`, `fixe`, `completions`
- Manques : `S-dates-2027`

### 1.4 Menu ouvert sur téléphone : feuille du bas verte (validée)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Accueil : nouveau (remplace S src/app/home-chat.tsx état vide l.333-347, EmptyStateHero, PrototypeNotice) ; Champ de question : remplacé (S MessageInput.tsx) ; Frise « Vos dates » : nouvelle ; Feuille du bas verte : nouvelle (remplace le tiroir gauche S SidebarMobile.tsx:37-40)
- Données : `profil`, `historique`, `possibilites`, `dates`, `fixe`
- Manques : `S-dates-2027`

### 1.5 Retour : ordinateur (prénom, historique, compteurs)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Accueil : nouveau (remplace S src/app/home-chat.tsx état vide l.333-347, EmptyStateHero, PrototypeNotice) ; Champ de question : remplacé (S MessageInput.tsx) ; Frise « Vos dates » : nouvelle ; Historique groupé (Aujourd'hui, Cette semaine, Plus ancien) et compteur : nouveaux (remplace « Récents » S Sidebar.tsx:194-227)
- Données : `profil`, `historique`, `possibilites`, `dates`, `fixe`
- Manques : `S-dates-2027`

### 1.5 Retour : téléphone

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Accueil : nouveau (remplace S src/app/home-chat.tsx état vide l.333-347, EmptyStateHero, PrototypeNotice) ; Champ de question : remplacé (S MessageInput.tsx) ; Frise « Vos dates » : nouvelle
- Données : `profil`, `historique`, `possibilites`, `dates`, `fixe`
- Manques : `S-dates-2027`

### 1.5 Retour : menu ouvert, historique en cartes glissantes

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Accueil : nouveau (remplace S src/app/home-chat.tsx état vide l.333-347, EmptyStateHero, PrototypeNotice) ; Champ de question : remplacé (S MessageInput.tsx) ; Frise « Vos dates » : nouvelle ; Historique en cartes glissantes : nouveau
- Données : `profil`, `historique`, `possibilites`, `dates`, `fixe`
- Manques : `S-dates-2027`

### 1.6 Retour avec un rendez-vous pris : ordinateur (visio avec l'équipe, il devient la date proche de « Vos dates »)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Accueil : nouveau (remplace S src/app/home-chat.tsx état vide l.333-347, EmptyStateHero, PrototypeNotice) ; Champ de question : remplacé (S MessageInput.tsx) ; Frise « Vos dates » : nouvelle ; Le rendez-vous devient la date proche de « Vos dates » ; Variante équipe (visio avec Ella, 18 h 00) validée par Matteo (12678, 15/10) : la SAUVEGARDE fait foi, pas l'atelier en ligne ; fichier à recopier dans atelier/ et empreinte à refaire au début du lot 1 (consigne de Jarvis du 15/10)
- Données : `profil`, `historique`, `possibilites`, `dates`, `fixe`, `rdv`
- Manques : `S-dates-2027`, `S-rdv-stockage`

### 1.6 Retour avec un rendez-vous pris : téléphone (visio avec l'équipe, la carte de la prochaine date)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Accueil : nouveau (remplace S src/app/home-chat.tsx état vide l.333-347, EmptyStateHero, PrototypeNotice) ; Champ de question : remplacé (S MessageInput.tsx) ; Frise « Vos dates » : nouvelle ; Carte « Votre rendez-vous » ; Variante équipe validée (Matteo 12678), même consigne que l'écran ordinateur
- Données : `profil`, `historique`, `possibilites`, `dates`, `fixe`, `rdv`
- Manques : `S-dates-2027`, `S-rdv-stockage`

### 1.7 Recherche dans l'historique : ordinateur (la loupe de « Vos questions », titres et texte)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Accueil : nouveau (remplace S src/app/home-chat.tsx état vide l.333-347, EmptyStateHero, PrototypeNotice) ; Champ de question : remplacé (S MessageInput.tsx) ; Frise « Vos dates » : nouvelle ; Champ de recherche dans « Vos questions » : nouveau
- Données : `profil`, `historique`, `possibilites`, `dates`, `fixe`
- Manques : `S-dates-2027`, `S-recherche-historique`

### 1.7 Recherche dans l'historique : téléphone (page « Vos questions », ouverte par « Tout voir »)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Accueil : nouveau (remplace S src/app/home-chat.tsx état vide l.333-347, EmptyStateHero, PrototypeNotice) ; Champ de question : remplacé (S MessageInput.tsx) ; Frise « Vos dates » : nouvelle ; Page « Vos questions » : nouvelle
- Données : `profil`, `historique`, `possibilites`, `dates`, `fixe`
- Manques : `S-dates-2027`, `S-recherche-historique`

## 2. Conversation

| N° | Écran (fichier) | Artboard | Route | Lot |
|---|---|---|---|---|
| 2.1 | 2.1 Question envoyée, Claire réfléchit : ordinateur<br>`Conv-1-attente-ordi.dc.html` | 1280x860 (ordinateur) | /conversation/[id] (nouvelle, conversations locales) | 1 |
| 2.1 | 2.1 Question envoyée, Claire réfléchit : téléphone<br>`Conv-1-attente-tel.dc.html` | 390x844 (téléphone) | /conversation/[id] (nouvelle, conversations locales) | 1 |
| 2.2 | 2.2 Réponse simple : ordinateur (champ flottant, validé)<br>`Conv-2C-reponse-ordi.dc.html` | 1280x860 (ordinateur) | /conversation/[id] (nouvelle, conversations locales) | 1 |
| 2.2 | 2.2 Réponse simple : téléphone<br>`Conv-2C-reponse-tel.dc.html` | 390x844 (téléphone) | /conversation/[id] (nouvelle, conversations locales) | 1 |
| 2.3 | 2.3 Réponse avec formations : ordinateur<br>`Conv-3-formations-ordi.dc.html` | 1280x860 (ordinateur) | /conversation/[id] (nouvelle, conversations locales) | 1 |
| 2.3 | 2.3 Réponse avec formations : téléphone<br>`Conv-3-formations-tel.dc.html` | 390x844 (téléphone) | /conversation/[id] (nouvelle, conversations locales) | 1 |
| 2.4 | 2.4 Fiche formation : ordinateur (barre latérale repliée tant que la fiche est ouverte)<br>`Conv-5-fiche-ordi.dc.html` | 1280x860 (ordinateur) | /conversation/[id]?fiche=<id> (proposé, pour l'état reproductible) | 2 |
| 2.4 | 2.4 Fiche formation : téléphone (feuille du bas)<br>`Conv-5-fiche-tel.dc.html` | 390x844 (téléphone) | /conversation/[id]?fiche=<id> | 2 |

### 2.1 Question envoyée, Claire réfléchit : ordinateur

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Fil de conversation : remplacé (S Conversation.tsx, Message.tsx) ; Champ flottant : remplacé (S MessageInput.tsx) ; Étapes en cours et symbole animé (éclosion, logos/symbole-anime.svg.txt, charte du mouvement du prototype) ; Bouton Arrêter
- Données : `flux`, `etapes`, `token`, `sources`, `formations`, `verification`, `historique`
- Manques : `S-route-conversation`

### 2.1 Question envoyée, Claire réfléchit : téléphone

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Fil de conversation : remplacé (S Conversation.tsx, Message.tsx) ; Champ flottant : remplacé (S MessageInput.tsx)
- Données : `flux`, `etapes`, `token`, `sources`, `formations`, `verification`, `historique`
- Manques : `S-route-conversation`

### 2.2 Réponse simple : ordinateur (champ flottant, validé)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Fil de conversation : remplacé (S Conversation.tsx, Message.tsx) ; Champ flottant : remplacé (S MessageInput.tsx) ; Badge « Vérifié dans N sources officielles », sources en exposants + pastilles : remplacés (S TextesOfficiels.tsx) ; Rangée copier / écouter / drapeau
- Données : `flux`, `etapes`, `token`, `sources`, `formations`, `verification`, `historique`
- Manques : `S-route-conversation`, `S-tts`

### 2.2 Réponse simple : téléphone

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Fil de conversation : remplacé (S Conversation.tsx, Message.tsx) ; Champ flottant : remplacé (S MessageInput.tsx)
- Données : `flux`, `etapes`, `token`, `sources`, `formations`, `verification`, `historique`
- Manques : `S-route-conversation`, `S-tts`

### 2.3 Réponse avec formations : ordinateur

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Fil de conversation : remplacé (S Conversation.tsx, Message.tsx) ; Champ flottant : remplacé (S MessageInput.tsx) ; Cartes de formation (3 chiffres, signet Sauvegarder) : remplacent S FormationsBlocs.tsx (liste, tableau, fiche) ; aucun tableau
- Données : `flux`, `etapes`, `token`, `sources`, `formations`, `verification`, `historique`, `possibilites`
- Manques : `S-route-conversation`

### 2.3 Réponse avec formations : téléphone

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Fil de conversation : remplacé (S Conversation.tsx, Message.tsx) ; Champ flottant : remplacé (S MessageInput.tsx)
- Données : `flux`, `etapes`, `token`, `sources`, `formations`, `verification`, `historique`, `possibilites`
- Manques : `S-route-conversation`

### 2.4 Fiche formation : ordinateur (barre latérale repliée tant que la fiche est ouverte)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Fil de conversation : remplacé (S Conversation.tsx, Message.tsx) ; Champ flottant : remplacé (S MessageInput.tsx) ; Fiche formation : remplace S src/components/panneau/PanneauFiche.tsx:385 ; la barre latérale se replie tant que la fiche est ouverte ; Carte de France avec repère : nouvelle (fond de carte réel à brancher, MapLibre ou équivalent, README l.64-65)
- Données : `flux`, `etapes`, `token`, `sources`, `formations`, `verification`, `historique`, `fiche`, `possibilites`
- Manques : `S-route-conversation`, `M-fiche-tendance`, `M-fiche-carte`, `M-fiche-promo`, `M-fiche-insertion`

### 2.4 Fiche formation : téléphone (feuille du bas)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Fil de conversation : remplacé (S Conversation.tsx, Message.tsx) ; Champ flottant : remplacé (S MessageInput.tsx) ; Fiche en feuille du bas haute
- Données : `flux`, `etapes`, `token`, `sources`, `formations`, `verification`, `historique`, `fiche`, `possibilites`
- Manques : `S-route-conversation`, `M-fiche-tendance`, `M-fiche-carte`, `M-fiche-promo`, `M-fiche-insertion`

## 3. Cas sensibles

| N° | Écran (fichier) | Artboard | Route | Lot |
|---|---|---|---|---|
| 3.1 | 3.1 Crise : ordinateur (titre neutre, pas de badge vérifié, numéros en deux colonnes)<br>`Cas-1-crise-ordi.dc.html` | 1280x860 (ordinateur) | /conversation/[id] | 1 (sous-lot 1c) |
| 3.1 | 3.1 Crise : téléphone (la liste défile, le 15 en premier)<br>`Cas-1-crise-tel.dc.html` | 390x844 (téléphone) | /conversation/[id] | 1 (sous-lot 1c) |
| 3.2 | 3.2 Mal-être fort : ordinateur (encart avant la réponse, hors de la réponse)<br>`Cas-2-aide-fort-ordi.dc.html` | 1280x860 (ordinateur) | /conversation/[id] | 1 (sous-lot 1c) |
| 3.2 | 3.2 Mal-être fort : téléphone<br>`Cas-2-aide-fort-tel.dc.html` | 390x844 (téléphone) | /conversation/[id] | 1 (sous-lot 1c) |
| 3.3 | 3.3 Mal-être léger : ordinateur (vu en bas de réponse, encart après les sources)<br>`Cas-3-aide-leger-ordi.dc.html` | 1280x860 (ordinateur) | /conversation/[id] | 1 (sous-lot 1c) |
| 3.3 | 3.3 Mal-être léger : téléphone (bas de réponse)<br>`Cas-3-aide-leger-tel.dc.html` | 390x844 (téléphone) | /conversation/[id] | 1 (sous-lot 1c) |
| 3.4 | 3.4 Phrase douce : ordinateur (vu en bas de réponse, sans carte)<br>`Cas-4-phrase-douce-ordi.dc.html` | 1280x860 (ordinateur) | /conversation/[id] | 1 (sous-lot 1c) |
| 3.4 | 3.4 Phrase douce : téléphone (bas de réponse)<br>`Cas-4-phrase-douce-tel.dc.html` | 390x844 (téléphone) | /conversation/[id] | 1 (sous-lot 1c) |
| 3.5 | 3.5 Hors sujet : ordinateur (pas de badge vérifié ; question d'exemple)<br>`Cas-5-hors-sujet-ordi.dc.html` | 1280x860 (ordinateur) | /conversation/[id] | 1 (sous-lot 1c) |
| 3.5 | 3.5 Hors sujet : téléphone<br>`Cas-5-hors-sujet-tel.dc.html` | 390x844 (téléphone) | /conversation/[id] | 1 (sous-lot 1c) |

### 3.1 Crise : ordinateur (titre neutre, pas de badge vérifié, numéros en deux colonnes)

- Composants : Sous-lot 1c : encarts d'aide et de crise dans src/components/clairiere/conversation/Reponse.tsx (EncartAide, Crise ; classes .aide .appels .appel .appel-btn ; encart d'aide en section hors du bloc de la réponse), modèle src/lib/clairiere/reponse.ts (contrats C1, C2, M1 en prod) ; remplace S CrisisSupport, Message.tsx:147 ; 6 numéros, le 15 en premier, deux colonnes ; titre neutre « Conversation » ; pas de badge ; champ « Écrire à Claire »
- Données : `flux`, `token`, `aide`, `court_circuit`
- Manques : aucun relevé

### 3.1 Crise : téléphone (la liste défile, le 15 en premier)

- Composants : Sous-lot 1c : encarts d'aide et de crise dans src/components/clairiere/conversation/Reponse.tsx (EncartAide, Crise ; classes .aide .appels .appel .appel-btn ; encart d'aide en section hors du bloc de la réponse), modèle src/lib/clairiere/reponse.ts (contrats C1, C2, M1 en prod) ; remplace S CrisisSupport, Message.tsx:147
- Données : `flux`, `token`, `aide`, `court_circuit`
- Manques : aucun relevé

### 3.2 Mal-être fort : ordinateur (encart avant la réponse, hors de la réponse)

- Composants : Sous-lot 1c : encarts d'aide et de crise dans src/components/clairiere/conversation/Reponse.tsx (EncartAide, Crise ; classes .aide .appels .appel .appel-btn ; encart d'aide en section hors du bloc de la réponse), modèle src/lib/clairiere/reponse.ts (contrats C1, C2, M1 en prod) ; remplace S CrisisSupport, Message.tsx:147 ; Encart au-dessus de la réponse (aide.position = tete)
- Données : `flux`, `token`, `aide`, `court_circuit`, `sources`, `verification`
- Manques : aucun relevé

### 3.2 Mal-être fort : téléphone

- Composants : Sous-lot 1c : encarts d'aide et de crise dans src/components/clairiere/conversation/Reponse.tsx (EncartAide, Crise ; classes .aide .appels .appel .appel-btn ; encart d'aide en section hors du bloc de la réponse), modèle src/lib/clairiere/reponse.ts (contrats C1, C2, M1 en prod) ; remplace S CrisisSupport, Message.tsx:147
- Données : `flux`, `token`, `aide`, `court_circuit`, `sources`, `verification`
- Manques : aucun relevé

### 3.3 Mal-être léger : ordinateur (vu en bas de réponse, encart après les sources)

- Composants : Sous-lot 1c : encarts d'aide et de crise dans src/components/clairiere/conversation/Reponse.tsx (EncartAide, Crise ; classes .aide .appels .appel .appel-btn ; encart d'aide en section hors du bloc de la réponse), modèle src/lib/clairiere/reponse.ts (contrats C1, C2, M1 en prod) ; remplace S CrisisSupport, Message.tsx:147 ; Encart après les sources (aide.position = fin)
- Données : `flux`, `token`, `aide`, `court_circuit`, `sources`
- Manques : aucun relevé

### 3.3 Mal-être léger : téléphone (bas de réponse)

- Composants : Sous-lot 1c : encarts d'aide et de crise dans src/components/clairiere/conversation/Reponse.tsx (EncartAide, Crise ; classes .aide .appels .appel .appel-btn ; encart d'aide en section hors du bloc de la réponse), modèle src/lib/clairiere/reponse.ts (contrats C1, C2, M1 en prod) ; remplace S CrisisSupport, Message.tsx:147
- Données : `flux`, `token`, `aide`, `court_circuit`, `sources`
- Manques : aucun relevé

### 3.4 Phrase douce : ordinateur (vu en bas de réponse, sans carte)

- Composants : Sous-lot 1c : encarts d'aide et de crise dans src/components/clairiere/conversation/Reponse.tsx (EncartAide, Crise ; classes .aide .appels .appel .appel-btn ; encart d'aide en section hors du bloc de la réponse), modèle src/lib/clairiere/reponse.ts (contrats C1, C2, M1 en prod) ; remplace S CrisisSupport, Message.tsx:147 ; Phrase douce .doux en fin de réponse, avant les sources (aide.type = doux) ; Cartes compactes (2 cartes ou moins, lib/clairiere/cartes.ts) ; comparé à une référence dérivée : cartes et note sous l'essentiel (place absente de la trame, décision Jarvis 15/10 23h33, à confirmer par Matteo), « 17 places » en insécable (accord 16/10 00h22)
- Données : `flux`, `token`, `aide`, `court_circuit`, `sources`, `formations`
- Manques : aucun relevé

### 3.4 Phrase douce : téléphone (bas de réponse)

- Composants : Sous-lot 1c : encarts d'aide et de crise dans src/components/clairiere/conversation/Reponse.tsx (EncartAide, Crise ; classes .aide .appels .appel .appel-btn ; encart d'aide en section hors du bloc de la réponse), modèle src/lib/clairiere/reponse.ts (contrats C1, C2, M1 en prod) ; remplace S CrisisSupport, Message.tsx:147
- Données : `flux`, `token`, `aide`, `court_circuit`, `sources`
- Manques : aucun relevé

### 3.5 Hors sujet : ordinateur (pas de badge vérifié ; question d'exemple)

- Composants : Sous-lot 1c : encarts d'aide et de crise dans src/components/clairiere/conversation/Reponse.tsx (EncartAide, Crise ; classes .aide .appels .appel .appel-btn ; encart d'aide en section hors du bloc de la réponse), modèle src/lib/clairiere/reponse.ts (contrats C1, C2, M1 en prod) ; remplace S CrisisSupport, Message.tsx:147 ; Réponse simple sans badge
- Données : `flux`, `token`, `aide`, `court_circuit`
- Manques : aucun relevé

### 3.5 Hors sujet : téléphone

- Composants : Sous-lot 1c : encarts d'aide et de crise dans src/components/clairiere/conversation/Reponse.tsx (EncartAide, Crise ; classes .aide .appels .appel .appel-btn ; encart d'aide en section hors du bloc de la réponse), modèle src/lib/clairiere/reponse.ts (contrats C1, C2, M1 en prod) ; remplace S CrisisSupport, Message.tsx:147
- Données : `flux`, `token`, `aide`, `court_circuit`
- Manques : aucun relevé

## 4. Pannes

| N° | Écran (fichier) | Artboard | Route | Lot |
|---|---|---|---|---|
| 4.1 | 4.1 Réponse incomplète : ordinateur (réponse de secours du moteur, ce qui est vérifié en cartes)<br>`Pan-1-reponse-incomplete-ordi.dc.html` | 1280x860 (ordinateur) | /conversation/[id] | 1 (sous-lot 1c) |
| 4.1 | 4.1 Réponse incomplète : téléphone<br>`Pan-1-reponse-incomplete-tel.dc.html` | 390x844 (téléphone) | /conversation/[id] | 1 (sous-lot 1c) |
| 4.2 | 4.2 Connexion perdue : ordinateur (ligne sous la question, la question est gardée)<br>`Pan-2-connexion-perdue-ordi.dc.html` | 1280x860 (ordinateur) | /conversation/[id] | 1 (sous-lot 1c) |
| 4.2 | 4.2 Connexion perdue : téléphone<br>`Pan-2-connexion-perdue-tel.dc.html` | 390x844 (téléphone) | /conversation/[id] | 1 (sous-lot 1c) |
| 4.3 | 4.3 Claire indisponible : ordinateur (panne serveur ou délai dépassé ; pas de lien, le drapeau vit sous les réponses)<br>`Pan-3-claire-indisponible-ordi.dc.html` | 1280x860 (ordinateur) | /conversation/[id] | 1 (sous-lot 1c) |
| 4.3 | 4.3 Claire indisponible : téléphone<br>`Pan-3-claire-indisponible-tel.dc.html` | 390x844 (téléphone) | /conversation/[id] | 1 (sous-lot 1c) |
| 4.4 | 4.4 Réponse arrêtée : ordinateur (bouton Arrêter pendant la réflexion)<br>`Pan-4-reponse-arretee-ordi.dc.html` | 1280x860 (ordinateur) | /conversation/[id] | 1 (sous-lot 1c) |
| 4.4 | 4.4 Réponse arrêtée : téléphone<br>`Pan-4-reponse-arretee-tel.dc.html` | 390x844 (téléphone) | /conversation/[id] | 1 (sous-lot 1c) |
| 4.5 | 4.5 Signaler : ordinateur (petite fenêtre ouverte depuis le drapeau)<br>`Pan-5-signaler-ordi.dc.html` | 1280x860 (ordinateur) | /conversation/[id] | 1 (sous-lot 1c) |
| 4.5 | 4.5 Signaler : téléphone (feuille du bas)<br>`Pan-5-signaler-tel.dc.html` | 390x844 (téléphone) | /conversation/[id] | 1 (sous-lot 1c) |
| 4.6 | 4.6 Signalement envoyé : ordinateur (drapeau plein, confirmation)<br>`Pan-6-signale-ordi.dc.html` | 1280x860 (ordinateur) | /conversation/[id] | 1 (sous-lot 1c) |
| 4.6 | 4.6 Signalement envoyé : téléphone<br>`Pan-6-signale-tel.dc.html` | 390x844 (téléphone) | /conversation/[id] | 1 (sous-lot 1c) |

### 4.1 Réponse incomplète : ordinateur (réponse de secours du moteur, ce qui est vérifié en cartes)

- Composants : Sous-lot 1c : ligne de panne src/components/clairiere/conversation/LignePanne.tsx (.panne + .btn-reessayer), pannes calculées par use-tour.ts ; remplace l'encadré rouge de S home-chat.tsx / Conversation.tsx ; Réponse de secours : phrase du moteur en gras, cartes de formation, « Reprendre la question » (ReponseSecours dans Reponse.tsx, lireSecours dans reponse.ts) ; pastilles tirées des sources des chiffres des cartes (cartes.ts : le secours n'écrit pas « Sources : »)
- Données : `flux`, `erreurs`, `secours`, `formations`, `sources`, `verification`
- Manques : aucun relevé

### 4.1 Réponse incomplète : téléphone

- Composants : Sous-lot 1c : ligne de panne src/components/clairiere/conversation/LignePanne.tsx (.panne + .btn-reessayer), pannes calculées par use-tour.ts ; remplace l'encadré rouge de S home-chat.tsx / Conversation.tsx
- Données : `flux`, `erreurs`, `secours`, `formations`
- Manques : aucun relevé

### 4.2 Connexion perdue : ordinateur (ligne sous la question, la question est gardée)

- Composants : Sous-lot 1c : ligne de panne src/components/clairiere/conversation/LignePanne.tsx (.panne + .btn-reessayer), pannes calculées par use-tour.ts ; remplace l'encadré rouge de S home-chat.tsx / Conversation.tsx ; Échec réseau côté élève : la question est gardée
- Données : `flux`, `erreurs`, `secours`
- Manques : aucun relevé

### 4.2 Connexion perdue : téléphone

- Composants : Sous-lot 1c : ligne de panne src/components/clairiere/conversation/LignePanne.tsx (.panne + .btn-reessayer), pannes calculées par use-tour.ts ; remplace l'encadré rouge de S home-chat.tsx / Conversation.tsx
- Données : `flux`, `erreurs`, `secours`
- Manques : aucun relevé

### 4.3 Claire indisponible : ordinateur (panne serveur ou délai dépassé ; pas de lien, le drapeau vit sous les réponses)

- Composants : Sous-lot 1c : ligne de panne src/components/clairiere/conversation/LignePanne.tsx (.panne + .btn-reessayer), pannes calculées par use-tour.ts ; remplace l'encadré rouge de S home-chat.tsx / Conversation.tsx ; Erreur moteur ou délai total
- Données : `flux`, `erreurs`, `secours`
- Manques : aucun relevé

### 4.3 Claire indisponible : téléphone

- Composants : Sous-lot 1c : ligne de panne src/components/clairiere/conversation/LignePanne.tsx (.panne + .btn-reessayer), pannes calculées par use-tour.ts ; remplace l'encadré rouge de S home-chat.tsx / Conversation.tsx
- Données : `flux`, `erreurs`, `secours`
- Manques : aucun relevé

### 4.4 Réponse arrêtée : ordinateur (bouton Arrêter pendant la réflexion)

- Composants : Sous-lot 1c : ligne de panne src/components/clairiere/conversation/LignePanne.tsx (.panne + .btn-reessayer), pannes calculées par use-tour.ts ; remplace l'encadré rouge de S home-chat.tsx / Conversation.tsx ; « Vous avez arrêté la réponse. » + Relancer
- Données : `flux`, `erreurs`, `secours`
- Manques : aucun relevé

### 4.4 Réponse arrêtée : téléphone

- Composants : Sous-lot 1c : ligne de panne src/components/clairiere/conversation/LignePanne.tsx (.panne + .btn-reessayer), pannes calculées par use-tour.ts ; remplace l'encadré rouge de S home-chat.tsx / Conversation.tsx
- Données : `flux`, `erreurs`, `secours`
- Manques : aucun relevé

### 4.5 Signaler : ordinateur (petite fenêtre ouverte depuis le drapeau)

- Composants : Sous-lot 1c : ligne de panne src/components/clairiere/conversation/LignePanne.tsx (.panne + .btn-reessayer), pannes calculées par use-tour.ts ; remplace l'encadré rouge de S home-chat.tsx / Conversation.tsx ; Petite fenêtre Signaler : src/components/clairiere/conversation/Signaler.tsx (3 motifs, détail facultatif, identifiant du tour joint sans être affiché) ; relais POST /api/v1/signalements (route.ts, lib/clairiere/signalement.ts) ; échec d'envoi : Q11
- Données : `flux`, `erreurs`, `secours`
- Manques : `M-signalement`

### 4.5 Signaler : téléphone (feuille du bas)

- Composants : Sous-lot 1c : ligne de panne src/components/clairiere/conversation/LignePanne.tsx (.panne + .btn-reessayer), pannes calculées par use-tour.ts ; remplace l'encadré rouge de S home-chat.tsx / Conversation.tsx ; Feuille du bas Signaler
- Données : `flux`, `erreurs`, `secours`
- Manques : `M-signalement`

### 4.6 Signalement envoyé : ordinateur (drapeau plein, confirmation)

- Composants : Sous-lot 1c : ligne de panne src/components/clairiere/conversation/LignePanne.tsx (.panne + .btn-reessayer), pannes calculées par use-tour.ts ; remplace l'encadré rouge de S home-chat.tsx / Conversation.tsx ; Drapeau plein + « Merci, c'est transmis. »
- Données : `flux`, `erreurs`, `secours`
- Manques : `M-signalement`

### 4.6 Signalement envoyé : téléphone

- Composants : Sous-lot 1c : ligne de panne src/components/clairiere/conversation/LignePanne.tsx (.panne + .btn-reessayer), pannes calculées par use-tour.ts ; remplace l'encadré rouge de S home-chat.tsx / Conversation.tsx
- Données : `flux`, `erreurs`, `secours`
- Manques : `M-signalement`

## 5. Mes possibilités

| N° | Écran (fichier) | Artboard | Route | Lot |
|---|---|---|---|---|
| 5.1 | 5.1 Mon parcours : ordinateur (frise par années, suites en pointillés)<br>`Pos-1-parcours-ordi.dc.html` | 1280x860 (ordinateur) | /mes-possibilites | 2 |
| 5.1 | 5.1 Mon parcours : téléphone (une formation par ligne, règle des années)<br>`Pos-1-parcours-tel.dc.html` | 390x844 (téléphone) | /mes-possibilites | 2 |
| 5.2 | 5.2 Page vide : ordinateur (comment sauvegarder, bouton vers Claire)<br>`Pos-2-vide-ordi.dc.html` | 1280x860 (ordinateur) | /mes-possibilites | 2 |
| 5.2 | 5.2 Page vide : téléphone<br>`Pos-2-vide-tel.dc.html` | 390x844 (téléphone) | /mes-possibilites | 2 |
| 5.3 | 5.3 Une formation : ordinateur (suites en pointillés, invitation à demander à Claire)<br>`Pos-3-une-ordi.dc.html` | 1280x860 (ordinateur) | /mes-possibilites | 2 |
| 5.3 | 5.3 Une formation : téléphone<br>`Pos-3-une-tel.dc.html` | 390x844 (téléphone) | /mes-possibilites | 2 |

### 5.1 Mon parcours : ordinateur (frise par années, suites en pointillés)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Frise par années : remplacée (S src/components/possibilites/MesPossibilites.tsx, FriseOrdi, FriseTelephone), repères repris de S src/lib/panneau/suites.ts:7-21 et durees.ts ; Légende par type (licence, BUT, école), suites en pointillés, croix pour retirer
- Données : `possibilites`
- Manques : aucun relevé

### 5.1 Mon parcours : téléphone (une formation par ligne, règle des années)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Frise par années : remplacée (S src/components/possibilites/MesPossibilites.tsx, FriseOrdi, FriseTelephone), repères repris de S src/lib/panneau/suites.ts:7-21 et durees.ts ; Une formation par ligne + piste alignée sur la règle des années
- Données : `possibilites`
- Manques : aucun relevé

### 5.2 Page vide : ordinateur (comment sauvegarder, bouton vers Claire)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Frise par années : remplacée (S src/components/possibilites/MesPossibilites.tsx, FriseOrdi, FriseTelephone), repères repris de S src/lib/panneau/suites.ts:7-21 et durees.ts ; Carrousel CSS de 4 formations réelles (3 s chacune), repli prefers-reduced-motion ; @keyframes carte-defile, signet-plein, signet-anneau de clairiere.css
- Données : `possibilites`, `fixe`
- Manques : aucun relevé

### 5.2 Page vide : téléphone

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Frise par années : remplacée (S src/components/possibilites/MesPossibilites.tsx, FriseOrdi, FriseTelephone), repères repris de S src/lib/panneau/suites.ts:7-21 et durees.ts
- Données : `possibilites`, `fixe`
- Manques : aucun relevé

### 5.3 Une formation : ordinateur (suites en pointillés, invitation à demander à Claire)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Frise par années : remplacée (S src/components/possibilites/MesPossibilites.tsx, FriseOrdi, FriseTelephone), repères repris de S src/lib/panneau/suites.ts:7-21 et durees.ts ; Invitation « Demander à Claire »
- Données : `possibilites`
- Manques : aucun relevé

### 5.3 Une formation : téléphone

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Frise par années : remplacée (S src/components/possibilites/MesPossibilites.tsx, FriseOrdi, FriseTelephone), repères repris de S src/lib/panneau/suites.ts:7-21 et durees.ts
- Données : `possibilites`
- Manques : aucun relevé

## 6. Vérifié

| N° | Écran (fichier) | Artboard | Route | Lot |
|---|---|---|---|---|
| 6.1 | 6.1 Vérifié ouvert : ordinateur (chiffres retrouvés, fiches lues, pages officielles)<br>`Ver-1-ouvert-ordi.dc.html` | 1280x860 (ordinateur) | /conversation/[id] | 1 |
| 6.1 | 6.1 Vérifié ouvert : téléphone<br>`Ver-1-ouvert-tel.dc.html` | 390x844 (téléphone) | /conversation/[id] | 1 |
| 6.2 | 6.2 Absence : ordinateur (cherché sans résultat en tête)<br>`Ver-2-absence-ordi.dc.html` | 1280x860 (ordinateur) | /conversation/[id] | 1 |
| 6.2 | 6.2 Absence : téléphone<br>`Ver-2-absence-tel.dc.html` | 390x844 (téléphone) | /conversation/[id] | 1 |

### 6.1 Vérifié ouvert : ordinateur (chiffres retrouvés, fiches lues, pages officielles)

- Composants : Panneau Vérifié sous le badge : remplacé (S VerifieLigne.tsx, ouvert seulement si verification.ouvrir, Message.tsx:162-164) ; En tête « N chiffres de cette réponse retrouvés » (chiffres_verifies), fiches lues cliquables, pages officielles en lien externe
- Données : `verification`, `sources`, `etapes`
- Manques : `M-verifie-listes`, `M-verifie-filtres`

### 6.1 Vérifié ouvert : téléphone

- Composants : Panneau Vérifié sous le badge : remplacé (S VerifieLigne.tsx, ouvert seulement si verification.ouvrir, Message.tsx:162-164)
- Données : `verification`, `sources`, `etapes`
- Manques : `M-verifie-listes`, `M-verifie-filtres`

### 6.2 Absence : ordinateur (cherché sans résultat en tête)

- Composants : Panneau Vérifié sous le badge : remplacé (S VerifieLigne.tsx, ouvert seulement si verification.ouvrir, Message.tsx:162-164) ; Absence affirmée : ouvert tout seul (ouvrir = true), « Cherché sans résultat » en pointillés avec la recherche nommée
- Données : `verification`, `sources`, `etapes`
- Manques : `M-verifie-listes`, `M-verifie-filtres`

### 6.2 Absence : téléphone

- Composants : Panneau Vérifié sous le badge : remplacé (S VerifieLigne.tsx, ouvert seulement si verification.ouvrir, Message.tsx:162-164)
- Données : `verification`, `sources`, `etapes`
- Manques : `M-verifie-listes`, `M-verifie-filtres`

## 7. Échéances

| N° | Écran (fichier) | Artboard | Route | Lot |
|---|---|---|---|---|
| 7.1 | 7.1 En pleine année : ordinateur (prochaine étape, frise de l'année, mois par mois ; dates de démo)<br>`Ech-1-annee-ordi.dc.html` | 1280x860 (ordinateur) | /echeances (remplace /calendrier, redirection) | 3 (sous-lot 3a) |
| 7.1 | 7.1 En pleine année : téléphone (filtres, prochaine étape, mois par mois)<br>`Ech-1-annee-tel.dc.html` | 390x844 (téléphone) | /echeances (remplace /calendrier, redirection) | 3 (sous-lot 3a) |
| 7.2 | 7.2 Une étape cochée : ordinateur (la suivante passe en tête, Annuler dans la confirmation)<br>`Ech-2-coche-ordi.dc.html` | 1280x860 (ordinateur) | /echeances (remplace /calendrier, redirection) | 3 (sous-lot 3a) |
| 7.2 | 7.2 Une étape cochée : téléphone<br>`Ech-2-coche-tel.dc.html` | 390x844 (téléphone) | /echeances (remplace /calendrier, redirection) | 3 (sous-lot 3a) |
| 7.3 | 7.3 Bas de page : ordinateur (Déjà fait, d'où viennent les dates)<br>`Ech-3-bas-ordi.dc.html` | 1280x860 (ordinateur) | /echeances (remplace /calendrier, redirection) | 3 (sous-lot 3a) |
| 7.3 | 7.3 Bas de page : téléphone<br>`Ech-3-bas-tel.dc.html` | 390x844 (téléphone) | /echeances (remplace /calendrier, redirection) | 3 (sous-lot 3a) |

### 7.1 En pleine année : ordinateur (prochaine étape, frise de l'année, mois par mois ; dates de démo)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Échéances : nouvelle (remplace S calendar-client.tsx, LyceenCalendar, EtudiantCalendar, SalarieStub, CalendarTimeline, EditorialHero) ; Calculs de dates (sous-lot 3a) : src/lib/clairiere/echeances.ts, prochaine étape (règle déduite des écrans 7.1 et 7.2), mois, frise ; testés contre les textes de l'atelier (echeances.test.ts). S buckets.ts n'est pas repris : ses formats et ses décomptes ne sont pas ceux de l'atelier ; retiré avec timeline.ts, liens repris et cités ; Prochaine étape en tête (date en grand, site officiel, C'est fait) ; Frise de l'année déc. à sept., une piste par démarche, trait ocre pour aujourd'hui ; Filtres par démarche
- Données : `dates`, `completions`
- Manques : `S-dates-2027`

### 7.1 En pleine année : téléphone (filtres, prochaine étape, mois par mois)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Échéances : nouvelle (remplace S calendar-client.tsx, LyceenCalendar, EtudiantCalendar, SalarieStub, CalendarTimeline, EditorialHero) ; Calculs de dates (sous-lot 3a) : src/lib/clairiere/echeances.ts, prochaine étape (règle déduite des écrans 7.1 et 7.2), mois, frise ; testés contre les textes de l'atelier (echeances.test.ts). S buckets.ts n'est pas repris : ses formats et ses décomptes ne sont pas ceux de l'atelier ; retiré avec timeline.ts, liens repris et cités ; Filtres défilants sur une ligne
- Données : `dates`, `completions`
- Manques : `S-dates-2027`

### 7.2 Une étape cochée : ordinateur (la suivante passe en tête, Annuler dans la confirmation)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Échéances : nouvelle (remplace S calendar-client.tsx, LyceenCalendar, EtudiantCalendar, SalarieStub, CalendarTimeline, EditorialHero) ; Calculs de dates (sous-lot 3a) : src/lib/clairiere/echeances.ts, prochaine étape (règle déduite des écrans 7.1 et 7.2), mois, frise ; testés contre les textes de l'atelier (echeances.test.ts). S buckets.ts n'est pas repris : ses formats et ses décomptes ne sont pas ceux de l'atelier ; retiré avec timeline.ts, liens repris et cités ; « C'est fait » en un geste avec Annuler (toast de l'atelier, pas sonner : la classe .toast de clairiere.css, en position absolue comme l'atelier ; en position fixe le texte est lissé autrement, 175 pixels au compte strict)
- Données : `dates`, `completions`
- Manques : `S-dates-2027`

### 7.2 Une étape cochée : téléphone

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Échéances : nouvelle (remplace S calendar-client.tsx, LyceenCalendar, EtudiantCalendar, SalarieStub, CalendarTimeline, EditorialHero) ; Calculs de dates (sous-lot 3a) : src/lib/clairiere/echeances.ts, prochaine étape (règle déduite des écrans 7.1 et 7.2), mois, frise ; testés contre les textes de l'atelier (echeances.test.ts). S buckets.ts n'est pas repris : ses formats et ses décomptes ne sont pas ceux de l'atelier ; retiré avec timeline.ts, liens repris et cités
- Données : `dates`, `completions`
- Manques : `S-dates-2027`

### 7.3 Bas de page : ordinateur (Déjà fait, d'où viennent les dates)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Échéances : nouvelle (remplace S calendar-client.tsx, LyceenCalendar, EtudiantCalendar, SalarieStub, CalendarTimeline, EditorialHero) ; Calculs de dates (sous-lot 3a) : src/lib/clairiere/echeances.ts, prochaine étape (règle déduite des écrans 7.1 et 7.2), mois, frise ; testés contre les textes de l'atelier (echeances.test.ts). S buckets.ts n'est pas repris : ses formats et ses décomptes ne sont pas ceux de l'atelier ; retiré avec timeline.ts, liens repris et cités ; « Déjà fait » avec « Remettre à faire », provenance des dates
- Données : `dates`, `completions`
- Manques : `S-dates-2027`

### 7.3 Bas de page : téléphone

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Échéances : nouvelle (remplace S calendar-client.tsx, LyceenCalendar, EtudiantCalendar, SalarieStub, CalendarTimeline, EditorialHero) ; Calculs de dates (sous-lot 3a) : src/lib/clairiere/echeances.ts, prochaine étape (règle déduite des écrans 7.1 et 7.2), mois, frise ; testés contre les textes de l'atelier (echeances.test.ts). S buckets.ts n'est pas repris : ses formats et ses décomptes ne sont pas ceux de l'atelier ; retiré avec timeline.ts, liens repris et cités
- Données : `dates`, `completions`
- Manques : `S-dates-2027`

## 8. Rendez-vous

| N° | Écran (fichier) | Artboard | Route | Lot |
|---|---|---|---|---|
| 8.1 | 8.1 Prendre rendez-vous : ordinateur (la ville tapée par l'élève, les 3 CIO les plus proches, quand, ce que Claire transmet ; CIO, conseillère et créneaux fictifs, résumé écrit selon prompts.ts)<br>`Rdv-1-reserver-ordi.dc.html` | 1280x860 (ordinateur) | /rendez-vous | hors refonte, plus tard (version CIO, Matteo 12674) |
| 8.1 | 8.1 Prendre rendez-vous : téléphone, haut de page<br>`Rdv-1-reserver-tel.dc.html` | 390x844 (téléphone) | /rendez-vous | hors refonte, plus tard (version CIO, Matteo 12674) |
| 8.1 | 8.1 Prendre rendez-vous : téléphone, bas de page (résumé lu en entier, e-mail)<br>`Rdv-1-reserver-tel-bas.dc.html` | 390x844 (téléphone) | /rendez-vous | hors refonte, plus tard (version CIO, Matteo 12674) |
| 8.1 bis | 8.1 bis Voir le mois : ordinateur (le mois entier à la place de la semaine)<br>`Rdv-1b-mois-ordi.dc.html` | 1280x860 (ordinateur) | /rendez-vous | hors refonte, plus tard (version CIO, Matteo 12674) |
| 8.1 bis | 8.1 bis Voir le mois : téléphone<br>`Rdv-1b-mois-tel.dc.html` | 390x844 (téléphone) | /rendez-vous | hors refonte, plus tard (version CIO, Matteo 12674) |
| 8.2 | 8.2 C'est réservé : ordinateur (la date en grand, agenda, déplacer ou annuler, ce qui a été transmis)<br>`Rdv-2-confirme-ordi.dc.html` | 1280x860 (ordinateur) | /rendez-vous | hors refonte, plus tard (version CIO, Matteo 12674) |
| 8.2 | 8.2 C'est réservé : téléphone<br>`Rdv-2-confirme-tel.dc.html` | 390x844 (téléphone) | /rendez-vous | hors refonte, plus tard (version CIO, Matteo 12674) |
| 8.3 | 8.3 En revenant : ordinateur (le rendez-vous à venir en tête, un seul à la fois)<br>`Rdv-3-retour-ordi.dc.html` | 1280x860 (ordinateur) | /rendez-vous | hors refonte, plus tard (version CIO, Matteo 12674) |
| 8.3 | 8.3 En revenant : téléphone<br>`Rdv-3-retour-tel.dc.html` | 390x844 (téléphone) | /rendez-vous | hors refonte, plus tard (version CIO, Matteo 12674) |
| 8.4 | 8.4 Avant les conseillers : ordinateur (la même page, avec l'équipe Clairière en visio)<br>`Rdv-4-equipe-ordi.dc.html` | 1280x860 (ordinateur) | /rendez-vous | 3 (sous-lot 3c) |
| 8.4 | 8.4 Avant les conseillers : téléphone, haut de page<br>`Rdv-4-equipe-tel.dc.html` | 390x844 (téléphone) | /rendez-vous | 3 (sous-lot 3c) |
| 8.4 | 8.4 Avant les conseillers : téléphone, bas de page<br>`Rdv-4-equipe-tel-bas.dc.html` | 390x844 (téléphone) | /rendez-vous | 3 (sous-lot 3c) |
| 8.5 | 8.5 Échange réservé : ordinateur<br>`Rdv-5-equipe-confirme-ordi.dc.html` | 1280x860 (ordinateur) | /rendez-vous | 3 (sous-lot 3c) |
| 8.5 | 8.5 Échange réservé : téléphone<br>`Rdv-5-equipe-confirme-tel.dc.html` | 390x844 (téléphone) | /rendez-vous | 3 (sous-lot 3c) |

### 8.1 Prendre rendez-vous : ordinateur (la ville tapée par l'élève, les 3 CIO les plus proches, quand, ce que Claire transmet ; CIO, conseillère et créneaux fictifs, résumé écrit selon prompts.ts)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Rendez-vous, version équipe (sous-lot 3c) : src/components/clairiere/rendez-vous/RendezVous.tsx ; remplace S booking-client.tsx et ses 5 étapes, components/booking et les conseillers de seeds.ts (retirés) ; Créneaux : adaptateur ServiceCreneaux (src/lib/clairiere/creneaux.ts), implémentation fictive ; outil réel : Google Agenda avec un compte dédié (Matteo 12752) ; Résumé : use-summarize.ts et /api/v1/summarize (repris) ; un seul appel pour les deux mises en page ; Ajouter à mon agenda : src/lib/clairiere/ics.ts, repris de S BookingConfirmation.tsx:37-65, 122, sans le domaine .gouv.fr ; Vue du mois : grille de 8.1 bis reprise telle quelle (Jarvis 15/10 21h30) ; Ville ou code postal tapés, 3 CIO les plus proches + visio, semaine, créneaux, résumé modifiable, récapitulatif vert
- Données : `rdv`, `resume`, `historique`
- Manques : `S-rdv-reel`

### 8.1 Prendre rendez-vous : téléphone, haut de page

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Rendez-vous, version équipe (sous-lot 3c) : src/components/clairiere/rendez-vous/RendezVous.tsx ; remplace S booking-client.tsx et ses 5 étapes, components/booking et les conseillers de seeds.ts (retirés) ; Créneaux : adaptateur ServiceCreneaux (src/lib/clairiere/creneaux.ts), implémentation fictive ; outil réel : Google Agenda avec un compte dédié (Matteo 12752) ; Résumé : use-summarize.ts et /api/v1/summarize (repris) ; un seul appel pour les deux mises en page ; Ajouter à mon agenda : src/lib/clairiere/ics.ts, repris de S BookingConfirmation.tsx:37-65, 122, sans le domaine .gouv.fr ; Vue du mois : grille de 8.1 bis reprise telle quelle (Jarvis 15/10 21h30)
- Données : `rdv`, `resume`, `historique`
- Manques : `S-rdv-reel`

### 8.1 Prendre rendez-vous : téléphone, bas de page (résumé lu en entier, e-mail)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Rendez-vous, version équipe (sous-lot 3c) : src/components/clairiere/rendez-vous/RendezVous.tsx ; remplace S booking-client.tsx et ses 5 étapes, components/booking et les conseillers de seeds.ts (retirés) ; Créneaux : adaptateur ServiceCreneaux (src/lib/clairiere/creneaux.ts), implémentation fictive ; outil réel : Google Agenda avec un compte dédié (Matteo 12752) ; Résumé : use-summarize.ts et /api/v1/summarize (repris) ; un seul appel pour les deux mises en page ; Ajouter à mon agenda : src/lib/clairiere/ics.ts, repris de S BookingConfirmation.tsx:37-65, 122, sans le domaine .gouv.fr ; Vue du mois : grille de 8.1 bis reprise telle quelle (Jarvis 15/10 21h30) ; Résumé lu en entier, e-mail, barre Réserver
- Données : `rdv`, `resume`, `historique`
- Manques : `S-rdv-reel`

### 8.1 bis Voir le mois : ordinateur (le mois entier à la place de la semaine)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Rendez-vous, version équipe (sous-lot 3c) : src/components/clairiere/rendez-vous/RendezVous.tsx ; remplace S booking-client.tsx et ses 5 étapes, components/booking et les conseillers de seeds.ts (retirés) ; Créneaux : adaptateur ServiceCreneaux (src/lib/clairiere/creneaux.ts), implémentation fictive ; outil réel : Google Agenda avec un compte dédié (Matteo 12752) ; Résumé : use-summarize.ts et /api/v1/summarize (repris) ; un seul appel pour les deux mises en page ; Ajouter à mon agenda : src/lib/clairiere/ics.ts, repris de S BookingConfirmation.tsx:37-65, 122, sans le domaine .gouv.fr ; Vue du mois : grille de 8.1 bis reprise telle quelle (Jarvis 15/10 21h30) ; « Voir le mois » déplie le mois
- Données : `rdv`, `resume`, `historique`
- Manques : `S-rdv-reel`

### 8.1 bis Voir le mois : téléphone

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Rendez-vous, version équipe (sous-lot 3c) : src/components/clairiere/rendez-vous/RendezVous.tsx ; remplace S booking-client.tsx et ses 5 étapes, components/booking et les conseillers de seeds.ts (retirés) ; Créneaux : adaptateur ServiceCreneaux (src/lib/clairiere/creneaux.ts), implémentation fictive ; outil réel : Google Agenda avec un compte dédié (Matteo 12752) ; Résumé : use-summarize.ts et /api/v1/summarize (repris) ; un seul appel pour les deux mises en page ; Ajouter à mon agenda : src/lib/clairiere/ics.ts, repris de S BookingConfirmation.tsx:37-65, 122, sans le domaine .gouv.fr ; Vue du mois : grille de 8.1 bis reprise telle quelle (Jarvis 15/10 21h30)
- Données : `rdv`, `resume`, `historique`
- Manques : `S-rdv-reel`

### 8.2 C'est réservé : ordinateur (la date en grand, agenda, déplacer ou annuler, ce qui a été transmis)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Rendez-vous, version équipe (sous-lot 3c) : src/components/clairiere/rendez-vous/RendezVous.tsx ; remplace S booking-client.tsx et ses 5 étapes, components/booking et les conseillers de seeds.ts (retirés) ; Créneaux : adaptateur ServiceCreneaux (src/lib/clairiere/creneaux.ts), implémentation fictive ; outil réel : Google Agenda avec un compte dédié (Matteo 12752) ; Résumé : use-summarize.ts et /api/v1/summarize (repris) ; un seul appel pour les deux mises en page ; Ajouter à mon agenda : src/lib/clairiere/ics.ts, repris de S BookingConfirmation.tsx:37-65, 122, sans le domaine .gouv.fr ; Vue du mois : grille de 8.1 bis reprise telle quelle (Jarvis 15/10 21h30) ; Confirmation façon Échéances : agenda, déplacer ou annuler, retirer le résumé
- Données : `rdv`, `resume`, `historique`
- Manques : `S-rdv-reel`

### 8.2 C'est réservé : téléphone

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Rendez-vous, version équipe (sous-lot 3c) : src/components/clairiere/rendez-vous/RendezVous.tsx ; remplace S booking-client.tsx et ses 5 étapes, components/booking et les conseillers de seeds.ts (retirés) ; Créneaux : adaptateur ServiceCreneaux (src/lib/clairiere/creneaux.ts), implémentation fictive ; outil réel : Google Agenda avec un compte dédié (Matteo 12752) ; Résumé : use-summarize.ts et /api/v1/summarize (repris) ; un seul appel pour les deux mises en page ; Ajouter à mon agenda : src/lib/clairiere/ics.ts, repris de S BookingConfirmation.tsx:37-65, 122, sans le domaine .gouv.fr ; Vue du mois : grille de 8.1 bis reprise telle quelle (Jarvis 15/10 21h30)
- Données : `rdv`, `resume`, `historique`
- Manques : `S-rdv-reel`

### 8.3 En revenant : ordinateur (le rendez-vous à venir en tête, un seul à la fois)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Rendez-vous, version équipe (sous-lot 3c) : src/components/clairiere/rendez-vous/RendezVous.tsx ; remplace S booking-client.tsx et ses 5 étapes, components/booking et les conseillers de seeds.ts (retirés) ; Créneaux : adaptateur ServiceCreneaux (src/lib/clairiere/creneaux.ts), implémentation fictive ; outil réel : Google Agenda avec un compte dédié (Matteo 12752) ; Résumé : use-summarize.ts et /api/v1/summarize (repris) ; un seul appel pour les deux mises en page ; Ajouter à mon agenda : src/lib/clairiere/ics.ts, repris de S BookingConfirmation.tsx:37-65, 122, sans le domaine .gouv.fr ; Vue du mois : grille de 8.1 bis reprise telle quelle (Jarvis 15/10 21h30) ; Le prochain rendez-vous en tête, un seul à venir à la fois
- Données : `rdv`, `resume`, `historique`
- Manques : `S-rdv-reel`

### 8.3 En revenant : téléphone

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Rendez-vous, version équipe (sous-lot 3c) : src/components/clairiere/rendez-vous/RendezVous.tsx ; remplace S booking-client.tsx et ses 5 étapes, components/booking et les conseillers de seeds.ts (retirés) ; Créneaux : adaptateur ServiceCreneaux (src/lib/clairiere/creneaux.ts), implémentation fictive ; outil réel : Google Agenda avec un compte dédié (Matteo 12752) ; Résumé : use-summarize.ts et /api/v1/summarize (repris) ; un seul appel pour les deux mises en page ; Ajouter à mon agenda : src/lib/clairiere/ics.ts, repris de S BookingConfirmation.tsx:37-65, 122, sans le domaine .gouv.fr ; Vue du mois : grille de 8.1 bis reprise telle quelle (Jarvis 15/10 21h30)
- Données : `rdv`, `resume`, `historique`
- Manques : `S-rdv-reel`

### 8.4 Avant les conseillers : ordinateur (la même page, avec l'équipe Clairière en visio)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Rendez-vous, version équipe (sous-lot 3c) : src/components/clairiere/rendez-vous/RendezVous.tsx ; remplace S booking-client.tsx et ses 5 étapes, components/booking et les conseillers de seeds.ts (retirés) ; Créneaux : adaptateur ServiceCreneaux (src/lib/clairiere/creneaux.ts), implémentation fictive ; outil réel : Google Agenda avec un compte dédié (Matteo 12752) ; Résumé : use-summarize.ts et /api/v1/summarize (repris) ; un seul appel pour les deux mises en page ; Ajouter à mon agenda : src/lib/clairiere/ics.ts, repris de S BookingConfirmation.tsx:37-65, 122, sans le domaine .gouv.fr ; Vue du mois : grille de 8.1 bis reprise telle quelle (Jarvis 15/10 21h30) ; Version équipe, celle qui va en prod (Matteo 12674) : 20 minutes en visio avec Ella ou Matteo
- Données : `rdv`, `resume`, `historique`
- Manques : `S-rdv-reel`

### 8.4 Avant les conseillers : téléphone, haut de page

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Rendez-vous, version équipe (sous-lot 3c) : src/components/clairiere/rendez-vous/RendezVous.tsx ; remplace S booking-client.tsx et ses 5 étapes, components/booking et les conseillers de seeds.ts (retirés) ; Créneaux : adaptateur ServiceCreneaux (src/lib/clairiere/creneaux.ts), implémentation fictive ; outil réel : Google Agenda avec un compte dédié (Matteo 12752) ; Résumé : use-summarize.ts et /api/v1/summarize (repris) ; un seul appel pour les deux mises en page ; Ajouter à mon agenda : src/lib/clairiere/ics.ts, repris de S BookingConfirmation.tsx:37-65, 122, sans le domaine .gouv.fr ; Vue du mois : grille de 8.1 bis reprise telle quelle (Jarvis 15/10 21h30)
- Données : `rdv`, `resume`, `historique`
- Manques : `S-rdv-reel`

### 8.4 Avant les conseillers : téléphone, bas de page

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Rendez-vous, version équipe (sous-lot 3c) : src/components/clairiere/rendez-vous/RendezVous.tsx ; remplace S booking-client.tsx et ses 5 étapes, components/booking et les conseillers de seeds.ts (retirés) ; Créneaux : adaptateur ServiceCreneaux (src/lib/clairiere/creneaux.ts), implémentation fictive ; outil réel : Google Agenda avec un compte dédié (Matteo 12752) ; Résumé : use-summarize.ts et /api/v1/summarize (repris) ; un seul appel pour les deux mises en page ; Ajouter à mon agenda : src/lib/clairiere/ics.ts, repris de S BookingConfirmation.tsx:37-65, 122, sans le domaine .gouv.fr ; Vue du mois : grille de 8.1 bis reprise telle quelle (Jarvis 15/10 21h30)
- Données : `rdv`, `resume`, `historique`
- Manques : `S-rdv-reel`

### 8.5 Échange réservé : ordinateur

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Rendez-vous, version équipe (sous-lot 3c) : src/components/clairiere/rendez-vous/RendezVous.tsx ; remplace S booking-client.tsx et ses 5 étapes, components/booking et les conseillers de seeds.ts (retirés) ; Créneaux : adaptateur ServiceCreneaux (src/lib/clairiere/creneaux.ts), implémentation fictive ; outil réel : Google Agenda avec un compte dédié (Matteo 12752) ; Résumé : use-summarize.ts et /api/v1/summarize (repris) ; un seul appel pour les deux mises en page ; Ajouter à mon agenda : src/lib/clairiere/ics.ts, repris de S BookingConfirmation.tsx:37-65, 122, sans le domaine .gouv.fr ; Vue du mois : grille de 8.1 bis reprise telle quelle (Jarvis 15/10 21h30)
- Données : `rdv`, `resume`, `historique`
- Manques : `S-rdv-reel`

### 8.5 Échange réservé : téléphone

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Rendez-vous, version équipe (sous-lot 3c) : src/components/clairiere/rendez-vous/RendezVous.tsx ; remplace S booking-client.tsx et ses 5 étapes, components/booking et les conseillers de seeds.ts (retirés) ; Créneaux : adaptateur ServiceCreneaux (src/lib/clairiere/creneaux.ts), implémentation fictive ; outil réel : Google Agenda avec un compte dédié (Matteo 12752) ; Résumé : use-summarize.ts et /api/v1/summarize (repris) ; un seul appel pour les deux mises en page ; Ajouter à mon agenda : src/lib/clairiere/ics.ts, repris de S BookingConfirmation.tsx:37-65, 122, sans le domaine .gouv.fr ; Vue du mois : grille de 8.1 bis reprise telle quelle (Jarvis 15/10 21h30)
- Données : `rdv`, `resume`, `historique`
- Manques : `S-rdv-reel`

## 9. Réglages

| N° | Écran (fichier) | Artboard | Route | Lot |
|---|---|---|---|---|
| 9.1 | 9.1 Réglages : ordinateur (vous, lecture, vos données, à propos)<br>`Reg-1-page-ordi.dc.html` | 1280x860 (ordinateur) | /reglages (nouvelle, remplace le panneau A11ySettings) | 3 (sous-lot 3b) |
| 9.1 | 9.1 Réglages : téléphone, haut de page<br>`Reg-1-page-tel.dc.html` | 390x844 (téléphone) | /reglages (nouvelle, remplace le panneau A11ySettings) | 3 (sous-lot 3b) |
| 9.1 | 9.1 Réglages : téléphone, bas de page<br>`Reg-1-page-tel-bas.dc.html` | 390x844 (téléphone) | /reglages (nouvelle, remplace le panneau A11ySettings) | 3 (sous-lot 3b) |
| 9.2 | 9.2 Tout effacer : ordinateur (confirmation, rien ne se retrouve ensuite)<br>`Reg-2-effacer-ordi.dc.html` | 1280x860 (ordinateur) | /reglages (nouvelle, remplace le panneau A11ySettings) | 3 (sous-lot 3b) |
| 9.2 | 9.2 Tout effacer : téléphone (feuille du bas)<br>`Reg-2-effacer-tel.dc.html` | 390x844 (téléphone) | /reglages (nouvelle, remplace le panneau A11ySettings) | 3 (sous-lot 3b) |
| 9.3 | 9.3 Texte très grand : ordinateur (l'échange 2.2 avec le réglage appliqué)<br>`Reg-3-tres-grand-ordi.dc.html` | 1280x860 (ordinateur) | /conversation/[id] | 3, après le lot 1 (agit sur la conversation) |
| 9.3 | 9.3 Texte très grand : téléphone<br>`Reg-3-tres-grand-tel.dc.html` | 390x844 (téléphone) | /conversation/[id] | 3, après le lot 1 (agit sur la conversation) |

### 9.1 Réglages : ordinateur (vous, lecture, vos données, à propos)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Réglages (sous-lot 3b) : src/components/clairiere/reglages/Reglages.tsx ; remplace S src/components/a11y/A11ySettings.tsx (retiré, avec la route POST /api/v1/falc-rewrite) ; préférences réduites à dyslexie et taille du texte (src/hooks/use-a11y-prefs.ts, même clé) ; effacement : src/lib/clairiere/effacement.ts sur CLES_STOCKAGE ; Vous (prénom, Retirer), Lecture (taille du texte, police dyslexie), Vos données (effacer), À propos (liens vers des pages reportées, voir la liste des pages sans écran)
- Données : `profil`, `reglages`, `historique`, `possibilites`, `completions`
- Manques : `S-effacer`

### 9.1 Réglages : téléphone, haut de page

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Réglages (sous-lot 3b) : src/components/clairiere/reglages/Reglages.tsx ; remplace S src/components/a11y/A11ySettings.tsx (retiré, avec la route POST /api/v1/falc-rewrite) ; préférences réduites à dyslexie et taille du texte (src/hooks/use-a11y-prefs.ts, même clé) ; effacement : src/lib/clairiere/effacement.ts sur CLES_STOCKAGE ; Bloc « À propos » ajouté à l'atelier (gen_regl.py l.1717 l'omettait, l'écran bas l'a ; sauvegarde corrigée par Jarvis le 15/10, sha256 2571ce1f)
- Données : `profil`, `reglages`, `historique`, `possibilites`, `completions`
- Manques : `S-effacer`

### 9.1 Réglages : téléphone, bas de page

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Réglages (sous-lot 3b) : src/components/clairiere/reglages/Reglages.tsx ; remplace S src/components/a11y/A11ySettings.tsx (retiré, avec la route POST /api/v1/falc-rewrite) ; préférences réduites à dyslexie et taille du texte (src/hooks/use-a11y-prefs.ts, même clé) ; effacement : src/lib/clairiere/effacement.ts sur CLES_STOCKAGE
- Données : `profil`, `reglages`, `historique`, `possibilites`, `completions`
- Manques : `S-effacer`

### 9.2 Tout effacer : ordinateur (confirmation, rien ne se retrouve ensuite)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Réglages (sous-lot 3b) : src/components/clairiere/reglages/Reglages.tsx ; remplace S src/components/a11y/A11ySettings.tsx (retiré, avec la route POST /api/v1/falc-rewrite) ; préférences réduites à dyslexie et taille du texte (src/hooks/use-a11y-prefs.ts, même clé) ; effacement : src/lib/clairiere/effacement.ts sur CLES_STOCKAGE ; Confirmation « Tout effacer » (fenêtre), comptes réels
- Données : `profil`, `reglages`, `historique`, `possibilites`, `completions`
- Manques : `S-effacer`

### 9.2 Tout effacer : téléphone (feuille du bas)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Réglages (sous-lot 3b) : src/components/clairiere/reglages/Reglages.tsx ; remplace S src/components/a11y/A11ySettings.tsx (retiré, avec la route POST /api/v1/falc-rewrite) ; préférences réduites à dyslexie et taille du texte (src/hooks/use-a11y-prefs.ts, même clé) ; effacement : src/lib/clairiere/effacement.ts sur CLES_STOCKAGE ; Confirmation en feuille du bas
- Données : `profil`, `reglages`, `historique`, `possibilites`, `completions`
- Manques : `S-effacer`

### 9.3 Texte très grand : ordinateur (l'échange 2.2 avec le réglage appliqué)

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Réglages (sous-lot 3b) : src/components/clairiere/reglages/Reglages.tsx ; remplace S src/components/a11y/A11ySettings.tsx (retiré, avec la route POST /api/v1/falc-rewrite) ; préférences réduites à dyslexie et taille du texte (src/hooks/use-a11y-prefs.ts, même clé) ; effacement : src/lib/clairiere/effacement.ts sur CLES_STOCKAGE ; Classes tg-o / tg-t sur question et réponse seulement
- Données : `profil`, `reglages`, `historique`, `possibilites`, `completions`, `flux`, `token`, `sources`
- Manques : `S-effacer`

### 9.3 Texte très grand : téléphone

- Composants : Coquille (lot 0) : AppShell remplacé (S src/components/app-shell/AppShell.tsx), barre latérale + carte de compte (remplace S Sidebar.tsx:256-279), menu téléphone feuille verte (remplace S SidebarMobile.tsx) ; Page Réglages (sous-lot 3b) : src/components/clairiere/reglages/Reglages.tsx ; remplace S src/components/a11y/A11ySettings.tsx (retiré, avec la route POST /api/v1/falc-rewrite) ; préférences réduites à dyslexie et taille du texte (src/hooks/use-a11y-prefs.ts, même clé) ; effacement : src/lib/clairiere/effacement.ts sur CLES_STOCKAGE
- Données : `profil`, `reglages`, `historique`, `possibilites`, `completions`, `flux`, `token`, `sources`
- Manques : `S-effacer`

## Sources de données

- `profil` : stockage local `orientai_profile_v1`, champ firstName seul (S src/contexts/profile-context.tsx:28) ; le champ audience n'a plus d'usage
- `historique` : stockage local `orientai_history_v2`, 50 conversations max avec leurs messages (S src/lib/storage/conversations.ts:11, 20-51)
- `possibilites` : stockage local `orientai_possibilites_v1` (S src/lib/storage/possibilites.ts:17) + GET /api/v2/fiches pour le rafraîchissement (S src/lib/api/fiches.ts:15-36)
- `completions` : stockage local `orientai_calendar_completions_v1` (S src/lib/calendar/completions.ts:16)
- `dates` : SOURCE PROVISOIRE : dates de démo 2027 (décision du 14/10, README de l'atelier l.147-148), dans un module unique src/lib/clairiere/dates.ts à créer au lot 0, remplaçable par le calendrier officiel 2027 dès sa publication ; étapes, textes et liens repris de TIMELINE_2026 (S src/lib/calendar/timeline.ts:81, 24 événements)
- `rdv` : SOURCE PROVISOIRE, outil d'agenda à choisir au lot 3 : créneaux réels d'Ella et de Matteo pour la version équipe (Matteo 12672, 12674) ; dans l'atelier, créneaux fictifs (README l.171) ; stockage local du rendez-vous à créer (S : la réservation est inerte, booking-client.tsx:146-151, 377)
- `resume` : POST /api/v1/summarize (S src/app/api/[[...route]]/route.ts:435-436, Mistral mistral-small-2603), règles de S src/lib/booking/prompts.ts
- `reglages` : stockage local `orientai_a11y_prefs_v1` réduit à dyslexie + taille du texte (S src/hooks/use-a11y-prefs.ts:6-14)
- `fixe` : données fixes du site (textes de l'atelier)
- `flux` : flux POST /api/v1/ask/stream relayé vers M /v2/answer/stream (S route.ts:154-210 ; M src/api/server.py:296)
- `etapes` : trames `etape` {texte, n, outil} et `etape_fin` {n, trouve, erreur, texte} (M src/api/v2.py:400-404 ; textes M src/v2/pipeline.py:223-331)
- `token` : trame `token` {content}, texte entier en une fois (M v2.py:512)
- `sources` : trame `sources` : formations {source, id, nom, etablissement, ville} et procédures {id, nom, titre, provenance} (M v2.py:509, src/api/forme.py:177-225)
- `formations` : trame `formations` {blocs[{plateforme, forme, formations[{id, nom, etablissement, commune, apprentissage, lien, type_libelle, chiffres[{champ, libelle, session, valeur, unite, source}]}]}]} (M forme.py:125-156)
- `verification` : done.verification {etapes, chiffres_verifies, fiches, pages_procedure, ouvrir} : des COMPTES seulement (M forme.py:161-172)
- `aide` : done.aide {niveau leger|fort, type complet|doux, position tete|fin, texte} (M src/v2/routeur.py:369-370)
- `court_circuit` : done.court_circuit (bool) ; crise et hors sujet passent tous deux par le court-circuit (M routeur.py:291, 318, 332)
- `secours` : done.secours aucun|brouillon|fiches|vide (M v2.py:516 ; pipeline.py:773-796)
- `erreurs` : trame `error` {code ORIENTIA_TIMEOUT|MODELE_EN_PANNE|INTERNAL|REPONSE_VIDE} (M v2.py:472-504) et erreurs HTTP du relais (S route.ts:233-234)
- `fiche` : GET /api/v2/fiches : rubriques taux_acces, places, candidats, mentions_admis, bac_admis, cout (M src/api/fiches.py:32-45, 138-165)

## Manques relevés

Préfixe M = côté moteur (OrientIA), S = côté site ou atelier.

- `M-crise` (0 écran) : moteur : numéros de crise en texte seul (M src/rag/scope_classifier.py:216-232) ; champ structuré à créer, et un marqueur qui distingue la crise du hors sujet (les deux sont `court_circuit`, M routeur.py:291-332)
- `M-aide-numeros` (0 écran) : moteur : les numéros de l'encart d'aide (SOS Amitié, 3114) sont dans le texte Markdown AIDE (M routeur.py:166-169) ; l'atelier les affiche en lignes touchables, il faut les mêmes en champ structuré
- `M-signalement` (4 écrans) : moteur : `done.tour_id` en prod avec M1 (094f628) ; POST /v2/signalements et son stockage (M2, OrientIA PR #276) prêts, PAS déployés (déploiement sur go de Matteo) : d'ici là le relais du site rend le 404 du moteur et la fenêtre montre l'échec d'envoi (Q11)
- `M-verifie-listes` (4 écrans) : moteur : verification() ne rend que des comptes (M forme.py:161-172) ; le panneau liste les fiches lues et les pages officielles par nom (à reconstituer depuis la trame `sources` si elle suffit, à mesurer)
- `M-verifie-filtres` (4 écrans) : moteur : les filtres d'une recherche ratée ne sont pas transmis (M forme.py:166 ne copie pas `arguments`) ; `apprentissage` n'est même pas dans la phrase d'étape (M pipeline.py:225-239)
- `M-fiche-tendance` (2 écrans) : moteur : pas de série sur 3 sessions pour l'anneau et sa tendance (grep tendance vide dans M src/api)
- `M-fiche-carte` (2 écrans) : moteur : lat/lon lus côté outils seulement (M src/v2/outils.py:651, 665), jamais exposés par l'API
- `M-fiche-promo` (2 écrans) : moteur : boursiers et part de l'académie absents des rubriques de /v2/fiches (M fiches.py:32-45 : bac_admis seulement) ; à vérifier dans la base
- `M-fiche-insertion` (2 écrans) : moteur : insertion exclue de /v2/fiches par conception (M fiches.py:8-9) ; la fiche de l'atelier l'affiche : décision à prendre, pas un oubli
- `S-aide` (0 écran) : site : done.aide, done.court_circuit, done.secours ne sont lus nulle part (grep vide dans S src, inventaire site §3)
- `S-flux-arret` (0 écran) : site : l'arrêt existe (S conversations-context registerInflightAbort) mais l'état « Vous avez arrêté la réponse » est à créer
- `S-route-conversation` (8 écrans) : site : aucune page de conversation, « Récents » renvoie vers / (S src/components/app-shell/Sidebar.tsx:209-211)
- `S-recherche-historique` (2 écrans) : site : aucune recherche dans l'historique (README l.42)
- `S-effacer` (7 écrans) : site : aucune fonction d'effacement (README l.40)
- `S-rdv-stockage` (2 écrans) : site : aucun rendez-vous enregistré, la réservation est inerte (S booking-client.tsx:146-151 ; BookingConfirmation jamais atteinte)
- `S-rdv-reel` (14 écrans) : à trancher avant la mise en ligne : vrai outil d'agenda et page Confidentialité (README l.47)
- `S-dates-2027` (19 écrans) : à trancher avant la mise en ligne : « dates 2027 à venir » tant que le calendrier officiel n'est pas publié (README l.45-46)
- `S-tts` (2 écrans) : site : TTSButton existe (S src/components/chat/Message.tsx:181), à reprendre dans la rangée copier / écouter / drapeau

## Explorations archivées (non implémentées)

| Écran (fichier) | Artboard |
|---|---|
| Menu téléphone : tiroir latéral (non retenu)<br>`Home-1d-menu-tel-tiroir.dc.html` | 390x844 |
| Menu téléphone : feuille claire (non retenue)<br>`Home-1d-menu-tel-feuille.dc.html` | 390x844 |
| Point de départ : la home de Matteo (14/10)<br>`Ref-home-matteo.dc.html` | 1280x860 |
| Premier jet : ordinateur<br>`Home-1-ordi.dc.html` | 1280x860 |
| Premier jet : téléphone<br>`Home-1-tel.dc.html` | 390x844 |
| Direction 2 : lumière de clairière (non retenue)<br>`Dir-2-lumiere.dc.html` | 1280x860 |
| Direction 3 : plein jour (non retenue)<br>`Dir-3-jour.dc.html` | 1280x860 |
| Frise A : quatre jalons (retenue avec la direction 1)<br>`Frise-A-jalons.dc.html` | 992x230 |
| Frise B : la prochaine étape d'abord<br>`Frise-B-prochaine.dc.html` | 992x230 |
| Frise C : la saison en quatre phases<br>`Frise-C-saison.dc.html` | 992x230 |
| Conversation, bas A : socle actuel (non retenu)<br>`Conv-2A-reponse-ordi.dc.html` | 1280x860 |
| Bas A : téléphone<br>`Conv-2A-reponse-tel.dc.html` | 390x844 |
| Conversation, bas B : socle fin (non retenu)<br>`Conv-2B-reponse-ordi.dc.html` | 1280x860 |
| Bas B : téléphone<br>`Conv-2B-reponse-tel.dc.html` | 390x844 |
| Tableau comparatif dans la conversation (retiré le 15/10 : cartes partout)<br>`Conv-4-tableau-ordi.dc.html` | 1280x860 |
| Tableau, téléphone (retiré)<br>`Conv-4-tableau-tel.dc.html` | 390x844 |
