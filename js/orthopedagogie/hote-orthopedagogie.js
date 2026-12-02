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
 * `VueSimpleDonnees.vueAuDemarrage` : les bancs Playwright du service (les rencontres) naviguent dans la vue étendue.
 * Le banc de cette vue éteint le drapeau pour éprouver la vraie règle. Aucun·e utilisateur·rice n'a ce drapeau.
 *
 * Les mots « Orthopédagogie » viennent du point unique (js/mots-nature.js).
 */
(function () {
    'use strict';

    const SECTION = 'orthopedagogie';
    const ID_HOTE = 'orthopedagogie-hote';

    let _posee = false;
    let _etendueVoulue = null;   // l'id du contexte où la vue étendue a été demandée (mémoire de la page seulement)

    function _nature() { return motNature('service'); }   // eslint-disable-line no-undef : le point unique (js/mots-nature.js), chargé bien avant

    /** Les mots de l'hôte (PROPOSÉS : TEXTES-2026-12-02-ortho-lot-1.md, T77 à T82). Le nom de la vue suit le point unique. */
    function mots() {
        const nature = _nature();
        // « d’ » : le mot du point unique commence par une voyelle. S'il change, cette élision se relit.
        const nomVue = 'Vue d’' + nature.toLowerCase();
        return {
            nomVue: nomVue,                                             // T77
            sousNomVue: 'Tes dossiers et tes séances',                  // T78
            vueEtendue: 'Vue étendue',                                  // T75
            sousVueEtendue: 'Toutes les fonctions',                     // T79
            porteTitre: 'Tes dossiers sont dans la ' + nomVue.charAt(0).toLowerCase() + nomVue.slice(1) + '.',   // T80
            porteDetail: 'Tu y ouvres le dossier d’un·e élève, tu y inscris tes séances et tu y suis chaque processus. Les rencontres déjà tenues restent ici.',   // T81
            porteBouton: 'Ouvrir la ' + nomVue.charAt(0).toLowerCase() + nomVue.slice(1)   // T82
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

    /* ------------------------------------------------------------------ Les requêtes de la vue */

    const requetes = {
        /** Le service actif : son cours, son nom, ses élèves (la liste du trimestre actif, par le chemin commun). */
        service() {
            const cours = (typeof coursDuContexteActif === 'function') ? coursDuContexteActif() : null;   // eslint-disable-line no-undef
            if (!cours || !cours.id || !(typeof estCoursService === 'function' && estCoursService(cours))) return null;   // eslint-disable-line no-undef
            const eleves = (typeof obtenirEtudiantsCoursActif === 'function') ? (obtenirEtudiantsCoursActif() || []) : [];   // eslint-disable-line no-undef
            return {
                coursId: String(cours.id),
                nom: String(cours.nomCours || cours.nom || _nature()),
                eleves: eleves.filter(Boolean).map(e => ({ da: e.da == null ? '' : String(e.da), nom: String(e.nom || ''), prenom: String(e.prenom || '') }))
                    .sort((a, b) => a.nom.localeCompare(b.nom, 'fr') || a.prenom.localeCompare(b.prenom, 'fr'))
            };
        },
        anonyme() {
            return typeof window.estModeAnonymisation === 'function' && window.estModeAnonymisation();
        },
        versVueEtendue() { versEtendue(); }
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
        poser('menu-ortho-vue', m.nomVue, m.sousNomVue);
        poser('menu-ortho-etendue', m.vueEtendue, m.sousVueEtendue);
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
        if (!etait || !naviguer) return;
        // La personne a demandé la VUE ÉTENDUE : si l'appareil était en vue simple, ce choix-là est le sien
        // (`VueSimple.basculer` le mémorise, comme depuis son menu) ; sinon, l'accueil de la vue étendue.
        if (window.VueSimple && typeof window.VueSimple.estSimple === 'function' && window.VueSimple.estSimple()) window.VueSimple.basculer('etendue');
        else if (typeof afficherSection === 'function') afficherSection('accueil');   // eslint-disable-line no-undef
    }

    /** Le contexte a (peut-être) changé : la vue se pose, reste, ou se retire. N'écrit rien. */
    function suivreContexte() {
        if (!document.body) return;
        const service = _estService();
        document.body.classList.toggle('contexte-service', service);
        _poserMotsDuMenu();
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

    /** Le menu, ou la porte de Suivi : retour à la vue d'orthopédagogie. */
    function versVue() {
        if (!_estService()) return;
        _etendueVoulue = null;
        _poser();
    }

    function estPosee() { return _posee; }

    /** La porte montrée dans Suivi, en vue étendue, sur un service actif (rendue par rencontres.js). Mots fixes. */
    function porteHTML() {
        const m = mots();
        const esc = window.echapperHtml;
        return `<div class="carte ortho-porte" id="ortho-porte"><p><strong>${esc(m.porteTitre)}</strong></p>
            <p class="text-muted">${esc(m.porteDetail)}</p>
            <p><button type="button" class="btn btn-principal" data-action="HoteOrthopedagogie.versVue">${esc(m.porteBouton)}</button></p></div>`;
    }

    function demarrer() {
        suivreContexte();
        if (typeof window.auDbPret === 'function') window.auDbPret(suivreContexte);
    }

    window.HoteOrthopedagogie = { SECTION, ID_HOTE, mots, vueDeduite, suivreContexte, versEtendue, versVue, estPosee, porteHTML, requetes };

    if (typeof document !== 'undefined' && document.addEventListener) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer);
        else demarrer();
    }
})();
