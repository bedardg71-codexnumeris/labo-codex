/**
 * L'HÔTE DE LA VUE D'ORTHOPÉDAGOGIE : lot 1 (2 déc. 2026)
 *
 * LA VUE SE DÉDUIT DU CONTEXTE (décision de Grégoire, 2 déc. 2026) : elle s'ouvre d'office quand le contexte actif est
 * un service, et un menu ramène à la vue étendue. ELLE NE SE MÉMORISE PAS : aucune préférence, aucune clé, rien dans
 * `localStorage`. La demande de vue étendue vaut pour la page ouverte et pour le service où elle a été faite ; au
 * prochain chargement, ou sur un autre service, la vue se déduit de nouveau.
 *
 * Ce module est l'hôte : il pose la classe « vue-ortho » du <body>, montre la section, donne à la vue son conteneur
 * et répond à ses requêtes (`VueOrthopedagogie.afficherDans(hote, requetes)`). La vue ne lit ni le contexte ni la
 * liste du trimestre : c'est ici que ça se lit, par les chemins communs (`coursDuContexteActif`,
 * `obtenirEtudiantsCoursActif`, modes.js).
 *
 * `suivreContexte()` est appelée par contexte.js (`mettreAJourContexteEntete`, le chemin commun des bascules de
 * contexte) et une fois les données lisibles.
 *
 * ⚠ PILOTÉ PAR UN BANC (`navigator.webdriver`) : la vue ne s'ouvre pas d'office. Même règle, même motif que
 * `VueSimpleDonnees.accueilAllege` : les bancs Playwright du service (les rencontres) naviguent dans la vue étendue.
 * Le banc de cette vue éteint le drapeau pour éprouver la vraie règle. Aucun·e utilisateur·rice n'a ce drapeau.
 *
 * Les mots « Orthopédagogie » viennent du point unique (js/mots-nature.js).
 *
 * VUE CONCISE, VUE DÉTAILLÉE (30 déc. 2026, ménage demandé par Grégoire) : les deux noms de toute l'application valent
 * aussi ici (js/vues-ecrans.js, `MOTS`). Sur un service actif, sa vue est la « Vue concise », l'ancienne « Vue étendue »
 * la « Vue détaillée ». Les deux accueils portent le même sélecteur, à la même place ; ailleurs, la ligne du menu.
 *
 * LA NAVIGATION DE LA VUE (lot 3, 7 déc. 2026) : ses deux rangées vivent dans le bandeau du haut (index.html,
 * #ortho-navigation et #ortho-sous-navigation, montrées par css/orthopedagogie.css sous « vue-ortho » seulement) ;
 * l'hôte les donne à la vue (`requetes.barres`). L'AIDE s'ouvre depuis le menu de la vue SANS la quitter : la classe
 * « vue-ortho » reste, la section « aide » prend la page, les deux onglets du bandeau restent offerts (aucun n'est
 * actif) et une ligne en tête de l'Aide (#ortho-retour-aide) ramène à la vue (`revenirALaVue`). Rien n'est mémorisé.
 */
(function () {
    'use strict';

    const SECTION = 'orthopedagogie';
    const ID_HOTE = 'orthopedagogie-hote';

    let _posee = false;
    let _avantService = null;    // 'questions' | 'choix' : l'écran d'avant la vue, tant qu'aucun service n'est actif (amendement du 2 déc.)
    let _etendueVoulue = null;   // l'id du contexte où la vue étendue a été demandée (mémoire de la page seulement)

    /**
     * Les mots du service : ceux du TYPE du service actif (lot A du centre d'aide, 10 déc. 2026) ; sans service actif,
     * ceux des services adaptés. Le point unique (js/mots-nature.js), chargé bien avant.
     */
    function _motsDuService() {
        return _estService() ? motsNatureContexteActif() : motsNature('service');   // eslint-disable-line no-undef
    }
    function _nature() { return _motsDuService().nature; }
    function _centreAide() { return _estService() && typeof typeServiceContexteActif === 'function' && typeServiceContexteActif() === 'centre-aide'; }   // eslint-disable-line no-undef

    /** Les mots de l'hôte (PROPOSÉS : TEXTES-2026-12-02-ortho-lot-1.md, T77 à T82). Le nom de la vue suit le point unique. */
    function mots() {
        // Service actif : le nom commun à toute l'application, « Vue concise ». 10 déc. 2026 : tant qu'aucun service n'est actif, la ligne dit « Vue des services d’aide » (le type n'est pas choisi).
        const nomVue = _estService() ? window.VuesEcrans.MOTS.concise : motsNature('services-aide').nomVue;   // eslint-disable-line no-undef
        return {
            nomVue: nomVue,                                             // T77
            sousNomVue: 'Tes dossiers et tes séances',                  // T78
            // 2 déc. 2026 (amendement) : le sous-titre de la ligne tant qu'aucun service n'existe. Texte de Grégoire ; le
            // nom du service vient du point unique.
            sousNomVueSansService: 'Crée ton ' + motsNature('services-aide').objetLong,   // T172   // eslint-disable-line no-undef
            revenir: 'Revenir sans créer',                              // T173
            titreChoix: 'Choisis ton ' + motsNature('service').objet,   // T174   // eslint-disable-line no-undef
            revenirChoix: 'Revenir',                                    // T175
            vueDetaillee: window.VuesEcrans.MOTS.detaillee,             // T75
            sousVueDetaillee: 'Toutes les fonctions',                   // T79
            porteTitre: 'Tes dossiers sont dans la ' + nomVue.charAt(0).toLowerCase() + nomVue.slice(1) + '.',   // T80
            // Centre d'aide (10 déc. 2026) : ses processus s'appellent « besoins » (texte C15, proposé).
            porteDetail: 'Tu y ouvres le dossier d’un·e élève, tu y inscris tes séances et tu y suis chaque ' + (_centreAide() ? 'besoin' : 'processus') + '. Les rencontres déjà tenues restent ici.',   // T81
            porteBouton: 'Ouvrir la ' + nomVue.charAt(0).toLowerCase() + nomVue.slice(1),   // T82
            // Lot 3 (7 déc. 2026), PROPOSÉ : la ligne en tête de l'Aide ouverte depuis la vue (TEXTES-2026-12-07-ortho-navigation-et-menu.md)
            retourAide: 'Revenir à ta ' + nomVue.charAt(0).toLowerCase() + nomVue.slice(1)   // T190
        };
    }

    function _estService() {
        return typeof contexteActifEstService === 'function' && contexteActifEstService();   // eslint-disable-line no-undef
    }

    function _contexteId() {
        return (typeof obtenirIdContexteActif === 'function') ? obtenirIdContexteActif() : null;   // eslint-disable-line no-undef
    }

    function _pilote() {
        return typeof navigator !== 'undefined' && navigator.webdriver === true;
    }

    /**
     * La vue doit-elle être à l'écran ? Pure. Le contexte est un service, la vue étendue n'y a pas été demandée, et aucun
     * banc ne pilote.
     * @param {{service:boolean, contexteId:(string|null), etendueVoulue:(string|null), pilote:boolean}} p
     */
    function vueDeduite(p) {
        const q = p || {};
        if (!q.service) return false;
        if (q.pilote) return false;
        return !(q.etendueVoulue !== null && q.etendueVoulue !== undefined && q.etendueVoulue === q.contexteId);
    }

    /**
     * La date de fin d'un trimestre (AAAA-MM-JJ) lue dans son calendrier (`<id>_cadreCalendrier`, `finTrimestre`, à défaut
     * `finCours`), ou '' : lot C du centre d'aide, pour fermer l'épisode d'un trimestre passé à sa vraie fin.
     */
    function _finDuTrimestre(trimestreId) {
        if (!trimestreId || typeof db === 'undefined') return '';   // eslint-disable-line no-undef
        const cal = db.getSync(String(trimestreId) + '_cadreCalendrier', null);   // eslint-disable-line no-undef
        return (cal && (cal.finTrimestre || cal.finCours)) ? String(cal.finTrimestre || cal.finCours) : '';
    }

    /** Le nom d'un trimestre (« Automne 2026 »), ou ''. */
    function _nomDuTrimestre(trimestre) { return (trimestre && trimestre.nom) ? String(trimestre.nom) : ''; }

    /* ------------------------------------------------------------------ Les requêtes de la vue */

    const requetes = {
        /** Le service actif : son cours, son nom, ses élèves (la liste du trimestre actif, par le chemin commun). */
        service() {
            const cours = (typeof coursDuContexteActif === 'function') ? coursDuContexteActif() : null;   // eslint-disable-line no-undef
            if (!cours || !cours.id || !(typeof estCoursService === 'function' && estCoursService(cours))) return null;   // eslint-disable-line no-undef
            const eleves = (typeof obtenirEtudiantsCoursActif === 'function') ? (obtenirEtudiantsCoursActif() || []) : [];   // eslint-disable-line no-undef
            const trimestre = (typeof obtenirTrimestreActif === 'function') ? obtenirTrimestreActif() : null;   // eslint-disable-line no-undef
            return {
                coursId: String(cours.id),
                // Lot A du centre d'aide : le type ('centre-aide' ou 'services-adaptes'), par le point unique (modes.js).
                typeService: (typeof typeServiceDe === 'function') ? typeServiceDe(cours) : 'services-adaptes',   // eslint-disable-line no-undef
                // Lot C : le trimestre actif, sur lequel l'épisode d'un centre d'aide se cale, et la fin d'un trimestre.
                trimestreId: trimestre && trimestre.id ? String(trimestre.id) : null,
                finDuTrimestre: _finDuTrimestre,
                // Lot G (bilan du trimestre) : le nom du trimestre actif, pour le titre du bilan.
                nomDuTrimestre: _nomDuTrimestre(trimestre),
                nom: String(cours.nomCours || cours.nom || _nature()),
                eleves: eleves.filter(Boolean).map(e => ({ da: e.da == null ? '' : String(e.da), nom: String(e.nom || ''), prenom: String(e.prenom || '') }))
                    .sort((a, b) => a.nom.localeCompare(b.nom, 'fr') || a.prenom.localeCompare(b.prenom, 'fr'))
            };
        },
        anonyme() {
            return typeof window.estModeAnonymisation === 'function' && window.estModeAnonymisation();
        },
        /** Les deux rangées de la navigation de la vue, dans le bandeau du haut (index.html). */
        barres() {
            return { haut: document.getElementById('ortho-navigation'), bas: document.getElementById('ortho-sous-navigation') };
        },
        /** La vue redemande sa section (un onglet du bandeau, touché pendant que l'Aide est à l'écran). */
        montrer() {
            const section = document.getElementById('section-' + SECTION);
            if (_posee && !_avantService && section && !section.classList.contains('active') && typeof afficherSection === 'function') {   // eslint-disable-line no-undef
                afficherSection(SECTION);   // eslint-disable-line no-undef
                window.scrollTo(0, 0);
            }
        }
    };

    /* ------------------------------------------------------------------ Poser, retirer */

    function _poserMotsDuMenu() {
        const m = mots();
        const poser = (id, mot, sous) => {
            const el = document.getElementById(id);
            if (!el) return;
            const a = el.querySelector('[data-ortho-mot="nom"]');
            const b = el.querySelector('[data-ortho-mot="sous"]');
            if (a) a.textContent = mot;
            if (b) b.textContent = sous;
        };
        poser('menu-ortho-vue', m.nomVue, (_estService() || _services().length > 0) ? m.sousNomVue : m.sousNomVueSansService);
        poser('menu-ortho-etendue', m.vueDetaillee, m.sousVueDetaillee);
        const retour = document.querySelector('#ortho-retour-aide [data-ortho-mot="retour"]');
        if (retour) retour.textContent = m.retourAide;
    }

    /** Le sélecteur des deux accueils d'un service actif ; vide partout ailleurs. Chaque place dit la vue où elle se trouve. */
    function _poserSelecteurs() {
        const offert = _estService();
        document.querySelectorAll('.ortho-vues').forEach((place) => {
            const html = offert ? window.VuesEcrans.selecteurHTML(place.dataset.vue, 'HoteOrthopedagogie.choisirVue') : '';
            if (place.innerHTML !== html) place.innerHTML = html;   // security-ok: mots fixes de js/vues-ecrans.js, aucune donnée
        });
    }

    /** Le sélecteur : l'autre vue du service, et le focus sur le même bouton, dans la vue ouverte. */
    async function choisirVue(vue) {
        if (vue === window.VuesEcrans.DETAILLEE) versEtendue();
        else await versVue();
        const bouton = document.querySelector(`.ortho-vues[data-vue="${vue}"] [data-param="${vue}"]`);
        if (bouton) bouton.focus({ preventScroll: true });
    }

    function _poser() {
        const hote = document.getElementById(ID_HOTE);
        if (!hote || !window.VueOrthopedagogie) return;
        const section = document.getElementById('section-' + SECTION);
        const dejaLa = _posee && !!section && section.classList.contains('active');
        _posee = true;
        document.body.classList.add('vue-ortho');
        if (!dejaLa && typeof afficherSection === 'function') afficherSection(SECTION);   // eslint-disable-line no-undef
        window.VueOrthopedagogie.afficherDans(hote, requetes);
        if (!dejaLa) window.scrollTo(0, 0);
    }

    function _retirer(naviguer) {
        const etait = _posee;
        _posee = false;
        document.body.classList.remove('vue-ortho');
        if (window.VueOrthopedagogie) window.VueOrthopedagogie.quitter();
        if (_avantService) { const hote = document.getElementById(ID_HOTE); if (hote) hote.innerHTML = ''; _avantService = null; }   // security-ok: chaîne vide
        if (!etait || !naviguer) return;
        if (typeof afficherSection === 'function') afficherSection('accueil');   // eslint-disable-line no-undef
    }

    /** Le contexte a (peut-être) changé : la vue se pose, reste, ou se retire. N'écrit rien. */
    function suivreContexte() {
        if (!document.body) return;
        const service = _estService();
        document.body.classList.toggle('contexte-service', service);
        _poserMotsDuMenu();
        _poserSelecteurs();
        // L'écran d'avant la vue (les trois questions, ou le choix d'un service) : il reste tant qu'aucun service n'est
        // actif (créer un service change le trimestre puis le contexte, en plusieurs temps) ; dès qu'un service l'est, la
        // vue prend sa place. La personne l'a demandée par le menu : même sous un banc, elle s'ouvre.
        if (_avantService) {
            if (!service) return;
            _avantService = null;
            _etendueVoulue = null;
            _poser();
            return;
        }
        const voulue = vueDeduite({ service, contexteId: _contexteId(), etendueVoulue: _etendueVoulue, pilote: _pilote() });
        // Déjà posée : on la repose quand même. Au chargement, d'autres modules naviguent après elle (l'accueil de la vue
        // étendue, quand les données deviennent lisibles) : la section doit redevenir la sienne.
        if (voulue) _poser();
        else if (_posee) _retirer(true);
    }

    /** Le menu, ou la vue elle-même : la vue étendue, pour ce service et tant que la page reste ouverte. */
    function versEtendue() {
        _etendueVoulue = _contexteId();
        _retirer(true);
    }

    /** Les services du trimestre actif (lus par rencontres.js, qui les connaît) ; aucun trimestre : aucun. */
    function _services() {
        return (typeof window.listerServicesRencontres === 'function') ? (window.listerServicesRencontres() || []) : [];
    }

    /**
     * Où mène la ligne « Vue d'orthopédagogie » du menu. Pure.
     *   'vue'       : le contexte actif est un service : sa vue s'ouvre ;
     *   'activer'   : le contexte est un cours, et le trimestre a UN service : il devient le contexte actif, sa vue s'ouvre ;
     *   'choisir'   : plusieurs services, aucun d'actif : leur liste, pour en choisir un (on n'en choisit pas un à la place de la personne) ;
     *   'questions' : aucun service : les trois questions de création.
     * @param {{service:boolean, nombre:number}} p
     */
    function destinationDuMenu(p) {
        const q = p || {};
        if (q.service) return 'vue';
        if (q.nombre === 1) return 'activer';
        return q.nombre > 1 ? 'choisir' : 'questions';
    }

    /**
     * L'ÉCRAN D'AVANT LA VUE, dans l'hôte de la vue (amendement du 2 déc. 2026). Sans service : les trois questions de
     * création, dessinées par rencontres.js (`afficherTroisQuestionsDans` : la MÊME fonction que celle de l'accueil et de
     * Suivi, dans un autre conteneur, pas une copie). Avec plusieurs services dont aucun n'est actif : leur liste, pour
     * en choisir un. Dans l'hôte et non dans Suivi : la vue simple ramène d'office à ses écrans toute page de la vue
     * étendue, et la ligne du menu doit mener au même endroit depuis les deux vues, sans changer la vue mémorisée.
     */
    function _poserAvantService(type, services) {
        const hote = document.getElementById(ID_HOTE);
        if (!hote) return;
        const m = mots();
        const esc = window.echapperHtml;
        if (window.VueOrthopedagogie) window.VueOrthopedagogie.quitter();
        _posee = true;
        _avantService = type;
        document.body.classList.add('vue-ortho');
        if (typeof afficherSection === 'function') afficherSection(SECTION);   // eslint-disable-line no-undef
        const choix = type === 'choix' ? `<ul class="ortho-liste" id="ortho-choix-service">${services.map(s => `<li class="ortho-ligne"><span class="ortho-ligne-nom">${esc(s.nom)}</span>
            <button type="button" class="btn btn-principal" data-action="HoteOrthopedagogie.activer" data-param="${esc(s.id)}">${esc(m.porteBouton)}</button></li>`).join('')}</ul>` : '';
        // security-ok: mots fixes et noms de services échappés ; les trois questions sont dessinées par rencontres.js
        hote.innerHTML = `<div class="ortho-page" data-ortho-ecran="${type === 'choix' ? 'choix' : 'creation'}" data-ortho-formulaire="">
            <header class="ortho-entete"><h2 class="ortho-titre" id="ortho-titre" tabindex="-1">${esc(type === 'choix' ? m.titreChoix : m.nomVue)}</h2>
                <nav class="ortho-onglets"><button type="button" class="ortho-onglet" id="ortho-revenir" data-action="HoteOrthopedagogie.revenir">${esc(type === 'choix' ? m.revenirChoix : m.revenir)}</button></nav></header>
            ${type === 'questions' && window.ParcoursOrthopedagogie ? window.ParcoursOrthopedagogie.offreHTML() : ''}${choix}<div id="ortho-avant-service"></div></div>`;
        if (type === 'questions' && typeof window.afficherTroisQuestionsDans === 'function') window.afficherTroisQuestionsDans(document.getElementById('ortho-avant-service'));
        window.scrollTo(0, 0);
    }

    /** Quitter l'écran d'avant la vue sans rien créer : retour à l'accueil de la vue où l'on était. Rien n'est mémorisé. */
    function revenir() {
        if (!_avantService) return;
        _retirer(false);
        if (typeof afficherSection === 'function') afficherSection('accueil');   // eslint-disable-line no-undef
    }

    /** Activer un service du trimestre (le seul, ou celui qu'on choisit) : il devient le contexte actif, et sa vue s'ouvre. */
    async function activer(gcId) {
        if (!gcId || typeof window.activerServiceRencontres !== 'function') return;
        _etendueVoulue = null;
        await window.activerServiceRencontres(String(gcId));
        if (_estService() && (!_posee || _avantService)) { _avantService = null; _poser(); }   // sous un banc, la vue ne s'ouvre pas d'office : le menu l'a demandée
    }

    /**
     * Le menu (toujours offert, avec ou sans service, en vue simple comme en vue étendue), ou la porte de Suivi.
     * Sans service : droit aux trois questions de création. Avec plusieurs services dont aucun n'est actif : leur liste.
     */
    async function versVue() {
        const services = _services();
        const ou = destinationDuMenu({ service: _estService(), nombre: services.length });
        _etendueVoulue = null;
        if (ou === 'vue') { _poser(); return; }
        if (ou === 'activer') { await activer(services[0].id); return; }
        _poserAvantService(ou === 'choisir' ? 'choix' : 'questions', services);
    }

    function estPosee() { return _posee; }

    /** La ligne en tête de l'Aide, ouverte depuis la vue : la vue revient, à l'écran où on l'avait laissée. */
    function revenirALaVue() {
        if (!_posee || _avantService) return;
        _poser();
    }

    /** Une section de la vue étendue a pris la page (l'Aide, depuis le menu de la vue) : les onglets du bandeau le disent. */
    function _surSection() {
        const section = document.getElementById('section-' + SECTION);
        if (_posee && !_avantService && section && !section.classList.contains('active') && window.VueOrthopedagogie) window.VueOrthopedagogie.horsDeLaVue();
    }

    /** La porte montrée dans Suivi, en vue étendue, sur un service actif (rendue par rencontres.js). Mots fixes. */
    function porteHTML() {
        const m = mots();
        const esc = window.echapperHtml;
        return `<div class="carte ortho-porte" id="ortho-porte"><p><strong>${esc(m.porteTitre)}</strong></p>
            <p class="text-muted">${esc(m.porteDetail)}</p>
            <p><button type="button" class="btn btn-principal" data-action="HoteOrthopedagogie.versVue">${esc(m.porteBouton)}</button></p></div>`;
    }

    function demarrer() {
        if (typeof window.addEventListener === 'function') window.addEventListener('sectionAffichee', _surSection);
        suivreContexte();
        if (typeof window.auDbPret === 'function') window.auDbPret(suivreContexte);
    }

    window.HoteOrthopedagogie = { SECTION, ID_HOTE, mots, vueDeduite, destinationDuMenu, suivreContexte, versEtendue, versVue, choisirVue, revenir, revenirALaVue, activer, estPosee, porteHTML, requetes };

    if (typeof document !== 'undefined' && document.addEventListener) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer);
        else demarrer();
    }
})();
