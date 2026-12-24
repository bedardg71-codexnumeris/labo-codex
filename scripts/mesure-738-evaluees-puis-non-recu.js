/* ===============================
   MESURE #738 — LES NOTES QUI BOUGERAIENT : les copies évaluées puis repassées « Non reçu » (23 déc. 2026)

   LA DÉCISION (Grégoire, 22 déc. 2026). Une copie évaluée puis repassée « Non reçu » ne garde pas sa note dans le
   calcul : elle suit ce que la pratique fait d'un travail non remis. L'évaluation reste gardée et revient si le statut
   change. Le lot A de la 1.293 le code ; il ne se fusionne pas avant que Grégoire ait lu cette liste sur ses données
   (ses notes d'automne sont déjà remises).

   POURQUOI UN FICHIER À COLLER, ET PAS UN OUTIL DE L'APPLICATION. La liste compare la note d'AUJOURD'HUI à celle
   d'APRÈS le lot. Elle se lit donc sur la version EN LIGNE, celle qui calcule encore comme aujourd'hui, là où sont les
   vraies données. Une fois le lot en ligne, « avant » n'existe plus : l'outil n'aurait plus rien à comparer.

   COMMENT S'EN SERVIR
     1. Ouvrir Luciole (la version en ligne), le trimestre d'automne, puis le groupe-cours à mesurer.
     2. Ouvrir la console du navigateur, coller TOUT ce fichier, valider.
     3. Lire le tableau. Recommencer dans chaque groupe-cours.
   Le fichier N'ÉCRIT RIEN : ni dans les données, ni dans le stockage. Il ne lit que le groupe-cours actif.

   CE QUI EST RENDU (aussi gardé dans `window.__mesure738`)
     copies   les copies « Non reçu » ou « non remis » qui entrent aujourd'hui dans la note du cours :
              { da, production, note, statut, verrouillee, reprise }
     eleves   pour chaque élève du groupe-cours actif qui a une telle copie : la note du cours AVANT (le calcul en
              ligne) et APRÈS (le même calcul, sur des copies où celles-là sont traitées comme la décision le dit),
              et `bouge` ; `noteRetenue` : la note fixée par l'enseignant·e, qui prime sur le calcul et ne bouge pas.
   « Après », par famille : cumulative qui met 0 au non-remis : la copie vaut 0 ; cumulative qui l'écarte : rien ne
   change (elle l'écartait déjà) ; hybride et spécifications : la copie manque, comme si elle n'existait pas (et
   l'originale qu'elle remplaçait reste remplacée) ; par standards et dénotation : la note ne lit pas les évaluations.

   ⛔ TRIMESTRE ACTIF SEULEMENT, et jamais A2025 ni H2026 (décision du 1er sept. 2026 : ces notes ne sont pas
   rouvertes). Éprouvé par tests/unit/non-recu-evaluee-738-2026-12-23.test.js (le « après » de ce fichier, joué sur
   le calcul d'avant le lot, rend la note du calcul d'après le lot).
   =============================== */

(function () {
    'use strict';

    var TRIMESTRES_FERMES = ['a2025', 'h2026'];   // 1er sept. 2026 : ces notes ne sont pas rouvertes

    function nonRemise(e) {
        return !!e && (e.statutRemise === 'non-remis' || e.statutRemise === 'non-recu');
    }

    /** Les copies de la liste telles que le calcul d'après le lot les lirait. Rend un tableau NEUF ; ne modifie rien. */
    function copiesApres(evaluations, concernees, famille, regleNonRemis) {
        var ids = new Set(concernees.map(function (e) { return e.id; }));
        if (famille === 'sommative') {
            if (regleNonRemis === 'ecarter') return evaluations.slice();
            return evaluations.map(function (e) { return ids.has(e.id) ? Object.assign({}, e, { noteFinale: 0 }) : e; });
        }
        // Les autres familles : la copie manque. L'originale qu'elle remplaçait reste hors de la note : elle part aussi.
        return evaluations.filter(function (e) { return !ids.has(e.id) && !(e.remplaceeParId && ids.has(e.remplaceeParId)); });
    }

    function noteLue(r) {
        if (!r || r.noteConstructible === false || typeof r.P !== 'number') return null;
        return r.P;
    }

    function mesurer() {
        var w = window;
        var trimestre = String(typeof w.obtenirTrimestreId === 'function' ? w.obtenirTrimestreId() : '').toLowerCase();
        if (TRIMESTRES_FERMES.indexOf(trimestre) >= 0) {
            return { refus: 'Ce trimestre n\'est pas rouvert (décision du 1er sept. 2026) : rien n\'est mesuré.' };
        }
        var pratiqueId = typeof w.obtenirIdPratiqueActive === 'function' ? w.obtenirIdPratiqueActive() : null;
        if (!pratiqueId) return { refus: 'Aucune pratique de notation n\'est assignée à ce groupe-cours.' };
        var famille = typeof w.obtenirTypePratiqueActive === 'function' ? w.obtenirTypePratiqueActive() : null;
        var config = typeof w.obtenirConfigPratiqueActive === 'function' ? w.obtenirConfigPratiqueActive() : null;
        var regleNonRemis = typeof w.sortNonRemisDeLaPratique === 'function' ? w.sortNonRemisDeLaPratique(config, famille) : null;

        var evaluations = w.obtenirDonneesSelonMode('evaluationsSauvegardees') || [];
        var productions = w.obtenirDonneesSelonMode('productions') || [];
        var titre = {};
        productions.forEach(function (p) { titre[p.id] = p.titre || p.description || p.id; });
        var eleves = (typeof w.obtenirEtudiantsCoursActif === 'function' ? w.obtenirEtudiantsCoursActif() : []) || [];
        var das = new Set(eleves.map(function (e) { return String(e.da); }));

        var concernees = evaluations.filter(function (e) {
            return das.has(String(e.etudiantDA)) && nonRemise(e) && w.evaluationEntreDansLaNote(e, evaluations);
        });
        var apres = copiesApres(evaluations, concernees, famille, regleNonRemis);
        var retenues = (w.NoteRetenue && w.db && typeof w.cle === 'function') ? (w.db.getSync(w.cle(w.NoteRetenue.CLE), {}) || {}) : {};

        var parEleve = {};
        concernees.forEach(function (e) { (parEleve[e.etudiantDA] = parEleve[e.etudiantDA] || []).push(e); });
        var lignes = Object.keys(parEleve).sort().map(function (da) {
            var avant = noteLue(w.simulerIndices(da, pratiqueId));
            var ensuite = noteLue(w.simulerIndices(da, pratiqueId, { evaluationsSauvegardees: apres, productions: productions }));
            var retenue = retenues[da] && typeof retenues[da].note === 'number' ? retenues[da].note : null;
            return {
                da: da,
                copies: parEleve[da].map(function (e) { return titre[e.productionId] + ' (' + e.noteFinale + ')'; }).join(' ; '),
                avant: avant, apres: ensuite, bouge: avant !== ensuite, noteRetenue: retenue
            };
        });

        return {
            trimestre: trimestre, pratique: pratiqueId, famille: famille, regleNonRemis: regleNonRemis,
            copies: concernees.map(function (e) {
                return { da: e.etudiantDA, production: titre[e.productionId], note: e.noteFinale, statut: e.statutRemise,
                    verrouillee: e.verrouillee !== false, reprise: !!(e.repriseDeId || e.jetonRepriseCibleeApplique) };
            }),
            eleves: lignes,
            bougent: lignes.filter(function (l) { return l.bouge; }).length
        };
    }

    var resultat = mesurer();
    window.__mesure738 = resultat;
    window.__mesure738Outils = { copiesApres: copiesApres, mesurer: mesurer };   // lus par le banc
    /* eslint-disable no-console */
    if (resultat.refus) {
        console.warn('[Mesure #738] ' + resultat.refus);
    } else if (!resultat.copies.length) {
        console.warn('[Mesure #738] Aucune copie évaluée puis « Non reçu » dans ce groupe-cours : aucune note ne bougerait.');
    } else {
        console.warn('[Mesure #738] ' + resultat.copies.length + ' copie(s) évaluée(s) puis « Non reçu », '
            + resultat.eleves.length + ' élève(s), ' + resultat.bougent + ' note(s) du cours qui bougerai(en)t. '
            + 'Pratique : ' + resultat.famille + (resultat.regleNonRemis ? ' (non-remis : ' + resultat.regleNonRemis + ')' : '') + '.');
        if (console.table) console.table(resultat.eleves);
    }
    return resultat;
})();
