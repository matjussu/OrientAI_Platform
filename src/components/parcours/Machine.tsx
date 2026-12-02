/* eslint-disable */
// @ts-nocheck
"use client"

// La machine à états du parcours, reprise telle quelle de l'atelier (DCLogic de I10-1), puis branchée au réel lot par lot.
// Chaque écart avec l'atelier se note dans ECARTS.md du chantier.
import { Component } from "react"

import { packParcoursup } from "@/lib/clairiere/regle-classe"
import { rappelsPourClasse } from "@/lib/comptes/rappels-dates"
import { dateIso } from "@/lib/parcours/routes"


const QUESTION_5 = 'Et pour le logement à Toulouse, il y a des aides ?';
const QUESTION_6 = 'Comment je demande une bourse Crous ?';
/* Démonstration seulement : en production c'est le routeur du moteur qui décide, sur le message envoyé (routeur.py, drapeau court_circuit). */
const DETRESSE = /mourir|suicid|me tuer|en finir|plus envie de vivre|plus la force/i;
const SALUT = /^\s*(bonjour|salut|coucou|bonsoir|merci)\b[ !.,]*$/i;
const CARTES_TEST = ['4242424242424242', '5555555555554444', '378282246310005', '4000002500001001', '5555552500001001', '4000000000000002', '4000000000009995', '4000000000000069', '4000000000000127', '4000000000003220'];
export class Machine extends Component {
  constructor(props) {
    super(props);
    this.state = { etape: "paiement", date: "14032005", phase: 'type', classe: "Licence 3", voie: "Droit", prenom: "L\u00e9a", sortie: false, rafale: '0', erreur: '', rappels: false, offre: "mois", mail: "", erreur_mail: '', accord: false, consent: false, alerte: 'non', pay: 'idle', vue: 'choix', quitte: false, marque: '', err_num: '', err_exp: '', err_cvc: '', message: '', fin: false, sceau: 'cache', ctx: "", avant: 'epuise', q: '', q5: '', q6: '', pense: false, mur_ouvert: false, hors: "", q_hors: "j'ai envie de mourir en ce moment" };
    if (props.depart) Object.assign(this.state, props.depart);
    /* textes de démonstration du mur : on peut les remplacer en tapant */
    this.state.q = this.state.etape === 'derniere' ? QUESTION_5 : this.state.etape === 'premium' || this.state.mur_ouvert ? QUESTION_6 : '';
    this.state.q5 = QUESTION_5;
    this.state.q6 = QUESTION_6;
    /* la personne sans compte (Matteo, 04/11) : tout ce parcours vit dans la même scène */
    /* La case au paiement (pièce B) : jamais cochée d'avance, remise à zéro à chaque nouvelle offre. */
    Object.assign(this.state, { case_demarrage: false, case_attente: false, alerte_case: 'non' });
    Object.assign(this.state, { pause: false, inv_session: false, pa_etat: '', code_etat: '', sans_compte: false, invit: false, mode: 'inscrire', courriel: '', erreur_courriel: '', code: '482', code_phase: 'type' }, {"var_cl": "A"});
    if (['mineur', 'paiement', 'parent'].includes(this.state.etape)) this.state.vue = 'seul';
    if (['merci', 'parent_ok'].includes(this.state.etape)) { this.state.fin = true; this.state.sceau = 'ouvert'; }
    if (props.depart) Object.assign(this.state, props.depart);
    if (['mineur', 'paiement', 'parent'].includes(this.state.etape)) this.state.vue = 'seul';
    if (['merci', 'parent_ok'].includes(this.state.etape)) { this.state.fin = true; this.state.sceau = 'ouvert'; }
    this.minuteries = [];
    this.viderCarte();
    const moi = props.reel?.moi;
    if (moi) Object.assign(this.state, { prenom: moi.prenom ?? '', classe: moi.classe ?? '', voie: moi.voie ?? '', courriel: moi.email ?? this.state.courriel, rappels: !!moi.notifications });
  }
  /* Le bouton retour du navigateur : l'adresse a bougé, la machine suit, sans repousser une entrée d'historique. */
  allerA(etape, mode) {
    if (mode !== this.state.mode) this.setState({ mode });
    if (etape !== this.state.etape && !this.enRoute) this.avancer(etape, true);
  }
  /* Rien de la carte ne passe par l'état : les champs ne sont pas contrôlés, le texte reste dans l'élément et disparaît avec lui.
     Une frappe ne redessine donc pas la scène, sauf quand la marque ou une erreur change. */
  viderCarte() {
    this.carte = { num: { d: '', f: '' }, exp: { d: '', f: '' }, cvc: { d: '', f: '' } };
  }
  componentWillUnmount() {
    this.minuteries.forEach(clearTimeout);
    clearInterval(this.renvoi);
    clearTimeout(this.finDefilement);
    if (this.surDefilement) document.removeEventListener('scroll', this.surDefilement, { capture: true });
  }
  plusTard(fn, ms) {
    this.minuteries.push(setTimeout(fn, ms));
  }
  /* la réponse fait d'abord souffler le vent, puis l'écran suivant arrive : l'ordre est ce qui rend le passage vivant */
  avancer(etape, depuisAdresse) {
    this.enRoute = true;
    const garde = ['bienvenue', 'mineur', 'paiement', 'parent'].includes(etape);
    this.setState((s) => ({ sortie: true, quitte: !garde, rafale: s.rafale === 'a' ? 'b' : 'a' }));
    this.plusTard(() => {
      this.viderCarte();
      this.setState({ etape, sortie: false, quitte: false, marque: '', err_num: '', err_exp: '', err_cvc: '', message: '' });
      this.remonter();
      this.enRoute = false;
      if (!depuisAdresse) this.props.reel?.naviguer(etape, this.state.mode);
    }, 190);
  }
  /* écrans bas : chaque étape repart du haut */
  remonter() {
    const d = document.querySelector('.bas-defile');
    if (d) d.scrollTo({ top: 0, behavior: 'smooth' });
  }
  redresser() {
    document.querySelectorAll('.of-esc').forEach((a) => { a.style.transform = ''; });
  }
  saisieDate(valeur) {
    if (this.state.phase !== 'type') return;
    const date = valeur.replace(/[^0-9]/g, '').slice(0, 8);
    this.setState({ date, erreur: '' });
    if (date.length === 8) this.verifier(date);
  }
  verifier(date) {
    const j = +date.slice(0, 2), m = +date.slice(2, 4), a = +date.slice(4);
    const d = new Date(a, m - 1, j), maintenant = new Date();
    const existe = d.getFullYear() === a && d.getMonth() === m - 1 && d.getDate() === j && a >= 1900 && d <= maintenant;
    if (!existe) {
      this.setState({ phase: 'no', erreur: 'Cette date n\'existe pas. Vérifiez le jour, le mois et l\'année.' });
      this.plusTard(() => this.setState({ phase: 'type', date: '' }), 1100);
      return;
    }
    const reel = this.props.reel;
    if (reel) {
      /* L'âge se décide au serveur : moins de 15 ans, le compte est supprimé dans la même transaction (contrat, section 7). */
      reel.api.modifierProfil({ naissance: dateIso(date) }).then((r) => {
        if (!r.ok && r.code === 'AGE_REFUSE') { this.avancer('refus'); return; }
        if (!r.ok && r.code !== 'HTTP_409') {
          this.setState({ phase: 'no', erreur: "Cela n'a pas marché. Vérifiez votre connexion, puis réessayez." });
          this.plusTard(() => this.setState({ phase: 'type', date: '' }), 1100);
          return;
        }
        this.setState({ phase: 'ok' });
        this.plusTard(() => this.avancer('classe'), 820);
      });
      return;
    }
    let age = maintenant.getFullYear() - a;
    if (maintenant.getMonth() < m - 1 || (maintenant.getMonth() === m - 1 && maintenant.getDate() < j)) age -= 1;
    if (age < 15) { this.avancer('refus'); return; }
    this.setState({ phase: 'ok' });
    this.plusTard(() => this.avancer('classe'), 820);
  }
  choisir(cle, valeur, suite) {
    if (cle === 'classe' && valeur !== this.state.classe) this.setState({ classe: valeur, voie: '' });
    else this.setState({ [cle]: valeur });
    this.props.reel?.api.modifierProfil({ [cle]: valeur });
    this.plusTard(() => this.avancer(suite), this.state.var_cl === 'B' ? 640 : this.state.var_cl ? 420 : 260);
  }
  age() {
    const d = this.state.date, m = new Date();
    let a = m.getFullYear() - +d.slice(4);
    if (m.getMonth() < +d.slice(2, 4) - 1 || (m.getMonth() === +d.slice(2, 4) - 1 && m.getDate() < +d.slice(0, 2))) a -= 1;
    return a;
  }
  /* de 15 à 17 ans le paiement passe par un parent, à 18 ans on paie seul (ADR du 03/11) */
  choisirOffre(offre) {
    this.redresser();
    this.setState({ offre, vue: 'seul', consent: false, accord: false, pay: 'idle', alerte: 'non', erreur_mail: '', case_demarrage: false, alerte_case: 'non' });
    this.props.reel?.choisir?.({ offre, accord: false });
    const reel = this.props.reel;
    if (reel) {
      /* L'âge est relu au serveur au moment du choix : la valeur lue à l'arrivée date d'avant la date de naissance. Inconnu : le chemin du parent, le plus prudent. */
      reel.api.lireMoi().then((moi) => {
        this.mineur = moi?.mineur !== false;
        this.avancer(this.mineur ? 'mineur' : 'paiement');
      });
      return;
    }
    this.avancer(this.age() < 18 ? 'mineur' : 'paiement');
  }
  /* ---- La saisie de carte (Matteo 14222) : ce que feront les champs Stripe ---- */
  marqueDe(d) {
    if (d.startsWith('40000025')) return 'cbv';
    if (d.startsWith('55555525')) return 'cbm';
    if (/^4/.test(d)) return 'visa';
    if (/^(5[1-5]|2[2-7])/.test(d)) return 'mc';
    if (/^3[47]/.test(d)) return 'amex';
    return '';
  }
  tailleNum(d) {
    return this.marqueDe(d) === 'amex' ? 15 : 16;
  }
  luhn(d) {
    let somme = 0;
    for (let i = 0; i < d.length; i++) {
      let c = +d[d.length - 1 - i];
      if (i & 1) { c *= 2; if (c > 9) c -= 9; }
      somme += c;
    }
    return somme / 10 === Math.floor(somme / 10);
  }
  grouper(d) {
    const tailles = this.marqueDe(d) === 'amex' ? [4, 6, 5] : [4, 4, 4, 4], bouts = [];
    let i = 0;
    for (const n of tailles) { if (i >= d.length) break; bouts.push(d.slice(i, i + n)); i += n; }
    return bouts.join(' ');
  }
  apres(f, n, avance) {
    let i = 0, vus = 0;
    while (i < f.length && vus < n) { if (/[0-9]/.test(f[i])) vus += 1; i += 1; }
    if (avance) while (i < f.length && !/[0-9]/.test(f[i])) i += 1;
    return i;
  }
  /* reformate sans perdre le curseur, y compris en plein milieu du numéro et sur un séparateur */
  lire(e, cle, nettoyer, formater) {
    const el = e.target, avant = this.carte[cle], brut = el.value;
    let n = brut.slice(0, el.selectionStart).replace(/[^0-9]/g, '').length;
    let d = brut.replace(/[^0-9]/g, '');
    const efface = brut.length < avant.f.length;
    /* un seul caractère retiré par une touche d'effacement, et aucun chiffre perdu : c'était un séparateur, on efface donc le chiffre voisin.
       Coller la même date par-dessus raccourcit aussi le texte sans perdre de chiffre (bug vu au banc du 04/11) : d'où le type de frappe. */
    const genre = (e.nativeEvent && e.nativeEvent.inputType) || '';
    const avantSuppr = genre ? genre === 'deleteContentForward' : this.derniere === 'Delete';
    const arriere = genre ? genre === 'deleteContentBackward' : this.derniere === 'Backspace';
    if (d === avant.d && brut.length === avant.f.length - 1 && (avantSuppr || arriere)) {
      if (avantSuppr) d = d.slice(0, n) + d.slice(n + 1);
      else if (n > 0) { d = d.slice(0, n - 1) + d.slice(n); n -= 1; }
    }
    const r = nettoyer(d, n);
    const f = formater(r.d);
    el.value = f;
    const p = this.apres(f, r.n, !efface);
    if (document.activeElement === el) el.setSelectionRange(p, p);
    this.carte[cle] = { d: r.d, f };
    return { d: r.d, fin: p >= f.length };
  }
  poser(maj) {
    const s = this.state;
    if (Object.keys(maj).some((k) => s[k] !== maj[k])) this.setState(maj);
  }
  aller(id) {
    const el = document.getElementById(id);
    if (el) el.focus();
  }
  saisieNum(e) {
    const r = this.lire(e, 'num', (d, n) => { const t = d.slice(0, this.tailleNum(d)); return { d: t, n: Math.min(n, t.length) }; }, (d) => this.grouper(d));
    let err = '';
    if (r.d.length === this.tailleNum(r.d)) {
      if (!this.luhn(r.d)) err = "Ce numéro de carte n'est pas valide.";
      else if (!CARTES_TEST.includes(r.d)) {
        /* une vraie carte ne doit pas rester dans une maquette, même si rien ne sort de la page */
        e.target.value = '';
        this.carte.num = { d: '', f: '' };
        this.poser({ marque: '', err_num: "C'est une maquette : n'entrez jamais une vraie carte. Utilisez une carte de test.", message: '' });
        return;
      } else if (r.fin) this.aller('pa-exp');
    }
    const lg = this.marqueDe(r.d) === 'amex' ? 4 : 3;
    if (this.carte.cvc.d.length > lg) { const c = document.getElementById('pa-cvc'); this.carte.cvc = { d: this.carte.cvc.d.slice(0, lg), f: this.carte.cvc.d.slice(0, lg) }; if (c) c.value = this.carte.cvc.f; }
    this.poser({ marque: this.marqueDe(r.d), err_num: err, message: '' });
  }
  verifExp(d) {
    const m = +d.slice(0, 2), a = 2000 + +d.slice(2), n = new Date();
    if (d.length >= 2 && (m < 1 || m > 12)) return "Ce mois n'existe pas.";
    if (d.length < 4) return '';
    if (a < n.getFullYear() || (a === n.getFullYear() && m < n.getMonth() + 1)) return 'Cette carte a expiré.';
    if (a > n.getFullYear() + 20) return "Cette année d'expiration n'est pas valide.";
    return '';
  }
  saisieExp(e) {
    const r = this.lire(e, 'exp', (d0, n0) => {
      let d = d0, n = n0;
      if (d.length === 6 && d.slice(2, 4) === '20') d = d.slice(0, 2) + d.slice(4);
      if (d && (d[0] > '1' || (d.length >= 2 && +d.slice(0, 2) > 12))) { d = '0' + d; n += 1; }
      d = d.slice(0, 4);
      return { d, n: Math.min(n, d.length) };
    }, (d) => (d.length < 2 ? d : d.slice(0, 2) + ' / ' + d.slice(2)));
    const err = this.verifExp(r.d);
    this.poser({ err_exp: err, message: '' });
    if (!err && r.d.length === 4 && r.fin) this.aller('pa-cvc');
  }
  saisieCvc(e) {
    const lg = this.marqueDe(this.carte.num.d) === 'amex' ? 4 : 3;
    this.lire(e, 'cvc', (d, n) => { const t = d.slice(0, lg); return { d: t, n: Math.min(n, t.length) }; }, (d) => d);
    this.poser({ err_cvc: '', message: '' });
  }
  erreursCarte() {
    const c = this.carte, d = c.num.d, lg = this.marqueDe(d) === 'amex' ? 4 : 3;
    const e = { err_num: '', err_exp: '', err_cvc: '' };
    if (!d) e.err_num = 'Saisissez le numéro de votre carte.';
    else if (d.length < this.tailleNum(d)) e.err_num = 'Le numéro de carte est incomplet.';
    else if (!this.luhn(d)) e.err_num = "Ce numéro de carte n'est pas valide.";
    if (!c.exp.d) e.err_exp = "Saisissez la date d'expiration.";
    else if (c.exp.d.length < 4) e.err_exp = "La date d'expiration est incomplète.";
    else e.err_exp = this.verifExp(c.exp.d);
    if (!c.cvc.d) e.err_cvc = 'Saisissez le code de sécurité.';
    else if (c.cvc.d.length < lg) e.err_cvc = 'Le code de sécurité est incomplet.';
    return e;
  }
  /* Payer exige la case au paiement, enregistrée par le serveur (pièce B) ; chez le parent, aussi sa case d'accord. */
  accordManquant(parent) {
    if (!this.state.case_demarrage || this.state.case_attente) {
      this.setState({ alerte_case: 'oui', message: this.state.case_attente ? 'Un instant, votre choix s\'enregistre.' : "Cochez d'abord la case des conditions de vente." });
      this.plusTard(() => this.setState({ alerte_case: 'non' }), 700);
      return true;
    }
    if (!parent || this.state.consent) return false;
    this.setState({ alerte: 'oui', message: "Cochez d'abord la case pour confirmer votre accord." });
    this.plusTard(() => this.setState({ alerte: 'non' }), 700);
    return true;
  }
  /* Le paiement accepté (Matteo 14229) : le disque du bouton voyage jusqu'au haut de l'écran et s'ouvre en points, le vent emporte la carte et le cadre, la clairière s'ouvre, puis le texte arrive. */
  conclure(suite, sansAttente) {
    this.plusTard(() => {
      this.envolSceau();
      this.setState((s) => ({ pay: 'ok', fin: true, sceau: 'ouvert', sortie: true, rafale: s.rafale === 'a' ? 'b' : 'a' }));
      this.plusTard(() => {
        this.viderCarte();
        this.setState({ etape: suite, sortie: false, marque: '', err_num: '', err_exp: '', err_cvc: '', message: '' });
        this.remonter();
      }, 430);
    }, sansAttente ? 0 : 1200);
  }
  envolSceau() {
    const b = document.querySelector('.pa-pay'), c = document.querySelector('.sc'), sc = document.querySelector('.scene');
    if (!b || !c || !sc || !c.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = b.getBoundingClientRect(), f = c.getBoundingClientRect(), k = sc.getBoundingClientRect().width / sc.offsetWidth;
    /* l'atelier peut réduire la scène : on repasse des pixels de l'écran à ceux de la scène */
    const dx = (r.left + r.width / 2 - f.left - f.width / 2) / k, dy = (r.top + r.height / 2 - f.top - f.height / 2) / k;
    c.animate([{ transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(' + (r.height / f.height) + ')' }, { transform: 'none' }], { duration: 780, easing: 'cubic-bezier(.22,1,.36,1)' });
  }
  payer(suite, parent) {
    if (this.state.pay !== 'idle' || this.accordManquant(parent)) return;
    const paiement = this.props.paiement;
    if (paiement) {
      /* Stripe saisit et contrôle la carte : ici, seul le résultat de confirm compte (étude v2, section 5.3). */
      this.setState({ pay: 'cours', message: '' });
      paiement.confirmer().then((r) => this.apresPaiement(r, suite));
      return;
    }
    const e = this.erreursCarte();
    if (e.err_num || e.err_exp || e.err_cvc) {
      this.setState({ ...e, message: '' });
      this.aller(e.err_num ? 'pa-num' : e.err_exp ? 'pa-exp' : 'pa-cvc');
      return;
    }
    this.setState({ pay: 'cours', message: '' });
    const d = this.carte.num.d;
    /* cartes de test publiées par Stripe (docs.stripe.com/testing, lu le 04/11). Les vrais messages d'erreur seront ceux de Stripe. */
    const refus = { '4000000000000002': ['err_num', 'Votre carte a été refusée. Essayez une autre carte.'], '4000000000009995': ['err_num', 'Les fonds de cette carte sont insuffisants.'], '4000000000000069': ['err_exp', 'Cette carte a expiré.'], '4000000000000127': ['err_cvc', 'Le code de sécurité est incorrect.'] }[d];
    if (refus) { this.plusTard(() => this.setState({ pay: 'idle', [refus[0]]: refus[1] }), 1100); return; }
    if (d === '4000000000003220') { this.suite = suite; this.plusTard(() => this.setState({ pay: 'banque' }), 900); return; }
    this.conclure(suite);
  }
  /* Payé mais pas encore lisible : 19.10, jamais une carte débitée sans suite. */
  apresPaiement(r, suite) {
    if (!r.ok) { this.setState({ pay: 'idle', message: r.message }); return; }
    if (r.actif === false) {
      this.setState({ pay: 'idle' });
      this.avancer('activation');
      this.props.reel?.attendreActivation?.().then(() => { this.props.reel?.rafraichir?.(); this.setState({ fin: true, sceau: 'ouvert' }); this.avancer(suite); });
      return;
    }
    this.props.reel?.rafraichir?.();
    this.conclure(suite, true);
  }
  /* Le curseur est prêt dès l'arrivée, sans clic (recette du 05/11, 2.png). La scène se charge à part : on attend que le champ existe. Sur iPhone, Safari refuse d'ouvrir le clavier sans geste, le champ a seulement le focus. */
  focusPremierChamp() {
    const selecteur = { courriel: '#courriel', code: '.otp-champ', naissance: '.otp-champ', prenom: '#prenom' }[this.state.etape];
    if (!selecteur) return;
    const etape = this.state.etape;
    let essais = 0;
    const essayer = () => {
      if (this.state.etape !== etape) return;
      const el = document.querySelector(selecteur);
      if (el) {
        const actif = document.activeElement;
        if (!actif || actif === document.body) el.focus({ preventScroll: true });
        return;
      }
      if (essais++ < 40) this.plusTard(essayer, 50);
    };
    essayer();
  }
  componentDidUpdate(_, avant) {
    if (avant.etape !== this.state.etape) this.focusPremierChamp();
  }
  componentDidMount() {
    this.focusPremierChamp();
    /* Là où le défilement reste (fenêtre étroite, téléphone) : une carte sous le pointeur se soulevait et penchait pendant qu'on défilait, mesuré le 05/11 (10 px de plus que ses voisines). */
    this.surDefilement = () => {
      const sc = document.querySelector('.scene');
      if (!sc) return;
      sc.setAttribute('data-defile', 'oui');
      clearTimeout(this.finDefilement);
      this.finDefilement = setTimeout(() => sc.removeAttribute('data-defile'), 160);
    };
    document.addEventListener('scroll', this.surDefilement, { capture: true, passive: true });
    const p = this.props.paiement;
    if (!p) return;
    p.ecouter((r) => this.apresPaiement(r, this.state.etape === 'parent' ? 'parent_ok' : 'merci'));
  }
  payerPortefeuille(suite, parent) {
    if (this.state.pay !== 'idle' || this.accordManquant(parent)) return;
    this.setState({ pay: 'cours', message: '' });
    this.conclure(suite);
  }
  envoyerLien() {
    if (!/^[^@ ]+@[^@ ]+[.][^@ ]+$/.test(this.state.mail.trim())) {
      this.setState({ erreur_mail: 'Vérifiez cette adresse e-mail.' });
      return;
    }
    const reel = this.props.reel;
    if (reel) {
      reel.api.envoyerLienParent(this.state.offre === 'pack' ? 'pack' : 'mois', this.state.mail.trim()).then((r) => {
        if (r.ok) this.avancer('envoye');
        else this.setState({ erreur_mail: r.code === 'TROP_DE_LIENS' ? 'Vous avez envoyé plusieurs liens. Réessayez demain.' : 'Vérifiez cette adresse e-mail.' });
      });
      return;
    }
    this.avancer('envoye');
  }
  retourEtape() {
    /* Correction du mélange au retour des offres (ordre 2026-11-06-1826, b, demande 4 ; en prod aux deux tailles, décision 11 de Matteo). Cause
       mesurée le 06/11 (bug2.mjs, build de 669dfcb) : arrivé sur les offres depuis le mur, la flèche de retour remettait l'étape d'avant de
       l'atelier (« epuise »), qui n'a pas d'adresse ; l'adresse restait /offres et la scène dessinait la conversation de démonstration de
       l'atelier sur la forêt. Dans le réel, revenir, c'est sortir vers la page d'où l'on vient. */
    if (this.props.reel && this.state.etape === 'bienvenue' && this.state.ctx) { this.redresser(); this.props.reel.sortir(this.props.reel.retour); return; }
    const prec = { code: 'courriel', courriel: 'visite', classe: 'naissance', filiere: 'classe', prenom: 'filiere', mineur: 'bienvenue', paiement: (this.props.reel ? this.mineur : this.age() < 18) ? 'mineur' : 'bienvenue', bienvenue: this.state.ctx ? this.state.avant : '' }[this.state.etape];
    if (prec === 'naissance') this.setState({ date: '', phase: 'type' });
    if (prec === 'bienvenue') { this.redresser(); this.setState({ vue: 'choix' }); }
    if (prec) this.avancer(prec);
  }
  /* ---- Le mur (Matteo 14242, 14254) : on peut écrire, et la sixième question est refusée à l'envoi. La détresse et les salutations restent servies. ---- */
  ouvrirMur() {
    if (!['epuise', 'accueil', 'premium'].includes(this.state.etape) || this.state.mur_ouvert) return;
    const c = document.getElementById('q-mur');
    if (c) c.blur();
    this.setState({ mur_ouvert: true });
    this.plusTard(() => { const b = document.querySelector('.mu-offres'); if (b) b.focus({ preventScroll: true }); }, 60);
  }
  fermerMur() {
    this.setState({ mur_ouvert: false });
    this.plusTard(() => { const c = document.getElementById('q-mur'); if (c) c.focus({ preventScroll: true }); }, 60);
  }
  ouvrirInvit() {
    const c = document.getElementById('q-mur');
    if (c) c.blur();
    this.setState({ invit: true });
    this.plusTard(() => { const b = document.querySelector('.vi-creer'); if (b) b.focus({ preventScroll: true }); }, 60);
  }
  fermerInvit() {
    this.setState({ invit: false });
    this.plusTard(() => { const c = document.getElementById('q-mur'); if (c) c.focus({ preventScroll: true }); }, 60);
  }
  versCourriel(mode) {
    /* la conversation s'efface au-dessus de la forêt, pendant que l'écran e-mail arrive : un seul mouvement, pas deux écrans */
    this.setState({ mode, courriel: '', erreur_courriel: '', partir: true, etape: 'courriel', rafale: this.state.rafale === 'a' ? 'b' : 'a' });
    this.plusTard(() => this.setState({ partir: false, invit: false }), 460);
  }
  envoyerCode() {
    if (!/^[^@ ]+@[^@ ]+[.][^@ ]+$/.test(this.state.courriel.trim())) {
      this.setState({ erreur_courriel: 'Vérifiez cette adresse e-mail.' });
      return;
    }
    const reel = this.props.reel;
    if (reel) {
      const adresse = this.state.courriel.trim();
      reel.api.envoyerCode(adresse).then((r) => {
        if (!r.ok && r.code !== 'TROP_DE_CODES') { this.setState({ erreur_courriel: "Cela n'a pas marché. Vérifiez votre connexion, puis réessayez." }); return; }
        this.setState({ code: '', code_phase: 'type', invit: false, code_etat: r.ok ? '' : 'limite', renvoi: 30 });
        this.avancer('code');
        this.minuteRenvoi();
      });
      return;
    }
    this.setState({ code: '482', code_phase: 'type', invit: false });
    this.avancer('code');
  }
  /* « Renvoyer dans 24 s » est une image dans l'atelier : ici le compte est réel, puis le texte devient un lien. Écart noté. */
  minuteRenvoi() {
    clearInterval(this.renvoi);
    this.renvoi = setInterval(() => {
      const n = this.state.renvoi - 1;
      this.setState({ renvoi: Math.max(n, 0) });
      if (n <= 0) clearInterval(this.renvoi);
    }, 1000);
  }
  renvoyerCode() {
    const reel = this.props.reel;
    if (!reel || this.state.renvoi > 0) return;
    reel.api.envoyerCode(this.state.courriel.trim()).then((r) => {
      if (!r.ok && r.code === 'TROP_DE_CODES') { this.setState({ code_etat: 'limite' }); return; }
      this.setState({ code: '', code_phase: 'type', code_etat: '', renvoi: 30 });
      this.minuteRenvoi();
    });
  }
  /* La suite après un code bon, dite par le serveur : l'étape de l'onboarding qui manque, ou le retour d'où l'on venait. */
  suiteApresCode() {
    const reel = this.props.reel;
    reel.api.lireMoi().then((moi) => {
      if (moi?.onboarding) { this.setState({ sans_compte: false, date: '', phase: 'type' }); this.avancer(moi.onboarding); }
      else reel.sortir(reel.retour);
    });
  }
  saisieCode(valeur) {
    if (this.state.code_phase !== 'type') return;
    const code = valeur.replace(/[^0-9]/g, '').slice(0, 6);
    this.setState({ code });
    if (code.length < 6) return;
    this.setState({ code_phase: 'check' });
    const reel = this.props.reel;
    if (reel) {
      reel.api.verifierCode(this.state.courriel.trim(), code).then((r) => {
        if (r.ok) {
          this.setState({ code_phase: 'ok' });
          this.plusTard(() => this.suiteApresCode(), 950);
          return;
        }
        if (r.code === 'CODE_EXPIRE') { this.setState({ code_etat: 'expire', code: '', code_phase: 'type' }); return; }
        if (r.code === 'TROP_D_ESSAIS') { this.setState({ code_etat: 'essais', code: '', code_phase: 'type' }); return; }
        if (r.code === 'TROP_DE_CODES') { this.setState({ code_etat: 'limite', code: '', code_phase: 'type' }); return; }
        this.setState({ code_phase: 'no' });
        this.plusTard(() => this.setState({ code: '', code_phase: 'type' }), 1300);
      });
      return;
    }
    this.plusTard(() => {
      if (code === '000000') {
        this.setState({ code_phase: 'no' });
        this.plusTard(() => this.setState({ code: '', code_phase: 'type' }), 1300);
        return;
      }
      this.setState({ code_phase: 'ok' });
      /* le code passé, on sait si le compte existe : le compte connu retourne à sa conversation, le nouveau passe par l'onboarding */
      this.plusTard(() => {
        if (this.state.mode === 'connecter') { this.setState({ sans_compte: false, invit: false, hors: '', prenom: this.state.prenom || 'Léa' }); this.avancer('retour'); }
        else { this.setState({ sans_compte: false, invit: false, hors: '', date: '', phase: 'type' }); this.avancer('naissance'); }
      }, 950);
    }, 520);
  }
  envoyerQuestion() {
    const s = this.state, q = s.q.trim();
    if (!q) return;
    if (s.etape === 'accueil') {
      if (DETRESSE.test(q)) this.setState({ etape: 'epuise', hors: 'crise', q_hors: q, q: '' });
      else if (SALUT.test(q)) this.setState({ etape: 'epuise', hors: 'bonjour', q_hors: q, q: '' });
      else this.ouvrirMur();
      return;
    }
    if (s.etape === 'premium' && s.pause) { this.ouvrirMur(); return; }
    if (s.etape === 'visite') {
      if (DETRESSE.test(q)) this.setState({ hors: 'crise', q_hors: q, q: '' });
      else if (SALUT.test(q)) this.setState({ hors: 'bonjour', q_hors: q, q: '' });
      else this.ouvrirInvit();
      return;
    }
    if (s.etape === 'retour') {
      this.setState({ etape: 'reponse', q6: q, q: '', pense: true });
      this.plusTard(() => this.setState({ pense: false }), 1900);
      return;
    }
    if (s.etape === 'derniere') this.setState({ etape: 'epuise', q5: q, q: '' });
    else if (s.etape === 'epuise') {
      if (DETRESSE.test(q)) this.setState({ hors: 'crise', q_hors: q, q: '' });
      else if (SALUT.test(q)) this.setState({ hors: 'bonjour', q_hors: q, q: '' });
      else this.ouvrirMur();
    } else if (s.etape === 'premium') {
      this.setState({ etape: 'reponse', q6: q, q: '', pense: true });
      this.plusTard(() => this.setState({ pense: false }), 1900);
    }
  }
  voirOffres() {
    this.setState((s) => ({ avant: s.etape, vue: 'choix', mur_ouvert: false }));
    this.avancer('bienvenue');
  }
  renderVals() {
    const s = this.state;
    const v = { etape: s.etape, phase: s.phase, date: s.date, prenom: s.prenom, erreur: s.erreur, sortie: s.sortie ? 'oui' : 'non', rafale: s.rafale, rappels: s.rappels };
    v.numero = String({ courriel: 1, code: 1, naissance: 1, classe: 2, filiere: 3, prenom: 4, refus: 1 }[s.etape] || 5);
    for (const e of ['naissance', 'classe', 'filiere', 'prenom', 'bienvenue', 'refus', 'paiement', 'mineur', 'merci', 'envoye', 'lettre', 'parent', 'parent_ok', 'parent_non', 'derniere', 'epuise', 'premium', 'reponse', 'courriel', 'code', 'accueil', 'activation', 'deja', 'lien_perime', 'lien_utilise', 'parent_resil', 'parent_resil_ok']) v['est_' + e] = s.etape === e;
    v.avec_conv = !!s.partir || ['derniere', 'epuise', 'premium', 'reponse', 'visite', 'retour', 'accueil'].includes(s.etape);
    v.hors_accueil = s.etape !== 'accueil';
    v.salut_acc = s.prenom.trim() ? 'Bonjour ' + s.prenom.trim() + '.' : 'Bonjour.';
    v.mur_titre = s.pause ? 'Vous avez beaucoup demandé à Claire aujourd&#39;hui'.replace('&#39;', "'") : 'Vous avez épuisé votre nombre de questions';
    v.mur_txt = s.pause ? 'Vos questions reprennent à minuit. Ce que vous avez écrit reste dans la barre.' : "Vos 5 questions gratuites reviennent samedi. Pour continuer dès maintenant, changez d'offre."; /* atelier, sans serveur : texte de Matteo 16250 ; le réel le dit avec ses nombres (Mur.tsx, phraseRetour) */
    v.mur_offres = !s.pause; v.mur_pause = !!s.pause;
    v.invit_titre = s.inv_session ? 'Reconnectez-vous' : 'Inscrivez-vous';
    v.invit_txt = s.inv_session ? 'Votre session a expiré. Ce que vous avez écrit reste dans la barre.' : 'Pour continuer de discuter avec Claire, vous devez créer un compte.';
    v.invit_action = s.inv_session ? 'Recevoir un code' : 'Créez votre compte gratuitement';
    v.invit_cnx = !s.inv_session;
    v.pa_wallets = !s.pa_etat; v.pa_champs = !s.pa_etat || s.pa_etat === 'sans'; if (s.pa_etat === 'sans') v.pa_wallets = false;
    v.pa_charge = s.pa_etat === 'charge'; v.pa_echec = s.pa_etat === 'echec';
    v.pa_reessayer = () => this.setState({ pa_etat: 'charge' });
    v.code_etat_on = !!s.code_etat; v.code_saisie = !s.code_etat;
    v.titre_code = { expire: 'Ce code a expiré', essais: "Trop d'essais", limite: 'Patientez un instant' }[s.code_etat] || 'Vous avez reçu votre code par mail';
    v.code_msg = { expire: 'Recevez-en un nouveau : il arrive en quelques secondes.', essais: 'Pour protéger votre compte, ce code ne marche plus. Recevez-en un nouveau.', limite: 'Vous avez demandé plusieurs codes. Réessayez dans quelques minutes, et regardez aussi vos indésirables.' }[s.code_etat] || '';
    v.code_renvoi = s.code_etat === 'expire' || s.code_etat === 'essais';
    v.renvoi_s = s.renvoi ?? 24; v.renvoi_attente = v.renvoi_s > 0; v.renvoi_pret = !v.renvoi_attente;
    v.renvoyer = () => this.renvoyerCode();
    v.code_nouveau = () => (this.props.reel ? this.renvoyerCode() : this.setState({ code_etat: '', code: '', code_phase: 'type' }));
    /* Annuler, chez le parent (pièce A, décision de Matteo 14859) : Premium s'annule toujours (choix pendant le délai, résiliation après) ;
       un pack seulement pendant le délai, puisqu'il n'y a rien à résilier. Le lien mène hors de la scène (ParcoursRoute, `?action=annuler`). */
    const remboursable = !!this.props.reel?.retractationParent?.possible;
    v.parent_peut_annuler = s.offre === 'pack' ? remboursable : !!this.props.reel?.jeton;
    v.txt_parent_annuler = s.offre === 'pack' ? "Annuler l'achat" : "Annuler l'abonnement";
    v.lien_annuler = this.props.reel?.jeton ? '/parent/' + encodeURIComponent(this.props.reel.jeton) + '?action=annuler' : '#';
    v.vers_parent_ok = () => {
      const reel = this.props.reel;
      if (!reel?.resilierParent) { this.avancer('parent_resil_ok'); return; }
      reel.resilierParent().then((r) => { if (r.ok) this.avancer('parent_resil_ok'); });
    };
    v.partir = s.partir ? 'oui' : 'non';
    v.est_derniere = !!s.partir || s.etape === 'derniere' || s.etape === 'retour' || (s.etape === 'visite' && !s.hors);
    v.est_avec_q5 = (s.etape === 'epuise' && !s.hors) || s.etape === 'premium';
    v.est_crise = ['epuise', 'visite'].includes(s.etape) && s.hors === 'crise';
    v.est_bonjour = ['epuise', 'visite'].includes(s.etape) && s.hors === 'bonjour';
    v.txt_bonjour = s.etape === 'visite' ? 'Bonjour. Pour continuer avec Claire, créez un compte gratuit.' : "Bonjour. Je reste là : tes prochaines questions d'orientation reviennent samedi matin.";
    v.avec_ligne = !!s.partir || (s.etape === 'visite' && !s.hors);
    v.est_sans = !!s.sans_compte; v.est_avec = !s.sans_compte;
    v.nom_nav = s.prenom.trim() || 'Vous'; v.init_nav = (s.prenom.trim() || 'V')[0].toUpperCase();
    v.invit_ouverte = s.invit ? 'oui' : 'non';
    v.ouvre_invit = () => this.ouvrirInvit();
    v.ferme_invit = () => this.fermerInvit();
    v.touche_invit = (e) => { if (e.key === 'Escape') this.fermerInvit(); };
    v.fond_invit = (e) => { if (e.target === e.currentTarget) this.fermerInvit(); };
    v.vers_creer = () => this.versCourriel(s.inv_session ? 'connecter' : 'inscrire');
    v.vers_cnx = () => this.versCourriel('connecter');
    v.titre_courriel = s.mode === 'connecter' ? 'Content de vous revoir' : 'Créez votre compte';
    v.courriel = s.courriel; v.erreur_courriel = s.erreur_courriel;
    v.saisie_courriel = (e) => this.setState({ courriel: e.target.value, erreur_courriel: '' });
    v.touche_courriel = (e) => { if (e.key === 'Enter') { e.preventDefault(); this.envoyerCode(); } };
    v.envoyer_code = () => this.envoyerCode();
    v.code = s.code; v.code_phase = s.code_phase;
    v.saisie_code = (e) => this.saisieCode(e.target.value);
    for (let i = 0; i < 6; i++) v['c' + i] = s.code[i] || '';
    v.code_pos = String(Math.min(s.code.length, 5));
    v.code_refuse = s.code_phase === 'no'; v.code_attente = s.code_phase === 'type' || s.code_phase === 'check';
    /* Décision 16 (ordre 2026-11-07-1603) : dans le réel, jamais l'adresse de l'atelier. Le champ est vide si l'étape du code est rechargée :
       l'adresse du compte si le serveur la donne, sinon des mots. L'atelier (sans `reel`) garde son exemple, que lisent ses états de référence. */
    v.courriel_aff = s.courriel.trim() || (this.props.reel ? (this.props.reel.moi?.email || 'votre adresse e-mail') : 'lea@exemple.fr');
    v.changer_adresse = () => this.avancer('courriel');
    v.pick_retour = () => { this.redresser(); if (this.props.reel) { this.props.reel.sortir(this.props.reel.retour); return; } this.setState({ sans_compte: false, invit: false }); this.avancer('retour'); };
    v.q_hors = s.q_hors;
    v.conv_scene = v.avec_conv ? 'oui' : 'non';
    v.en_mur = s.ctx === 'mur'; v.en_visite = s.ctx === 'visite'; v.hors_mur = s.ctx !== 'mur' && s.ctx !== 'visite';
    v.etat_inscrire = s.sans_compte === true;
    const dans_conv = ['premium', 'reponse', 'retour'].includes(s.etape);
    v.etat_offres = !s.sans_compte && (['derniere', 'epuise'].includes(s.etape) || (dans_conv && !s.offre));
    v.etat_premium = !s.sans_compte && dans_conv && s.offre === 'mois';
    v.voir_compte = () => {};
    v.voir_invit = () => this.ouvrirInvit();
    v.titre_conv = { courriel: "Coût d'une année de licence", derniere: "Coût d'une année de licence", visite: s.hors ? 'Conversation' : "Coût d'une année de licence", retour: "Coût d'une année de licence", epuise: s.hors === 'crise' ? 'Conversation' : 'Aides au logement à Toulouse', premium: 'Aides au logement à Toulouse' }[s.etape] || 'Demander une bourse Crous';
    v.q = s.q; v.q5 = s.q5; v.q6 = s.q6;
    v.mur_ouvert = s.mur_ouvert ? 'oui' : 'non';
    v.q_vide = 'Posez une autre question à Claire';
    v.q_vide_t = 'Posez une autre question';
    v.saisie_q = (e) => this.setState({ q: e.target.value });
    v.touche_q = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.envoyerQuestion(); } };
    v.envoyer_q = () => this.envoyerQuestion();
    v.voir_offres = () => this.voirOffres();
    v.fermer_mur = (e) => { e.stopPropagation(); this.fermerMur(); };
    v.touche_mur = (e) => { if (e.key === 'Escape') this.fermerMur(); };
    v.pick_attendre = () => { this.redresser(); if (this.props.reel) { this.props.reel.sortir(this.props.reel.retour); return; } this.avancer('epuise'); };
    /* sa question écrite l'attend dans la barre */
    v.voir_reponse = () => { if (this.props.reel) { this.props.reel.sortir(this.props.reel.retour); return; } this.setState((st) => ({ q: st.q || QUESTION_6 })); this.avancer('premium'); };
    v.pense = s.pense; v.repondu = !s.pense;
    v.avec_pas = ['naissance', 'classe', 'filiere', 'prenom'].includes(s.etape);
    v.avec_retour = ['classe', 'filiere', 'prenom', 'mineur', 'paiement', 'courriel', 'code'].includes(s.etape) || (s.etape === 'bienvenue' && s.ctx === 'mur');
    for (let i = 0; i < 8; i++) { v['d' + i] = s.date[i] || ''; v['n' + i] = !s.date[i]; }
    v.pos = String(Math.min(s.date.length, 7));
    const opt = (cle, liste, suite) => liste.map((nom) => ({ nom, on: s[cle] === nom ? 'oui' : 'non', pick: () => this.choisir(cle, nom, suite) }));
    v.lycee = opt('classe', ['Seconde', 'Première', 'Terminale'], 'filiere');
    v.apres = opt('classe', ['BTS', 'BUT', 'Prépa', 'Licence 1', 'Licence 2', 'Licence 3', 'Master 1', 'Master 2', 'Autre'], 'filiere');
    const lyc = ['Seconde', 'Première', 'Terminale'].includes(s.classe);
    v.titre_filiere = lyc ? 'Quelle voie ?' : 'Dans quel domaine ?';
    const voies = s.classe === 'Seconde' ? ['Générale et technologique', 'Professionnelle'] : ['Générale', 'Technologique', 'Professionnelle'];
    const domaines = ['Sciences et techno', 'Santé', 'Droit', 'Économie, gestion', 'Lettres, langues', 'Sciences humaines', 'Arts', 'Autre'];
    v.voies = opt('voie', lyc ? voies : [], 'prenom');
    v.domaines = opt('voie', lyc ? [] : domaines, 'prenom');
    /* les trois directions de la classe et de la voie (page 18) : des gestes nommés, car chaque choix a son propre dessin */
    const classes = ['Seconde', 'Première', 'Terminale', 'BTS', 'BUT', 'Prépa', 'Licence 1', 'Licence 2', 'Licence 3', 'Master 1', 'Master 2', 'Autre'];
    classes.forEach((nom, i) => { v['cl' + i] = () => this.choisir('classe', nom, 'filiere'); v['clo' + i] = s.classe === nom ? 'oui' : 'non'; });
    const liste_v = voies;
    for (let i = 0; i < 3; i++) { v['vn' + i] = liste_v[i] || ''; v['vx' + i] = lyc && !!liste_v[i]; v['vo' + i] = s.voie === liste_v[i] ? 'oui' : 'non'; v['vp' + i] = () => this.choisir('voie', liste_v[i], 'prenom'); }
    domaines.forEach((nom, i) => { v['dp' + i] = () => this.choisir('voie', nom, 'prenom'); v['do' + i] = s.voie === nom ? 'oui' : 'non'; });
    v.est_lyc = lyc; v.est_sup = !lyc;
    v.se_cl = String(classes.indexOf(s.classe));
    v.se_vo = String(liste_v.indexOf(s.voie));
    v.se_do = String(domaines.indexOf(s.voie));
    v.saisie = (e) => this.saisieDate(e.target.value);
    v.nom = (e) => this.setState({ prenom: e.target.value.slice(0, 40) });
    v.bascule = (e) => this.setState({ rappels: e.target.checked });
    v.retour = () => this.retourEtape();
    v.fin = () => {
      const reel = this.props.reel;
      if (reel) {
        /* `fini` clôt l'onboarding (contrat, section 7) : les offres n'arrivent qu'une fois le serveur à jour, sinon sa garde renverrait ici. */
        reel.api.modifierProfil({ prenom: this.state.prenom.trim(), notifications: this.state.rappels, fini: true }).then(() => this.avancer('bienvenue'));
        return;
      }
      this.avancer('bienvenue');
    };
    /* Le compte a été supprimé au refus (contrat, section 7) : il n'y a plus de date à ressaisir. Écart noté, reco de l'étude v2, section 4. */
    v.compris = () => (this.props.reel ? this.props.reel.sortir('/') : this.setState({ etape: 'naissance', date: '', phase: 'type' }));
    /* Parcoursup à tout le lycée, Mon Master à tout le supérieur ; le pack vaut pour la campagne en cours, quelle que soit la classe (Matteo 14210) */
    /* la carte suit la souris : écrit directement sur l'élément, sans passer par l'état, pour ne pas redessiner toute la scène à chaque mouvement */
    v.penche = (e) => {
      const a = e.target.closest('.of-esc');
      if (!a || !window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
      const r = a.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      a.style.transform = 'perspective(1100px) translateY(-10px) rotateX(' + (-y * 5).toFixed(2) + 'deg) rotateY(' + (x * 6).toFixed(2) + 'deg)';
    };
    v.repos = (e) => { const a = e.target.closest('.of-esc'); if (a) a.style.transform = ''; };
    /* un clic sur la carte fait souffler le vent dans sa forêt (14222) ; un clic sur un bouton a déjà sa propre rafale, celle du changement d'étape */
    v.souffle = (e) => {
      const a = e.target.closest('.of-esc');
      if (!a) return;
      const l = a.dataset.souffle === 'a' ? 'b' : 'a';
      a.dataset.souffle = l;
      this.plusTard(() => { if (a.dataset.souffle === l) delete a.dataset.souffle; }, 1700);
      if (!e.target.closest('button, a')) this.setState((s) => ({ rafale: s.rafale === 'a' ? 'b' : 'a' }));
    };
    v.fin_scene = s.fin ? 'oui' : 'non'; v.sceau = s.sceau;
    v.vue = s.vue; v.quitte = s.quitte ? 'oui' : 'non'; v.choix = s.offre === 'pack' ? 'pack' : 'mois';
    v.avec_cartes = ['bienvenue', 'mineur', 'paiement', 'parent'].includes(s.etape);
    const prenom = s.prenom.trim();
    /* Le pack de la classe : la règle par classe (regle-classe.ts, ordre 2026-12-02-0910, C8), plus une liste recopiée. Même partage
       qu'avant : Pack Parcoursup au lycée, Pack Mon Master à toute autre classe (C5, option B, Matteo 16267). */
    const sup = packParcoursup(s.classe);
    v.avec_parcoursup = sup;
    v.etat_sup = !s.sans_compte && dans_conv && s.offre === 'pack' && sup;
    v.etat_mas = !s.sans_compte && dans_conv && s.offre === 'pack' && !sup;
    /* Pas de date 2027 pour Mon Master (étude v2, 8.1) : la carte ne promet pas « jusqu'au [date] », et le serveur refuse la vente. Premier sacrifice du plan. */
    v.avec_master = !sup && (!this.props.reel || !!this.props.reel.offres?.fin?.pack_monmaster);
    v.pick_mois = () => this.choisirOffre('mois');
    v.pick_pack = () => this.choisirOffre('pack');
    /* Ordinateur (V3, Matteo, ordre 2026-11-06-1826, b, demande 3 ; décision 9) : Mon Master à toute classe hors lycée, sans exception. Sans prix
       ni date de fin lus au serveur, la carte s'affiche quand même, dit ce qui manque, et ne mène pas au paiement : le serveur refuserait la vente
       (PACK_INDISPONIBLE, routes-paiement.ts). Aucun prix, produit ou identifiant n'est écrit ici. */
    if (this.props.version === 3 && !sup) {
      const of_ = this.props.reel?.offres;
      const enVente = !!of_?.fin?.pack_monmaster && !!of_?.prix?.pack_monmaster;
      v.avec_master = true;
      if (!enVente) {
        /* Ni prix ni date à trou, dans aucun état (ordre 2026-12-02-0910 ; Matteo 16290 relayé par Jarvis) : la carte garde son titre et
           cette note ; la phrase de la date part (scènes), le prix reste vide (plus bas). Le prix et la fin sont fixés depuis le 02/12
           (Matteo 16250) : la note ne dit plus qu'ils ne le sont pas. */
        v.master_manque = "Pas encore en vente.";
        v.pick_pack = () => {};
      }
    }
    /* Fin du Pack Mon Master : celle que sert le serveur (campagnes, migration 0016 : 30 août 2027), plus « [date] » à l'écran réel (ordre
       2026-12-02-0910, point 1 ; « jusqu'au [date] » en clair au test du 01/12). Sans serveur (atelier), la marque de l'atelier. */
    const fin_mm = this.props.reel?.offres?.fin?.pack_monmaster;
    const date_mm = fin_mm ? new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }).format(new Date(fin_mm)) : '[date]';
    const mois = s.offre !== 'pack', date_pack = sup ? '9 septembre 2027' : date_mm;
    v.est_pack = !mois;
    v.couleur_offre = mois ? 'mois' : (sup ? 'sup' : 'mas');
    v.offre_nom = mois ? 'Premium' : (sup ? 'Pack Parcoursup' : 'Pack Mon Master');
    v.offre_prix = mois ? '[Prix] par mois' : '[Prix]';
    v.offre_grand = mois ? 'AUCUNE' : '24h/24';
    v.offre_legende = mois ? 'limite de questions par semaine' : 'Claire disponible à tout moment';
    v.offre_phrase = mois ? 'Sans engagement.' : "Jusqu'au " + date_pack + '.';
    v.payer_txt = 'Payer [Prix]';
    v.conditions = mois ? 'Renouvelé chaque mois, résiliable à tout moment.' : "Paiement unique, sans renouvellement. Accès jusqu'au " + date_pack + '.';
    v.fin_txt = mois ? 'Premium est actif. Votre reçu arrive par e-mail.' : "Votre pack est actif jusqu'au " + date_pack + '. Votre reçu arrive par e-mail.';
    v.salut_merci = prenom ? "C'est bon, " + prenom + '.' : "C'est bon.";
    v.nom_eleve = s.prenom.trim() || 'Votre enfant';
    v.nom_min = s.prenom.trim() || 'votre enfant';
    /* élève et parent peuvent résilier (Matteo 14242, décision 2) ; un pack ne se résilie pas */
    v.parent_ok_txt = v.offre_nom + ' est actif pour ' + v.nom_min + (mois ? '. Votre reçu arrive par e-mail, avec un lien pour résilier à tout moment.' : '. Votre reçu arrive par e-mail.');
    v.titre_parent = "L'offre de " + v.nom_min;
    v.mail = s.mail; v.erreur_mail = s.erreur_mail; v.accord = s.accord; v.consent = s.consent; v.alerte = s.alerte; v.pay = s.pay;
    v.bascule_consent = (e) => { this.props.paiement?.permettrePortefeuilles(e.target.checked && this.state.case_demarrage && !this.state.case_attente); this.setState({ consent: e.target.checked, alerte: 'non', message: '' }); };
    /* La case au paiement (pièce B) : écrite au serveur avant tout paiement ; tant qu'il n'a pas répondu, ni Payer ni portefeuille. Refusée : décochée, et l'écran le dit. */
    v.case_demarrage = s.case_demarrage; v.alerte_case = s.alerte_case;
    const pourParent = s.etape === 'parent';
    /* « J'accepte les conditions de vente » : « conditions de vente » est un lien vers la page (pièce D), posé par le générateur ; la suite ici. */
    v.txt_case_suite = ' et je veux que ' + (pourParent ? (mois ? "l'abonnement" : "l'accès") : (mois ? 'mon abonnement' : 'mon accès')) + ' prenne effet dès maintenant.';
    v.bascule_demarrage = (e) => {
      const oui = e.target.checked;
      const autres = !pourParent || this.state.consent;
      this.props.paiement?.permettrePortefeuilles(false);
      /* Page d'essai, sans serveur : la case suffit. */
      if (!this.props.reel) { this.setState({ case_demarrage: oui, alerte_case: 'non', message: '' }); this.props.paiement?.permettrePortefeuilles(oui && autres); return; }
      const noter = this.props.reel.noterDemarrage;
      /* La session de paiement n'est pas encore là : rien à quoi rattacher la case, elle ne se coche pas. */
      if (!noter) { this.setState({ case_demarrage: false, message: 'Le paiement se prépare. Cochez la case dans un instant.' }); return; }
      this.setState({ case_demarrage: oui, case_attente: true, alerte_case: 'non', message: '' });
      noter(oui).then((r) => {
        if (r.ok) { this.setState({ case_attente: false }); this.props.paiement?.permettrePortefeuilles(oui && (!pourParent || this.state.consent)); return; }
        this.setState({ case_demarrage: false, case_attente: false, message: "Votre choix ne s'est pas enregistré. Cochez la case à nouveau." });
      });
    };
    v.marque = s.marque; v.e_num = s.err_num ? 'oui' : 'non'; v.e_exp = s.err_exp ? 'oui' : 'non'; v.e_cvc = s.err_cvc ? 'oui' : 'non';
    v.message = s.err_num || s.err_exp || s.err_cvc || s.message;
    v.cvc_ex = s.marque === 'amex' ? '1234' : '123';
    v.s_num = (e) => this.saisieNum(e); v.s_exp = (e) => this.saisieExp(e); v.s_cvc = (e) => this.saisieCvc(e);
    v.b_num = () => { const d = this.carte.num.d; if (d && d.length < this.tailleNum(d)) this.poser({ err_num: 'Le numéro de carte est incomplet.' }); };
    v.b_exp = () => { const d = this.carte.exp.d; if (d && d.length < 4) this.poser({ err_exp: "La date d'expiration est incomplète." }); };
    v.b_cvc = () => { const d = this.carte.cvc.d; if (d && d.length < (this.state.marque === 'amex' ? 4 : 3)) this.poser({ err_cvc: 'Le code de sécurité est incomplet.' }); };
    v.touche = (e) => {
      this.derniere = e.key;
      if (e.key !== 'Enter') return;
      e.preventDefault();
      if (this.state.etape === 'parent') this.payer('parent_ok', true); else this.payer('merci', false);
    };
    v.en_banque = s.pay === 'banque';
    v.banque_oui = () => { this.setState({ pay: 'cours' }); this.conclure(this.suite); };
    v.banque_non = () => this.setState({ pay: 'idle', message: "Paiement annulé : votre banque ne l'a pas confirmé." });
    v.bascule_accord = (e) => this.setState({ accord: e.target.checked });
    v.saisie_mail = (e) => this.setState({ mail: e.target.value, erreur_mail: '' });
    v.envoyer = () => this.envoyerLien();
    v.classe_accord = s.accord ? '' : 'pa-off';
    v.avec_accord = () => {
      if (!this.state.accord) return;
      this.props.reel?.choisir?.({ offre: this.state.offre, accord: true });
      this.avancer('paiement');
    };
    v.payer = () => this.payer('merci', false);
    v.payer_w = () => this.payerPortefeuille('merci', false);
    v.payer_parent = () => this.payer('parent_ok', true);
    v.payer_parent_w = () => this.payerPortefeuille('parent_ok', true);
    v.voir_lettre = () => this.avancer('lettre');
    v.voir_offre = () => { this.setState({ pay: 'idle', consent: false, case_demarrage: false }); this.props.paiement?.permettrePortefeuilles(false); this.avancer('parent'); };
    v.non_merci = () => { this.props.reel?.refuserLien?.(); this.avancer('parent_non'); };
    /* Sous « Rester en gratuit » (ordre 2026-12-02-0910, point 4 ; Matteo 16250 : « 5 nouvelles questions samedi ») : nombre et jour
       du serveur (moi.quota_semaine, moi.retour_le), comme la carte du mur (Mur.tsx, phraseRetour) ; l'atelier, sans serveur, garde le texte de Matteo. */
    const moi_ = this.props.reel?.moi;
    const jour_retour = moi_?.retour_le ? new Intl.DateTimeFormat('fr-FR', { weekday: 'long', timeZone: 'Europe/Paris' }).format(new Date(moi_.retour_le)) : null;
    /* B816 (02/12) : un compte qui n'est pas en gratuit (Premium, pack) n'a pas de retour de questions (retour_le nul par conception,
       CONTRACT.md section 6) : pas de ligne, plutôt que « 5 nouvelles questions bientôt ». « bientôt » reste le repli d'un `moi` gratuit sans date. */
    v.txt_rester_sous = !this.props.reel ? '5 nouvelles questions samedi' : moi_ && moi_.connecte && moi_.offre !== 'gratuit' ? '' : (moi_?.quota_semaine ? moi_.quota_semaine + ' nouvelles questions' : 'De nouvelles questions') + (jour_retour ? ' ' + jour_retour : ' bientôt');
    v.salut = s.ctx === 'mur' ? 'Continuer maintenant' : s.ctx === 'compte' ? 'Votre abonnement' : prenom ? 'Bienvenue, ' + prenom + '.' : 'Bienvenue.';
    v.sous_titre = 'Choisissez votre abonnement :';
    v.sous_titre_t = v.sous_titre;
    v.txt_envoye = 'Nous avons écrit à ' + s.mail + (s.ctx === 'mur' ? '. En attendant, vos questions reviennent samedi matin.' : '. En attendant, vos 5 questions de la semaine sont prêtes.');
    /* tailles réelles (D14 A) et sortie vers la conversation : hors de l'atelier */
    v.bas = this.props.bas;
    v.scene = this.props.scene;
    v.lien_conversation = this.props.reel?.retour ?? '/';
    /* Montants et dates du serveur ; sans lui, les marques de l'atelier. */
    const of = this.props.reel?.offres;
    v.prix_mois = of?.prix?.mois ? of.prix.mois + ' par mois' : '[Prix] par mois';
    v.prix_parcoursup = of?.prix?.pack_parcoursup ?? '[Prix]';
    /* Réel sans prix servi : rien plutôt que « [Prix] » (même ordre) ; l'atelier garde sa marque. */
    v.prix_monmaster = of?.prix?.pack_monmaster ?? (this.props.reel ? '' : '[Prix]');
    if (this.props.reel) {
      v.offre_prix = mois ? v.prix_mois : sup ? v.prix_parcoursup : v.prix_monmaster;
      v.prix_du = mois ? (of?.prix?.mois ?? '[Prix]') : sup ? v.prix_parcoursup : v.prix_monmaster;
      v.payer_txt = 'Payer ' + v.prix_du;
      /* « bientôt » tant que le réglage du serveur n'est pas posé, et pour une classe sans rappel : Mon Master n'a aucune date, la carte ne promet rien de vide. Le texte sans « bientôt » est celui de l'atelier. */
      v.rappels_txt = of?.rappels && rappelsPourClasse(s.classe) ? 'Les rappels de vos dates importantes par e-mail' : 'Les rappels de vos dates par e-mail : bientôt';
      /* Le mois payé n'est pas connu de la page du parent : une phrase vraie plutôt qu'une marque (recette du 05/11). */
      v.txt_parent_garde = " garde Premium jusqu'à la fin du mois payé. Rien ne sera plus débité. Ensuite, retour au gratuit sans rien perdre.";
      v.txt_parent_fait = " garde l'accès jusqu'à la fin du mois payé. Vous allez recevoir une confirmation par e-mail.";
      if (of?.fin?.pack_monmaster) v.date_monmaster = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }).format(new Date(of.fin.pack_monmaster));
    } else { v.prix_du = '[Prix]'; v.rappels_txt = 'Les rappels de vos dates importantes par e-mail'; }
    v.stripe = this.props.paiement?.emplacements;
    v.stripe_charge = !!this.props.paiement && !this.props.paiement.pret && s.pa_etat !== 'echec';
    v.wallets_vide = this.props.paiement?.sansPortefeuille ? 'oui' : 'non';
    v.ecran = s.etape;
    return v;
  }
  render() {
    const Scene = this.props.Scene;
    const v = this.renderVals();
    /* Téléphone en V3 (ordre 2026-11-07-2016, chantier B3) : SceneTel.gen.tsx est généré et ne lit pas master_manque (la note
       « Pas encore en vente » de la carte Mon Master, écrite à la main dans SceneOrdi.gen.tsx à l'ordinateur). La note passe
       par une variable CSS sur une enveloppe sans boîte (display: contents), lue par v3-compte.css ; l'enveloppe est
       toujours là au téléphone en V3, pour que la scène ne se remonte pas quand la classe change. L'ordinateur et la scène
       de 768 à 1279 px (version absente) rendent le même DOM qu'avant. Le côté se lit sur la forêt passée par Parcours.tsx
       (<Foret cote>) : la scène y est chargée par next/dynamic, son identité ne se compare pas. */
    if (this.props.version === 3 && this.props.foret?.props?.cote === "tel")
      return (
        <div data-v3-offres="tel" data-master-manque={v.master_manque ? "oui" : undefined} style={{ display: "contents", "--v3-master-manque": v.master_manque ? JSON.stringify(v.master_manque) : undefined }}>
          <Scene v={v} foret={this.props.foret} />
        </div>
      );
    return <Scene v={v} foret={this.props.foret} />;
  }
}
