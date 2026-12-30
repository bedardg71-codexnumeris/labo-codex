/* ===============================
   MODULE : PRÉPARER LA COMPARAISON, LES RÈGLES (29 déc. 2026)
   Consigne : plans de travail/CONSIGNE-2026-12-29-comparaison-parcours-guide.md (§ 2)

   Vocation
     Ce que le parcours « Préparer la comparaison » (js/comparateur-parcours.js) doit savoir avant de dessiner une étape.
     PUR : aucun stockage, aucun DOM, aucune règle de calcul. On lui donne ce qu'on a lu.

   Les règles
     1. LES ÉCHELLES CITÉES. Une copie cite l'échelle de son `echelleId`, résolue comme `obtenirEchelleResolue`
        (profil-etudiant-calculs.js) : par `id` ou `idOriginal` ; sans `echelleId`, la seule échelle du trimestre.
        L'appelant donne les copies QUI COMPTENT : une échelle que rien ne lit n'est pas demandée.
     2. L'ÉTAT D'UNE ÉCHELLE. 'complete' (les deux seuils), 'partielle' (un seul), 'sans-seuils' (à poser),
        'introuvable' (citée, absente), 'non-designee' (la copie n'en cite aucune), 'illisible' (aucun niveau n'a de
        plage), 'dans-la-pratique' (écrite dans une pratique, hors de la bibliothèque : ses seuils ne se posent pas ici).
     3. UNE SEULE RÉPONSE. Les échelles sans seuils d'un trimestre qui ont les mêmes niveaux ET la même réponse (posée,
        commencée ou laissée) forment un lot. Deux échelles dont une seule a déjà sa réponse restent deux lots : rien
        n'est posé d'office sur la seconde.
     4. LES PAIRES À DEMANDER. Entre plus de deux colonnes, une paire que les autres entraînent déjà n'est pas demandée,
        ni une paire qui réunirait ce que l'enseignant·e a séparé, ni une qui mettrait deux objets dans une colonne.

   API (window.PreparationComparaison)
     nomDuTrimestre(id) · niveauxOrdonnes(echelle)
     echellesCitees(document, copies) · etatDeLEchelle(echelle) · echelleParId(document, id) · plusCitee(citees)
     lotsSansSeuils(echelles, reponseDe, memesNiveaux) · pairesADemander(alignement, gardees, refusees)
   =============================== */

(function() {
'use strict';

function _liste(v) { return Array.isArray(v) ? v : []; }

/* ------------------------------------------------------------------ Le nom d'un trimestre */

var NOMS_DES_SAISONS = { h: 'Hiver', e: 'Été', a: 'Automne' };

/** « Automne 2025 » depuis « a2025 » ; '' si l'identifiant ne le dit pas. */
function nomDuTrimestre(id) {
    var m = /^([hea])(\d{4})$/i.exec(String(id || ''));
    return m ? NOMS_DES_SAISONS[m[1].toLowerCase()] + ' ' + m[2] : '';
}

/* ------------------------------------------------------------------ Règles 1 et 2 : les échelles citées */

function _echelles(document) { return _liste(document && document.bibliotheques && document.bibliotheques.echelles).filter(Boolean); }
function _aDesNiveaux(e) { return !!e && Array.isArray(e.niveaux) && e.niveaux.length > 0; }

function _echelleDUnePratique(document, id) {
    var pratiqueId = String(id).slice('pratique-'.length);
    var p = _liste(document && document.bibliotheques && document.bibliotheques.pratiques).filter(function(x) { return x && String(x.id) === pratiqueId; })[0];
    return (p && p.config && _aDesNiveaux(p.config.echelle)) ? p.config.echelle : null;
}

/** L'échelle que ce trimestre donne pour cet identifiant (vide : la seule échelle du trimestre), ou null. */
function echelleParId(document, id) {
    var toutes = _echelles(document);
    if (!id) {
        var utilisables = toutes.filter(_aDesNiveaux);
        return utilisables.length === 1 ? utilisables[0] : null;
    }
    var e = toutes.filter(function(x) { return x.id === id || x.idOriginal === id; })[0];
    return _aDesNiveaux(e) ? e : null;
}

/** Les niveaux qui ont une plage, du plus faible au plus fort (`ordonnerNiveauxParPlage`). */
function niveauxOrdonnes(echelle) {
    var ordonner = (typeof window !== 'undefined') ? window.ordonnerNiveauxParPlage : null;
    return (echelle && typeof ordonner === 'function') ? _liste(ordonner(echelle.niveaux)) : [];
}

function etatDeLEchelle(echelle) {
    if (niveauxOrdonnes(echelle).length === 0) return 'illisible';
    var seuils = window.ResumeCohorte.seuilsDeLEchelle(echelle);
    if (!seuils) return 'sans-seuils';
    return (seuils.suffisance && seuils.maitrise) ? 'complete' : 'partielle';
}

function _fiche(document, id) {
    var deLaPratique = String(id || '').indexOf('pratique-') === 0;
    var echelle = deLaPratique ? _echelleDUnePratique(document, id) : echelleParId(document, id);
    if (!echelle) return { id: id ? String(id) : '', nom: '', nombre: 0, echelle: null, etat: id ? 'introuvable' : 'non-designee' };
    var etat = etatDeLEchelle(echelle);
    if (deLaPratique && etat !== 'complete') etat = 'dans-la-pratique';
    // L'identité est celle de l'échelle trouvée : c'est sous elle que ses seuils se gardent.
    var identite = deLaPratique ? String(id) : String(echelle.id);
    return { id: identite, nom: String(echelle.nom || identite), nombre: 0, echelle: echelle, etat: etat };
}

/**
 * Les échelles que ces copies citent, chacune avec le nombre de copies, de la plus citée à la moins citée, puis par nom.
 * @param {Object} document - un codex data
 * @param {Array} copies - les copies qui comptent
 */
function echellesCitees(document, copies) {
    var parId = {};
    var ordre = [];
    _liste(copies).forEach(function(c) {
        var fiche = _fiche(document, c.echelleId || '');
        var cleDeFiche = fiche.etat === 'introuvable' ? 'absente|' + fiche.id : 'la|' + fiche.id;
        if (!parId[cleDeFiche]) { parId[cleDeFiche] = fiche; ordre.push(cleDeFiche); }
        parId[cleDeFiche].nombre++;
    });
    // L'ordre du fichier anonymisé change d'une lecture à l'autre : celui-ci ne doit rien au hasard.
    return ordre.map(function(k) { return parId[k]; }).sort(function(a, b) { return (b.nombre - a.nombre) || a.nom.localeCompare(b.nom, 'fr') || (a.id < b.id ? -1 : 1); });
}

/** L'échelle la plus citée de la bibliothèque du trimestre (à égalité, la première par son nom), ou null. */
function plusCitee(citees) {
    return _liste(citees).filter(function(f) { return f.echelle && f.id.indexOf('pratique-') !== 0; })
        .reduce(function(max, f) { return (!max || f.nombre > max.nombre) ? f : max; }, null);
}

/* ------------------------------------------------------------------ Règle 3 : une seule réponse */

/**
 * Les échelles sans seuils, réunies en lots.
 * @param {Array} echelles - des fiches d'`echellesCitees`
 * @param {function(Object): Object} reponseDe - `{ suffisance, maitrise, laissee, date }` de cette échelle
 * @param {function(Object, Object): boolean} memesNiveaux - `EnsemblesCibles.memesNiveaux`
 */
function lotsSansSeuils(echelles, reponseDe, memesNiveaux) {
    var lots = [];
    _liste(echelles).filter(function(f) { return f.etat === 'sans-seuils'; }).forEach(function(f) {
        var r = reponseDe(f) || {};
        var signature = [r.suffisance || '', r.maitrise || '', r.laissee ? 'laissee' : ''].join('|');
        var lot = lots.filter(function(l) { return l.signature === signature && memesNiveaux(l.echelles[0].echelle, f.echelle); })[0];
        if (!lot) {
            lot = { signature: signature, echelles: [], reponse: r, niveaux: niveauxOrdonnes(f.echelle), nombre: 0 };
            lots.push(lot);
        }
        lot.echelles.push(f);
        lot.nombre += f.nombre;
    });
    return lots.map(function(l) {
        l.pose = !!(l.reponse.suffisance && l.reponse.maitrise);
        l.regle = l.pose || !!l.reponse.laissee;
        return l;
    });
}

/* ------------------------------------------------------------------ Règle 4 : les paires à demander */

/** Des groupes de lignes qui se réunissent, chacun avec les colonnes qu'il occupe. */
function _reunions(lignes) {
    var parent = lignes.map(function(l, i) { return i; });
    var occupees = lignes.map(function(l) { return l.cellules.map(Boolean); });
    function racine(i) { return parent[i] === i ? i : racine(parent[i]); }
    return {
        racine: racine,
        seGenent: function(a, b) { return occupees[racine(a)].some(function(o, i) { return o && occupees[racine(b)][i]; }); },
        reunir: function(a, b) {
            var x = racine(a), y = racine(b);
            occupees[x] = occupees[x].map(function(o, i) { return o || occupees[y][i]; });
            parent[y] = x;
        }
    };
}

function _ligneDe(lignes, bout) {
    for (var i = 0; i < lignes.length; i++) {
        var c = lignes[i].cellules[bout.col];
        if (c && c.id === bout.id) return i;
    }
    return -1;
}

/**
 * Les paires que l'étape « Critères » montre, et les lignes qui resteront.
 * @param {{lignes:Array, propositions:Array}} alignement - `ResumeCohorte.aligner(colonnes)`, SANS paire confirmée
 * @param {Object} gardees - les paires déjà confirmées, par clé
 * @param {Object} refusees - les paires décochées pendant la visite, par clé
 * @returns {{paires:Array<{cle, nom, a, b, signaux, gardee, cochee}>, groupes:Array<{nom, genre, colonnes:Array<boolean>, demandee:boolean}>}}
 *   `groupes` : ce qui sera côte à côte si les paires cochées sont confirmées
 */
function pairesADemander(alignement, gardees, refusees) {
    var lignes = alignement.lignes;
    var r = _reunions(lignes);
    var separees = [];
    var retenues = {};
    var paires = _liste(alignement.propositions).map(function(p) {
        return { p: p, x: _ligneDe(lignes, p.a), y: _ligneDe(lignes, p.b), refusee: !!refusees[p.cle], gardee: !!gardees[p.cle] };
    });
    function contredit(q) {
        return separees.some(function(s) {
            var a = r.racine(s.x), b = r.racine(s.y), x = r.racine(q.x), y = r.racine(q.y);
            return (a === x && b === y) || (a === y && b === x);
        });
    }
    function retenir(q) {
        if (r.racine(q.x) === r.racine(q.y) || r.seGenent(q.x, q.y) || contredit(q)) return;
        r.reunir(q.x, q.y);
        retenues[q.p.cle] = true;
    }
    paires.filter(function(q) { return q.refusee; }).forEach(function(q) { separees.push(q); });
    paires.filter(function(q) { return !q.refusee && q.gardee; }).forEach(retenir);
    paires.filter(function(q) { return !q.refusee && !q.gardee; }).forEach(retenir);

    var demandees = {};
    var montrees = paires.filter(function(q) { return q.refusee || retenues[q.p.cle]; });
    montrees.forEach(function(q) { demandees[r.racine(q.x)] = true; demandees[r.racine(q.y)] = true; });
    var groupes = [];
    var parRacine = {};
    lignes.forEach(function(l, i) {
        var k = r.racine(i);
        if (!parRacine[k]) {
            parRacine[k] = { nom: lignes[k].nom, genre: lignes[k].cellules.filter(Boolean)[0].genre, colonnes: l.cellules.map(function() { return false; }), demandee: !!demandees[k] };
            groupes.push(parRacine[k]);
        }
        l.cellules.forEach(function(c, j) { if (c) parRacine[k].colonnes[j] = true; });
    });
    return {
        paires: montrees.map(function(q) {
            return { cle: q.p.cle, nom: q.p.nom, a: q.p.a, b: q.p.b, signaux: q.p.signaux, gardee: q.gardee, cochee: !q.refusee };
        }),
        groupes: groupes
    };
}

var api = {
    nomDuTrimestre: nomDuTrimestre,
    echelleParId: echelleParId,
    etatDeLEchelle: etatDeLEchelle,
    niveauxOrdonnes: niveauxOrdonnes,
    echellesCitees: echellesCitees,
    plusCitee: plusCitee,
    lotsSansSeuils: lotsSansSeuils,
    pairesADemander: pairesADemander
};
if (typeof window !== 'undefined') window.PreparationComparaison = api;

})();
