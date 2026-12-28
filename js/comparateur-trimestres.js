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

   RIEN N'EST ÉCRIT. Aucune règle de calcul n'est touchée, aucun trimestre n'est modifié : ce module lit, et tient
   son état (colonnes, fichiers chargés) dans la mémoire de la visite.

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

/** Les échelles que les évaluations du groupe emploient (D6 : une seule, elle est choisie d'office). */
function _echellesEmployees(document, dossier) {
    var groupe = (document.groupes || {})[dossier] || {};
    var prefixe = groupe.trimestre ? String(groupe.trimestre) + '_' : '';
    var vues = {};
    _liste(groupe[prefixe + 'evaluationsSauvegardees']).forEach(function(e) {
        if (e && e.echelleId) vues[String(e.echelleId)] = true;
    });
    return Object.keys(vues);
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
            echellesEmployees: _echellesEmployees(session.document, dossier)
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
            echellesEmployees: _echellesEmployees(fichier.document, dossier)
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

function _relire(groupe, echelleId) {
    var cleMemoire = groupe.cle + '|' + (echelleId || '');
    if (!_relectures[cleMemoire]) {
        _relectures[cleMemoire] = window.RelectureCohorte.simulerCohorteDepuisCodexData(groupe.document, groupe.dossier, undefined, echelleId || undefined);
    }
    return _relectures[cleMemoire];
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

/**
 * D6. L'échelle d'une colonne : celle que l'enseignant·e a choisie dans le menu ; sinon celle que le moteur prend
 * sans désignation (celle de la pratique, ou la seule du fichier) ; sinon la SEULE que les groupes de la colonne
 * ont employée. Sinon aucune : la note reste « sans repère » jusqu'au choix.
 */
function _relireLaColonne(col, groupes) {
    var relire = function(echelleId) { return groupes.map(function(g) { return _relire(g, echelleId); }); };
    if (col.echelleId) return { relectures: relire(col.echelleId), echelleId: col.echelleId, choisiePar: 'enseignant' };
    var relectures = relire(null);
    var enVigueur = _echelleEnVigueur(relectures);
    if (enVigueur) return { relectures: relectures, echelleId: enVigueur, choisiePar: 'office' };
    var employees = {};
    groupes.forEach(function(g) { g.echellesEmployees.forEach(function(id) { employees[id] = true; }); });
    var seule = Object.keys(employees);
    if (seule.length === 1 && _echelleDuDocument(groupes[0].document, seule[0])) {
        return { relectures: relire(seule[0]), echelleId: seule[0], choisiePar: 'office' };
    }
    return { relectures: relectures, echelleId: null, choisiePar: null };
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
    var echelles = _liste(document.bibliotheques && document.bibliotheques.echelles).filter(function(e) { return e && e.id; });
    var echelle = lu.echelleId ? _echelleDuDocument(document, lu.echelleId) : null;
    return {
        etat: 'pret',
        cle: col.source,
        pratique: lu.relectures[0].pratique,
        echelles: echelles, echelleId: lu.echelleId, echelleChoisiePar: lu.choisiePar,
        seuils: window.ResumeCohorte.seuilsDeLEchelle(echelle),
        resume: window.ResumeCohorte.resumer(lu.relectures, { grilles: document.bibliotheques && document.bibliotheques.grilles })
    };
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
    return h + _seuilsHtml(calcul.seuils);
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
                return a ? _esc(a.valeur) : '<span class="comparateur-vide">s.o.</span>';
            }), 'comparateur-ligne-constr');
        });
    });
    return h;
}

function _celluleDesEleves(calcul) {
    if (calcul.etat !== 'pret') return '<span class="comparateur-vide">—</span>';
    var n = calcul.resume.eleves;
    return '<span class="comptri-nombre">' + n + '</span> ' + (n > 1 ? 'élèves' : 'élève');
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
    var alignement = window.ResumeCohorte.aligner(calculs.map(function(c, i) {
        return { cle: prets[i] ? c.cle : 'vide-' + i, objets: prets[i] ? c.resume.objets : [] };
    }));
    if (alignement.lignes.length === 0) h += _ligne('', calculs.map(function() { return tiret; }));
    alignement.lignes.forEach(function(l) {
        h += _ligne(_esc(l.nom), l.cellules.map(function(objet, i) {
            if (!prets[i]) return tiret;
            if (!objet) return '<span class="comparateur-vide">Sans vis-à-vis</span>';
            return _partsHtml(objet.comptes, calculs[i].resume.eleves);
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

function _dessiner() {
    if (!_hote) return;
    _calculs = _colonnes.map(_calculerLaColonne);
    var corps = _hote.querySelector('#comptri-corps');
    if (!corps) return;
    var defilement = corps.querySelector('.comptri-defilement');
    var gauche = defilement ? defilement.scrollLeft : 0;
    corps.innerHTML = _avisDEcart(_calculs)
        + '<div class="comptri-defilement" tabindex="0" role="region" aria-label="Trimestres comparés">' + _tableau(_calculs) + '</div>'
        + '<div class="comptri-actions">'
        + (_colonnes.length < MAX_COLONNES ? '<button type="button" class="btn btn-secondaire" data-ct-action="ajouter">Ajouter une colonne</button>' : '')
        + '<button type="button" class="btn btn-secondaire" data-ct-action="charger">Charger un fichier anonymisé</button>'
        + '</div>';
    var neuf = corps.querySelector('.comptri-defilement');
    if (neuf) neuf.scrollLeft = gauche;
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

function _ajouterUneColonne() {
    if (_colonnes.length >= MAX_COLONNES) return;
    _colonnes.push({ source: '', groupes: [], echelleId: null, refus: null });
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

function _auChangement(e) {
    var t = e.target;
    if (!t || !t.getAttribute) return;
    if (t.hasAttribute('data-ct-source')) { _choisirLaSource(parseInt(t.getAttribute('data-ct-source'), 10), t.value); return; }
    if (t.hasAttribute('data-ct-groupe')) { _cocherUnGroupe(parseInt(t.getAttribute('data-ct-groupe'), 10), t.value, t.checked); return; }
    if (t.hasAttribute('data-ct-echelle')) {
        _colonnes[parseInt(t.getAttribute('data-ct-echelle'), 10)].echelleId = t.value || null;
        _dessiner();
    }
}

function _auClic(e) {
    var b = e.target.closest ? e.target.closest('[data-ct-action]') : null;
    if (!b) return;
    var action = b.getAttribute('data-ct-action');
    if (action === 'ajouter') _ajouterUneColonne();
    else if (action === 'retirer') _retirerUneColonne(parseInt(b.getAttribute('data-ct-col'), 10));
    else if (action === 'charger') _demanderUnFichier();
}

/* ════════════════════════════════════════════════════════
   L'ENTRÉE
   ════════════════════════════════════════════════════════ */

function _modulesPresents() {
    return !!(window.RelectureCohorte && window.ResumeCohorte && window.CodexDataAnonyme && window.Reserve);
}

/** Deux colonnes à l'ouverture : le trimestre ouvert, puis une colonne à choisir. */
function _colonnesDeDepart() {
    var actif = (typeof window.obtenirTrimestreId === 'function') ? window.obtenirTrimestreId() : '';
    return [
        { source: '', groupes: [], echelleId: null, refus: null, _depart: actif ? 'trimestre:' + actif : '' },
        { source: '', groupes: [], echelleId: null, refus: null }
    ];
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
                (_modulesPresents() ? '<div id="comptri-corps"></div>' : '<p class="comparateur-vide">La comparaison des trimestres n’est pas disponible.</p>') +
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
    _colonnes.forEach(function(col, i) {
        var depart = col._depart;
        delete col._depart;
        if (depart && !col.source) { _choisirLaSource(i, depart); return; }
        if (col.source) _chargerSource(col.source).then(_dessiner);
    });
}

window.ComparateurTrimestres = {
    MAX_COLONNES: MAX_COLONNES,
    rendre: rendre,
    _etat: function() { return { colonnes: JSON.parse(JSON.stringify(_colonnes || [])), calculs: _calculs, fichiers: _fichiers.map(function(f) { return f.cle; }) }; },
    _recevoirUnFichier: _recevoirUnFichier,
    _oublier: function() { _colonnes = null; _fichiers = []; _sources = {}; _relectures = {}; }
};

})();
