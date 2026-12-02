/* eslint-disable */
// @ts-nocheck
"use client"

// La machine de Mon compte, reprise de l'atelier (Compte-2), puis branchée au réel. Chaque écart se note dans ECARTS.md.
import { Component } from "react"

import { packParcoursup } from "@/lib/clairiere/regle-classe"
import { CHEMINS, CLE_CHOIX_OFFRE, entrerParcours } from "@/lib/parcours/routes"

export class MachineCompte extends Component {
  constructor(props) {
    super(props);
    this.state = { plan: "mois", mineur: false, feuille: "", resilie: false, notif: true, relecture: true, prenom: 'Léa', mail: 'lea@exemple.fr', mail_edit: false, mail_neuf: '', classe: "Licence 3", voie: "Droit", note: '', hors_ligne: false, efface: false, hist_efface: false };
    this.state.etat = ""; this.state.payeur = ""; this.state.mail_lien = ''; this.state.code = ''; this.state.code_err = ''; this.state.offert = false;
    if (props.depart) Object.assign(this.state, props.depart);
    this.minuteries = [];
    const moi = props.reel?.moi;
    if (moi) {
      /* Le pack de la classe, lu dans la règle par classe (regle-classe.ts, ordre 2026-12-02-0910, C8). */
      const lyc = packParcoursup(moi.classe);
      Object.assign(this.state, {
        plan: moi.offre === 'gratuit' ? 'gratuit' : moi.offre === 'mois' ? 'mois' : lyc ? 'sup' : 'mas',
        mineur: moi.mineur === true, resilie: !!moi.resiliation_le, payeur: moi.payeur === 'eleve' ? 'seul' : '',
        resiliation_le: moi.resiliation_le ?? null, fin_le: moi.fin_le ?? null,
        prenom: moi.prenom ?? '', mail: moi.email ?? '', classe: moi.classe ?? '', voie: moi.voie ?? '', notif: !!moi.notifications,
        /* La case lue au serveur (`relecture.ts`) : majeur cochée d'avance, 15-17 ans vide, montrée aux mineurs par CLAIRIERE_RELECTURE. */
        relecture: moi.relecture === true, relecture_montree: moi.relecture_montree === true,
      });
    }
    this.state.mail_code = ''; this.state.mail_err = '';
    if (props.reel?.etat) this.state.etat = props.reel.etat;
    /* Rétractation (pièce A) : lue par CompteReel avant d'afficher, comme l'état du paiement. */
    this.state.retractation = props.reel?.retractation ?? null;
    /* « Ce que Claire sait de vous » (lot 5 de la mémoire) : la vue lue par CompteReel (`null` : mémoire fermée, le bloc ne s'affiche pas).
       Sans réel (atelier), une mémoire de démonstration, pour voir le bloc. */
    this.state.memoire = props.reel ? (props.reel.memoire ?? null) : (props.depart?.memoire ?? { allumee: true, rubriques: [], resumes: [], changements: [], retenus: 9, recents: 1, annee_differe: false });
  }
  componentWillUnmount() { this.minuteries.forEach(clearTimeout); }
  noter(note) {
    this.setState({ note });
    this.minuteries.push(setTimeout(() => this.setState({ note: '' }), 1800));
  }
  renderVals() {
    const s = this.state, v = {};
    const pack = s.plan === 'sup' || s.plan === 'mas';
    const date_pack = s.plan === 'sup' ? '9 septembre 2027' : '[date]';
    v.plan_c = s.resilie ? 'fin' : s.plan;
    v.mois_prix = s.offert ? 'offert' : '[Prix] par mois'; v.mois_note = s.offert ? "Offert jusqu'au [date]." : 'Prochain paiement le [date].';
    /* la barre latérale commune (mur.nav) : ici, toujours un compte connecté */
    v.est_avec = true; v.est_sans = false; v.nom_nav = s.prenom.trim() || 'Vous'; v.init_nav = (s.prenom.trim() || 'V')[0].toUpperCase(); v.ouvre_invit = () => {};
    v.est_gratuit = s.plan === 'gratuit'; v.est_mois = s.plan === 'mois' && !s.resilie; v.est_resilie = s.plan === 'mois' && s.resilie; v.est_pack = pack;
    v.avec_paiement = s.plan !== 'gratuit' && !s.offert;
    /* corrections de l'étude v2, section 3.3 : rien à modifier sur un pack ; la carte d'un parent ne s'affiche pas chez son enfant (reco D15, à confirmer) */
    const parent_paie = s.mineur && s.plan === 'mois' && s.payeur !== 'seul';
    v.av_attente = s.etat === 'attente'; v.av_parentok = s.etat === 'parentok'; v.av_refuse = s.etat === 'refuse'; v.av_fin = s.etat === 'fin'; v.av_offert = s.offert;
    v.avec_avis = !!(v.av_attente || v.av_parentok || v.av_refuse || v.av_fin || s.offert);
    v.fermer_avis = () => this.setState({ etat: '', offert: false });
    /* Les trois gestes du bandeau d'attente (casse 1 bis, ordre 2026-11-11-2130 ; go de Matteo 15142). Sans réel (atelier), l'avis se ferme comme avant. */
    const reel_ = this.props.reel;
    v.annuler_lien = () => {
      if (!reel_) { v.fermer_avis(); return; }
      reel_.api.annulerLienParent().then((r) => {
        if (r.ok) { this.setState({ etat: '', attente: null }); this.noter('Demande annulée.'); }
        else this.noter("Cela n'a pas marché. Réessayez.");
      });
    };
    v.renvoyer_lien = () => {
      if (!reel_) return;
      reel_.api.renvoyerLienParent().then((r) => {
        if (r.ok) { this.setState({ attente: { ...(s.attente ?? reel_.attente), parent: r.corps.parent, expire_le: r.corps.expire_le } }); this.noter('Lien renvoyé.'); }
        else this.noter(r.code === 'TROP_DE_LIENS' ? 'Vous avez envoyé plusieurs liens. Réessayez demain.' : "Cela n'a pas marché. Réessayez.");
      });
    };
    /* L'ancien lien n'est annulé qu'à l'envoi vers la nouvelle adresse (POST /v1/parent/lien) : abandonner la saisie ne change rien. */
    v.changer_adresse = () => {
      if (!reel_) return;
      const offre = (s.attente ?? reel_.attente)?.offre === 'pack' ? 'pack' : 'mois';
      try { sessionStorage.setItem(CLE_CHOIX_OFFRE, JSON.stringify({ offre, accord: false })); } catch {}
      /* Un vrai chargement, pas une navigation interne : la politique de sécurité qui laisse passer Stripe est celle du document, et /compte
         est hors du groupe du parcours (next.config.ts, ROUTES_PAIEMENT ; js.stripe.com refusé en console par router.push, mineur-attente.verif du 12/11). */
      (reel_.entrer ?? entrerParcours)(CHEMINS.mineur + '?depuis=compte');
    };
    v.ouvre_code = () => this.setState({ feuille: 'code', code: '', code_err: '' });
    v.feuille_code = s.feuille === 'code'; v.code = s.code; v.code_err = s.code_err;
    v.s_code = (e) => this.setState({ code: e.target.value.toUpperCase().slice(0, 16), code_err: '' });
    v.valide_code = () => {
      if (this.props.reel) {
        this.props.reel.api.utiliserCode(this.state.code.trim()).then((r) => {
          if (r.ok) { this.setState({ feuille: '', plan: 'mois', offert: true }); this.props.reel.rafraichir(); }
          else this.setState({ code_err: r.code === 'CODE_INVALIDE' ? "Ce code n'existe pas ou a déjà servi." : "Cela n'a pas marché. Réessayez." });
        });
        return;
      }
      if (this.state.code.trim() === 'CLAIRIERE') this.setState({ feuille: '', plan: 'mois', offert: true }); else this.setState({ code_err: "Ce code n'existe pas ou a déjà servi." }); };
    v.carte_masquee = s.offert;
    v.mail_lien = s.mail_lien; v.avec_mail_lien = !!s.mail_lien; v.sans_mail_lien = !s.mail_lien;
    v.annule_lien = () => this.setState({ mail_lien: '' });
    v.sup_paye = s.plan !== 'gratuit' && !s.resilie; v.sup_libre = !v.sup_paye;
    v.txt_sup = s.plan === 'mois' ? (s.mineur ? "Premium est résilié tout de suite, et votre parent est prévenu. Vos questions, vos formations et vos réglages sont effacés. Cela ne se retrouve pas ensuite." : "Premium est résilié tout de suite, sans nouveau débit. Vos questions, vos formations et vos réglages sont effacés. Cela ne se retrouve pas ensuite.") : "Votre pack s'arrête tout de suite. Vos questions, vos formations et vos réglages sont effacés. Cela ne se retrouve pas ensuite.";
    v.avec_carte = s.plan === 'mois' && !parent_paie;
    v.avec_recus = !parent_paie;
    v.parent_paie = parent_paie;
    v.peut_resilier = s.plan === 'mois' && !s.resilie;
    v.parent_resilie = s.plan === 'mois' && !s.resilie && s.mineur;
    v.majeur_resilie = s.plan === 'mois' && !s.resilie && !s.mineur;
    v.feuille_hist = s.feuille === 'historique';
    v.hist_la = !s.hist_efface; v.hist_vide = s.hist_efface;
    v.ouvre_hist = () => this.setState({ feuille: 'historique' });
    v.effacer_hist = () => {
      const r = this.props.reel;
      if (!r) { this.setState({ feuille: '', hist_efface: true }); return; }
      r.effacerHistorique().then(() => this.setState({ feuille: '', hist_efface: true }));
    };
    v.nom_pack = s.plan === 'sup' ? 'Pack Parcoursup' : 'Pack Mon Master';
    v.date_pack = date_pack;
    v.feuille_res = s.feuille === 'resilier'; v.feuille_sup = s.feuille === 'supprimer'; v.feuille_out = s.feuille === 'deconnexion';
    /* Annuler (pièce A, décision de Matteo 14859) : un seul bouton à la place des lignes « Résilier Premium » de l'atelier. Pendant le délai
       de rétractation, il ouvre le choix (rembourser ou garder jusqu'à la fin du mois payé) ; hors délai, Premium va droit à la résiliation
       et un pack n'a plus de bouton. Le choix et la déclaration ne sont pas dans l'atelier : PageCompte les pose, avec leur voile. */
    v.avec_feuille = !!s.feuille && !['annuler', 'renoncer', 'memoire', 'eteindre'].includes(s.feuille);
    /* La mémoire (PLAN-SITE 5, TEXTES-ELEVE-SITE 2) : deux lignes entre VOUS et PAIEMENT ; la feuille et la confirmation d'Éteindre sont posées
       par PageCompte (FeuilleMemoire.tsx), avec leur voile, comme la rétractation. */
    const mem = s.memoire;
    const allumee = !!mem?.allumee;
    v.memoire_la = !!mem;
    v.memoire_txt = allumee ? 'true' : 'false';
    v.memoire_voir = allumee;
    // Ton d'entreprise (ordre 2026-11-15-1330, validé par Matteo, 15470) : « {n} informations enregistrées », « Aucune information
    // enregistrée », « Mémoire désactivée ». Le nombre de changements récents n'est plus dit ici (il est dans la feuille).
    const n = mem?.retenus ?? 0;
    v.memoire_resume = !allumee ? 'Mémoire désactivée' : n === 0 ? 'Aucune information enregistrée'
      : `${n} ${n > 1 ? 'informations enregistrées' : 'information enregistrée'}`;
    v.feuille_memoire = s.feuille === 'memoire' && !!mem;
    v.feuille_eteindre = s.feuille === 'eteindre';
    v.memoire_vue = mem;
    v.ouvre_memoire = () => this.setState({ feuille: 'memoire' });
    const garderVue = (rep) => { if (rep.ok) this.setState({ memoire: rep.corps }); return rep; };
    v.memoire_actions = {
      geste: (g) => (this.props.reel ? this.props.reel.api.gesteMemoire(g) : Promise.resolve({ ok: false, code: 'RESEAU' })).then(garderVue),
      oublier: () => (this.props.reel ? this.props.reel.api.oublierMemoire() : Promise.resolve({ ok: false, code: 'RESEAU' })).then(garderVue),
      fermer: () => this.setState({ feuille: '' }),
    };
    /* Éteindre passe par la confirmation (elle efface tout) ; rallumer est immédiat. Le serveur garde le dernier mot. */
    v.bascule_memoire = () => {
      if (allumee) { this.setState({ feuille: 'eteindre' }); return; }
      const reel = this.props.reel;
      if (!reel) { this.setState({ memoire: { ...mem, allumee: true, rubriques: [], resumes: [], changements: [], retenus: 0, recents: 0, annee_differe: false } }); return; }
      reel.api.modifierProfil({ memoire: true }).then((rep) => rep.ok ? reel.api.lireMemoire().then((vue) => this.setState({ memoire: vue })) : this.noter("Une erreur est survenue. Veuillez réessayer."));
    };
    v.eteindre_memoire = () => {
      const reel = this.props.reel;
      if (!reel) { this.setState({ feuille: '', memoire: { allumee: false } }); return; }
      reel.api.modifierProfil({ memoire: false }).then((rep) => {
        if (rep.ok) this.setState({ feuille: '', memoire: { allumee: false } });
        else { this.setState({ feuille: '' }); this.noter("Une erreur est survenue. Veuillez réessayer."); }
      });
    };
    const ret = s.retractation;
    const rembourse_possible = !!ret?.possible;
    const mois_actif = s.plan === 'mois' && !s.resilie && !s.offert;
    v.peut_annuler = mois_actif || rembourse_possible;
    v.titre_annuler = pack ? v.nom_pack : 'Premium';
    v.bouton_annuler = pack ? 'Annuler mon achat' : 'Annuler mon abonnement';
    /* Sous « Premium », plus de sous-titre (Matteo 14892) ; le mineur dont le parent paie garde l'information utile. */
    v.txt_annuler = pack ? "L'accès s'arrête et vous êtes remboursé." : s.mineur && s.payeur !== 'seul' ? 'Votre parent a aussi reçu un lien pour le faire.' : '';
    v.ouvre_annuler = () => this.setState({ feuille: rembourse_possible ? 'annuler' : 'resilier' });
    v.feuille_annuler = s.feuille === 'annuler';
    v.feuille_renoncer = s.feuille === 'renoncer' && rembourse_possible;
    v.retractation = ret;
    v.est_pack_achat = pack;
    v.garder_jusquau = mois_actif && rembourse_possible ? ret.contrat.fin_mois_paye : null;
    v.choisir_rembourse = () => this.setState({ feuille: 'renoncer' });
    v.choisir_garder = () => v.resilier();
    v.envoyer_retractation = (d) => (this.props.reel ? this.props.reel.api.retracter(d) : Promise.resolve({ ok: true, corps: { ok: true, declaree_le: new Date().toISOString(), accuse: true, rembourse: true } })).then((r) => { if (r.ok) this.setState({ renonce: true }); return r; });
    /* Fermer après une rétractation : l'accès payant est fermé, Mon compte se relit pour repasser en gratuit. Avant : retour au choix. */
    v.ferme_renoncer = () => {
      if (!this.state.renonce) { this.setState({ feuille: 'annuler' }); return; }
      this.setState({ feuille: '', retractation: { possible: false }, plan: 'gratuit', resilie: false, renonce: false });
      this.props.reel?.rafraichir();
    };
    v.est_majeur = !s.mineur; v.est_mineur = s.mineur;
    /* Au réel, le serveur dit si la case est montrée (son âge à lui, `relecture.ts`) ; sans réel (atelier), à tous, comme la conception du 12/11. */
    v.relecture_case = this.props.reel ? s.relecture_montree === true : true; v.relecture_fermee = !v.relecture_case;
    v.notif = s.notif; v.relecture = s.relecture; v.relecture_txt = s.relecture ? 'true' : 'false'; v.notif_txt = s.notif ? 'true' : 'false';
    v.prenom = s.prenom; v.mail = s.mail; v.mail_edit = s.mail_edit; v.mail_fixe = !s.mail_edit; v.mail_neuf = s.mail_neuf;
    v.classe = s.classe; v.voie = s.voie; v.note = s.note; v.hors_ligne = s.hors_ligne; v.efface = s.efface; v.compte_la = !s.hors_ligne && !s.efface;
    v.initiale = (s.prenom.trim()[0] || 'L').toUpperCase();
    v.ouvre_res = () => this.setState({ feuille: 'resilier' });
    v.ouvre_sup = () => this.setState({ feuille: 'supprimer' });
    v.ouvre_out = () => this.setState({ feuille: 'deconnexion' });
    v.ferme = () => this.setState({ feuille: '' });
    v.resilier = () => {
      if (!reel) { this.setState({ feuille: '', resilie: true }); return; }
      reel.api.resilier().then((r) => {
        this.setState({ feuille: '', resilie: r.ok });
        if (!r.ok) this.noter("Cela n'a pas marché. Réessayez.");
        else reel.api.lireMoi().then((m) => { if (m?.resiliation_le) this.setState({ resiliation_le: m.resiliation_le }); });
        reel.rafraichir();
      });
    };
    v.reprendre = () => {
      if (!reel) { this.setState({ resilie: false }); return; }
      reel.api.reprendre().then((r) => { if (r.ok) this.setState({ resilie: false }); else this.noter("Cela n'a pas marché. Réessayez."); reel.rafraichir(); });
    };
    const reel = this.props.reel;
    /* Le réel à la place des marques de l'atelier (recette du 05/11). Date de fin et montant viennent du serveur. Prochain paiement, carte et reçus ne sont pas lus chez Stripe depuis cet écran : une phrase vraie plutôt qu'une marque, notée dans ECARTS.md. */
    if (reel) {
      const jour = (iso) => (iso ? new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }).format(new Date(iso)) : null);
      const fin = jour(s.resiliation_le), offert_fin = jour(s.fin_le), prix = reel.offres?.prix?.mois;
      v.mois_prix = s.offert ? 'offert' : prix ? prix + ' par mois' : 'par mois';
      v.mois_note = s.offert ? (offert_fin ? "Offert jusqu'au " + offert_fin + '.' : 'Offert.') : 'Renouvelé chaque mois.';
      v.txt_jusquau = fin ? "Jusqu'au " + fin : "Jusqu'à la fin du mois payé";
      v.txt_refus = "La banque a refusé le dernier paiement. Premium reste actif pendant que nous réessayons. Sans nouvelle carte, il s'arrêtera.";
      v.txt_offert = offert_fin ? "Premium est offert jusqu'au " + offert_fin + '. Rien ne sera débité.' : 'Premium vous est offert. Rien ne sera débité.';
      v.txt_parent_paie = 'Renouvelé chaque mois. Votre parent a sa carte et ses reçus.';
      v.txt_carte = 'La carte de votre abonnement';
      v.txt_termine = 'Votre accès Premium est terminé';
      v.txt_garde = "Vous gardez Premium jusqu'à la fin du mois payé. Rien ne sera plus débité. Ensuite vous repassez en gratuit, sans rien perdre.";
      v.txt_recu_date = 'Tous vos reçus';
      v.txt_recu_prix = '';
      v.date_pack = jour(s.fin_le) ?? (s.plan === 'sup' ? date_pack : 'la fin de la campagne');
      /* Casse 1 du rapport break-ui (11/11) : l'adresse, masquée par le serveur, et la vraie fin du lien, au lieu d'un exemple écrit en dur. Sans elles, une phrase vraie sans adresse. */
      const att = s.attente ?? reel.attente, att_fin = jour(att?.expire_le);
      v.txt_attente = att && att_fin
        ? 'Le lien est parti à ' + att.parent + ". Il reste valable jusqu'au " + att_fin + '. En attendant, votre accès gratuit continue.'
        : 'Le lien est parti à votre parent. En attendant, votre accès gratuit continue.';
    }
    v.lien_conversation = '/offres?depuis=compte';
    v.portail = () => reel?.api.ouvrirPortail().then((u) => { if (u) window.location.assign(u); else this.noter("Cela n'a pas marché. Réessayez."); });
    v.telecharger = () => reel?.telecharger().then((ok) => { if (!ok) this.noter("Cela n'a pas marché. Réessayez."); });
    v.mail_code = s.mail_code; v.mail_err = s.mail_err;
    v.s_mail_code = (e) => this.setState({ mail_code: e.target.value.replace(/[^0-9]/g, '').slice(0, 6), mail_err: '' });
    v.confirme_mail = () => reel?.api.confirmerEmail(s.mail_lien, s.mail_code).then((r) => {
      if (r.ok) { this.setState({ mail: s.mail_lien, mail_lien: '', mail_code: '', mail_err: '' }); this.noter('Enregistré'); reel.rafraichir(); }
      else this.setState({ mail_err: r.code === 'CODE_EXPIRE' ? 'Ce code a expiré. Recommencez le changement.' : r.code === 'TROP_D_ESSAIS' ? "Trop d'essais. Recommencez le changement." : 'Ce code ne marche pas. Vérifiez-le.' });
    });
    /* Le serveur d'abord : un écran qui dit « supprimé » alors que le compte existe encore serait le pire des défauts. */
    v.supprimer = () => {
      if (!reel) { this.setState({ feuille: '', efface: true }); return; }
      reel.api.supprimerCompte().then((r) => {
        if (!r.ok) { this.setState({ feuille: '' }); this.noter("Cela n'a pas marché. Réessayez."); return; }
        reel.oublierEffacements();
        reel.quitterAppareil('efface');
        this.setState({ feuille: '', efface: true });
      });
    };
    v.deconnecter = () => {
      if (!reel) { this.setState({ feuille: '', hors_ligne: true }); return; }
      /* Avant de fermer la session : après, le serveur ne prendrait plus un effacement resté en attente. */
      reel.viderEffacements().then(() => reel.api.seDeconnecter()).catch(() => ({ ok: false })).then((r) => {
        /* Refusé : le cookie reste. Rien n'est effacé, et l'écran ne dit pas « déconnecté » (reproduit le 05/11, parcours-reel.verif, scénario 8). */
        if (!r.ok) { this.setState({ feuille: '' }); this.noter("Cela n'a pas marché. Réessayez."); return; }
        reel.quitterAppareil('hors_ligne');
        this.setState({ feuille: '', hors_ligne: true });
      });
    };
    v.bascule_notif = () => { const notif = !this.state.notif; this.setState({ notif }); reel?.api.modifierProfil({ notifications: notif }); };
    /* Le serveur garde le dernier mot : refusé, la case revient où elle était, et l'élève le lit. */
    v.bascule_relecture = () => {
      const relecture = !this.state.relecture;
      this.setState({ relecture });
      reel?.api.modifierProfil({ relecture }).then((r) => { if (!r.ok) { this.setState({ relecture: !relecture }); this.noter("Cela n'a pas marché. Réessayez."); } });
    };
    v.s_prenom = (e) => this.setState({ prenom: e.target.value.slice(0, 40) });
    v.b_prenom = () => {
      if (!reel) { this.noter('Enregistré'); return; }
      reel.api.modifierProfil({ prenom: this.state.prenom.trim() }).then((r) => { this.noter(r.ok ? 'Enregistré' : "Cela n'a pas marché."); if (r.ok) reel.rafraichir(); });
    };
    v.s_classe = (e) => {
      const classe = e.target.value;
      this.setState({ classe });
      if (!reel) { this.noter('Enregistré'); return; }
      reel.api.modifierProfil({ classe }).then((r) => { this.noter(r.ok ? 'Enregistré' : "Cela n'a pas marché."); if (r.ok) reel.rafraichir(); });
    };
    v.edite_mail = () => this.setState({ mail_edit: true, mail_neuf: '' });
    v.s_mail = (e) => this.setState({ mail_neuf: e.target.value });
    v.annule_mail = () => this.setState({ mail_edit: false });
    v.valide_mail = () => {
      const m = this.state.mail_neuf.trim();
      if (!/^[^@ ]+@[^@ ]+[.][^@ ]+$/.test(m)) return;
      if (!this.props.reel) { this.setState({ mail_lien: m, mail_edit: false }); return; }
      this.props.reel.api.demanderChangementEmail(m).then((r) => {
        if (r.ok) this.setState({ mail_lien: m, mail_edit: false, mail_code: '', mail_err: '' });
        else this.noter(r.code === 'TROP_DE_CODES' ? 'Patientez un instant, puis réessayez.' : 'Vérifiez cette adresse e-mail.');
      });
    };
    v.penche = (e) => {
      const a = e.target.closest('.of-esc');
      if (!a || !window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
      const r = a.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      a.style.transform = 'perspective(1100px) translateY(-6px) rotateX(' + (-y * 4).toFixed(2) + 'deg) rotateY(' + (x * 5).toFixed(2) + 'deg)';
    };
    v.repos = (e) => { const a = e.target.closest('.of-esc'); if (a) a.style.transform = ''; };
    v.souffle = (e) => {
      const a = e.target.closest('.of-esc');
      if (!a) return;
      const l = a.dataset.souffle === 'a' ? 'b' : 'a';
      a.dataset.souffle = l;
      this.minuteries.push(setTimeout(() => { if (a.dataset.souffle === l) delete a.dataset.souffle; }, 1700));
    };
    return v;
  }
  render() {
    const Vue = this.props.Vue;
    return <Vue v={this.renderVals()} />;
  }
}
