/* ===============================
   MODULE TABLEAU-BLANC-BIBLIOTHEQUE — les tableaux modèles, gardés hors de tout trimestre (lot C2, 28 déc. 2026)

   Un MODÈLE est la copie d'un tableau, rangée comme du matériel : il survit à la suppression de son trimestre, et on
   en tire un tableau neuf dans n'importe quel groupe. Le tableau d'où il vient ne change pas ; ce qu'on écrit ensuite
   sur un tableau tiré d'un modèle ne change pas le modèle.

   TROIS SORTES DE CLÉS, toutes GLOBALES (inscrites à CLES_GLOBALES, js/trimestres.js) :
   - LES FICHES, `bibliothequeTableaux` : une fiche par modèle,
         { id, nom, fond, dateCreation, dateModification, images: [ids], vue: id|absent, source, gardeDe,
           inspireDe?, attribution? }
     `source` : 'personnel' (gardé par la personne), 'collegue' (reçu en fichier `.luciole`, lot C2-b) ou 'luciole'
     (fourni par Luciole ; aucun n'est fourni dans ce lot). `inspireDe` et `attribution` : de qui il vient (`recevoir`).
     `gardeDe` : l'id du tableau d'où le modèle a été gardé la dernière fois (pour offrir « Remplacer le modèle »).
   - LE CONTENU, `bibliothequeTableau_<id>` : une clé PAR modèle, lue À LA DEMANDE (`CLE_A_LA_DEMANDE`, js/db.js).
     ⛔ Jamais par `getSync`, qui ne la voit pas.
   - LES FICHIERS, `imagesTableauxBibliotheque` : une fiche par fichier que la bibliothèque désigne (les images des
     modèles et leur petite vue). C'est une liste de fichiers du codex (js/codex.js, LISTES_DE_FICHIERS).
     ⛔ Pas `imagesTableauBlanc` sans préfixe : les boucles du démarrage verseraient cette clé dans le trimestre actif.

   LES FICHIERS SONT PARTAGÉS, JAMAIS RECOPIÉS. Garder un tableau inscrit les fiches de ses images à la liste de la
   bibliothèque ; utiliser un modèle les inscrit à la liste du trimestre d'arrivée. Un fichier ne sort du magasin que
   si plus aucune liste ne le désigne : ni un trimestre, ni la démo, ni la bibliothèque.

   L'ORDRE DES ÉCRITURES, dans les deux sens : les fiches d'images à la liste d'arrivée, puis le contenu, puis la
   fiche. Une panne en chemin laisse au pire un fichier désigné et posé nulle part (une fuite, jamais une perte) ;
   `garder` défait ce qu'il a inscrit quand le contenu ne s'écrit pas (espace insuffisant).

   LA DÉMO : rien de fait en démo n'entre dans la bibliothèque réelle (`garder` refuse). Un modèle peut être utilisé
   en démo : ses fichiers restent désignés par la bibliothèque quand la démo est quittée.

   Ce module ne montre rien : la fenêtre est dans js/tableau-blanc-bibliotheque-ui.js.
   Dépendances, lues à l'appel : db, window.TableauBlancTableaux, window.TableauBlancContenu, window.travauxStockage ;
   pour la petite vue, window.TableauBlancMoteur.
   Banc : tests/unit/tableau-blanc-bibliotheque.test.js.
   =============================== */

(function () {
'use strict';

var CLE_FICHES = 'bibliothequeTableaux';
var PREFIXE_CONTENU = 'bibliothequeTableau_';
var CLE_IMAGES = 'imagesTableauxBibliotheque';
var PREFIXE_ID = 'TM_';
var PREFIXE_VUE = 'TV_';
var SOURCE_PERSONNELLE = 'personnel';
var SOURCE_LUCIOLE = 'luciole';
var SOURCE_COLLEGUE = 'collegue';
var PREFIXE_IMAGE = 'TI_';
var TRIMESTRE_DE_LA_DEMO = 'demo';

// La petite vue d'un modèle : dessinée une fois, au moment de le garder (quelques dizaines de Ko au plus).
var VUE = { largeur: 480, hauteur: 360, qualite: 0.72, attenteMs: 4000 };

/** La clé du contenu d'un modèle. */
function cleContenu(id) { return PREFIXE_CONTENU + id; }

function _fiches(valeur) {
    return Array.isArray(valeur) ? valeur.filter(function (f) { return f && typeof f === 'object' && f.id; }) : [];
}

function _idNeuf(prefixe) {
    if (typeof window.genererIdUnique === 'function') return window.genererIdUnique(prefixe);
    return prefixe + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/* ----- lire ----- */

/** Les fiches des modèles, du plus récent au plus ancien. */
function lireFiches() {
    return _fiches(window.db.getSync(CLE_FICHES, [])).sort(function (a, b) {
        var da = String(a.dateModification || a.dateCreation || ''), db_ = String(b.dateModification || b.dateCreation || '');
        return da < db_ ? 1 : (da > db_ ? -1 : 0);
    });
}

function ficheDe(id) {
    return lireFiches().filter(function (f) { return f.id === id; })[0] || null;
}

/** Les fiches des fichiers que la bibliothèque désigne. */
function lireImages() {
    return _fiches(window.db.getSync(CLE_IMAGES, []));
}

/**
 * Le contenu d'un modèle, en copie sûre à manier ; null si sa clé est absente (jamais un contenu vide à la place).
 * @returns {Promise<Object|null>}
 */
async function lireContenu(id) {
    var brut = await window.db.get(cleContenu(id), null);
    return brut ? window.TableauBlancContenu.normaliser(brut) : null;
}

/** Les fichiers d'une fiche de modèle : ses images et sa petite vue. */
function fichiersDe(fiche) {
    var ids = Array.isArray(fiche && fiche.images) ? fiche.images.slice() : [];
    if (fiche && fiche.vue) ids.push(fiche.vue);
    return ids;
}

/** Les fichiers que désignent les modèles, par leur fiche : `{ id: true }`. */
function fichiersDesModeles() {
    var ids = {};
    lireFiches().forEach(function (f) { fichiersDe(f).forEach(function (id) { ids[id] = true; }); });
    return ids;
}

/**
 * Les modèles liés à un tableau (fonction pure) : celui d'où il a été tiré (`modele`) et ceux qui ont été gardés de
 * lui (`gardeDe`), du plus récent au plus ancien.
 * @param {Array} fiches - les fiches des modèles
 * @param {Object} tableau - la fiche du tableau
 */
function modelesDuTableau(fiches, tableau) {
    if (!tableau || !tableau.id) return [];
    return _fiches(fiches).filter(function (m) { return m.id === tableau.modele || m.gardeDe === tableau.id; });
}

/** Vrai pour le trimestre de la démo : rien de fait en démo n'entre dans la bibliothèque réelle. */
function estDeLaDemo(trimestreId) { return trimestreId === TRIMESTRE_DE_LA_DEMO; }

/* ----- écrire ----- */

/** La liste des fiches RELUE, changée, écrite. Rend ce que `mutateur` a rendu en second (`[liste, resultat]`). */
function _modifierFiches(mutateur) {
    var lue = window.db.getSync(CLE_FICHES, []);
    var issue = mutateur(Array.isArray(lue) ? lue.slice() : []);
    if (!issue) return null;
    window.db.setSync(CLE_FICHES, issue[0]);
    return issue[1];
}

/** Inscrit des fiches de fichiers à la liste de la bibliothèque. Rend les ids VRAIMENT ajoutés (pour défaire). */
function _inscrire(fiches) {
    var lue = window.db.getSync(CLE_IMAGES, []);
    var liste = Array.isArray(lue) ? lue.slice() : [];
    var deja = {};
    liste.forEach(function (f) { if (f && f.id) deja[f.id] = true; });
    var neuves = _fiches(fiches).filter(function (f) { if (deja[f.id]) return false; deja[f.id] = true; return true; });
    if (neuves.length === 0) return [];
    window.db.setSync(CLE_IMAGES, liste.concat(neuves.map(function (f) { return Object.assign({}, f); })));
    return neuves.map(function (f) { return f.id; });
}

/**
 * Les fiches à inscrire pour ces fichiers : celles que `connues` tient déjà, et une fiche minimale pour un fichier
 * qu'aucune liste ne décrit (il doit rester désigné, même sans ses mesures).
 */
function _fichesPour(ids, connues) {
    var parId = {};
    _fiches(connues).forEach(function (f) { parId[f.id] = f; });
    return ids.map(function (id) { return parId[id] || { id: id, source: 'tableau-blanc' }; });
}

/**
 * Libère des fichiers que la bibliothèque ne désigne peut-être plus. Pour chaque id :
 *   - un modèle le désigne encore (sa fiche) : rien ne bouge ;
 *   - sinon sa fiche sort de la liste de la bibliothèque ;
 *   - puis, si plus aucune liste d'aucun trimestre ne le désigne, le fichier sort du magasin.
 * ⛔ Dans le doute, le fichier RESTE (même règle que `TableauBlancTableaux.libererImages`).
 * @param {string[]} ids
 * @returns {Promise<{sorties: string[], retires: string[]}>}
 */
async function libererImages(ids) {
    var rapport = { sorties: [], retires: [] };
    if (!Array.isArray(ids) || ids.length === 0) return rapport;
    var encore = fichiersDesModeles();
    var aSortir = {};
    ids.forEach(function (id) { if (id && !encore[id]) aSortir[id] = true; });
    if (Object.keys(aSortir).length === 0) return rapport;
    var lue = window.db.getSync(CLE_IMAGES, []);
    if (Array.isArray(lue) && lue.some(function (f) { return f && aSortir[f.id]; })) {
        window.db.setSync(CLE_IMAGES, lue.filter(function (f) { return !f || !aSortir[f.id]; }));
    }
    rapport.sorties = Object.keys(aSortir);
    for (var i = 0; i < rapport.sorties.length; i++) {
        var id = rapport.sorties[i];
        if (!window.TableauBlancTableaux.plusAucuneListeNeDesigne(id)) continue;
        try {
            await window.travauxStockage.supprimerBlob(id);
            rapport.retires.push(id);
        } catch (e) {
            console.warn('[Tableau blanc] Un fichier de la bibliothèque n\'a pas pu être retiré du magasin :', e && e.name);
        }
    }
    return rapport;
}

/** Range la petite vue : LE FICHIER D'ABORD, sa fiche ensuite. Rend son id. */
async function _rangerLaVue(blob, inscrites) {
    var id = _idNeuf(PREFIXE_VUE);
    await window.travauxStockage.stockerBlob(id, blob, '', '', { notifier: false });
    inscrites.push(id);   // noté avant sa fiche : défait même si l'inscription échoue
    _inscrire([{
        id: id,
        nomFichier: id + '.jpg',
        typeMIME: blob.type || 'image/jpeg',
        tailleFichier: blob.size,
        source: 'tableau-modele-vue',
        dateImport: new Date().toISOString()
    }]);
    return id;
}

/**
 * « Garder en bibliothèque » : une COPIE du tableau devient un modèle, ou remplace un modèle (`remplacer`). Le
 * tableau du groupe ne change pas. Dans l'ordre : les fiches de ses images, sa petite vue, le contenu, la fiche.
 * ⛔ Si le contenu ne s'écrit pas, tout ce que le geste a inscrit est défait, et l'échec est REJETÉ : rien à moitié.
 * Remplacer ne touche aucun tableau déjà tiré du modèle (ils ont leur propre contenu).
 * @param {{trimestreId: string, id: string}} quoi - le tableau à garder
 * @param {{nom?: string, avecEcrit?: boolean, remplacer?: string, vue?: Blob|null, jour?: Date}} [options]
 * @returns {Promise<Object|null>} la fiche du modèle ; null si le tableau (ou le modèle à remplacer) n'est plus là,
 *   ou en démo
 */
async function garder(quoi, options) {
    options = options || {};
    var T = window.TableauBlancTableaux, C = window.TableauBlancContenu;
    if (!quoi || !quoi.trimestreId || estDeLaDemo(quoi.trimestreId)) return null;
    var source = T.lireListe(quoi.trimestreId).filter(function (f) { return f.id === quoi.id; })[0];
    var ancien = options.remplacer ? ficheDe(options.remplacer) : null;
    if (!source || (options.remplacer && !ancien)) return null;

    var contenu = T.contenuAReprendre(await T.lireContenu(quoi.trimestreId, quoi.id), options.avecEcrit !== false);
    var images = C.fichiersDesImages(contenu.objets);
    var id = ancien ? ancien.id : _idNeuf(PREFIXE_ID);
    var vue = await _rangerLeContenu(id, contenu, _fichesPour(images, T.lireImages(quoi.trimestreId)), options.vue);
    var fiche = _ecrireLaFiche(id, source, {
        nom: _nomPour(options.nom, source),
        maintenant: (options.jour || new Date()).toISOString(),
        images: images,
        vue: vue,
        origine: _origineDe(ancien) || _origineDe(ficheDe(source.modele))
    });
    // Le modèle remplacé ne désigne plus ses anciens fichiers : ils partent, sauf ceux que la nouvelle fiche reprend.
    if (ancien) await libererImages(fichiersDe(ancien));
    return fiche;
}

/**
 * Les fiches des images, la petite vue, puis le contenu : tout ce qui précède la fiche du modèle.
 * ⛔ Un échec défait ce qui vient d'être inscrit et est REJETÉ.
 * @returns {Promise<string|null>} l'id du fichier de la petite vue, ou null sans vue
 */
async function _rangerLeContenu(id, contenu, fichesDesImages, blobDeLaVue) {
    var inscrites = [];
    try {
        inscrites = _inscrire(fichesDesImages);
        var vue = blobDeLaVue ? await _rangerLaVue(blobDeLaVue, inscrites) : null;
        await window.db.set(cleContenu(id), contenu);
        return vue;
    } catch (e) {
        await _defaire(inscrites);
        throw e;
    }
}

/** Écrit la fiche du modèle `id` (neuve, ou la sienne mise à jour) : le DERNIER geste de « Garder en bibliothèque ». */
function _ecrireLaFiche(id, source, quoi) {
    var C = window.TableauBlancContenu;
    return _modifierFiches(function (liste) {
        var rang = -1;
        liste.forEach(function (f, i) { if (f && f.id === id) rang = i; });
        var f = rang === -1 ? { id: id, dateCreation: quoi.maintenant, source: SOURCE_PERSONNELLE } : Object.assign({}, liste[rang]);
        f.nom = quoi.nom;
        f.fond = C.fondConnu(source.fond);
        f.dateModification = quoi.maintenant;
        f.gardeDe = source.id;
        if (quoi.images.length) f.images = quoi.images; else delete f.images;
        if (quoi.vue) f.vue = quoi.vue; else delete f.vue;
        // Un modèle reçu que la personne remplace devient SON travail : un nouvel envoi du même tableau ne l'écrasera
        // pas (`dejaRecu`, js/tableau-blanc-partage.js). De qui il vient reste écrit : la licence le demande.
        f.source = SOURCE_PERSONNELLE;
        if (quoi.origine) Object.assign(f, quoi.origine);
        if (rang === -1) liste.push(f); else liste[rang] = f;
        return [liste, f];
    });
}

/** Le nom du modèle : celui qu'on a écrit, sinon celui du tableau. */
function _nomPour(nom, source) { return String(nom || '').trim() || String(source.nom || ''); }

/** De qui vient un modèle (`inspireDe`, `attribution`), en copie ; null pour un modèle à soi, ou absent. */
function _origineDe(fiche) {
    if (!fiche || !fiche.inspireDe) return null;
    var o = { inspireDe: fiche.inspireDe };
    if (Array.isArray(fiche.attribution) && fiche.attribution.length) o.attribution = fiche.attribution;
    return JSON.parse(JSON.stringify(o));
}

/** Range les images reçues : chaque FICHIER d'abord, noté dans `rangees` avant d'être écrit (pour défaire). */
async function _rangerLesImagesRecues(images, rangees) {
    var parCle = {}, fiches = [];
    for (var i = 0; i < images.length; i++) {
        var id = _idNeuf(PREFIXE_IMAGE), im = images[i];
        rangees.push(id);
        await window.travauxStockage.stockerBlob(id, im.blob, '', '', { notifier: false });
        parCle[im.cle] = id;
        fiches.push({
            id: id,
            nomFichier: id + '.jpg',
            typeMIME: im.blob.type || 'image/jpeg',
            tailleFichier: im.blob.size,
            largeur: im.largeur,
            hauteur: im.hauteur,
            source: 'tableau-blanc',
            dateImport: new Date().toISOString()
        });
    }
    return { parCle: parCle, fiches: fiches };
}

/**
 * Range un tableau REÇU d'un collègue comme un modèle (lot C2-b). Le contenu et les images sont déjà vérifiés
 * (js/tableau-blanc-partage.js). Même ordre que `garder` : fichiers, fiches d'images, vue, contenu, fiche.
 * ⛔ Un échec défait tout ce que le geste a rangé et est REJETÉ : rien à moitié.
 * @param {{nom: string, fond: string, contenu: Object, images: Array<{cle: string, blob: Blob, largeur: number, hauteur: number}>, origine: Object, attribution: Array}} quoi
 * @param {{remplacer?: string}} [options] - un modèle déjà reçu, que celui-ci remplace (son dossier est gardé)
 * @returns {Promise<Object>} la fiche du modèle
 */
async function recevoir(quoi, options) {
    var C = window.TableauBlancContenu;
    var ancien = options && options.remplacer ? ficheDe(options.remplacer) : null;
    var id = ancien ? ancien.id : _idNeuf(PREFIXE_ID);
    var rangees = [], images, vue;
    try {
        images = await _rangerLesImagesRecues(quoi.images || [], rangees);
        var contenu = C.normaliser(quoi.contenu);
        contenu.objets.forEach(function (o) { if (C.estImage(o)) o.img = images.parCle[o.img]; });
        var blobDeLaVue = await window.TableauBlancBibliotheque.dessinerVue(contenu, quoi.fond, function (f) { return window.travauxStockage.recupererBlob(f); });
        vue = await _rangerLeContenu(id, contenu, images.fiches, blobDeLaVue);
    } catch (e) {
        await _defaire(rangees);
        throw e;
    }
    var maintenant = new Date().toISOString();
    var fiche = {
        id: id,
        nom: String(quoi.nom || ''),
        fond: C.fondConnu(quoi.fond),
        dateCreation: ancien && ancien.dateCreation ? ancien.dateCreation : maintenant,
        dateModification: maintenant,
        source: SOURCE_COLLEGUE,
        inspireDe: quoi.origine
    };
    if (Array.isArray(quoi.attribution) && quoi.attribution.length) fiche.attribution = quoi.attribution;
    if (rangees.length) fiche.images = rangees;
    if (vue) fiche.vue = vue;
    _modifierFiches(function (liste) {
        return [liste.filter(function (f) { return !f || f.id !== id; }).concat([fiche]), fiche];
    });
    if (ancien) await libererImages(fichiersDe(ancien));
    return fiche;
}

/** Défait ce qu'un `garder` raté a inscrit : la liste, puis les fichiers que plus rien ne désigne. Ne lève jamais. */
async function _defaire(ids) {
    try {
        await libererImages(ids);
    } catch (e) {
        console.warn('[Tableau blanc] Un modèle non gardé a laissé des fichiers inscrits :', e && e.name);
    }
}

/**
 * « Utiliser dans ce trimestre » : un tableau NEUF dans le groupe affiché, copie du modèle, qui porte `modele`.
 * Les fiches des images sont inscrites d'abord à la liste du trimestre, puis le contenu, puis la fiche du tableau.
 * @param {string} id - le modèle
 * @param {string} versTrimestre
 * @param {{groupeActif: Object|null}} [options]
 * @returns {Promise<Object|null>} la fiche du tableau créé ; null si le modèle ou son contenu n'est plus là
 */
async function utiliser(id, versTrimestre, options) {
    var T = window.TableauBlancTableaux, C = window.TableauBlancContenu;
    var modele = ficheDe(id);
    if (!modele || !versTrimestre) return null;
    var contenu = await lireContenu(id);
    if (!contenu) return null;
    var images = C.fichiersDesImages(contenu.objets);
    T.inscrireFichesDImages(versTrimestre, _fichesPour(images, lireImages()));
    return T.creer(versTrimestre, {
        groupeActif: options && options.groupeActif,
        contenu: contenu,
        nom: T.nomDuTirage(T.lireListe(versTrimestre), String(modele.nom || '')),
        fond: modele.fond,
        modele: modele.id
    });
}

/** Renomme un modèle. Un nom vide ne change rien. */
function renommer(id, nom) {
    var propre = String(nom || '').trim();
    if (!propre) return null;
    return _modifierFiches(function (liste) {
        var rang = -1;
        liste.forEach(function (f, i) { if (f && f.id === id) rang = i; });
        if (rang === -1 || liste[rang].source === SOURCE_LUCIOLE) return null;   // un modèle fourni ne se renomme pas
        var f = Object.assign({}, liste[rang], { nom: propre, dateModification: new Date().toISOString() });
        liste[rang] = f;
        return [liste, f];
    });
}

/**
 * Supprime un modèle : la fiche d'abord, le contenu ensuite, puis ses fichiers s'ils ne servent plus. Les tableaux
 * tirés de lui gardent leur contenu et leurs images (leur trimestre les désigne).
 * @returns {Promise<boolean>} faux si le modèle n'était plus là
 */
async function supprimer(id) {
    var fichiers = null;
    _modifierFiches(function (liste) {
        liste.forEach(function (f) { if (f && f.id === id && f.source !== SOURCE_LUCIOLE) fichiers = fichiersDe(f); });
        if (fichiers === null) return null;   // absent, ou fourni par Luciole : rien n'est écrit
        return [liste.filter(function (f) { return !f || f.id !== id; }), true];
    });
    if (fichiers === null) return false;
    window.db.removeSync(cleContenu(id));
    await libererImages(fichiers);
    return true;
}

/* ----- la petite vue ----- */

function _pause(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

/**
 * Dessine la petite vue d'un contenu, par le moteur du tableau lui-même (un moteur hors de l'écran, ouvert sur
 * « Tout voir », puis fermé) : ce qu'on voit dans la bibliothèque est ce que le tableau montrera.
 * @param {Object} contenu - `{ version, objets }`
 * @param {string} fond - le motif du tableau
 * @param {function(string): Promise<Blob|null>} lireImage
 * @returns {Promise<Blob|null>} un JPEG ; null si la vue n'a pas pu être dessinée (le modèle se garde sans elle)
 */
async function dessinerVue(contenu, fond, lireImage) {
    var M = window.TableauBlancMoteur, C = window.TableauBlancContenu;
    if (!M || typeof document === 'undefined') return null;
    var hote = document.createElement('div');
    hote.className = 'tableau-vue-hote';
    hote.setAttribute('aria-hidden', 'true');
    document.body.appendChild(hote);
    var moteur = null;
    try {
        moteur = M.creer(hote, { videos: false, lireImage: lireImage, peutEcrire: function () { return false; } });
        moteur.ouvrir(C.normaliser(contenu), { fond: fond });
        moteur.toutVoir();
        // Les images se décodent après la première peinture : on attend qu'elles soient là, ou notées absentes.
        var limite = Date.now() + VUE.attenteMs;
        for (;;) {
            var etat = moteur.mesurer().images;
            if (etat.connues <= etat.decodees + etat.absentes || Date.now() > limite) break;
            await _pause(60);
        }
        moteur.mesurer();
        var couches = moteur.couches();
        var canevas = document.createElement('canvas');
        canevas.width = VUE.largeur;
        canevas.height = VUE.hauteur;
        var ctx = canevas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, VUE.largeur, VUE.hauteur);
        [couches.fond, couches.images, couches.surligneur, couches.encre].forEach(function (c) {
            if (!c || !c.width || !c.height) return;
            ctx.globalAlpha = c === couches.surligneur ? couches.opaciteSurligneur : 1;
            ctx.drawImage(c, 0, 0, VUE.largeur, VUE.hauteur);
        });
        return await new Promise(function (resolve) { canevas.toBlob(resolve, 'image/jpeg', VUE.qualite); });
    } catch (e) {
        console.warn('[Tableau blanc] La petite vue du modèle n\'a pas pu être dessinée :', e && e.name);
        return null;
    } finally {
        if (moteur) moteur.fermer();
        hote.remove();
    }
}

window.TableauBlancBibliotheque = {
    CLE_FICHES: CLE_FICHES,
    PREFIXE_CONTENU: PREFIXE_CONTENU,
    CLE_IMAGES: CLE_IMAGES,
    SOURCE_PERSONNELLE: SOURCE_PERSONNELLE,
    SOURCE_LUCIOLE: SOURCE_LUCIOLE,
    SOURCE_COLLEGUE: SOURCE_COLLEGUE,
    VUE: VUE,
    cleContenu: cleContenu,
    lireFiches: lireFiches,
    ficheDe: ficheDe,
    lireImages: lireImages,
    lireContenu: lireContenu,
    fichiersDe: fichiersDe,
    fichiersDesModeles: fichiersDesModeles,
    modelesDuTableau: modelesDuTableau,
    estDeLaDemo: estDeLaDemo,
    libererImages: libererImages,
    garder: garder,
    recevoir: recevoir,
    utiliser: utiliser,
    renommer: renommer,
    supprimer: supprimer,
    dessinerVue: dessinerVue
};

})();
