/* ============================================================
   COMPARAISON « DES TRIMESTRES » — second mode de Labo › Comparaison (28 déc. 2026)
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

   LE PARCOURS ASSISTÉ (29 déc. 2026, consigne CONSIGNE-2026-12-29-comparaison-parcours-assiste.md). Quatre étapes, sous
   la frise commune (`ChaineEtapes`) ; `ComparaisonParcours` les décrit et rend les trois premières, ce module tient
   l'état et les gestes. L'étape 4 est le tableau, qui garde ses propres réglages. Les colonnes se rangent d'office de la
   plus ancienne à la plus récente (`_ranger`), tant que l'enseignant·e n'a pas changé l'ordre.

   API (window.ComparateurTrimestres)
     rendre(hote)   ← appelée par comparateur-pratiques.js quand le mode « Des trimestres » est choisi
     _etat()        ← pour les bancs : les colonnes et ce qu'elles ont calculé
   ============================================================ */

(function() {
'use strict';

var MAX_COLONNES = 4;
var PSEUDONYME = '[enseignant\u00b7e]';   // celui du portrait de fin de trimestre : rien n'est signé ici

// La phrase fixe en haut du mode (consigne § 1, point 7).
var PHRASE_LIMITE = 'Cet écran montre un écart entre des trimestres. Il ne mesure pas un effet sur l’apprentissage : ses données viennent de la pratique elle-même, pas d’une mesure extérieure à la note.';
var NOTE_DEV_TITRE = 'En développement';
var NOTE_DEV_TEXTE = 'La comparaison des trimestres est en construction. Lis ses résultats avec prudence, et signale ce qui te paraît faux avec l’icône « Signaler un bug », en haut à droite de l’en-tête.';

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

/* ── État de la visite (mémoire seulement) ─────────────────── */
var _hote = null;
var _colonnes = null;     // [{ source, groupes: [clé], echelleId, refus }]
var _sources = {};        // clé de source → { etat: 'lecture' | 'pret' | 'erreur', groupes: [...] }
var _fichiers = [];       // les fichiers anonymisés chargés pendant la visite : { cle, nom, document }
var _relectures = {};     // mémoire des relectures : clé de groupe + échelle → résultat
var _calculs = [];        // ce que chaque colonne a calculé au dernier rendu (lu par les bancs)
var _etape = 'comparer';      // l'étape ouverte du parcours
var _facon = 'trimestres';    // 'trimestres' ou 'groupes' (des groupes d'un même trimestre, une colonne chacun)
var _ordreManuel = false;     // l'enseignant·e a changé l'ordre des colonnes
var _seuilsDuLot = {};        // seuils en cours de choix, par empreinte d'échelle : { suffisance, maitrise, refus }
var _pairesDecochees = {};    // étape 3 : les paires décochées
var _pairesVues = {};         // étape 3 : les paires laissées de côté par un geste (mémoire de la visite)
var _ajouts = null;       // ce que l'enseignant·e a ajouté (relu de la clé gardée à chaque dessin)

var NON_COUVERT = 'Non couvert par l\'application';   // le mot de ConstructionAttributs pour un paramètre que l'application ne règle pas
var MOT_SEUILS_INVERSES = 'Le seuil de maîtrise ne peut pas être plus bas que le seuil minimal de réussite.';
var MOT_DEUX_NIVEAUX = 'Choisis les deux niveaux avant de poser les seuils.';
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

/** Les évaluations d'un groupe du document. */
function _evaluationsDe(groupe) {
    var fiche = (groupe.document.groupes || {})[groupe.dossier] || {};
    var prefixe = fiche.trimestre ? String(fiche.trimestre) + '_' : '';
    return _liste(fiche[prefixe + 'evaluationsSauvegardees']);
}

/** Les échelles que les évaluations d'un groupe emploient, seuils posés compris. */
function _echellesEmployees(groupe) {
    var document = _documentDe(groupe);
    return window.ResumeCohorte.echellesEmployees(_evaluationsDe(groupe), document.bibliotheques && document.bibliotheques.echelles);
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
            document: session.document, dossier: dossier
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
            document: fichier.document, dossier: dossier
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

/** La seule échelle employée par ces groupes, ou la plus employée si toutes situent la note au même endroit ; null sinon. */
function _echelleSansAmbiguite(groupes) {
    var parId = {};
    groupes.forEach(function(g) {
        _echellesEmployees(g).forEach(function(e) {
            if (!e.id) return;   // une évaluation sans échelle nommée ne désigne rien
            if (!parId[e.id]) parId[e.id] = { id: e.id, echelle: e.echelle, compte: 0 };
            parId[e.id].compte += e.compte;
        });
    });
    var liste = Object.keys(parId).map(function(id) { return parId[id]; }).sort(function(a, b) { return b.compte - a.compte; });
    if (liste.length === 0 || liste.some(function(e) { return !e.echelle || !_echelleDuDocument(groupes[0].document, e.id); })) return null;
    if (liste.length === 1) return liste[0].id;
    var position = function(e) { return JSON.stringify(window.ResumeCohorte.seuilsDeLEchelle(e.echelle)); };
    var memes = window.ResumeCohorte.grouperParEmpreinte(liste).length === 1
        && position(liste[0]) !== 'null' && liste.every(function(e) { return position(e) === position(liste[0]); });
    return memes ? liste[0].id : null;
}

/**
 * D6. L'échelle d'une colonne : celle que l'enseignant·e a choisie dans le menu ; sinon celle que le moteur prend
 * sans désignation (celle de la pratique, ou la seule du fichier) ; sinon la SEULE que les groupes de la colonne
 * ont employée. Sinon aucune : la note reste « sans repère » jusqu'au choix.
 * 29 déc. : plusieurs échelles employées qui ont les mêmes niveaux, les mêmes plages et les mêmes seuils situent la note
 * au même endroit ; la plus employée est prise d'office (`_echelleSansAmbiguite`).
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
    var seule = _echelleSansAmbiguite(groupes);
    if (seule) return { relectures: relire(seule), echelleId: seule, choisiePar: 'office' };
    return { relectures: relectures, echelleId: null, choisiePar: null };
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

/** Les échelles devant lesquelles des cibles sont situées : celle de la pratique « Par standards », pas celle des évaluations. */
function _echellesDesCibles(relectures) {
    var ids = {};
    relectures.forEach(function(r) {
        _liste(r.eleves).forEach(function(e) {
            var lecture = e.objetsSuivis || {};
            if (lecture.mode !== 'cibles') return;
            _liste(lecture.objets).forEach(function(o) { if (o && o.retenu && o.retenu.echelleId) ids[String(o.retenu.echelleId)] = true; });
        });
    });
    return Object.keys(ids);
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
        echellesDesCibles: _echellesDesCibles(lu.relectures),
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

function _enteteDeColonne(col, i) {
    var h = '<select class="comparateur-select comptri-source" data-ct-source="' + i + '" aria-label="Trimestre de la colonne ' + (i + 1) + '">'
        + _optionsDesSources(col) + '</select>';
    if (_colonnes.length > 1) {
        h += '<button type="button" class="btn btn-tres-compact btn-secondaire comptri-retirer" data-ct-action="retirer" data-ct-col="' + i + '">Retirer la colonne</button>';
    }
    return h;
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

function _celluleDeLaPratique(calcul) {
    if (calcul.etat === 'echec') return '<span class="comptri-motif">' + _esc(MOTS_MOTIFS[calcul.motif] || MOT_ECHEC) + '</span>';
    if (calcul.etat !== 'pret') return '<span class="comparateur-vide">—</span>';
    return '<span class="comptri-pratique">' + _esc(calcul.pratique.nom || 'Pratique sans nom') + '</span>';
}

function _seuilsHtml(seuils) {
    if (!seuils) return '<p class="comptri-seuils comptri-seuils--absents">Cette échelle ne porte pas de seuils : la note reste sans repère.</p>';
    var dire = function(s) { return s ? _esc(s.nom) + (s.min === null ? '' : ' (' + _esc(_note(s.min)) + ')') : 'aucun'; };
    return '<p class="comptri-seuils">Seuil minimal de réussite : ' + dire(seuils.suffisance) + '<br>Seuil de maîtrise : ' + dire(seuils.maitrise) + '</p>';
}

function _menuDeSeuil(i, lequel, libelle, calcul, choisi) {
    var h = '<label class="comptri-seuil-pose"><span>' + libelle + '</span> <select class="comparateur-select" data-ct-seuil="' + lequel + '" data-ct-col="' + i + '">'
        + '<option value=""' + (choisi ? '' : ' selected') + '>Choisir un niveau</option>';
    calcul.niveaux.forEach(function(n) {
        h += '<option value="' + _esc(n.code) + '"' + (String(n.code) === String(choisi) ? ' selected' : '') + '>' + _esc(n.nom || n.code) + '</option>';
    });
    return h + '</select></label>';
}

/** D9. Sous une échelle sans seuils : les deux menus qui les posent, ou les seuils déjà posés et leur marque. */
function _seuilsAPoserHtml(i, calcul) {
    if (calcul.seuilsPoses && calcul.seuils) {
        return _seuilsHtml(calcul.seuils)
            + '<p class="comptri-apres-coup">Seuils posés ici. ' + _esc(_apresCoup(calcul.seuilsPoses.date)) + ' Le trimestre n’est pas modifié.</p>'
            + '<button type="button" class="btn btn-tres-compact btn-secondaire" data-ct-action="retirer-seuils" data-ct-col="' + i + '">Retirer ces seuils</button>';
    }
    var enCours = _colonnes[i].seuilsEnCours || {};
    var h = _seuilsHtml(null)
        + '<div class="comptri-seuils-a-poser"><p class="comptri-seuils">Tu peux les poser ici : le trimestre n’est pas modifié.</p>'
        + _menuDeSeuil(i, 'suffisance', 'Seuil minimal de réussite', calcul, enCours.suffisance)
        + _menuDeSeuil(i, 'maitrise', 'Seuil de maîtrise', calcul, enCours.maitrise) + '</div>';
    if (_colonnes[i].seuilsRefus) h += '<p class="comptri-refus" role="alert">' + _esc(_colonnes[i].seuilsRefus) + '</p>';
    return h;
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
    if (calcul.seuilsPoses || !calcul.seuils) return h + _seuilsAPoserHtml(i, calcul);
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

/** D10. Une paire que l'écran PROPOSE par le nom ; elle ne s'aligne que si l'enseignant·e la confirme. */
function _ligneDeProposition(p, nbCol) {
    var texte = 'Même nom, identifiant différent : «\u00a0' + _esc(p.nom) + '\u00a0», colonnes ' + (p.a.col + 1) + ' et ' + (p.b.col + 1) + '.';
    if (p.signaux.description) texte += ' Sa description a changé.';
    if (p.signaux.ponderation) texte += ' Sa pondération a changé.';
    return '<tr class="comptri-ligne-proposition"><td colspan="' + (nbCol + 1) + '"><span class="comptri-proposition-texte">' + texte + '</span> '
        + '<button type="button" class="btn btn-tres-compact btn-secondaire" data-ct-action="confirmer-paire" data-ct-paire="' + _esc(p.cle) + '">Confirmer que c’est le même</button></td></tr>';
}

function _celluleDesEleves(calcul) {
    if (calcul.etat !== 'pret') return '<span class="comparateur-vide">—</span>';
    var n = calcul.resume.eleves;
    return '<span class="comptri-nombre">' + n + '</span> ' + (n > 1 ? 'élèves' : 'élève');
}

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
            return _partsHtml(objet.comptes, calculs[i].resume.eleves) + window.ComparaisonParcours.raisons(objet.raisons, true);
        }), 'comptri-ligne comptri-ligne-objet');
    });

    alignement.propositions.forEach(function(p) { h += _ligneDeProposition(p, nb); });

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
        return n === 0 ? '0' : n + ' <span class="comptri-part-compte">(à part : ce n’est pas un zéro)</span>';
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

/* ════════════════════════════════════════════════════════
   LE PARCOURS ASSISTÉ (29 déc. 2026) : ce que les étapes lisent
   ════════════════════════════════════════════════════════ */

function _nomDeLaSource(cleSource) {
    var s = _listeDesSources().filter(function(x) { return x.cle === cleSource; })[0];
    return s ? s.nom : cleSource;
}

function _titreDeLaColonne(col) {
    return [_nomDeLaSource(col.source)].concat(_groupesChoisis(col).map(function(g) { return g.titre; })).join(', ');
}

/** Les échelles des groupes comparés, une entrée par source et par échelle : employées, plus celle qui situe la note ou les cibles. */
function _echellesDuParcours() {
    var parCle = {};
    var ordre = [];
    var groupesVus = {};
    var entree = function(col, e) {
        var cleEntree = window.ComparaisonAjouts.cleDeSeuils(col.source, e.id);
        if (!parCle[cleEntree]) {
            parCle[cleEntree] = { cle: cleEntree, source: col.source, sourceNom: _nomDeLaSource(col.source), id: e.id, echelle: e.echelle,
                nom: e.echelle ? String(e.echelle.nom || e.id) : e.id, etat: e.etat, compte: 0, roles: [] };
            ordre.push(cleEntree);
        }
        return parCle[cleEntree];
    };
    _colonnes.forEach(function(col, i) {
        var calcul = _calculs[i];
        if (!calcul || calcul.etat !== 'pret') return;
        var groupes = _groupesChoisis(col);
        groupes.forEach(function(g) {
            if (groupesVus[g.cle]) return;   // le même groupe dans deux colonnes ne compte qu'une fois
            groupesVus[g.cle] = true;
            _echellesEmployees(g).forEach(function(e) { entree(col, e).compte += e.compte; });
        });
        var document = _documentDe(groupes[0]);
        var ajouterLeRole = function(id, role) {
            var echelle = id ? _echelleDuDocument(document, id) : null;
            if (!echelle) return;
            var fiche = entree(col, { id: String(id), echelle: echelle, etat: window.ResumeCohorte.seuilsDeLEchelle(echelle) ? 'avec-seuils' : 'sans-seuils' });
            if (fiche.roles.indexOf(role) === -1) fiche.roles.push(role);
        };
        ajouterLeRole(calcul.echelleId, 'note');
        calcul.echellesDesCibles.forEach(function(id) { ajouterLeRole(id, 'cibles'); });
    });
    return ordre.map(function(k) { return parCle[k]; });
}

/** L'étape 2 : les lots à poser d'une seule réponse, les échelles réglées, ce qui ne se règle pas ici, les notes sans échelle. */
function _etatDesSeuils() {
    var echelles = _echellesDuParcours();
    var poses = _lesAjouts().seuils;
    var de = function(etat) { return echelles.filter(function(e) { return e.etat === etat; }); };
    var lots = window.ResumeCohorte.grouperParEmpreinte(de('sans-seuils'));
    lots.forEach(function(lot) {
        var choix = _seuilsDuLot[lot.empreinte] || {};
        lot.choix = choix;
        lot.refus = choix.refus || null;
        lot.niveaux = _liste(lot.echelles[0].echelle.niveaux).filter(function(n) { return n && n.code; });
    });
    var notes = [];
    _calculs.forEach(function(c, i) {
        if (c.etat === 'pret' && !c.echelleId && c.echelles.length > 0 && c.resume.notes.constructibles > 0) {
            notes.push({ titre: _titreDeLaColonne(_colonnes[i]), menu: _celluleDeLEchelle(i, c) });
        }
    });
    return {
        lots: lots, notes: notes,
        reglees: de('avec-seuils').map(function(e) {
            var s = window.ResumeCohorte.seuilsDeLEchelle(e.echelle);
            var dire = function(x) { return x ? x.nom + (x.min === null ? '' : ' (' + _note(x.min) + ')') : null; };
            // Posés ici : l'ajout existe ET l'échelle d'origine n'a pas ses propres seuils.
            var pose = poses[e.cle] && !_porteSesSeuils(e) ? poses[e.cle] : null;
            return Object.assign({}, e, { suffisance: dire(s.suffisance), maitrise: dire(s.maitrise), apresCoup: pose ? _apresCoup(pose.date) : null });
        }),
        nonReglables: de('introuvable').concat(de('pratique'))
    };
}

function _porteSesSeuils(e) {
    var source = _sources[e.source];
    return !!source && source.groupes.some(function(g) { return !!window.ResumeCohorte.seuilsDeLEchelle(_echelleDuDocument(g.document, e.id)); });
}

/** L'étape 3 : les paires de même nom à confirmer, une fois chacune, et le nombre de lignes déjà alignées par l'enseignant·e. */
function _etatDesObjets() {
    var alignement = window.ResumeCohorte.aligner(_colonnesAAligner(_calculs), _lesAjouts().paires);
    var vues = {};
    var paires = alignement.propositions.filter(function(p) {
        if (vues[p.cle] || _pairesVues[p.cle]) return false;
        vues[p.cle] = true;
        return true;
    }).map(function(p) { return Object.assign({ cochee: !_pairesDecochees[p.cle] }, p); });
    return { paires: paires, confirmees: alignement.lignes.filter(function(l) { return l.confirmee; }).length };
}

/** L'état du parcours, relu à chaque dessin. */
function _etatDuParcours() {
    var pretes = _calculs.filter(function(c) { return c.etat === 'pret'; });
    var seuils = _etatDesSeuils();
    var objets = _etatDesObjets();
    var modes = pretes.map(function(c) { return c.resume.mode || 'criteres'; });
    return {
        seuils: seuils, objets: objets, modes: modes, pretes: pretes.length,
        etapes: window.ComparaisonParcours.etapes({
            ouverte: _etape, pretes: pretes.length, modes: modes, pairesAVoir: objets.paires.length, notesSansEchelle: seuils.notes.length,
            seuilsAPoser: seuils.lots.reduce(function(n, l) { return n + l.echelles.length; }, 0)
        })
    };
}

/** « Des groupes d'un même trimestre » ne tient que si les colonnes le disent : une seule source, un groupe par colonne. */
function _faconEnVigueur() {
    if (_facon !== 'groupes') return 'trimestres';
    var tient = _colonnes.every(function(c) { return c.source === _colonnes[0].source && c.groupes.length <= 1; });
    return tient ? 'groupes' : 'trimestres';
}

function _menuCommunHtml() {
    var cleSource = _colonnes[0].source;
    var h = '<select class="comparateur-select comptri-source" data-ct-source-commune aria-label="Trimestre des groupes">' + _optionsDesSources(_colonnes[0]) + '</select>';
    if (!cleSource) return h;
    var source = _sources[cleSource];
    if (!source || source.etat === 'lecture') return h + '<p class="comparateur-vide" role="status">Lecture du trimestre…</p>';
    if (source.etat === 'erreur') return h + '<p class="comparateur-vide">Ce trimestre ne se lit pas.</p>';
    if (source.groupes.length === 0) return h + '<p class="comparateur-vide">Aucun groupe avec des élèves.</p>';
    var coches = _colonnes.reduce(function(liste, c) { return liste.concat(c.groupes); }, []);
    h += '<div class="comptri-groupes">' + source.groupes.map(function(g) {
        var coche = coches.indexOf(g.cle) !== -1;
        return '<label class="comptri-groupe"><input type="checkbox" data-ct-groupe-en-colonne value="' + _esc(g.cle) + '"' + (coche ? ' checked' : '')
            + (!coche && coches.length >= MAX_COLONNES ? ' disabled' : '') + '> ' + _esc(g.titre) + '</label>';
    }).join('') + '</div>';
    if (source.groupes.length === 1) h += '<p class="comptri-aide">Ce trimestre n’a qu’un groupe avec des élèves.</p>';
    _calculs.forEach(function(c, i) {
        if (c.etat === 'echec') h += '<p class="comptri-refus">' + _esc(_titreDeLaColonne(_colonnes[i])) + '\u00a0: ' + _celluleDeLaPratique(c) + '</p>';
    });
    return h;
}

function _etapeComparerHtml(etat) {
    var ordre = _colonnes.map(function(col, i) { return { i: i, col: col }; })
        .filter(function(x) { return x.col.source && x.col.groupes.length > 0; })
        .map(function(x) { return { i: x.i, titre: _titreDeLaColonne(x.col) }; });
    return window.ComparaisonParcours.comparer({
        facon: _faconEnVigueur(), ordreManuel: _ordreManuel, pretes: etat.pretes, ordre: ordre, menuCommun: _menuCommunHtml(), peutAjouter: _colonnes.length < MAX_COLONNES,
        cartes: _colonnes.map(function(col, i) {
            var calcul = _calculs[i];
            return _enteteDeColonne(col, i) + (calcul.etat === 'vide' ? '' : _celluleDesGroupes(col, i, calcul))
                + (calcul.etat === 'echec' ? _celluleDeLaPratique(calcul) : '');
        })
    });
}

function _etapeResultatHtml() {
    return window.ComparaisonParcours.titreDuResultat() + _avisDEcart(_calculs)
        + '<div class="comptri-defilement" tabindex="0" role="region" aria-label="Trimestres comparés">' + _tableau(_calculs) + '</div>'
        + '<div class="comptri-actions">'
        + (_colonnes.length < MAX_COLONNES ? '<button type="button" class="btn btn-secondaire" data-ct-action="ajouter">Ajouter une colonne</button>' : '')
        + '<button type="button" class="btn btn-secondaire" data-ct-action="charger">Charger un fichier anonymisé</button>'
        + '</div>' + window.ComparaisonParcours.navigation('resultat', false);
}

/** Ce qui retrouve un contrôle après un nouveau dessin : ses attributs `data-ct-*` et, pour une case, sa valeur. */
function _reperesDuFocus(element) {
    if (!element || !element.attributes) return null;
    var reperes = Array.prototype.filter.call(element.attributes, function(a) { return a.name.indexOf('data-ct-') === 0; })
        .map(function(a) { return '[' + a.name + '="' + window.CSS.escape(a.value) + '"]'; });
    if (reperes.length === 0) return null;
    if (element.type === 'checkbox' || element.type === 'radio') reperes.push('[value="' + window.CSS.escape(element.value) + '"]');
    return reperes.join('');
}

function _dessiner() {
    if (!_hote) return;
    var corps = _hote.querySelector('#comptri-corps');
    if (!corps) return;
    _ajouts = null;   // relu de la clé gardée
    _calculs = _colonnes.map(_calculerLaColonne);
    var etat = _etatDuParcours();
    var defilement = corps.querySelector('.comptri-defilement');
    var gauche = defilement ? defilement.scrollLeft : 0;
    var focus = corps.contains(document.activeElement) ? _reperesDuFocus(document.activeElement) : null;
    window.ChaineEtapes.dessiner(_hote.querySelector('#comptri-etapes'), etat.etapes, { libelle: 'Étapes de la comparaison', surClic: _allerALEtape });
    var rendus = {
        comparer: function() { return _etapeComparerHtml(etat); },
        seuils: function() { return window.ComparaisonParcours.seuils(etat.seuils); },
        objets: function() { return window.ComparaisonParcours.objets(Object.assign({ modes: etat.modes }, etat.objets)); },
        resultat: _etapeResultatHtml
    };
    corps.innerHTML = rendus[_etape]();   // security-ok: chaque rendu échappe ses données (_esc)
    var neuf = corps.querySelector('.comptri-defilement');
    if (neuf) neuf.scrollLeft = gauche;
    var retrouve = focus ? corps.querySelector(focus) : null;
    if (retrouve) retrouve.focus({ preventScroll: true });
}

/** Ouvre une étape et y porte le focus : son titre, pour le clavier et le lecteur d'écran. */
function _allerALEtape(id) {
    if (window.ComparaisonParcours.ORDRE.indexOf(id) === -1) return;
    _etape = id;
    _dessiner();
    var titre = _hote.querySelector('.comptri-etape-titre');
    if (titre) titre.focus();
}

/* ── L'ordre des colonnes ──────────────────────────────── */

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

/** De la plus ancienne à la plus récente (`trierTrimestresChronologique`) ; une colonne sans trimestre choisi reste à la fin. */
function _ranger() {
    if (_ordreManuel || typeof window.trierTrimestresChronologique !== 'function') return;
    var choisies = _colonnes.filter(function(c) { return c.source; });
    var fiches = choisies.map(function(col) {
        var t = _trimestreDeLaColonne(col);
        return { id: t.id, annee: t.annee, session: t.session, col: col };
    });
    _colonnes = window.trierTrimestresChronologique(fiches).map(function(f) { return f.col; }).concat(_colonnes.filter(function(c) { return !c.source; }));
}

function _deplacer(i, sens) {
    var j = i + sens;
    if (!_colonnes[i] || !_colonnes[j]) return;
    _ordreManuel = true;
    var col = _colonnes[i];
    _colonnes[i] = _colonnes[j];
    _colonnes[j] = col;
    _dessiner();
    // Le focus suit la colonne déplacée ; au bout de la liste, il passe à l'autre bouton.
    var bouton = _hote.querySelector('[data-ct-action="deplacer"][data-ct-col="' + j + '"][data-ct-sens="' + sens + '"]:not([disabled])')
        || _hote.querySelector('[data-ct-action="deplacer"][data-ct-col="' + j + '"]:not([disabled])');
    if (bouton) bouton.focus();
}

/* ── Des groupes d'un même trimestre, une colonne chacun ─ */

function _colonneNeuve(source, cleGroupe) {
    return { source: source || '', groupes: cleGroupe ? [cleGroupe] : [], echelleId: null, refus: null };
}

/** Une colonne par groupe voulu, quatre au plus ; une colonne déjà réglée est gardée telle quelle. */
function _mettreLesGroupesEnColonnes(cleSource, voulus) {
    var gardees = _colonnes.filter(function(c) { return c.source === cleSource && c.groupes.length === 1 && voulus.indexOf(c.groupes[0]) !== -1; });
    var neuves = voulus.filter(function(k) { return !gardees.some(function(c) { return c.groupes[0] === k; }); }).map(function(k) { return _colonneNeuve(cleSource, k); });
    var toutes = gardees.concat(neuves);
    if (!_ordreManuel) toutes.sort(function(a, b) { return voulus.indexOf(a.groupes[0]) - voulus.indexOf(b.groupes[0]); });
    _colonnes = toutes.slice(0, MAX_COLONNES);
    if (_colonnes.length === 0) _colonnes = [_colonneNeuve(cleSource)];
}

async function _choisirLaSourceCommune(cleSource) {
    var col = _colonneNeuve(cleSource);
    _ordreManuel = false;
    _colonnes = [col];
    _dessiner();
    if (!cleSource) return;
    var source = await _chargerSource(cleSource);
    // Rien ne se remplace si l'enseignant·e est passé·e à autre chose pendant la lecture.
    if (_colonnes.length === 1 && _colonnes[0] === col && _facon === 'groupes') {
        _mettreLesGroupesEnColonnes(cleSource, source.groupes.map(function(g) { return g.cle; }));
    }
    _dessiner();
}

function _choisirLaFacon(facon) {
    _facon = (facon === 'groupes') ? 'groupes' : 'trimestres';
    var premiere = _colonnes.filter(function(c) { return c.source; })[0];
    if (_facon === 'groupes') { _choisirLaSourceCommune(premiere ? premiere.source : ''); return; }
    if (_colonnes.length < 2) _colonnes.push(_colonneNeuve());
    _dessiner();
}

function _cocherUnGroupeEnColonne(cleGroupe, coche) {
    var cleSource = _colonnes[0].source;
    var source = _sources[cleSource];
    if (!source) return;
    var coches = _colonnes.reduce(function(liste, c) { return liste.concat(c.groupes); }, []);
    _mettreLesGroupesEnColonnes(cleSource, source.groupes.map(function(g) { return g.cle; })
        .filter(function(k) { return k === cleGroupe ? coche : coches.indexOf(k) !== -1; }));
    _dessiner();
}

/* ── Les gestes des étapes 2 et 3 ──────────────────────── */

function _choisirUnSeuilDuLot(rang, lequel, code) {
    var lot = _etatDesSeuils().lots[rang];
    if (!lot) return;
    var choix = Object.assign({}, _seuilsDuLot[lot.empreinte], { refus: null });
    choix[lequel] = code || null;
    _seuilsDuLot[lot.empreinte] = choix;
    _dessiner();
}

/** Une réponse, posée sur toutes les échelles du lot que l'écran vient d'énumérer. */
function _poserLesSeuilsDuLot(rang) {
    var lot = _etatDesSeuils().lots[rang];
    if (!lot) return;
    var choix = lot.choix;
    var refus = null;
    if (!choix.suffisance || !choix.maitrise) refus = MOT_DEUX_NIVEAUX;
    else if (window.ResumeCohorte.seuilsInverses(window.ResumeCohorte.seuilsDesCodes(lot.niveaux, choix.suffisance, choix.maitrise))) refus = MOT_SEUILS_INVERSES;
    if (refus) {
        _seuilsDuLot[lot.empreinte] = Object.assign({}, choix, { refus: refus });
        _dessiner();
        return;
    }
    var tousGardes = lot.echelles.every(function(e) { return _ajouter('seuils', e.cle, { suffisance: choix.suffisance, maitrise: choix.maitrise }); });
    if (tousGardes) delete _seuilsDuLot[lot.empreinte];
    _allerALEtape('seuils');
}

function _confirmerLesPaires() {
    var paires = _etatDesObjets().paires;
    paires.forEach(function(p) {
        if (!p.cochee) _pairesVues[p.cle] = true;
        else _ajouter('paires', p.cle, {});
    });
    _allerALEtape('objets');
}

/* ════════════════════════════════════════════════════════
   LES GESTES (état de la visite seulement)
   ════════════════════════════════════════════════════════ */

async function _choisirLaSource(i, cleSource) {
    var col = _colonnes[i];
    col.source = cleSource; col.groupes = []; col.echelleId = null; col.refus = null; col.seuilsEnCours = null; col.seuilsRefus = null;
    if (!cleSource) { _dessiner(); return; }
    var dejaLue = !!_sources[cleSource] && _sources[cleSource].etat !== 'lecture';
    if (!dejaLue) _dessiner();   // « Lecture du trimestre… »
    var source = await _chargerSource(cleSource);
    // Le premier groupe est coché d'office, si la colonne n'a pas changé de trimestre entre-temps.
    if (col.source === cleSource && col.groupes.length === 0 && source.groupes.length > 0) col.groupes = [source.groupes[0].cle];
    _ranger();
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
    col.seuilsEnCours = null; col.seuilsRefus = null;
    _dessiner();
}

function _ajouterUneColonne() {
    if (_colonnes.length >= MAX_COLONNES) return;
    _colonnes.push(_colonneNeuve());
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
    col.seuilsEnCours = null; col.seuilsRefus = null;
    if (col.echelleId && col.groupes.length > 0) _ajouter('echelles', window.ComparaisonAjouts.cleDEchelle(col.groupes), { echelleId: col.echelleId });
    _dessiner();
}

/** D9. Un des deux menus de seuil a bougé : quand les deux niveaux sont choisis, les seuils sont posés et gardés. */
function _choisirUnSeuil(i, lequel, code) {
    var col = _colonnes[i];
    var calcul = _calculs[i] || {};
    col.seuilsEnCours = col.seuilsEnCours || {};
    col.seuilsEnCours[lequel] = code || null;
    col.seuilsRefus = null;
    var s = col.seuilsEnCours;
    if (!s.suffisance || !s.maitrise || !calcul.echelleId) return;
    var essai = window.ResumeCohorte.seuilsDesCodes(calcul.niveaux, s.suffisance, s.maitrise);
    if (window.ResumeCohorte.seuilsInverses(essai)) { col.seuilsRefus = MOT_SEUILS_INVERSES; _dessiner(); return; }
    if (_ajouter('seuils', window.ComparaisonAjouts.cleDeSeuils(col.source, calcul.echelleId), { suffisance: s.suffisance, maitrise: s.maitrise })) col.seuilsEnCours = null;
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
    if (t.hasAttribute('data-ct-seuil')) { _choisirUnSeuil(parseInt(t.getAttribute('data-ct-col'), 10), t.getAttribute('data-ct-seuil'), t.value); return; }
    if (t.hasAttribute('data-ct-note')) { _ecrireUneNote(t); return; }
    _auChangementDUneEtape(t);
}

function _auChangementDUneEtape(t) {
    if (t.hasAttribute('data-ct-facon')) _choisirLaFacon(t.value);
    else if (t.hasAttribute('data-ct-source-commune')) _choisirLaSourceCommune(t.value);
    else if (t.hasAttribute('data-ct-groupe-en-colonne')) _cocherUnGroupeEnColonne(t.value, t.checked);
    else if (t.hasAttribute('data-ct-seuil-commun')) _choisirUnSeuilDuLot(parseInt(t.getAttribute('data-ct-lot'), 10), t.getAttribute('data-ct-seuil-commun'), t.value);
    else if (t.hasAttribute('data-ct-paire-choisie')) { _pairesDecochees[t.value] = !t.checked; _dessiner(); }
}

function _auClic(e) {
    var b = e.target.closest ? e.target.closest('[data-ct-action]') : null;
    if (!b) return;
    var action = b.getAttribute('data-ct-action');
    if (action === 'ajouter') _ajouterUneColonne();
    else if (action === 'retirer') _retirerUneColonne(parseInt(b.getAttribute('data-ct-col'), 10));
    else if (action === 'charger') _demanderUnFichier();
    else if (!_auClicDUneEtape(action, b)) _auClicDUnAjout(action, b);
}

/** Rend vrai si le geste était celui d'une étape. */
function _auClicDUneEtape(action, b) {
    var gestes = {
        'etape-suivante': function() { _allerALEtape(window.ComparaisonParcours.suivante(_etatDuParcours().etapes, _etape)); },
        'etape-precedente': function() { _allerALEtape(window.ComparaisonParcours.precedente(_etape)); },
        'aller-aux-seuils': function() { _allerALEtape('seuils'); },
        'deplacer': function() { _deplacer(parseInt(b.getAttribute('data-ct-col'), 10), parseInt(b.getAttribute('data-ct-sens'), 10)); },
        'poser-seuils': function() { _poserLesSeuilsDuLot(parseInt(b.getAttribute('data-ct-lot'), 10)); },
        'retirer-seuils-echelle': function() { _ajouter('seuils', b.getAttribute('data-ct-cle'), null); _allerALEtape('seuils'); },
        'confirmer-paires': _confirmerLesPaires
    };
    if (!Object.prototype.hasOwnProperty.call(gestes, action)) return false;
    gestes[action]();
    return true;
}

function _auClicDUnAjout(action, b) {
    if (action === 'retirer-seuils') _retirerLesSeuils(parseInt(b.getAttribute('data-ct-col'), 10));
    else if (action === 'defaire-paire') _defaireDesPaires(b.getAttribute('data-ct-paires'));
    else if (action === 'confirmer-paire') { _ajouter('paires', b.getAttribute('data-ct-paire'), {}); _dessiner(); }
}

/* ════════════════════════════════════════════════════════
   L'ENTRÉE
   ════════════════════════════════════════════════════════ */

function _modulesPresents() {
    return !!(window.RelectureCohorte && window.ResumeCohorte && window.ComparaisonAjouts && window.ComparaisonParcours && window.ChaineEtapes
        && window.CodexDataAnonyme && window.Reserve);
}

/** Deux colonnes à l'ouverture : le trimestre ouvert, puis une colonne à choisir. */
function _colonnesDeDepart() {
    var actif = (typeof window.obtenirTrimestreId === 'function') ? window.obtenirTrimestreId() : '';
    return [Object.assign(_colonneNeuve(), { _depart: actif ? 'trimestre:' + actif : '' }), _colonneNeuve()];
}

function rendre(hote) {
    if (!hote) return;
    _hote = hote;
    // Entrée fraîche : les trimestres sont relus (ils ont pu changer), les fichiers chargés restent.
    _sources = {}; _relectures = {}; _calculs = [];
    if (!_colonnes) _colonnes = _colonnesDeDepart();
    hote.innerHTML =
        '<div class="comparateur-contenu carte" role="region" aria-labelledby="comptri-titre">' +
            '<div class="comparateur-header"><div>' +
                '<h2 class="comparateur-titre titre-page-controles" id="comptri-titre" tabindex="-1"><span class="titre-page-texte-masque">Comparaison des trimestres</span></h2>' +
            '</div></div>' +
            '<div class="comparateur-corps">' +
                '<p class="comparateur-finalite">' + _esc(PHRASE_LIMITE) + '</p>' +
                '<div class="comparateur-note-dev" role="note"><strong>' + _esc(NOTE_DEV_TITRE) + '</strong> ' + _esc(NOTE_DEV_TEXTE) + '</div>' +
                (_modulesPresents() ? '<nav id="comptri-etapes"></nav><div id="comptri-corps"></div>' : '<p class="comparateur-vide">La comparaison des trimestres n’est pas disponible.</p>') +
            '</div>' +
        '</div>';
    if (!_modulesPresents()) return;
    if (!hote._comptriEcoute) {
        hote._comptriEcoute = true;
        hote.addEventListener('change', _auChangement);
        hote.addEventListener('click', _auClic);
    }
    _dessiner();
    // Les sources des colonnes se relisent ; à la première entrée, la première colonne reçoit le trimestre ouvert.
    _colonnes.slice().forEach(function(col, i) {
        var depart = col._depart;
        delete col._depart;
        if (depart && !col.source) { _choisirLaSource(i, depart); return; }
        if (col.source) _chargerSource(col.source).then(_dessiner);
    });
}

window.ComparateurTrimestres = {
    MAX_COLONNES: MAX_COLONNES,
    rendre: rendre,
    _etat: function() { return { etape: _etape, colonnes: JSON.parse(JSON.stringify(_colonnes || [])), calculs: _calculs, fichiers: _fichiers.map(function(f) { return f.cle; }) }; },
    _recevoirUnFichier: _recevoirUnFichier,
    _oublier: function() {
        _colonnes = null; _fichiers = []; _sources = {}; _relectures = {};
        _etape = 'comparer'; _facon = 'trimestres'; _ordreManuel = false;
        _seuilsDuLot = {}; _pairesDecochees = {}; _pairesVues = {};
    }
};

})();
