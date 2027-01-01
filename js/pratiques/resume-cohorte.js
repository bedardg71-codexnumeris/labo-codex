/* ===============================
   MODULE : RÉSUMÉ D'UNE COHORTE RELUE (28 déc. 2026)
   Consigne : plans de travail/CONSIGNE-2026-12-28-ecran-comparaison-des-trimestres.md (§ 1, points 4 et 5)
   Décisions de Grégoire (28 déc. 2026) : D4 (réunion de groupes), D5 (les trois étages), D7 et D10 (alignement).

   Vocation
     De ce que rend `RelectureCohorte.simulerCohorteDepuisCodexData` pour un ou plusieurs groupes, tirer ce qu'une
     colonne de Labo › Comparaison › « Des groupes » montre : des COMPTES, jamais un élève.
     PUR : aucun stockage, aucun DOM, AUCUNE RÈGLE DE CALCUL. Les états (défi, en progression, force, sans repère) et
     les notes sont ceux que le moteur a rendus ; ce module les compte.

   Les règles
     1. RÉUNION (D4). Plusieurs groupes se réunissent s'ils ont le même cours et la même pratique. Sinon la réunion
        est refusée, et la raison est rendue ('cours-differents', 'pratiques-differentes').
     2. ÉTAGE 1, LES OBJETS SUIVIS. Pour chaque objet (critère du cours, objectif ou cible), le nombre d'élèves dans
        chaque état. Un élève dont la lecture ne porte pas l'objet est compté « sans repère ». Chaque « sans repère » est
        aussi compté par RAISON, celle du moteur (`ObjetSuivi.RAISONS`) ; l'objet absent de la lecture : 'aucun-niveau'.
        Avec eux, ce qu'on sait de l'objet, en nombre d'élèves (29 déc. 2026) : `avecNiveau` (un niveau est lu) et
        `deuxTraces` (au moins deux productions, observations ou conversations, même sans niveau).
     3. ÉTAGE 2, LES ZONES. La position de la note devant les deux seuils, comptée sur les notes constructibles.
     4. ÉTAGE 3, LES NOTES. Médiane, plus basse et plus haute, sur les notes constructibles. Une note « non
        constructible » est comptée À PART : elle ne vaut jamais 0.
     5. L'IDENTITÉ D'UN OBJET (D7, D10). Un critère du cours est suivi par son NOM (`CriteresDuCours`) : deux
        trimestres qui nomment un critère de la même façon lui donnent le même identifiant d'objet, même si leurs
        grilles ne sont pas les mêmes. On garde donc, pour chaque critère, ses ORIGINES : les identifiants que ses
        critères de grille portent dans les évaluations du groupe. Deux objets partagent une ligne d'office quand ils
        ont le même identifiant ET les mêmes origines (SUPPOSÉ, dit au rapport). Deux objets de même nom qui n'y
        arrivent pas sont PROPOSÉS : c'est l'enseignant·e qui confirme, paire par paire (`paires`).
     6. UNE LIGNE NE PORTE QU'UN OBJET PAR COLONNE. Une paire confirmée qui réunirait deux objets d'une même colonne
        est laissée de côté.

   API (window.ResumeCohorte)
     cleDuNom(nom) · reunionPossible(relectures) · resumer(relectures, options) · aligner(colonnes, paires)
     seuilsDeLEchelle(echelle) · ecartDeSeuils(listeDeSeuils) · clePaire(a, b)
   =============================== */

(function() {
'use strict';

var ETATS = ['defi', 'progression', 'force', 'sansRepere'];
var AUCUN_NIVEAU = 'aucun-niveau';   // le mot du moteur (`ObjetSuivi.RAISONS.AUCUN_NIVEAU`)

function _liste(v) { return Array.isArray(v) ? v : []; }
function _estNombre(v) { return typeof v === 'number' && isFinite(v); }

/** La règle du nom d'un critère : celle de `cleCritere` (profil-etudiant-helpers.js), reprise pour rester pur. */
function cleDuNom(nom) {
    return String(nom === undefined || nom === null ? '' : nom).toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '');
}

/* ------------------------------------------------------------------ Règle 1 : la réunion */

function reunionPossible(relectures) {
    var lues = _liste(relectures).filter(function(r) { return r && r.groupe; });
    if (lues.length < 2) return { ok: true, raison: null };
    var cours = {};
    var pratiques = {};
    lues.forEach(function(r) {
        cours[String(r.groupe.coursId || r.groupe.cours || '')] = true;
        pratiques[String((r.pratique && r.pratique.id) || r.groupe.pratiqueDuGroupe || '')] = true;
    });
    if (Object.keys(cours).length > 1) return { ok: false, raison: 'cours-differents' };
    if (Object.keys(pratiques).length > 1) return { ok: false, raison: 'pratiques-differentes' };
    return { ok: true, raison: null };
}

/* ------------------------------------------------------------------ Règle 5 : les origines d'un critère */

/** Par clé de nom, ce que les évaluations des élèves disent du critère : ses identifiants de grille, ses pondérations, ses types. */
function _originesDesCriteres(eleves) {
    var parNom = {};
    eleves.forEach(function(e) {
        var j = e && e.jugement;
        if (!j || j.forme !== 'criteres') return;
        _liste(j.valeur).forEach(function(evaluation) {
            _liste(evaluation && evaluation.criteres).forEach(function(c) {
                if (!c || !c.nom) return;
                var o = parNom[cleDuNom(c.nom)] || (parNom[cleDuNom(c.nom)] = { ids: {}, ponderations: {}, types: {} });
                if (c.critereId) o.ids[String(c.critereId)] = true;
                if (_estNombre(c.ponderation)) o.ponderations[String(c.ponderation)] = c.ponderation;
                if (c.type) o.types[String(c.type)] = true;
            });
        });
    });
    return parNom;
}

/** Les descriptions que les grilles donnent aux critères nommés par ces identifiants. */
function _descriptions(ids, grilles) {
    var vues = {};
    _liste(grilles).forEach(function(g) {
        _liste(g && g.criteres).forEach(function(c) {
            if (!c || ids.indexOf(String(c.id)) === -1) return;
            var texte = String(c.description || '').trim();
            if (texte) vues[texte] = true;
        });
    });
    return Object.keys(vues).sort();
}

function _genre(objet, mode) {
    if (mode === 'cibles') return 'cible';
    return objet.objectif ? 'objectif' : 'critere';
}

/* ------------------------------------------------------------------ Règles 2 à 4 : les comptes */

function _mediane(valeurs) {
    if (valeurs.length === 0) return null;
    var t = valeurs.slice().sort(function(a, b) { return a - b; });
    var m = Math.floor(t.length / 2);
    return (t.length % 2 === 1) ? t[m] : (t[m - 1] + t[m]) / 2;
}

function _compteVide() { return { defi: 0, progression: 0, force: 0, sansRepere: 0 }; }
function _etatConnu(etat) { return ETATS.indexOf(etat) !== -1 ? etat : 'sansRepere'; }

function _nombreDeTraces(traces) {
    return ['copies', 'observations', 'conversations'].reduce(function(n, k) { return n + (Number(traces && traces[k]) || 0); }, 0);
}

function _compterUneRaison(raisons, raison, n) { raisons[raison] = (raisons[raison] || 0) + n; }

function _compterLesObjets(eleves, grilles) {
    var origines = _originesDesCriteres(eleves);
    var ordre = [];
    var parId = {};
    eleves.forEach(function(e) {
        var lecture = (e && e.objetsSuivis) || {};
        _liste(lecture.objets).forEach(function(o) {
            if (!o || !o.id) return;
            var id = String(o.id);
            if (!parId[id]) {
                var genre = _genre(o, lecture.mode);
                var source = (genre === 'critere' && origines[id]) || { ids: {}, ponderations: {}, types: {} };
                var ids = Object.keys(source.ids).sort();
                parId[id] = {
                    id: id, nom: String(o.nom || id), genre: genre, origines: ids,
                    ponderations: Object.keys(source.ponderations).map(function(k) { return source.ponderations[k]; }).sort(function(a, b) { return a - b; }),
                    types: Object.keys(source.types).sort(),
                    descriptions: _descriptions(ids, grilles),
                    comptes: _compteVide(), raisons: {}, avecNiveau: 0, deuxTraces: 0, lus: 0
                };
                ordre.push(id);
            }
            var etat = _etatConnu(o.etat);
            parId[id].comptes[etat]++;
            if (etat === 'sansRepere') _compterUneRaison(parId[id].raisons, o.raison || AUCUN_NIVEAU, 1);
            if (o.retenu) parId[id].avecNiveau++;
            if (_nombreDeTraces(o.traces) >= 2) parId[id].deuxTraces++;
            parId[id].lus++;
        });
    });
    return ordre.map(function(id) {
        var objet = parId[id];
        var absents = eleves.length - objet.lus;   // règle 2 : l'élève dont la lecture ne porte pas l'objet
        objet.comptes.sansRepere += absents;
        if (absents > 0) _compterUneRaison(objet.raisons, AUCUN_NIVEAU, absents);
        delete objet.lus;
        return objet;
    });
}

function _compterLesZones(eleves) {
    var zones = _compteVide();
    var raisons = {};
    eleves.forEach(function(e) {
        var note = (e && e.note) || {};
        if (!note.constructible) return;
        var position = note.position || {};
        var etat = _etatConnu(position.etat);
        zones[etat]++;
        if (etat === 'sansRepere' && position.raison) _compterUneRaison(raisons, position.raison, 1);
    });
    return { comptes: zones, raisons: raisons };
}

function _compterLesNotes(eleves) {
    var valeurs = [];
    var nonConstructibles = 0;
    eleves.forEach(function(e) {
        var note = (e && e.note) || {};
        if (note.constructible && _estNombre(note.valeur)) valeurs.push(note.valeur);
        else nonConstructibles++;
    });
    return {
        constructibles: valeurs.length, nonConstructibles: nonConstructibles,
        mediane: _mediane(valeurs),
        min: valeurs.length ? Math.min.apply(null, valeurs) : null,
        max: valeurs.length ? Math.max.apply(null, valeurs) : null
    };
}

/**
 * Le résumé d'une colonne.
 * @param {Array} relectures - ce que rend `simulerCohorteDepuisCodexData`, une par groupe réuni (toutes `ok`)
 * @param {{grilles?: Array}} [options] - les grilles du fichier, pour la description des critères
 * @returns {{eleves:number, mode:?string, objets:Array, zones:Object, notes:Object, champsEcartesLus:Array<string>}}
 */
function resumer(relectures, options) {
    var eleves = [];
    var mode = null;
    _liste(relectures).forEach(function(r) {
        _liste(r && r.eleves).forEach(function(e) {
            eleves.push(e);
            if (!mode && e && e.objetsSuivis && e.objetsSuivis.mode) mode = e.objetsSuivis.mode;
        });
    });
    return {
        eleves: eleves.length,
        mode: mode,
        objets: _compterLesObjets(eleves, options && options.grilles),
        zones: _compterLesZones(eleves),
        notes: _compterLesNotes(eleves),
        champsEcartesLus: _champsEcartesLus(relectures)
    };
}

/**
 * 1er janv. 2027 — CE QUE LE FICHIER A LAISSÉ ET QUE LE CALCUL LIT, pour toute la colonne : la réunion, sans doublon et
 * dans l'ordre de la relecture, des `champsEcartesLus` de ses groupes. L'écran s'en sert pour le dire (un fichier fait
 * avant la version 1.3 des règles d'anonymisation n'a pas les jugements sans grille des spécifications).
 */
function _champsEcartesLus(relectures) {
    var vus = [];
    _liste(relectures).forEach(function(r) {
        _liste(r && r.champsEcartesLus).forEach(function(c) { if (vus.indexOf(c) === -1) vus.push(c); });
    });
    return vus;
}

/* ------------------------------------------------------------------ Règles 5 et 6 : l'alignement */

function _memesOrigines(a, b) {
    return a.origines.length === b.origines.length && a.origines.every(function(id, i) { return id === b.origines[i]; });
}

/** Les deux objets partagent une ligne d'office : même identifiant, même genre, mêmes origines. */
function _identiques(a, b) {
    return a.id === b.id && a.genre === b.genre && _memesOrigines(a, b);
}

/** La clé d'un objet dans une colonne, pour une paire confirmée : `<cléDeLaColonne>|<identifiant>`. */
function _cleObjet(colonne, objet) { return String(colonne.cle) + '|' + objet.id; }

/** La clé d'une paire, sans ordre : les deux clés d'objet, triées. */
function clePaire(a, b) { return [String(a), String(b)].sort().join(' = '); }

function _memesTextes(a, b) { return a.length === b.length && a.every(function(t, i) { return t === b[i]; }); }
function _memesNombres(a, b) { return _memesTextes(a.map(String), b.map(String)); }

/** Ce qui diffère entre deux objets de même nom : ce que l'écran signale avant que l'enseignant·e confirme. */
function _signaux(a, b) {
    return {
        identifiants: !(a.id === b.id && _memesOrigines(a, b)),
        description: !_memesTextes(a.descriptions, b.descriptions),
        ponderation: !_memesNombres(a.ponderations, b.ponderations)
    };
}

/**
 * Range les objets des colonnes en lignes.
 * @param {Array<{cle:string, objets:Array}>} colonnes - `cle` : ce qui nomme la colonne dans une paire confirmée
 * @param {Object} [paires] - { [clePaire]: vrai } : les paires que l'enseignant·e a confirmées
 * @returns {{lignes:Array<{nom:string, cellules:Array<?Object>}>, propositions:Array}}
 */
function aligner(colonnes, paires) {
    var cols = _liste(colonnes);
    var confirmees = paires || {};
    var noeuds = [];
    cols.forEach(function(colonne, i) {
        _liste(colonne && colonne.objets).forEach(function(objet) {
            noeuds.push({ col: i, objet: objet, cle: _cleObjet(colonne, objet), ligne: null });
        });
    });
    var lignes = [];
    function ligneLibre(ligne, noeud) { return ligne.cellules[noeud.col] === null; }
    function vontEnsemble(a, b) {
        return a.col !== b.col && (_identiques(a.objet, b.objet) || !!confirmees[clePaire(a.cle, b.cle)]);
    }
    noeuds.forEach(function(n) {
        var hote = null;
        for (var i = 0; i < lignes.length && !hote; i++) {
            var l = lignes[i];
            if (ligneLibre(l, n) && l.noeuds.some(function(m) { return vontEnsemble(m, n); })) hote = l;   // règle 6
        }
        if (!hote) {
            hote = { nom: n.objet.nom, cellules: cols.map(function() { return null; }), noeuds: [] };
            lignes.push(hote);
        }
        hote.cellules[n.col] = n.objet;
        hote.noeuds.push(n);
        n.ligne = hote;
    });

    var propositions = [];
    for (var a = 0; a < noeuds.length; a++) {
        for (var b = a + 1; b < noeuds.length; b++) {
            var x = noeuds[a], y = noeuds[b];
            if (x.col === y.col || x.ligne === y.ligne) continue;
            if (x.objet.genre !== y.objet.genre || cleDuNom(x.objet.nom) !== cleDuNom(y.objet.nom)) continue;
            // Une proposition qui ne pourrait pas tenir (règle 6) n'est pas faite.
            if (x.ligne.cellules[y.col] !== null || y.ligne.cellules[x.col] !== null) continue;
            propositions.push({
                cle: clePaire(x.cle, y.cle), nom: x.objet.nom,
                a: { col: x.col, id: x.objet.id }, b: { col: y.col, id: y.objet.id },
                signaux: _signaux(x.objet, y.objet)
            });
        }
    }
    return {
        lignes: lignes.map(function(l) {
            return { nom: l.nom, cellules: l.cellules, confirmee: l.noeuds.some(function(m, i) {
                return l.noeuds.slice(i + 1).some(function(n) { return !_identiques(m.objet, n.objet); });
            }) };
        }),
        propositions: propositions
    };
}

/* ------------------------------------------------------------------ Les seuils d'une échelle */

/**
 * Les deux seuils d'une échelle, chacun avec le bas de la plage de son niveau.
 * @returns {?{suffisance:?{code,nom,min}, maitrise:?{code,nom,min}}} null : l'échelle ne porte aucun des deux
 */
function seuilsDeLEchelle(echelle) {
    if (!echelle) return null;
    function niveau(code) {
        var norme = String(code === undefined || code === null ? '' : code).trim().toUpperCase();
        if (!norme) return null;
        var n = _liste(echelle.niveaux).filter(function(x) { return x && String(x.code).trim().toUpperCase() === norme; })[0];
        if (!n) return null;
        var min = (n.min === undefined || n.min === null || String(n.min).trim() === '') ? null : Number(n.min);
        return { code: norme, nom: n.nom ? String(n.nom) : norme, min: _estNombre(min) ? min : null };
    }
    var s = niveau(echelle.seuilSuffisance);
    var m = niveau(echelle.seuilMaitrise);
    return (s || m) ? { suffisance: s, maitrise: m } : null;
}

/**
 * D9. Le document où les échelles SANS seuils reçoivent ceux que l'enseignant·e a posés. Le document reçu n'est pas
 * touché : celui qui est rendu ne partage que ce qui n'a pas changé. Une échelle qui porte déjà un seuil garde les siens.
 * @param {Object} document - un codex data
 * @param {Object} poses - { [echelleId]: { suffisance, maitrise } } : des codes de niveau
 * @returns {Object} le même document si rien ne s'applique, sinon une copie aux échelles complétées
 */
function avecSeuilsPoses(document, poses) {
    var echelles = _liste(document && document.bibliotheques && document.bibliotheques.echelles);
    var change = false;
    var completees = echelles.map(function(e) {
        var pose = e && poses ? poses[String(e.id)] : null;
        if (!pose || seuilsDeLEchelle(e)) return e;
        change = true;
        var copie = Object.assign({}, e);
        copie.seuilSuffisance = pose.suffisance;
        copie.seuilMaitrise = pose.maitrise;
        return copie;
    });
    if (!change) return document;
    return Object.assign({}, document, { bibliotheques: Object.assign({}, document.bibliotheques, { echelles: completees }) });
}

/**
 * Les colonnes situent-elles leurs notes devant les mêmes seuils ? Compare le bas de la plage des deux niveaux.
 * @param {Array<?Object>} listeDeSeuils - un `seuilsDeLEchelle` par colonne (null : sans seuils, hors de la comparaison)
 * @returns {boolean} vrai s'il y a un écart entre deux colonnes qui portent des seuils
 */
function ecartDeSeuils(listeDeSeuils) {
    var vus = {};
    _liste(listeDeSeuils).forEach(function(s) {
        if (!s) return;
        vus[[s.suffisance ? s.suffisance.min : 'x', s.maitrise ? s.maitrise.min : 'x'].join('/')] = true;
    });
    return Object.keys(vus).length > 1;
}

var api = {
    ETATS: ETATS.slice(),
    cleDuNom: cleDuNom,
    reunionPossible: reunionPossible,
    resumer: resumer,
    aligner: aligner,
    clePaire: clePaire,
    seuilsDeLEchelle: seuilsDeLEchelle,
    avecSeuilsPoses: avecSeuilsPoses,
    ecartDeSeuils: ecartDeSeuils
};
if (typeof window !== 'undefined') window.ResumeCohorte = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;

})();
