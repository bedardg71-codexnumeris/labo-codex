/* ===============================
   MODULE TABLEAU-BLANC-IMAGES — réduire une image à poser, et tenir en mémoire celles qu'on voit (lot C, 28 déc. 2026)

   Deux pièces, sans base ni écran :

   1. RÉDUIRE (`reduire`, `tailleReduite`). Une photo ou une page de document est réduite À LA POSE, puis rangée en
      JPEG : grand côté de 1 600 px pour une photo, de 2 000 px pour une page. L'original n'est pas gardé.

   2. LA MÉMOIRE (`creerMemoire`). Une image de 1 600 × 1 200 px occupe environ 7,7 Mo une fois décodée (largeur ×
      hauteur × 4 octets) ; trente en occuperaient 230. Le moteur du tableau ne garde donc décodées que les images
      PROCHES de la fenêtre, à la taille utile à l'écran (un palier parmi `PALIERS`), et libère les autres dès
      qu'elles s'éloignent (`ImageBitmap.close`). Une image demandée et pas encore prête est décodée en arrière-plan ;
      `surPrete` prévient pour repeindre. Un fichier absent du magasin est retenu « absent » : le moteur peint un
      cadre gris à sa place.

   Le moteur ne connaît pas le magasin : il reçoit `lire(id) → Promise<Blob|null>`.

   Banc : tests/unit/tableau-blanc-images.test.js (la taille réduite, les paliers) ;
   tests/integration/tableau-blanc-images.spec.js (la mémoire, au navigateur).
   =============================== */

(function () {
'use strict';

var COTE_PHOTO = 1600;
var COTE_PAGE = 2000;
var QUALITE_PHOTO = 0.85;
var QUALITE_PAGE = 0.9;
var PALIERS = [400, 800, 1200];   // largeurs de décodage, en pixels ; au-delà : la taille du fichier

/**
 * La taille d'une image réduite (fonction pure) : le grand côté ramené à `cote`, proportions gardées, jamais agrandie.
 * @returns {{largeur: number, hauteur: number}} en pixels entiers, au moins 1
 */
function tailleReduite(largeur, hauteur, cote) {
    var grand = Math.max(largeur, hauteur);
    var f = grand > cote ? cote / grand : 1;
    return { largeur: Math.max(1, Math.round(largeur * f)), hauteur: Math.max(1, Math.round(hauteur * f)) };
}

/**
 * Le palier de décodage (fonction pure) : la plus petite largeur de `PALIERS` qui couvre `largeurUtile` pixels ;
 * `Infinity` quand aucune ne suffit (l'image est alors décodée à la taille de son fichier).
 */
function palierPour(largeurUtile) {
    for (var i = 0; i < PALIERS.length; i++) if (PALIERS[i] >= largeurUtile) return PALIERS[i];
    return Infinity;
}

function libererCanevas(canevas) {
    if (canevas) { canevas.width = 0; canevas.height = 0; }
}

/** Décode un fichier image tel que le navigateur l'affiche (orientation de la photo comprise). */
function decoder(blob) {
    return new Promise(function (resoudre, rejeter) {
        var url = URL.createObjectURL(blob);
        var img = new Image();
        img.onload = function () { resoudre({ img: img, liberer: function () { URL.revokeObjectURL(url); img.src = ''; } }); };
        img.onerror = function () { URL.revokeObjectURL(url); rejeter(new Error('image illisible')); };
        img.src = url;
    });
}

function enJpeg(canevas, qualite) {
    return new Promise(function (resoudre, rejeter) {
        canevas.toBlob(function (b) { if (b) resoudre(b); else rejeter(new Error('image non encodée')); }, 'image/jpeg', qualite);
    });
}

/**
 * Réduit ce qu'on va poser et le rend en JPEG sur fond blanc (une image à fond transparent ne devient pas noire).
 * @param {Blob|HTMLCanvasElement} source - un fichier image que le navigateur sait décoder, ou un canevas déjà peint
 * @param {{page?: boolean}} [options] - `page` : une page de document (2 000 px) ; sinon une photo (1 600 px)
 * @returns {Promise<{blob: Blob, largeur: number, hauteur: number}>}
 */
async function reduire(source, options) {
    var page = !!(options && options.page);
    var decodee = null;
    var dessin = source, l, h;
    if (typeof HTMLCanvasElement !== 'undefined' && source instanceof HTMLCanvasElement) {
        l = source.width; h = source.height;
    } else {
        decodee = await decoder(source);
        dessin = decodee.img;
        l = dessin.naturalWidth; h = dessin.naturalHeight;
    }
    var canevas = null;
    try {
        if (!(l > 0 && h > 0)) throw new Error('image vide');
        var t = tailleReduite(l, h, page ? COTE_PAGE : COTE_PHOTO);
        canevas = document.createElement('canvas');
        canevas.width = t.largeur;
        canevas.height = t.hauteur;
        var ctx = canevas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, t.largeur, t.hauteur);
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(dessin, 0, 0, t.largeur, t.hauteur);
        var blob = await enJpeg(canevas, page ? QUALITE_PAGE : QUALITE_PHOTO);
        return { blob: blob, largeur: t.largeur, hauteur: t.hauteur };
    } finally {
        libererCanevas(canevas);
        if (decodee) decodee.liberer();
    }
}

/* ----- la mémoire des images d'un tableau ouvert ----- */

/** Décode `blob` à `largeur` pixels si le navigateur sait réduire au décodage ; sinon, ou sans largeur, à sa taille. */
async function decoderALaTaille(blob, largeur, hauteur) {
    if (typeof createImageBitmap === 'function') {
        if (largeur > 0 && hauteur > 0) {
            try {
                return await createImageBitmap(blob, { resizeWidth: largeur, resizeHeight: hauteur, resizeQuality: 'medium' });
            } catch (e) { /* options refusées : on décode à la taille du fichier */ }
        }
        try {
            return await createImageBitmap(blob);
        } catch (e) { /* le repli par <img> suit */ }
    }
    var d = await decoder(blob);
    return d.img;
}

function largeurDe(source) { return source.width || source.naturalWidth || 0; }
function hauteurDe(source) { return source.height || source.naturalHeight || 0; }

function fermerSource(source) {
    if (source && typeof source.close === 'function') source.close();
    else if (source && 'src' in source) source.src = '';
}

/**
 * La mémoire des images d'un tableau ouvert.
 * @param {{lire: function(string): Promise<Blob|null>, surPrete: function(): void}} options
 */
function creerMemoire(options) {
    var entrees = new Map();   // id du fichier → { etat, source, palier, demande, charge, vue }
    var tour = 0;              // le numéro de la dernière peinture : ce qui n'y a pas été demandé est loin de la fenêtre
    var fermee = false;

    function entree(id) {
        var e = entrees.get(id);
        if (!e) {
            e = { etat: 'attente', source: null, palier: 0, demande: 0, charge: false, vue: 0 };
            entrees.set(id, e);
        }
        return e;
    }

    function perimee(id, e, demande) { return fermee || e.demande !== demande || entrees.get(id) !== e; }

    async function charger(id, e, palier, proportion) {
        var demande = ++e.demande;
        e.charge = true;
        var source = null;
        try {
            var blob = await options.lire(id);
            if (perimee(id, e, demande)) return;
            if (blob) {
                source = palier === Infinity
                    ? await decoderALaTaille(blob, 0, 0)
                    : await decoderALaTaille(blob, palier, Math.max(1, Math.round(palier * proportion)));
            }
        } catch (err) {
            source = null;
        }
        if (perimee(id, e, demande)) { fermerSource(source); return; }
        e.charge = false;
        if (!source || !largeurDe(source)) {
            fermerSource(source);
            if (!e.source) e.etat = 'absente';
            options.surPrete();
            return;
        }
        var ancienne = e.source;
        e.source = source;
        // Le navigateur a pu ignorer la réduction demandée : une image plus large que le palier est à sa taille entière.
        e.palier = largeurDe(source) > palier * 1.05 ? Infinity : palier;
        e.etat = 'prete';
        if (ancienne && ancienne !== source) fermerSource(ancienne);
        options.surPrete();
    }

    /**
     * L'image d'`id`, pour être peinte sur `largeurUtile` pixels de canevas. Rend tout de suite ce qu'on a :
     * `{ etat: 'prete' | 'attente' | 'absente', source }` (`source` peut être d'un palier plus petit, en attendant).
     * @param {number} proportion - la hauteur de l'image sur sa largeur
     */
    function demander(id, largeurUtile, proportion) {
        var e = entree(id);
        e.vue = tour;
        if (e.etat === 'absente') return e;
        var voulu = palierPour(largeurUtile);
        if ((!e.source || voulu > e.palier) && !e.charge) charger(id, e, voulu, proportion > 0 ? proportion : 1);
        return e;
    }

    /** Une peinture commence : ce qui ne sera pas demandé d'ici `finDePeinture` est loin de la fenêtre. */
    function debutDePeinture() { tour++; }

    /** Libère les images que la peinture qui s'achève n'a pas demandées. Un fichier absent reste noté absent. */
    function finDePeinture() {
        entrees.forEach(function (e, id) {
            if (e.vue === tour || e.etat === 'absente') return;
            e.demande++;
            fermerSource(e.source);
            entrees.delete(id);
        });
    }

    /** Oublie un fichier (il vient d'être rangé de nouveau, ou il était noté absent). */
    function oublier(id) {
        var e = entrees.get(id);
        if (!e) return;
        e.demande++;
        fermerSource(e.source);
        entrees.delete(id);
    }

    function fermer() {
        fermee = true;
        entrees.forEach(function (e) { e.demande++; fermerSource(e.source); });
        entrees.clear();
    }

    /** Pour les bancs et les mesures : ce qui est décodé maintenant. */
    function etat() {
        var decodees = 0, pixels = 0, absentes = 0;
        entrees.forEach(function (e) {
            if (e.etat === 'absente') absentes++;
            if (e.source) { decodees++; pixels += largeurDe(e.source) * hauteurDe(e.source); }
        });
        return { connues: entrees.size, decodees: decodees, absentes: absentes, pixels: pixels, octets: pixels * 4 };
    }

    return { demander: demander, debutDePeinture: debutDePeinture, finDePeinture: finDePeinture, oublier: oublier, fermer: fermer, etat: etat };
}

window.TableauBlancImages = {
    COTE_PHOTO: COTE_PHOTO,
    COTE_PAGE: COTE_PAGE,
    PALIERS: PALIERS.slice(),
    tailleReduite: tailleReduite,
    palierPour: palierPour,
    reduire: reduire,
    creerMemoire: creerMemoire
};

})();
