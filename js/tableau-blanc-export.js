/* ===============================
   MODULE TABLEAU-BLANC-EXPORT — un tableau en PDF ou en image, la planche des marqueurs d'une vidéo (lot D, 29 déc. 2026)

   Ce module FABRIQUE des fichiers ; la fenêtre est à js/tableau-blanc-export-ui.js. Tout dessin vient du moteur
   (js/tableau-blanc-rendu.js) ; les images d'un film, de js/tableau-blanc-saisie.js. ⛔ Rien n'est écrit : ni clé, ni
   fichier au magasin, ni codex. L'exportation est donc permise en trimestre clos et en démo.

   - LE TABLEAU ENTIER, en PDF : une page lettre, dans le sens qui convient à sa forme, fond et motif jusqu'aux bords.
     Il y tient en entier ; un petit tableau est agrandi, au plus deux fois. En image : à sa taille, bornée par `PIXELS`.
   - CE QUI EST À L'ÉCRAN : exactement la fenêtre du tableau ; en PDF, posée au milieu d'une page lettre.
   - LA PLANCHE : un bloc par marqueur, dans l'ordre du film, deux par page lettre. Un bloc montre la vidéo à cet instant
     et ce qui y est attaché, même ce qui en dépasse ; ce qui est écrit à côté n'y est pas (lot D-b, en attente).
   L'exportation suit l'écran : « Cacher ce qui est écrit » allumé, l'écriture n'y est pas. Les pointeurs n'y sont jamais.
   EN MODE ANONYMISÉ, le nom de fichier d'une vidéo devient « Vidéo » ; le nom du tableau et les images restent tels quels,
   comme à l'écran, et la fenêtre le dit.

   LA MÉMOIRE. Le moteur a cinq canevas de la taille de la sortie : `PIXELS` les tient loin de la borne de Safari
   (16 777 216 pixels par canevas), et chacun est vidé dès que son JPEG est fait.
   Les octets d'une image vont à jsPDF en `Uint8Array`, son type déclaré (défaut #1233, js/pdf-image-perdue.js).

   Dépendances, lues à l'appel : window.jspdf, window.TableauBlancContenu, TableauBlancVideo, TableauBlancRendu,
   TableauBlancSaisie, window.PortraitTrimestrePDF (pourPDF : ce que la police sait écrire), window.dateEnLettres.
   Bancs : tests/unit/tableau-blanc-export.test.js, tests/integration/tableau-blanc-export.spec.js.
   =============================== */

(function () {
'use strict';

var PIXELS = 8000000;       // par canevas, au plus
var COTE_MAX = 8000;        // pixels : le grand côté d'une image
var QUALITE = 0.92;
var PAGE = { petit: 612, grand: 792 };      // une page lettre, en points
var PX_PAR_POINT = 96 / 72;
var MARGE_PAGE = 36;        // points
var MARGE_TABLEAU = 48;     // px, autour du tableau sur sa page (celle de « Tout voir »)
var AGRANDIR_MAX = 2;       // un petit tableau n'occupe pas qu'un coin de sa page
var RATIO_PDF = 2.5;        // 240 pixels par pouce
var HAUTEUR_TITRE = 22;     // points : la ligne d'un bloc, au-dessus de son image
var HAUTEUR_ENTETE = 62;
var ECART_BLOCS = 18;
var MARQUEURS_PAR_PAGE = 2;

// Mots à valider par Grégoire (consigne du lot D, § 7).
var MOTS = {
    planche: 'Planche des marqueurs',
    marqueur: 'Marqueur ',
    video: 'Vid\u00e9o',
    imageRatee: 'Image du film non saisie',
    sansNom: 'Tableau'
};

/* ----- ce qui se calcule sans rien dessiner ----- */

/**
 * Où se place le tableau entier (fonction pure).
 * @param {number[]} e - son étendue, `[x1, y1, x2, y2]`, en unités du tableau
 * @param {'pdf'|'image'} format
 * @returns {{largeur: number, hauteur: number, ratio: number, vue: {x: number, y: number, z: number}, page: {largeur: number, hauteur: number}|null}}
 *   la fenêtre à dessiner, en px, et la page en points (PDF)
 */
function cadrerToutLeTableau(e, format) {
    var l = Math.max(1, e[2] - e[0]), h = Math.max(1, e[3] - e[1]);
    var c;
    if (format === 'pdf') {
        var page = l > h ? { largeur: PAGE.grand, hauteur: PAGE.petit } : { largeur: PAGE.petit, hauteur: PAGE.grand };
        c = { largeur: page.largeur * PX_PAR_POINT, hauteur: page.hauteur * PX_PAR_POINT, ratio: RATIO_PDF, page: page };
        c.vue = { z: Math.min(AGRANDIR_MAX, (c.largeur - 2 * MARGE_TABLEAU) / l, (c.hauteur - 2 * MARGE_TABLEAU) / h) };
    } else {
        var marge = 24 + 0.02 * Math.max(l, h);
        var L = l + 2 * marge, H = h + 2 * marge;
        var z = Math.min(1, Math.sqrt(PIXELS / 4 / (L * H)), COTE_MAX / 2 / Math.max(L, H));
        c = { largeur: Math.max(1, Math.round(L * z)), hauteur: Math.max(1, Math.round(H * z)), ratio: 2, page: null, vue: { z: z } };
    }
    c.vue.x = (e[0] + e[2]) / 2 - c.largeur / c.vue.z / 2;
    c.vue.y = (e[1] + e[3]) / 2 - c.hauteur / c.vue.z / 2;
    return c;
}

/** Une image de `l` × `h` dans une boîte, la plus grande possible (fonctions pures). */
function poserEnHautAGauche(l, h, boite) {
    var f = Math.min(boite.l / l, boite.h / h);
    return { x: boite.x, y: boite.y, l: l * f, h: h * f };
}
function poserAuMilieu(l, h, boite) {
    var p = poserEnHautAGauche(l, h, boite);
    return { x: p.x + (boite.l - p.l) / 2, y: p.y + (boite.h - p.h) / 2, l: p.l, h: p.h };
}

/** Ce qui est à l'écran (fonction pure) : la même fenêtre, plus finement ; en PDF, au milieu d'une page lettre. */
function cadrerLEcran(f, format) {
    var page = format !== 'pdf' ? null
        : (f.largeur > f.hauteur ? { largeur: PAGE.grand, hauteur: PAGE.petit } : { largeur: PAGE.petit, hauteur: PAGE.grand });
    return {
        largeur: f.largeur, hauteur: f.hauteur, page: page, vue: { x: f.x, y: f.y, z: f.z },
        ratio: Math.min(3, Math.sqrt(PIXELS / (f.largeur * f.hauteur))),
        image: page && poserAuMilieu(f.largeur, f.hauteur, { x: MARGE_PAGE, y: MARGE_PAGE, l: page.largeur - 2 * MARGE_PAGE, h: page.hauteur - 2 * MARGE_PAGE })
    };
}

/**
 * La minute de chaque marqueur (fonction pure) : « 1:05 » ; au dixième ou au centième, « 1:05,4 », quand deux voisins
 * se diraient pareil.
 */
function minutesDesMarqueurs(instants) {
    var minutes = window.TableauBlancVideo.minutes;
    var ecrire = function (t, d) {
        if (!d) return minutes(t);
        var pas = Math.pow(10, d), n = Math.floor(t * pas + 1e-6);
        return minutes(Math.floor(n / pas)) + ',' + String(n % pas).padStart(d, '0');
    };
    return instants.map(function (t, i) {
        var voisins = [instants[i - 1], instants[i + 1]].filter(function (v) { return v !== undefined; });
        for (var d = 0; d < 2; d++) {
            if (!voisins.some(function (v) { return ecrire(v, d) === ecrire(t, d); })) return ecrire(t, d);
        }
        return ecrire(t, 2);
    });
}

/** Où va chaque bloc de la planche (fonction pure) : `[{ page, titreY, boite: { x, y, l, h } }]`, en points. */
function mettreEnPages(nombre) {
    var haut = MARGE_PAGE + HAUTEUR_ENTETE;
    var hauteur = (PAGE.grand - MARGE_PAGE - haut - ECART_BLOCS * (MARQUEURS_PAR_PAGE - 1)) / MARQUEURS_PAR_PAGE;
    var blocs = [];
    for (var i = 0; i < nombre; i++) {
        var y = haut + (i % MARQUEURS_PAR_PAGE) * (hauteur + ECART_BLOCS);
        blocs.push({ page: Math.floor(i / MARQUEURS_PAR_PAGE), titreY: y + 13, boite: { x: MARGE_PAGE, y: y + HAUTEUR_TITRE, l: PAGE.petit - 2 * MARGE_PAGE, h: hauteur - HAUTEUR_TITRE } });
    }
    return blocs;
}

/** Le nom proposé (fonction pure) : le nom du tableau, une précision, la date. Aucun caractère qu'un système refuse. */
function nomDeFichier(nom, precision, jour, extension) {
    var propre = function (s) {
        // eslint-disable-next-line no-control-regex
        return String(s || '').replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').replace(/^[ .]+|[ .]+$/g, '');
    };
    var deux = function (n) { return (n < 10 ? '0' : '') + n; };
    var tete = Array.from(propre(nom)).slice(0, 80).join('').trim() || MOTS.sansNom;
    return tete + (precision ? ' - ' + propre(precision) : '')
        + ' - ' + jour.getFullYear() + '-' + deux(jour.getMonth() + 1) + '-' + deux(jour.getDate()) + '.' + extension;
}

/** Le contenu dont les vidéos ne portent plus le nom de leur fichier (mode anonymisé). Une copie ; les autres objets sont les mêmes. */
function sansNomDeVideo(contenu) {
    return Object.assign({}, contenu, { objets: contenu.objets.map(function (o) {
        return window.TableauBlancContenu.estVideo(o) ? Object.assign({}, o, { nom: MOTS.video }) : o;
    }) });
}

function estAnonymise() { return typeof window.estModeAnonymisation === 'function' && window.estModeAnonymisation() === true; }

/* ----- le tableau ----- */

/** Les vidéos du tableau sont arrêtées sur leur image, ou n'ont pas leur fichier. Au plus trois secondes. */
async function attendreLesVideos(moteur) {
    var limite = Date.now() + 3000;
    var bougent = function () { return moteur.videos().some(function (v) { return v.ouverte && (v.instant === null || v.deplacement); }); };
    while (bougent() && Date.now() < limite) await new Promise(function (r) { setTimeout(r, 40); });
}

async function octetsDe(blob) { return new Uint8Array(await blob.arrayBuffer()); }

function documentPDF(page, titre) {
    var doc = new window.jspdf.jsPDF({ orientation: page.largeur > page.hauteur ? 'landscape' : 'portrait', unit: 'pt', format: 'letter' });
    doc.setProperties({ title: titre, creator: 'Luciole' });
    return doc;
}

/**
 * Le tableau en PDF ou en image.
 * @param {{moteur: Object, nom: string, couleur: string, lireImage: function}} source - le tableau ouvert
 * @param {{quoi: 'tout'|'ecran', format: 'pdf'|'image', jour?: Date}} choix
 * @returns {Promise<{blob: Blob, nom: string, apercu: Blob, page: Object|null, image: Object|null}|null>} null : rien ne se voit.
 *   `apercu` : le JPEG qui est dans le fichier ; `page` et `image` : où il y est, en points
 */
async function exporterTableau(source, choix) {
    var moteur = source.moteur;
    await attendreLesVideos(moteur);
    var etendue = moteur.etendueVisible();
    if (!etendue) return null;
    var cadre = choix.quoi === 'ecran' ? cadrerLEcran(moteur.fenetre(), choix.format) : cadrerToutLeTableau(etendue, choix.format);
    var apercu = await window.TableauBlancRendu.enJpeg({
        contenu: estAnonymise() ? sansNomDeVideo(moteur.contenu()) : moteur.contenu(),
        fond: moteur.fond(), couleur: source.couleur, lireImage: source.lireImage,
        largeur: cadre.largeur, hauteur: cadre.hauteur, ratio: cadre.ratio, vue: cadre.vue,
        ecritCache: moteur.ecritEstCache(),
        imageDeVideo: function (id) {
            var l = moteur.lecteurDe(id);
            return l && l.el.readyState >= 2 ? { source: l.el, marqueur: l.marqueur } : null;
        }
    }, QUALITE);
    var jour = choix.jour || new Date();
    if (choix.format !== 'pdf') return { blob: apercu, nom: nomDeFichier(source.nom, '', jour, 'jpg'), apercu: apercu, page: null, image: null };
    var place = cadre.image || { x: 0, y: 0, l: cadre.page.largeur, h: cadre.page.hauteur };
    var doc = documentPDF(cadre.page, source.nom);
    doc.addImage(await octetsDe(apercu), 'JPEG', place.x, place.y, place.l, place.h);
    return { blob: doc.output('blob'), nom: nomDeFichier(source.nom, '', jour, 'pdf'), apercu: apercu, page: cadre.page, image: place };
}

/* ----- la planche des marqueurs ----- */

/** Les vidéos annotées du tableau : `[{ id, nom, marqueurs, ouverte }]`. */
function videosAnnotees(moteur) {
    var C = window.TableauBlancContenu, objets = moteur.contenu().objets;
    return objets.filter(C.estVideo).map(function (v) {
        return { id: v.id, nom: v.nom, marqueurs: C.marqueursDe(objets, v.id), ouverte: !!moteur.lecteurDe(v.id) };
    }).filter(function (v) { return v.marqueurs.length > 0; });
}

function pagesDeLaPlanche(nombre) { return Math.ceil(nombre / MARQUEURS_PAR_PAGE); }

/** Un texte en JPEG, pour les caractères que la police du PDF n'a pas. */
async function texteEnImage(texte, taille, gras, largeurMax) {
    var finesse = 4, canevas = document.createElement('canvas'), ctx = canevas.getContext('2d');
    var police = (gras ? 'bold ' : '') + taille * finesse + 'px sans-serif';
    ctx.font = police;
    var l = Math.min(largeurMax, ctx.measureText(texte).width / finesse + 1), h = taille * 1.5;
    canevas.width = Math.ceil(l * finesse);
    canevas.height = Math.ceil(h * finesse);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canevas.width, canevas.height);
    ctx.fillStyle = '#000000';
    ctx.font = police;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(texte, 0, taille * 1.1 * finesse);
    return { octets: await octetsDe(await window.TableauBlancRendu.canevasEnJpeg(canevas, 0.95)), l: l, h: h, base: taille * 1.1 };
}

/** Raccourcit `texte` par la fin tant que `largeurDe` dépasse `max`. */
function raccourcir(texte, max, largeurDe) {
    if (largeurDe(texte) <= max) return texte;
    var lettres = Array.from(texte);
    while (lettres.length > 1 && largeurDe(lettres.join('') + '\u2026') > max) lettres.pop();
    return lettres.join('') + '\u2026';
}

/** Écrit une ligne ; un caractère que la police n'a pas : toute la ligne est posée en image. */
async function ecrireLigne(doc, texte, x, y, taille, gras) {
    var max = PAGE.petit - 2 * MARGE_PAGE;
    var propre = String(texte).normalize('NFC').replace(/[\u00a0\u202f\s]+/g, ' ');
    doc.setFont('helvetica', gras ? 'bold' : 'normal');
    doc.setFontSize(taille);
    if (window.PortraitTrimestrePDF.pourPDF(propre) === propre) {
        doc.text(raccourcir(propre, max, function (s) { return doc.getTextWidth(s); }), x, y);
        return;
    }
    var ctx = document.createElement('canvas').getContext('2d');
    ctx.font = (gras ? 'bold ' : '') + taille + 'px sans-serif';
    var i = await texteEnImage(raccourcir(propre, max, function (s) { return ctx.measureText(s).width; }), taille, gras, max);
    doc.addImage(i.octets, 'JPEG', x, y - i.base, i.l, i.h);
}

async function ecrireEntete(doc, nom, nomDeVideo, jour) {
    await ecrireLigne(doc, nom, MARGE_PAGE, MARGE_PAGE + 14, 16, true);
    await ecrireLigne(doc, MOTS.planche + ' \u00b7 ' + window.dateEnLettres(jour), MARGE_PAGE, MARGE_PAGE + 31, 10.5, false);
    await ecrireLigne(doc, nomDeVideo, MARGE_PAGE, MARGE_PAGE + 46, 10.5, false);
}

/** L'image d'un bloc : la vidéo à l'instant `t` et ce qui lui est attaché, à la taille de sa boîte sur la page. */
async function dessinerBloc(source, video, t, film, boite) {
    var moteur = source.moteur, C = window.TableauBlancContenu, cache = moteur.ecritEstCache();
    var objets = moteur.contenu().objets.filter(function (o) { return o.sur === video.id && o.t === t && C.estEcrit(o); });
    // La marge y est quand ce marqueur y a quelque chose, même fermée à l'écran ; sinon l'image prend la largeur.
    var marge = !cache && objets.some(function (o) { return o.enMarge === true; });
    video = Object.assign({}, video, { marge: marge });
    var liste = [video].concat(objets);
    var e = moteur.etendueDe(cache ? [video] : liste);
    var place = poserEnHautAGauche(e[2] - e[0], e[3] - e[1], boite);   // sous son titre
    var largeur = place.l * PX_PAR_POINT, hauteur = place.h * PX_PAR_POINT;
    var blob = await window.TableauBlancRendu.enJpeg({
        contenu: { version: 1, objets: liste }, fond: 'vierge', lireImage: source.lireImage,
        largeur: largeur, hauteur: hauteur, ratio: RATIO_PDF,
        vue: { x: e[0], y: e[1], z: largeur / (e[2] - e[0]) },
        ecritCache: cache,
        imageDeVideo: function () { return { source: film, marqueur: t, mot: MOTS.imageRatee }; }
    }, QUALITE);
    return { octets: await octetsDe(blob), place: place };
}

/**
 * La planche des marqueurs d'une vidéo, en PDF.
 * @param {{moteur: Object, nom: string, lireImage: function}} source
 * @param {string} idVideo
 * @param {{jour?: Date, surAvance: function(number, number): void, arrete: function(): boolean}} options - `arrete` : lue
 *   entre deux images ; vraie, on s'arrête là et rien n'est rendu
 * @returns {Promise<{blob: Blob, nom: string, marqueurs: number, pages: number, ratees: number[]}|null>} `ratees` : les
 *   numéros des marqueurs dont l'image n'a pas pu être saisie ; null : arrêtée
 */
async function exporterPlanche(source, idVideo, options) {
    var arrete = options.arrete;
    var C = window.TableauBlancContenu, moteur = source.moteur;
    var video = C.supportDe(moteur.contenu().objets, idVideo), lecteur = moteur.lecteurDe(idVideo);
    if (!video || !lecteur) throw new Error('vidéo sans fichier');
    await attendreLesVideos(moteur);
    if (estAnonymise()) video = Object.assign({}, video, { nom: MOTS.video });
    var jour = options.jour || new Date();
    var instants = C.marqueursDe(moteur.contenu().objets, idVideo);
    var minutes = minutesDesMarqueurs(instants), blocs = mettreEnPages(instants.length), ratees = [];
    var doc = documentPDF({ largeur: PAGE.petit, hauteur: PAGE.grand }, source.nom);
    var saisie = await window.TableauBlancSaisie.ouvrir(lecteur.fichier, lecteur.el);
    try {
        await ecrireEntete(doc, source.nom, video.nom, jour);
        for (var i = 0; i < instants.length; i++) {
            if (arrete()) return null;
            options.surAvance(i + 1, instants.length);
            var film = await saisie.aller(instants[i]);
            if (!film) ratees.push(i + 1);
            if (i > 0 && blocs[i].page !== blocs[i - 1].page) doc.addPage('letter', 'portrait');
            await ecrireLigne(doc, MOTS.marqueur + (i + 1) + ' \u00b7 ' + minutes[i] + (film ? '' : ' \u00b7 ' + MOTS.imageRatee), MARGE_PAGE, blocs[i].titreY, 12, true);
            var bloc = await dessinerBloc(source, video, instants[i], film, blocs[i].boite);
            doc.addImage(bloc.octets, 'JPEG', bloc.place.x, bloc.place.y, bloc.place.l, bloc.place.h);
        }
    } finally {
        await saisie.fermer();
    }
    if (arrete()) return null;
    return { blob: doc.output('blob'), nom: nomDeFichier(source.nom, MOTS.planche.toLowerCase(), jour, 'pdf'), marqueurs: instants.length, pages: pagesDeLaPlanche(instants.length), ratees: ratees };
}

window.TableauBlancExport = {
    MOTS: MOTS,
    PIXELS: PIXELS,
    cadrerToutLeTableau: cadrerToutLeTableau,
    cadrerLEcran: cadrerLEcran,
    minutesDesMarqueurs: minutesDesMarqueurs,
    mettreEnPages: mettreEnPages,
    pagesDeLaPlanche: pagesDeLaPlanche,
    nomDeFichier: nomDeFichier,
    videosAnnotees: videosAnnotees,
    estAnonymise: estAnonymise,
    exporterTableau: exporterTableau,
    exporterPlanche: exporterPlanche
};

})();
