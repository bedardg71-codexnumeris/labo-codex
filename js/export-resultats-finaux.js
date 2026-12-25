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
            // #333 (23 déc. 2026) : le calcul est celui d'une cumulative (le type rangé, pas la famille affichée) ;
            // lu par le bilan d'une page, qui n'écrit « note provisoire » qu'en pratique alternative.
            cumulative: _calculCumulatif(pratiqueId),
            // La note retenue (8 déc. 2026) : lue par son propriétaire (js/note-retenue.js), passée à la fonction pure.
            notesRetenues: _notesRetenuesDuTrimestre()
        }
    };
}

function _calculCumulatif(pratiqueId) {
    var famille = (pratiqueId && typeof familleDeduiteParId === 'function') ? familleDeduiteParId(pratiqueId) : null;
    return !!(famille && famille.type === 'sommative');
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
// LE BILAN D'UNE PAGE (#333, lot 3 — 23 déc. 2026)
// =========================================================================
//
// Décidé le 15 oct. 2026 : une page par élève, nominative ; le nom de la pratique (sans sa description), la note, la
// phrase de construction. Ni indices A, C ou P.
// ↻ 25 déc. 2026 (Grégoire, 14 h 33, « Oui pour la note de chaque production ») : LE CALCUL LUI-MÊME vient sous la
// phrase, en tableau (`_calculDeLaNote`). Cela remplace « sans détail par production » du 15 oct. ; la page reste unique.
//
// LE PDF ET LE CSV NE PEUVENT PAS SE CONTREDIRE : le bilan lit la LIGNE DE LA SYNTHÈSE de l'élève
// (`construireLignesSynthese`, la même fonction, le même contexte, la même simulation) : note finale, statut, note
// retenue. Il n'arrondit rien, ne recalcule rien. La phrase de construction suit ce que le CALCUL a fait (la famille
// du récit de `simulerIndices`), pas le nom affiché de la famille.
//
// Un·e élève, ou tout le groupe en .zip : par le chemin du relevé par cible (1.285, `ReleveCibles` : la fenêtre,
// l'avis du mode anonymisé, le nom de fichier ; `ExportPDF` : l'en-tête et le pied ; `FichierSortant` : le .zip).
// En mode anonymisé, la liste des élèves porte déjà les noms d'emprunt : le bilan et son fichier aussi.
//
// ⚠ TOUS LES MOTS ci-dessous sont lus par l'élève : proposés, à valider par Grégoire (rapport du lot B).

var COL = { note: 8, statut: 9, retenue: 11, calculee: 12 };   // les colonnes de `ENTETES_SYNTHESE` que le bilan lit

var MOTS_BILAN = {
    titre: function(cours) { return 'Bilan de fin de trimestre' + (cours ? ' \u2013 ' + cours : ''); },
    da: 'DA', groupe: 'Groupe',
    titrePratique: 'Comment tu es évalué·e dans ce cours',
    titreNoteFinale: 'Ta note finale',
    titreNoteProvisoire: 'Ta note provisoire',
    titreNoteACeJour: 'Ta note du cours à ce jour',
    titreConstruction: 'Comment ta note est construite',
    note: function(n) { return formaterPourcentage(n); },
    sansPratique: 'Aucune pratique de notation n\'est assignée à ce groupe.',
    // La cause est celle que le calcul déclare (une ou deux phrases, écrites pour l'enseignant·e) : posée entre les
    // deux phrases du bilan, avec sa propre ponctuation, plutôt que cousue après deux-points.
    sansNote: function(cause) {
        var c = cause ? String(cause).trim() : '';
        if (c && !/[.!?…]$/.test(c)) c += '.';
        return 'Ta note ne peut pas encore être calculée.' + (c ? ' ' + c.charAt(0).toUpperCase() + c.slice(1) : '') + ' Parles-en à ton enseignant·e.';
    },
    // Une phrase par calcul. `standards` est la famille de code de l'Hybride ; `cibles`, celle de « Par standards ».
    cumulative: function(n) {
        return n === 1 ? 'Ta note est celle de ta seule évaluation comptée.'
            : 'Ta note est la moyenne pondérée de tes ' + n + ' évaluations.';
    },
    hybrideAvecTerminale: function(pool, x, y) {
        return 'Ta note combine ' + pool + ' (' + formaterPourcentage(x) + ') et ta production terminale (' + formaterPourcentage(y) + ').';
    },
    hybrideSansTerminale: function(pool) { return 'Ta note vient de ' + pool + '.'; },
    hybrideDeuxBlocs: function(avecTerminale) {
        return 'Ta note combine tes productions retenues' + (avecTerminale ? ', tes productions obligatoires et ta production terminale.'
            : ' et tes productions obligatoires.');
    },
    portfolio: 'ton portfolio', retenues: 'tes productions retenues',
    cibles: 'Ta note se construit d\'après les niveaux que tu as démontrés pour chaque cible du cours.',
    specifications: function(palier) { return 'Ta note est celle du palier « ' + palier + ' », le plus haut que tu as atteint.'; },
    denotation: 'Ta note a été posée par ton enseignant·e, selon les cibles d\'apprentissage que tu as atteintes.',
    fixee: 'Ta note a été fixée par ton enseignant·e.',
    // Le tableau du calcul (25 déc. 2026). Le modèle (colonnes, « Tes productions retenues », « Tes productions
    // obligatoires », « non remise ») est approuvé par Grégoire ; les autres mots sont PROPOSÉS (rapport du 25 déc.).
    colNote: 'Note', colPoids: 'Poids', colPoints: 'Points',
    blocRetenues: 'Tes productions retenues', blocObligatoires: 'Tes productions obligatoires',
    blocPortfolio: 'Ton portfolio', blocTerminale: 'Ta production terminale',
    nonRemise: function(titre) { return titre + ' (non remise)'; },
    plafond: function(manquantes, echec) {
        var n = manquantes > 1 ? manquantes + ' productions' : '1 production';
        return (echec ? 'Minimum de productions non atteint : il te manque ' : 'Note plafonnée : il te manque ') + n;
    },
    arrondi: 'Les points sont arrondis au dixième : leur somme peut s\'écarter de ta note d\'un dixième.',
    terminaleAVenir: 'Ta production terminale n\'est pas encore comptée.',
    tropLong: 'Le détail par production ne tient pas sur cette page.',
    // La fenêtre (lue par l'enseignant·e)
    bouton: 'Bilans d\'une page (PDF)',
    fenetre: 'Bilans de fin de trimestre',
    aide: 'Une page par élève, à lui remettre : le nom de la pratique, sa note et la façon dont elle est construite. Les notes sont celles de la synthèse CSV.',
    pour: 'Pour',
    toutLeGroupe: function(n) { return 'Tout le groupe (' + n + ' élèves, un fichier .zip)'; },
    telecharger: 'Télécharger',
    enCours: 'Préparation des bilans…',
    pret: function(n) { return n > 1 ? n + ' bilans téléchargés.' : '1 bilan téléchargé.'; },
    aucunEleve: 'Le groupe-cours actif ne contient aucun·e élève.'
};

function _phraseCumulative(r, recit) {
    var comptees = (recit.resultats || []).filter(function(x) { return x.sort === 'compte'; }).length;
    return comptees > 0 ? MOTS_BILAN.cumulative(comptees) : '';
}

function _phraseHybride(r) {
    var d = r.details || {};
    var portfolio = d.portfolio || {};
    var blocs = portfolio.blocs || {};
    var terminale = !!(d.terminal && d.terminal.present && d.terminal.ponderationNormalisee > 0);
    if (blocs.selection && blocs.obligatoires) return MOTS_BILAN.hybrideDeuxBlocs(terminale);
    var pool = portfolio.avecArtefacts ? MOTS_BILAN.portfolio : MOTS_BILAN.retenues;
    return terminale ? MOTS_BILAN.hybrideAvecTerminale(pool, portfolio.ponderationNormalisee, d.terminal.ponderationNormalisee)
        : MOTS_BILAN.hybrideSansTerminale(pool);
}

function _phraseSpecifications(r, recit) {
    var palier = recit.synthese && recit.synthese.palier;
    return palier ? MOTS_BILAN.specifications(palier) : '';
}

// Une phrase par TYPE de calcul (`standards` : l'Hybride ; `cibles` : « Par standards »). Le récit porte le code de sa
// famille : on le rapproche du type par le registre (`obtenirCodePratique`), sans récrire les codes ici.
var PHRASE_PAR_TYPE = {
    sommative: _phraseCumulative,
    standards: _phraseHybride,
    specifications: _phraseSpecifications,
    denotation: function() { return MOTS_BILAN.denotation; },
    cibles: function() { return MOTS_BILAN.cibles; }
};

/** La phrase de construction d'une note CALCULÉE, selon ce que le calcul a fait ; '' quand il ne dit rien de lisible. */
function _phraseDeConstruction(r) {
    var recit = r ? (r.recit || (r.details && r.details.recit)) : null;
    if (!recit || typeof window.obtenirCodePratique !== 'function') return '';
    var type = Object.keys(PHRASE_PAR_TYPE).filter(function(t) { return window.obtenirCodePratique(t) === recit.famille; })[0];
    return type ? PHRASE_PAR_TYPE[type](r, recit) : '';
}

// =========================================================================
// LE CALCUL SOUS LA PHRASE (25 déc. 2026)
// =========================================================================
//
// Un tableau : une ligne par bloc (sa moyenne, son poids dans la note, ses points) et, dessous, la note de chaque
// production comptée ; la cumulative : une ligne par production, avec son poids et ses points. Les nombres sont ceux
// que le calcul a additionnés (`details.portfolio.blocs`, `terminal`, `plafonnement` ; le récit de la cumulative) :
// aucune moyenne n'est refaite ici. Les POINTS d'une ligne sont sa note × son poids ; le POIDS est celui que le calcul
// a RÉELLEMENT employé (un seul bloc avec des copies : tout le poids ; une terminale pas encore comptée : aucun).
// ⮕ LE TABLEAU NE PARAÎT QUE SI SON ADDITION REDONNE LA NOTE DU CALCUL (`_additionJuste`) : sinon, la phrase seule.
// Par standards, spécifications, dénotation, note fixée par l'enseignant·e : la phrase seule (`CALCUL_PAR_TYPE`).

function _ligneDuCalcul(genre, libelle, note, poids, points, compte) {
    return { genre: genre, libelle: String(libelle), note: note, poids: poids, points: points, compte: !!compte };
}

/** Cumulative : une ligne par évaluation comptée du récit, à sa part (en %) des évaluations comptées. */
function _calculCumulative(r, recit) {
    var comptees = (recit.resultats || []).filter(function(x) { return x.sort === 'compte'; });
    var lisibles = comptees.every(function(x) { return typeof x.note === 'number' && typeof x.poids === 'number'; });
    if (!comptees.length || !lisibles) return null;
    return {
        reference: r.P, tolerance: 0.05,   // `P` est déjà au dixième : l'addition exacte s'en écarte d'un demi-dixième au plus
        lignes: comptees.map(function(x) {
            return _ligneDuCalcul('production', x.nonRemise ? MOTS_BILAN.nonRemise(x.label) : x.label, x.note, x.poids, x.note * x.poids / 100, true);
        }),
        notes: []
    };
}

/** Les lignes d'un bloc de l'Hybride : son en-tête, puis ses productions (poids et points seulement à parts inégales). */
function _lignesDuBloc(bloc, libelle, poidsDuBloc, titres, sousPlafond) {
    var inegal = bloc.repartition === 'ponderation' && bloc.diviseur > 0;
    var lignes = [_ligneDuCalcul('bloc', libelle, bloc.moyenne, poidsDuBloc, sousPlafond ? null : bloc.moyenne * poidsDuBloc / 100, !sousPlafond)];
    (bloc.termes || []).forEach(function(t) {
        var titre = titres[t.productionId] || '';
        var poids = inegal ? poidsDuBloc * t.poids / bloc.diviseur : null;
        lignes.push(_ligneDuCalcul('production', t.absente ? MOTS_BILAN.nonRemise(titre) : titre, t.note, poids,
            (poids === null || sousPlafond) ? null : t.note * poids / 100, false));
    });
    return lignes;
}

/** Les parts (0 à 1) du pool et de la terminale dans la note, telles que le calcul les a employées. */
function _partsPoolEtTerminale(portfolio, terminal) {
    var comptee = !!(terminal && terminal.present && typeof terminal.note === 'number');
    var total = Number(portfolio.ponderation) + Number(terminal ? terminal.ponderation : 0);
    if (!comptee || !(total > 0)) return { pool: 1, terminale: 0 };
    return { pool: portfolio.ponderation / total, terminale: terminal.ponderation / total };
}

/** Les blocs de l'Hybride qui ont additionné quelque chose : `{ sel, obl, deuxBlocs }` (`deuxBlocs` : le modèle en range deux). */
function _blocsActifs(blocs) {
    var actif = function(b) { return (b && typeof b.moyenne === 'number') ? b : null; };
    return { sel: actif(blocs.selection), obl: actif(blocs.obligatoires), deuxBlocs: !!(blocs.selection && blocs.obligatoires) };
}

/** Les lignes du plafond et de la terminale, quand le calcul les a appliqués. */
function _lignesHorsBlocs(p, terminal, parts, plafond) {
    var lignes = [];
    // Plafonnée : les blocs gardent leur note et leur poids, sans points ; la ligne du plafond porte ce qui compte.
    if (plafond) lignes.push(_ligneDuCalcul('bloc', MOTS_BILAN.plafond(plafond.deficit, plafond.echec), p.moyenne, 100 * parts.pool, p.moyenne * parts.pool, true));
    if (parts.terminale > 0) lignes.push(_ligneDuCalcul('bloc', MOTS_BILAN.blocTerminale, terminal.note, 100 * parts.terminale, terminal.note * parts.terminale, true));
    return lignes;
}

function _terminaleAttendue(terminal) {
    return !!(terminal && terminal.present && typeof terminal.note !== 'number' && terminal.ponderation > 0);
}

/** Le nom de chaque bloc : les deux du modèle approuvé, ou, pour un seul bloc, le mot du pool (comme la phrase). */
function _nomsDesBlocs(p, deuxBlocs) {
    var pool = p.avecArtefacts ? MOTS_BILAN.blocPortfolio : MOTS_BILAN.blocRetenues;
    return deuxBlocs ? { sel: MOTS_BILAN.blocRetenues, obl: MOTS_BILAN.blocObligatoires } : { sel: pool, obl: pool };
}

/** Hybride : un ou deux blocs, le plafond s'il s'applique, la terminale si elle est comptée. */
function _calculHybride(r) {
    var d = r.details || {};
    var p = d.portfolio;
    if (!p || !p.blocs || typeof d.noteFinale !== 'number') return null;
    var a = _blocsActifs(p.blocs);
    var noms = _nomsDesBlocs(p, a.deuxBlocs);
    var parts = _partsPoolEtTerminale(p, d.terminal);
    var sommeDesPoids = (a.sel && a.obl) ? a.sel.poids + a.obl.poids : 0;
    // Un seul bloc a des copies : le calcul lui donne tout le poids du pool (`calculerNoteDeuxBlocs`).
    var poidsDe = function(b) { return 100 * parts.pool * (sommeDesPoids > 0 ? b.poids / sommeDesPoids : 1); };
    var plafond = (p.plafonnement && p.plafonnement.actif) ? p.plafonnement : null;
    var titres = p.titresDesProductions || {};
    var lignes = [];
    if (a.sel) lignes = lignes.concat(_lignesDuBloc(a.sel, noms.sel, poidsDe(a.sel), titres, !!plafond));
    if (a.obl) lignes = lignes.concat(_lignesDuBloc(a.obl, noms.obl, poidsDe(a.obl), titres, !!plafond));
    return { reference: d.noteFinale, tolerance: 1e-6, lignes: lignes.concat(_lignesHorsBlocs(p, d.terminal, parts, plafond)),
        notes: _terminaleAttendue(d.terminal) ? [MOTS_BILAN.terminaleAVenir] : [] };
}

var CALCUL_PAR_TYPE = { sommative: _calculCumulative, standards: _calculHybride };

function _sommeDesPoints(lignes, arrondir) {
    return lignes.filter(function(l) { return l.compte; })
        .reduce(function(somme, l) { return somme + (arrondir ? arrondirNoteAuDixieme(l.points) : l.points); }, 0);
}

/** L'addition des lignes comptées redonne la note du calcul, à la tolérance du calcul près. */
function _additionJuste(calcul) {
    return typeof calcul.reference === 'number' && Math.abs(_sommeDesPoints(calcul.lignes, false) - calcul.reference) <= calcul.tolerance + 1e-9;
}

/**
 * Le tableau du calcul d'une note CALCULÉE : `{ lignes, notes }`, ou null (famille sans tableau, calcul illisible,
 * addition qui ne redonne pas la note). `lignes` : `{ genre: 'bloc'|'production'|'total', libelle, note, poids, points }`
 * (un nombre, ou null pour une case vide) ; la dernière est le total : la note affichée, sous son titre.
 * `notes` : les phrases sous le tableau. Les points s'affichent au dixième : quand leur somme affichée n'est pas la
 * note affichée, une phrase le dit (jamais une addition fausse sans le dire).
 */
function _calculDeLaNote(r, note, titreNote) {
    var recit = r ? (r.recit || (r.details && r.details.recit)) : null;
    if (!recit || typeof window.obtenirCodePratique !== 'function') return null;
    var type = Object.keys(CALCUL_PAR_TYPE).filter(function(t) { return window.obtenirCodePratique(t) === recit.famille; })[0];
    var calcul = type ? CALCUL_PAR_TYPE[type](r, recit) : null;
    if (!calcul || !_additionJuste(calcul)) return null;
    var notes = calcul.notes.slice();
    if (arrondirNoteAuDixieme(_sommeDesPoints(calcul.lignes, true)) !== note) notes.push(MOTS_BILAN.arrondi);
    var lignes = calcul.lignes.map(function(l) { return { genre: l.genre, libelle: l.libelle, note: l.note, poids: l.poids, points: l.points }; });
    lignes.push({ genre: 'total', libelle: titreNote, note: null, poids: null, points: note });
    return { lignes: lignes, notes: notes };
}

/**
 * Le titre du bloc de la note. « finale » : la règle du Statut du CSV ; une note fixée sans note calculée suit la case
 * « Notes finales ». Sinon : « note provisoire » en pratique alternative, « note du cours à ce jour » dans une
 * cumulative (principe du 30 oct. 2026 : « note provisoire » est réservée aux pratiques alternatives).
 */
function _titreDeLaNote(note, statut, ctx) {
    var finale = statut === 'final' || (statut === 'fixée par toi' && ctx.notesFinales === true);
    if (note !== null && finale) return MOTS_BILAN.titreNoteFinale;
    return ctx.cumulative === true ? MOTS_BILAN.titreNoteACeJour : MOTS_BILAN.titreNoteProvisoire;
}

/** Le texte du bloc de la note, la phrase de construction et le tableau du calcul : `{ texteNote, construction, calcul }`. */
function _noteEtConstruction(note, fixee, ctx, r, titreNote) {
    if (note === null) {
        var cause = (ctx.pratiqueId && r) ? r.causeNonConstructible : null;
        return { texteNote: MOTS_BILAN.sansNote(cause || null), construction: '', calcul: null };
    }
    // Une note fixée par l'enseignant·e n'est pas celle du calcul : la phrase seule, sans tableau.
    if (fixee) return { texteNote: MOTS_BILAN.note(note), construction: MOTS_BILAN.fixee, calcul: null };
    var construction = _phraseDeConstruction(r);
    return { texteNote: MOTS_BILAN.note(note), construction: construction, calcul: construction ? _calculDeLaNote(r, note, titreNote) : null };
}

/**
 * Le bilan d'un·e élève. PUR : même signature et mêmes sources que `construireLignesSynthese`, dont il lit la ligne.
 * @param {{da, nom, prenom, groupe}} etudiant
 * @param {Object} contexte - celui de la synthèse (`_collecterContexteActif().contexte`) ; `cumulative` : le calcul
 *        est celui d'une cumulative (le titre d'une note non finale en dépend)
 * @param {function} simuler - `simulerIndices`
 * @returns {{da:string, eleve:string, titre:string, sousTitre:string, pratique:string, titreNote:string,
 *            note:?number, texteNote:string, construction:string, calcul:?{lignes:Array, notes:string[]}, statut:string}}
 */
function construireBilan(etudiant, contexte, simuler) {
    var ctx = contexte || {};
    var ligne = construireLignesSynthese([etudiant], ctx, simuler)[0];
    var r = (typeof simuler === 'function') ? simuler(etudiant.da, ctx.pratiqueId) : null;
    var note = (typeof ligne[COL.note] === 'number') ? ligne[COL.note] : null;
    var statut = String(ligne[COL.statut]);
    var eleve = ((etudiant.prenom || '') + ' ' + (etudiant.nom || '')).trim();
    var groupe = ctx.groupe || etudiant.groupe || '';
    var titreNote = _titreDeLaNote(note, statut, ctx);
    var textes = _noteEtConstruction(note, ligne[COL.retenue] === 'oui', ctx, r, titreNote);
    return {
        da: String(etudiant.da), eleve: eleve,
        titre: MOTS_BILAN.titre(ctx.cours),
        sousTitre: [eleve, MOTS_BILAN.da + ' ' + etudiant.da, groupe ? MOTS_BILAN.groupe + ' ' + groupe : '', ctx.trimestre || '']
            .filter(Boolean).join(' \u00b7 '),
        pratique: ctx.pratiqueNom || (ctx.pratiqueId ? '' : MOTS_BILAN.sansPratique),
        titreNote: titreNote,
        note: note, texteNote: textes.texteNote, construction: textes.construction, calcul: textes.calcul, statut: statut
    };
}

var TABLEAU = { taille: 10, rang: 5, tailleMin: 6.5, colonne: 24, retrait: 4, note: 4.2 };   // mm et points du tableau du calcul

/**
 * Les lignes que la page peut porter : toutes si elles tiennent (au besoin en plus petit, jusqu'à `tailleMin`) ; sinon
 * les productions sont retirées et une phrase le dit. Rend `{ lignes, notes, echelle }`. LA PAGE RESTE UNIQUE.
 */
function _tableauQuiTient(calcul, hauteurLibre) {
    var notes = calcul.notes.slice();
    var mesurer = function(lignes) { return (lignes.length + 1) * TABLEAU.rang + notes.length * TABLEAU.note + 4; };
    var echelle = Math.min(1, hauteurLibre / mesurer(calcul.lignes));
    if (echelle * TABLEAU.taille >= TABLEAU.tailleMin) return { lignes: calcul.lignes, notes: notes, echelle: echelle };
    var sans = calcul.lignes.filter(function(l) { return l.genre !== 'production'; });
    notes.push(MOTS_BILAN.tropLong);
    return { lignes: sans, notes: notes, echelle: Math.min(1, hauteurLibre / mesurer(sans)) };
}

/**
 * Le texte coupé à la largeur donnée (une ligne du tableau reste sur une ligne). Trois points : la police du PDF
 * (Helvetica de base) n'écrit pas le caractère des points de suspension.
 */
function _couper(doc, texte, largeurMax) {
    if (doc.getTextWidth(texte) <= largeurMax) return texte;
    var t = texte;
    while (t.length > 1 && doc.getTextWidth(t + '...') > largeurMax) t = t.slice(0, -1);
    return t.trimEnd() + '...';
}

/** Dessine le tableau du calcul à partir de `y` ; rend le `y` suivant. Notes et poids en %, points au dixième. */
function _dessinerLeCalcul(doc, calcul, gauche, largeur, y, C) {
    var bas = doc.internal.pageSize.getHeight() - C.marges.bas - 4;
    var t = _tableauQuiTient(calcul, bas - y);
    var k = t.echelle;
    var rang = TABLEAU.rang * k;
    var droite = gauche + largeur;
    var x = { note: droite - 2 * TABLEAU.colonne, poids: droite - TABLEAU.colonne, points: droite };
    // L'espace insécable devient une espace simple : jsPDF la mesure trop large, et la case alignée à droite reculait.
    var simple = function(t) { return t.replace(/\u00a0/g, ' '); };
    var pct = function(n) { return n === null ? '' : simple(formaterPourcentage(arrondirNoteAuDixieme(n))); };
    var cases = function(note, poids, points) {
        if (note) doc.text(note, x.note, y, { align: 'right' });
        if (poids) doc.text(poids, x.poids, y, { align: 'right' });
        if (points) doc.text(points, x.points, y, { align: 'right' });
    };
    var trait = function() {
        doc.setDrawColor.apply(doc, C.couleurs.bordure);
        doc.setLineWidth(0.2);
        doc.line(gauche, y - rang * 0.72, droite, y - rang * 0.72);
    };
    doc.setFontSize(TABLEAU.taille * k);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor.apply(doc, C.couleurs.texteSecondaire);
    cases(MOTS_BILAN.colNote, MOTS_BILAN.colPoids, MOTS_BILAN.colPoints);
    y += rang;
    t.lignes.forEach(function(l) {
        var production = l.genre === 'production';
        if (!production) trait();
        doc.setFont('helvetica', production ? 'normal' : 'bold');
        doc.setTextColor.apply(doc, C.couleurs.textePrincipal);
        var retrait = production ? TABLEAU.retrait : 0;
        doc.text(_couper(doc, l.libelle, x.note - TABLEAU.colonne - gauche - retrait), gauche + retrait, y);
        if (l.genre === 'total') cases('', '', simple(formaterPourcentage(l.points)));
        else cases(pct(l.note), pct(l.poids), l.points === null ? '' : formaterNombre(arrondirNoteAuDixieme(l.points), 1));
        y += rang;
    });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(Math.max(TABLEAU.tailleMin, 9 * k));
    doc.setTextColor.apply(doc, C.couleurs.texteSecondaire);
    t.notes.forEach(function(n) { doc.text(n, gauche, y); y += TABLEAU.note; });
    return y;
}

/**
 * Le bilan en PDF, une page, par l'outil des autres PDF (`ExportPDF`) : même en-tête, même pied (le nom de
 * l'enseignant·e, sans la licence : c'est le document d'un·e élève).
 * @param {Object} bilan - `construireBilan(...)`
 * @param {{doc?:Object}} [options] - `doc` : un document déjà créé (les bancs)
 * @returns {Object} le document jsPDF
 */
function bilanVersPDF(bilan, options) {
    var E = window.ExportPDF;
    var C = E.config;
    var doc = (options && options.doc) || E.creerDocument();
    var gauche = C.marges.gauche;
    var largeur = doc.internal.pageSize.getWidth() - C.marges.gauche - C.marges.droite;
    var y = E.ajouterEntete(doc, bilan.titre);
    var ecrire = function(texte, taille, gras, couleur, apres) {
        if (!texte) return;
        doc.setFontSize(taille);
        doc.setFont('helvetica', gras ? 'bold' : 'normal');
        doc.setTextColor.apply(doc, couleur);
        doc.splitTextToSize(String(texte), largeur).forEach(function(ligne) {
            doc.text(ligne, gauche, y);
            y += taille * 0.45;
        });
        y += apres;
    };
    var bloc = function(titre, texte, tailleTexte, grasTexte, apres) {
        doc.setDrawColor.apply(doc, C.couleurs.bordure);
        doc.setLineWidth(0.2);
        doc.line(gauche, y, gauche + largeur, y);
        y += 8;
        ecrire(titre, 12, true, C.couleurs.titreSection, 3);
        if (tailleTexte > 14) y += tailleTexte * 0.22;   // la note en grand : sa ligne de base descend de sa hauteur
        ecrire(texte, tailleTexte || 11, !!grasTexte, C.couleurs.textePrincipal, apres === undefined ? 9 : apres);
    };
    ecrire(bilan.sousTitre, 12, true, C.couleurs.textePrincipal, 8);
    bloc(MOTS_BILAN.titrePratique, bilan.pratique);
    if (bilan.note !== null) bloc(bilan.titreNote, bilan.texteNote, 26, true);
    else bloc(bilan.titreNote, bilan.texteNote);
    if (bilan.construction) bloc(MOTS_BILAN.titreConstruction, bilan.construction, undefined, false, bilan.calcul ? 5 : 9);
    if (bilan.calcul) _dessinerLeCalcul(doc, bilan.calcul, gauche, largeur, y, C);
    E.finaliser(doc, { inclureEnseignant: true, enseignant: E.nomEnseignant(), inclureLicence: false });
    return doc;
}

/** Les bilans du groupe-cours actif : `[{ nom, bilan }]`, un par élève, dans l'ordre de la liste ; [] sans élève. */
function bilansDuGroupe() {
    var ctx = _collecterContexteActif();
    if (!ctx) return [];
    var simuler = (typeof simulerIndices === 'function') ? simulerIndices : null;
    var nomDeFichier = window.ReleveCibles.nomDeFichier;
    var vus = {};
    return ctx.etudiants.map(function(e) {
        var bilan = construireBilan(e, ctx.contexte, simuler);
        // Deux élèves du même nom : le fichier du second porte un rang, jamais le DA (comme le relevé par cible).
        var base = 'bilan-' + nomDeFichier(bilan.eleve);
        vus[base] = (vus[base] || 0) + 1;
        return { nom: base + (vus[base] > 1 ? '-' + vus[base] : '') + '.pdf', bilan: bilan };
    });
}

function _nomDuZipDesBilans() {
    return (typeof genererNomFichierExport === 'function')
        ? genererNomFichierExport('bilans-fin-de-trimestre', { extension: '.zip', precisionDate: 'jour' })
        : 'bilans-fin-de-trimestre.zip';
}

/** Les bilans que la fenêtre demande : `{ bilans, seul }` — un·e élève choisi·e au menu, ou tout le groupe. */
function _bilansDemandes(overlay) {
    var choix = overlay.querySelector('[data-bilan="choix"]');
    var da = choix ? choix.value : '';
    var bilans = bilansDuGroupe();
    return { bilans: da ? bilans.filter(function(b) { return b.bilan.da === da; }) : bilans, seul: !!da };
}

function _bilansTelechargeables() {
    return window.ReleveCibles.pdfDisponible() && typeof window.JSZip === 'function' && !!window.FichierSortant;
}

async function _telechargerBilans(overlay) {
    var R = window.ReleveCibles;
    if (!_bilansTelechargeables()) { R.dire(overlay, R.MOTS.pdfIndisponible); return; }
    var demande = _bilansDemandes(overlay);
    if (!demande.bilans.length) { R.dire(overlay, MOTS_BILAN.aucunEleve); return; }
    R.dire(overlay, MOTS_BILAN.enCours);
    if (demande.seul) {
        bilanVersPDF(demande.bilans[0].bilan).save(demande.bilans[0].nom);
    } else {
        var zip = new window.JSZip();
        demande.bilans.forEach(function(b) { zip.file(b.nom, bilanVersPDF(b.bilan).output('arraybuffer')); });
        // Par le téléchargement commun : il garde l'URL le temps que Safari lise le fichier (js/fichier-sortant.js).
        window.FichierSortant.telecharger(await zip.generateAsync({ type: 'blob' }), _nomDuZipDesBilans());
    }
    R.dire(overlay, MOTS_BILAN.pret(demande.bilans.length));
}

/** Point d'entrée UI (data-action) : la fenêtre des bilans d'une page du groupe-cours actif. */
function ouvrirBilansFinDeTrimestre() {
    var R = window.ReleveCibles;
    var ctx = _collecterContexteActif();
    if (!R || !ctx) {
        if (typeof notifications !== 'undefined' && notifications.info) notifications.info('Aucun résultat', MOTS_BILAN.aucunEleve);
        return null;
    }
    var esc = echapperHtml;
    var options = ctx.etudiants.map(function(e) {
        return '<option value="' + esc(String(e.da)) + '">' + esc(((e.nom || '') + ', ' + (e.prenom || '')).replace(/^, |, $/g, '')) + '</option>';
    }).join('');
    // security-ok : les noms, le DA et les mots passent par `echapperHtml` ; l'avis du mode anonymisé est une constante échappée.
    return R.ouvrirFenetre(
        '<h3 id="rc-fenetre-titre" class="rc-fenetre-titre">' + esc(MOTS_BILAN.fenetre) + '</h3>'
        + '<p class="tc-aide">' + esc(MOTS_BILAN.aide) + '</p>'
        + R.avisAnonymeHTML()
        + '<label class="rc-champ"><span class="rc-champ-nom">' + esc(MOTS_BILAN.pour) + '</span>'
        + '<select class="controle-form" data-bilan="choix"><option value="">' + esc(MOTS_BILAN.toutLeGroupe(ctx.etudiants.length)) + '</option>' + options + '</select></label>'
        + '<p class="rc-annonce" role="status" aria-live="polite"></p>'
        + '<div class="rc-gestes"><button type="button" class="btn btn-secondaire" data-rc="fermer">' + esc(R.MOTS.fermer) + '</button>'
        + '<button type="button" class="btn btn-principal" data-rc="telecharger-bilans">' + esc(MOTS_BILAN.telecharger) + '</button></div>',
        { gestes: { 'telecharger-bilans': _telechargerBilans } });
}

// =========================================================================
// EXPORTS
// =========================================================================

window.exporterSyntheseResultatsCSV = exporterSyntheseResultatsCSV;
window.ouvrirBilansFinDeTrimestre = ouvrirBilansFinDeTrimestre;   // #333, lot 3 (23 déc. 2026)
window.BilanFinDeTrimestre = { MOTS: MOTS_BILAN, construire: construireBilan, versPDF: bilanVersPDF, duGroupe: bilansDuGroupe };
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
