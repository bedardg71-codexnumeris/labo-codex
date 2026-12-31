/**
 * LES DEUX VUES DE SUIVI › DÉPISTAGE — dépistage, lot 7, point 5 (30 déc. 2026, #1424)
 * Consigne : plans de travail/CONSIGNE-2026-12-30-lot-7-page-depistage.md. Contenu de la vue concise : Grégoire, 30 déc. 2026, 10 h 12.
 *
 * La vue concise garde un élément par carte : les constats en phrases, la grille suivie, la case de la RàI, celle de la moyenne du
 * groupe. Un seul jeu de champs : `data-vue="detaillee"` se cache en vue concise, `data-vue="concise"` en vue détaillée (styles.css).
 * En « Par standards », la carte de la grille s'efface : les cibles suffisent.
 *
 * Par un onglet, une carte de l'accueil ou le menu : la dernière vue choisie (js/vues-ecrans.js). Un lien vers un réglage que la vue
 * concise ne montre pas ouvre la vue détaillée pour cette fois, sans toucher au choix.
 */
(function () {
    'use strict';

    const ECRAN = 'suivi-depistage';
    const CARTE_DE_LA_GRILLE = '#depistage-forces-defis';
    const page = () => document.getElementById(ECRAN);
    let _vue = null;    // la vue à l'écran ; null tant que la page n'a pas été ouverte
    let _vise = null;   // ce qu'un lien vient de viser : l'id d'un champ, '' pour la page entière ; null, aucun lien

    /** Un lien va ouvrir la page : appelé juste avant la navigation. */
    function viser(cibleId) { _vise = cibleId; }

    /** La vue concise montre-t-elle ce champ ? '' : la page entière, « où se règlent la grille suivie et les seuils ». */
    function _dansLaConcise(cibleId, parCibles) {
        const champ = cibleId && document.getElementById(cibleId);
        return !!champ && !champ.closest('[data-vue="detaillee"]') && !(parCibles && champ.closest(CARTE_DE_LA_GRILLE));
    }

    function _vueAOuvrir() {
        const V = window.VuesEcrans;
        const parCibles = window.listeEnParStandards();
        // Le parcours « Lire ta classe » y amène au menu de la grille, et cache le sélecteur.
        const vise = _vise === null && document.body.classList.contains('parcours-actif') ? 'v2-pref-grille-reference' : _vise;
        _vise = null;
        return vise === null || _dansLaConcise(vise, parCibles) ? V.aOuvrir(ECRAN) : V.DETAILLEE;
    }

    /** Les phrases réglées, lues telles quelles : chaque champ devient son nombre. */
    function _lireLesPhrases() {
        const phrases = [...document.querySelectorAll('#depistage-constats-regles > li')].filter((li) => !li.hidden).map((li) => {
            const copie = li.cloneNode(true);
            copie.querySelectorAll('small').forEach((n) => n.remove());
            copie.querySelectorAll('input').forEach((n) => n.replaceWith(document.getElementById(n.id).value));
            const phrase = document.createElement('li');
            phrase.textContent = copie.textContent.trim().replace(/\s+/g, ' ').replace(/(^|\D)1 (point|séance)s\b/, '$11 $2');
            return phrase;
        });
        document.getElementById('depistage-constats-lus').replaceChildren(...phrases);
    }

    /** Les réglages ou le groupe ont changé : la vue à l'écran les suit. */
    function suivre() {
        if (_vue === null) return;
        page().classList.toggle('depistage-par-cibles', window.listeEnParStandards());
        _lireLesPhrases();
    }

    function _montrer(vue) {
        _vue = vue;
        page().classList.toggle('depistage-concis', vue === window.VuesEcrans.CONCISE);
        page().querySelectorAll(':scope > .vc-tete').forEach((n) => n.remove());
        const tete = document.createElement('div');
        tete.className = 'vc-tete';
        tete.innerHTML = window.VuesEcrans.selecteurHTML(vue, 'DepistageVues.choisir');
        page().prepend(tete);
        suivre();
    }

    /** Le sélecteur a été touché : la vue change sur place et se retient. */
    function choisir(vue) {
        window.VuesEcrans.choisir(ECRAN, vue);
        _montrer(vue);
        window.scrollTo(0, 0);
        page().querySelector('.vc-choix[aria-pressed="true"]').focus({ preventScroll: true });
    }

    window.addEventListener('sectionAffichee', (e) => {
        if (e.detail && e.detail.idSousSection === ECRAN) _montrer(_vueAOuvrir());
    });

    window.DepistageVues = { viser, suivre, choisir };
})();
