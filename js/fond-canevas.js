/* ===============================
   LE MOTIF DU FOND DES CANEVAS QUI DÉFILENT (28 déc. 2026)
   Demande de Grégoire (28 déc., 15 h 26 et 15 h 31) : le fond pointillé par défaut dans tous les canevas, et le motif
   réglable quand un document est ouvert au tableau blanc.

   Le tableau vide peint son motif sur un canevas et le garde sur SA fiche (js/tableau-blanc-moteur.js). Ici, ce sont
   les autres : le document du tableau blanc et la carte d'alignement. Leur cadre défile ; le motif
   est un fond CSS (`.canevas-a-motif[data-canevas-motif]`, styles.css) qui défile avec eux et ne touche aucun calque.

   Deux réglages, comme pour la couleur (docs/DATA-OWNERSHIP.md) :
   - `travaux-motif-canvas` : le document du tableau blanc ;
   - `planif-motif-canvas`  : la carte d'alignement.
   ⛔ Pas de motif dans « Annoter » (Grégoire, 29 déc. 2026) : il laissait croire qu'on peut écrire en marge de la copie.
   Rien de gardé : POINTILLÉ. Les motifs et leurs noms sont ceux du tableau (TableauBlancContenu, TableauBlancMenu).

   Banc : tests/unit/fond-canevas.test.js, tests/integration/fond-canevas.spec.js.
   =============================== */

(function () {
'use strict';

var CLE_TRAVAUX = 'travaux-motif-canvas';
var CLE_CARTE = 'planif-motif-canvas';
var MOTIF_PAR_DEFAUT = 'pointille';
var PAS = 40;          // l'écart du motif à 100 %, celui du tableau
var ECART_MIN = 20;    // sous cet écart à l'écran, on saute une ligne sur deux

/** Le motif gardé sous cette clé (jamais choisi, ou inconnu : pointillé). */
function motifGarde(cleMotif) {
    var garde = window.db.getSync(cleMotif, null);
    return window.TableauBlancContenu.FONDS.indexOf(garde) !== -1 ? garde : MOTIF_PAR_DEFAUT;
}

/** L'écart du motif à l'écran pour ce zoom (fonction pure). */
function pasPourZoom(zoom) {
    var pas = PAS * (zoom > 0 ? zoom : 1);
    while (pas < ECART_MIN) pas *= 2;
    return pas;
}

/** Pose sur un cadre qui défile le motif gardé. */
function appliquer(cadre, cleMotif) {
    if (!cadre) return;
    cadre.classList.add('canevas-a-motif');
    cadre.setAttribute('data-canevas-motif', motifGarde(cleMotif));
}

/** Le motif suit le zoom d'un cadre (la carte d'alignement). */
function suivreLeZoom(cadre, zoom) {
    if (cadre) cadre.style.setProperty('--canevas-pas', pasPourZoom(zoom) + 'px');
}

/**
 * Les quatre motifs, sur une ligne, sous les pastilles de « Fond du canevas ». ⛔ Pas de titre à eux : le menu « Vue » de
 * la carte tient tout juste dans l'écran, deux rangées et un titre l'en faisaient sortir (banc planif-menu-vue).
 */
function html() {
    var noms = window.TableauBlancMenu.MOTS.fonds;
    return '<div class="canevas-motifs" role="group" aria-label="Motif du fond">'
        + window.TableauBlancContenu.FONDS.map(function (f) {
            return '<button type="button" class="canevas-motif" data-motif="' + f + '" aria-pressed="false">' + noms[f] + '</button>';
        }).join('')
        + '</div>';
}

function marquer(menu, cleMotif) {
    var motif = motifGarde(cleMotif);
    menu.querySelectorAll('.canevas-motif').forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-motif') === motif ? 'true' : 'false');
    });
}

/** Garde ce motif et le pose. Un motif inconnu n'est pas gardé. */
function choisir(cadre, cleMotif, motif) {
    if (window.TableauBlancContenu.FONDS.indexOf(motif) === -1) return;
    window.db.setSync(cleMotif, motif);
    appliquer(cadre, cleMotif);
}

/**
 * Branche les boutons d'un menu sur un cadre. Le clic ne remonte pas : le menu reste ouvert, pour comparer (comme
 * les pastilles de couleur).
 */
function brancher(menu, cadre, cleMotif) {
    if (!menu) return;
    menu.addEventListener('click', function (e) {
        var bouton = e.target.closest('.canevas-motif');
        if (!bouton) return;
        e.stopPropagation();
        choisir(cadre, cleMotif, bouton.getAttribute('data-motif'));
        marquer(menu, cleMotif);
    });
    marquer(menu, cleMotif);
}

window.FondCanevas = {
    CLE_TRAVAUX: CLE_TRAVAUX,
    CLE_CARTE: CLE_CARTE,
    motifGarde: motifGarde,
    pasPourZoom: pasPourZoom,
    appliquer: appliquer,
    suivreLeZoom: suivreLeZoom,
    html: html,
    marquer: marquer,
    choisir: choisir,
    brancher: brancher
};

})();
