/* ===============================
   MODULE TABLEAU-BLANC-RENDU — dessiner un tableau hors de l'écran (tableau blanc, lot D, 29 déc. 2026)

   Le SEUL dessin d'un tableau est celui de son moteur (js/tableau-blanc-moteur.js). Ce module en monte un hors de
   l'écran, l'ouvre sur un contenu, attend que tout soit là, puis pose ses couches l'une sur l'autre dans un canevas.
   Il sert la petite vue d'un modèle (js/tableau-blanc-bibliotheque.js) et l'exportation (js/tableau-blanc-export.js).
   ⛔ Ne jamais redessiner ici un trait, une forme ou un texte.

   Le contenu reçu n'est pas changé : le moteur travaille sur une copie (`normaliser`). Rien n'est rangé.
   Un canevas rendu est à libérer par l'appelant (`liberer`) : Safari compte la mémoire de chacun.

   Dépendances, lues à l'appel : window.TableauBlancMoteur, window.TableauBlancContenu, window.travauxOutils.
   Bancs : tests/integration/tableau-blanc-export.spec.js, tableau-blanc-bibliotheque.spec.js.
   =============================== */

(function () {
'use strict';

var ATTENTE = 20000;    // ms : au-delà, on dessine sans ce qui n'est pas arrivé

function pause(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

function liberer(canevas) { if (canevas) { canevas.width = 0; canevas.height = 0; } }

/** Les dessins des tampons du contenu : le moteur ne peint pas celui qui se charge encore. */
function tamponsEnAttente(objets) {
    var outils = window.travauxOutils;
    if (!outils || !outils.getImageAutocollant) return false;
    return objets.some(function (o) {
        if (!window.TableauBlancContenu.estTampon(o) || o.texteTampon) return false;
        var img = outils.getImageAutocollant(o.autocollantId);
        return !!img && !img.complete;
    });
}

function creerHote(largeur, hauteur) {
    var hote = document.createElement('div');
    hote.className = 'tableau-vue-hote';
    hote.setAttribute('aria-hidden', 'true');
    hote.style.width = largeur + 'px';
    hote.style.height = hauteur + 'px';
    document.body.appendChild(hote);
    return hote;
}

/** Pose les couches du moteur l'une sur l'autre ; le surligneur avec sa transparence, sous l'encre. */
function reunir(couches, couleur, largeur, hauteur) {
    var canevas = document.createElement('canvas');
    canevas.width = largeur;
    canevas.height = hauteur;
    var ctx = canevas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, largeur, hauteur);
    if (couleur) { ctx.fillStyle = couleur; ctx.fillRect(0, 0, largeur, hauteur); }
    [couches.fond, couches.images, couches.surligneur, couches.encre].forEach(function (c) {
        if (!c || !c.width || !c.height) return;
        ctx.globalAlpha = c === couches.surligneur ? couches.opaciteSurligneur : 1;
        ctx.drawImage(c, 0, 0, largeur, hauteur);
    });
    return canevas;
}

/**
 * Dessine un contenu.
 * @param {Object} options
 * @param {Object} options.contenu - `{ version, objets }`
 * @param {string} options.fond - le motif
 * @param {function(string): Promise<Blob|null>} options.lireImage
 * @param {number} options.largeur - la taille de la fenêtre simulée, en px d'écran
 * @param {number} options.hauteur
 * @param {number} [options.ratio] - pixels par px d'écran ; absent : ceux de l'écran
 * @param {{x: number, y: number, z: number}} [options.vue] - absente : « Tout voir »
 * @param {{largeur: number, hauteur: number}} [options.sortie] - la taille du canevas rendu ; absente : celle des couches
 * @param {string} [options.couleur] - la couleur du fond, sous le motif ; blanc sans elle
 * @param {boolean} [options.ecritCache] - seules les images et les vidéos
 * @param {function(string): Object|null} [options.imageDeVideo] - voir js/tableau-blanc-moteur.js
 * @param {number} [options.attenteMs]
 * @returns {Promise<HTMLCanvasElement>}
 */
async function enCanevas(options) {
    var hote = creerHote(options.largeur, options.hauteur);
    var moteur = null;
    try {
        moteur = window.TableauBlancMoteur.creer(hote, {
            videos: false, lireImage: options.lireImage, peutEcrire: function () { return false; },
            ratio: options.ratio, zoomMin: 0.0001, imageDeVideo: options.imageDeVideo
        });
        var contenu = window.TableauBlancContenu.normaliser(options.contenu);
        moteur.ouvrir(contenu, { fond: options.fond, vue: options.vue });
        if (!options.vue) moteur.toutVoir();
        if (options.ecritCache) moteur.cacherEcrit(true);
        // Les images se décodent après la première peinture : on attend qu'elles soient là, ou notées absentes.
        var limite = Date.now() + (options.attenteMs || ATTENTE);
        for (;;) {
            var etat = moteur.mesurer().images;
            // Lot E2-d : les images des signes (emoji, SVG) se décodent elles aussi après la première peinture.
            var imagesDeSignes = window.TableauBlancPiecesImages ? window.TableauBlancPiecesImages.enAttente() : 0;
            var enAttente = etat.connues > etat.decodees + etat.absentes || tamponsEnAttente(contenu.objets) || imagesDeSignes > 0;
            if (!enAttente || Date.now() > limite) break;
            await pause(60);
        }
        moteur.mesurer();
        var couches = moteur.couches();
        var sortie = options.sortie || { largeur: couches.encre.width, hauteur: couches.encre.height };
        return reunir(couches, options.couleur, sortie.largeur, sortie.hauteur);
    } finally {
        if (moteur) moteur.fermer();
        hote.remove();
    }
}

/** Le canevas en JPEG, puis libéré. Rejette si le navigateur n'en fait rien (mémoire). */
async function canevasEnJpeg(canevas, qualite) {
    var blob = await new Promise(function (resoudre) { canevas.toBlob(resoudre, 'image/jpeg', qualite); });
    liberer(canevas);
    if (!blob) throw new Error('image non encodée');
    return blob;
}

window.TableauBlancRendu = {
    enCanevas: enCanevas,
    canevasEnJpeg: canevasEnJpeg,
    enJpeg: async function (options, qualite) { return canevasEnJpeg(await enCanevas(options), qualite); },
    liberer: liberer
};

})();
