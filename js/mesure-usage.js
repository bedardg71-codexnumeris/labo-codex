/* ===================================
   LE COMPTEUR DE PAGES (1.278, 16 déc. 2026)
   Cadrage : plans de travail/CADRAGE-2026-12-16-mesure-usage-plausible.md

   CE QUI PART, ET RIEN D'AUTRE : le nom d'une page de l'application (une adresse inventée,
   « /etendue/suivi/groupe ») ou le nom d'un geste (« Codex mis à jour »). Jamais un nom, jamais
   un texte saisi, jamais un identifiant, jamais ce que la page contient. Tout ce qui peut partir
   est écrit dans ce fichier, dans quatre listes FERMÉES : PAGES, FENETRES, GESTES, PARCOURS. Un écran,
   une fenêtre ou un geste qui n'y est pas ne part pas.

   OÙ ÇA VA : à `/lc/e`, à la même origine (la CSP ne change pas). `netlify.toml` relaie cette
   adresse vers l'API d'événements de Plausible. Aucun script externe n'est chargé, aucun cookie
   n'est posé, rien n'est écrit sur l'appareil par ce compteur.

   QUAND RIEN NE PART :
   - ailleurs qu'à `app.luciole.education` (file://, localhost, aperçu de PR, ancienne adresse) :
     les bancs et le travail dans l'arbre n'envoient rien ;
   - quand la case « Éteindre le compteur » (Réglages › Préférences) est cochée. Elle vaut pour
     l'appareil et le navigateur (localStorage direct, comme `laboCodex.assistance`) ; elle ne
     voyage pas avec le codex ;
   - quand MESURE_ACTIVE est à false (l'interrupteur de sûreté : tout s'éteint d'un geste).

   La démonstration est comptée à part : ses pages commencent par `/demo`. Un geste porte
   l'adresse de la page où il est fait ; le filtre de page du tableau de bord sépare donc aussi
   les gestes. Le mode anonymisé ne change rien à ce qui part (aucun nom ne part, dans aucun mode).

   Verrouillé par `tests/unit/mesure-usage-2026-12-16.test.js` et par la sentinelle
   `tests/unit/sentinelle-mesure-usage-listes-fermees.test.js`.
   =================================== */

(function () {
    'use strict';

    const MESURE_ACTIVE = true;                       // false éteint tout
    const HOTE_MESURE = 'app.luciole.education';      // le site déclaré dans Plausible, et la seule adresse qui envoie
    const RELAIS = '/lc/e';                           // netlify.toml : réécriture 200 vers plausible.io/api/event
    const CLE_ETEINT = 'laboCodex.compteurEteint';    // 'true' : cet appareil n'envoie rien

    /* ------------------------------ Les trois listes fermées ------------------------------ */

    /**
     * Les 26 gestes : les 24 validés par Grégoire le 16 déc. 2026 (6 h 06), et les deux des démarches (31 déc. 2026, 9 h 18).
     * Les mêmes noms, au caractère près, que les objectifs déclarés dans Plausible.
     */
    const GESTES = Object.freeze([
        'Assistance ouverte', 'Parcours lancé', 'Parcours terminé', 'Guide pédagogique ouvert', 'Nouvelles ouvertes', 'Signalement envoyé',
        'Production créée', 'Grille créée', 'Pratique configurée', 'Matériel apporté', 'Copies importées',
        'Évaluation enregistrée', 'Évaluation verrouillée', 'Copie annotée', 'Rétroaction exportée en PDF',
        'Présences saisies', 'Observation notée', 'Intervention ajoutée', 'Rencontre de service notée',
        'Codex mis à jour', 'Codex ouvert', 'Synthèse CSV exportée', 'Ressource partagée', 'Partage importé',
        'Démarche ouverte', 'Démarche ajoutée'
    ]);

    /** Les parcours assistés (leur `ID` dans js/parcours-*.js). Un parcours neuf s'inscrit ici, sinon il n'est pas compté. */
    const PARCOURS = Object.freeze([
        'decouvrir', 'classe', 'monter', 'recevoir', 'evaluer', 'commentaires', 'donnees', 'lire-ta-classe', 'cibles', 'pratique', 'orthopedagogie', 'niveau-suivant'
    ]);

    /**
     * Les pages : ce que `ecranAffiche()` (js/rapport-bug.js) dit de l'écran, et l'adresse inventée qui part.
     * Clé : la vue, puis les mots de code de l'écran. Les adresses suivent les mots des onglets, pour se lire au
     * tableau de bord. Le formulaire ouvert dans un dossier du service reste hors adresse.
     */
    const PAGES = Object.freeze({
        'etendue|accueil': '/etendue/accueil',
        'etendue|calendrier|calendrier-trimestre': '/etendue/cadre/trimestre',
        'etendue|calendrier|calendrier-vue': '/etendue/cadre/calendrier',
        'etendue|conception|conception-materiel': '/etendue/conception/mon-materiel',
        'etendue|conception|conception-carte': '/etendue/conception/alignement',
        'etendue|conception|conception-productions': '/etendue/conception/productions',
        'etendue|conception|conception-grille-criteres': '/etendue/conception/grilles',
        'etendue|conception|conception-echelle-performance': '/etendue/conception/echelles',
        'etendue|conception|conception-retroactions': '/etendue/conception/cartouches',
        'etendue|conception|conception-pratiques-notation': '/etendue/conception/pratiques',
        'etendue|conception|conception-skills-ia': '/etendue/conception/skills-ia',   // 22 déc. 2026 : la bibliothèque IA (1.284)
        'etendue|evaluations|evaluations-importer': '/etendue/evaluation/preparer',
        'etendue|evaluations|evaluations-liste': '/etendue/evaluation/liste',
        'etendue|evaluations|evaluations-tableau': '/etendue/evaluation/tableau-de-notation',
        'etendue|evaluations|evaluations-annoter': '/etendue/evaluation/annoter',
        'etendue|evaluations|evaluations-exporter': '/etendue/evaluation/exporter',
        'etendue|evaluations|evaluations-rythme': '/etendue/evaluation/rythme',   // 23 déc. 2026 : venue de Labo (avant : /etendue/labo/rythme)
        'etendue|suivi|suivi-groupe': '/etendue/suivi/groupe',
        'etendue|suivi|suivi-liste': '/etendue/suivi/etudiants',
        'etendue|suivi|suivi-saisie': '/etendue/suivi/presences',
        'etendue|suivi|suivi-profil': '/etendue/suivi/profils',
        'etendue|suivi|suivi-interventions': '/etendue/suivi/interventions',
        'etendue|suivi|suivi-rencontres': '/etendue/suivi/services-d-aide',
        // 1.288, lot D (23 déc. 2026) : venue de Labo (avant : /etendue/labo/observation). La série recommence sous ce nom.
        'etendue|suivi|suivi-depistage': '/etendue/suivi/depistage',
        // « Cheminement », venu de Labo le 1er janv. 2027 : l'adresse ne change pas, pour garder sa série.
        'etendue|suivi|suivi-longitudinal': '/etendue/labo/suivi-longitudinal',
        // 27 déc. 2026 : « Animation », onglet principal, un écran par outil. `/etendue/labo/animation` s'arrête (elle
        // comptait la page aux quatre outils depuis le 23 déc.) ; les quatre séries partent de zéro.
        'etendue|animation|animation-tableau-blanc': '/etendue/animation/tableau-blanc',
        'etendue|animation|animation-questions': '/etendue/animation/questions-flash',
        'etendue|animation|animation-tirage': '/etendue/animation/tirage-au-sort',
        'etendue|animation|animation-equipes': '/etendue/animation/equipes',
        'etendue|labo|labo-comparateur': '/etendue/labo/exploration',
        'etendue|labo|labo-etudes': '/etendue/labo/etudes',
        'etendue|labo|labo-bilan': '/etendue/labo/bilan',
        'etendue|aide|aide-commencer': '/etendue/aide/commencer',
        'etendue|aide|aide-cadre': '/etendue/aide/cadre',
        'etendue|aide|aide-conception': '/etendue/aide/conception',
        'etendue|aide|aide-evaluation': '/etendue/aide/evaluation',
        'etendue|aide|aide-suivi': '/etendue/aide/suivi',
        'etendue|aide|aide-labo': '/etendue/aide/labo',
        'etendue|aide|aide-codex-archives': '/etendue/aide/codex-et-archives',
        'etendue|aide|aide-reference': '/etendue/aide/reference',
        'etendue|reglages|reglages-preferences': '/etendue/reglages/preferences',
        'etendue|reglages|reglages-donnees': '/etendue/reglages/donnees',
        'etendue|reglages|reglages-a-propos': '/etendue/reglages/a-propos',
        'simple|classe': '/simple/classe',
        'simple|pratique': '/simple/pratique',
        'simple|resultats': '/simple/resultats',
        'simple|note': '/simple/note',
        // 31 déc. 2026 : les démarches de l'accueil qui ont leur propre écran (`section-demarche-…` d'index.html), une
        // adresse par démarche, quelle que soit l'étape. « Construire une note » garde ses quatre adresses `/simple/…`.
        'demarche|grille': '/demarche/construire-une-grille',
        'demarche|cartouche': '/demarche/construire-une-cartouche',
        'demarche|echelle': '/demarche/construire-une-echelle',
        'demarche|carte': '/demarche/planifier-un-cours',
        'demarche|production': '/demarche/preparer-une-production',
        'demarche|recevoir': '/demarche/recevoir-les-productions',
        'demarche|classe': '/demarche/mettre-ta-classe-en-place',
        'demarche|debuter': '/demarche/debuter-avec-luciole',
        'ortho|dossiers': '/ortho/dossiers',
        'ortho|un dossier': '/ortho/dossier',
        'ortho|processus': '/ortho/processus',
        'ortho|échelle': '/ortho/echelle',
        'ortho|interventions': '/ortho/interventions',
        'ortho|création du service': '/ortho/creation-du-service',
        'ortho|choix du service': '/ortho/choix-du-service',
        'ortho|aide': '/ortho/aide'
    });

    /**
     * Les fenêtres qui ne sont pas des onglets (23 déc. 2026, liste validée par Grégoire). `ecranAffiche()` ne les voit
     * pas : chacune s'annonce elle-même à son ouverture, par `fenetreOuverte('<nom>')`, et compte comme une page sous
     * `/fenetre/…`, à part des onglets. Une fenêtre neuve s'inscrit ici, sinon elle n'est pas comptée.
     * « Effacer Luciole » : les deux fenêtres de l'application seulement ; la page à part (`effacer.html`) ne charge
     * aucun script de l'application et n'est donc jamais comptée.
     */
    const FENETRES = Object.freeze({
        'bibliotheque-ia': '/fenetre/bibliotheque-ia',
        'photographier-une-production': '/fenetre/photographier-une-production',
        'envoyer-les-productions': '/fenetre/envoyer-les-productions',
        'releve-par-cible': '/fenetre/releve-par-cible',
        'importer-une-cartouche': '/fenetre/importer-une-cartouche',
        'effacer-luciole': '/fenetre/effacer-luciole'
    });

    const PAGE_INCONNUE = '/autre';   // l'adresse d'un geste fait avant qu'une page connue soit comptée

    /* ------------------------------ Les fonctions pures ------------------------------ */

    /**
     * L'adresse inventée d'un écran, ou '' s'il n'est pas dans la table (alors rien ne part).
     * @param {string} ecran - ce que rend `ecranAffiche()` : « vue étendue › suivi › suivi-groupe »
     * @returns {string}
     */
    function adresseDeLEcran(ecran) {
        const morceaux = String(ecran || '').split(' › ');
        const tete = morceaux[0];
        if (!tete) return '';
        let entree;
        // L'écran d'une démarche est une section à part, sans sous-section : « vue étendue › demarche-grille ».
        if (tete === 'vue étendue' && /^demarche-/.test(morceaux[1] || '')) entree = 'demarche|' + morceaux[1].slice('demarche-'.length);
        else if (tete === 'vue étendue') entree = ['etendue', morceaux[1], morceaux[2]].filter(Boolean).join('|');
        else if (tete === 'vue simple') entree = 'simple|' + (morceaux[1] || '');
        // La vue du service porte le nom de sa nature (« vue d’orthopédagogie », « vue du service ») ; son formulaire reste hors adresse.
        else if (/^vue d/.test(tete)) entree = 'ortho|' + (morceaux[1] || '');
        else return '';
        return Object.prototype.hasOwnProperty.call(PAGES, entree) ? PAGES[entree] : '';
    }

    /** L'adresse d'une fenêtre, ou '' si elle n'est pas dans la liste (alors rien ne part). */
    function adresseDeLaFenetre(nom) {
        return Object.prototype.hasOwnProperty.call(FENETRES, nom) ? FENETRES[nom] : '';
    }

    /** L'adresse d'un moment de parcours, ou '' (parcours ou moment hors liste). */
    function adresseDuParcours(id, moment) {
        if (PARCOURS.indexOf(id) === -1) return '';
        if (moment !== 'lance' && moment !== 'termine') return '';
        return '/parcours/' + id + '/' + moment;
    }

    function gesteConnu(nom) {
        return GESTES.indexOf(nom) !== -1;
    }

    /** Seule l'adresse déclarée envoie. */
    function hoteQuiEnvoie(hote) {
        return String(hote || '').toLowerCase() === HOTE_MESURE;
    }

    /**
     * Ce qui part, tel que l'API d'événements de Plausible le reçoit. Rien d'autre que ces trois champs.
     * @param {string} nom - « pageview » ou un geste de la liste
     * @param {string} page - une adresse inventée
     * @param {boolean} demo
     */
    function corpsDeLEnvoi(nom, page, demo) {
        return { name: nom, url: 'https://' + HOTE_MESURE + (demo ? '/demo' : '') + page, domain: HOTE_MESURE };
    }

    /* ------------------------------ L'état et l'envoi ------------------------------ */

    let pageCourante = '';            // la dernière page comptée (sans le préfixe de la démo)
    let dernierePageEnvoyee = '';     // avec le préfixe : la démo ouverte sur la même page compte une page neuve
    const dejaComptes = new Set();    // les gestes à ne compter qu'une fois par objet, le temps de la page (jamais envoyé)

    function compteurEteint() {
        try { return localStorage.getItem(CLE_ETEINT) === 'true'; } catch (e) { return false; }
    }

    function enDemo() {
        try { return typeof estEnModeDemo === 'function' && estEnModeDemo() === true; } catch (e) { return false; }
    }

    function peutEnvoyer() {
        if (!MESURE_ACTIVE) return false;
        if (typeof location === 'undefined' || !hoteQuiEnvoie(location.hostname)) return false;
        if (compteurEteint()) return false;
        return typeof fetch === 'function';
    }

    function envoyer(nom, page) {
        if (!peutEnvoyer()) return false;
        const corps = corpsDeLEnvoi(nom, page, enDemo());
        try {
            // Même requête que le paquet officiel de Plausible : POST, text/plain, JSON. Un échec ne dit rien et ne casse rien.
            fetch(RELAIS, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, keepalive: true, body: JSON.stringify(corps) })
                .catch(function () { /* hors ligne, bloqué : le compteur se tait */ });
        } catch (e) { return false; }
        return true;
    }

    /**
     * Une page s'ouvre. Appelée par l'observateur d'écran de js/rapport-bug.js (`noterEcran`) avec ce que rend
     * `ecranAffiche()`. Un écran hors table ne part pas ; la même page deux fois de suite ne compte qu'une fois.
     */
    function pageOuverte(ecran) {
        const page = adresseDeLEcran(ecran);
        if (!page) return false;
        pageCourante = page;
        const complete = (enDemo() ? '/demo' : '') + page;
        if (complete === dernierePageEnvoyee) return false;
        dernierePageEnvoyee = complete;
        return envoyer('pageview', page);
    }

    /**
     * Une fenêtre s'ouvre : une page de plus, sous `/fenetre/…`. Chaque ouverture compte. La page d'en dessous reste
     * la page courante : un geste fait dans la fenêtre porte l'adresse de l'onglet, et revenir à l'onglet ne recompte rien.
     * @param {string} nom - une clé de FENETRES
     */
    function fenetreOuverte(nom) {
        const page = adresseDeLaFenetre(nom);
        if (!page) {
            console.warn('[mesure-usage] fenêtre hors liste, non comptée :', nom);
            return false;
        }
        return envoyer('pageview', page);
    }

    /** La même fenêtre, comptée seulement si la condition tient (une fenêtre qui se redessine sans se rouvrir). */
    function fenetreOuverteSi(condition, nom) {
        return condition ? fenetreOuverte(nom) : false;
    }

    /**
     * Un geste est fait. Un nom hors de la liste fermée ne part pas (et le dit dans la console : c'est une faute de code).
     * @param {string} nom - un des noms de GESTES
     * @param {string} [unique] - pour un geste que l'application enregistre plusieurs fois de suite (une copie
     *   annotée, des présences) : une clé locale de l'objet touché. Le geste n'est compté qu'une fois par clé, le
     *   temps de la page. La clé reste dans la mémoire de la page : elle n'est ni envoyée ni écrite.
     */
    function mesurerGeste(nom, unique) {
        if (!gesteConnu(nom)) {
            console.warn('[mesure-usage] geste hors liste, non compté :', nom);
            return false;
        }
        if (unique !== undefined && unique !== null) {
            const marque = nom + '|' + String(unique);
            if (dejaComptes.has(marque)) return false;
            dejaComptes.add(marque);
        }
        return envoyer(nom, pageCourante || PAGE_INCONNUE);
    }

    /**
     * Le même geste, compté seulement si la condition tient. Les points d'appel s'écrivent ainsi sur une ligne, sans
     * branche de plus dans des fonctions déjà longues (`window.mesurerGesteSi?.(creation, 'Grille créée')`).
     */
    function mesurerGesteSi(condition, nom, unique) {
        return condition ? mesurerGeste(nom, unique) : false;
    }

    /**
     * Un parcours est lancé ou terminé : une page inventée dit lequel (le forfait n'a pas de propriétés),
     * et le geste porte la même adresse.
     * @param {string} id - l'ID du parcours
     * @param {'lance'|'termine'} moment
     */
    function mesurerParcours(id, moment) {
        const page = adresseDuParcours(id, moment);
        if (!page) return false;
        envoyer('pageview', page);
        return envoyer(moment === 'lance' ? 'Parcours lancé' : 'Parcours terminé', page);
    }

    /* ------------------------------ La case « Éteindre le compteur » ------------------------------ */

    function hydraterCase() {
        const caseEteindre = typeof document !== 'undefined' ? document.getElementById('pref-compteur-eteint') : null;
        if (caseEteindre) caseEteindre.checked = compteurEteint();
    }

    /** Branchée par `data-on-change="basculerCompteurDePages"` (Réglages › Préférences). */
    function basculerCompteurDePages(el) {
        if (!el) return;
        try {
            if (el.checked) localStorage.setItem(CLE_ETEINT, 'true');
            else localStorage.removeItem(CLE_ETEINT);
        } catch (e) {
            el.checked = compteurEteint();   // le stockage refuse : la case dit ce qui vaut vraiment
        }
    }

    /**
     * « En savoir plus » (À propos, Aide › Commencer, Préférences) : ouvre Aide › Codex et archives sur la carte
     * « Ce qui sort de l'application », à l'intertitre « Le compteur de pages ».
     */
    function ouvrirAideCompteur() {
        if (typeof afficherSection !== 'function') return;
        afficherSection('aide');
        setTimeout(function () {
            if (typeof afficherSousSection === 'function') afficherSousSection('aide-codex-archives');
            const carte = document.getElementById('accordeon-aide-ce-qui-sort');
            const entete = carte ? carte.querySelector('.accordeon-header') : null;
            if (carte && entete && carte.classList.contains('ferme') && typeof toggleAccordeonV2 === 'function') toggleAccordeonV2(entete);
            const titre = document.getElementById('aide-compteur-de-pages');
            if (titre && typeof titre.scrollIntoView === 'function') titre.scrollIntoView({ block: 'center' });
        }, 100);
    }

    if (typeof document !== 'undefined' && document && typeof document.addEventListener === 'function') {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hydraterCase);
        else hydraterCase();
    }

    window.MesureUsage = {
        pageOuverte: pageOuverte,
        fenetreOuverte: fenetreOuverte,
        fenetreOuverteSi: fenetreOuverteSi,
        mesurerGeste: mesurerGeste,
        mesurerGesteSi: mesurerGesteSi,
        mesurerParcours: mesurerParcours,
        // Lus par les bancs : les listes fermées et les fonctions pures.
        GESTES: GESTES,
        PARCOURS: PARCOURS,
        PAGES: PAGES,
        FENETRES: FENETRES,
        HOTE_MESURE: HOTE_MESURE,
        RELAIS: RELAIS,
        CLE_ETEINT: CLE_ETEINT,
        MESURE_ACTIVE: MESURE_ACTIVE,
        adresseDeLEcran: adresseDeLEcran,
        adresseDeLaFenetre: adresseDeLaFenetre,
        adresseDuParcours: adresseDuParcours,
        corpsDeLEnvoi: corpsDeLEnvoi,
        hoteQuiEnvoie: hoteQuiEnvoie
    };
    window.mesurerGeste = mesurerGeste;
    window.mesurerGesteSi = mesurerGesteSi;
    window.basculerCompteurDePages = basculerCompteurDePages;   // le dispatcher data-on-change
    window.ouvrirAideCompteur = ouvrirAideCompteur;             // le dispatcher data-action
})();
