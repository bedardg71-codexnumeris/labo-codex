/* ===============================
   « OPTIMISER L'ESPACE » (1.276, lot B)
   =============================== */

// Consigne du 14 déc. 2026. Un bouton de la barre du haut, à côté du zoom, range et compacte les palettes DU MODE
// AFFICHÉ contre un bord (à droite, ou à gauche selon la préférence `cotePalettes`) et laisse à la copie le reste de
// la largeur :
//   - en Annoter : Codes et Tampons, en compacte, empilées ;
//   - en Évaluer : Évaluation et Rétroaction, en compacte, empilées sur 420 px.
// Dans les deux modes (1.278), la copie prend alors d'elle-même toute la largeur libre (`recadrerCopie`).
// C'est une bascule (`aria-pressed`). Le second toucher, « Rétablir ma disposition », remet les versions et les
// positions d'avant.
//
// ⚠ RIEN DE CE QUE L'UTILISATEUR AVAIT POSÉ N'EST ÉCRASÉ. Rangées, les palettes lisent et écrivent leur géométrie sous
// une clé à part (`<id>-geometrie-optimisee`, voir `travauxOutils.cleGeometrie`) : la clé d'avant reste intacte, et
// « Rétablir » n'a qu'à y revenir. Ce qu'on déplace à la main après avoir rangé est gardé, sous la clé à part, comme
// toute palette déplacée. Les versions (compacte ou étendue) d'avant sont notées dans l'état, par mode.
//
// L'état vit par navigateur, donc par appareil, comme la géométrie : `travaux-disposition-optimisee`,
// `{ annoter?: { versions }, evaluer?: { versions } }`. Un mode présent est un mode rangé.
(function() {
    'use strict';

    const CLE_ETAT = 'travaux-disposition-optimisee';
    const SUFFIXE_OPTIMISEE = '-geometrie-optimisee';
    const ID_BOUTON = 'travaux-btn-optimiser';
    const CLASSE_BOUTON = 'travaux-btn-optimiser';
    const PALETTES = {
        annoter: ['travaux-palette-erreurs-fr', 'travaux-palette-tampons'],
        evaluer: ['travaux-palette-eval-droite', 'travaux-palette-eval-retro']
    };
    const LARGEUR_EVALUER = 420;
    const MARGE = 8;
    const TEXTE_OPTIMISER = 'Optimiser l’espace';
    const TEXTE_RETABLIR = 'Rétablir ma disposition';
    // Une fenêtre en trois zones : une grande, deux empilées de l'autre côté (retournée quand les palettes sont à gauche).
    const ICONE = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M14 4v16M14 12h7"/></svg>';

    function _lireEtat() {
        try {
            const lu = JSON.parse(localStorage.getItem(CLE_ETAT) || '{}');
            return lu && typeof lu === 'object' ? lu : {};
        } catch (e) { return {}; }
    }

    function _ecrireEtat(etat) {
        try { localStorage.setItem(CLE_ETAT, JSON.stringify(etat)); } catch (e) { /* stockage plein ou bloqué : l'état vaut pour la page */ }
    }

    function _mode() {
        // La Modélisation n'évalue rien : ses palettes sont toujours celles d'Annoter, quel que soit le mode laissé là-bas.
        const cadre = _cadre();
        if (cadre && cadre.barre && cadre.barre.dataset.sansEvaluation) return 'annoter';
        return (window.travauxUI && window.travauxUI.getModeCourant && window.travauxUI.getModeCourant() === 'evaluer') ? 'evaluer' : 'annoter';
    }

    function estOptimisee(mode) { return !!_lireEtat()[mode]; }

    /** Cette palette est-elle rangée ? `travauxOutils.cleGeometrie` le demande pour choisir sa clé. */
    function estPaletteOptimisee(id) {
        const etat = _lireEtat();
        return Object.keys(PALETTES).some(function(mode) { return !!etat[mode] && PALETTES[mode].indexOf(id) !== -1; });
    }

    function palettesAGauche() {
        return typeof obtenirPreference === 'function' && obtenirPreference('cotePalettes') === 'gauche';
    }

    /** La visionneuse affichée, celle d'Annoter ou de la Modélisation (1.289). */
    function _cadre() {
        const v = window.travauxVisionneuse;
        return v && v.cadreAffiche ? v.cadreAffiche() : null;
    }

    /** Le bouton de la barre du haut. `id` : la Modélisation nomme le sien. */
    function htmlBouton(id) {
        return '<button class="travaux-btn-nav ' + CLASSE_BOUTON + '" id="' + (id || ID_BOUTON) + '" data-action="travauxDisposition.basculer"'
            + ' aria-pressed="false" title="' + TEXTE_OPTIMISER + '" aria-label="' + TEXTE_OPTIMISER + '">' + ICONE + '</button>';
    }

    /** Le bouton dit l'état du mode affiché, et le côté des palettes. */
    function rafraichirBouton() {
        const cadre = _cadre();
        const bouton = cadre ? cadre.conteneur.querySelector('.' + CLASSE_BOUTON) : null;
        if (!bouton) return;
        const rangee = estOptimisee(_mode());
        const texte = rangee ? TEXTE_RETABLIR : TEXTE_OPTIMISER;
        bouton.setAttribute('aria-pressed', rangee ? 'true' : 'false');
        bouton.classList.toggle('actif', rangee);
        bouton.classList.toggle('palettes-a-gauche', palettesAGauche());
        bouton.title = texte;
        bouton.setAttribute('aria-label', texte);
    }

    /** La place laissée aux palettes rangées : la copie s'arrête avant elles. Rien de réservé si le mode n'est pas rangé. */
    function _poserReserve(mode) {
        const cadre = _cadre();
        const zone = cadre ? cadre.zone : null;
        if (!zone) return;
        let largeur = 0;
        if (estOptimisee(mode)) {
            PALETTES[mode].forEach(function(id) {
                const p = document.getElementById(id);
                if (p && !p.classList.contains('u-hide')) largeur = Math.max(largeur, p.offsetWidth);
            });
        }
        const gauche = palettesAGauche();
        zone.classList.toggle('disposition-reserve-droite', largeur > 0 && !gauche);
        zone.classList.toggle('disposition-reserve-gauche', largeur > 0 && gauche);
        zone.style.setProperty('--disposition-reserve', largeur > 0 ? (largeur + 2 * MARGE) + 'px' : '0px');
    }

    /** Empile les palettes du mode contre le bord : la première à sa hauteur, la seconde jusqu'en bas. */
    function _ranger(mode) {
        const palettes = PALETTES[mode].map(function(id) { return document.getElementById(id); }).filter(Boolean);
        if (!palettes.length) return;
        const zone = palettes[0].offsetParent || (_cadre() || {}).zone;
        if (!zone) return;
        const gauche = palettesAGauche();
        let haut = MARGE;
        palettes.forEach(function(p, i) {
            const derniere = i === palettes.length - 1;
            p.classList.remove('replie');
            p.style.left = gauche ? MARGE + 'px' : 'auto';
            p.style.right = gauche ? 'auto' : MARGE + 'px';
            p.style.top = haut + 'px';
            p.style.width = mode === 'evaluer' ? LARGEUR_EVALUER + 'px' : '';
            p.style.height = '';
            p.style.maxHeight = '';
            const reste = zone.clientHeight - haut - MARGE;
            if (derniere) {
                p.style.height = Math.max(120, reste) + 'px';
            } else {
                // La première ne prend jamais plus de la moitié de la zone : la seconde garde sa place, et elle défile.
                const plafond = Math.round(zone.clientHeight / 2);
                // `max-height` aussi : l'Évaluation compacte suit son contenu (`height: auto !important`), une longue grille
                // pousserait la seconde hors de la zone.
                if (p.offsetHeight > plafond) { p.style.height = plafond + 'px'; p.style.maxHeight = plafond + 'px'; }
                haut += p.offsetHeight + MARGE;
            }
            window.travauxOutils.sauvegarderPositionPalette(p);
        });
    }

    /**
     * La copie suit la disposition du mode (1.278). Palettes rangées, en Annoter comme en Évaluer, elle prend d'elle-même
     * toute la largeur libre, du bord de l'écran aux palettes, sans bande de chaque côté, et montre son haut. Sinon, sa
     * hauteur, comme avant. C'est un point de départ : le zoom et la position restent à la main de l'utilisateur.
     * Seul endroit qui en décide : « Optimiser », « Rétablir », le changement de mode et l'ouverture d'une copie y passent.
     * `options.garderLecture` (1.280, position de lecture) : à l'ouverture d'une copie et au changement de mode, la copie
     * n'est recadrée que s'il le faut. Un zoom choisi à la main reste ce qu'il est ; une copie déjà ajustée à sa hauteur
     * aussi, quand le mode d'arrivée n'est pas rangé (retour de Grégoire, 17 déc. 2026, iPad : sans avoir zoomé, la copie
     * déplacée passait de 88 % à 77 % et se recentrait en changeant de mode — la hauteur d'ajustement avait bougé avec
     * la page). Rangé, le mode a sa propre largeur libre : la copie la reprend. « Optimiser » et « Rétablir » recadrent toujours.
     */
    function recadrerCopie(mode, options) {
        const v = window.travauxVisionneuse;
        if (!v || !v.getFichierActuel || !v.getFichierActuel()) return Promise.resolve();
        const rangee = estOptimisee(mode || _mode());
        if (options && options.garderLecture) {
            const zoom = v.getModeZoom();
            if (zoom === 'manual' || (zoom === 'fit-height' && !rangee)) return Promise.resolve();
        }
        return rangee ? v.zoomRemplirLargeur() : v.zoomPleineHauteur();
    }

    /** « Optimiser » et « Rétablir » : la copie est recadrée, et ce cadrage devient sa position de lecture (1.280) — un
     *  replacement différé d'avant le geste (ouverture, changement de mode) ne ramène pas l'endroit d'avant. */
    function _recadrerCopie(mode) {
        requestAnimationFrame(function() {
            recadrerCopie(mode).then(function() {
                const v = window.travauxVisionneuse;
                if (v && v.noterLecture) v.noterLecture();
            });
        });
    }

    /** « Optimiser l'espace » : note les versions d'avant, compacte, range. */
    function optimiser(mode) {
        const outils = window.travauxOutils;
        const etat = _lireEtat();
        const versions = {};
        PALETTES[mode].forEach(function(id) { versions[id] = outils.estPaletteCompacte(id); });
        etat[mode] = { versions: versions };
        _ecrireEtat(etat);
        PALETTES[mode].forEach(function(id) { outils.definirVersionPalette(id, true); });
        _ranger(mode);
        _poserReserve(mode);
        rafraichirBouton();
        _recadrerCopie(mode);
    }

    /** Remet une palette à sa place d'ouverture, puis à celle que l'utilisateur avait posée (sa clé d'avant, intacte). */
    function _remettre(id) {
        const p = document.getElementById(id);
        if (!p) return;
        ['left', 'right', 'top', 'width', 'height'].forEach(function(prop) { p.style[prop] = p.dataset['ouverture' + prop] || ''; });
        p.style.maxHeight = '';
        window.travauxOutils.restaurerPositionPalette(p);
    }

    /** « Rétablir ma disposition » : les versions et les positions d'avant. */
    function retablir(mode) {
        const outils = window.travauxOutils;
        const etat = _lireEtat();
        const avant = etat[mode];
        delete etat[mode];
        _ecrireEtat(etat);
        PALETTES[mode].forEach(function(id) {
            if (avant && avant.versions && typeof avant.versions[id] === 'boolean') outils.definirVersionPalette(id, avant.versions[id]);
            _remettre(id);
        });
        if (mode === 'evaluer') {
            outils.poserEvaluationContreRetroaction(document.getElementById(PALETTES.evaluer[0]), document.getElementById(PALETTES.evaluer[1]));
        }
        _poserReserve(mode);
        rafraichirBouton();
        _recadrerCopie(mode);
    }

    /** Le geste du bouton, pour le mode affiché. */
    function basculer() {
        const mode = _mode();
        if (estOptimisee(mode)) retablir(mode); else optimiser(mode);
    }

    /**
     * Retient la place d'ouverture d'une palette (celle que son code lui donne avant toute restauration), pour que
     * « Rétablir » puisse y revenir. À appeler à la création, AVANT `configurerDragPalette`.
     */
    function noterOuverture(palette) {
        if (!palette) return;
        ['left', 'right', 'top', 'width', 'height'].forEach(function(prop) { palette.dataset['ouverture' + prop] = palette.style[prop] || ''; });
    }

    /** Les palettes du mode viennent d'être posées ou montrées : la réserve et le bouton suivent l'état. */
    function reappliquer(mode) {
        _poserReserve(mode || _mode());
        rafraichirBouton();
    }

    window.travauxDisposition = {
        SUFFIXE_OPTIMISEE: SUFFIXE_OPTIMISEE,
        htmlBouton: htmlBouton,
        basculer: basculer,
        estOptimisee: estOptimisee,
        estPaletteOptimisee: estPaletteOptimisee,
        palettesAGauche: palettesAGauche,
        noterOuverture: noterOuverture,
        reappliquer: reappliquer,
        recadrerCopie: recadrerCopie,
        rafraichirBouton: rafraichirBouton
    };
})();
