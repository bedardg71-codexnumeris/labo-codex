/* ===============================
   MODULE DEPISTAGE-CRITERES-VOISINS — #1391 : l'avis de Suivi › Dépistage (lot B de janvier, 28 déc. 2026)

   LA RÈGLE QU'IL REND VISIBLE. Depuis la 1.300 (#1322, décision de Grégoire du 24 déc. 2026), un critère d'une
   évaluation ne répond à un critère de la grille de dépistage qu'à l'égalité des noms (majuscules, accents et espaces
   mis à part) : js/profil-etudiant-calculs.js, `trouverCritereDepistage`. Une évaluation qui note « Structure » quand
   la grille dit « Structure du texte » n'est donc pas lue pour ce critère, et rien ne le disait à l'écran.

   CE QUE FAIT L'AVIS. Sous « Grille de critères pour le dépistage », il nomme les critères des évaluations du
   trimestre dont le nom COMMENCE comme celui d'un critère surveillé de la grille (ou l'inverse) sans lui être égal,
   et dit les deux gestes qui les réunissent : le même nom, ou le même objectif (« Évalue l'objectif », #1259).
   Un critère déjà relié à un objectif n'est pas nommé : il est suivi par cet objectif. Rien ne paraît quand tout
   correspond, sans grille, ou sans évaluation.

   LECTURE SEULE. L'avis ne change ni note, ni IPB, ni défi, et n'écrit rien. Il remplace l'outil de console du
   14 déc. 2026 (`RapprochementCriteres.verifier()`), retiré avec le rappel de l'ancienne règle.

   Bancs : tests/unit/sentinelle-1391-avis-criteres-voisins.test.js, tests/integration/avis-criteres-voisins-1391.spec.js.
   =============================== */

(function() {
'use strict';

/** Les mots de l'avis. Soumis à Grégoire (lot B de janvier). Les noms de critère y entrent échappés. */
var MOTS = {
    intro: 'Le dépistage ne lit pas ces critères\u00a0: leur nom ressemble à celui d\u2019un critère de cette grille, sans être le même.',
    ligne: function(evalue, deLaGrille, nombre) {
        return '«\u00a0' + evalue + '\u00a0» (' + nombre + (nombre > 1 ? ' évaluations' : ' évaluation') + ') ressemble à «\u00a0' + deLaGrille + '\u00a0».';
    },
    geste: 'Pour les suivre ensemble, donne-leur le même nom, ou relie-les au même objectif avec «\u00a0Évalue l\u2019objectif\u00a0», sous chaque critère d\u2019une grille (Conception\u00a0›\u00a0Grilles).'
};

function _normaliser(nom) {
    return String(nom || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '');
}

/**
 * Les critères d'évaluation voisins d'un critère de la grille : même début de nom, sans égalité. Pure.
 * @param {Array} evaluations - les évaluations du trimestre
 * @param {Object} grille - la grille de dépistage
 * @param {Object} [options]
 * @param {Function} [options.estSurveille] - (critère de la grille) → le dépistage le lit-il ? (défaut : oui)
 * @param {Function} [options.suiviParObjectif] - (évaluation, critère évalué) → est-il suivi par un objectif ? (défaut : non)
 * @returns {Array<{critereEvalue:string, critereDeLaGrille:string, evaluations:number}>} dans l'ordre de la grille,
 *          puis du nom évalué
 */
function lister(evaluations, grille, options) {
    if (!grille || !Array.isArray(grille.criteres)) return [];
    var o = options || {};
    var refs = grille.criteres
        .filter(function(c) { return c && c.nom && (!o.estSurveille || o.estSurveille(c)); })
        .map(function(c, rang) { return { nom: c.nom, norm: _normaliser(c.nom), rang: rang }; })
        .filter(function(r) { return !!r.norm; });
    // Égal à N'IMPORTE QUEL critère de la grille (surveillé ou non) : ce nom a déjà sa place, il n'est voisin de rien.
    var nomsDeLaGrille = grille.criteres.map(function(c) { return _normaliser(c && c.nom); });
    var paires = {};
    (evaluations || []).forEach(function(e) {
        if (!e || !Array.isArray(e.criteres)) return;
        var vusDansCetteEvaluation = {};
        e.criteres.forEach(function(c) {
            var n = _normaliser(c && c.critereNom);
            if (!n || nomsDeLaGrille.indexOf(n) !== -1) return;
            if (o.suiviParObjectif && o.suiviParObjectif(e, c)) return;
            refs.forEach(function(r) {
                if (!r.norm.startsWith(n) && !n.startsWith(r.norm)) return;
                var cleDeLaPaire = n + '\u0000' + r.norm;
                if (vusDansCetteEvaluation[cleDeLaPaire]) return;
                vusDansCetteEvaluation[cleDeLaPaire] = true;
                if (!paires[cleDeLaPaire]) paires[cleDeLaPaire] = { critereEvalue: String(c.critereNom).trim(), critereDeLaGrille: r.nom, evaluations: 0, rang: r.rang };
                paires[cleDeLaPaire].evaluations++;
            });
        });
    });
    return Object.keys(paires).map(function(k) { return paires[k]; })
        .sort(function(a, b) { return (a.rang - b.rang) || a.critereEvalue.localeCompare(b.critereEvalue, 'fr'); })
        .map(function(p) { return { critereEvalue: p.critereEvalue, critereDeLaGrille: p.critereDeLaGrille, evaluations: p.evaluations }; });
}

/** Le HTML de l'avis pour une liste de voisins ; chaîne vide sans voisin. Les noms sont échappés. */
function html(voisins) {
    if (!voisins || !voisins.length) return '';
    var e = window.echapperHtml;
    return '<p class="avis-criteres-voisins-intro">' + e(MOTS.intro) + '</p>'
        + '<ul class="avis-criteres-voisins-liste">'
        + voisins.map(function(v) { return '<li>' + e(MOTS.ligne(v.critereEvalue, v.critereDeLaGrille, v.evaluations)) + '</li>'; }).join('')
        + '</ul>'
        + '<p class="avis-criteres-voisins-geste">' + e(MOTS.geste) + '</p>';
}

/** Les voisins du trimestre ouvert, lus par les lecteurs du dépistage. Lecture seule. */
function listerDuTrimestre() {
    var w = window;
    var grille = (typeof w.obtenirGrilleReferenceDepistage === 'function') ? w.obtenirGrilleReferenceDepistage() : null;
    if (!grille || !Array.isArray(grille.criteres) || !grille.criteres.length) return [];
    var evaluations = (typeof w.obtenirDonneesSelonMode === 'function') ? (w.obtenirDonneesSelonMode('evaluationsSauvegardees') || []) : [];
    var correspondance = (typeof w.correspondanceObjectifsDesCriteres === 'function') ? w.correspondanceObjectifsDesCriteres() : null;
    return lister(evaluations, grille, {
        estSurveille: (typeof w.estCritereSurveilleParDepistage === 'function') ? w.estCritereSurveilleParDepistage : null,
        suiviParObjectif: correspondance
            ? function(ev, c) { return correspondance.suivis(ev, c).some(function(s) { return s.objectif; }); }
            : null
    });
}

/** Pose (ou retire) l'avis sous « Grille de critères pour le dépistage ». Rien ne paraît quand tout correspond. */
function rendre() {
    var conteneur = document.getElementById('v2-avis-criteres-voisins');
    if (!conteneur) return;
    var contenu = '';
    try { contenu = html(listerDuTrimestre()); }
    catch (erreur) { console.warn('[#1391] Avis des critères voisins non rendu :', erreur); }
    conteneur.innerHTML = contenu;   // noms échappés dans `html`
    conteneur.classList.toggle('u-hide', !contenu);
}

window.CriteresVoisinsDepistage = { lister: lister, html: html, listerDuTrimestre: listerDuTrimestre, rendre: rendre, MOTS: MOTS };

})();
