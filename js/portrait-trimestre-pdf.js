/* ===============================
   MODULE : LE PORTRAIT DU GROUPE — LE PDF (portrait de fin de trimestre, lot 2, 24 déc. 2026)
   Consigne : CONSIGNE-2026-12-24-portrait-lots-2-et-3.md (§ 2.7)

   Met en pages le contenu fait par portrait-trimestre.js (`PortraitTrimestre.contenu`). Ne lit aucun
   stockage : tout ce qui s'écrit vient du contenu reçu. En particulier, ni le nom du trimestre, ni
   celui du cours, ni celui de l'enseignant·e ne viennent des lecteurs d'`ExportPDF`, qui lisent le
   trimestre ACTIF : le portrait d'un trimestre qu'on clôt porterait le nom d'un autre.

   Les règles de mise en pages
     - Un texte, un commentaire ou une question ne se coupe pas entre deux pages quand il tient sur
       une seule ; un titre ne reste pas seul en bas de page.
     - Un tableau se comprend sans la couleur : des filets, un en-tête gris, et les barres portent
       leur nombre dans la colonne d'à côté.
     - La police des PDF (Helvetica, jeu Windows-1252) ne sait pas tout écrire : `pourPDF` remplace
       ce qu'elle ne sait pas, pour qu'un emoji ou un signe rare ne casse pas la page.

   Dépendances : jsPDF et autoTable (libs/), ExportPDF (creerDocument, ajouterEntete, finaliser, config).
   API : window.PortraitTrimestrePDF { generer(contenu) → jsPDF, enBlob(contenu) → Blob, pourPDF(texte) → string }
   =============================== */

(function() {
'use strict';

var MOT_EMOJI = '[emoji]';

// Ce que Helvetica sait écrire au-delà du Latin-1 : les signes du jeu Windows-1252.
var EN_PLUS_DU_LATIN1 = '\u20ac\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\u017d\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\u017e\u0178';
// Des signes courants que la police n'a pas, et ce qui se lit à leur place.
var EQUIVALENTS = {
    '\u00a0': ' ', '\u202f': ' ', '\u2009': ' ', '\u2007': ' ', '\u2002': ' ', '\u2003': ' ', '\u200b': '', '\ufeff': '',
    '\u2010': '-', '\u2011': '-', '\u2012': '-', '\u2015': '-', '\u2212': '-',
    '\u2192': '->', '\u2190': '<-', '\u21d2': '=>', '\u2265': '>=', '\u2264': '<=', '\u2260': '!=', '\u2248': '~',
    '\u2713': 'oui', '\u2714': 'oui', '\u2717': 'non', '\u2718': 'non', '\u2032': '\'', '\u2033': '"', '\u25cf': '\u2022', '\u25e6': '\u2022', '\u2023': '\u2022'
};
var PICTO = /\p{Extended_Pictographic}/u;
// Ce qui accompagne un emoji sans en être un : sélecteurs de variante, liaison, teintes de peau, drapeaux, touches.
var SUITE_D_EMOJI = /[\ufe0e\ufe0f\u200d\u20e3\u{1f3fb}-\u{1f3ff}\u{1f1e6}-\u{1f1ff}\u{e0020}-\u{e007f}]/u;

function _sait(c) {
    var code = c.codePointAt(0);
    if (code === 0x09 || code === 0x0a) return true;
    if (code >= 0x20 && code <= 0x7e) return true;
    if (code >= 0xa1 && code <= 0xff) return true;
    return EN_PLUS_DU_LATIN1.indexOf(c) !== -1;
}

/**
 * Un texte tel que la police du PDF sait l'écrire. PURE.
 *   - une suite d'emoji devient « [emoji] » (une seule fois) ;
 *   - une lettre accentuée que la police n'a pas garde sa lettre (« ő » → « o ») ;
 *   - un signe courant prend son équivalent ; tout autre signe inconnu devient « ? ».
 */
function pourPDF(texte) {
    var entree = String(texte === null || texte === undefined ? '' : texte).normalize('NFC');
    var sortie = '';
    var dansEmoji = false;
    Array.from(entree).forEach(function(c) {
        if (PICTO.test(c) && !_sait(c)) {
            if (!dansEmoji) sortie += MOT_EMOJI;
            dansEmoji = true;
            return;
        }
        if (SUITE_D_EMOJI.test(c)) { if (!dansEmoji) { sortie += MOT_EMOJI; dansEmoji = true; } return; }
        dansEmoji = false;
        if (_sait(c)) { sortie += c; return; }
        if (Object.prototype.hasOwnProperty.call(EQUIVALENTS, c)) { sortie += EQUIVALENTS[c]; return; }
        if (c === '\r') return;
        var base = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        sortie += (base && Array.from(base).every(_sait)) ? base : '?';
    });
    return sortie;
}

/* ===============================
   LA MISE EN PAGES
   =============================== */

function _crayon(doc) {
    var cfg = window.ExportPDF.config;
    var largeur = doc.internal.pageSize.getWidth();
    var hauteur = doc.internal.pageSize.getHeight();
    return {
        doc: doc, cfg: cfg,
        gauche: cfg.marges.gauche,
        largeur: largeur - cfg.marges.gauche - cfg.marges.droite,
        haut: cfg.marges.haut + 2,
        // Le pied de page (numéro) vit sous cette limite.
        bas: hauteur - cfg.marges.bas - 6,
        y: cfg.marges.haut
    };
}

/** Assez de place pour `h` mm ? Sinon, une page neuve. Rend vrai si la page a changé. */
function _besoin(k, h) {
    if (k.y + h <= k.bas) return false;
    k.doc.addPage();
    k.y = k.haut;
    return true;
}

function _hauteurPage(k) { return k.bas - k.haut; }

function _style(k, taille, gras, couleur, italique) {
    k.doc.setFontSize(taille);
    k.doc.setFont('helvetica', gras ? 'bold' : (italique ? 'italic' : 'normal'));
    k.doc.setTextColor.apply(k.doc, couleur || k.cfg.couleurs.textePrincipal);
}

var INTERLIGNE = { 8: 3.7, 9: 4.1, 10: 4.6, 11: 5.2, 14: 6.4 };

function _lignes(k, texte, largeur) {
    return k.doc.splitTextToSize(pourPDF(texte), largeur);
}

/**
 * Écrit un paragraphe à `x`, sur `largeur`. Il ne se coupe pas s'il tient sur une page ; plus long, il coule ligne
 * par ligne. Rend la hauteur écrite.
 */
function _paragraphe(k, texte, o) {
    o = o || {};
    var taille = o.taille || 10;
    var pas = INTERLIGNE[taille] || 4.6;
    var x = o.x === undefined ? k.gauche : o.x;
    var largeur = o.largeur || (k.largeur - (x - k.gauche));
    _style(k, taille, o.gras, o.couleur, o.italique);
    var lignes = _lignes(k, texte, largeur);
    var h = lignes.length * pas;
    if (h <= _hauteurPage(k)) _besoin(k, h + (o.garder || 0));
    lignes.forEach(function(ligne) {
        if (_besoin(k, pas)) _style(k, taille, o.gras, o.couleur, o.italique);
        k.doc.text(ligne, x, k.y + pas * 0.75);
        k.y += pas;
    });
    k.y += (o.apres === undefined ? 1.6 : o.apres);
}

function _titreDePartie(k, titre) {
    // Un titre ne reste pas seul en bas de page : il lui faut de la place pour ce qui suit.
    _besoin(k, 30);
    k.y += 3;
    _paragraphe(k, titre, { taille: 14, gras: true, couleur: k.cfg.couleurs.titreSection, apres: 0.8 });
    k.doc.setDrawColor.apply(k.doc, k.cfg.couleurs.bordure);
    k.doc.setLineWidth(0.3);
    k.doc.line(k.gauche, k.y, k.gauche + k.largeur, k.y);
    k.y += 3;
}

function _sousTitre(k, texte) {
    _besoin(k, 24);
    k.y += 1.5;
    _paragraphe(k, texte, { taille: 11, gras: true, apres: 1.2 });
}

function _hauteurDe(k, texte, largeur, taille) {
    k.doc.setFontSize(taille);
    return _lignes(k, texte, largeur).length * (INTERLIGNE[taille] || 4.6);
}

/** Les commentaires : un filet à gauche, un par un, sans guillemets ajoutés (ils sont gardés mot pour mot). */
function _citations(k, textes) {
    var retrait = 4;
    textes.forEach(function(t) {
        var h = _hauteurDe(k, t, k.largeur - retrait, 10);
        if (h <= _hauteurPage(k)) _besoin(k, h + 1);
        var debut = k.y;
        var pageDebut = k.doc.internal.getNumberOfPages();
        _paragraphe(k, t, { x: k.gauche + retrait, apres: 0 });
        // Le filet suit le commentaire quand il tient sur la page où il a commencé.
        if (k.doc.internal.getNumberOfPages() === pageDebut) {
            k.doc.setDrawColor.apply(k.doc, k.cfg.couleurs.bordure);
            k.doc.setLineWidth(0.6);
            k.doc.line(k.gauche + 1, debut + 0.5, k.gauche + 1, k.y - 0.3);
        }
        k.y += 2.6;
    });
}

/** Une question du bilan : la question, puis « avant » et « après » côte à côte quand les deux existent. */
function _reponses(k, b, mots) {
    var colonnes = [];
    if (b.avant) colonnes.push({ titre: mots.avant, texte: b.avant });
    if (b.apres) colonnes.push({ titre: mots.apres, texte: b.apres });
    var ecart = 6;
    var largeurCol = colonnes.length === 2 ? (k.largeur - ecart) / 2 : k.largeur;
    var hQuestion = _hauteurDe(k, b.question, k.largeur, 10) + 1;
    var hColonnes = colonnes.reduce(function(max, c) { return Math.max(max, INTERLIGNE[9] + _hauteurDe(k, c.texte, largeurCol, 10)); }, 0);
    var hCommentaire = b.commentaire ? _hauteurDe(k, mots.commentaire + ' : ' + b.commentaire, k.largeur, 10) + 1 : 0;
    var total = hQuestion + hColonnes + hCommentaire + 3;
    var tientSurUnePage = total <= _hauteurPage(k);
    if (tientSurUnePage) _besoin(k, total);
    _paragraphe(k, b.question, { gras: true, apres: 1 });
    if (colonnes.length === 2 && tientSurUnePage) {
        var depart = k.y;
        var fin = depart;
        colonnes.forEach(function(c, i) {
            k.y = depart;
            var x = k.gauche + i * (largeurCol + ecart);
            _paragraphe(k, c.titre, { taille: 9, x: x, largeur: largeurCol, couleur: k.cfg.couleurs.texteSecondaire, apres: 0 });
            _paragraphe(k, c.texte, { x: x, largeur: largeurCol, apres: 0 });
            fin = Math.max(fin, k.y);
        });
        k.y = fin + 1;
    } else {
        colonnes.forEach(function(c) {
            _paragraphe(k, c.titre, { taille: 9, couleur: k.cfg.couleurs.texteSecondaire, apres: 0 });
            _paragraphe(k, c.texte, { apres: 1 });
        });
    }
    if (b.commentaire) _paragraphe(k, mots.commentaire + ' : ' + b.commentaire, { apres: 0 });
    k.y += 3;
}

function _alignement(a) { return a === 'centre' ? 'center' : (a === 'droite' ? 'right' : 'left'); }

function _tableau(k, b) {
    var cfg = k.cfg;
    var n = b.entetes.length;
    var aBarres = typeof b.barres === 'number';
    var petit = n > 4;
    var colonnes = {};
    // La première colonne porte les mots : elle prend la place que les nombres laissent.
    var largeurNombre = aBarres ? 22 : (n > 5 ? 21 : 26);
    b.entetes.forEach(function(_, i) {
        colonnes[i] = { halign: _alignement((b.alignements || [])[i]) };
        if (i > 0 && (b.alignements || [])[i] === 'centre') colonnes[i].cellWidth = largeurNombre;
    });
    var entetes = b.entetes.map(pourPDF);
    var lignes = b.lignes.map(function(l) { return l.map(pourPDF); });
    var max = 0;
    if (aBarres) {
        entetes.push('');
        lignes.forEach(function(l) { max = Math.max(max, parseFloat(l[b.barres]) || 0); l.push(''); });
        colonnes[n] = { cellWidth: 60 };
    }
    // Un tableau ne commence pas tout en bas d'une page : son en-tête et une ligne au moins.
    _besoin(k, 22);
    k.doc.autoTable({
        startY: k.y,
        head: [entetes],
        body: lignes,
        theme: 'grid',
        rowPageBreak: 'avoid',
        tableWidth: aBarres ? 'wrap' : 'auto',
        styles: { font: 'helvetica', fontSize: petit ? 8 : 9, cellPadding: 1.4, lineColor: cfg.couleurs.bordure, lineWidth: 0.2, textColor: cfg.couleurs.textePrincipal, overflow: 'linebreak', valign: 'middle' },
        headStyles: { fillColor: cfg.couleurs.fondEntete, textColor: cfg.couleurs.textePrincipal, fontStyle: 'bold', halign: 'center', valign: 'middle' },
        columnStyles: Object.assign({ 0: { halign: 'left', cellWidth: aBarres ? 45 : 'auto' } }, (function() { var c = {}; Object.keys(colonnes).forEach(function(i) { if (i !== '0') c[i] = colonnes[i]; }); return c; })()),
        margin: { left: k.gauche, right: cfg.marges.droite, top: k.haut, bottom: cfg.marges.bas + 8 },
        didParseCell: function(data) {
            if (data.section === 'head' && data.column.index === 0) data.cell.styles.halign = 'left';
        },
        didDrawCell: function(data) {
            // La barre : un gris plein dont la longueur suit le nombre de la colonne d'à côté, qui reste écrit.
            if (!aBarres || data.section !== 'body' || data.column.index !== n || max <= 0) return;
            var valeur = parseFloat(data.row.raw[b.barres]) || 0;
            if (valeur <= 0) return;
            var marge = 1.2;
            var w = (data.cell.width - 2 * marge) * (valeur / max);
            k.doc.setFillColor(120, 120, 120);
            k.doc.rect(data.cell.x + marge, data.cell.y + marge, w, data.cell.height - 2 * marge, 'F');
        }
    });
    k.y = k.doc.lastAutoTable.finalY + 4;
}

function _bloc(k, b, mots) {
    if (b.type === 'texte') {
        _paragraphe(k, b.texte, b.discret ? { taille: 9, couleur: k.cfg.couleurs.texteSecondaire } : {});
    } else if (b.type === 'sousTitre') {
        _sousTitre(k, b.texte);
    } else if (b.type === 'tableau') {
        _tableau(k, b);
    } else if (b.type === 'citations') {
        _citations(k, b.textes);
    } else if (b.type === 'reponses') {
        _reponses(k, b, mots);
    }
}

/**
 * Le PDF du portrait.
 * @param {Object} contenu - `PortraitTrimestre.contenu(...)`
 * @returns {Object} le document jsPDF, pieds de page posés
 */
/** La hauteur estimée (mm) d'un tableau : son en-tête et ses lignes. Une estimation suffit : elle ne sert qu'à décider d'un saut de page. */
function _hauteurEstimeeDuTableau(b) {
    return 10 + b.lignes.length * 7.5;
}

/** La hauteur de ce qui ne doit pas se séparer à partir du bloc `i` : un sous-titre, les phrases courtes qui le suivent et son tableau. */
function _hauteurLiee(blocs, i) {
    var h = 0;
    for (var j = i; j < blocs.length && j < i + 4; j++) {
        var b = blocs[j];
        if (b.type === 'sousTitre') { if (j > i) break; h += 10; }
        else if (b.type === 'texte') h += 7;
        else if (b.type === 'tableau') { h += _hauteurEstimeeDuTableau(b); break; }
        else { h += 14; break; }
    }
    return h;
}

/** Passe à la page suivante si `h` ne tient pas dans ce qui reste, mais tiendrait sur une page entière. */
function _ensemble(k, h) {
    if (h <= _hauteurPage(k)) _besoin(k, h);
}

function generer(contenu) {
    var E = window.ExportPDF;
    var doc = E.creerDocument();
    var k = _crayon(doc);
    // Aucun renseignement du trimestre actif : le bloc de droite de l'en-tête commun reste vide, le portrait dit les siens.
    k.y = E.ajouterEntete(doc, pourPDF(contenu.titre), { infosCours: { sigle: '', titre: '', sigleTitre: '' }, enteteCode: false, enteteNom: false, enteteTrimestre: false }) - 3;
    contenu.entete.forEach(function(ligne, i) {
        _paragraphe(k, ligne, i === 0 ? { taille: 11, gras: true, apres: 0.6 } : { couleur: k.cfg.couleurs.texteSecondaire, apres: 0.4 });
    });
    k.y += 2;
    var mots = window.PortraitTrimestre.MOTS.bilan;
    contenu.parties.forEach(function(p) {
        // Le titre d'une partie ne reste pas seul en bas de page : il emporte ce qui le suit de près.
        _ensemble(k, 14 + _hauteurLiee(p.blocs, 0));
        _titreDePartie(k, p.titre);
        p.blocs.forEach(function(b, i) {
            // Un sous-titre ne se sépare pas du tableau qu'il annonce, quand les deux tiennent sur une page.
            if (b.type === 'sousTitre') _ensemble(k, _hauteurLiee(p.blocs, i));
            _bloc(k, b, mots);
        });
    });
    // SP1 : le portrait ne porte pas le nom de l'enseignant·e ; le pied ne porte que le numéro de page.
    E.finaliser(doc, {});
    return doc;
}

function enBlob(contenu) {
    return generer(contenu).output('blob');
}

window.PortraitTrimestrePDF = {
    MOT_EMOJI: MOT_EMOJI,
    pourPDF: pourPDF,
    generer: generer,
    enBlob: enBlob
};

})();
