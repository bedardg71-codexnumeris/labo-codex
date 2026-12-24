/* ===============================
   MODULE: EXPORT DES RÉSULTATS FINAUX (#333)
   Lot 2 — Synthèse CSV (archives personnelles de l'enseignant)

   Module DÉDIÉ (pas import-export.js — coordination #329 Voûte).
   Lecture seule : ne modifie jamais les données du trimestre.
   Données nominatives qui restent sur la machine (SKILL_Securite_donnees §9).

   Source de la note : simulerIndices(da, pratiqueId) — API unifiée toutes
   familles (Lot 1 re-scopé : on consomme simulerIndices, pas une nouvelle API
   moteur). La distinction « vrai 0 » vs « non constructible » suit #326.

   PÉRIMÈTRE LOT 2 : fichier de SYNTHÈSE (1 ligne/étudiant). Le « Détail » par
   production (1 ligne/étudiant×production avec rôle+pondération) exige une
   décomposition structurée par famille qui n'existe pas uniformément
   (simulerIndices fournit la note + un récit narratif, pas des lignes
   structurées) — à traiter quand cette décomposition existera.
   =============================== */

(function() {
'use strict';

// =========================================================================
// SÉCURITÉ CSV : RFC 4180 + protection contre l'injection de formules
// =========================================================================

/**
 * Échappe une cellule pour un CSV ouvert dans Excel/Numbers.
 * - Injection de formules : préfixe une apostrophe si la valeur commence par
 *   =, +, -, @ ou un caractère de contrôle (tab/CR) — sinon le tableur peut
 *   l'interpréter comme une formule exécutable.
 * - RFC 4180 : entoure de guillemets si la valeur contient « , » « " » ou un
 *   saut de ligne ; double les guillemets internes.
 * @param {*} valeur
 * @returns {string}
 */
function echapperCelluleCSV(valeur) {
    var s = (valeur === null || valeur === undefined) ? '' : String(valeur);
    if (/^[=+\-@\t\r]/.test(s)) {
        s = "'" + s;
    }
    if (/[",\r\n]/.test(s)) {
        s = '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
}

/**
 * Assemble un CSV (BOM UTF-8 pour Excel, fins de ligne CRLF) à partir d'un
 * tableau d'en-têtes et de lignes (tableaux de cellules).
 * @param {Array<string>} entetes
 * @param {Array<Array<*>>} lignes
 * @returns {string}
 */
function construireCSV(entetes, lignes) {
    var BOM = String.fromCharCode(0xFEFF);
    var toutes = [entetes].concat(lignes || []);
    return BOM + toutes.map(function(row) {
        return row.map(echapperCelluleCSV).join(',');
    }).join('\r\n') + '\r\n';
}

// =========================================================================
// CONSTRUCTION DES LIGNES (PUR — données et simulation injectées)
// =========================================================================

// #706 — la dernière colonne dit combien d'évaluations de l'élève ont été écartées de la note
// (brouillons non verrouillés, portée nulle), sur le modèle « 2 évaluations en brouillon,
// non comptées » du profil ; vide quand la simulation ne le sait pas.
// #723 (21 sept. 2026, tranché par Grégoire) : ce fichier sert à reporter les notes dans Léa — l'en-tête dit l'arrondi.
// ↻ #1076 (8 déc. 2026, 17 h 11, « Au dixième partout ») : la note est ARRONDIE AU DIXIÈME (Léa l'accepte), la même
// que le profil et le tableau ; avant, à l'entier. Un 59,6 n'est plus un 60.
var ENTETES_SYNTHESE = [
    'DA', 'Nom', 'Prénom', 'Groupe', 'Cours', 'Trimestre',
    // #1076 (Grégoire, 8 déc. 2026, 17 h 11) : au dixième, comme Léa l'accepte. Libellé PROPOSÉ (rapport du 8 déc.).
    'Pratique (code)', 'Pratique (nom)', 'Note finale (arrondie au dixième)', 'Statut', 'Non comptées',
    // La note retenue (Grégoire, 8 déc. 2026, 17 h 14) : « Note finale » prend la note fixée par l'enseignant·e ; ces
    // deux colonnes disent laquelle et gardent la calculée. Mots PROPOSÉS (rapport du 8 déc.).
    'Note fixée par toi', 'Note calculée'
];

// #1086, A.36 (23 déc. 2026) — SANS PRATIQUE ASSIGNÉE, LA NOTE EST UN TIRET, comme au profil et au Suivi (avant : une
// cellule vide à côté de « non constructible », qui se lisait comme un oubli de l'export). Le tiret long du profil :
// il ne commence par aucun des caractères que `echapperCelluleCSV` préfixe d'une apostrophe (=, +, -, @), donc il
// sort tel quel ; un trait d'union, lui, sortirait « '- ». L'export pour la recherche garde `null` : une donnée.
var TIRET_SANS_PRATIQUE = '\u2014';

/**
 * Construit les lignes de synthèse (1 par étudiant). Fonction PURE : aucune
 * lecture du stockage ni du DOM — les étudiants, le contexte et la fonction de
 * simulation sont fournis par l'appelant (testable en isolation).
 *
 * @param {Array<{da, nom, prenom}>} etudiants
 * @param {{groupe, cours, trimestre, pratiqueId, pratiqueCode, pratiqueNom, notesFinales}} contexte
 *        `notesFinales` : la case « Notes finales » de la pratique exportée (E7)
 * @param {function(da, pratiqueId): ({P, noteFinale, noteConstructible, details, ecartees}|null)} simuler
 * @returns {Array<Array<*>>}
 */
function construireLignesSynthese(etudiants, contexte, simuler) {
    var ctx = contexte || {};
    return (etudiants || []).map(function(e) {
        var r = (typeof simuler === 'function') ? simuler(e.da, ctx.pratiqueId) : null;
        var note, statut;
        if (!r || r.noteConstructible === false || r.P === null || r.P === undefined) {
            // Cohérent avec #326 : on n'écrit pas un 0 trompeur quand la note
            // ne se construit pas (DEN sans saisie, config incompatible…).
            note = '';
            // Lot N4 (#713) : la cause, quand la pratique en déclare une (`simulerIndices`, source unique).
            statut = (r && r.causeNonConstructible) ? 'non constructible – ' + r.causeNonConstructible : 'non constructible';
        } else {
            note = arrondirNoteAuDixieme(r.P);   // #1076 : la règle unique ; `P` l'est déjà, ceci le garantit
            // E7 (décision de Grégoire, 28 oct. 2026, 14 h 46) — « provisoire » tant que « Notes finales » n'est
            // pas cochée, pour toutes les familles ; en standards, une terminale qui ne compte pas encore garde aussi
            // « provisoire ». Avant : « final » pour toute sommative, spécification ou dénotation, case cochée ou non.
            statut = (ctx.notesFinales === true && !(r.details && r.details.estProvisoire)) ? 'final' : 'provisoire';
        }
        // #706 : le compte des écartées (brouillons + portée nulle), ou vide si inconnu.
        var nonComptees = (r && r.ecartees && typeof r.ecartees.total === 'number') ? r.ecartees.total : '';
        var retenue = _noteRetenue(ctx, e.da, note);
        // A.36 : sans pratique assignée au groupe-cours, la note absente s'écrit d'un tiret (la calculée aussi).
        var noteEcrite = (note === '' && !ctx.pratiqueId) ? TIRET_SANS_PRATIQUE : note;
        return [
            e.da, e.nom, e.prenom,
            // #1073 (6 déc. 2026) : le groupe du contexte quand il en porte un (la démo, les anciens espaces) ;
            // sinon celui de la fiche de l'élève — `infoCours` n'a pas de groupe en « Cours (tous groupes) », ni
            // tant qu'aucun groupe-cours ne l'a écrit.
            ctx.groupe || e.groupe || '', ctx.cours || '', ctx.trimestre || '',
            ctx.pratiqueCode || '', ctx.pratiqueNom || '',
            retenue ? retenue.note : noteEcrite, _statutAvecRetenue(statut, retenue, note), nonComptees,
            retenue ? 'oui' : '', noteEcrite
        ];
    });
}

/**
 * Grégoire (8 déc. 2026, 21 h 33) : une note retenue posée là où le calcul ne se construit pas dit « fixée par toi » au
 * Statut, pas « non constructible » ; la note calculée reste vide. Mot PROPOSÉ accepté (« fixée par toi », 21 h 32).
 */
function _statutAvecRetenue(statut, retenue, calculee) {
    return (retenue && calculee === '') ? 'fixée par toi' : statut;
}

/**
 * La note retenue d'un·e élève (`contexte.notesRetenues`, { [da]: {note} }, fourni par l'appelant : la fonction reste
 * pure), ou null. La note retenue n'est pas arrondie : c'est celle que l'enseignant·e a écrite.
 */
function _noteRetenue(ctx, da, calculee) {
    var e = ctx.notesRetenues && ctx.notesRetenues[String(da)];
    if (!e || typeof e.note !== 'number' || !isFinite(e.note)) return null;
    return { note: e.note, calculee: calculee };
}

/**
 * Génère le CSV de synthèse complet (en-têtes + lignes).
 * @returns {string}
 */
function genererCSVSynthese(etudiants, contexte, simuler) {
    return construireCSV(ENTETES_SYNTHESE, construireLignesSynthese(etudiants, contexte, simuler));
}

// =========================================================================
// ORCHESTRATION : collecte du contexte réel + téléchargement
// =========================================================================

/**
 * Collecte le contexte du groupe-cours actif (lecture seule).
 * @returns {{etudiants, contexte}|null}
 */
/** Le sigle affiché de la pratique exportée : celui de sa famille déduite des réglages (registre), ou ''. */
function _siglePratiqueExportee(pratiqueId) {
    var famille = (pratiqueId && typeof familleDeduiteParId === 'function') ? familleDeduiteParId(pratiqueId) : null;
    return famille ? famille.sigle : '';
}

function _collecterContexteActif() {
    var etudiants = (typeof obtenirEtudiantsCoursActif === 'function')
        ? obtenirEtudiantsCoursActif() : [];
    if (!etudiants || etudiants.length === 0) return null;

    var pratiqueId = (typeof obtenirIdPratiqueActive === 'function')
        ? obtenirIdPratiqueActive() : null;
    var pratique = (pratiqueId && typeof obtenirPratiqueParId === 'function')
        ? obtenirPratiqueParId(pratiqueId) : null;
    var infoCours = (typeof db !== 'undefined' && db.getSync) ? db.getSync('infoCours', {}) : {};

    var trimestre = '';
    if (typeof obtenirNomTrimestreActif === 'function') trimestre = obtenirNomTrimestreActif();
    else if (typeof obtenirTrimestreId === 'function') trimestre = obtenirTrimestreId();

    return {
        etudiants: etudiants,
        contexte: {
            // #1073 (6 déc. 2026) : la fiche de cours d'aujourd'hui range son nom sous `nomCours` (et son code sous
            // `codeCours`) ; ce bloc ne lisait que `nom`, `titre` et `cours`, et la colonne « Cours » sortait vide
            // hors de la démo. Même ordre de lecture que `export-pdf.js` ; le code en dernier repli.
            cours: infoCours.nomCours || infoCours.nom || infoCours.titre || infoCours.cours || infoCours.codeCours || '',
            groupe: infoCours.groupe || infoCours.numeroGroupe || infoCours.numGroupe || '',
            trimestre: trimestre,
            pratiqueId: pratiqueId,
            // 21 nov. 2026 (« le sigle suit le nom ») : la colonne « Pratique (code) » montre le SIGLE affiché (HYB depuis le 27 nov. pour
            // « Hybride », l’ancienne « Par sélection de productions »), pas le code interne. Aucun lecteur ne relit ce fichier.
            // 28 nov. 2026 : le sigle de la famille DÉDUITE des réglages (registre, lecteur unique).
            pratiqueCode: _siglePratiqueExportee(pratiqueId),
            pratiqueNom: (pratique && pratique.obtenirNom) ? pratique.obtenirNom() : '',
            notesFinales: _notesFinaliseesDe(pratiqueId),
            // La note retenue (8 déc. 2026) : lue par son propriétaire (js/note-retenue.js), passée à la fonction pure.
            notesRetenues: _notesRetenuesDuTrimestre()
        }
    };
}

function _notesRetenuesDuTrimestre() {
    var NR = window.NoteRetenue;
    return NR ? (db.getSync(cle(NR.CLE), {}) || {}) : {};
}

// E7 — la case « Notes finales » de la pratique exportée, lue comme le calcul la lit (`configuration.notesFinales`).
// La sommative codée en dur (id « sommative ») n'a pas de configuration : son export reste « provisoire ».
function _notesFinaliseesDe(pratiqueId) {
    var cfg = (typeof obtenirConfigPratiqueActive === 'function') ? obtenirConfigPratiqueActive(pratiqueId || null) : null;
    return !!(cfg && cfg.notesFinales === true);
}

function _telechargerCSV(csv, nomBase) {
    var nom = (typeof genererNomFichierExport === 'function')
        ? genererNomFichierExport(nomBase, { extension: '.csv', precisionDate: 'minute' })
        : (nomBase + '.csv');
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', nom);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

/**
 * Point d'entrée UI (data-action) : exporte la synthèse des résultats finaux
 * du groupe-cours actif en CSV.
 */
function exporterSyntheseResultatsCSV() {
    var ctx = _collecterContexteActif();
    if (!ctx) {
        if (typeof notifications !== 'undefined' && notifications.info) {
            notifications.info('Aucun résultat', 'Le groupe-cours actif ne contient aucun étudiant à exporter.');
        }
        return;
    }
    var simuler = (typeof simulerIndices === 'function') ? simulerIndices : null;
    var csv = genererCSVSynthese(ctx.etudiants, ctx.contexte, simuler);
    _telechargerCSV(csv, 'resultats-finaux-synthese');
    window.mesurerGeste?.('Synthèse CSV exportée');
    if (typeof notifications !== 'undefined' && notifications.succes) {
        notifications.succes('Export réussi', 'Synthèse des résultats finaux exportée en CSV.');
    }
}

// =========================================================================
// EXPORTS
// =========================================================================

window.exporterSyntheseResultatsCSV = exporterSyntheseResultatsCSV;
// Exposés pour les tests (fonctions pures, contenu déterministe)
window._exportResultats = {
    echapperCelluleCSV: echapperCelluleCSV,
    construireCSV: construireCSV,
    construireLignesSynthese: construireLignesSynthese,
    genererCSVSynthese: genererCSVSynthese,
    ENTETES_SYNTHESE: ENTETES_SYNTHESE,
    TIRET_SANS_PRATIQUE: TIRET_SANS_PRATIQUE,   // #1086, A.36
    notesFinaliseesDe: _notesFinaliseesDe,   // E7
    collecterContexteActif: _collecterContexteActif   // #1073
};

})();
