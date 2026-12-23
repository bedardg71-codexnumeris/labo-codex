/* ===============================
   MODULE FICHIERS-RESTES — #1077 et #1019 : les fichiers d'un trimestre supprimé (22 déc. 2026)

   LE DÉFAUT. Jusqu'à la version 1.286, `supprimerTrimestre` (js/trimestres.js) retirait les clés du
   trimestre et laissait, dans le magasin `fichiers`, les fichiers de ses productions, et sous
   `thumbnail_<id>` leurs vignettes. La fenêtre promettait pourtant que les productions étaient
   effacées « pour de bon ».

   CE QUE FAIT CE MODULE, en deux parts (CLAUDE.md, « tarir n'est pas réparer ») :
   - LA SOURCE : `releverPourSuppression` et `retirerApresSuppression`, que `supprimerTrimestre`
     appelle avant et après le retrait des clés. Seuls partent les fichiers propres au trimestre
     supprimé : un id qu'un autre trimestre ou la démo désigne encore reste.
   - LE STOCK : `chercher` et `retirer`, derrière Réglages › Données › Maintenance › « Fichiers
     restés d'un trimestre supprimé ». La recherche ne modifie rien ; le retrait est un second
     geste, confirmé (décision de Grégoire du 15 oct. 2026 : rien ne part sans un geste).

   LA RÈGLE de ce qu'une liste désigne est celle du codex (`Codex.idsReferencesParLesListes`,
   js/codex.js), partagée et non recopiée : la purge à l'ouverture d'un codex lit la même.

   ⚠ Le codex n'emporte que les fichiers qu'une liste désigne (`genererCodex`) : un fichier resté
   n'est dans aucun codex. Le retirer est définitif, et la fenêtre le dit.
   =============================== */

(function () {
'use strict';

/** Un import peut écrire le fichier avant sa fiche : un fichier rangé depuis moins d'une heure n'est pas « resté ». */
var DELAI_FICHIER_RECENT_MS = 60 * 60 * 1000;

/** Valeur de repli d'une lecture : la revoir, c'est que la clé listée n'a pas pu être lue. */
var NON_LUE = { nonLue: true };

var MOTS = {
    // Textes proposés le 22 déc. 2026, à valider par Grégoire.
    aucun: 'Aucun fichier resté.',
    enCours: 'Recherche en cours…',
    demo: 'La démonstration est ouverte : la recherche ne se fait pas ici. Quitte la démonstration, puis reviens.',
    basePasPrete: 'Le stockage de ce navigateur n’est pas prêt : aucune recherche n’a été faite. Recharge la page, puis réessaie.',
    lectureImpossible: 'Une partie des données n’a pas pu être lue : aucune recherche n’a été faite, et rien n’a été retiré.',
    confirmation: function (n) {
        return {
            titre: n > 1 ? 'Retirer ces ' + n + ' fichiers ?' : 'Retirer ce fichier ?',
            message: n > 1
                ? 'Ils ne sont dans aucun trimestre, et ton codex ne les contient pas : les retirer est définitif.'
                : 'Il n’est dans aucun trimestre, et ton codex ne le contient pas : le retirer est définitif.'
        };
    }
};

function pluriel(n, un, plusieurs) { return n > 1 ? plusieurs : un; }

/** « N fichiers, environ X Mo, ne sont plus rattachés à aucun trimestre. » */
function direLeResultat(n, octets) {
    if (!n) return MOTS.aucun;
    var taille = (window.TailleFichier && typeof window.TailleFichier.dire === 'function')
        ? window.TailleFichier.dire(octets)
        : (Math.round(octets / 104857.6) / 10).toLocaleString('fr-CA') + ' Mo';
    return n + pluriel(n, ' fichier', ' fichiers') + ', environ ' + taille + ', '
        + pluriel(n, 'n’est plus rattaché', 'ne sont plus rattachés') + ' à aucun trimestre.';
}

/** La règle du codex, lue à l'appel : codex.js se charge après trimestres.js. */
function regleDuCodex() {
    var C = window.Codex;
    if (!C || typeof C.idsReferencesParLesListes !== 'function' || typeof C.idsDuDemo !== 'function'
        || typeof C.cleReferenceDesFichiers !== 'function' || !Array.isArray(C.LISTES_DU_DEMO)) return null;
    return C;
}

/** Une clé dont la valeur désigne des fichiers : une liste (règle large du codex), ou une liste du démo. */
function cleQuiDesigne(regle, nomCle) {
    return regle.cleReferenceDesFichiers(nomCle) || regle.LISTES_DU_DEMO.indexOf(nomCle) !== -1;
}

/** Les ids que `donnees` désigne : les listes de fichiers de tous les trimestres, et le démo (annotations comprises). */
function idsDesignes(regle, donnees) {
    var ids = regle.idsReferencesParLesListes(donnees);
    Object.keys(regle.idsDuDemo(donnees)).forEach(function (id) { ids[id] = true; });
    return ids;
}

/**
 * FONCTION PURE. Les fichiers propres à un trimestre qu'on supprime : ceux que désignent ses
 * listes (`clesDuTrimestre`), moins ceux qu'une autre clé de `donnees` désigne encore.
 * @param {Object} regle - `window.Codex` (ou sa doublure)
 * @param {Object<string, *>} donnees - toutes les clés qui désignent des fichiers, et leur valeur
 * @param {string[]} clesDuTrimestre - les clés que la suppression va retirer
 * @returns {{aRetirer: string[], gardes: string[]}} `gardes` : désignés aussi ailleurs
 */
function planifierSuppression(regle, donnees, clesDuTrimestre) {
    var duTrimestre = {};
    var ailleurs = {};
    var partent = {};
    (clesDuTrimestre || []).forEach(function (c) { partent[c] = true; });
    Object.keys(donnees || {}).forEach(function (c) {
        (partent[c] ? duTrimestre : ailleurs)[c] = donnees[c];
    });
    var idsTrimestre = Object.keys(idsDesignes(regle, duTrimestre));
    var idsAilleurs = idsDesignes(regle, ailleurs);
    return {
        aRetirer: idsTrimestre.filter(function (id) { return !idsAilleurs[id]; }),
        gardes: idsTrimestre.filter(function (id) { return !!idsAilleurs[id]; })
    };
}

/**
 * FONCTION PURE. Les fichiers du magasin que plus rien ne désigne, moins les récents.
 * @param {Object} regle
 * @param {Object<string, *>} donnees - toutes les clés qui désignent des fichiers, démo comprise
 * @param {Array<{id: string, dateStored?: string, octets?: number}>} fichiers - le magasin
 * @param {number} maintenant - Date.now()
 * @returns {{restes: Array<{id: string, octets: number}>, recents: string[]}}
 */
function planifierRecherche(regle, donnees, fichiers, maintenant) {
    var designes = idsDesignes(regle, donnees);
    var restes = [];
    var recents = [];
    (fichiers || []).forEach(function (f) {
        if (!f || !f.id || designes[f.id]) return;
        var quand = f.dateStored ? Date.parse(f.dateStored) : NaN;
        // Une date illisible ou à venir ne prouve pas l'ancienneté : dans le doute, le fichier reste.
        if (f.dateStored && (isNaN(quand) || maintenant - quand < DELAI_FICHIER_RECENT_MS)) { recents.push(f.id); return; }
        restes.push({ id: f.id, octets: f.octets || 0 });
    });
    return { restes: restes, recents: recents };
}

/** Toutes les clés du stockage : IndexedDB, localStorage et cache mémoire (voir `supprimerTrimestre`). */
async function toutesLesCles() {
    var cles = new Set(await db.keys());
    if (typeof db.keysSync === 'function') db.keysSync().forEach(function (k) { cles.add(k); });
    return Array.from(cles).filter(function (k) { return typeof k === 'string'; });
}

/**
 * Lit la valeur de chaque clé de `cles` qui désigne des fichiers. Une clé listée qui ne se lit
 * pas fait tout échouer (`null`) : sans elle, un fichier encore désigné passerait pour resté.
 * @returns {Promise<Object<string, *>|null>}
 */
async function lireCeQuiDesigne(regle, cles) {
    var donnees = {};
    for (var i = 0; i < cles.length; i++) {
        var c = cles[i];
        if (!cleQuiDesigne(regle, c)) continue;
        var v;
        try { v = await db.get(c, NON_LUE); } catch (e) { return null; }
        if (v === NON_LUE || v === undefined) return null;
        donnees[c] = v;
    }
    return donnees;
}

/**
 * AVANT le retrait des clés d'un trimestre : les fichiers qui lui sont propres.
 * Ne modifie rien. Sur un doute (règle absente, lecture en échec), aucun fichier n'est relevé
 * et `nonVerifie` le dit : la suppression laisse alors des fichiers, que la recherche retrouve.
 * @param {string[]} clesDuTrimestre - les clés que la suppression va retirer
 * @returns {Promise<{aRetirer: string[], gardes: string[], nonVerifie: boolean}>}
 */
async function releverPourSuppression(clesDuTrimestre) {
    var rien = { aRetirer: [], gardes: [], nonVerifie: true };
    var regle = regleDuCodex();
    if (!regle) return rien;
    try {
        var cles = await toutesLesCles();
        var donnees = await lireCeQuiDesigne(regle, cles);
        if (!donnees) return rien;
        var plan = planifierSuppression(regle, donnees, clesDuTrimestre);
        return { aRetirer: plan.aRetirer, gardes: plan.gardes, nonVerifie: false };
    } catch (e) {
        console.error('[Fichiers restés] Relevé avant la suppression impossible :', e);
        return rien;
    }
}

/** Retire un fichier par le chemin habituel (dossier du disque compris), sinon par la base. */
async function retirerUnFichier(id) {
    var ts = window.travauxStockage;
    if (ts && typeof ts.supprimerBlob === 'function') await ts.supprimerBlob(id);
    else await db.deleteBlob(id);
}

/** Retire la vignette d'un fichier, et son image gardée en mémoire. */
async function retirerUneVignette(id) {
    var ts = window.travauxStockage;
    if (ts && typeof ts.supprimerThumbnail === 'function') await ts.supprimerThumbnail(id);
    else await db.remove('thumbnail_' + id);
}

/**
 * APRÈS le retrait des clés : les fichiers relevés, puis leurs vignettes. Un fichier qui résiste
 * n'arrête rien ; il est compté, et l'appelant le dit.
 * @param {string[]} ids
 * @returns {Promise<{retires: number, echecs: string[]}>}
 */
async function retirerApresSuppression(ids) {
    var bilan = { retires: 0, echecs: [] };
    for (var i = 0; i < (ids || []).length; i++) {
        try {
            await retirerUnFichier(ids[i]);
            bilan.retires++;
        } catch (e) {
            bilan.echecs.push(ids[i]);
            console.error('[Fichiers restés] Fichier non retiré : ' + ids[i], e);
            continue;   // la vignette d'un fichier resté en place reste avec lui
        }
        try { await retirerUneVignette(ids[i]); } catch (e2) {
            console.warn('[Fichiers restés] Vignette non retirée : ' + ids[i], e2);
        }
    }
    return bilan;
}

/** Ce qui empêche la recherche (démo ouverte, base pas prête) : le message à montrer, ou null. */
function empechement(regle) {
    if (typeof window.estEnModeDemo === 'function' && window.estEnModeDemo()) return MOTS.demo;
    var basePrete = !!window.db && db.ready && db.useIndexedDB && !!db.db
        && typeof db.listBlobIds === 'function' && typeof db.getBlob === 'function';
    return (regle && basePrete) ? null : MOTS.basePasPrete;
}

/** Les fichiers du magasin qu'aucune clé ne désigne, avec leur date et leur taille. Seuls ces candidats sont lus. */
async function lireLesCandidats(designes) {
    var ids = await db.listBlobIds();
    var fichiers = [];
    for (var i = 0; i < ids.length; i++) {
        if (designes[ids[i]]) continue;
        var enr = await db.getBlob(ids[i]);
        if (!enr) continue;   // parti entre-temps
        fichiers.push({ id: ids[i], dateStored: enr.dateStored, octets: (enr.blob && enr.blob.size) || 0 });
    }
    return fichiers;
}

/**
 * LA RECHERCHE du stock. Lecture seule : aucune écriture, ni en base ni en mémoire.
 * @returns {Promise<{erreur: string}|{restes: Array<{id: string, octets: number}>, octets: number, recents: number}>}
 */
async function chercher() {
    var regle = regleDuCodex();
    var refus = empechement(regle);
    if (refus) return { erreur: refus };
    try {
        if (typeof db.flush === 'function') await db.flush();   // attend les écritures lancées, n'en lance aucune
        var cles = await toutesLesCles();
        // `db.keys()` rend une liste vide quand sa lecture échoue : sans aucune clé, rien n'est prouvé.
        var donnees = cles.length > 0 ? await lireCeQuiDesigne(regle, cles) : null;
        if (!donnees) return { erreur: MOTS.lectureImpossible };
        var fichiers = await lireLesCandidats(idsDesignes(regle, donnees));
        var plan = planifierRecherche(regle, donnees, fichiers, Date.now());
        var octets = plan.restes.reduce(function (s, f) { return s + f.octets; }, 0);
        return { restes: plan.restes, octets: octets, recents: plan.recents.length };
    } catch (e) {
        console.error('[Fichiers restés] Recherche impossible :', e);
        return { erreur: MOTS.lectureImpossible };
    }
}

/**
 * LE RETRAIT du stock. La liste est RECALCULÉE ici : seul part un fichier qui était dans la
 * liste montrée ET qui est encore resté maintenant. Un id redevenu désigné n'est pas touché.
 * @param {string[]} idsMontres - la liste que l'écran a montrée
 * @returns {Promise<{erreur: string}|{retires: number, octets: number, echecs: string[], epargnes: number}>}
 */
async function retirer(idsMontres) {
    var frais = await chercher();
    if (frais.erreur) return frais;
    var montres = {};
    (idsMontres || []).forEach(function (id) { montres[id] = true; });
    var cibles = frais.restes.filter(function (f) { return montres[f.id]; });
    var bilan = { retires: 0, octets: 0, echecs: [], epargnes: (idsMontres || []).length - cibles.length };
    for (var i = 0; i < cibles.length; i++) {
        try {
            await db.deleteBlob(cibles[i].id);
            bilan.retires++;
            bilan.octets += cibles[i].octets;
        } catch (e) {
            bilan.echecs.push(cibles[i].id);
            console.error('[Fichiers restés] Fichier non retiré : ' + cibles[i].id, e);
            continue;
        }
        try { await retirerUneVignette(cibles[i].id); } catch (e2) {
            console.warn('[Fichiers restés] Vignette non retirée : ' + cibles[i].id, e2);
        }
    }
    if (typeof db.flush === 'function') await db.flush();
    return bilan;
}

/** « … 3 fichiers n'ont pas pu être retirés … » : la fin d'un message quand un fichier a résisté. */
function direLesEchecs(n) {
    if (!n) return '';
    return n + pluriel(n, ' fichier n’a pas pu être retiré', ' fichiers n’ont pas pu être retirés')
        + ' : Réglages › Données › Maintenance › « Fichiers restés d’un trimestre supprimé » '
        + pluriel(n, 'le', 'les') + ' retrouve.';
}

/* ---------- L'écran : Réglages › Données › Maintenance ---------- */

var _montres = [];   // les ids de la dernière recherche affichée

function zones() {
    return {
        resultat: document.getElementById('resultatFichiersRestes'),
        retirer: document.getElementById('btnRetirerFichiersRestes')
    };
}

function afficher(texte, avecRetrait) {
    var z = zones();
    if (!z.resultat) return;
    z.resultat.textContent = texte;
    z.resultat.classList.remove('u-hide');
    if (z.retirer) z.retirer.classList.toggle('u-hide', !avecRetrait);
}

/** « Chercher ces fichiers » : le résultat dans la zone ; « Retirer ces fichiers… » ne paraît que s'il y en a. */
async function chercherFichiersRestes() {
    _montres = [];
    afficher(MOTS.enCours, false);
    var res = await chercher();
    if (res.erreur) { afficher(res.erreur, false); return; }
    _montres = res.restes.map(function (f) { return f.id; });
    afficher(direLeResultat(res.restes.length, res.octets), res.restes.length > 0);
}

/** « Retirer ces fichiers… » : le codex proposé (il ne les contient pas, et la fenêtre le dit), la confirmation, le retrait. */
async function retirerFichiersRestes() {
    if (_montres.length === 0) return;
    if (!window.Codex || typeof Codex.proposerAvantSuppression !== 'function') return;   // dans le doute, rien ne part
    if (!(await Codex.proposerAvantSuppression('fichiersRestes'))) return;
    var mots = MOTS.confirmation(_montres.length);
    var oui = await uiDialogues.confirmerAction({
        titre: mots.titre,
        message: mots.message,
        texteConfirmer: 'Retirer',
        variante: 'danger'
    });
    if (oui !== true) return;
    var bilan = await retirer(_montres);
    if (bilan.erreur) { afficher(bilan.erreur, false); return; }
    _montres = [];
    var phrases = [];
    if (bilan.retires > 0) {
        phrases.push(bilan.retires + pluriel(bilan.retires, ' fichier retiré.', ' fichiers retirés.'));
    } else if (bilan.echecs.length === 0) {
        phrases.push('Aucun fichier retiré.');
    }
    if (bilan.epargnes > 0) {
        phrases.push(bilan.epargnes + pluriel(bilan.epargnes,
            ' fichier a été gardé : il est de nouveau rattaché à un trimestre.',
            ' fichiers ont été gardés : ils sont de nouveau rattachés à un trimestre.'));
    }
    if (bilan.echecs.length > 0) {
        phrases.push(bilan.echecs.length + pluriel(bilan.echecs.length,
            ' fichier n’a pas pu être retiré. Relance la recherche pour le retrouver.',
            ' fichiers n’ont pas pu être retirés. Relance la recherche pour les retrouver.'));
    }
    afficher(phrases.join(' '), false);
    if (window.notifications) {
        if (bilan.echecs.length > 0) notifications.warning(phrases.join(' '));
        else if (bilan.retires > 0) notifications.succes(phrases[0]);
    }
}

window.FichiersRestes = {
    DELAI_FICHIER_RECENT_MS: DELAI_FICHIER_RECENT_MS,
    MOTS: MOTS,
    planifierSuppression: planifierSuppression,
    planifierRecherche: planifierRecherche,
    direLeResultat: direLeResultat,
    direLesEchecs: direLesEchecs,
    releverPourSuppression: releverPourSuppression,
    retirerApresSuppression: retirerApresSuppression,
    chercher: chercher,
    retirer: retirer
};
window.chercherFichiersRestes = chercherFichiersRestes;
window.retirerFichiersRestes = retirerFichiersRestes;

})();
