/* ===============================
   TABLEAU BLANC, lot E2-a (31 déc. 2026) — LES COLLECTIONS DE SIGNES : ce que la palette montre, ce que l'atelier garde
   ===============================

   Consigne : CONSIGNE-2026-12-31-lot-E.md, § 4. SEUL POINT D'ACCÈS aux trois clés ci-dessous.

   CE QUI EST FOURNI n'est écrit nulle part : les collections de Luciole (Cinéma, Chimie, Physique, Génie mécanique,
   Biologie) sont tirées des six tableaux d'exemple (`TableauBlancExemples.collections()`), une seule source.

   CE QUE L'ENSEIGNANT·E CRÉE vit dans trois clés GLOBALES (hors de tout trimestre, comme les tampons et les modèles) :
     `signesTableauBlanc`   une LISTE à `id` : `{ id: 'SG_…', nom, categorie, schema?: true, signe: { k: 'signe', … },
                            dateCreation }`. Un signe ou un schéma gardé depuis l'atelier, son dessin complet dedans.
                            `categorie` : l'id d'une catégorie à soi, sinon « Mes signes » (`CT_mes`).
     `signesReglages`       un OBJET : `{ version: 1, collections: [{ id: 'CO_…', nom }], categories: [{ id: 'CT_…', nom,
                            collection: 'CO_…' | id d'une collection fournie | null (partout) }], cachees: [ids de
                            catégories], retires: [ids de signes FOURNIS retirés de la palette] }`.
     `signesAtelier`        un OBJET : le contenu de la surface de l'atelier (la forme d'un tableau), ce qu'on y a
                            laissé en chantier.

   ⛔ Supprimer une catégorie ne perd aucun signe : les siens passent à « Mes signes ». Retirer un signe FOURNI ne
   l'efface pas (il n'est écrit nulle part) : son id entre dans `retires`, et « Remettre » l'en sort.
   ⛔ En démo, rien n'entre : `garder` et les gestes de rangement rendent null (js/tableau-blanc-bibliotheque.js dit
   quel trimestre est celui de la démo).

   Dépendances, lues à l'appel : window.db, window.TableauBlancExemples, window.TableauBlancSignes,
   window.TableauBlancContenu, window.TableauBlancBibliotheque.
   =============================== */
(function () {
'use strict';

var CLE_SIGNES = 'signesTableauBlanc';
var CLE_REGLAGES = 'signesReglages';
var CLE_ATELIER = 'signesAtelier';
var MES_SIGNES = 'CT_mes';
var SCHEMAS = 'CT_schemas';
var NOM_MAX = 80;
var SIGNES_MAX = 2000;

var MOTS = {
    mesSignes: 'Mes signes',
    schemas: 'Sch\u00e9mas',
    sansNom: 'Signe sans nom'
};

/* ----- lire ----- */

function _copie(o) { return JSON.parse(JSON.stringify(o)); }
function _nom(v) { return String(v === undefined || v === null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, NOM_MAX); }
function _idNeuf(prefixe) { return prefixe + Date.now().toString(36) + Math.floor(Math.random() * 1e9).toString(36); }
function _aUnId(o) { return !!o && typeof o === 'object' && typeof o.id === 'string' && o.id !== ''; }

/** Les réglages, rendus sûrs à manier : une copie, ses quatre listes toujours là. */
function lireReglages() {
    var lu = window.db.getSync(CLE_REGLAGES, null);
    var r = lu && typeof lu === 'object' && !Array.isArray(lu) ? _copie(lu) : {};
    r.version = 1;
    r.collections = (Array.isArray(r.collections) ? r.collections : []).filter(_aUnId);
    r.categories = (Array.isArray(r.categories) ? r.categories : []).filter(_aUnId);
    r.cachees = (Array.isArray(r.cachees) ? r.cachees : []).filter(function (x) { return typeof x === 'string'; });
    r.retires = (Array.isArray(r.retires) ? r.retires : []).filter(function (x) { return typeof x === 'string'; });
    return r;
}

/** Les signes et schémas créés : ceux qui portent un id et un vrai signe. Une copie. */
function lireSignes() {
    var lu = window.db.getSync(CLE_SIGNES, []);
    return (Array.isArray(lu) ? lu : []).filter(function (f) {
        return _aUnId(f) && window.TableauBlancContenu.estSigne(f.signe);
    }).map(_copie);
}

function _fournies() {
    var E = window.TableauBlancExemples;
    return E && E.collections ? E.collections() : [];
}

/** Les collections du menu : celles de Luciole, puis celles de l'enseignant·e. */
function collections() {
    return _fournies().map(function (c) { return { id: c.id, nom: c.nom, fournie: true }; })
        .concat(lireReglages().collections.map(function (c) { return { id: c.id, nom: _nom(c.nom), fournie: false }; }));
}

function _ligne(fiche) {
    return { id: fiche.id, nom: _nom(fiche.nom) || _nom(fiche.signe.nom) || MOTS.sansNom, signe: fiche.signe, fourni: false, schema: !!fiche.schema };
}
function _ligneFournie(signe) {
    return { id: signe.id, nom: _nom(signe.nom) || MOTS.sansNom, signe: signe, fourni: true, schema: !!signe.bloc };
}

/**
 * Ce que la palette montre pour une collection, dans l'ordre : les catégories fournies de la collection, les
 * catégories de l'enseignant·e rangées dans cette collection, celles qui paraissent partout, « Mes signes », puis
 * « Schémas ». Chaque catégorie : `{ id, nom, fournie, cachee, signes: [{ id, nom, signe, fourni, schema }] }`.
 * @param {string} collectionId
 * @param {{toutes?: boolean}} [options] - `toutes` : les catégories cachées y sont aussi (fenêtre de rangement)
 */
function palette(collectionId, options) {
    var R = lireReglages(), crees = lireSignes();
    var retires = {}, cachees = {};
    R.retires.forEach(function (id) { retires[id] = true; });
    R.cachees.forEach(function (id) { cachees[id] = true; });
    var fournie = _fournies().filter(function (c) { return c.id === collectionId; })[0];
    var liste = [];
    if (fournie) {
        fournie.categories.forEach(function (c) {
            liste.push({ id: c.id, nom: c.nom, fournie: true, signes: c.signes.filter(function (s) { return !retires[s.id]; }).map(_ligneFournie) });
        });
    }
    var aSoi = R.categories.filter(function (c) { return c.collection === collectionId; })
        .concat(R.categories.filter(function (c) { return !c.collection; }));
    var connues = {};
    R.categories.forEach(function (c) { connues[c.id] = true; });
    aSoi.forEach(function (c) {
        liste.push({ id: c.id, nom: _nom(c.nom), fournie: false, partout: !c.collection, signes: crees.filter(function (f) { return !f.schema && f.categorie === c.id; }).map(_ligne) });
    });
    // « Mes signes » : ce qui n'a pas de catégorie, ou dont la catégorie n'existe plus. Jamais perdu de vue.
    liste.push({ id: MES_SIGNES, nom: MOTS.mesSignes, fournie: false, partout: true, fixe: true,
        signes: crees.filter(function (f) { return !f.schema && !connues[f.categorie]; }).map(_ligne) });
    liste.push({ id: SCHEMAS, nom: MOTS.schemas, fournie: false, partout: true, fixe: true,
        signes: (fournie ? fournie.schemas.filter(function (s) { return !retires[s.id]; }).map(_ligneFournie) : [])
            .concat(crees.filter(function (f) { return !!f.schema; }).map(_ligne)) });
    liste.forEach(function (c) { c.cachee = !!cachees[c.id]; });
    return options && options.toutes ? liste : liste.filter(function (c) { return !c.cachee; });
}

/** Les signes fournis de la collection que l'enseignant·e a retirés de sa palette : `[{ id, nom, signe }]`. */
function retiresDe(collectionId) {
    var retires = {};
    lireReglages().retires.forEach(function (id) { retires[id] = true; });
    var fournie = _fournies().filter(function (c) { return c.id === collectionId; })[0];
    if (!fournie) return [];
    var tous = fournie.schemas.slice();
    fournie.categories.forEach(function (c) { tous = tous.concat(c.signes); });
    return tous.filter(function (s) { return retires[s.id]; }).map(_ligneFournie);
}

/** Le signe d'une ligne de la palette, en copie, prêt à poser ; null s'il n'est plus là. */
function signeDe(id) {
    var cree = lireSignes().filter(function (f) { return f.id === id; })[0];
    if (cree) return cree.signe;
    var trouve = null;
    _fournies().forEach(function (c) {
        c.schemas.concat.apply(c.schemas, c.categories.map(function (k) { return k.signes; })).forEach(function (s) { if (s.id === id) trouve = s; });
    });
    return trouve;
}

/* ----- écrire ----- */

function estEnDemo() {
    var B = window.TableauBlancBibliotheque;
    return !!B && B.estDeLaDemo(window.db.getSync('trimestreActif', null));
}

function _ecrireReglages(mutateur) {
    if (estEnDemo()) return null;
    var R = lireReglages();
    var issue = mutateur(R);
    if (issue === null || issue === false) return null;
    window.db.setSync(CLE_REGLAGES, R);
    return issue === undefined ? true : issue;
}

function _ecrireSignes(mutateur) {
    if (estEnDemo()) return null;
    var lu = window.db.getSync(CLE_SIGNES, []);
    var liste = Array.isArray(lu) ? lu.slice() : [];
    var issue = mutateur(liste);
    if (!issue) return null;
    window.db.setSync(CLE_SIGNES, issue[0]);
    return issue[1];
}

/**
 * Garde un signe (ou un schéma) dans la palette. Le signe est COPIÉ, vérifié comme un signe reçu, et ramené à
 * l'origine : sa place sur la surface de l'atelier ne compte pas.
 * @param {Object} signe - un objet `k: 'signe'`
 * @param {{nom?: string, categorie?: string, schema?: boolean, remplacer?: string}} [options]
 * @returns {Object|null} sa fiche ; null s'il est refusé, en démo, ou si la palette est pleine
 */
function garder(signe, options) {
    options = options || {};
    var S = window.TableauBlancSignes, C = window.TableauBlancContenu;
    if (!C.estSigne(signe) || S.refus(signe)) return null;
    var c = _copie(signe), milieu = S.centre(c);
    c.x = Math.round((c.x - milieu[0]) * 10) / 10;
    c.y = Math.round((c.y - milieu[1]) * 10) / 10;
    delete c.b; delete c.bn;
    if (options.schema) c.bloc = 1; else delete c.bloc;
    var nom = _nom(options.nom) || _nom(c.nom) || MOTS.sansNom;
    c.nom = nom;
    return _ecrireSignes(function (liste) {
        var rang = options.remplacer ? liste.findIndex(function (f) { return f && f.id === options.remplacer; }) : -1;
        if (rang === -1 && liste.length >= SIGNES_MAX) return null;
        var fiche = { id: rang === -1 ? _idNeuf('SG_') : liste[rang].id, nom: nom, categorie: options.schema ? SCHEMAS : (options.categorie || MES_SIGNES), signe: c,
            dateCreation: rang === -1 ? new Date().toISOString() : (liste[rang].dateCreation || new Date().toISOString()) };
        if (options.schema) fiche.schema = true;
        c.id = fiche.id;
        if (rang === -1) liste.push(fiche); else liste[rang] = fiche;
        return [liste, _copie(fiche)];
    });
}

function _changerSigne(id, change) {
    return _ecrireSignes(function (liste) {
        var rang = liste.findIndex(function (f) { return f && f.id === id; });
        if (rang === -1) return null;
        var neuve = Object.assign({}, liste[rang]);
        if (change(neuve, liste, rang) === false) return null;
        if (liste[rang] && liste[rang].id === id) liste[rang] = neuve;
        return [liste, _copie(neuve)];
    });
}

function renommerSigne(id, nom) {
    nom = _nom(nom);
    if (!nom) return null;
    return _changerSigne(id, function (f) { f.nom = nom; f.signe = Object.assign({}, f.signe, { nom: nom }); });
}

/** Range un signe créé dans une autre catégorie (ou dans « Mes signes »). Un schéma reste aux schémas. */
function rangerSigne(id, categorieId) {
    return _changerSigne(id, function (f) { if (f.schema) return false; f.categorie = categorieId || MES_SIGNES; });
}

/** Monte (-1) ou descend (+1) un signe créé parmi ceux de sa catégorie. */
function deplacerSigne(id, sens) {
    return _ecrireSignes(function (liste) {
        var rang = liste.findIndex(function (f) { return f && f.id === id; });
        if (rang === -1) return null;
        var meme = function (f) { return f && (f.categorie || MES_SIGNES) === (liste[rang].categorie || MES_SIGNES) && !!f.schema === !!liste[rang].schema; };
        var autre = rang + (sens < 0 ? -1 : 1);
        while (autre >= 0 && autre < liste.length && !meme(liste[autre])) autre += sens < 0 ? -1 : 1;
        if (autre < 0 || autre >= liste.length) return null;
        var t = liste[rang]; liste[rang] = liste[autre]; liste[autre] = t;
        return [liste, true];
    });
}

/**
 * Retire un signe de la palette. Créé : il est supprimé. Fourni : son id est noté, « Remettre » le ramène.
 * @returns {'supprime'|'retire'|null}
 */
function retirerSigne(id) {
    var cree = lireSignes().some(function (f) { return f.id === id; });
    if (cree) return _ecrireSignes(function (liste) { return [liste.filter(function (f) { return !f || f.id !== id; }), 'supprime']; });
    if (!signeDe(id)) return null;
    return _ecrireReglages(function (R) { if (R.retires.indexOf(id) === -1) R.retires.push(id); return 'retire'; });
}

function remettreSigne(id) {
    return _ecrireReglages(function (R) {
        if (R.retires.indexOf(id) === -1) return null;
        R.retires = R.retires.filter(function (x) { return x !== id; });
    });
}

function creerCategorie(nom, collectionId) {
    nom = _nom(nom);
    if (!nom) return null;
    return _ecrireReglages(function (R) {
        var c = { id: _idNeuf('CT_'), nom: nom, collection: collectionId || null };
        R.categories.push(c);
        return _copie(c);
    });
}

function renommerCategorie(id, nom) {
    nom = _nom(nom);
    if (!nom) return null;
    return _ecrireReglages(function (R) {
        var c = R.categories.filter(function (x) { return x.id === id; })[0];
        if (!c) return null;
        c.nom = nom;
    });
}

/** Une catégorie paraît dans toutes les collections (`null`) ou dans une seule. */
function placerCategorie(id, collectionId) {
    return _ecrireReglages(function (R) {
        var c = R.categories.filter(function (x) { return x.id === id; })[0];
        if (!c) return null;
        c.collection = collectionId || null;
    });
}

/** Montre ou cache une catégorie dans la palette (fournie ou à soi, « Mes signes » et « Schémas » compris). */
function montrerCategorie(id, oui) {
    return _ecrireReglages(function (R) {
        R.cachees = R.cachees.filter(function (x) { return x !== id; });
        if (!oui) R.cachees.push(id);
    });
}

function deplacerCategorie(id, sens) {
    return _ecrireReglages(function (R) {
        var rang = R.categories.findIndex(function (x) { return x.id === id; });
        var autre = rang + (sens < 0 ? -1 : 1);
        if (rang === -1 || autre < 0 || autre >= R.categories.length) return null;
        var t = R.categories[rang]; R.categories[rang] = R.categories[autre]; R.categories[autre] = t;
    });
}

/** Supprime une catégorie à soi. ⛔ Ses signes ne sont pas touchés : sans catégorie connue, ils paraissent dans « Mes signes ». */
function supprimerCategorie(id) {
    return _ecrireReglages(function (R) {
        if (!R.categories.some(function (x) { return x.id === id; })) return null;
        R.categories = R.categories.filter(function (x) { return x.id !== id; });
        R.cachees = R.cachees.filter(function (x) { return x !== id; });
    });
}

function creerCollection(nom) {
    nom = _nom(nom);
    if (!nom) return null;
    return _ecrireReglages(function (R) {
        var c = { id: _idNeuf('CO_'), nom: nom };
        R.collections.push(c);
        return _copie(c);
    });
}

function renommerCollection(id, nom) {
    nom = _nom(nom);
    if (!nom) return null;
    return _ecrireReglages(function (R) {
        var c = R.collections.filter(function (x) { return x.id === id; })[0];
        if (!c) return null;
        c.nom = nom;
    });
}

/** Supprime une collection à soi. ⛔ Ses catégories ne sont pas perdues : elles paraissent désormais partout. */
function supprimerCollection(id) {
    return _ecrireReglages(function (R) {
        if (!R.collections.some(function (x) { return x.id === id; })) return null;
        R.collections = R.collections.filter(function (x) { return x.id !== id; });
        R.categories.forEach(function (c) { if (c.collection === id) c.collection = null; });
    });
}

/* ----- la surface de l'atelier ----- */

/** Le contenu laissé sur la surface de l'atelier ; vide si rien n'y est. */
function lireAtelier() {
    return window.TableauBlancContenu.normaliser(window.db.getSync(CLE_ATELIER, null));
}

/** Enregistre la surface de l'atelier. Rend faux si l'écriture échoue, null en démo (rien n'entre). */
function enregistrerAtelier(contenu) {
    if (estEnDemo()) return null;
    try {
        window.db.setSync(CLE_ATELIER, { version: 1, objets: (contenu && Array.isArray(contenu.objets) ? contenu.objets : []) });
        return true;
    } catch (e) {
        console.error('[Tableau blanc] La surface de l\'atelier n\'a pas pu \u00eatre enregistr\u00e9e :', e && e.name);
        return false;
    }
}

window.TableauBlancCollections = {
    CLE_SIGNES: CLE_SIGNES,
    CLE_REGLAGES: CLE_REGLAGES,
    CLE_ATELIER: CLE_ATELIER,
    MES_SIGNES: MES_SIGNES,
    SCHEMAS: SCHEMAS,
    SIGNES_MAX: SIGNES_MAX,
    MOTS: MOTS,
    estEnDemo: estEnDemo,
    collections: collections,
    palette: palette,
    retiresDe: retiresDe,
    signeDe: signeDe,
    lireSignes: lireSignes,
    lireReglages: lireReglages,
    garder: garder,
    renommerSigne: renommerSigne,
    rangerSigne: rangerSigne,
    deplacerSigne: deplacerSigne,
    retirerSigne: retirerSigne,
    remettreSigne: remettreSigne,
    creerCategorie: creerCategorie,
    renommerCategorie: renommerCategorie,
    placerCategorie: placerCategorie,
    montrerCategorie: montrerCategorie,
    deplacerCategorie: deplacerCategorie,
    supprimerCategorie: supprimerCategorie,
    creerCollection: creerCollection,
    renommerCollection: renommerCollection,
    supprimerCollection: supprimerCollection,
    lireAtelier: lireAtelier,
    enregistrerAtelier: enregistrerAtelier
};

})();
