/* ===============================
   MODULE RAPPROCHEMENT-CRITERES-MESURE — #1322 : ce que le dépistage ne lit plus depuis que « Structure » et
   « Structure du texte » ne sont plus le même critère (outil du 14 déc. 2026, retourné à la 1.300)

   LA RÈGLE. Jusqu'à la 1.299, le dépistage (`trouverCritereDepistage`) et le suivi des fondations (`calculerIPB`)
   rapprochaient deux noms de critère quand l'un commençait par l'autre, une fois les majuscules, les accents et les
   espaces retirés. Depuis la 1.300 (décision de Grégoire du 24 déc. 2026, 8 h 48), seule l'égalité tient, comme pour
   la règle des noms du suivi (27 nov. 2026, fiche 3) : js/profil-etudiant-calculs.js, `_nomsDeCritereSeRepondent`.
   Rien n'a été réécrit dans les données : cet outil dit, sur un trimestre, ce que le changement de règle a déplacé.

   À LA CONSOLE de l'onglet, sur le modèle de `ComptesErreurs.verifier()` (#1142), dans le groupe-cours actif :
     RapprochementCriteres.verifier()     → la liste ; n'écrit RIEN, n'a pas d'option d'écriture

   CE QUI EST RENDU
     rapprochements  les noms de critère des évaluations du trimestre qui ne répondaient à un critère de la grille de
                     dépistage QUE par le début du nom, et qui ne lui répondent donc plus :
                     { critereEvalue, critereDeLaGrille, copies }
     eleves          pour chaque élève du groupe-cours actif dont un résultat a changé, par DA (aucun nom) :
                     les défis (et le défi principal), le défi spécifique, l'IPB (valeur et critères en défi), le
                     diagnostic du suivi des fondations et la cible d'intervention, AVANT (l'ancienne règle, celle de
                     la 1.299) et APRÈS (l'égalité seule, la règle en vigueur). Un résultat inchangé n'est pas rendu.
   Les deux calculs passent par les VRAIES fonctions du profil ; le premier tourne sous
   `mesurerAvecRapprochementParLeDebut`, qui retire l'ancienne règle à la fin, même sur une erreur.

   À RETIRER avec `mesurerAvecRapprochementParLeDebut` quand la fiche #1322 se ferme.

   ⛔ TRIMESTRE ACTIF SEULEMENT, et jamais A2025 ni H2026 (décision du 1er sept. 2026 : ces notes ne sont pas
   rouvertes). Banc : tests/integration/rapprochement-criteres-1322.spec.js.
   =============================== */

(function() {
'use strict';

var TRIMESTRES_FERMES = ['a2025', 'h2026'];   // 1er sept. 2026 : ces notes ne sont pas rouvertes

function _normaliser(nom) {
    return String(nom || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '');
}

/** Les noms d'évaluation qui ne répondaient à un critère de la grille que par le début du nom, avec leur nombre de copies. */
function rapprochementsParLeDebut(evaluations, grille) {
    if (!grille || !Array.isArray(grille.criteres)) return [];
    var refs = grille.criteres.filter(function(c) { return c && c.nom; })
        .map(function(c) { return { nom: c.nom, norm: _normaliser(c.nom) }; });
    var paires = {};
    (evaluations || []).forEach(function(e) {
        if (!e || !Array.isArray(e.criteres)) return;
        e.criteres.forEach(function(c) {
            var n = _normaliser(c && c.critereNom);
            if (!n || refs.some(function(r) { return r.norm === n; })) return;
            refs.forEach(function(r) {
                if (!r.norm.startsWith(n) && !n.startsWith(r.norm)) return;
                var cleDeLaPaire = c.critereNom + '\u0000' + r.nom;
                if (!paires[cleDeLaPaire]) paires[cleDeLaPaire] = { critereEvalue: c.critereNom, critereDeLaGrille: r.nom, copies: 0 };
                paires[cleDeLaPaire].copies++;
            });
        });
    });
    return Object.keys(paires).map(function(k) { return paires[k]; });
}

function _noms(liste) { return (liste || []).map(function(c) { return c && (c.nom || c); }); }

/** Ce que le profil dit d'un·e élève, par les vraies fonctions. Synchrone. */
function lectureDeLEleve(da) {
    var w = window;
    // Lot C des traces (16 déc. 2026) : forces et défis viennent de l'objet suivi, reconnu par `cleCritere` (le nom
    // entier) ; ils ne sont jamais passés, depuis, par le rapprochement « par le début ». L'IPB, le suivi et la cible, si.
    var diag = w.diagnostiquerForcesChallenges(da);
    var ipb = w.calculerIPB(da);
    var suivi = w.diagnostiquerSuiviApprentissage(da);
    var cible = (typeof w.determinerCibleIntervention === 'function') ? w.determinerCibleIntervention(da) : null;
    return {
        defis: _noms(diag.defis),
        defiPrincipal: diag.principalDefi ? diag.principalDefi.nom : null,
        defiSpecifique: (w.identifierDefiSpecifique(da) || {}).defi || null,
        ipb: ipb ? ipb.ipb : null,
        criteresEnDefiIPB: ipb ? ipb.criteresNonMaitrises : [],   // ↻ 16 déc. 2026 (IPB par critère) : les critères non maîtrisés
        suivi: suivi ? suivi.diagnostic : null,
        cible: cible ? cible.cible : null
    };
}

/** Les champs qui diffèrent entre deux lectures : { champ: { avant, apres } }, ou null si rien ne change. */
function ecarts(avant, apres) {
    var diff = null;
    Object.keys(avant).forEach(function(k) {
        if (JSON.stringify(avant[k]) === JSON.stringify(apres[k])) return;
        diff = diff || {};
        diff[k] = { avant: avant[k], apres: apres[k] };
    });
    return diff;
}

/**
 * La fonction de console. Lecture seule : aucune option, aucune écriture.
 * @returns {Object|null} { trimestre, grille, rapprochements, elevesExamines, eleves } ; null sur refus
 */
function verifier() {
    var w = window;
    var trimestre = (typeof w.obtenirTrimestreId === 'function') ? w.obtenirTrimestreId() : null;
    if (!trimestre || TRIMESTRES_FERMES.indexOf(String(trimestre).toLowerCase()) !== -1) {
        console.warn('[#1322] Refusé : le trimestre actif (' + trimestre + ') n\'est pas mesuré. Les notes d\'A2025 et d\'H2026 ne sont pas rouvertes.');
        return null;
    }
    var grille = (typeof w.obtenirGrilleReferenceDepistage === 'function') ? w.obtenirGrilleReferenceDepistage() : null;
    if (!grille || !Array.isArray(grille.criteres) || !grille.criteres.length) {
        console.warn('[#1322] Aucune grille de dépistage dans ce trimestre (Suivi › Dépistage) : rien à mesurer.');
        return null;
    }
    var evaluations = w.obtenirDonneesSelonMode('evaluationsSauvegardees') || [];
    var rapprochements = rapprochementsParLeDebut(evaluations, grille);

    var etudiants = (typeof w.obtenirEtudiantsCoursActif === 'function') ? w.obtenirEtudiantsCoursActif() : [];
    var eleves = [];
    var examines = 0;
    etudiants.forEach(function(s) {
        var da = s && (s.da || s.DA);
        if (!da) return;
        examines++;
        var avant = w.mesurerAvecRapprochementParLeDebut(function() { return lectureDeLEleve(da); });
        var apres = lectureDeLEleve(da);
        var diff = ecarts(avant, apres);
        if (diff) eleves.push({ da: da, changements: diff });
    });

    var sortie = { trimestre: trimestre, grille: grille.nom || grille.id, rapprochements: rapprochements, elevesExamines: examines, eleves: eleves };
    console.warn('[#1322] Grille de dépistage « ' + sortie.grille + ' » (' + trimestre + ') : ' + rapprochements.length
        + ' nom(s) de critère qui n\'étaient rapprochés que par le début ; ' + eleves.length + ' élève(s) sur ' + examines + ' dont un résultat a changé avec la règle de l\'égalité. Rien n\'est écrit.');
    rapprochements.forEach(function(r) { console.warn('[#1322] « ' + r.critereEvalue + ' » ne répond plus à « ' + r.critereDeLaGrille + ' » (' + r.copies + ' critère(s) évalué(s))'); });
    eleves.forEach(function(l) {
        Object.keys(l.changements).forEach(function(k) {
            console.warn('[#1322] ' + l.da + ' · ' + k + ' : ' + JSON.stringify(l.changements[k].avant) + ' → ' + JSON.stringify(l.changements[k].apres));
        });
    });
    return sortie;
}

window.RapprochementCriteres = { verifier: verifier, rapprochementsParLeDebut: rapprochementsParLeDebut };

})();
