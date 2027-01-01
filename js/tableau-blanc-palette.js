/* ===============================
   TABLEAU BLANC, lot E2-a (31 déc. 2026) — LA PALETTE DE SIGNES et la bande de l'atelier
   ===============================

   Consigne : CONSIGNE-2026-12-31-lot-E.md, § 4.

   LA PALETTE : flottante et déplaçable (la mécanique des palettes d'Annoter, `travauxOutils.configurerDragPalette`),
   posée du côté de la préférence « côté des palettes ». En tête le menu des collections, dessous les catégories
   repliables. AU TABLEAU ELLE SERT À CHOISIR ET À POSER (décidé le 27 déc.) : toucher un signe le pose au centre de ce
   qui est affiché, pris, prêt à déplacer. On crée et on retouche dans l'atelier. Elle est FERMÉE à l'ouverture d'un
   tableau (supposition S3) et ouverte à l'entrée dans l'atelier.

   LA BANDE DE L'ATELIER : les pièces à poser, « Grouper », « Dégrouper », « Garder comme signe », « Garder comme
   schéma », « Quitter l'atelier ». Elle n'existe que dans l'atelier.

   Ce module ne range rien : il demande, puis passe à js/tableau-blanc-collections.js. Les vignettes sont peintes par
   `TableauBlancSignes.peindre`, seul lecteur des pièces. Les noms viennent de la personne ou d'un codex : posés par
   `textContent`. Aucun emoji, aucun gestionnaire en ligne. Mots à valider par Grégoire : tous dans `MOTS`.

   Ce que l'appareil retient (hors du codex) : la collection affichée et les catégories repliées.

   Dépendances, lues à l'appel : window.TableauBlancCollections, window.TableauBlancSignes, window.TableauBlancAtelier,
   window.travauxOutils, window.travauxVisionneuse, window.travauxDisposition, window.travauxUI, window.notifications,
   window.modelisation, window.tableauBlancSignesUI.
   Banc : tests/integration/tableau-blanc-palette.spec.js.
   =============================== */
(function () {
'use strict';

var ID = 'tableau-palette-signes';
var ID_BANDE = 'model-atelier-bande';
var ID_BARRE_ETAPES = 'model-tableau-etapes';
var CLE_VUE = 'tableauBlancPaletteSignes';
var VIGNETTE = 56;

var MOTS = {
    bouton: 'Signes',
    bulleBouton: 'Montrer ou cacher la palette de signes',
    titre: 'Signes',
    fermer: 'Fermer la palette',
    regler: 'Signes et cat\u00e9gories\u2026',
    collection: 'Collection',
    vide: 'Aucun signe ici pour l\u2019instant.',
    videMesSignes: 'Les signes que tu gardes dans l\u2019atelier paraissent ici.',
    atelier: 'Atelier de signes\u2026',
    bulleAtelier: 'Cr\u00e9er ses propres signes \u00e0 partir de pi\u00e8ces simples',
    poser: 'Poser ',
    bande: 'Atelier de signes',
    pieces: 'Pi\u00e8ces',
    ligne: 'Ligne',
    grouper: 'Grouper',
    bulleGrouper: 'R\u00e9unir ce qui est pris en un seul signe',
    degrouper: 'D\u00e9grouper',
    bulleDegrouper: 'S\u00e9parer le signe pris en ses pi\u00e8ces',
    // Lot E2-b : la poignée de réglage que porte la pièce prise. Mots à valider (consigne § 9).
    poignee: 'Poign\u00e9e',
    bullePoignee: 'La poign\u00e9e de r\u00e9glage que porte la pi\u00e8ce prise, une fois group\u00e9e dans un signe',
    poignees: { '': 'Aucune', pivoter: 'Pivoter', etirer: '\u00c9tirer', ouvrir: 'Ouvrir' },
    // Lot E2-c : les étapes de la surface. Mots à valider (consigne § 9).
    etapePlus: '+ \u00c9tape',
    bulleEtapePlus: 'Ajouter une \u00e9tape, pareille \u00e0 celle-ci, pour y d\u00e9placer, r\u00e9gler ou cacher des signes',
    etapeMoins: 'Supprimer l\u2019\u00e9tape',
    bulleEtapeMoins: 'Supprimer l\u2019\u00e9tape montr\u00e9e',
    cacher: 'Cacher \u00e0 cette \u00e9tape',
    bulleCacher: 'Le signe pris est absent de cette \u00e9tape\u00a0; il reste aux autres',
    absents: function (n) { return 'Absents\u00a0: ' + n; },
    bulleAbsents: 'Les signes absents de cette \u00e9tape. Touche un nom pour le remontrer.',
    etapeAjoutee: function (j) { return ['\u00c9tape ' + j, 'D\u00e9place, r\u00e8gle ou cache des signes\u00a0: l\u2019\u00e9tape ' + (j - 1) + ' ne change pas.']; },
    sansSigne: ['Aucune \u00e9tape ajout\u00e9e', 'Pose d\u2019abord au moins un signe\u00a0: une \u00e9tape dit o\u00f9 sont les signes.'],
    garderSigne: 'Garder comme signe\u2026',
    garderSchema: 'Garder comme sch\u00e9ma\u2026',
    quitter: 'Quitter l\u2019atelier',
    rienDePris: ['Rien \u00e0 garder', 'Prends d\u2019abord, avec l\u2019outil S\u00e9lection, ce qui doit former le signe.'],
    rienNEntre: ['Rien \u00e0 garder', 'Un signe se fait de pi\u00e8ces, de traits du stylo et de textes. Ce qui est pris n\u2019en contient pas.'],
    enDemo: ['Mode d\u00e9monstration', 'En d\u00e9monstration, l\u2019atelier ne garde rien. Quitte la d\u00e9monstration pour garder tes signes.'],
    refuse: ['Signe non gard\u00e9', 'Ce signe n\u2019a pas pu \u00eatre gard\u00e9. Rien n\u2019a \u00e9t\u00e9 chang\u00e9.'],
    garde: function (nom, schema) { return [schema ? 'Sch\u00e9ma gard\u00e9' : 'Signe gard\u00e9', '\u00ab\u00a0' + nom + '\u00a0\u00bb est maintenant dans ta palette.']; },
    fenetre: {
        titreSigne: 'Garder comme signe',
        titreSchema: 'Garder comme sch\u00e9ma',
        messageSigne: 'Ce qui est pris devient un seul signe, rang\u00e9 dans ta palette pour tous tes tableaux.',
        messageSchema: 'Ce qui est pris devient un sch\u00e9ma\u00a0: une disposition de signes qu\u2019on pose d\u2019un bloc, puis qu\u2019on peut d\u00e9verrouiller.',
        nom: 'Nom',
        categorie: 'Cat\u00e9gorie',
        nomRequis: 'Donne un nom \u00e0 ce signe.',
        annuler: 'Annuler',
        garder: 'Garder'
    }
};

var etat = { moteur: null, atelier: false };

function K() { return window.TableauBlancCollections; }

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

/* ----- ce que l'appareil retient ----- */

function lireVue() {
    try {
        var lu = JSON.parse(localStorage.getItem(CLE_VUE) || '{}');
        return lu && typeof lu === 'object' ? lu : {};
    } catch (e) { return {}; }
}

function ecrireVue(change) {
    try {
        var vue = lireVue();
        change(vue);
        localStorage.setItem(CLE_VUE, JSON.stringify(vue));
    } catch (e) { /* stockage refusé : la palette repartira de la première collection */ }
}

/** L'aimant du tableau (lot E2-b) : allumé, sauf si on l'a éteint sur cet appareil. */
function aimantAllume() { return lireVue().aimant !== false; }

function basculerAimant() {
    var allume = !aimantAllume();
    ecrireVue(function (vue) { vue.aimant = allume; });
    return allume;
}

/** La collection affichée : celle qu'on a choisie si elle existe encore, sinon la première. */
function collectionAffichee() {
    var toutes = K().collections(), voulue = lireVue().collection;
    return toutes.some(function (c) { return c.id === voulue; }) ? voulue : (toutes[0] ? toutes[0].id : '');
}

/* ----- la vignette d'un signe ----- */

/**
 * Un petit canevas où le signe tient en entier, peint par le seul lecteur des pièces.
 * @param {Object} signe
 * @param {number} [cote] - le côté, en pixels d'écran
 */
function vignette(signe, cote) {
    cote = cote || VIGNETTE;
    var S = window.TableauBlancSignes;
    var densite = Math.min(2, window.devicePixelRatio || 1);
    var canevas = creer('canvas', 'tableau-signe-vignette');
    canevas.width = canevas.height = Math.round(cote * densite);
    canevas.style.width = canevas.style.height = cote + 'px';
    canevas.setAttribute('aria-hidden', 'true');
    var ctx = canevas.getContext && canevas.getContext('2d');
    if (!ctx) return canevas;
    var b = S.boite(signe), large = Math.max(1, b[2] - b[0]), haut = Math.max(1, b[3] - b[1]);
    var k = Math.min((cote - 8) / large, (cote - 8) / haut, 1.5) * densite;
    var peindre = function () {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canevas.width, canevas.height);
        ctx.translate(canevas.width / 2, canevas.height / 2);
        ctx.scale(k, k);
        ctx.translate(-(b[0] + b[2]) / 2, -(b[1] + b[3]) / 2);
        S.peindre(ctx, signe);
    };
    peindre();
    // Lot E2-d : l'image d'un emoji ou d'un SVG se décode après coup ; la vignette se repeint quand elle arrive.
    var I = window.TableauBlancPiecesImages;
    if (I && I.enAttente()) {
        var finir = I.ecouter(function () {
            peindre();
            if (!I.enAttente()) finir();
        });
    }
    return canevas;
}

/* ----- la palette ----- */

function palette() { return document.getElementById(ID); }
function estOuverte() { return !!palette(); }

function marquerBouton() {
    var b = document.getElementById('model-btn-signes');
    if (b) b.setAttribute('aria-pressed', estOuverte() ? 'true' : 'false');
}

function enTete() {
    var barre = creer('div', 'palette-flottante-barre');
    var gauche = creer('div', 'palette-barre-gauche');
    var titre = creer('span', 'palette-flottante-titre');
    var grip = creer('span', 'palette-grip', '\u283F');
    grip.setAttribute('aria-hidden', 'true');
    titre.appendChild(grip);
    titre.appendChild(document.createTextNode(MOTS.titre));
    gauche.appendChild(titre);
    var droite = creer('div', 'palette-barre-droite');
    var fermer = bouton('palette-flottante-toggle', '\u00d7', 'tableauBlancPalette.basculer');
    fermer.id = 'tableau-signes-fermer';
    fermer.title = MOTS.fermer;
    fermer.setAttribute('aria-label', MOTS.fermer);
    droite.appendChild(fermer);
    barre.appendChild(gauche);
    barre.appendChild(droite);
    return barre;
}

function menuDesCollections(choisie) {
    var boite = creer('div', 'tableau-signes-collection');
    var select = creer('select', 'controle-form');
    select.id = 'tableau-signes-collection';
    select.setAttribute('aria-label', MOTS.collection);
    K().collections().forEach(function (c) {
        var o = creer('option', '', c.nom);
        o.value = c.id;
        o.selected = c.id === choisie;
        select.appendChild(o);
    });
    select.addEventListener('change', function () {
        ecrireVue(function (v) { v.collection = select.value; });
        remplir();
    });
    boite.appendChild(select);
    return boite;
}

function caseDuSigne(ligne) {
    var b = bouton('tableau-signe', undefined, 'tableauBlancPalette.poser', ligne.id);
    b.title = MOTS.poser + ligne.nom;
    b.dataset.signe = ligne.id;
    if (ligne.schema) b.classList.add('tableau-signe--schema');
    b.appendChild(vignette(ligne.signe, ligne.schema ? VIGNETTE * 2 : VIGNETTE));
    b.appendChild(creer('span', 'tableau-signe-nom', ligne.nom));
    return b;
}

function blocDeLaCategorie(categorie, repliees) {
    var bloc = creer('section', 'tableau-signes-categorie');
    bloc.dataset.categorie = categorie.id;
    var repliee = !!repliees[categorie.id];
    var tete = bouton('tableau-signes-tete', undefined, 'tableauBlancPalette.replier', categorie.id);
    tete.setAttribute('aria-expanded', repliee ? 'false' : 'true');
    var fleche = creer('span', 'tableau-signes-fleche', repliee ? '\u25B8' : '\u25BE');
    fleche.setAttribute('aria-hidden', 'true');
    tete.appendChild(fleche);
    tete.appendChild(creer('span', '', categorie.nom));
    tete.appendChild(creer('span', 'tableau-signes-compte', String(categorie.signes.length)));
    bloc.appendChild(tete);
    if (repliee) return bloc;
    if (!categorie.signes.length) {
        bloc.appendChild(creer('p', 'tableau-signes-vide', categorie.id === K().MES_SIGNES ? MOTS.videMesSignes : MOTS.vide));
        return bloc;
    }
    var grille = creer('div', 'tableau-signes-grille');
    categorie.signes.forEach(function (l) { grille.appendChild(caseDuSigne(l)); });
    bloc.appendChild(grille);
    return bloc;
}

/** Redessine le contenu de la palette ouverte (après un choix de collection, un signe gardé, un rangement). */
function remplir() {
    var p = palette();
    if (!p) return;
    var contenu = p.querySelector('.palette-flottante-contenu');
    var choisie = collectionAffichee(), repliees = lireVue().repliees || {};
    contenu.textContent = '';
    contenu.appendChild(menuDesCollections(choisie));
    // Une catégorie vide ne prend pas de place, sauf « Mes signes » : c'est là qu'on apprend d'où viennent les siens.
    K().palette(choisie).filter(function (c) { return c.signes.length > 0 || c.id === K().MES_SIGNES; })
        .forEach(function (c) { contenu.appendChild(blocDeLaCategorie(c, repliees)); });
    var pied = creer('div', 'tableau-signes-pied');
    var regler = bouton('btn btn-neutre btn-compact', MOTS.regler, 'tableauBlancSignesUI.ouvrir');
    regler.id = 'tableau-signes-regler';
    pied.appendChild(regler);
    if (!etat.atelier) {
        var atelier = bouton('btn btn-neutre btn-compact', MOTS.atelier, 'modelisation.ouvrirAtelier');
        atelier.id = 'tableau-signes-atelier';
        atelier.title = MOTS.bulleAtelier;
        pied.appendChild(atelier);
    }
    contenu.appendChild(pied);
}

function ouvrir() {
    if (estOuverte() || !etat.moteur) return;
    var cadre = window.travauxVisionneuse.cadreAffiche();
    if (!cadre) return;
    var p = creer('div', 'palette-flottante tableau-palette-signes');
    p.id = ID;
    p.setAttribute('role', 'region');
    p.setAttribute('aria-label', MOTS.titre);
    p.appendChild(enTete());
    p.appendChild(creer('div', 'palette-flottante-contenu'));
    p.style.top = etat.atelier ? '116px' : '60px';   // sous les boutons posés sur le tableau, ou sous la bande de l'atelier
    var aGauche = !!(window.travauxDisposition && window.travauxDisposition.palettesAGauche());
    p.style[aGauche ? 'left' : 'right'] = '12px';
    p.style[aGauche ? 'right' : 'left'] = 'auto';
    cadre.zone.appendChild(p);
    if (window.travauxDisposition) window.travauxDisposition.noterOuverture(p);
    window.travauxOutils.configurerDragPalette(p, cadre.zone);
    remplir();
    marquerBouton();
}

function fermer() {
    var p = palette();
    if (p) p.remove();
    marquerBouton();
}

function basculer() {
    if (estOuverte()) fermer(); else ouvrir();
}

/** Replie ou déplie une catégorie ; l'appareil s'en souvient. */
function replier(categorieId) {
    ecrireVue(function (v) {
        v.repliees = v.repliees && typeof v.repliees === 'object' ? v.repliees : {};
        if (v.repliees[categorieId]) delete v.repliees[categorieId]; else v.repliees[categorieId] = true;
    });
    remplir();
}

/** Toucher un signe : il se pose au centre de ce qui est affiché, pris. Le moteur dit lui-même un trimestre clos. */
function poser(id) {
    var signe = K().signeDe(String(id));
    if (!signe || !etat.moteur) return;
    etat.moteur.poserSignes([signe]);
}

/* ----- la bande de l'atelier ----- */

function menuDesLignes() {
    var menu = creer('div', 'actions-menu');
    var b = bouton('travaux-btn-zoom', MOTS.ligne + ' ');
    b.id = 'model-atelier-ligne';
    b.setAttribute('aria-haspopup', 'true');
    var fleche = creer('span', 'barre2-fleche', '\u25BE');
    fleche.setAttribute('aria-hidden', 'true');
    b.appendChild(fleche);
    var liste = creer('div', 'actions-dropdown');
    liste.id = 'model-atelier-ligne-dropdown';
    window.TableauBlancAtelier.PIECES.filter(function (p) { return p.piece.t === 'ligne'; }).forEach(function (p) {
        liste.appendChild(bouton('actions-item', p.nom, 'tableauBlancPalette.poserPiece', p.sorte));
    });
    menu.appendChild(b);
    menu.appendChild(liste);
    return menu;
}

/** Lot E2-b : le menu « Poignée », pour la pièce ou le signe pris seul. */
function menuDesPoignees() {
    var menu = creer('div', 'actions-menu');
    var b = bouton('travaux-btn-zoom', '');
    b.id = 'model-atelier-poignee';
    b.title = MOTS.bullePoignee;
    b.setAttribute('aria-haspopup', 'true');
    var nom = creer('span', '', MOTS.poignee);
    nom.id = 'model-atelier-poignee-nom';
    var fleche = creer('span', 'barre2-fleche', ' \u25BE');
    fleche.setAttribute('aria-hidden', 'true');
    b.appendChild(nom);
    b.appendChild(fleche);
    var liste = creer('div', 'actions-dropdown');
    liste.id = 'model-atelier-poignee-dropdown';
    menu.appendChild(b);
    menu.appendChild(liste);
    return menu;
}

/** Le bouton dit la poignée du signe pris ; sa liste offre celles que ce signe peut porter. */
function marquerLaPoignee(moteur) {
    var b = document.getElementById('model-atelier-poignee'), liste = document.getElementById('model-atelier-poignee-dropdown');
    var nom = document.getElementById('model-atelier-poignee-nom');
    if (!b || !liste || !nom) return;
    var etatPoignee = moteur.poigneeDuSignePris();
    b.disabled = !etatPoignee || etatPoignee.fixe;
    nom.textContent = etatPoignee ? MOTS.poignee + '\u00a0: ' + MOTS.poignees[etatPoignee.valeur] : MOTS.poignee;
    liste.replaceChildren();
    if (!etatPoignee || etatPoignee.fixe) return;
    etatPoignee.choix.forEach(function (sorte) {
        var choix = bouton('actions-item', MOTS.poignees[sorte], 'tableauBlancPalette.donnerPoignee', sorte || 'aucune');
        choix.setAttribute('aria-pressed', sorte === etatPoignee.valeur ? 'true' : 'false');
        liste.appendChild(choix);
    });
}

function donnerPoignee(sorte) {
    if (etat.moteur && etat.atelier) etat.moteur.donnerPoignee(sorte === 'aucune' ? '' : String(sorte));
}

function monterLaBande() {
    var cadre = window.travauxVisionneuse.cadreAffiche();
    if (!cadre || document.getElementById(ID_BANDE)) return;
    var bande = creer('div', 'tableau-atelier-bande');
    bande.id = ID_BANDE;
    bande.setAttribute('role', 'group');
    bande.setAttribute('aria-label', MOTS.bande);
    bande.appendChild(creer('span', 'tableau-atelier-nom', MOTS.bande));
    window.TableauBlancAtelier.PIECES.filter(function (p) { return p.piece.t !== 'ligne'; }).forEach(function (p) {
        bande.appendChild(bouton('travaux-btn-zoom', p.nom, 'tableauBlancPalette.poserPiece', p.sorte));
    });
    var lignes = menuDesLignes();
    bande.appendChild(lignes);
    // Lot E2-d : « Autres pièces » (emoji, image SVG, texte à indices, contour à points) et le groupe du contour.
    var autres = window.TableauBlancAtelierUI.monter();
    bande.appendChild(autres.menu);
    var grouper = bouton('travaux-btn-zoom', MOTS.grouper, 'tableauBlancPalette.grouper');
    grouper.id = 'model-atelier-grouper';
    grouper.title = MOTS.bulleGrouper;
    var degrouper = bouton('travaux-btn-zoom', MOTS.degrouper, 'tableauBlancPalette.degrouper');
    degrouper.id = 'model-atelier-degrouper';
    degrouper.title = MOTS.bulleDegrouper;
    var signe = bouton('travaux-btn-zoom', MOTS.garderSigne, 'tableauBlancPalette.garderSigne');
    signe.id = 'model-atelier-garder-signe';
    var schema = bouton('travaux-btn-zoom', MOTS.garderSchema, 'tableauBlancPalette.garderSchema');
    schema.id = 'model-atelier-garder-schema';
    var quitter = bouton('travaux-btn-zoom tableau-atelier-quitter', MOTS.quitter, 'modelisation.fermerAtelier');
    quitter.id = 'model-atelier-quitter';
    var poignees = menuDesPoignees();
    var plus = bouton('travaux-btn-zoom', MOTS.etapePlus, 'tableauBlancPalette.ajouterEtape');
    plus.id = 'model-atelier-etape-plus';
    plus.title = MOTS.bulleEtapePlus;
    var moins = bouton('travaux-btn-zoom u-hide', MOTS.etapeMoins, 'tableauBlancPalette.retirerEtape');
    moins.id = 'model-atelier-etape-moins';
    moins.title = MOTS.bulleEtapeMoins;
    var cacher = bouton('travaux-btn-zoom u-hide', MOTS.cacher, 'tableauBlancPalette.cacherALEtape');
    cacher.id = 'model-atelier-cacher';
    cacher.title = MOTS.bulleCacher;
    var absents = menuDesAbsents();
    [autres.groupe, grouper, degrouper, poignees, plus, moins, cacher, absents, signe, schema, quitter].forEach(function (b) { bande.appendChild(b); });
    // La barre des étapes (posée sur le tableau par js/tableau-blanc-menu.js) vient dans la bande, après « Supprimer
    // l'étape » : dans l'atelier le haut est pris, et le bas de la scène peut passer sous l'écran.
    var barre = document.getElementById(ID_BARRE_ETAPES);
    if (barre) bande.insertBefore(barre, cacher);
    cadre.zone.appendChild(bande);
    window.travauxUI.configurerMenuDeroulant(absents.firstChild, absents.lastChild);
    window.travauxUI.configurerMenuDeroulant(lignes.firstChild, lignes.lastChild);
    window.travauxUI.configurerMenuDeroulant(autres.menu.firstChild, autres.menu.lastChild);
    window.travauxUI.configurerMenuDeroulant(poignees.firstChild, poignees.lastChild);
}

/** Lot E2-c : « Absents : n », la liste des signes absents de l'étape montrée ; toucher un nom le remontre. */
function menuDesAbsents() {
    var menu = creer('div', 'actions-menu u-hide');
    menu.id = 'model-atelier-absents-menu';
    var b = bouton('travaux-btn-zoom', '');
    b.id = 'model-atelier-absents';
    b.title = MOTS.bulleAbsents;
    b.setAttribute('aria-haspopup', 'true');
    var nom = creer('span', '', MOTS.absents(0));
    nom.id = 'model-atelier-absents-nom';
    var fleche = creer('span', 'barre2-fleche', ' \u25BE');
    fleche.setAttribute('aria-hidden', 'true');
    b.appendChild(nom);
    b.appendChild(fleche);
    var liste = creer('div', 'actions-dropdown');
    liste.id = 'model-atelier-absents-dropdown';
    menu.appendChild(b);
    menu.appendChild(liste);
    return menu;
}

/** Les boutons d'étapes de la bande suivent la surface : « Supprimer », « Cacher » et « Absents » seulement s'il y a des étapes. */
function marquerLesEtapes(moteur) {
    var e = moteur.etapes();
    var montrer = function (id, oui) { var el = document.getElementById(id); if (el) el.classList.toggle('u-hide', !oui); return el; };
    montrer('model-atelier-etape-moins', !!e.surface);
    var cacher = montrer('model-atelier-cacher', !!e.surface);
    if (cacher) cacher.disabled = !e.peutCacher;
    var menu = montrer('model-atelier-absents-menu', e.absents.length > 0);
    var nom = document.getElementById('model-atelier-absents-nom'), liste = document.getElementById('model-atelier-absents-dropdown');
    if (!menu || !nom || !liste) return;
    nom.textContent = MOTS.absents(e.absents.length);
    liste.replaceChildren();
    e.absents.forEach(function (o) {
        liste.appendChild(bouton('actions-item', o.nom || MOTS.titre, 'tableauBlancPalette.remontrerALEtape', o.id));
    });
}

function ajouterEtape() {
    if (!etat.moteur || !etat.atelier) return;
    if (!etat.moteur.ajouterEtape()) { dire('info', MOTS.sansSigne); return; }
    dire('info', MOTS.etapeAjoutee(etat.moteur.etapes().surface.j + 1));
}
function retirerEtape() { if (etat.moteur && etat.atelier) etat.moteur.retirerEtape(); }
function cacherALEtape() { if (etat.moteur && etat.atelier) etat.moteur.cacherALEtape(); }
function remontrerALEtape(id) { if (etat.moteur && etat.atelier) etat.moteur.remontrerALEtape(String(id)); }

/** Les boutons de la bande suivent ce qui est pris (appelé par la Modélisation à chaque changement). */
function marquerAtelier(moteur) {
    var peutGrouper = moteur.peutGrouper();
    var regle = { 'model-atelier-grouper': !peutGrouper || moteur.selection().length < 2, 'model-atelier-degrouper': !moteur.peutDegrouper(),
        'model-atelier-garder-signe': !peutGrouper, 'model-atelier-garder-schema': !peutGrouper };
    Object.keys(regle).forEach(function (id) {
        var b = document.getElementById(id);
        if (b) b.disabled = regle[id];
    });
    marquerLaPoignee(moteur);
    marquerLesEtapes(moteur);
    window.TableauBlancAtelierUI.marquer(moteur);
}

function poserPiece(sorte) {
    var signe = window.TableauBlancAtelier.pieceNeuve(String(sorte));
    if (signe && etat.moteur) etat.moteur.poserSignes([signe]);
}

function grouper() { if (etat.moteur && etat.atelier) etat.moteur.grouperSelection(); }
function degrouper() { if (etat.moteur && etat.atelier) etat.moteur.degrouperSelection(); }

/* ----- garder comme signe, garder comme schéma ----- */

/**
 * La fenêtre de « Garder » : un nom, et pour un signe sa catégorie.
 * @returns {Promise<{nom: string, categorie: string}|null>}
 */
function demanderCommentGarder(schema, nomPropose) {
    return new Promise(function (resoudre) {
        var F = MOTS.fenetre, focusPrecedent = document.activeElement;
        var fond = creer('div', 'modal-overlay actif');
        fond.id = 'overlay-garder-signe';
        fond.setAttribute('role', 'presentation');
        var fenetre = creer('div', 'modal-contenu tableau-garder-signe');
        fenetre.setAttribute('role', 'dialog');
        fenetre.setAttribute('aria-modal', 'true');
        fenetre.setAttribute('aria-labelledby', 'garder-signe-titre');
        var titre = creer('h3', 'modal-titre', schema ? F.titreSchema : F.titreSigne);
        titre.id = 'garder-signe-titre';
        fenetre.appendChild(titre);
        var section = creer('div', 'modal-section');
        section.appendChild(creer('p', '', schema ? F.messageSchema : F.messageSigne));
        var lNom = creer('label', '', F.nom);
        lNom.htmlFor = 'garder-signe-nom';
        var nom = creer('input', 'controle-form');
        nom.type = 'text';
        nom.id = 'garder-signe-nom';
        nom.maxLength = 80;
        nom.value = nomPropose || '';
        section.appendChild(lNom);
        section.appendChild(nom);
        var categorie = null;
        if (!schema) {
            var lCat = creer('label', '', F.categorie);
            lCat.htmlFor = 'garder-signe-categorie';
            categorie = creer('select', 'controle-form');
            categorie.id = 'garder-signe-categorie';
            var R = K().lireReglages();
            [{ id: K().MES_SIGNES, nom: K().MOTS.mesSignes }].concat(R.categories).forEach(function (c) {
                var o = creer('option', '', String(c.nom || ''));
                o.value = c.id;
                categorie.appendChild(o);
            });
            section.appendChild(lCat);
            section.appendChild(categorie);
        }
        var refus = creer('p', 'ui-dialogue-refus u-hide', F.nomRequis);
        refus.setAttribute('role', 'alert');
        section.appendChild(refus);
        fenetre.appendChild(section);
        var actions = creer('div', 'modal-actions');
        var annuler = bouton('btn btn-neutre', F.annuler);
        var garder = bouton('btn btn-principal', F.garder);
        garder.id = 'garder-signe-confirmer';
        actions.appendChild(annuler);
        actions.appendChild(garder);
        fenetre.appendChild(actions);
        fond.appendChild(fenetre);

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
            var saisi = nom.value.replace(/\s+/g, ' ').trim();
            if (!saisi) { refus.classList.remove('u-hide'); nom.focus(); return; }
            repondre({ nom: saisi, categorie: categorie ? categorie.value : K().SCHEMAS });
        }
        function surTouche(e) {
            if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); repondre(null); }
            else if (e.key === 'Enter' && e.target === nom) { e.preventDefault(); confirmer(); }
        }
        annuler.addEventListener('click', function () { repondre(null); });
        garder.addEventListener('click', confirmer);
        fond.addEventListener('click', function (e) { if (e.target === fond) repondre(null); });
        document.addEventListener('keydown', surTouche, true);
        document.body.appendChild(fond);
        nom.focus();
        nom.select();
    });
}

/**
 * « Garder comme signe » ou « Garder comme schéma » : on demande d'abord (annuler ne change rien à la surface), puis ce
 * qui est pris est groupé sur la surface et une copie entre dans la palette.
 */
async function garder(schema) {
    var moteur = etat.moteur;
    if (!moteur || !etat.atelier) return;
    if (K().estEnDemo()) { dire('info', MOTS.enDemo); return; }
    if (!moteur.selection().length) { dire('info', MOTS.rienDePris); return; }
    if (!moteur.peutGrouper()) { dire('info', MOTS.rienNEntre); return; }
    var pris = moteur.selection();
    var reponse = await demanderCommentGarder(schema, pris.length === 1 && pris[0].nom ? String(pris[0].nom) : '');
    if (!reponse || etat.moteur !== moteur) return;
    // Sur une surface à étapes, garder ne la change pas : on y continue ses étapes (lot E2-c).
    var signe = moteur.grouperSelection({ nom: reponse.nom, bloc: schema, sansPoser: !!moteur.etapes().surface });
    if (!signe) { dire('info', MOTS.rienNEntre); return; }
    // Un signe se fait de l'étape qu'on voit ; seul un schéma emporte les étapes (js/tableau-blanc-objets.js, `grouper`).
    var fiche = K().garder(signe, { nom: reponse.nom, categorie: reponse.categorie, schema: schema });
    if (!fiche) { dire('erreur', MOTS.refuse); return; }
    if (window.annoncerEcritureUsager) window.annoncerEcritureUsager(K().CLE_SIGNES, { geste: schema ? MOTS.fenetre.titreSchema : MOTS.fenetre.titreSigne });
    dire('succes', MOTS.garde(fiche.nom, schema));
    remplir();
}

/* ----- ce que la Modélisation annonce ----- */

/** Un tableau (ou l'atelier) vient de s'ouvrir. La palette est fermée au départ (`surFermeture` l'a retirée), sauf dans l'atelier. */
function surOuverture(contexte) {
    etat.moteur = contexte.moteur;
    etat.atelier = !!contexte.atelier;
    var cadre = window.travauxVisionneuse.cadreAffiche();
    if (cadre) cadre.conteneur.classList.toggle('tableau-en-atelier', etat.atelier);
    if (etat.atelier) { monterLaBande(); ouvrir(); marquerAtelier(contexte.moteur); }
}

function surFermeture() {
    fermer();
    var bande = document.getElementById(ID_BANDE);
    // La barre des étapes retourne sur le tableau avant que la bande s'en aille.
    var barre = document.getElementById(ID_BARRE_ETAPES), sur = document.getElementById('model-tableau-sur');
    if (bande && barre && sur && bande.contains(barre)) sur.insertBefore(barre, sur.firstChild);
    if (bande) bande.remove();
    window.TableauBlancAtelierUI.demonter();
    document.querySelectorAll('.tableau-en-atelier').forEach(function (el) { el.classList.remove('tableau-en-atelier'); });
    etat.moteur = null;
    etat.atelier = false;
}

/** Le bouton « Signes », sur le tableau (js/tableau-blanc-menu.js le pose avec « Cacher ce qui est écrit »). */
function htmlDuBouton() {
    return '<button type="button" class="travaux-btn-zoom tableau-btn-bascule" id="model-btn-signes" data-action="tableauBlancPalette.basculer" aria-pressed="false" title="' + MOTS.bulleBouton + '">' + MOTS.bouton + '</button>';
}

var API = {
    MOTS: MOTS,
    htmlDuBouton: htmlDuBouton,
    vignette: vignette,
    surOuverture: surOuverture,
    surFermeture: surFermeture,
    marquerAtelier: marquerAtelier,
    basculer: basculer,
    estOuverte: estOuverte,
    rafraichir: remplir,
    replier: replier,
    poser: poser,
    poserPiece: poserPiece,
    grouper: grouper,
    degrouper: degrouper,
    donnerPoignee: donnerPoignee,
    ajouterEtape: ajouterEtape,
    retirerEtape: retirerEtape,
    cacherALEtape: cacherALEtape,
    remontrerALEtape: remontrerALEtape,
    aimantAllume: aimantAllume,
    basculerAimant: basculerAimant,
    garderSigne: function () { return garder(false); },
    garderSchema: function () { return garder(true); }
};
window.TableauBlancPalette = API;
window.tableauBlancPalette = API;   // le nom que lisent les `data-action`

})();
