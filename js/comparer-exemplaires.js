/* ===============================
   MODULE: COMPARER DEUX EXEMPLAIRES, RÉUNIR DEUX GRILLES IDENTIQUES (#291, 1.296 lot A)

   Rôle : fonctions PURES, sans lecture ni écriture de stockage, sans DOM. La fenêtre est dans
   js/bibliotheque-ui.js (`comparerDoublons`), le geste d'écriture dans js/grilles.js (`reunirGrilles`).
   Consigne : plans de travail/CONSIGNE-2026-12-23-reunir-et-partager.md, lot A.

   DÉCISION DE GRÉGOIRE (15 oct. 2026, DECISIONS-2026-10-15-groupe-3.md, question 5) : réunir seulement
   deux exemplaires IDENTIQUES ; garder celui qui porte le plus d'évaluations ; celles de l'autre passent
   dessus ; l'autre reste, c'est l'enseignant qui le supprime. Aucune note ne change. Différents :
   comparaison seulement.

   CE QUE « IDENTIQUE » VEUT DIRE POUR DEUX GRILLES (`grillesIdentiques`) : le même nom, le même type de
   grille, les mêmes critères dans le même ordre, champ pour champ. Tout champ que ce module ne connaît pas
   et qui diffère rend les grilles différentes. Ne comptent pas : les identifiants (celui de la grille,
   celui de chaque critère), les dates, l'auteur, la provenance, le lieu de rangement. Un champ absent et un
   champ vide ('' , null, [], {}) se valent.

   ⛔ LE PIÈGE : LES IDENTIFIANTS DE CRITÈRES. l'ancienne `dupliquerGrille` (retirée, #628, 1.305) donnait un identifiant neuf
   à chaque critère de la copie, et de telles copies existent ; une évaluation cite ses critères par `critereId` dans `criteres[]`, par clé dans
   `pointsAnalytiques` et `donneesAlgorithmiques`, et dans `critereRepriseCiblee`. Changer le seul
   `grilleId` laisserait des évaluations dont les critères ne se retrouvent plus. D'où :
     · `tableDesCriteres` : la correspondance par RANG, établie sur deux grilles déjà jugées identiques ;
     · `planifierReunion` : il relève, AVANT toute écriture, chaque endroit du trimestre qui cite l'autre
       grille, un de ses critères ou une de ses cartouches. Un endroit qu'il ne sait pas traiter est un
       REFUS, nommé. Rien n'est réécrit à l'aveugle.

   CE QUE LE PLAN TRAITE (et rien d'autre) :
     · `evaluationsSauvegardees` : `grilleId`, `criteres[].critereId`, les clés de `pointsAnalytiques` et de
       `donneesAlgorithmiques`, `critereRepriseCiblee`, `cartoucheId` ;
     · `productions` : `grilleId` (supposition SA1 : les productions suivent les évaluations).
   CE QU'IL LAISSE, EN LE SACHANT :
     · `grillesTemplates` : l'autre grille reste telle quelle ; une provenance qui la cite reste vraie ;
     · `cartouches_<autre grille>` : ses cartouches restent avec elle ;
     · `evaluation.journal[]` : l'histoire d'une évaluation dit ce qui était vrai à sa date ; une entrée
       neuve (`grille_reunie`) y écrit l'ancien et le nouvel identifiant, donc le geste se défait à la main ;
     · `grilleNom` de l'évaluation : c'est une photo prise à l'enregistrement, et les deux noms sont égaux.

   LES CARTOUCHES (supposition SA2). Chaque cartouche de l'autre grille doit avoir sa jumelle (mêmes
   commentaires, critère pour critère) sur la grille gardée : une évaluation qui cite une cartouche de
   l'autre grille pointe alors la jumelle. Sinon, refus.

   Testé dans tests/unit/comparer-exemplaires-291.test.js ; preuve des notes dans
   tests/unit/reunir-grilles-notes-291.test.js et tests/integration/reunir-grilles-291.spec.js.
   =============================== */

(function () {
'use strict';

/* ------------------------------------------------------------------
   Ce qui ne compte pas dans le contenu
   ------------------------------------------------------------------ */

/** Champs de tête qui disent QUI, QUAND, D'OÙ et OÙ, jamais QUOI. */
var HORS_CONTENU = ['id', 'idOriginal', 'inspireDe', 'inspireDeTrimestre', 'auteur', 'auteurOriginal',
    'metadata_cc', 'dansBibliotheque', 'isDemo'];

function estHorsContenu(champ) {
    return HORS_CONTENU.indexOf(champ) !== -1 || /^date[A-Z]/.test(champ);
}

function estVide(v) {
    if (v === undefined || v === null || v === '') return true;
    if (Array.isArray(v)) return v.length === 0;
    if (typeof v === 'object') return Object.keys(v).length === 0;
    return false;
}

/** Les familles : le champ du nom, les mots, et les listes dont les éléments portent un identifiant qui ne compte pas. */
var FAMILLES = {
    grilles: { champNom: 'nom', un: 'grille', pluriel: 'grilles', feminin: true, listesSansId: ['criteres'] },
    echelles: { champNom: 'nom', un: 'échelle', pluriel: 'échelles', feminin: true, listesSansId: [] },
    cartouches: { champNom: 'nom', un: 'cartouche', pluriel: 'cartouches', feminin: true, listesSansId: [] },
    productions: { champNom: 'titre', un: 'production', pluriel: 'productions', feminin: true, listesSansId: [] },
    pratiques: { champNom: 'nom', un: 'pratique', pluriel: 'pratiques', feminin: true, listesSansId: [] }
};

/**
 * Le CONTENU d'un exemplaire : lui-même, sans ce qui ne compte pas. Copie profonde, l'exemplaire n'est pas touché.
 * @param {string} famille - une clé de FAMILLES
 * @param {Object} item
 * @returns {Object}
 */
function contenuDe(famille, item) {
    var f = FAMILLES[famille] || FAMILLES.grilles;
    var contenu = {};
    if (!item || typeof item !== 'object') return contenu;
    Object.keys(item).forEach(function (champ) {
        if (estHorsContenu(champ)) return;
        var valeur = JSON.parse(JSON.stringify(item[champ] === undefined ? null : item[champ]));
        if (f.listesSansId.indexOf(champ) !== -1 && Array.isArray(valeur)) {
            valeur = valeur.map(function (el) {
                if (!el || typeof el !== 'object') return el;
                var sans = {};
                Object.keys(el).forEach(function (k) { if (k !== 'id') sans[k] = el[k]; });
                return sans;
            });
        }
        contenu[champ] = valeur;
    });
    return contenu;
}

/* ------------------------------------------------------------------
   Mise à plat et comparaison
   ------------------------------------------------------------------ */

/**
 * Met une valeur à plat : une entrée par feuille, dans l'ordre de lecture. Les feuilles vides sont omises.
 * @returns {Array<{chemin: Array<string|number>, valeur: *}>}
 */
function mettreAPlat(valeur, chemin, sortie) {
    chemin = chemin || [];
    sortie = sortie || [];
    if (estVide(valeur)) return sortie;
    if (Array.isArray(valeur)) {
        valeur.forEach(function (v, i) { mettreAPlat(v, chemin.concat([i]), sortie); });
    } else if (typeof valeur === 'object') {
        Object.keys(valeur).forEach(function (k) { mettreAPlat(valeur[k], chemin.concat([k]), sortie); });
    } else {
        sortie.push({ chemin: chemin, valeur: valeur });
    }
    return sortie;
}

var MOTS_CHAMPS = {
    nom: 'Nom', titre: 'Titre', type: 'Type', description: 'Description', ponderation: 'Pondération',
    criteres: 'Critère', niveaux: 'Niveau', descripteurs: 'Descripteur', code: 'Code', min: 'Minimum',
    max: 'Maximum', valeurCalcul: 'Valeur', valeurPonctuelle: 'Valeur', couleur: 'Couleur',
    seuilSuffisance: 'Seuil de réussite', seuilMaitrise: 'Seuil de maîtrise', commentaires: 'Commentaire',
    objectifs: 'Objectif', texte: 'Texte', formule: 'Formule', categoriesErreurs: 'Sous-critère',
    sousCriteres: 'Sous-critère', retroaction: 'Rétroaction', verrouille: 'Verrouillé', bareme: 'Barème',
    grilleId: 'Grille', echelleId: 'Échelle', cartoucheId: 'Cartouche', configuration: 'Réglages',
    contexte: 'Contexte', consignes: 'Consignes', objectif: 'Objectif', tache: 'Tâche',
    dateEcheance: 'Échéance', solo: 'Complexité SOLO', niveauSolo: 'Complexité SOLO'
};

/** Le libellé d'un chemin : « Critère 2 › Pondération ». Un champ sans mot garde son nom d'origine. */
function libelleDuChemin(chemin) {
    var morceaux = [];
    chemin.forEach(function (segment) {
        if (typeof segment === 'number') {
            if (morceaux.length) morceaux[morceaux.length - 1] += ' ' + (segment + 1);
            else morceaux.push(String(segment + 1));
        } else {
            morceaux.push(Object.prototype.hasOwnProperty.call(MOTS_CHAMPS, segment) ? MOTS_CHAMPS[segment] : String(segment));
        }
    });
    return morceaux.join(' › ');
}

/** Une feuille en mots : oui / non pour un booléen, le texte tel quel sinon. */
function valeurEnMots(v) {
    if (v === undefined || v === null || v === '') return '';
    if (v === true) return 'Oui';
    if (v === false) return 'Non';
    return String(v);
}

/**
 * Les lignes de contenu de deux exemplaires, côte à côte, les différences marquées.
 * @param {string} famille
 * @param {Object} a
 * @param {Object} b
 * @returns {{lignes: Array<{libelle: string, a: string, b: string, different: boolean}>, nbDifferences: number, identiques: boolean}}
 */
function comparerContenus(famille, a, b) {
    var platA = mettreAPlat(contenuDe(famille, a));
    var platB = mettreAPlat(contenuDe(famille, b));
    var cleDe = function (e) { return JSON.stringify(e.chemin); };
    var parCleB = new Map();
    platB.forEach(function (e) { parCleB.set(cleDe(e), e); });
    var vues = new Set();
    var lignes = [];
    platA.forEach(function (e) {
        var k = cleDe(e);
        vues.add(k);
        var autre = parCleB.get(k);
        lignes.push({
            libelle: libelleDuChemin(e.chemin),
            a: valeurEnMots(e.valeur),
            b: autre ? valeurEnMots(autre.valeur) : '',
            // Stricte : 20 et « 20 » ne sont pas la même valeur enregistrée.
            different: !autre || autre.valeur !== e.valeur
        });
    });
    platB.forEach(function (e) {
        if (vues.has(cleDe(e))) return;
        lignes.push({ libelle: libelleDuChemin(e.chemin), a: '', b: valeurEnMots(e.valeur), different: true });
    });
    var nb = lignes.filter(function (l) { return l.different; }).length;
    return { lignes: lignes, nbDifferences: nb, identiques: nb === 0 };
}

/** Deux grilles sont-elles identiques (la règle de l'en-tête) ? */
function grillesIdentiques(a, b) {
    if (!a || !b || !Array.isArray(a.criteres) || !Array.isArray(b.criteres)) return false;
    if (a.criteres.length !== b.criteres.length) return false;
    return comparerContenus('grilles', a, b).identiques;
}

/* ------------------------------------------------------------------
   La réunion de deux grilles
   ------------------------------------------------------------------ */

/**
 * La correspondance des critères, par RANG : identifiant dans l'autre grille → identifiant dans la grille gardée.
 * ⚠ À n'appeler que sur deux grilles jugées identiques. Rend null si un critère n'a pas d'identifiant, ou si un
 * identifiant sert deux fois (la correspondance ne serait plus une bijection).
 * @returns {Object<string, string>|null}
 */
function tableDesCriteres(gardee, autre) {
    var table = {};
    var vusAutre = new Set();
    var vusGardee = new Set();
    for (var i = 0; i < autre.criteres.length; i++) {
        var de = autre.criteres[i] && autre.criteres[i].id;
        var vers = gardee.criteres[i] && gardee.criteres[i].id;
        if (typeof de !== 'string' || !de || typeof vers !== 'string' || !vers) return null;
        if (vusAutre.has(de) || vusGardee.has(vers)) return null;
        vusAutre.add(de);
        vusGardee.add(vers);
        table[de] = vers;
    }
    return table;
}

/** Les évaluations d'une grille, comptées. */
function compterEvaluations(evaluations, grilleId) {
    return (Array.isArray(evaluations) ? evaluations : []).filter(function (e) { return e && e.grilleId === grilleId; }).length;
}

/**
 * Laquelle garder : celle qui porte le plus d'évaluations. À égalité, la plus ancienne (sa date de création), puis
 * la première des deux.
 * @returns {{gardee: Object, autre: Object, nbGardee: number, nbAutre: number}}
 */
function choisirGardee(a, b, evaluations) {
    var nbA = compterEvaluations(evaluations, a.id);
    var nbB = compterEvaluations(evaluations, b.id);
    var garderB = nbB > nbA;
    if (nbA === nbB) {
        var dA = String(a.dateCreation || '');
        var dB = String(b.dateCreation || '');
        garderB = !!dB && (!dA || dB < dA);
    }
    return garderB ? { gardee: b, autre: a, nbGardee: nbB, nbAutre: nbA } : { gardee: a, autre: b, nbGardee: nbA, nbAutre: nbB };
}

/** Une cartouche sans ce qui ne compte pas, ses critères et ses clés de commentaires ramenés aux identifiants de la grille gardée. */
function cartoucheRamenee(cartouche, table) {
    var contenu = contenuDe('cartouches', cartouche);
    delete contenu.grilleId;
    var ids = Object.keys(table).sort(function (x, y) { return y.length - x.length; });
    if (Array.isArray(contenu.criteres)) {
        contenu.criteres = contenu.criteres.map(function (c) {
            if (!c || typeof c !== 'object') return c;
            var copie = Object.assign({}, c);
            if (Object.prototype.hasOwnProperty.call(table, copie.id)) copie.id = table[copie.id];
            return copie;
        });
    }
    if (contenu.commentaires && typeof contenu.commentaires === 'object') {
        var ramenes = {};
        Object.keys(contenu.commentaires).forEach(function (clef) {
            if (estVide(contenu.commentaires[clef])) return;
            // La clé est `<critereId>_<niveau>` ; l'identifiant contient déjà un souligné : on le RECONNAÎT en tête,
            // le plus long d'abord (la règle de cartouche-correspondance.js), on ne découpe pas.
            var id = ids.find(function (x) { return clef.indexOf(x + '_') === 0; });
            ramenes[id ? table[id] + clef.slice(id.length) : clef] = contenu.commentaires[clef];
        });
        contenu.commentaires = ramenes;
    }
    return contenu;
}

function empreinte(valeur) {
    if (estVide(valeur)) return 'null';
    if (Array.isArray(valeur)) return '[' + valeur.map(empreinte).join(',') + ']';
    if (typeof valeur === 'object') {
        return '{' + Object.keys(valeur).filter(function (k) { return !estVide(valeur[k]); }).sort()
            .map(function (k) { return JSON.stringify(k) + ':' + empreinte(valeur[k]); }).join(',') + '}';
    }
    return JSON.stringify(valeur);
}

/**
 * Les cartouches de l'autre grille ont-elles toutes leur jumelle sur la grille gardée ?
 * @returns {{accord: boolean, table: Object<string, string>}} `table` : identifiant de cartouche de l'autre → sa jumelle
 */
function accorderCartouches(cartouchesGardee, cartouchesAutre, table) {
    var identite = {};
    Object.keys(table).forEach(function (k) { identite[table[k]] = table[k]; });
    var libres = (Array.isArray(cartouchesGardee) ? cartouchesGardee : []).filter(Boolean).map(function (c) {
        return { id: c.id, empreinte: empreinte(cartoucheRamenee(c, identite)) };
    });
    var jumelles = {};
    var autres = (Array.isArray(cartouchesAutre) ? cartouchesAutre : []).filter(Boolean);
    for (var i = 0; i < autres.length; i++) {
        var e = empreinte(cartoucheRamenee(autres[i], table));
        var rang = libres.findIndex(function (l) { return l.empreinte === e; });
        if (rang === -1 || typeof autres[i].id !== 'string' || !autres[i].id) return { accord: false, table: {} };
        jumelles[autres[i].id] = libres[rang].id;
        libres.splice(rang, 1);
    }
    return { accord: true, table: jumelles };
}

/**
 * Où une valeur cite-t-elle un des jetons ? Une chaîne qui le CONTIENT compte (une clé composée), une clé d'objet aussi.
 * @returns {Array<string>} les chemins, en mots de code (« criteres[2].critereId »)
 */
function citations(valeur, jetons, chemin, sortie) {
    chemin = chemin || '';
    sortie = sortie || [];
    if (typeof valeur === 'string') {
        if (jetons.some(function (j) { return valeur.indexOf(j) !== -1; })) sortie.push(chemin || '(valeur)');
    } else if (Array.isArray(valeur)) {
        valeur.forEach(function (v, i) { citations(v, jetons, chemin + '[' + i + ']', sortie); });
    } else if (valeur && typeof valeur === 'object') {
        Object.keys(valeur).forEach(function (k) {
            var sous = chemin ? chemin + '.' + k : k;
            if (jetons.some(function (j) { return k.indexOf(j) !== -1; })) sortie.push(sous + ' (clé)');
            citations(valeur[k], jetons, sous, sortie);
        });
    }
    return sortie;
}

/** Renomme les clés d'un objet selon la table. Rend null si deux clés arrivent au même nom. */
function renommerCles(objet, table) {
    if (!objet || typeof objet !== 'object' || Array.isArray(objet)) return objet;
    var sortie = {};
    var cles = Object.keys(objet);
    for (var i = 0; i < cles.length; i++) {
        var vers = Object.prototype.hasOwnProperty.call(table, cles[i]) ? table[cles[i]] : cles[i];
        if (Object.prototype.hasOwnProperty.call(sortie, vers)) return null;
        sortie[vers] = objet[cles[i]];
    }
    return sortie;
}

/** L'évaluation d'une grille, ramenée sur l'autre. Rend { evaluation } ou { refus: champ }. */
function ramenerEvaluation(evaluation, plan) {
    var ev = JSON.parse(JSON.stringify(evaluation));
    var table = plan.criteres;
    ev.grilleId = plan.gardeeId;
    if (Array.isArray(ev.criteres)) {
        ev.criteres.forEach(function (c) {
            if (c && Object.prototype.hasOwnProperty.call(table, c.critereId)) c.critereId = table[c.critereId];
        });
    }
    var champsParCle = ['pointsAnalytiques', 'donneesAlgorithmiques'];
    for (var i = 0; i < champsParCle.length; i++) {
        if (ev[champsParCle[i]] === undefined) continue;
        var renomme = renommerCles(ev[champsParCle[i]], table);
        if (renomme === null) return { refus: champsParCle[i] };
        ev[champsParCle[i]] = renomme;
    }
    if (typeof ev.critereRepriseCiblee === 'string' && Object.prototype.hasOwnProperty.call(table, ev.critereRepriseCiblee)) {
        ev.critereRepriseCiblee = table[ev.critereRepriseCiblee];
    }
    if (typeof ev.cartoucheId === 'string' && Object.prototype.hasOwnProperty.call(plan.cartouches, ev.cartoucheId)) {
        ev.cartoucheId = plan.cartouches[ev.cartoucheId];
    }
    return { evaluation: ev };
}

/** Ce qu'une évaluation cite encore, hors de son journal (l'histoire reste telle qu'elle a été écrite). */
function citationsHorsJournal(evaluation, jetons) {
    if (!evaluation || typeof evaluation !== 'object') return [];
    var sans = {};
    Object.keys(evaluation).forEach(function (k) { if (k !== 'journal') sans[k] = evaluation[k]; });
    return citations(sans, jetons);
}

/** Deux identifiants de grille, non vides et différents : sans eux, rien à réunir. */
function deuxIdentifiantsDistincts(x, y) {
    return typeof x === 'string' && typeof y === 'string' && x !== '' && y !== '' && x !== y;
}

/**
 * LE PLAN D'UNE RÉUNION, sans rien écrire.
 *
 * @param {Object} q
 * @param {Object} q.a, q.b - les deux grilles (du trimestre actif)
 * @param {Object<string, *>} q.donnees - TOUTES les clés du trimestre actif, par leur nom nu (`evaluationsSauvegardees`,
 *        `productions`, `cartouches_<id>`…) : c'est sur elles que se fait le relevé des citations
 * @returns {{possible: boolean, refus: Array<{code: string, detail: string}>, gardee: Object, autre: Object,
 *            nbGardee: number, nbAutre: number, criteres: Object, cartouches: Object,
 *            ecritures: Object<string, Array>, bilan: {evaluations: number, productions: number}}}
 *   Codes de refus : 'differentes', 'criteres', 'cartouches', 'cite-ailleurs', 'champ-evaluation', 'champ-production'.
 */
function planifierReunion(q) {
    var donnees = (q && q.donnees) || {};
    var evaluations = Array.isArray(donnees.evaluationsSauvegardees) ? donnees.evaluationsSauvegardees : [];
    var productions = Array.isArray(donnees.productions) ? donnees.productions : [];
    var choix = choisirGardee(q.a, q.b, evaluations);
    var plan = {
        possible: false, refus: [], gardee: choix.gardee, autre: choix.autre, nbGardee: choix.nbGardee, nbAutre: choix.nbAutre,
        gardeeId: choix.gardee.id, autreId: choix.autre.id, criteres: {}, cartouches: {}, ecritures: {},
        bilan: { evaluations: 0, productions: 0 }
    };
    var refuser = function (code, detail) { plan.refus.push({ code: code, detail: detail || '' }); };

    if (!deuxIdentifiantsDistincts(plan.gardeeId, plan.autreId)) {
        refuser('differentes', 'identifiant');
        return plan;
    }
    if (!grillesIdentiques(q.a, q.b)) { refuser('differentes'); return plan; }
    var table = tableDesCriteres(choix.gardee, choix.autre);
    if (!table) { refuser('criteres'); return plan; }
    plan.criteres = table;

    var accord = accorderCartouches(donnees['cartouches_' + plan.gardeeId], donnees['cartouches_' + plan.autreId], table);
    if (!accord.accord) { refuser('cartouches'); return plan; }
    plan.cartouches = accord.table;

    // Les jetons à ne plus trouver : la grille, ses critères dont l'identifiant change, ses cartouches.
    var jetons = [plan.autreId];
    Object.keys(table).forEach(function (id) { if (table[id] !== id) jetons.push(id); });
    Object.keys(accord.table).forEach(function (id) { if (accord.table[id] !== id) jetons.push(id); });

    // 1. Le relevé hors des deux collections traitées.
    Object.keys(donnees).forEach(function (cleNue) {
        if (cleNue === 'grillesTemplates' || cleNue === 'cartouches_' + plan.autreId) return;
        if (cleNue === 'evaluationsSauvegardees' || cleNue === 'productions') return;
        if (jetons.some(function (j) { return cleNue.indexOf(j) !== -1; }) || citations(donnees[cleNue], jetons).length > 0) {
            refuser('cite-ailleurs', cleNue);
        }
    });

    // 2. Les évaluations.
    var evaluationsNeuves = evaluations.map(function (ev) {
        if (!ev || ev.grilleId !== plan.autreId) {
            citationsHorsJournal(ev, jetons).forEach(function (champ) { refuser('champ-evaluation', champ); });
            return ev;
        }
        var r = ramenerEvaluation(ev, plan);
        if (r.refus) { refuser('champ-evaluation', r.refus); return ev; }
        citationsHorsJournal(r.evaluation, jetons).forEach(function (champ) { refuser('champ-evaluation', champ); });
        if (!Array.isArray(r.evaluation.journal)) r.evaluation.journal = [];
        r.evaluation.journal.push({
            date: q.maintenant || new Date().toISOString(),
            action: 'grille_reunie',
            details: { ancienneGrilleId: plan.autreId, nouvelleGrilleId: plan.gardeeId, criteres: table }
        });
        plan.bilan.evaluations++;
        return r.evaluation;
    });

    // 3. Les productions (SA1).
    var productionsNeuves = productions.map(function (p) {
        if (!p || p.grilleId !== plan.autreId) {
            citations(p, jetons).forEach(function (champ) { refuser('champ-production', champ); });
            return p;
        }
        var copie = JSON.parse(JSON.stringify(p));
        copie.grilleId = plan.gardeeId;
        citations(copie, jetons).forEach(function (champ) { refuser('champ-production', champ); });
        plan.bilan.productions++;
        return copie;
    });

    if (plan.refus.length > 0) return plan;
    if (plan.bilan.evaluations > 0) plan.ecritures.evaluationsSauvegardees = evaluationsNeuves;
    if (plan.bilan.productions > 0) plan.ecritures.productions = productionsNeuves;
    plan.possible = true;
    return plan;
}

/* ===============================
   EXPORTS GLOBAUX
   =============================== */

window.ComparerExemplaires = {
    FAMILLES: FAMILLES,
    contenuDe: contenuDe,
    comparerContenus: comparerContenus,
    libelleDuChemin: libelleDuChemin,
    grillesIdentiques: grillesIdentiques,
    tableDesCriteres: tableDesCriteres,
    choisirGardee: choisirGardee,
    accorderCartouches: accorderCartouches,
    citations: citations,
    planifierReunion: planifierReunion
};

})();
