/**
 * effacer-appareil.js — « Effacer Luciole de cet appareil » (1.284, 22 déc. 2026), côté application.
 *
 * Le geste d'un appareil qu'on quitte, prête ou donne (validé par Grégoire le 20 déc. 2026). Il n'écrit AUCUN
 * codex à part avant d'effacer, et il emporte ce que « Réinitialiser toutes les données » laisse : la clé de
 * signature (`labo-codex-identite`) et le lien vers le dossier d'archives (`reserve_fsapi`).
 * `reinitialiserDonnees` (js/import-export.js) n'est pas touchée : elle reste le geste pour repartir à neuf
 * sur le même appareil.
 *
 * Ce fichier ne fait QUE les deux fenêtres, puis le départ. L'effacement lui-même se fait dans `effacer.html`
 * (js/effacer-appareil-page.js), une page à part qui ne charge pas l'application : c'est elle qui tient la
 * liste des bases, et son en-tête dit pourquoi une page de l'application ne peut pas s'effacer elle-même.
 *
 * Trois choses passent d'ici à la page :
 *   · le JETON (`sessionStorage`), posé par le seul clic confirmé de l'étape 2, à usage unique : sans lui, la
 *     page n'efface rien ;
 *   · le DRAPEAU `window.effacementConfirmeEnCours`, qui fait taire les trois invites « Quitter la page ? »
 *     (js/codex.js, js/db.js, js/ui-dialogues.js) pendant ce départ, et seulement pendant lui ;
 *   · le CANAL (`BroadcastChannel`) : la page y prévient les autres onglets, qui quittent l'application avant
 *     que les bases soient supprimées. Sans lui, leur prochaine écriture remettrait des données.
 *     En `file://`, WebKit ne porte pas ce canal d'un onglet à l'autre : l'onglet relit une clé de
 *     `localStorage` (`CLE_SIGNAL`), que la page pose avant d'effacer.
 *
 * Ordre de chargement : ce fichier ne lit rien au chargement (uiDialogues, Codex et estModeClair sont lus au
 * clic). Il peut donc être chargé n'importe où, avec ou sans `defer` ; l'écoute du canal commence dès qu'il
 * est exécuté.
 */
(function () {
    'use strict';

    // ⚠ Ces quatre noms sont aussi dans js/effacer-appareil-page.js : la sentinelle exige qu'ils soient les mêmes.
    var CLE_JETON = 'luciole_effacement_jeton';
    var CLE_AUTRE_ONGLET = 'luciole_effacement_autre_onglet';
    var NOM_CANAL = 'luciole-effacement';
    var CLE_SIGNAL = 'luciole_effacement_signal';
    var CLE_DEPART = 'luciole_effacement_depart';   // 1.322 : lue par l'onglet qui attend son tour (js/db.js)

    var PAGE_A_PART = 'effacer.html';
    var DELAI_DEPART_MS = 10000;
    var RELECTURE_SIGNAL_MS = 500;
    var DUREE_SIGNAL_MS = 10000;   // un signal plus vieux est un reste, pas un effacement en cours

    // Le mot qui remplace « tes copies » à l'étape 2 : choisi par Grégoire le 22 déc. 2026 (4 h 20, Toronto).
    var MOT_DES_PRODUCTIONS = 'les productions reçues';

    var TEXTES = {
        titre: 'Effacer Luciole de cet appareil',
        // Étape 1, validée le 20 déc. « copie » y est un duplicata (règle R4 du lot « copie devient production »).
        etape1: 'Avant d\'effacer, emporte ton codex : c\'est la seule copie de ton travail qui restera.',
        telecharger: 'Télécharger mon codex',
        dejaFait: 'Je l\'ai déjà',
        // Étape 2, validée le 20 déc. ; son mot, le 22. « aucune copie » : duplicata aussi.
        etape2: 'Luciole va effacer de ce navigateur tout ce qu\'elle y garde : tes données, ' +
            (MOT_DES_PRODUCTIONS ? MOT_DES_PRODUCTIONS + ', ' : '') +
            'ta clé de signature et tes réglages. Elle ne fait aucune copie avant d\'effacer.',
        annuler: 'Annuler',
        effacer: 'Effacer Luciole',
        // E7
        serveurMuet: 'Rien n\'a été effacé : Luciole a besoin d\'une connexion pour ce geste. Réessaie quand tu seras en ligne.'
    };

    function _themeClair() {
        if (typeof window.estModeClair === 'function') return !!window.estModeClair();
        return !!(document.body && document.body.classList.contains('mode-clair'));
    }

    /** Hors ligne, la page à part ne se chargerait pas : on le sait AVANT de quitter l'application. */
    async function _laPageAPartRepond() {
        if (window.location.protocol === 'file:') return true;
        try {
            var reponse = await window.fetch(PAGE_A_PART, { cache: 'no-store' });
            return !!reponse.ok;
        } catch (e) {
            return false;
        }
    }

    function _nouveauJeton() {
        var octets = new Uint8Array(16);
        window.crypto.getRandomValues(octets);
        return Array.prototype.map.call(octets, function (o) { return ('0' + o.toString(16)).slice(-2); }).join('');
    }

    /** Le départ vers la page à part. `location.replace` : « Précédent » ne ramène pas l'application. */
    // 1.322 — un onglet qui ATTEND son tour (un seul onglet à la fois, en tête de js/db.js) lit cette marque au
    // moment où cet onglet-ci rend la main en partant : il ne démarre pas sur une base en train de s'effacer.
    function _marquerLeDepart(nomCle, pose) {
        if (nomCle !== CLE_JETON) return;
        try {
            if (pose) window.localStorage.setItem(CLE_DEPART, String(Date.now()));
            else window.localStorage.removeItem(CLE_DEPART);
        } catch (e) { /* sans la marque, l'onglet qui attend entend encore la page à part */ }
    }

    function _partir(nomCle, contenu) {
        try {
            window.sessionStorage.setItem(nomCle, JSON.stringify(contenu));
        } catch (e) {
            console.error('[Effacer] Le départ n\'a pas pu être préparé', e);
            return false;
        }
        window.effacementConfirmeEnCours = true;
        _marquerLeDepart(nomCle, true);
        // Si le départ n'a pas lieu, tout revient comme avant : ni jeton, ni drapeau.
        setTimeout(function () {
            window.effacementConfirmeEnCours = false;
            _marquerLeDepart(nomCle, false);
            try { window.sessionStorage.removeItem(nomCle); } catch (e) { /* rien à retirer */ }
        }, DELAI_DEPART_MS);
        try {
            window.location.replace(PAGE_A_PART);
        } catch (e) {
            window.effacementConfirmeEnCours = false;
            _marquerLeDepart(nomCle, false);
            try { window.sessionStorage.removeItem(nomCle); } catch (e2) { /* rien à retirer */ }
            console.error('[Effacer] Le départ a échoué', e);
            return false;
        }
        return true;
    }

    /**
     * Étape 1 : le codex d'abord. On y revient tant que « Télécharger mon codex » n'a pas écrit de fichier.
     * @returns {Promise<boolean>} true pour passer à l'étape 2 ; false : « Annuler », Échap ou clic dehors.
     */
    async function _etape1(ui) {
        for (;;) {
            var geste = await ui.demanderAction({
                titre: TEXTES.titre,
                message: TEXTES.etape1,
                actions: [
                    { valeur: 'telecharger', texte: TEXTES.telecharger, principal: true },
                    { valeur: 'deja', texte: TEXTES.dejaFait }
                ],
                texteFermer: TEXTES.annuler
            });
            if (geste === 'deja') return true;
            if (geste !== 'telecharger') return false;
            // Le chemin de « Enregistrer sous » : rend true seulement si le fichier est écrit.
            var codex = window.Codex;
            if (codex && typeof codex.actionEnregistrerSous === 'function' && (await codex.actionEnregistrerSous()) === true) return true;
        }
    }

    /** Étape 2 : la confirmation. Le focus est sur « Annuler ». */
    function _etape2(ui) {
        return ui.confirmerAction({
            titre: TEXTES.titre,
            message: TEXTES.etape2,
            texteAnnuler: TEXTES.annuler,
            texteConfirmer: TEXTES.effacer,
            variante: 'danger'
        });
    }

    var _gesteOuvert = false;

    /**
     * Le bouton de Réglages › Données › Maintenance. Deux fenêtres, puis le départ.
     * « Annuler », Échap et le clic dehors sortent partout sans rien effacer.
     */
    async function effacerLucioleDeCetAppareil() {
        var ui = window.uiDialogues;
        if (_gesteOuvert || !ui || typeof ui.demanderAction !== 'function' || typeof ui.confirmerAction !== 'function') return;
        _gesteOuvert = true;
        window.MesureUsage?.fenetreOuverte('effacer-luciole');
        try {
            if (!(await _etape1(ui))) return;
            if ((await _etape2(ui)) !== true) return;
            if (!(await _laPageAPartRepond())) {
                if (typeof ui.informer === 'function') await ui.informer({ titre: TEXTES.titre, message: TEXTES.serveurMuet });
                return;
            }
            _partir(CLE_JETON, { jeton: _nouveauJeton(), quand: Date.now(), clair: _themeClair() });
        } finally {
            _gesteOuvert = false;
        }
    }

    // Les autres onglets : prévenus par la page à part, ils se taisent et quittent l'application, SANS jeton
    // (leur page n'efface donc rien). `BroadcastChannel` absent : rien à écouter, le geste continue sans.
    if (typeof window.BroadcastChannel === 'function') {
        try {
            var canal = new window.BroadcastChannel(NOM_CANAL);
            canal.addEventListener('message', function (e) {
                if (!e.data || e.data.type !== 'effacement-confirme') return;
                _partir(CLE_AUTRE_ONGLET, { clair: _themeClair() });
            });
        } catch (e) {
            console.warn('[Effacer] Canal entre onglets indisponible', e && e.message);
        }
    }

    // Luciole ouverte comme fichier : le même départ, par la clé (voir l'en-tête).
    if (window.location.protocol === 'file:' && typeof window.setInterval === 'function') {
        var relecture = window.setInterval(function () {
            var age = NaN;
            try { age = Date.now() - parseInt(window.localStorage.getItem(CLE_SIGNAL), 10); } catch (e) { return; }
            if (!(age >= 0 && age <= DUREE_SIGNAL_MS)) return;
            window.clearInterval(relecture);
            _partir(CLE_AUTRE_ONGLET, { clair: _themeClair() });
        }, RELECTURE_SIGNAL_MS);
    }

    window.effacerLucioleDeCetAppareil = effacerLucioleDeCetAppareil;
    window.EffacerAppareil = { TEXTES: TEXTES, MOT_DES_PRODUCTIONS: MOT_DES_PRODUCTIONS };
})();
