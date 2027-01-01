/* ============================================================
   COMPARAISON « DES GROUPES » (« Des trimestres » jusqu'au 29 déc. 2026) — second mode de Labo › Comparaison (28 déc. 2026)
   ------------------------------------------------------------
   Consigne : plans de travail/CONSIGNE-2026-12-28-ecran-comparaison-des-trimestres.md
   Cadrage  : décisions D1 à D13 de Grégoire (28 déc. 2026)

   CE QUE C'EST. Une à quatre colonnes ; chacune est un trimestre RÉEL (un groupe, ou plusieurs réunis), relu sous sa
   propre pratique. Sous la fiche des six paramètres, le résumé de la cohorte en trois étages : l'état des objets
   suivis, les zones des seuils, les notes. On regarde l'enseignement, pas l'élève : AUCUN NOM, AUCUN DA, aucune ligne
   par élève ne paraît ici.

   UN SEUL CHEMIN (D3). Un trimestre présent dans Luciole est d'abord mis sous sa forme anonymisée, EN MÉMOIRE
   (`Reserve.lireGroupeCoursEnBase`, puis `CodexDataAnonyme.construire`) ; un fichier anonymisé chargé l'est déjà.
   Les deux sont relus par `RelectureCohorte.simulerCohorteDepuisCodexData`, et comptés par `ResumeCohorte`.

   AUCUN TRIMESTRE N'EST MODIFIÉ, aucune règle de calcul n'est touchée. Ce module tient son état (colonnes, fichiers
   chargés) dans la mémoire de la visite. Ce que l'enseignant·e AJOUTE (échelle choisie, seuils posés, notes libres,
   paires confirmées : D9, D10, D12, D13) est gardé par `ComparaisonAjouts`, dans une clé hors des trimestres, et
   paraît ici marqué « ajouté après coup » avec sa date. Des seuils posés s'appliquent à une copie en mémoire des
   échelles du document relu, jamais à l'échelle du trimestre.

   LE PARCOURS « PRÉPARER LA COMPARAISON » (29 déc. 2026, CONSIGNE-2026-12-29-comparaison-parcours-guide.md). Avant le
   tableau, quatre étapes (js/comparateur-parcours.js) : les groupes, les seuils, les critères, la vérification. Ce
   module lui prête ses lectures et ses gestes (`_HOTE`). Les seuils se posent et les paires se confirment là, plus ici ;
   le tableau garde les marques « Ajouté après coup », « Retirer ces seuils » et « Défaire ».

   LE GRAPHIQUE (29 déc. 2026, js/comparateur-graphique.js), au-dessus du tableau : les mêmes comptes, en une forme.

   API (window.ComparateurTrimestres)
     rendre(hote)   ← appelée par comparateur-pratiques.js quand le mode « Des groupes » est choisi
     _etat()        ← pour les bancs : les colonnes et ce qu'elles ont calculé
   ============================================================ */

(function() {
'use strict';

var MAX_COLONNES = 4;
var PSEUDONYME = '[enseignant\u00b7e]';   // celui du portrait de fin de trimestre : rien n'est signé ici

// La phrase fixe en haut du mode (consigne § 1, point 7).
var PHRASE_LIMITE = 'Cet écran montre un écart entre des groupes. Il ne mesure pas un effet sur l’apprentissage\u00a0: ses données viennent de la pratique elle-même, pas d’une mesure extérieure à la note.';
var NOTE_DEV_TITRE = 'En développement';
var NOTE_DEV_TEXTE = 'La comparaison des groupes est en construction. Lis ses résultats avec prudence, et signale ce qui te paraît faux avec l’icône « Signaler un bug », en haut à droite de l’en-tête.';

var MOTS_ETATS = { defi: 'En défi', progression: 'En progression', force: 'En force', sansRepere: 'Sans repère' };
var MOTS_REFUS = {
    'cours-differents': 'Réunion refusée : ces groupes n’ont pas le même cours.',
    'pratiques-differentes': 'Réunion refusée : ces groupes n’ont pas la même pratique.'
};
var MOTS_MOTIFS = {
    'pratique-non-designee': 'Aucune pratique n’est désignée pour ce groupe : rien n’est calculé.',
    'pratique-introuvable': 'La pratique de ce groupe est introuvable : rien n’est calculé.',
    'aucun-eleve': 'Ce groupe n’a aucun élève.'
};
var MOT_ECHEC = 'Ce groupe ne se relit pas : rien n’est calculé.';
// 1er janv. 2027 : un fichier fait avant que le jugement d'un résultat sans grille parte (règles d'anonymisation 1.3).
// Ses notes en spécifications ne se relisent pas : l'écran le dit sous « Note non constructible ». MOT PROPOSÉ.
var CHAMP_DU_JUGEMENT_SANS_GRILLE = 'evaluationsSauvegardees.acceptable';
var MOT_FICHIER_SANS_JUGEMENTS = 'Ce fichier a été fait sans les jugements « acceptable ou non » du tableau de notation : ses notes en spécifications ne se relisent pas. Refais-le à partir du trimestre.';

/* ── État de la visite (mémoire seulement) ─────────────────── */
var _hote = null;
var _lieu = 'choix';     // 'demo' dans la démo : où les groupes comparés se gardent
var _colonnes = null;     // [{ source, groupes: [clé], echelleId, refus, teinte }]
var _sources = {};        // clé de source → { etat: 'lecture' | 'pret' | 'erreur', groupes: [...] }
var _fichiers = [];       // les fichiers anonymisés chargés pendant la visite : { cle, nom, document }
var _relectures = {};     // mémoire des relectures : clé de groupe + échelle → résultat
var _calculs = [];        // ce que chaque colonne a calculé au dernier rendu (lu par les bancs)
var _ajouts = null;       // ce que l'enseignant·e a ajouté (relu de la clé gardée à chaque dessin)

var NON_COUVERT = 'Non couvert par l\'application';   // le mot de ConstructionAttributs pour un paramètre que l'application ne règle pas
var MOT_NON_GARDE = 'Cet ajout n’a pas pu être gardé.';

function _esc(s) { return window.echapperHtml(String(s === undefined || s === null ? '' : s)); }
function _liste(v) { return Array.isArray(v) ? v : []; }

/* ════════════════════════════════════════════════════════
   LES SOURCES : trimestres présents et fichiers chargés
   ════════════════════════════════════════════════════════ */

function _trimestresPresents() {
    var liste = (typeof window.obtenirTrimestres === 'function') ? window.obtenirTrimestres() : [];
    return _liste(liste).filter(function(t) { return t && t.id; });
}

/** Les sources du menu d'une colonne : `{ cle, nom, type }`. */
function _listeDesSources() {
    var sources = _trimestresPresents().map(function(t) {
        return { cle: 'trimestre:' + t.id, nom: t.nom || t.id, type: 'trimestre', id: t.id };
    });
    _fichiers.forEach(function(f) { sources.push({ cle: f.cle, nom: f.nom, type: 'fichier' }); });
    return sources;
}

function _numeroDeGroupe(g) {
    var texte = String(g === undefined || g === null ? '' : g).replace(/^0+(?=.)/, '');
    return texte;
}

function _titreDuGroupe(cours, groupe) {
    var morceaux = [];
    if (cours) morceaux.push(String(cours));
    if (groupe !== undefined && groupe !== null && groupe !== '') morceaux.push('groupe ' + _numeroDeGroupe(groupe));
    return morceaux.join(', ') || 'Groupe';
}

/**
 * Les copies du groupe QUI COMPTENT, chacune réduite à l'échelle qu'elle cite : les mêmes que lit l'objet suivi
 * (`_fondsDeLObjetSuivi`, profil-etudiant-calculs.js), soit ni remplacée, ni brouillon, ni non recevable, ni diagnostique.
 */
function _copiesQuiComptent(document, dossier) {
    var groupe = (document.groupes || {})[dossier] || {};
    var prefixe = groupe.trimestre ? String(groupe.trimestre) + '_' : '';
    var toutes = _liste(groupe[prefixe + 'evaluationsSauvegardees']);
    var retenues = window.ProductionDiagnostique ? window.ProductionDiagnostique.filtrerEvaluations(toutes, _liste(groupe[prefixe + 'productions'])) : toutes;
    return retenues.filter(function(e) {
        return e && !e.non_recevable && !window.evaluationNonRecevable(e) && window.evaluationEntreDansLaNote(e, toutes);
    }).map(function(e) { return { echelleId: e.echelleId || '' }; });
}

function _estUnService(coursId) {
    var cours = _liste(window.db.getSync('cours', [])).filter(function(c) { return c && c.id === coursId; })[0];
    return !!(cours && cours.nature === 'service');
}

/** Un trimestre présent : chaque groupe-cours qui a des élèves, mis sous sa forme anonymisée en mémoire. */
async function _lireUnTrimestre(id) {
    var versables = _liste(window.Reserve.listerGroupesVersables(id))
        .filter(function(g) { return g && g.id && g.source === 'groupe-cours' && !_estUnService(g.coursId); });
    var groupes = [];
    for (var i = 0; i < versables.length; i++) {
        var g = versables[i];
        var lue = await window.Reserve.lireGroupeCoursEnBase(id, g.id, { avecLaDemo: true });
        if (!lue || !(lue.nombreEtudiants > 0)) continue;
        var session = window.CodexDataAnonyme.construire([{ meta: lue.meta, donnees: lue.donnees, dossier: lue.dossier }], { pseudonyme: PSEUDONYME });
        var dossier = Object.keys(session.document.groupes)[0];
        if (!dossier) continue;
        groupes.push({
            // La clé d'un groupe d'un trimestre présent est son identifiant de groupe-cours : le dossier du document,
            // lui, porte une lettre tirée au hasard à chaque construction.
            cle: 'trimestre:' + id + '#' + g.id,
            titre: _titreDuGroupe(g.cours, g.groupe),
            document: session.document, dossier: dossier,
            copies: _copiesQuiComptent(session.document, dossier)
        });
    }
    return groupes;
}

function _lireUnFichier(fichier) {
    return window.RelectureCohorte.dossiers(fichier.document).map(function(dossier) {
        var g = fichier.document.groupes[dossier] || {};
        return {
            cle: fichier.cle + '#' + dossier,
            titre: _titreDuGroupe(g.cours, g.groupe),
            document: fichier.document, dossier: dossier,
            copies: _copiesQuiComptent(fichier.document, dossier)
        };
    });
}

/** Lit une source une fois par visite ; rend sa fiche (`etat`, `groupes`). */
function _chargerSource(cleSource) {
    if (_sources[cleSource]) return _sources[cleSource].promesse;
    var fiche = _sources[cleSource] = { etat: 'lecture', groupes: [], promesse: null };
    fiche.promesse = (async function() {
        try {
            var fichier = _fichiers.filter(function(f) { return f.cle === cleSource; })[0];
            fiche.groupes = fichier ? _lireUnFichier(fichier) : await _lireUnTrimestre(cleSource.substring('trimestre:'.length));
            fiche.etat = 'pret';
        } catch (e) {
            console.error('[comparateur-trimestres] Lecture de la source impossible', e);
            fiche.etat = 'erreur';
        }
        return fiche;
    })();
    return fiche.promesse;
}

/* ════════════════════════════════════════════════════════
   LE CALCUL D'UNE COLONNE (lecture seule)
   ════════════════════════════════════════════════════════ */

function _groupesChoisis(col) {
    var source = _sources[col.source];
    if (!source || source.etat !== 'pret') return [];
    return source.groupes.filter(function(g) { return col.groupes.indexOf(g.cle) !== -1; });
}

/* ── Ce que l'enseignant·e a ajouté (D13) ──────────────────── */

function _lesAjouts() {
    if (!_ajouts) _ajouts = window.ComparaisonAjouts.lire();
    return _ajouts;
}

function _apresCoup(date) {
    return 'Ajouté après coup, le ' + window.ComparaisonAjouts.dateLisible(date) + '.';
}

function _sourceDuGroupe(groupe) { return String(groupe.cle).split('#')[0]; }

/** Les seuils posés sur les échelles de cette source : `{ [echelleId]: { suffisance, maitrise, date } }`. */
function _seuilsPosesDe(cleSource) {
    var poses = {};
    var seuils = _lesAjouts().seuils;
    var prefixe = cleSource + '|';
    Object.keys(seuils).forEach(function(k) {
        if (k.indexOf(prefixe) === 0) poses[k.substring(prefixe.length)] = seuils[k];
    });
    return poses;
}

/** Le document du groupe, ses échelles sans seuils complétées de ceux qui ont été posés (D9) : une copie en mémoire. */
function _documentDe(groupe) {
    return window.ResumeCohorte.avecSeuilsPoses(groupe.document, _seuilsPosesDe(_sourceDuGroupe(groupe)));
}

function _relire(groupe, echelleId) {
    var cleMemoire = groupe.cle + '|' + (echelleId || '') + '|' + JSON.stringify(_seuilsPosesDe(_sourceDuGroupe(groupe)));
    if (!_relectures[cleMemoire]) {
        _relectures[cleMemoire] = window.RelectureCohorte.simulerCohorteDepuisCodexData(_documentDe(groupe), groupe.dossier, undefined, echelleId || undefined);
    }
    return _relectures[cleMemoire];
}

/** L'échelle que l'enseignant·e a déjà choisie pour ces groupes, si elle est encore dans le document (D13). */
function _echelleGardee(col, groupes) {
    var gardee = _lesAjouts().echelles[window.ComparaisonAjouts.cleDEchelle(col.groupes)];
    if (!gardee || !gardee.echelleId || !_echelleDuDocument(groupes[0].document, gardee.echelleId)) return null;
    return gardee;
}

/** L'échelle devant laquelle les notes de ces relectures ont été situées (null : aucune). */
function _echelleEnVigueur(relectures) {
    for (var i = 0; i < relectures.length; i++) {
        var eleves = _liste(relectures[i].eleves);
        for (var j = 0; j < eleves.length; j++) {
            var position = eleves[j].note && eleves[j].note.position;
            if (position && position.echelleId) return String(position.echelleId);
        }
    }
    return null;
}

function _echelleDuDocument(document, id) {
    return _liste(document.bibliotheques && document.bibliotheques.echelles).filter(function(e) { return e && String(e.id) === String(id); })[0] || null;
}

/** L'échelle la plus citée par les groupes cochés de ce trimestre, toutes colonnes comprises, si ce document la porte. */
function _echelleLaPlusCitee(col, document) {
    var vus = {};
    var copies = [];
    _colonnes.filter(function(c) { return c.source === col.source; }).forEach(function(c) {
        _groupesChoisis(c).forEach(function(g) {
            if (vus[g.cle]) return;
            vus[g.cle] = true;
            copies = copies.concat(g.copies);
        });
    });
    var fiche = window.PreparationComparaison.plusCitee(window.PreparationComparaison.echellesCitees(document, copies));
    return fiche ? fiche.id : null;
}

/**
 * D6. L'échelle d'une colonne : celle que l'enseignant·e a choisie dans le menu ; sinon celle que le moteur prend
 * sans désignation (celle de la pratique, ou la seule du fichier) ; sinon la PLUS CITÉE du trimestre (29 déc. 2026),
 * dite à la vérification (`choisiePar` : 'citee'). Sinon aucune : la note reste « sans repère ».
 */
function _relireLaColonne(col, groupes) {
    var relire = function(echelleId) { return groupes.map(function(g) { return _relire(g, echelleId); }); };
    var gardee = _echelleGardee(col, groupes);
    var choisie = col.echelleId || (gardee && gardee.echelleId);
    if (choisie) {
        var date = (gardee && String(gardee.echelleId) === String(choisie)) ? gardee.date : null;
        return { relectures: relire(choisie), echelleId: choisie, choisiePar: 'enseignant', dateDuChoix: date };
    }
    var relectures = relire(null);
    var enVigueur = _echelleEnVigueur(relectures);
    if (enVigueur) return { relectures: relectures, echelleId: enVigueur, choisiePar: 'office' };
    var citee = _echelleLaPlusCitee(col, groupes[0].document);
    if (citee) return { relectures: relire(citee), echelleId: citee, choisiePar: 'citee' };
    return { relectures: relectures, echelleId: null, choisiePar: null };
}

/** En « Par standards », l'échelle devant laquelle les cibles sont situées : celle de la pratique. */
function _echelleDesCibles(relecture) {
    var jugement = (_liste(relecture.eleves)[0] || {}).jugement || {};
    var lue = jugement.forme === 'cibles' && jugement.valeur ? jugement.valeur.echelleId : null;
    return lue || (relecture.pratique.configuration || {}).echelleId || null;
}

/**
 * Les niveaux et les seuils de l'échelle d'une colonne. Les seuils sont « posés » quand l'échelle du trimestre n'en
 * porte pas et que l'enseignant·e en a posé ici (D9).
 */
function _seuilsDeLaColonne(col, groupe, echelleId) {
    if (!echelleId) return { niveaux: [], seuils: null, seuilsPoses: null };
    var echelle = _echelleDuDocument(_documentDe(groupe), echelleId);
    var dOrigine = window.ResumeCohorte.seuilsDeLEchelle(_echelleDuDocument(groupe.document, echelleId));
    var poses = dOrigine ? null : (_lesAjouts().seuils[window.ComparaisonAjouts.cleDeSeuils(col.source, echelleId)] || null);
    return {
        niveaux: _liste(echelle && echelle.niveaux).filter(function(n) { return n && n.code; }),
        seuils: window.ResumeCohorte.seuilsDeLEchelle(echelle), seuilsPoses: poses
    };
}

/** Ce qu'une colonne montre. `etat` : 'vide', 'lecture', 'erreur', 'sans-groupe', 'echec' (avec `motif`) ou 'pret'. */
function _calculerLaColonne(col) {
    if (!col.source) return { etat: 'vide' };
    var source = _sources[col.source];
    if (!source || source.etat === 'lecture') return { etat: 'lecture' };
    if (source.etat === 'erreur') return { etat: 'erreur' };
    var groupes = _groupesChoisis(col);
    if (groupes.length === 0) return { etat: 'sans-groupe' };
    var lu = _relireLaColonne(col, groupes);
    var rate = lu.relectures.filter(function(r) { return !r || !r.ok; })[0];
    if (rate !== undefined) return { etat: 'echec', motif: (rate && rate.motif) || 'illisible' };
    var document = groupes[0].document;
    return Object.assign({
        etat: 'pret',
        cle: col.source,
        pratique: lu.relectures[0].pratique,
        echelles: _liste(document.bibliotheques && document.bibliotheques.echelles).filter(function(e) { return e && e.id; }),
        echelleId: lu.echelleId, echelleChoisiePar: lu.choisiePar, dateDuChoix: lu.dateDuChoix || null
    }, _seuilsDeLaColonne(col, groupes[0], lu.echelleId), {
        echelleDesCibles: _echelleDesCibles(lu.relectures[0]),
        resume: window.ResumeCohorte.resumer(lu.relectures, { grilles: document.bibliotheques && document.bibliotheques.grilles })
    });
}

/** La réunion de ces groupes est-elle possible (D4) ? Rend la raison du refus, ou null. */
function _raisonDuRefus(groupes) {
    if (groupes.length < 2) return null;
    var decrits = groupes.map(function(g) {
        var r = _relire(g, null) || {};
        // Un groupe qui ne se relit pas garde sa fiche de groupe : son cours et sa pratique (absente) se comparent quand même.
        return { groupe: r.groupe || { coursId: '?' + g.cle }, pratique: r.pratique || null };
    });
    return window.ResumeCohorte.reunionPossible(decrits).raison;
}

/* ════════════════════════════════════════════════════════
   LE RENDU
   ════════════════════════════════════════════════════════ */

function _pourcent(n, total) {
    if (!total) return '';
    return String(Math.round((n / total) * 100)) + '\u00a0%';
}

function _note(n) {
    return (typeof window.formaterNoteNombre === 'function') ? window.formaterNoteNombre(n) : String(n);
}

/** La part de la cohorte dans chaque état : une ligne par état, la part puis le compte. */
function _partsHtml(comptes, total) {
    if (!total) return '<span class="comparateur-vide">Aucune donnée</span>';
    return '<ul class="comptri-parts">' + window.ResumeCohorte.ETATS.map(function(etat) {
        var n = comptes[etat] || 0;
        return '<li class="comptri-part' + (n === 0 ? ' comptri-part--nulle' : '') + '" data-etat="' + etat + '">'
            + '<span>' + MOTS_ETATS[etat] + '</span>'
            + '<span class="comptri-part-valeur">' + _pourcent(n, total) + ' <span class="comptri-part-compte">(' + n + ')</span></span></li>';
    }).join('') + '</ul>';
}

function _optionsDesSources(col) {
    var h = '<option value=""' + (col.source ? '' : ' selected') + '>Choisir un trimestre</option>';
    _listeDesSources().forEach(function(s) {
        var nom = (s.type === 'fichier') ? 'Fichier : ' + s.nom : s.nom;
        h += '<option value="' + _esc(s.cle) + '"' + (s.cle === col.source ? ' selected' : '') + '>' + _esc(nom) + '</option>';
    });
    return h;
}

function _menuDeSource(col, attributs, libelle) {
    return '<select class="comparateur-select comptri-source" ' + attributs + ' aria-label="' + libelle + '">' + _optionsDesSources(col) + '</select>';
}

function _boutonRetirer(i) {
    if (_colonnes.length < 2) return '';
    return '<button type="button" class="btn btn-tres-compact btn-secondaire comptri-retirer" data-ct-action="retirer" data-ct-col="' + i + '">Retirer la colonne</button>';
}

function _enteteDeColonne(col, i) {
    return _menuDeSource(col, 'data-ct-source="' + i + '"', 'Trimestre de la colonne ' + (i + 1)) + _boutonRetirer(i);
}

function _celluleDesGroupes(col, i, calcul) {
    if (calcul.etat === 'vide') return '<span class="comparateur-vide">—</span>';
    if (calcul.etat === 'lecture') return '<span class="comparateur-vide" role="status">Lecture du trimestre…</span>';
    if (calcul.etat === 'erreur') return '<span class="comparateur-vide">Ce trimestre ne se lit pas.</span>';
    var source = _sources[col.source];
    if (source.groupes.length === 0) return '<span class="comparateur-vide">Aucun groupe avec des élèves.</span>';
    var h = '<div class="comptri-groupes">';
    source.groupes.forEach(function(g) {
        var coche = col.groupes.indexOf(g.cle) !== -1;
        h += '<label class="comptri-groupe"><input type="checkbox" data-ct-groupe="' + i + '" value="' + _esc(g.cle) + '"' + (coche ? ' checked' : '') + '> '
            + _esc(g.titre) + '</label>';
    });
    h += '</div>';
    if (col.refus) h += '<p class="comptri-refus" role="alert">' + _esc(MOTS_REFUS[col.refus] || MOTS_REFUS['pratiques-differentes']) + '</p>';
    if (calcul.etat === 'sans-groupe') h += '<p class="comparateur-vide">Coche au moins un groupe.</p>';
    return h;
}

function _motifDe(calcul) { return _esc(MOTS_MOTIFS[calcul.motif] || MOT_ECHEC); }

function _celluleDeLaPratique(calcul) {
    if (calcul.etat === 'echec') return '<span class="comptri-motif">' + _motifDe(calcul) + '</span>';
    if (calcul.etat !== 'pret') return '<span class="comparateur-vide">—</span>';
    return '<span class="comptri-pratique">' + _esc(calcul.pratique.nom || 'Pratique sans nom') + '</span>';
}

function _seuilsHtml(seuils) {
    if (!seuils) return '<p class="comptri-seuils comptri-seuils--absents">Cette échelle ne porte pas de seuils : la note reste sans repère.</p>';
    var dire = function(s) { return s ? _esc(s.nom) + (s.min === null ? '' : ' (' + _esc(_note(s.min)) + ')') : 'aucun'; };
    return '<p class="comptri-seuils">Seuil minimal de réussite : ' + dire(seuils.suffisance) + '<br>Seuil de maîtrise : ' + dire(seuils.maitrise) + '</p>';
}

/** D9. Sous une échelle sans seuils : ceux qui ont été posés et leur marque, ou le chemin vers l'étape où ils se posent. */
function _seuilsPosesHtml(i, calcul) {
    if (!calcul.seuilsPoses || !calcul.seuils) return _seuilsHtml(null) + window.ComparaisonParcours.boutonDesSeuils();
    return _seuilsHtml(calcul.seuils)
        + '<p class="comptri-apres-coup">Seuils posés ici. ' + _esc(_apresCoup(calcul.seuilsPoses.date)) + ' Le trimestre n’est pas modifié.</p>'
        + '<button type="button" class="btn btn-tres-compact btn-secondaire" data-ct-action="retirer-seuils" data-ct-col="' + i + '">Retirer ces seuils</button>';
}

function _celluleDeLEchelle(i, calcul) {
    if (calcul.etat !== 'pret') return '<span class="comparateur-vide">—</span>';
    if (calcul.echelles.length === 0) return '<span class="comparateur-vide">Aucune échelle dans ce trimestre.</span>';
    var h = '<select class="comparateur-select comptri-echelle" data-ct-echelle="' + i + '" aria-label="Échelle qui situe la note, colonne ' + (i + 1) + '">';
    if (!calcul.echelleId) h += '<option value="" selected>Choisir une échelle</option>';
    calcul.echelles.forEach(function(e) {
        h += '<option value="' + _esc(e.id) + '"' + (String(e.id) === String(calcul.echelleId) ? ' selected' : '') + '>' + _esc(e.nom || e.id) + '</option>';
    });
    h += '</select>';
    if (!calcul.echelleId) return h + '<p class="comptri-seuils comptri-seuils--absents">Sans repère tant qu’aucune échelle n’est choisie.</p>';
    if (calcul.dateDuChoix) h += '<p class="comptri-apres-coup">Échelle choisie par toi. ' + _esc(_apresCoup(calcul.dateDuChoix)) + '</p>';
    if (calcul.seuilsPoses || !calcul.seuils) return h + _seuilsPosesHtml(i, calcul);
    return h + _seuilsHtml(calcul.seuils);
}

/** D12. Sous une ligne « Non couvert par l'application » : la courte note libre de l'enseignant·e, par trimestre. */
function _noteLibreHtml(i, axe, calcul) {
    var gardee = _lesAjouts().notes[window.ComparaisonAjouts.cleDeNote(calcul.cle, axe)];
    return '<label class="comptri-note"><span class="comptri-note-libelle">Ta note</span>'
        + '<input type="text" class="comptri-note-champ" maxlength="' + window.ComparaisonAjouts.NOTE_MAX + '" data-ct-note="' + i + '" data-ct-axe="' + _esc(axe) + '"'
        + ' value="' + _esc(gardee ? gardee.texte : '') + '"></label>'
        + '<span class="comptri-apres-coup" data-ct-marque-note>' + (gardee ? _esc(_apresCoup(gardee.date)) : '') + '</span>';
}

function _ligne(libelle, cellules, classe) {
    var h = '<tr class="' + (classe || 'comptri-ligne') + '"><th scope="row" class="comparateur-col-profil comptri-libelle">' + libelle + '</th>';
    cellules.forEach(function(c) { h += '<td class="comptri-cellule">' + c + '</td>'; });
    return h + '</tr>';
}

function _tete(libelle, nbCol, classe) {
    return '<tr class="' + classe + '"><th scope="colgroup" colspan="' + (nbCol + 1) + '"><span class="comptri-tete-texte">' + libelle + '</span></th></tr>';
}

/** SECTION 1 : la fiche des six paramètres, remplie depuis la pratique réelle de chaque colonne (D1, D8). */
function _lignesDeLaFiche(calculs) {
    var extraits = calculs.map(function(c) {
        var parAxe = {};
        if (c.etat === 'pret') _liste(c.pratique.construction).forEach(function(a) { parAxe[a.axe] = a; });
        return parAxe;
    });
    var groupes = (typeof window._comparateurGroupesConstruction === 'function') ? window._comparateurGroupesConstruction(extraits) : [];
    var h = _tete('Construction de la note', calculs.length, 'comparateur-section-tete');
    if (groupes.length === 0) return h + _ligne('', calculs.map(function() { return '<span class="comparateur-vide">—</span>'; }));
    groupes.forEach(function(groupe) {
        h += _tete(_esc(groupe.libelle), calculs.length, 'comparateur-parametre-tete');
        groupe.axes.forEach(function(ax) {
            h += _ligne(_esc(ax.libelle), extraits.map(function(parAxe, i) {
                var a = parAxe[ax.axe];
                if (calculs[i].etat !== 'pret') return '<span class="comparateur-vide">—</span>';
                if (!a) return '<span class="comparateur-vide">s.o.</span>';
                return _esc(a.valeur) + (String(a.valeur) === NON_COUVERT ? _noteLibreHtml(i, ax.axe, calculs[i]) : '');
            }), 'comparateur-ligne-constr');
        });
    });
    return h;
}

/** Les paires confirmées qui tiennent cette ligne : `[{ cle, date }]` (D10). */
function _pairesDeLaLigne(ligne, colonnes) {
    var paires = _lesAjouts().paires;
    var trouvees = [];
    ligne.cellules.forEach(function(a, i) {
        ligne.cellules.forEach(function(b, j) {
            if (!a || !b || j <= i) return;
            var cleDeLaPaire = window.ResumeCohorte.clePaire(colonnes[i].cle + '|' + a.id, colonnes[j].cle + '|' + b.id);
            if (paires[cleDeLaPaire]) trouvees.push({ cle: cleDeLaPaire, date: paires[cleDeLaPaire].date });
        });
    });
    return trouvees;
}

function _marqueDeLaLigne(ligne, colonnes) {
    var paires = _pairesDeLaLigne(ligne, colonnes);
    if (paires.length === 0) return '';
    return '<span class="comptri-apres-coup">Alignement confirmé par toi. ' + _esc(_apresCoup(paires[0].date)) + '</span>'
        + '<button type="button" class="btn btn-tres-compact btn-secondaire" data-ct-action="defaire-paire" data-ct-paires="' + _esc(JSON.stringify(paires.map(function(p) { return p.cle; }))) + '">Défaire</button>';
}

function _celluleDesEleves(calcul) {
    if (calcul.etat !== 'pret') return '<span class="comparateur-vide">—</span>';
    var n = calcul.resume.eleves;
    return '<span class="comptri-nombre">' + n + '</span> ' + (n > 1 ? 'élèves' : 'élève');
}

/** Ce que l'alignement lit : une entrée par colonne, vide tant que la colonne n'est pas prête. */
function _colonnesAAligner(calculs) {
    return calculs.map(function(c, i) {
        var pret = c.etat === 'pret';
        return { cle: pret ? c.cle : 'vide-' + i, objets: pret ? c.resume.objets : [] };
    });
}

/** SECTION 2 : le résumé de la cohorte, dans l'ordre de D5. */
function _lignesDuResume(calculs) {
    var nb = calculs.length;
    var prets = calculs.map(function(c) { return c.etat === 'pret'; });
    var tiret = '<span class="comparateur-vide">—</span>';
    var h = _tete('Résumé de la cohorte', nb, 'comparateur-section-tete');
    h += _ligne('Cohorte', calculs.map(_celluleDesEleves));

    // Étage 1 : l'état des objets suivis.
    h += _tete('État des objets suivis', nb, 'comparateur-parametre-tete');
    var colonnes = _colonnesAAligner(calculs);
    var alignement = window.ResumeCohorte.aligner(colonnes, _lesAjouts().paires);
    if (alignement.lignes.length === 0) h += _ligne('', calculs.map(function() { return tiret; }));
    alignement.lignes.forEach(function(l) {
        h += _ligne(_esc(l.nom) + _marqueDeLaLigne(l, colonnes), l.cellules.map(function(objet, i) {
            if (!prets[i]) return tiret;
            if (!objet) return '<span class="comparateur-vide">Sans vis-à-vis</span>';
            return _partsHtml(objet.comptes, calculs[i].resume.eleves) + window.ComparaisonParcours.raisonsHtml(objet.raisons);
        }), 'comptri-ligne comptri-ligne-objet');
    });

    // Étage 2 : les zones des seuils.
    h += _tete('Zones des seuils', nb, 'comparateur-parametre-tete');
    h += _ligne('Note du cours devant les deux seuils', calculs.map(function(c, i) {
        if (!prets[i]) return tiret;
        return _partsHtml(c.resume.zones.comptes, c.resume.notes.constructibles);
    }), 'comptri-ligne comptri-ligne-zones');

    // Étage 3 : les notes, en dernier.
    h += _tete('Notes <span class="comptri-reserve">le moins comparable</span>', nb, 'comparateur-parametre-tete');
    h += _ligne('Médiane', calculs.map(function(c, i) {
        if (!prets[i]) return tiret;
        return c.resume.notes.mediane === null ? tiret : '<span class="comparateur-note">' + _esc(_note(c.resume.notes.mediane)) + '</span>';
    }), 'comptri-ligne comptri-ligne-mediane');
    h += _ligne('Étendue', calculs.map(function(c, i) {
        if (!prets[i] || c.resume.notes.min === null) return tiret;
        return _esc(_note(c.resume.notes.min)) + ' à ' + _esc(_note(c.resume.notes.max));
    }), 'comptri-ligne comptri-ligne-etendue');
    h += _ligne('Note non constructible', calculs.map(function(c, i) {
        if (!prets[i]) return tiret;
        var n = c.resume.notes.nonConstructibles;
        var compte = n === 0 ? '0' : n + ' <span class="comptri-part-compte">(à part : ce n’est pas un zéro)</span>';
        var sansJugements = _liste(c.resume.champsEcartesLus).indexOf(CHAMP_DU_JUGEMENT_SANS_GRILLE) !== -1;
        return compte + (sansJugements ? '<p class="comptri-motif comptri-fichier-d-avant">' + _esc(MOT_FICHIER_SANS_JUGEMENTS) + '</p>' : '');
    }), 'comptri-ligne comptri-ligne-nonconstr');
    return h;
}

function _avisDEcart(calculs) {
    var seuils = calculs.map(function(c) { return c.etat === 'pret' ? c.seuils : null; });
    if (!window.ResumeCohorte.ecartDeSeuils(seuils)) return '';
    return '<p class="comptri-ecart" role="note"><strong>Écart de seuils.</strong> Les colonnes ne situent pas leurs notes devant les mêmes seuils : les zones ne se comparent pas directement.</p>';
}

function _tableau(calculs) {
    var nb = calculs.length;
    var h = '<table class="comparateur-matrice-table comptri-table" data-colonnes="' + nb + '"><thead><tr>'
        + '<th scope="col" class="comparateur-col-profil comptri-libelle">Trimestre</th>';
    _colonnes.forEach(function(col, i) { h += '<th scope="col" class="comptri-col">' + _enteteDeColonne(col, i) + '</th>'; });
    h += '</tr></thead><tbody>';
    h += _ligne('Groupes', _colonnes.map(function(col, i) { return _celluleDesGroupes(col, i, calculs[i]); }), 'comptri-ligne comptri-ligne-groupes');
    h += _ligne('Pratique', calculs.map(_celluleDeLaPratique), 'comptri-ligne comptri-ligne-pratique');
    h += _ligne('Échelle qui situe la note', calculs.map(function(c, i) { return _celluleDeLEchelle(i, c); }), 'comptri-ligne comptri-ligne-echelle');
    h += _lignesDeLaFiche(calculs);
    h += _lignesDuResume(calculs);
    return h + '</tbody></table>';
}

function _boutonsDesColonnes() {
    return (_colonnes.length < MAX_COLONNES ? '<button type="button" class="btn btn-secondaire comptri-geste" data-ct-action="ajouter">Ajouter une colonne</button>' : '')
        + '<button type="button" class="btn btn-secondaire comptri-geste" data-ct-action="charger">Charger un fichier anonymisé</button>';
}

/** Le graphique (js/comparateur-graphique.js) : les colonnes prêtes et les lignes mêmes du tableau. */
function _graphiqueHtml(calculs) {
    var prets = calculs.map(function(c, i) { return i; }).filter(function(i) { return calculs[i].etat === 'pret'; });
    var lignes = window.ResumeCohorte.aligner(_colonnesAAligner(calculs), _lesAjouts().paires).lignes;
    return window.ComparaisonGraphique.html(prets.map(function(i) {
        return { titre: _titreDeColonne(_colonnes[i]), teinte: _colonnes[i].teinte, resume: calculs[i].resume };
    }), lignes.map(function(l) { return { nom: l.nom, cellules: prets.map(function(i) { return l.cellules[i]; }) }; }));
}

function _tableauHtml() {
    return '<div class="comptri-actions comptri-actions--haut">' + window.ComparaisonParcours.boutonPreparer() + '</div>' + _avisDEcart(_calculs)
        + _graphiqueHtml(_calculs)
        + '<div class="comptri-defilement" tabindex="0" role="region" aria-label="Groupes comparés">' + _tableau(_calculs) + '</div>'
        + '<div class="comptri-actions">' + _boutonsDesColonnes() + '</div>';
}

/** Ce qui retrouve un contrôle après un nouveau dessin : ses attributs `data-ct-*` et, pour une case, sa valeur. */
function _reperesDuFocus(element) {
    var reperes = Array.prototype.filter.call(element.attributes, function(a) { return a.name.indexOf('data-ct-') === 0; })
        .map(function(a) { return '[' + a.name + '="' + window.CSS.escape(a.value) + '"]'; });
    if (reperes.length === 0) return null;
    return reperes.join('') + (element.type === 'checkbox' ? '[value="' + window.CSS.escape(element.value) + '"]' : '');
}

/** La couleur du graphique suit la colonne, pas son rang : chacune prend la première teinte libre et la garde. */
function _donnerLesTeintes() {
    _colonnes.forEach(function(col) {
        for (var t = 1; !col.teinte && t <= MAX_COLONNES; t++) {
            if (!_colonnes.some(function(c) { return c.teinte === t; })) col.teinte = t;
        }
    });
}

function _calculer() {
    _ajouts = null;   // relu de la clé gardée
    _donnerLesTeintes();
    _calculs = _colonnes.map(_calculerLaColonne);
}

function _dessiner() {
    if (!_hote) return;
    var corps = _hote.querySelector('#comptri-corps');
    if (!corps) return;
    _calculer();
    var defilement = corps.querySelector('.comptri-defilement');
    var gauche = defilement ? defilement.scrollLeft : 0;
    var focus = corps.contains(document.activeElement) ? _reperesDuFocus(document.activeElement) : null;
    window.ComparaisonParcours.dessinerLaChaine(_hote.querySelector('#comptri-etapes'));
    corps.innerHTML = window.ComparaisonParcours.enTableau() ? _tableauHtml() : window.ComparaisonParcours.corps();   // security-ok: chaque rendu échappe ses données (_esc)
    var neuf = corps.querySelector('.comptri-defilement');
    if (neuf) neuf.scrollLeft = gauche;
    var retrouve = focus ? corps.querySelector(focus) : null;
    if (retrouve) retrouve.focus({ preventScroll: true });
    _garderLesColonnes();
}

/* ════════════════════════════════════════════════════════
   LES GESTES (état de la visite seulement)
   ════════════════════════════════════════════════════════ */

async function _choisirLaSource(i, cleSource) {
    var col = _colonnes[i];
    col.source = cleSource; col.groupes = []; col.echelleId = null; col.refus = null;
    if (!cleSource) { _dessiner(); return; }
    var dejaLue = !!_sources[cleSource] && _sources[cleSource].etat !== 'lecture';
    if (!dejaLue) _dessiner();   // « Lecture du trimestre… »
    var source = await _chargerSource(cleSource);
    // Le premier groupe est coché d'office, si la colonne n'a pas changé de trimestre entre-temps.
    if (col.source === cleSource && col.groupes.length === 0 && source.groupes.length > 0) col.groupes = [source.groupes[0].cle];
    if (window.ComparaisonParcours.enTableau()) _ranger();   // dans le parcours, l'ordre se fait en quittant l'étape
    _dessiner();
}

function _cocherUnGroupe(i, cleGroupe, coche) {
    var col = _colonnes[i];
    var source = _sources[col.source];
    if (!source) return;
    col.refus = null;
    if (!coche) {
        col.groupes = col.groupes.filter(function(k) { return k !== cleGroupe; });
    } else if (col.groupes.indexOf(cleGroupe) === -1) {
        var voulus = source.groupes.filter(function(g) { return g.cle === cleGroupe || col.groupes.indexOf(g.cle) !== -1; });
        var raison = _raisonDuRefus(voulus);
        if (raison) col.refus = raison;   // D4 : la réunion est refusée, la colonne garde ses groupes
        else col.groupes = voulus.map(function(g) { return g.cle; });
    }
    col.echelleId = null;   // l'échelle se rechoisit devant les groupes de la colonne
    _dessiner();
}

function _colonneNeuve(depart) {
    var d = depart || {};
    return { source: d.source || '', groupes: d.groupes || [], echelleId: null, refus: null };
}

/** Le trimestre d'une colonne, comme le registre le décrit ; pour un fichier, celui que son groupe nomme. */
function _trimestreDeLaColonne(col) {
    if (col.source.indexOf('trimestre:') === 0) {
        var id = col.source.substring('trimestre:'.length);
        return _trimestresPresents().filter(function(t) { return String(t.id) === id; })[0] || { id: id };
    }
    var g = _groupesChoisis(col)[0];
    var fiche = g ? (g.document.groupes || {})[g.dossier] : null;
    return { id: (fiche && fiche.trimestre) || '' };
}

/** De la plus ancienne à la plus récente (`trierTrimestresChronologique`) ; un trimestre qui ne se lit pas, puis une colonne vide, à la fin. */
function _ranger() {
    var fiches = _colonnes.filter(function(c) { return c.source; }).map(function(col) {
        var t = _trimestreDeLaColonne(col);
        return { id: t.id, annee: t.annee, session: t.session, col: col };
    });
    _colonnes = window.trierTrimestresChronologique(fiches).map(function(f) { return f.col; }).concat(_colonnes.filter(function(c) { return !c.source; }));
}

/** En quittant l'étape « Groupes » : les colonnes sans groupe s'en vont (s'il en reste une) et les autres se rangent. */
function _preparerLesColonnes() {
    var remplies = _colonnes.filter(function(c) { return c.groupes.length > 0; });
    if (remplies.length > 0) _colonnes = remplies;
    _ranger();
    _calculer();
}

function _nomDuTrimestre(col) {
    if (col.source.indexOf('trimestre:') === 0) {
        var t = _trimestreDeLaColonne(col);
        return t.nom || String(t.id);
    }
    var nom = window.PreparationComparaison.nomDuTrimestre(_trimestreDeLaColonne(col).id);
    if (nom) return nom + ' (fichier)';
    var f = _fichiers.filter(function(x) { return x.cle === col.source; })[0];
    return f ? f.nom : 'Fichier';
}

function _titreDesGroupes(col) { return _groupesChoisis(col).map(function(g) { return g.titre; }).join(' et '); }
function _titreDeColonne(col) { return _titreDesGroupes(col) + ', ' + _nomDuTrimestre(col); }

/** Pose ces colonnes et lit leurs trimestres ; rend la liste posée, que l'appelant peut reconnaître après une lecture. */
function _poserLesColonnes(liste) {
    _colonnes = liste.map(_colonneNeuve);
    _dessiner();
    return _colonnes;
}

/** Le titre de ce qui vient de s'ouvrir reçoit le focus, pour le clavier et le lecteur d'écran. */
function _montrerLeTitre() {
    var titre = _hote.querySelector('.comptri-etape-titre') || _hote.querySelector('#comptri-titre');
    if (!titre) return;
    titre.focus({ preventScroll: true });
    _hote.scrollIntoView({ block: 'start' });
}

function _ajouterUneColonne() {
    if (_colonnes.length >= MAX_COLONNES) return;
    _colonnes.push(_colonneNeuve(window.ComparaisonParcours.enTableau() ? null : window.ComparaisonParcours.colonneAAjouter()));
    _dessiner();
}

function _retirerUneColonne(i) {
    if (_colonnes.length <= 1) return;
    _colonnes.splice(i, 1);
    _dessiner();
}

function _dire(type, titre, texte) {
    var n = window.notifications;
    if (n && typeof n[type] === 'function') n[type](titre, texte);
}

/** Charge un fichier anonymisé dans la mémoire de la visite. Un codex data qui n'est pas anonymisé est refusé. */
async function _recevoirUnFichier(fichier) {
    try {
        var document = await window.CodexData.chargerDepuisFichier(fichier);
        if (!(document && document.metadata && document.metadata.anonymise === true)) {
            _dire('erreur', 'Fichier refusé', 'Ce codex data n’est pas anonymisé : il ne peut pas servir à la comparaison.');
            return;
        }
        var integrite = await window.CodexData.verifierIntegrite(document);
        if (!integrite.valide) {
            _dire('erreur', 'Fichier refusé', 'Le sceau de ce fichier ne se vérifie pas : il a pu être modifié depuis qu’il a été fait.');
            return;
        }
        var cleFichier = 'fichier:' + integrite.hashAttendu;
        if (!_fichiers.some(function(f) { return f.cle === cleFichier; })) _fichiers.push({ cle: cleFichier, nom: String(fichier.name || 'fichier anonymisé'), document: document });
        _dire('succes', 'Fichier chargé', 'Il s’ajoute au menu des trimestres.');
        _dessiner();
    } catch (e) {
        console.error('[comparateur-trimestres] Chargement du fichier impossible', e);
        _dire('erreur', 'Chargement impossible', 'Ce fichier ne se lit pas comme un codex data.');
    }
}

function _demanderUnFichier() {
    var entree = document.createElement('input');
    entree.type = 'file';
    entree.accept = '.json,application/json';
    entree.addEventListener('change', function() {
        if (entree.files && entree.files[0]) _recevoirUnFichier(entree.files[0]);
    });
    entree.click();
}

/** Garde ou retire un ajout ; une écriture refusée se dit, et l'écran revient à ce qui est gardé. */
function _ajouter(famille, cleEntree, valeur) {
    var ok = (valeur === null) ? window.ComparaisonAjouts.oublier(famille, cleEntree) : window.ComparaisonAjouts.garder(famille, cleEntree, valeur);
    _ajouts = null;
    if (!ok) _dire('erreur', 'Non gardé', MOT_NON_GARDE);
    return ok;
}

function _choisirLEchelle(i, echelleId) {
    var col = _colonnes[i];
    col.echelleId = echelleId || null;
    if (col.echelleId && col.groupes.length > 0) _ajouter('echelles', window.ComparaisonAjouts.cleDEchelle(col.groupes), { echelleId: col.echelleId });
    _dessiner();
}

function _retirerLesSeuils(i) {
    var calcul = _calculs[i] || {};
    if (!calcul.echelleId) return;
    _ajouter('seuils', window.ComparaisonAjouts.cleDeSeuils(_colonnes[i].source, calcul.echelleId), null);
    _dessiner();
}

/** D12. La note s'écrit sans redessiner le tableau : seule sa marque change, pour ne pas voler le geste suivant. */
function _ecrireUneNote(champ) {
    var calcul = _calculs[parseInt(champ.getAttribute('data-ct-note'), 10)] || {};
    if (!calcul.cle) return;
    var texte = window.ComparaisonAjouts.texteDeNote(champ.value);
    var cleDeLaNote = window.ComparaisonAjouts.cleDeNote(calcul.cle, champ.getAttribute('data-ct-axe'));
    var ok = _ajouter('notes', cleDeLaNote, texte ? { texte: texte } : null);
    var marque = champ.closest('td') ? champ.closest('td').querySelector('[data-ct-marque-note]') : null;
    var gardee = _lesAjouts().notes[cleDeLaNote];
    if (marque) marque.textContent = (ok && gardee) ? _apresCoup(gardee.date) : '';
}

function _defaireDesPaires(texte) {
    var cles = [];
    try { cles = JSON.parse(texte || '[]'); } catch (e) { cles = []; }
    _liste(cles).forEach(function(k) { _ajouter('paires', k, null); });
    _dessiner();
}

function _auChangement(e) {
    var t = e.target;
    if (!t || !t.getAttribute) return;
    if (t.hasAttribute('data-ct-source')) { _choisirLaSource(parseInt(t.getAttribute('data-ct-source'), 10), t.value); return; }
    if (t.hasAttribute('data-ct-groupe')) { _cocherUnGroupe(parseInt(t.getAttribute('data-ct-groupe'), 10), t.value, t.checked); return; }
    if (t.hasAttribute('data-ct-echelle')) { _choisirLEchelle(parseInt(t.getAttribute('data-ct-echelle'), 10), t.value); return; }
    if (t.hasAttribute('data-ct-note')) { _ecrireUneNote(t); return; }
    window.ComparaisonParcours.changer(t);
}

function _auClic(e) {
    var b = e.target.closest ? e.target.closest('[data-ct-action]') : null;
    if (!b || b.disabled) return;
    var action = b.getAttribute('data-ct-action');
    if (action === 'ajouter') _ajouterUneColonne();
    else if (action === 'retirer') _retirerUneColonne(parseInt(b.getAttribute('data-ct-col'), 10));
    else if (action === 'charger') _demanderUnFichier();
    else _auClicDUnAjout(action, b);
}

function _auClicDUnAjout(action, b) {
    if (action === 'retirer-seuils') _retirerLesSeuils(parseInt(b.getAttribute('data-ct-col'), 10));
    else if (action === 'defaire-paire') _defaireDesPaires(b.getAttribute('data-ct-paires'));
    else if (window.ComparaisonGraphique.agir(action, b)) _dessiner();
    else window.ComparaisonParcours.agir(action, b);
}

/* ════════════════════════════════════════════════════════
   L'ENTRÉE
   ════════════════════════════════════════════════════════ */

function _modulesPresents() {
    return ['RelectureCohorte', 'ResumeCohorte', 'ComparaisonAjouts', 'CodexDataAnonyme', 'Reserve', 'PreparationComparaison', 'ComparaisonParcours', 'GraphiquePolaire', 'ComparaisonGraphique', 'ChaineEtapes', 'EnsemblesCibles']
        .every(function(n) { return !!window[n]; });
}

/** Ce que le parcours lit et fait ici (js/comparateur-parcours.js). */
var _HOTE = {
    colonnes: function() { return _colonnes; },
    calculs: function() { return _calculs; },
    ajouts: _lesAjouts,
    ajouter: _ajouter,
    apresCoup: _apresCoup,
    nombre: _note,
    motifDe: _motifDe,
    groupesChoisis: _groupesChoisis,
    groupesDe: function(cleSource) { return _sources[cleSource] ? _sources[cleSource].groupes : []; },
    chargerLesGroupes: async function(cleSource) { return (await _chargerSource(cleSource)).groupes; },
    colonnesAAligner: function() { return _colonnesAAligner(_calculs); },
    nomDuTrimestre: _nomDuTrimestre,
    titreDesGroupes: _titreDesGroupes,
    titreDeColonne: _titreDeColonne,
    menuDeSource: _menuDeSource,
    boutonRetirer: _boutonRetirer,
    enteteDeColonne: _enteteDeColonne,
    celluleDesGroupes: _celluleDesGroupes,
    boutonsDesColonnes: _boutonsDesColonnes,
    poserLesColonnes: _poserLesColonnes,
    preparerLesColonnes: _preparerLesColonnes,
    redessiner: _dessiner,
    montrerLeTitre: _montrerLeTitre
};

/* ── Les groupes comparés en dernier (29 déc. 2026) ────────── */

/** Où ils se gardent : la démo a les siens, pour ne pas remplacer ceux des vrais trimestres. */
function _lieuDesColonnes() { return _trimestreOuvert() === 'demo' ? 'demo' : 'choix'; }
function _trimestreOuvert() { return (typeof window.obtenirTrimestreId === 'function') ? window.obtenirTrimestreId() : ''; }

/** Une fois l'étape « Groupes » quittée, les colonnes remplies sont gardées ; rien ne s'écrit si rien n'a changé. */
function _garderLesColonnes() {
    var parcours = window.ComparaisonParcours.etat();
    if (parcours.etape === 'groupes' || _calculs.some(function(c) { return c.etat === 'lecture'; })) return;
    var liste = _colonnes.filter(function(c) { return c.groupes.length > 0; }).map(function(c) { return { source: c.source, groupes: c.groupes }; });
    if (liste.length === 0) return;
    var garde = _lesAjouts().colonnes[_lieu] || {};
    if (garde.facon === parcours.facon && JSON.stringify(garde.liste) === JSON.stringify(liste)) return;
    window.ComparaisonAjouts.garder('colonnes', _lieu, { facon: parcours.facon, liste: liste });
    _ajouts = null;
}

/** Les colonnes gardées dont la source est encore là. Un trimestre supprimé ou un fichier non chargé est laissé de côté. */
function _colonnesGardees() {
    var garde = _lesAjouts().colonnes[_lieu] || {};
    var presentes = _listeDesSources().map(function(s) { return s.cle; });
    var liste = _liste(garde.liste).filter(function(c) { return c && presentes.indexOf(c.source) !== -1; }).slice(0, MAX_COLONNES);
    if (liste.length > 0) window.ComparaisonParcours.reprendreLaFacon(garde.facon);
    return liste.map(function(c) { return _colonneNeuve({ source: c.source, groupes: _liste(c.groupes).map(String) }); });
}

/** Une source relue peut avoir perdu un groupe, ou ne plus permettre leur réunion : la colonne s'y accorde. */
function _accorderAuxGroupes(col) {
    var groupes = _groupesChoisis(col);
    if (_raisonDuRefus(groupes)) groupes = groupes.slice(0, 1);
    col.groupes = groupes.map(function(g) { return g.cle; });
}

/** À l'ouverture : les groupes de la dernière visite ; sinon le trimestre ouvert, puis une colonne à choisir. */
function _colonnesDeDepart() {
    var gardees = _colonnesGardees();
    if (gardees.length > 0) return gardees;
    var actif = _trimestreOuvert();
    return [
        Object.assign(_colonneNeuve(), { _depart: actif ? 'trimestre:' + actif : '' }),
        _colonneNeuve()
    ];
}

function rendre(hote) {
    if (!hote) return;
    _hote = hote;
    // Entrée fraîche : les trimestres sont relus (ils ont pu changer), les fichiers chargés restent.
    _sources = {}; _relectures = {}; _calculs = [];
    hote.innerHTML =
        '<div class="comparateur-contenu carte" role="region" aria-labelledby="comptri-titre">' +
            '<div class="comparateur-header"><div>' +
                '<h2 class="comparateur-titre titre-page-controles" id="comptri-titre" tabindex="-1"><span class="titre-page-texte-masque">Comparaison des groupes</span></h2>' +
            '</div></div>' +
            '<div class="comparateur-corps">' +
                '<p class="comparateur-finalite">' + _esc(PHRASE_LIMITE) + '</p>' +
                '<div class="comparateur-note-dev" role="note"><strong>' + _esc(NOTE_DEV_TITRE) + '</strong> ' + _esc(NOTE_DEV_TEXTE) + '</div>' +
                (_modulesPresents() ? '<div id="comptri-etapes"></div><div id="comptri-corps"></div>' : '<p class="comparateur-vide">La comparaison des groupes n’est pas disponible.</p>') +
            '</div>' +
        '</div>';
    if (!_modulesPresents()) return;
    _ajouts = null;
    if (_colonnes && _lieu !== _lieuDesColonnes()) { _colonnes = null; window.ComparaisonParcours.oublier(); }   // entré dans la démo, ou sorti
    _lieu = _lieuDesColonnes();
    if (!_colonnes) _colonnes = _colonnesDeDepart();
    if (!hote._comptriEcoute) {
        hote._comptriEcoute = true;
        hote.addEventListener('change', _auChangement);
        hote.addEventListener('click', _auClic);
    }
    window.ComparaisonParcours.brancher(_HOTE);
    _dessiner();
    // Les sources des colonnes se relisent ; à la première entrée, la première colonne reçoit le trimestre ouvert.
    _colonnes.forEach(function(col, i) {
        var depart = col._depart;
        delete col._depart;
        if (depart && !col.source) { _choisirLaSource(i, depart); return; }
        if (col.source) _chargerSource(col.source).then(function(source) {
            // Une entrée plus récente a pu tout relire entre-temps : cette lecture-ci ne vaut plus.
            if (_sources[col.source] === source && source.etat === 'pret') _accorderAuxGroupes(col);
            _dessiner();
        });
    });
}

window.ComparateurTrimestres = {
    MAX_COLONNES: MAX_COLONNES,
    rendre: rendre,
    _etat: function() { return { colonnes: JSON.parse(JSON.stringify(_colonnes || [])), calculs: _calculs, parcours: window.ComparaisonParcours.etat(), fichiers: _fichiers.map(function(f) { return f.cle; }) }; },
    _recevoirUnFichier: _recevoirUnFichier,
    _oublier: function() { _colonnes = null; _fichiers = []; _sources = {}; _relectures = {}; window.ComparaisonParcours.oublier(); window.ComparaisonGraphique.oublier(); }
};

})();
