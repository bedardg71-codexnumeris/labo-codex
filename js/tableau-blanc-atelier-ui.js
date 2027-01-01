/* ===============================
   TABLEAU BLANC, lot E2-d (31 déc. 2026) — L'ATELIER : emoji, image SVG, texte à indices, contour à points
   ===============================

   Consigne : CONSIGNE-2026-12-31-lot-E.md, § 7. Ce module pose, dans la bande de l'atelier
   (js/tableau-blanc-palette.js), le menu « Autres pièces » et le groupe du contour, et tient deux fenêtres : l'emoji
   et le texte à indices. Il ne dessine rien et ne range rien : les pièces viennent de
   js/tableau-blanc-pieces-images.js, js/tableau-blanc-formules.js et js/tableau-blanc-contour.js ; le moteur les pose.

   L'emoji tapé est un CONTENU de la personne, jamais une icône de l'interface : les boutons sont des mots.
   Les noms de fichiers et les textes viennent de la personne : posés par `textContent`, jamais par `innerHTML`.

   Banc : tests/integration/tableau-blanc-pieces.spec.js.
   =============================== */
(function () {
'use strict';

var ID_MENU = 'model-atelier-autres';
var ID_GROUPE = 'model-atelier-contour';
var ID_FICHIER = 'model-atelier-svg-fichier';
var ID_FORMULE = 'overlay-formule-signe';

// Mots à valider (consigne § 9).
var MOTS = {
    autres: 'Autres pi\u00e8ces',
    emoji: 'Emoji\u2026',
    svg: 'Image SVG\u2026',
    formule: 'Texte \u00e0 indices\u2026',
    contour: 'Contour \u00e0 points',
    saisieEmoji: ['Ajouter un emoji', 'Tape un emoji avec ton clavier. Il est fig\u00e9 en image\u00a0: le m\u00eame dessin ensuite sur tous les appareils.'],
    emojiRefuse: 'Tape un emoji. Pour des lettres ou des chiffres, prends l\u2019outil Texte.',
    svgRefuse: ['Image non ajout\u00e9e', 'Ce fichier n\u2019est pas une image SVG lisible, ou il p\u00e8se plus de 150\u00a0Ko. Rien n\u2019a \u00e9t\u00e9 ajout\u00e9.'],
    aideTrace: 'Touche pour poser un point, glisse pour courber. Touche le premier point pour fermer.',
    terminer: 'Terminer',
    fermerEnSurface: 'Fermer en surface',
    abandonner: 'Abandonner',
    points: 'Points',
    bullePoints: 'Retoucher les points du contour pris',
    plusPoint: '+ Point',
    bullePlusPoint: 'Ajouter un point apr\u00e8s le point choisi',
    moinsPoint: 'Retirer le point',
    courber: 'Courber / Angle',
    bulleCourber: 'Le point choisi devient une courbe, ou redevient un angle',
    fermer: 'Fermer le contour',
    ouvrir: 'Ouvrir le contour',
    surface: 'Surface',
    bulleSurface: 'Remplir le contour ferm\u00e9, ou n\u2019en garder que le trac\u00e9',
    texte: 'Texte\u2026',
    bulleTexte: 'R\u00e9\u00e9crire le texte pris, avec indices et exposants',
    fenetre: {
        titre: 'Texte \u00e0 indices',
        message: 'Appuie sur \u00ab\u00a0Indice\u00a0\u00bb ou \u00ab\u00a0Exposant\u00a0\u00bb avant de taper, ou choisis des caract\u00e8res d\u00e9j\u00e0 tap\u00e9s puis appuie.',
        champ: 'Texte',
        indice: 'Indice',
        exposant: 'Exposant',
        symboles: 'Symboles',
        apercu: 'Aper\u00e7u',
        requis: 'Tape un texte.',
        annuler: 'Annuler',
        poser: 'Poser',
        enregistrer: 'Enregistrer'
    }
};

var etat = { moteur: null };

function creer(balise, classe, texte) {
    var el = document.createElement(balise);
    if (classe) el.className = classe;
    if (texte !== undefined) el.textContent = texte;
    return el;
}

function bouton(classe, texte, action, param) {
    var b = creer('button', classe, texte);
    b.type = 'button';
    if (action) b.dataset.action = action;
    if (param !== undefined) b.dataset.param = param;
    return b;
}

function dire(sorte, mots) {
    if (window.notifications && window.notifications[sorte]) window.notifications[sorte](mots[0], mots[1]);
}

/** Le signe d'une seule pièce, à l'origine : le moteur le pose au centre de ce qui est affiché. */
function signeDe(piece, nom) {
    return { id: 'p', k: 'signe', nom: String(nom || '').slice(0, 80), x: 0, y: 0, a: 0, s: 1, m: 1, pieces: [Object.assign({ id: 'p.1' }, piece)] };
}

/* ----- ce que la bande reçoit ----- */

function menuDesAutres() {
    var menu = creer('div', 'actions-menu');
    var b = bouton('travaux-btn-zoom', MOTS.autres + ' ');
    b.id = ID_MENU;
    b.setAttribute('aria-haspopup', 'true');
    var fleche = creer('span', 'barre2-fleche', '\u25BE');
    fleche.setAttribute('aria-hidden', 'true');
    b.appendChild(fleche);
    var liste = creer('div', 'actions-dropdown');
    liste.id = ID_MENU + '-dropdown';
    [['emoji', MOTS.emoji], ['svg', MOTS.svg], ['formule', MOTS.formule], ['contour', MOTS.contour]].forEach(function (x) {
        var item = bouton('actions-item', x[1], 'tableauBlancAtelierUI.ajouter', x[0]);
        item.id = ID_MENU + '-' + x[0];
        liste.appendChild(item);
    });
    menu.appendChild(b);
    menu.appendChild(liste);
    return menu;
}

function groupeDuContour() {
    var g = creer('span', 'tableau-atelier-contour');
    g.id = ID_GROUPE;
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', MOTS.contour);
    var aide = creer('span', 'tableau-atelier-aide u-hide', MOTS.aideTrace);
    aide.id = ID_GROUPE + '-aide';
    aide.setAttribute('role', 'status');
    g.appendChild(aide);
    var liste = [
        ['terminer', MOTS.terminer, 'finir', '0'], ['surface-fin', MOTS.fermerEnSurface, 'finir', '1'], ['abandonner', MOTS.abandonner, 'abandonner'],
        ['points', MOTS.points, 'retoucher', undefined, MOTS.bullePoints], ['plus', MOTS.plusPoint, 'changer', 'ajouter', MOTS.bullePlusPoint],
        ['moins', MOTS.moinsPoint, 'changer', 'retirer'], ['courber', MOTS.courber, 'changer', 'courber', MOTS.bulleCourber],
        ['fermer', MOTS.fermer, 'changer', 'fermer'], ['surface', MOTS.surface, 'changer', 'surface', MOTS.bulleSurface],
        ['texte', MOTS.texte, 'reecrire', undefined, MOTS.bulleTexte]
    ];
    liste.forEach(function (x) {
        var b = bouton('travaux-btn-zoom u-hide', x[1], 'tableauBlancAtelierUI.' + x[2], x[3]);
        b.id = ID_GROUPE + '-' + x[0];
        if (x[4]) b.title = x[4];
        g.appendChild(b);
    });
    return g;
}

/**
 * Ce que la bande de l'atelier reçoit de ce lot : le menu « Autres pièces » et le groupe du contour.
 * @returns {{menu: HTMLElement, groupe: HTMLElement}}
 */
function monter() {
    var fichier = document.getElementById(ID_FICHIER);
    if (!fichier) {
        fichier = creer('input', 'u-hide');
        fichier.type = 'file';
        fichier.id = ID_FICHIER;
        fichier.accept = '.svg,image/svg+xml';
        fichier.setAttribute('aria-hidden', 'true');
        fichier.tabIndex = -1;
        fichier.addEventListener('change', surFichier);
        document.body.appendChild(fichier);
    }
    return { menu: menuDesAutres(), groupe: groupeDuContour() };
}

function demonter() {
    var fichier = document.getElementById(ID_FICHIER);
    if (fichier) fichier.remove();
    var f = document.getElementById(ID_FORMULE);
    if (f) f.remove();
    etat.moteur = null;
}

/** Ce que le groupe montre, selon ce qui se trace et ce qui est pris. */
function _aMontrer(moteur, c) {
    var trace = c.trace !== null, pris = moteur.selection();
    return {
        aide: trace, terminer: trace && c.trace >= 2, 'surface-fin': trace && c.trace >= 3, abandonner: trace,
        points: !trace && !!c.pris, plus: c.retouche, moins: c.retouche, courber: c.retouche, fermer: c.retouche, surface: c.retouche && !!c.pris && c.pris.ferme,
        texte: !trace && pris.length === 1 && !!window.TableauBlancFormules.texteDe(pris[0])
    };
}

/** Les boutons du groupe suivent ce qui se trace et ce qui est pris. */
function marquer(moteur) {
    etat.moteur = moteur;
    if (!document.getElementById(ID_GROUPE)) return;
    var c = moteur.contour(), pris = c.pris || { ferme: false, surface: false }, montre = _aMontrer(moteur, c);
    Object.keys(montre).forEach(function (k) {
        var el = document.getElementById(ID_GROUPE + '-' + k);
        if (el) el.classList.toggle('u-hide', !montre[k]);
    });
    document.getElementById(ID_GROUPE + '-points').setAttribute('aria-pressed', c.retouche ? 'true' : 'false');
    document.getElementById(ID_GROUPE + '-fermer').textContent = pris.ferme ? MOTS.ouvrir : MOTS.fermer;
    document.getElementById(ID_GROUPE + '-surface').setAttribute('aria-pressed', pris.surface ? 'true' : 'false');
}

/* ----- l'emoji et l'image SVG ----- */

async function ajouterEmoji() {
    var moteur = etat.moteur, I = window.TableauBlancPiecesImages;
    var saisi = await window.uiDialogues.demanderSaisie({
        titre: MOTS.saisieEmoji[0], message: MOTS.saisieEmoji[1], valeurInitiale: '',
        valider: function (v) { return I.pieceDeLEmoji(v) ? '' : MOTS.emojiRefuse; }
    });
    var piece = saisi ? I.pieceDeLEmoji(saisi) : null;
    if (piece && etat.moteur === moteur && moteur) moteur.poserSignes([signeDe(piece, 'Emoji')]);
}

async function surFichier(e) {
    var champ = e.target, f = champ.files && champ.files[0], I = window.TableauBlancPiecesImages, moteur = etat.moteur;
    if (!f) return;
    var piece = null;
    try {
        if (f.size <= I.POIDS_SVG_MAX) piece = I.pieceDuSvg(await f.text());
    } catch (err) {
        console.warn('[Tableau blanc] Image SVG illisible :', err && err.name);
    }
    champ.value = '';   // le même fichier peut être choisi de nouveau
    if (!piece) { dire('erreur', MOTS.svgRefuse); return; }
    // Le nom du fichier, sans son extension, devient le nom du signe.
    var nom = String(f.name || '').replace(/\.svg$/i, '').replace(/\s+/g, ' ').trim() || 'Image';
    if (moteur && etat.moteur === moteur) moteur.poserSignes([signeDe(piece, nom)]);
}

/* ----- le texte à indices ----- */

function peindreApercu(canevas, piece) {
    var ctx = canevas.getContext && canevas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canevas.width, canevas.height);
    if (!piece) return;
    var S = window.TableauBlancSignes, signe = signeDe(Object.assign({}, piece, { x: 0, y: 0, a: 0, s: 1, m: 1 }), '');
    var b = S.boite(signe), large = Math.max(1, b[2] - b[0]), haut = Math.max(1, b[3] - b[1]);
    var k = Math.min((canevas.width - 16) / large, (canevas.height - 12) / haut, canevas.height / 46);
    ctx.translate(canevas.width / 2, canevas.height / 2);
    ctx.scale(k, k);
    ctx.translate(-(b[0] + b[2]) / 2, -(b[1] + b[3]) / 2);
    S.peindre(ctx, signe);
}

/**
 * La fenêtre du texte à indices. Le champ est un champ de texte ordinaire ; `fm` est tenu à côté
 * (js/tableau-blanc-formules.js) et l'aperçu montre le résultat.
 * @param {Object|null} depuis - la pièce de texte que l'on réécrit, ou null pour une pièce neuve
 * @returns {Promise<Object|null>} la pièce, ou null si la personne annule
 */
function demanderLeTexte(depuis) {
    return new Promise(function (resoudre) {
        var F = window.TableauBlancFormules, W = MOTS.fenetre, focusPrecedent = document.activeElement;
        var txt = depuis ? String(depuis.txt || '') : '', fm = F.normal(txt, depuis ? depuis.fm : ''), mode = 'n';
        var fond = creer('div', 'modal-overlay actif');
        fond.id = ID_FORMULE;
        fond.setAttribute('role', 'presentation');
        var fenetre = creer('div', 'modal-contenu tableau-formule');
        fenetre.setAttribute('role', 'dialog');
        fenetre.setAttribute('aria-modal', 'true');
        fenetre.setAttribute('aria-labelledby', 'formule-signe-titre');
        var titre = creer('h3', 'modal-titre', W.titre);
        titre.id = 'formule-signe-titre';
        fenetre.appendChild(titre);
        var section = creer('div', 'modal-section');
        section.appendChild(creer('p', '', W.message));
        var etiquette = creer('label', '', W.champ);
        etiquette.htmlFor = 'formule-signe-texte';
        var champ = creer('input', 'controle-form');
        champ.type = 'text';
        champ.id = 'formule-signe-texte';
        champ.maxLength = F.TEXTE_MAX;
        champ.autocomplete = 'off';
        champ.spellcheck = false;
        champ.value = txt;
        section.appendChild(etiquette);
        section.appendChild(champ);
        var outils = creer('div', 'tableau-formule-outils');
        outils.setAttribute('role', 'group');
        outils.setAttribute('aria-label', W.symboles);
        var bIndice = bouton('btn btn-neutre', W.indice), bExposant = bouton('btn btn-neutre', W.exposant);
        bIndice.id = 'formule-signe-indice';
        bExposant.id = 'formule-signe-exposant';
        outils.appendChild(bIndice);
        outils.appendChild(bExposant);
        var symboles = F.SYMBOLES.map(function (c, i) {
            var b = bouton('btn btn-neutre tableau-formule-symbole', c);
            b.id = 'formule-signe-symbole-' + (i + 1);
            outils.appendChild(b);
            return b;
        });
        section.appendChild(outils);
        var apercu = creer('canvas', 'tableau-formule-apercu');
        apercu.id = 'formule-signe-apercu';
        apercu.width = 960;
        apercu.height = 160;
        apercu.setAttribute('role', 'img');
        apercu.setAttribute('aria-label', W.apercu);
        section.appendChild(apercu);
        var refus = creer('p', 'ui-dialogue-refus u-hide', W.requis);
        refus.setAttribute('role', 'alert');
        section.appendChild(refus);
        fenetre.appendChild(section);
        var actions = creer('div', 'modal-actions');
        var annuler = bouton('btn btn-neutre', W.annuler);
        var poser = bouton('btn btn-principal', depuis ? W.enregistrer : W.poser);
        poser.id = 'formule-signe-confirmer';
        actions.appendChild(annuler);
        actions.appendChild(poser);
        fenetre.appendChild(actions);
        fond.appendChild(fenetre);

        function montrer() {
            bIndice.setAttribute('aria-pressed', mode === 'b' ? 'true' : 'false');
            bExposant.setAttribute('aria-pressed', mode === 'h' ? 'true' : 'false');
            fond.dataset.fm = fm;   // pour les bancs : la place de chaque caractère
            peindreApercu(apercu, F.piece(txt, fm, depuis));
        }
        function surSaisie() {
            fm = F.ajuster(txt, fm, champ.value, mode);
            txt = champ.value;
            refus.classList.add('u-hide');
            montrer();
        }
        /** « Indice » ou « Exposant » : des caractères choisis les prennent ; sinon le bouton s'allume pour la suite. */
        function basculer(m) {
            var a = champ.selectionStart, b = champ.selectionEnd;
            if (typeof a === 'number' && typeof b === 'number' && b > a) fm = F.marquer(fm, a, b, m);
            else mode = mode === m ? 'n' : m;
            champ.focus();
            if (typeof a === 'number') champ.setSelectionRange(a, b);
            montrer();
        }
        function inserer(c) {
            var a = typeof champ.selectionStart === 'number' ? champ.selectionStart : champ.value.length;
            var b = typeof champ.selectionEnd === 'number' ? champ.selectionEnd : a;
            if (champ.value.length - (b - a) + c.length > F.TEXTE_MAX) return;
            champ.value = champ.value.slice(0, a) + c + champ.value.slice(b);
            surSaisie();
            champ.focus();
            champ.setSelectionRange(a + c.length, a + c.length);
        }
        var termine = false;
        function repondre(reponse) {
            if (termine) return;
            termine = true;
            document.removeEventListener('keydown', surTouche, true);
            fond.remove();
            if (focusPrecedent && typeof focusPrecedent.focus === 'function') { try { focusPrecedent.focus(); } catch (e) { /* élément détaché */ } }
            resoudre(reponse);
        }
        function confirmer() {
            var piece = F.piece(txt, fm, depuis);
            if (!piece) { refus.classList.remove('u-hide'); champ.focus(); return; }
            repondre(piece);
        }
        function surTouche(e) {
            if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); repondre(null); }
            else if (e.key === 'Enter' && e.target === champ) { e.preventDefault(); confirmer(); }
        }
        // Un bouton ne prend pas le curseur du champ : ce qui y est choisi le reste.
        [bIndice, bExposant].concat(symboles).forEach(function (b) { b.addEventListener('pointerdown', function (e) { e.preventDefault(); }); });
        bIndice.addEventListener('click', function () { basculer('b'); });
        bExposant.addEventListener('click', function () { basculer('h'); });
        symboles.forEach(function (b) { b.addEventListener('click', function () { inserer(b.textContent); }); });
        champ.addEventListener('input', surSaisie);
        annuler.addEventListener('click', function () { repondre(null); });
        poser.addEventListener('click', confirmer);
        fond.addEventListener('click', function (e) { if (e.target === fond) repondre(null); });
        document.addEventListener('keydown', surTouche, true);
        document.body.appendChild(fond);
        montrer();
        champ.focus();
    });
}

async function ajouterFormule() {
    var moteur = etat.moteur;
    var piece = await demanderLeTexte(null);
    if (piece && moteur && etat.moteur === moteur) moteur.poserSignes([signeDe(piece, piece.txt)]);
}

/** « Texte… » : le texte pris est réécrit ; sa place, sa taille et sa couleur restent. */
async function reecrire() {
    var moteur = etat.moteur, F = window.TableauBlancFormules;
    var signe = moteur && moteur.selection().length === 1 ? moteur.selection()[0] : null;
    var avant = signe ? F.texteDe(signe) : null;
    if (!avant) return;
    var piece = await demanderLeTexte(avant);
    if (!piece || etat.moteur !== moteur) return;
    var pris = moteur.selection();
    if (pris.length !== 1 || pris[0].id !== signe.id) return;   // autre chose a été pris entre-temps
    var apres = JSON.parse(JSON.stringify(pris[0]));
    apres.pieces = [piece];
    moteur.remplacerLeSignePris(apres);
}

/* ----- les gestes de la bande ----- */

function ajouter(sorte) {
    if (!etat.moteur) return;
    if (sorte === 'emoji') ajouterEmoji();
    else if (sorte === 'svg') { var f = document.getElementById(ID_FICHIER); if (f) f.click(); }
    else if (sorte === 'formule') ajouterFormule();
    else if (sorte === 'contour') etat.moteur.tracerUnContour();
}

var API = {
    MOTS: MOTS,
    monter: monter,
    demonter: demonter,
    marquer: marquer,
    ajouter: ajouter,
    finir: function (ferme) { if (etat.moteur) etat.moteur.finirLeContour(String(ferme) === '1'); },
    abandonner: function () { if (etat.moteur) etat.moteur.abandonnerLeContour(); },
    retoucher: function () { if (etat.moteur) etat.moteur.retoucherLeContour(!etat.moteur.contour().retouche); },
    changer: function (quoi) { if (etat.moteur) etat.moteur.changerLeContour(String(quoi)); },
    reecrire: reecrire
};
window.TableauBlancAtelierUI = API;
window.tableauBlancAtelierUI = API;   // le nom que lisent les `data-action`

})();
