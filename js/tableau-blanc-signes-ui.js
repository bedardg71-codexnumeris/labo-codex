/* ===============================
   TABLEAU BLANC, lot E2-a (31 déc. 2026) — LA FENÊTRE « SIGNES ET CATÉGORIES »
   ===============================

   Consigne : CONSIGNE-2026-12-31-lot-E.md, § 4. Sur le modèle de la fenêtre des tampons : créer, nommer, afficher,
   ordonner. On y range la palette ; on ne dessine rien ici (c'est l'atelier).

   Par collection : ses catégories dans l'ordre de la palette, chacune avec ses signes.
     - une catégorie FOURNIE se montre ou se cache ; ses signes se retirent de la palette et se remettent ;
     - une catégorie À SOI se nomme, monte, descend, se place dans une collection ou partout, se supprime ;
     - un signe À SOI se nomme, monte, descend, change de catégorie, se supprime.
   ⛔ Supprimer une catégorie ne perd aucun signe (ils passent à « Mes signes ») ; un signe fourni retiré peut être remis.
   Supprimer un signe à soi est le seul geste sans retour : il est confirmé.

   Ce module ne range rien : il demande, puis passe à js/tableau-blanc-collections.js. Les noms viennent de la personne
   ou d'un codex : posés par `textContent`. Aucun emoji, aucun gestionnaire en ligne. Mots à valider : tous dans `MOTS`.

   Dépendances, lues à l'appel : window.TableauBlancCollections, window.TableauBlancPalette, window.uiDialogues,
   window.notifications.
   Banc : tests/integration/tableau-blanc-palette.spec.js.
   =============================== */
(function () {
'use strict';

var ID = 'modalSignesEtCategories';
var PARTOUT = '';

var MOTS = {
    titre: 'Signes et cat\u00e9gories',
    message: 'Range ta palette de signes\u00a0: ce qui s\u2019y montre, dans quel ordre et sous quel nom. Pour dessiner un signe, passe par l\u2019atelier.',
    collection: 'Collection',
    nouvelleCollection: 'Nouvelle collection\u2026',
    renommerCollection: 'Renommer la collection',
    supprimerCollection: 'Supprimer la collection',
    nouvelleCategorie: 'Nouvelle cat\u00e9gorie\u2026',
    fournie: 'Fournie par Luciole',
    partout: 'Dans toutes les collections',
    parait: 'Para\u00eet dans',
    afficher: 'Afficher dans la palette',
    monter: 'Monter',
    descendre: 'Descendre',
    renommer: 'Renommer',
    supprimer: 'Supprimer',
    retirer: 'Retirer de la palette',
    remettre: 'Remettre',
    ranger: 'Cat\u00e9gorie',
    retires: 'Signes retir\u00e9s de la palette',
    vide: 'Aucun signe.',
    fermer: 'Fermer',
    enDemo: 'En d\u00e9monstration, la palette ne se range pas\u00a0: rien n\u2019est gard\u00e9.',
    saisie: {
        collection: ['Nouvelle collection', 'Nom de la collection\u00a0:'],
        renommerCollection: ['Renommer la collection', 'Nom de la collection\u00a0:'],
        categorie: ['Nouvelle cat\u00e9gorie', 'Nom de la cat\u00e9gorie\u00a0:'],
        renommerCategorie: ['Renommer la cat\u00e9gorie', 'Nom de la cat\u00e9gorie\u00a0:'],
        renommerSigne: ['Renommer le signe', 'Nom du signe\u00a0:'],
        nomRequis: 'Donne un nom.'
    },
    supprimerSigne: {
        titre: 'Supprimer ce signe\u00a0?',
        message: function (nom) { return '\u00ab\u00a0' + nom + '\u00a0\u00bb sera supprim\u00e9 de ta palette. Ceux que tu as d\u00e9j\u00e0 pos\u00e9s sur des tableaux y restent.'; },
        confirmer: 'Supprimer'
    },
    supprimerCategorie: {
        titre: 'Supprimer cette cat\u00e9gorie\u00a0?',
        message: function (nom) { return 'La cat\u00e9gorie \u00ab\u00a0' + nom + '\u00a0\u00bb sera supprim\u00e9e. Ses signes ne sont pas perdus\u00a0: ils passent dans \u00ab\u00a0Mes signes\u00a0\u00bb.'; },
        confirmer: 'Supprimer la cat\u00e9gorie'
    },
    supprimerLaCollection: {
        titre: 'Supprimer cette collection\u00a0?',
        message: function (nom) { return 'La collection \u00ab\u00a0' + nom + '\u00a0\u00bb sera supprim\u00e9e. Ses cat\u00e9gories et leurs signes ne sont pas perdus\u00a0: ils para\u00eetront dans toutes les collections.'; },
        confirmer: 'Supprimer la collection'
    },
    // Lot E2-d : partager, comme les tampons. Mots à valider (consigne § 9).
    exporter: 'Exporter',
    bulleExporterSigne: 'T\u00e9l\u00e9charger ce signe dans un fichier \u00e0 partager',
    bulleExporterCategorie: 'T\u00e9l\u00e9charger les signes de cette cat\u00e9gorie dans un fichier \u00e0 partager',
    exporterCollection: 'Exporter la collection',
    exporterTout: 'Exporter tous mes signes',
    importer: 'Importer des signes\u2026',
    licence: 'Les signes partag\u00e9s portent ton nom et la licence CC BY-NC-SA 4.0. Assure-toi d\u2019avoir les droits sur les images que tu y as mises.',
    par: function (auteur) { return 'par ' + auteur; },
    geste: 'Ranger la palette de signes'
};

var collectionChoisie = null;

function K() { return window.TableauBlancCollections; }

function creer(balise, classe, texte) {
    var el = document.createElement(balise);
    if (classe) el.className = classe;
    if (texte !== undefined) el.textContent = texte;
    return el;
}

function bouton(texte, geste, param, param2) {
    var b = creer('button', 'btn btn-neutre btn-compact', texte);
    b.type = 'button';
    b.dataset.geste = geste;
    if (param !== undefined) b.dataset.id = param;
    if (param2 !== undefined) b.dataset.sens = param2;
    return b;
}

function fenetre() { return document.getElementById(ID); }

/** Après une écriture : le codex l'apprend, la fenêtre et la palette se redessinent. */
function apres(issue, laquelle) {
    if (issue === null || issue === undefined || issue === false) return false;
    if (window.annoncerEcritureUsager) window.annoncerEcritureUsager(laquelle || K().CLE_REGLAGES, { geste: MOTS.geste });
    afficher();
    if (window.TableauBlancPalette) window.TableauBlancPalette.rafraichir();
    return true;
}

function demanderNom(mots, valeur) {
    return window.uiDialogues.demanderSaisie({
        titre: mots[0], message: mots[1], valeurInitiale: valeur || '',
        valider: function (v) { return String(v || '').trim() ? '' : MOTS.saisie.nomRequis; }
    });
}

function confirmer(mots, nom) {
    return window.uiDialogues.confirmerAction({ titre: mots.titre, message: mots.message(nom), texteAnnuler: 'Annuler', texteConfirmer: mots.confirmer, variante: 'danger' });
}

/* ----- les rangées ----- */

function rangeeDuSigne(ligne, categories) {
    var r = creer('li', 'signes-rangee');
    r.dataset.signe = ligne.id;
    r.appendChild(window.TableauBlancPalette.vignette(ligne.signe, 40));
    r.appendChild(creer('span', 'signes-rangee-nom', ligne.nom));
    // Un signe reçu garde le nom de son auteur·e (lot E2-d).
    if (ligne.auteur) r.appendChild(creer('span', 'signes-marque signes-auteur', MOTS.par(ligne.auteur)));
    var gestes = creer('span', 'signes-rangee-gestes');
    if (ligne.fourni) gestes.appendChild(bouton(MOTS.retirer, 'retirerSigne', ligne.id));
    else {
        if (!ligne.schema) {
            var select = creer('select', 'controle-form signes-rangee-categorie');
            select.setAttribute('aria-label', MOTS.ranger);
            select.dataset.geste = 'rangerSigne';
            select.dataset.id = ligne.id;
            categories.forEach(function (c) {
                var o = creer('option', '', c.nom);
                o.value = c.id;
                o.selected = c.id === ligne.categorie;
                select.appendChild(o);
            });
            gestes.appendChild(select);
        }
        gestes.appendChild(bouton(MOTS.monter, 'deplacerSigne', ligne.id, '-1'));
        gestes.appendChild(bouton(MOTS.descendre, 'deplacerSigne', ligne.id, '1'));
        gestes.appendChild(bouton(MOTS.renommer, 'renommerSigne', ligne.id));
        var exporter = bouton(MOTS.exporter, 'exporterSigne', ligne.id);
        exporter.title = MOTS.bulleExporterSigne;
        gestes.appendChild(exporter);
        gestes.appendChild(bouton(MOTS.supprimer, 'supprimerSigne', ligne.id));
    }
    r.appendChild(gestes);
    return r;
}

function menuDePlace(categorie, collections) {
    var select = creer('select', 'controle-form signes-categorie-place');
    select.setAttribute('aria-label', MOTS.parait);
    select.dataset.geste = 'placerCategorie';
    select.dataset.id = categorie.id;
    [{ id: PARTOUT, nom: MOTS.partout }].concat(collections).forEach(function (c) {
        var o = creer('option', '', c.nom);
        o.value = c.id;
        o.selected = categorie.partout ? c.id === PARTOUT : c.id === collectionChoisie;
        select.appendChild(o);
    });
    return select;
}

function blocDeLaCategorie(categorie, contexte) {
    var bloc = creer('section', 'signes-categorie');
    bloc.dataset.categorie = categorie.id;
    var tete = creer('div', 'signes-categorie-tete');
    tete.appendChild(creer('h4', 'signes-categorie-nom', categorie.nom));
    if (categorie.fournie) tete.appendChild(creer('span', 'signes-marque', MOTS.fournie));
    var montre = creer('label', 'signes-categorie-montre');
    var coche = creer('input');
    coche.type = 'checkbox';
    coche.checked = !categorie.cachee;
    coche.dataset.geste = 'montrerCategorie';
    coche.dataset.id = categorie.id;
    montre.appendChild(coche);
    montre.appendChild(document.createTextNode(' ' + MOTS.afficher));
    tete.appendChild(montre);
    if (!categorie.fournie && !categorie.fixe) {
        var gestes = creer('span', 'signes-rangee-gestes');
        gestes.appendChild(menuDePlace(categorie, contexte.collections));
        gestes.appendChild(bouton(MOTS.monter, 'deplacerCategorie', categorie.id, '-1'));
        gestes.appendChild(bouton(MOTS.descendre, 'deplacerCategorie', categorie.id, '1'));
        gestes.appendChild(bouton(MOTS.renommer, 'renommerCategorie', categorie.id));
        gestes.appendChild(bouton(MOTS.supprimer, 'supprimerCategorie', categorie.id));
        tete.appendChild(gestes);
    }
    // Lot E2-d : une catégorie qui a des signes créés s'exporte d'un bloc.
    if (categorie.signes.some(function (l) { return !l.fourni; })) {
        var exporter = bouton(MOTS.exporter, 'exporterCategorie', categorie.id);
        exporter.title = MOTS.bulleExporterCategorie;
        exporter.classList.add('signes-categorie-exporter');
        tete.appendChild(exporter);
    }
    bloc.appendChild(tete);
    if (!categorie.signes.length) { bloc.appendChild(creer('p', 'signes-vide', MOTS.vide)); return bloc; }
    var liste = creer('ul', 'signes-liste');
    categorie.signes.forEach(function (l) { liste.appendChild(rangeeDuSigne(Object.assign({ categorie: categorie.id }, l), contexte.categories)); });
    bloc.appendChild(liste);
    return bloc;
}

function blocDesRetires(retires) {
    var bloc = creer('section', 'signes-categorie signes-retires');
    var tete = creer('div', 'signes-categorie-tete');
    tete.appendChild(creer('h4', 'signes-categorie-nom', MOTS.retires));
    bloc.appendChild(tete);
    var liste = creer('ul', 'signes-liste');
    retires.forEach(function (l) {
        var r = creer('li', 'signes-rangee');
        r.dataset.signe = l.id;
        r.appendChild(window.TableauBlancPalette.vignette(l.signe, 40));
        r.appendChild(creer('span', 'signes-rangee-nom', l.nom));
        var gestes = creer('span', 'signes-rangee-gestes');
        gestes.appendChild(bouton(MOTS.remettre, 'remettreSigne', l.id));
        r.appendChild(gestes);
        liste.appendChild(r);
    });
    bloc.appendChild(liste);
    return bloc;
}

function enTeteDesCollections(collections) {
    var ligne = creer('div', 'signes-collections');
    var etiquette = creer('label', '', MOTS.collection);
    etiquette.htmlFor = 'signes-fenetre-collection';
    var select = creer('select', 'controle-form');
    select.id = 'signes-fenetre-collection';
    select.dataset.geste = 'choisirCollection';
    collections.forEach(function (c) {
        var o = creer('option', '', c.nom);
        o.value = c.id;
        o.selected = c.id === collectionChoisie;
        select.appendChild(o);
    });
    ligne.appendChild(etiquette);
    ligne.appendChild(select);
    var choisie = collections.filter(function (c) { return c.id === collectionChoisie; })[0];
    if (choisie && !choisie.fournie) {
        ligne.appendChild(bouton(MOTS.renommerCollection, 'renommerCollection', choisie.id));
        ligne.appendChild(bouton(MOTS.supprimerCollection, 'supprimerCollection', choisie.id));
    }
    ligne.appendChild(bouton(MOTS.nouvelleCollection, 'creerCollection'));
    ligne.appendChild(bouton(MOTS.nouvelleCategorie, 'creerCategorie'));
    return ligne;
}

/** Lot E2-d : la ligne du partage. Recevoir un fichier, exporter la collection affichée ou tout ce qu'on a créé. */
function ligneDuPartage() {
    var ligne = creer('div', 'signes-collections signes-partage');
    var importer = bouton(MOTS.importer, 'importer');
    importer.id = 'signes-fenetre-importer';
    ligne.appendChild(importer);
    var fichier = creer('input', 'u-hide');
    fichier.type = 'file';
    fichier.id = 'signes-fenetre-fichier';
    fichier.accept = '.json,application/json';
    fichier.dataset.geste = 'recevoirFichier';
    fichier.setAttribute('aria-hidden', 'true');
    fichier.tabIndex = -1;
    ligne.appendChild(fichier);
    ligne.appendChild(bouton(MOTS.exporterCollection, 'exporterCollection', collectionChoisie));
    ligne.appendChild(bouton(MOTS.exporterTout, 'exporterTout'));
    ligne.appendChild(creer('p', 'signes-licence', MOTS.licence));
    return ligne;
}

/** Redessine le corps de la fenêtre, à la place où l'on était. */
function afficher() {
    var f = fenetre();
    if (!f) return;
    var corps = f.querySelector('.signes-corps'), haut = corps.scrollTop;
    var collections = K().collections();
    if (!collections.some(function (c) { return c.id === collectionChoisie; })) collectionChoisie = collections[0] ? collections[0].id : '';
    var R = K().lireReglages();
    var contexte = { collections: collections, categories: [{ id: K().MES_SIGNES, nom: K().MOTS.mesSignes }].concat(R.categories.map(function (c) { return { id: c.id, nom: String(c.nom || '') }; })) };
    corps.textContent = '';
    if (K().estEnDemo()) corps.appendChild(creer('p', 'signes-demo', MOTS.enDemo));
    corps.appendChild(enTeteDesCollections(collections));
    corps.appendChild(ligneDuPartage());
    K().palette(collectionChoisie, { toutes: true }).forEach(function (c) { corps.appendChild(blocDeLaCategorie(c, contexte)); });
    var retires = K().retiresDe(collectionChoisie);
    if (retires.length) corps.appendChild(blocDesRetires(retires));
    corps.scrollTop = haut;
}

/* ----- les gestes ----- */

function nomDuSigne(id) {
    var fiche = K().lireSignes().filter(function (x) { return x.id === id; })[0];
    return fiche ? String(fiche.nom || '') : '';
}
function nomDeLaCategorie(id) {
    var c = K().lireReglages().categories.filter(function (x) { return x.id === id; })[0];
    return c ? String(c.nom || '') : '';
}
function nomDeLaCollection(id) {
    var c = K().collections().filter(function (x) { return x.id === id; })[0];
    return c ? c.nom : '';
}

var GESTES = {
    choisirCollection: function (el) { collectionChoisie = el.value; afficher(); },
    montrerCategorie: function (el) { apres(K().montrerCategorie(el.dataset.id, el.checked)); },
    placerCategorie: function (el) { apres(K().placerCategorie(el.dataset.id, el.value || null)); },
    deplacerCategorie: function (el) { apres(K().deplacerCategorie(el.dataset.id, Number(el.dataset.sens))); },
    rangerSigne: function (el) { apres(K().rangerSigne(el.dataset.id, el.value), K().CLE_SIGNES); },
    deplacerSigne: function (el) { apres(K().deplacerSigne(el.dataset.id, Number(el.dataset.sens)), K().CLE_SIGNES); },
    retirerSigne: function (el) { apres(K().retirerSigne(el.dataset.id)); },
    remettreSigne: function (el) { apres(K().remettreSigne(el.dataset.id)); },
    creerCollection: async function () {
        var nom = await demanderNom(MOTS.saisie.collection);
        var cree = nom ? K().creerCollection(nom) : null;
        if (cree) collectionChoisie = cree.id;
        apres(cree);
    },
    renommerCollection: async function (el) {
        var nom = await demanderNom(MOTS.saisie.renommerCollection, nomDeLaCollection(el.dataset.id));
        if (nom) apres(K().renommerCollection(el.dataset.id, nom));
    },
    supprimerCollection: async function (el) {
        if ((await confirmer(MOTS.supprimerLaCollection, nomDeLaCollection(el.dataset.id))) === true) apres(K().supprimerCollection(el.dataset.id));
    },
    creerCategorie: async function () {
        var nom = await demanderNom(MOTS.saisie.categorie);
        if (nom) apres(K().creerCategorie(nom, collectionChoisie));
    },
    renommerCategorie: async function (el) {
        var nom = await demanderNom(MOTS.saisie.renommerCategorie, nomDeLaCategorie(el.dataset.id));
        if (nom) apres(K().renommerCategorie(el.dataset.id, nom));
    },
    supprimerCategorie: async function (el) {
        if ((await confirmer(MOTS.supprimerCategorie, nomDeLaCategorie(el.dataset.id))) === true) apres(K().supprimerCategorie(el.dataset.id));
    },
    renommerSigne: async function (el) {
        var nom = await demanderNom(MOTS.saisie.renommerSigne, nomDuSigne(el.dataset.id));
        if (nom) apres(K().renommerSigne(el.dataset.id, nom), K().CLE_SIGNES);
    },
    exporterSigne: function (el) { window.TableauBlancSignesPartage.exporter({ signe: el.dataset.id }, nomDuSigne(el.dataset.id)); },
    exporterCategorie: function (el) { window.TableauBlancSignesPartage.exporter({ categorie: el.dataset.id }, nomDeLaCategorie(el.dataset.id)); },
    exporterCollection: function (el) { window.TableauBlancSignesPartage.exporter({ collection: el.dataset.id }, nomDeLaCollection(el.dataset.id)); },
    exporterTout: function () { window.TableauBlancSignesPartage.exporter({}, ''); },
    importer: function () { var f = document.getElementById('signes-fenetre-fichier'); if (f) f.click(); },
    recevoirFichier: async function (el) {
        var fichier = el.files && el.files[0];
        el.value = '';   // le même fichier peut être choisi de nouveau
        if (!fichier) return;
        var bilan = await window.TableauBlancSignesPartage.importer(fichier);
        if (!bilan || !fenetre()) return;
        afficher();
        if (window.TableauBlancPalette) window.TableauBlancPalette.rafraichir();
    },
    supprimerSigne: async function (el) {
        if ((await confirmer(MOTS.supprimerSigne, nomDuSigne(el.dataset.id))) === true) apres(K().retirerSigne(el.dataset.id), K().CLE_SIGNES);
    }
};

function surGeste(e) {
    var el = e.target.closest ? e.target.closest('[data-geste]') : null;
    if (!el) return;
    var estChamp = el.tagName === 'SELECT' || el.tagName === 'INPUT';
    if (estChamp !== (e.type === 'change')) return;
    var geste = GESTES[el.dataset.geste];
    if (geste) geste(el);
}

function fermer() {
    var f = fenetre();
    if (!f) return;
    document.removeEventListener('keydown', surTouche, true);
    f.remove();
}

function surTouche(e) {
    // Une fenêtre de saisie ou de confirmation ouverte par-dessus répond d'abord à Échap.
    if (e.key === 'Escape' && !document.getElementById('overlay-ui-dialogue')) { e.preventDefault(); fermer(); }
}

/** Ouvre la fenêtre sur la collection que la palette affiche. */
function ouvrir() {
    if (fenetre()) return;
    var select = document.getElementById('tableau-signes-collection');
    collectionChoisie = select ? select.value : collectionChoisie;
    var fond = creer('div', 'modal-overlay actif');
    fond.id = ID;
    fond.setAttribute('role', 'presentation');
    var f = creer('div', 'modal-contenu signes-fenetre');
    f.setAttribute('role', 'dialog');
    f.setAttribute('aria-modal', 'true');
    f.setAttribute('aria-labelledby', 'signes-fenetre-titre');
    var titre = creer('h3', 'modal-titre', MOTS.titre);
    titre.id = 'signes-fenetre-titre';
    f.appendChild(titre);
    var section = creer('div', 'modal-section');
    section.appendChild(creer('p', '', MOTS.message));
    section.appendChild(creer('div', 'signes-corps'));
    f.appendChild(section);
    var actions = creer('div', 'modal-actions');
    var bFermer = creer('button', 'btn btn-principal', MOTS.fermer);
    bFermer.type = 'button';
    bFermer.id = 'signes-fenetre-fermer';
    bFermer.addEventListener('click', fermer);
    actions.appendChild(bFermer);
    f.appendChild(actions);
    fond.appendChild(f);
    fond.addEventListener('click', function (e) { if (e.target === fond) fermer(); else surGeste(e); });
    fond.addEventListener('change', surGeste);
    document.addEventListener('keydown', surTouche, true);
    document.body.appendChild(fond);
    afficher();
    bFermer.focus();
}

window.tableauBlancSignesUI = { MOTS: MOTS, ouvrir: ouvrir, fermer: fermer, rafraichir: afficher };

})();
