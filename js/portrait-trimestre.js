/* ===============================
   MODULE : LE PORTRAIT DU GROUPE — LE CONTENU (portrait de fin de trimestre, lot 2, 24 déc. 2026)
   Cadrage (il prime) : CADRAGE-2026-12-24-portrait-de-fin-de-trimestre.md
   Consigne : CONSIGNE-2026-12-24-portrait-lots-2-et-3.md (§ 2.1 à 2.5)

   Vocation
     Un PDF de quelques pages par groupe-cours, lisible sans Luciole. Ce fichier en fabrique le
     CONTENU, sans écran ni PDF : `contenu(q)` est pure. Le PDF est dans portrait-trimestre-pdf.js,
     l'écran dans portrait-trimestre-ecran.js.

   D'où viennent les données (§ 2.1)
     Du CODEX DATA ANONYMISÉ fait en mémoire (`CodexDataAnonyme.construire`), et non des données
     brutes : le bon trimestre, les noms connus retirés, les copies non recevables vidées, les
     diagnostiques marquées, les tampons et les codes avec leurs mots. Une seule règle pour les noms.
     Deux pièces viennent d'ailleurs, et l'appelant les passe :
       - l'appréciation des élèves, lue telle qu'elle a été gardée à l'import (ses commentaires ont
         été relus un à un : ils paraissent mot pour mot, décision 4 du cadrage) ;
       - l'en-tête (cours, groupe, trimestre) : le document anonymisé remplace le numéro du groupe
         par une lettre, et le portrait s'adresse à l'enseignant·e.

   Les règles (chacune a son essai dans tests/unit/portrait-trimestre.test.js)
     1. Une partie sans contenu ne paraît pas, titre compris.
     2. AUCUNE NOTE N'EST CALCULÉE. Les notes finales sont celles de `<trim>_notesLivrees`. Une note
        `null` est comptée à part, jamais comme un 0. Clé absente : pas de répartition, les notes de
        chaque évaluation à la place.
     3. Les critères (ou les cibles en « Par standards ») : la règle est celle de `ObjetSuivi`, et
        d'aucun autre endroit. Les mêmes exclusions que l'application : diagnostiques, copies non
        recevables, copies remplacées (`evaluationEntreDansLaNote`).
     4. AUCUN SEUIL de petits nombres (décision 6) : les vrais nombres.
     5. Une rétroaction paraît avec un critère seulement quand un lien existe : le critère déclaré
        d'un tampon, le critère dont un code est le sous-critère. Rien n'est deviné.
     6. L'appréciation : nombres, pourcentages, « % en accord », jamais de moyenne.
     7. Du bilan réflexif : les blocs actifs et les questions répondues seulement.

   API (window.PortraitTrimestre)
     contenu(q) → { titre, entete: [string], parties: [{ id, titre, blocs }] }
     enTexte(contenu) → string (tout ce que le portrait écrit, pour les essais et le contrôle)
     nomDuFichier(entete) → string
     cheminsLus() → les chemins du document anonymisé dont un passage douteux paraîtrait ici
     MOTS → les mots du portrait

   Un bloc : { type: 'texte', texte } | { type: 'sousTitre', texte } | { type: 'tableau', entetes,
   lignes, alignements } | { type: 'citations', textes } | { type: 'reponses', question, avant,
   apres, commentaire }.
   =============================== */

(function() {
'use strict';

/* ===============================
   LES MOTS — VALIDÉS par Grégoire le 24 déc. 2026, 15 h 18 (rapport du lot, P1 à P10 et suivants)
   =============================== */
var MOTS = {
    titre: 'Le portrait du groupe',
    parties: {
        configuration: 'Ta configuration',
        resultats: 'Les résultats du groupe',
        retroactions: 'Tes rétroactions',
        appreciation: 'L\u2019appréciation des élèves',
        bilan: 'Ton bilan'
    },
    entete: {
        groupe: function(g) { return 'Groupe ' + g; },
        eleves: function(n) { return n + (n > 1 ? ' élèves' : ' élève'); },
        produit: function(date) { return 'Portrait produit le ' + date; }
    },
    configuration: {
        pratique: function(nom) { return 'Pratique de notation : ' + nom + '.'; },
        famille: function(nom, resume) { return nom + (resume ? ' : ' + resume : '') + '.'; },
        regleCibles: function(libelle) { return 'Niveau retenu : ' + libelle.charAt(0).toLowerCase() + libelle.substring(1) + '.'; },
        notePassage: function(pourcent) { return 'Note de passage : ' + pourcent + '.'; },
        cibles: 'Les cibles d\u2019apprentissage',
        cible: 'Cible', poids: 'Poids',
        evaluations: 'Les évaluations',
        evaluation: 'Évaluation', ponderation: 'Pondération', grille: 'Grille de critères', criteres: 'Critères',
        diagnostique: ' (diagnostique)',
        echelle: function(nom) { return 'L\u2019échelle « ' + nom + ' »'; },
        code: 'Code', niveau: 'Niveau', plage: 'Plage',
        seuils: function(reussite, maitrise) {
            var p = [];
            if (reussite) p.push('Seuil minimal de réussite : ' + reussite);
            if (maitrise) p.push('Seuil de maîtrise : ' + maitrise);
            return p.join('. ') + '.';
        },
        etatDuJour: 'Ta pratique, tes échelles et tes grilles sont montrées telles qu\u2019elles sont aujourd\u2019hui dans ce trimestre. Si tu les as changées depuis la remise des notes, c\u2019est leur état d\u2019aujourd\u2019hui que tu lis.'
    },
    resultats: {
        notesFinales: 'Les notes finales',
        tranche: 'Tranche', eleves: 'Élèves',
        sous: function(pourcent) { return 'Sous ' + pourcent; },
        de: function(a, pourcentB) { return a + ' à ' + pourcentB; },
        moyenneMediane: function(moyenne, mediane) { return 'Moyenne : ' + moyenne + '. Médiane : ' + mediane + '.'; },
        aucuneNote: function(n) { return 'Aucune note livrée : ' + n + (n > 1 ? ' élèves' : ' élève'); },
        notesAbsentes: 'Les notes finales de ce trimestre ne sont pas inscrites dans Luciole. Voici les notes de chaque évaluation.',
        parEvaluation: 'Les notes de chaque évaluation',
        evaluation: 'Évaluation', copies: 'Copies notées', moyenne: 'Moyenne', mediane: 'Médiane',
        criteres: 'Où en sont les élèves, critère par critère',
        cibles: 'Où en sont les élèves, cible par cible',
        critere: 'Critère', cible: 'Cible',
        etats: { force: 'En force', progression: 'En progression', defi: 'En défi', sansRepere: 'Sans repère' },
        ordre: 'Les plus réussis d\u2019abord.'
    },
    retroactions: {
        intro: function(n) { return n > 1 ? 'Tes ' + n + ' rétroactions les plus posées sur les copies.' : 'Ta rétroaction posée sur les copies.'; },
        retroaction: 'Rétroaction', type: 'Type', poses: 'Poses', copies: 'Copies', critere: 'Critère',
        tampon: 'Tampon', code: 'Code',
        sansCritere: '\u2013'
    },
    appreciation: {
        bulletins: function(n) { return n + (n > 1 ? ' bulletins reçus.' : ' bulletin reçu.'); },
        sansAvis: function(n) { return n + (n > 1 ? ' bulletins ne portent' : ' bulletin ne porte') + ' aucune réponse d\u2019accord ou de désaccord.'; },
        section: function(id) { return 'Section ' + id; },
        question: 'Question', enAccord: '% en accord', na: 'Ne s\u2019applique pas',
        noteNA: 'Les pourcentages ne comptent pas les réponses « ne s\u2019applique pas ».',
        commentaires: function(n) { return 'Commentaires (' + n + ')'; },
        ecartes: function(n) { return n + (n > 1 ? ' commentaires écartés' : ' commentaire écarté') + ' à la relecture.'; }
    },
    bilan: {
        retenu: 'Ce que je retiens de ce groupe',
        blocA: 'Ma perception de l\u2019enseignement',
        blocB: 'Mes observations par activité',
        blocC: 'Bilan de ma pratique',
        avant: 'Avant les résultats', apres: 'Après les résultats',
        oui: 'Oui', non: 'Non',
        commentaire: 'Commentaire'
    }
};

// Le portrait garde les rétroactions les plus posées, pas toutes : au-delà, la page ne se lit plus.
var MAX_RETROACTIONS = 15;
var PREFIXE_CODE = 'errfr_';

/* ===============================
   OUTILS
   =============================== */

function _liste(v) { return Array.isArray(v) ? v : []; }
function _objet(v) { return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; }
function _texte(v) { return (v === null || v === undefined) ? '' : String(v).replace(/\s+/g, ' ').trim(); }
function _nombre(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }

function _mediane(nombres) {
    var t = nombres.slice().sort(function(a, b) { return a - b; });
    if (t.length === 0) return null;
    var m = Math.floor(t.length / 2);
    return t.length % 2 === 1 ? t[m] : (t[m - 1] + t[m]) / 2;
}

function _moyenne(nombres) {
    if (nombres.length === 0) return null;
    return nombres.reduce(function(s, n) { return s + n; }, 0) / nombres.length;
}

/** `objet[champ]`, ou `undefined` sans objet. */
function _de(objet, champ) { return objet ? objet[champ] : undefined; }

/**
 * Ce que le portrait lit ailleurs que dans ses données : les règles de l'application, ou celles qu'un banc lui passe.
 * Les nombres s'écrivent par le seul formateur de l'application (js/note-pourcentage.js, #1137).
 */
function _regles(passees) {
    var r = passees || {};
    var w = (typeof window !== 'undefined') ? window : {};
    var defauts = {
        ObjetSuivi: w.ObjetSuivi, NoteCibles: w.NoteCibles, EnsemblesCibles: w.EnsemblesCibles,
        CriteresDuCours: w.CriteresDuCours, ObjectifsDesCriteres: w.ObjectifsDesCriteres,
        evaluationEntreDansLaNote: w.evaluationEntreDansLaNote,
        famille: w.familleDeLaPratique,
        chiffresDeLaQuestion: _de(w.AppreciationEnseignement, 'chiffresDeLaQuestion'),
        critereDuTampon: _de(w.travauxOutils, 'critereDuTampon'),
        note: w.formaterNoteNombre, pourcent: w.formaterPourcentage,
        likert: _de(w.BILAN_REFLEXIF_DATA, 'ECHELLE_LIKERT4'),
        notePassage: (typeof w.NOTE_DE_PASSAGE === 'number') ? Math.round(w.NOTE_DE_PASSAGE * 100) : 60
    };
    var R = {};
    Object.keys(defauts).forEach(function(k) {
        var v = (r[k] === undefined || r[k] === null) ? defauts[k] : r[k];
        R[k] = (v === undefined) ? null : v;
    });
    R.likert = R.likert || [];
    return R;
}

/** Le groupe du document, et de quoi y lire une clé du trimestre par son nom court. */
function _lecteur(q) {
    var doc = q.document || {};
    var groupes = _objet(doc.groupes);
    var dossier = q.dossier || Object.keys(groupes)[0];
    var g = _objet(groupes[dossier]);
    var prefixe = String(q.trimestre || g.trimestre || '') + '_';
    return {
        g: g,
        biblio: _objet(doc.bibliotheques),
        lire: function(nom) { return g[prefixe + nom]; },
        /** Une famille composée (`<nom><groupe-cours>`) : la première clé du groupe qui porte ce préfixe. */
        lireFamille: function(nom) {
            var cleTrouvee = Object.keys(g).filter(function(k) { return k.indexOf(prefixe + nom) === 0; })[0];
            return cleTrouvee ? g[cleTrouvee] : null;
        }
    };
}

function _parId(liste, id) {
    if (id === null || id === undefined || id === '') return null;
    return _liste(liste).filter(function(x) { return x && String(x.id) === String(id); })[0] || null;
}

/* ===============================
   PARTIE 1 — TA CONFIGURATION
   =============================== */

function _plage(n, R) {
    var min = _nombre(Number(n.min));
    var max = _nombre(Number(n.max));
    if (n.min === undefined || n.min === null || n.min === '' || n.max === undefined || n.max === null || n.max === '' || min === null || max === null) return '\u2013';
    return min + ' à ' + R.pourcent(max);
}

function _nomDuNiveau(echelle, code) {
    if (code === null || code === undefined || code === '') return '';
    var n = _liste(echelle.niveaux).filter(function(x) { return x && String(x.code).trim().toUpperCase() === String(code).trim().toUpperCase(); })[0];
    return n ? (_texte(n.nom) ? _texte(n.nom) + ' (' + _texte(n.code) + ')' : _texte(n.code)) : _texte(code);
}

function _blocsDeLEchelle(echelle, R) {
    var C = MOTS.configuration;
    if (!echelle || _liste(echelle.niveaux).length === 0) return [];
    var blocs = [{ type: 'sousTitre', texte: C.echelle(_texte(echelle.nom) || _texte(echelle.id)) }];
    blocs.push({
        type: 'tableau',
        entetes: [C.code, C.niveau, C.plage],
        alignements: ['centre', 'gauche', 'centre'],
        lignes: echelle.niveaux.filter(Boolean).map(function(n) { return [_texte(n.code) || '\u2013', _texte(n.nom) || '\u2013', _plage(n, R)]; })
    });
    var reussite = _nomDuNiveau(echelle, echelle.seuilSuffisance);
    var maitrise = _nomDuNiveau(echelle, echelle.seuilMaitrise);
    if (reussite || maitrise) blocs.push({ type: 'texte', texte: C.seuils(reussite, maitrise) });
    return blocs;
}

/** La pratique du groupe-cours, lue dans les bibliothèques du document ; `null` si elle ne s'y trouve pas. */
function _pratiqueDuGroupe(L) {
    var gc = _liste(L.lire('groupesCours'))[0] || null;
    return gc ? _parId(L.biblio.pratiques, gc.pratiqueId) : null;
}

function _configurationCibles(pratique) {
    var conf = pratique && pratique.configuration;
    return (conf && conf.type === 'cibles') ? conf : null;
}

function _phrasesDeLaPratique(pratique, R) {
    var C = MOTS.configuration;
    var phrases = [];
    if (!pratique) return phrases;
    phrases.push(C.pratique(_texte(pratique.nom) || _texte(pratique.id)));
    var famille = R.famille ? R.famille(pratique) : null;
    if (famille && famille.nom) phrases.push(C.famille(famille.nom, famille.resume || ''));
    var conf = _configurationCibles(pratique);
    if (conf && R.NoteCibles && R.NoteCibles.TEXTES_REGLE) {
        var choix = R.NoteCibles.TEXTES_REGLE.choix[R.NoteCibles.lireRegleRetenu(conf)];
        if (choix && choix.libelle) phrases.push(C.regleCibles(choix.libelle));
    }
    return phrases;
}

function _blocsDesCibles(ensemble) {
    var C = MOTS.configuration;
    var cibles = _liste(ensemble && ensemble.cibles).filter(function(c) { return c && _texte(c.etiquette); });
    if (cibles.length === 0) return [];
    var avecPoids = cibles.some(function(c) { return _nombre(Number(c.poids)) !== null && c.poids !== '' && c.poids !== null && c.poids !== undefined; });
    return [
        { type: 'sousTitre', texte: C.cibles },
        {
            type: 'tableau',
            entetes: avecPoids ? [C.cible, C.poids] : [C.cible],
            alignements: avecPoids ? ['gauche', 'centre'] : ['gauche'],
            lignes: cibles.map(function(c) {
                var ligne = [_texte(c.etiquette)];
                if (avecPoids) ligne.push((c.poids === '' || c.poids === null || c.poids === undefined) ? '\u2013' : String(c.poids));
                return ligne;
            })
        }
    ];
}

function _blocsDesEvaluations(productions, grilles, R) {
    var C = MOTS.configuration;
    var lignes = _liste(productions).filter(function(p) { return p && (_texte(p.titre) || _texte(p.description)); }).map(function(p) {
        var grille = _parId(grilles, p.grilleId);
        var criteres = _liste(grille && grille.criteres).map(function(c) { return _texte(c && c.nom); }).filter(Boolean);
        var ponderation = (p.ponderation === '' || p.ponderation === null || p.ponderation === undefined) ? '\u2013' : (R.pourcent(p.ponderation) || String(p.ponderation));
        return [(_texte(p.titre) || _texte(p.description)) + (p.diagnostique === true ? C.diagnostique : ''), ponderation,
            grille ? (_texte(grille.nom) || '\u2013') : '\u2013', criteres.length ? criteres.join(', ') : '\u2013'];
    });
    if (lignes.length === 0) return [];
    return [
        { type: 'sousTitre', texte: C.evaluations },
        { type: 'tableau', entetes: [C.evaluation, C.ponderation, C.grille, C.criteres], alignements: ['gauche', 'centre', 'gauche', 'gauche'], lignes: lignes }
    ];
}

/** Les échelles que ce groupe emploie : celle de la pratique, celles des productions et celles des copies. */
function _echellesEmployees(L, pratique) {
    var ids = [];
    function noter(id) { if (id && ids.indexOf(String(id)) === -1) ids.push(String(id)); }
    var conf = _objet(pratique && pratique.configuration);
    noter(conf.echelleId);
    _liste(L.lire('productions')).forEach(function(p) { if (p) noter(p.echelleId); });
    _liste(L.lire('evaluationsSauvegardees')).forEach(function(e) { if (e) noter(e.echelleId); });
    return ids.map(function(id) { return _parId(L.biblio.echelles, id); }).filter(Boolean);
}

function _partieConfiguration(L, R) {
    var C = MOTS.configuration;
    var blocs = [];
    var pratique = _pratiqueDuGroupe(L);
    _phrasesDeLaPratique(pratique, R).forEach(function(p) { blocs.push({ type: 'texte', texte: p }); });
    var conf = _configurationCibles(pratique);
    if (conf) blocs = blocs.concat(_blocsDesCibles(_parId(L.lire('ensemblesCibles'), conf.ensembleCiblesId)));
    blocs = blocs.concat(_blocsDesEvaluations(L.lire('productions'), L.biblio.grilles, R));
    _echellesEmployees(L, pratique).forEach(function(e) { blocs = blocs.concat(_blocsDeLEchelle(e, R)); });
    if (blocs.length === 0) return blocs;
    blocs.push({ type: 'texte', texte: C.notePassage(R.pourcent(R.notePassage)) });
    blocs.push({ type: 'texte', texte: C.etatDuJour, discret: true });
    return blocs;
}

/* ===============================
   PARTIE 2 — LES RÉSULTATS DU GROUPE
   =============================== */

/** Les tranches : sous la note de passage, puis par dizaines jusqu'à 100. Chaque tranche : [min, max[ ; la dernière inclut 100. */
function tranchesDeNotes(notePassage, pourcent) {
    var R = MOTS.resultats;
    var p = Math.max(0, Math.min(100, Math.round(notePassage)));
    var tranches = [];
    if (p > 0) tranches.push({ min: 0, max: p, nom: R.sous(pourcent(p)) });
    var debut = p;
    while (debut < 100) {
        var fin = Math.min(100, (Math.floor(debut / 10) + 1) * 10);
        var derniere = fin >= 100;
        tranches.push({ min: debut, max: derniere ? 100.0001 : fin, nom: R.de(debut, pourcent(derniere ? 100 : fin - 1)) });
        debut = fin;
    }
    return tranches;
}

function _blocsDesNotesFinales(livrees, R) {
    var M = MOTS.resultats;
    var notes = [];
    var sansNote = 0;
    Object.keys(livrees).forEach(function(id) {
        var n = livrees[id] ? _nombre(livrees[id].note) : null;
        if (n === null) sansNote++; else notes.push(n);
    });
    if (notes.length === 0 && sansNote === 0) return [];
    var blocs = [{ type: 'sousTitre', texte: M.notesFinales }];
    if (notes.length > 0) {
        var tranches = tranchesDeNotes(R.notePassage, R.pourcent);
        blocs.push({
            type: 'tableau',
            entetes: [M.tranche, M.eleves],
            alignements: ['gauche', 'centre'],
            barres: 1,
            lignes: tranches.map(function(t) {
                return [t.nom, String(notes.filter(function(n) { return n >= t.min && n < t.max; }).length)];
            })
        });
        blocs.push({ type: 'texte', texte: M.moyenneMediane(R.note(_moyenne(notes)), R.note(_mediane(notes))) });
    }
    // Règle 2 : une note `null` est dite à part. Elle n'entre ni dans une tranche, ni dans la moyenne.
    if (sansNote > 0) blocs.push({ type: 'texte', texte: M.aucuneNote(sansNote) });
    return blocs;
}

/** Les copies qui comptent : les mêmes exclusions que l'application (diagnostiques, non recevables, remplacées, brouillons). */
function _copiesQuiComptent(L, R) {
    var toutes = _liste(L.lire('evaluationsSauvegardees')).filter(Boolean);
    return toutes.filter(function(e) {
        if (e.diagnostique === true || e.non_recevable) return false;
        return R.evaluationEntreDansLaNote ? R.evaluationEntreDansLaNote(e, toutes) : !e.remplaceeParId;
    });
}

function _blocsDesNotesParEvaluation(L, R, copies) {
    var M = MOTS.resultats;
    var productions = _liste(L.lire('productions'));
    var parProduction = {};
    var ordre = [];
    copies.forEach(function(e) {
        var n = _nombre(e.noteFinale);
        if (n === null) return;
        var id = String(e.productionId);
        if (!parProduction[id]) { parProduction[id] = { nom: _texte(e.productionNom), notes: [] }; ordre.push(id); }
        parProduction[id].notes.push(n);
    });
    // L'ordre des productions du cours d'abord ; une copie dont la production n'existe plus vient ensuite.
    var rangees = productions.map(function(p) { return p && String(p.id); }).filter(function(id) { return id && parProduction[id]; });
    ordre.forEach(function(id) { if (rangees.indexOf(id) === -1) rangees.push(id); });
    if (rangees.length === 0) return [];
    return [{
        type: 'tableau',
        entetes: [M.evaluation, M.copies, M.moyenne, M.mediane],
        alignements: ['gauche', 'centre', 'centre', 'centre'],
        lignes: rangees.map(function(id) {
            var p = _parId(productions, id);
            var x = parProduction[id];
            return [(p && _texte(p.titre)) || x.nom || id, String(x.notes.length), R.note(_moyenne(x.notes)), R.note(_mediane(x.notes))];
        })
    }];
}

/** L'échelle d'un identifiant, lue dans les bibliothèques du document (l'échelle d'une pratique d'avant #579 n'y est pas). */
function _echelleDe(L) {
    return function(id) { return _parId(L.biblio.echelles, id); };
}

/** L'objet suivi de chaque élève en mode « cibles » : le niveau retenu par la pratique, sans rien lire d'autre que le document. */
function _objetsParCibles(L, R, conf, eleves) {
    if (!R.NoteCibles || !R.EnsemblesCibles) return null;
    var ensemble = _parId(L.lire('ensemblesCibles'), conf.ensembleCiblesId);
    if (!ensemble) return null;
    var cibles = R.EnsemblesCibles.normaliserCibles(ensemble.cibles);
    var echelle = _parId(L.biblio.echelles, conf.echelleId);
    var inscriptions = _liste(L.lire('inscriptionsCibles'));
    var regle = R.NoteCibles.lireRegleRetenu(conf);
    return eleves.map(function(da) {
        var retenue = R.NoteCibles.retenirParCible({
            liste: inscriptions, da: da, ensembleId: ensemble.id, cibles: cibles, echelle: echelle,
            codeSansDonnee: conf.niveauSansDonnee == null ? '' : String(conf.niveauSansDonnee), regle: regle
        });
        return R.ObjetSuivi.lire({ mode: 'cibles', lectureCibles: { retenue: retenue, echelle: echelle || {} } }).objets;
    });
}

/** L'objet suivi de chaque élève en mode « critères » : ses copies qui comptent, lues par `ObjetSuivi`. */
function _objetsParCriteres(L, R, eleves, copies) {
    if (!R.CriteresDuCours) return null;
    var productions = _liste(L.lire('productions'));
    var grilles = _liste(L.biblio.grilles);
    var toutes = _liste(L.lire('evaluationsSauvegardees')).filter(Boolean);
    var correspondance = R.ObjectifsDesCriteres ? R.ObjectifsDesCriteres.creer({ productions: productions, grilles: grilles }) : null;
    var criteres = R.CriteresDuCours.lister({ productions: productions, grilles: grilles, evaluations: toutes });
    if (correspondance && R.ObjectifsDesCriteres.listerSuivis) {
        criteres = R.ObjectifsDesCriteres.listerSuivis({ criteres: criteres, correspondance: correspondance, productions: productions, grilles: grilles, evaluations: toutes });
    }
    var echelleDe = _echelleDe(L);
    return eleves.map(function(da) {
        return R.ObjetSuivi.lire({
            mode: 'criteres', da: da, criteres: criteres,
            evaluations: copies.filter(function(e) { return String(e.etudiantDA) === String(da); }),
            productions: productions, grilles: grilles, echelleDe: echelleDe,
            inscriptions: _liste(L.lire('inscriptionsCibles')), ensemblesCriteres: [],
            correspondance: correspondance
        }).objets;
    });
}

function _blocsDesObjetsSuivis(L, R, copies) {
    var M = MOTS.resultats;
    if (!R.ObjetSuivi) return [];
    var eleves = _liste(L.lire('groupeEtudiants')).map(function(e) { return e && e.da; }).filter(Boolean);
    if (eleves.length === 0) return [];
    var conf = _configurationCibles(_pratiqueDuGroupe(L));
    var parEleve = conf ? _objetsParCibles(L, R, conf, eleves) : _objetsParCriteres(L, R, eleves, copies);
    if (!parEleve) return [];
    var E = R.ObjetSuivi.ETATS;
    var comptes = {};
    var ordre = [];
    parEleve.forEach(function(objets) {
        _liste(objets).forEach(function(o) {
            if (!o || !o.id) return;
            if (!comptes[o.id]) { comptes[o.id] = { nom: _texte(o.nom) || o.id, force: 0, progression: 0, defi: 0, sansRepere: 0 }; ordre.push(o.id); }
            var c = comptes[o.id];
            if (o.etat === E.FORCE) c.force++;
            else if (o.etat === E.PROGRESSION) c.progression++;
            else if (o.etat === E.DEFI) c.defi++;
            else c.sansRepere++;
        });
    });
    // Un critère que personne n'a vu situé n'apprend rien : il ne paraît pas.
    var lus = ordre.map(function(id) { return comptes[id]; }).filter(function(c) { return c.force + c.progression + c.defi > 0; });
    if (lus.length === 0) return [];
    // Les plus réussis d'abord, puis les plus difficiles (consigne, § 2.3).
    lus.sort(function(a, b) { return (b.force - a.force) || (a.defi - b.defi) || a.nom.localeCompare(b.nom, 'fr'); });
    return [
        { type: 'sousTitre', texte: conf ? M.cibles : M.criteres },
        {
            type: 'tableau',
            entetes: [conf ? M.cible : M.critere, M.etats.force, M.etats.progression, M.etats.defi, M.etats.sansRepere],
            alignements: ['gauche', 'centre', 'centre', 'centre', 'centre'],
            lignes: lus.map(function(c) { return [c.nom, String(c.force), String(c.progression), String(c.defi), String(c.sansRepere)]; })
        },
        { type: 'texte', texte: M.ordre, discret: true }
    ];
}

function _partieResultats(L, R) {
    var M = MOTS.resultats;
    var blocs = [];
    var copies = _copiesQuiComptent(L, R);
    var livrees = L.lire('notesLivrees');
    var inscrites = !!livrees && typeof livrees === 'object' && !Array.isArray(livrees);
    if (inscrites) {
        blocs = blocs.concat(_blocsDesNotesFinales(livrees, R));
    } else {
        // Règle 2 : la clé absente (trimestre clos avant que « Clore » inscrive les notes). Rien n'est calculé à la place.
        var parEvaluation = _blocsDesNotesParEvaluation(L, R, copies);
        if (parEvaluation.length > 0) {
            blocs.push({ type: 'sousTitre', texte: M.parEvaluation });
            blocs.push({ type: 'texte', texte: M.notesAbsentes });
            blocs = blocs.concat(parEvaluation);
        }
    }
    return blocs.concat(_blocsDesObjetsSuivis(L, R, copies));
}

/* ===============================
   PARTIE 3 — TES RÉTROACTIONS
   =============================== */

/** Le critère dont ce code est un sous-critère, dans la grille de la copie ; '' sans lien (règle 5). */
function _critereDuCode(grille, numero) {
    if (!grille || numero === '') return '';
    var trouve = _liste(grille.criteres).filter(function(c) {
        return c && _liste(c.sousCriteres).some(function(sc) { return sc && sc.code !== undefined && sc.code !== null && String(sc.code).trim() === numero; });
    })[0];
    return trouve ? _texte(trouve.nom) : '';
}

function _grilleDeLaCopie(L, annotation) {
    var grilleId = '';
    _liste(L.lire('evaluationsSauvegardees')).forEach(function(e) {
        if (e && e.grilleId && e.productionId === annotation.productionId && e.etudiantDA === annotation.etudiantDA) grilleId = e.grilleId;
    });
    if (!grilleId) grilleId = (_parId(L.lire('productions'), annotation.productionId) || {}).grilleId || '';
    return _parId(L.biblio.grilles, grilleId);
}

function _partieRetroactions(L, R) {
    var M = MOTS.retroactions;
    var comptes = {};
    var ordre = [];
    function noter(cleUnique, fiche, copie, critere) {
        if (!comptes[cleUnique]) { comptes[cleUnique] = Object.assign({ poses: 0, copies: {}, criteres: [] }, fiche); ordre.push(cleUnique); }
        var c = comptes[cleUnique];
        c.poses++;
        c.copies[copie] = true;
        if (critere && c.criteres.indexOf(critere) === -1) c.criteres.push(critere);
    }
    _liste(L.lire('annotationsTravaux')).forEach(function(a, i) {
        if (!a || typeof a !== 'object') return;
        var grille = null;
        var grilleLue = false;
        var pages = _objet(a.pages);
        Object.keys(pages).forEach(function(p) {
            var page = _objet(pages[p]);
            _liste(page.tampons).forEach(function(t) {
                if (!t) return;
                var nom = _texte(t.nom) || _texte(t.texteTampon);
                if (!nom) return;   // un tampon dont il ne reste que l'identifiant ne se lit pas
                var phrase = _texte(t.phrase);
                var critere = (R.critereDuTampon && t.autocollantId) ? _texte(R.critereDuTampon(t.autocollantId)) : '';
                noter('t:' + (t.autocollantId || nom), { type: M.tampon, mots: phrase && phrase !== nom ? nom + ' : ' + phrase : nom }, i, critere);
            });
            _liste(page.codes).forEach(function(c) {
                if (!c || !c.id) return;
                var numero = _texte(c.numero) || String(c.id).replace(PREFIXE_CODE, '');
                var nom = _texte(c.nom);
                var retro = _texte(c.retroaction);
                if (!grilleLue) { grille = _grilleDeLaCopie(L, a); grilleLue = true; }
                // Un code que sa grille ne connaît plus porte un nom neutre (« Code 12 », js/codes-annotation.js) : il suffit.
                var neutre = !nom || nom === 'Code ' + numero;
                var mots = (neutre ? 'Code ' + numero : numero + '. ' + nom) + (retro && retro !== nom ? ' : ' + retro : '');
                noter('c:' + c.id + '|' + nom, { type: M.code, mots: mots }, i, _critereDuCode(grille, numero));
            });
        });
    });
    if (ordre.length === 0) return [];
    var rangees = ordre.map(function(k) { return comptes[k]; })
        .sort(function(a, b) { return (b.poses - a.poses) || (Object.keys(b.copies).length - Object.keys(a.copies).length) || a.mots.localeCompare(b.mots, 'fr'); })
        .slice(0, MAX_RETROACTIONS);
    return [
        { type: 'texte', texte: M.intro(rangees.length) },
        {
            type: 'tableau',
            entetes: [M.retroaction, M.type, M.poses, M.copies, M.critere],
            alignements: ['gauche', 'gauche', 'centre', 'centre', 'gauche'],
            lignes: rangees.map(function(c) {
                return [c.mots, c.type, String(c.poses), String(Object.keys(c.copies).length), c.criteres.length ? c.criteres.join(', ') : M.sansCritere];
            })
        }
    ];
}

/* ===============================
   PARTIE 4 — L'APPRÉCIATION DES ÉLÈVES
   =============================== */

function _partieAppreciation(appreciation, inclureCommentaires, R) {
    var M = MOTS.appreciation;
    var enr = appreciation;
    if (!enr || typeof enr !== 'object' || !R.chiffresDeLaQuestion) return [];
    var echelle = _liste(enr.echelle);
    var colonnes = echelle.filter(function(e) { return e && e.sens !== 'na' && e.sens !== 'aucune'; });
    var aNA = echelle.some(function(e) { return e && e.sens === 'na'; });
    var blocs = [];
    _liste(enr.sections).forEach(function(s) {
        var questions = _liste(s && s.questions);
        if (questions.length === 0) return;
        var titre = _texte(s.titre) || (s.id ? M.section(s.id) : '');
        if (titre) blocs.push({ type: 'sousTitre', texte: titre });
        var entetes = [M.question].concat(colonnes.map(function(c) { return _texte(c.libelle) || _texte(c.valeur); }), [M.enAccord]);
        if (aNA) entetes.push(M.na);
        blocs.push({
            type: 'tableau',
            entetes: entetes,
            alignements: ['gauche'].concat(colonnes.map(function() { return 'centre'; }), ['centre'], aNA ? ['centre'] : []),
            large: 0,
            lignes: questions.map(function(q) {
                var c = R.chiffresDeLaQuestion(q, echelle);
                var ligne = [(_texte(q.numero) ? _texte(q.numero) + '  ' : '') + _texte(q.texte)];
                c.parValeur.forEach(function(v) { ligne.push(v.nb + (v.pourcent === null ? '' : ' (' + R.pourcent(v.pourcent) + ')')); });
                // Règle 6 : le « % en accord », jamais une moyenne.
                ligne.push(c.pourcentAccord === null ? '\u2013' : R.pourcent(c.pourcentAccord));
                if (aNA) ligne.push(String(c.na));
                return ligne;
            })
        });
    });
    var commentaires = _objet(enr.commentaires);
    var textes = _liste(commentaires.textes).map(function(t) { return String(t === null || t === undefined ? '' : t).trim(); }).filter(Boolean);
    var avecCommentaires = inclureCommentaires !== false && textes.length > 0;
    if (blocs.length === 0 && !avecCommentaires) return [];
    var tete = [];
    if (_nombre(enr.nbBulletins) !== null) tete.push({ type: 'texte', texte: M.bulletins(enr.nbBulletins) });
    if (_nombre(enr.nbBulletinsSansAvis) > 0) tete.push({ type: 'texte', texte: M.sansAvis(enr.nbBulletinsSansAvis) });
    blocs = tete.concat(blocs);
    if (aNA && blocs.length > tete.length) blocs.push({ type: 'texte', texte: M.noteNA, discret: true });
    if (avecCommentaires) {
        blocs.push({ type: 'sousTitre', texte: M.commentaires(textes.length) });
        if (_texte(commentaires.question)) blocs.push({ type: 'texte', texte: _texte(commentaires.question), discret: true });
        blocs.push({ type: 'citations', textes: textes });
        if (_nombre(commentaires.nbEcartes) > 0) blocs.push({ type: 'texte', texte: M.ecartes(commentaires.nbEcartes), discret: true });
    }
    return blocs;
}

/* ===============================
   PARTIE 5 — TON BILAN
   =============================== */

function _likert(valeur, R) {
    var e = _liste(R.likert).filter(function(x) { return x && x.valeur === valeur; })[0];
    return e ? _texte(e.label) : (valeur === null || valeur === undefined ? '' : String(valeur));
}

/** Une réponse « oui / non, précise » ou un texte → ce qui se lit. */
function _reponseEnMots(v) {
    var M = MOTS.bilan;
    if (v && typeof v === 'object') {
        var precision = _texte(v.texte);
        if (v.oui !== true && v.oui !== false) return precision;
        return (v.oui ? M.oui : M.non) + (precision ? ' : ' + precision : '');
    }
    return (typeof v === 'string') ? v.trim() : '';
}

function _blocReponses(question, avant, apres, commentaire) {
    if (!avant && !apres && !commentaire) return null;
    return { type: 'reponses', question: _texte(question), avant: avant || '', apres: apres || '', commentaire: commentaire || '' };
}

function _blocsDuMiroir(blocA, R) {
    if (!blocA || blocA.actif === false) return [];
    return _liste(blocA.questions).filter(function(q) { return q && q.actif !== false; }).map(function(q) {
        var rep = _objet(q.reponses);
        return _blocReponses(q.texte, _likert(rep.avant, R), _likert(rep.apres, R), (typeof q.commentaire === 'string') ? q.commentaire.trim() : '');
    }).filter(Boolean);
}

function _blocsDesActivites(blocB, parcours) {
    if (!blocB || blocB.actif === false) return [];
    var blocs = [];
    var questions = _liste(blocB.questionsParDefaut).filter(function(q) { return q && q.actif !== false; });
    _liste(parcours && parcours.activites).forEach(function(activite) {
        if (!activite) return;
        var reponses = _objet(_objet(blocB.reponses)[activite.id]);
        questions.forEach(function(q) {
            var rep = _objet(reponses[q.id]);
            var bloc = _blocReponses(_texte(activite.titre) + ' : ' + _texte(q.texte), _reponseEnMots(rep.avant), _reponseEnMots(rep.apres), '');
            if (bloc) blocs.push(bloc);
        });
    });
    return blocs;
}

function _blocsDeLaSynthese(blocC) {
    if (!blocC || blocC.actif === false) return [];
    return _liste(blocC.questions).filter(function(q) { return q && q.actif !== false; }).map(function(q) {
        var rep = _objet(q.reponses);
        return _blocReponses(q.texte, _reponseEnMots(rep.avant), _reponseEnMots(rep.apres), '');
    }).filter(Boolean);
}

function _partieBilan(L, R) {
    var M = MOTS.bilan;
    var blocs = [];
    var retenu = _objet(L.lireFamille('portraitGroupe_gc_')).retenu;
    if (typeof retenu === 'string' && retenu.trim() !== '') {
        blocs.push({ type: 'sousTitre', texte: M.retenu });
        retenu.split(/\n\s*\n|\n/).map(function(p) { return p.trim(); }).filter(Boolean).forEach(function(p) { blocs.push({ type: 'texte', texte: p }); });
    }
    var reflexion = _objet(L.lire('autoreflexionBilan'));
    [
        [M.blocA, _blocsDuMiroir(reflexion.blocA, R)],
        [M.blocB, _blocsDesActivites(reflexion.blocB, L.lire('parcoursBilan'))],
        [M.blocC, _blocsDeLaSynthese(reflexion.blocC)]
    ].forEach(function(paire) {
        if (paire[1].length === 0) return;
        blocs.push({ type: 'sousTitre', texte: paire[0] });
        blocs = blocs.concat(paire[1]);
    });
    return blocs;
}

/* ===============================
   LE PORTRAIT
   =============================== */

/**
 * Le contenu du portrait d'un groupe-cours. PURE : ne lit aucun stockage, n'écrit rien.
 * @param {Object} q
 * @param {Object} q.document - le codex data anonymisé (`session.document`), fait en mémoire
 * @param {string} q.trimestre - l'identifiant du trimestre (jamais le trimestre actif par défaut)
 * @param {string} [q.dossier] - la clé du groupe dans `document.groupes` ; absente : le seul groupe
 * @param {Object} q.entete - { cours, nomCours, groupe, trimestre, date } : ce que l'appelant sait du groupe-cours
 * @param {Object} [q.appreciation] - l'enregistrement de l'appréciation, tel que gardé à l'import
 * @param {boolean} [q.inclureCommentaires] - faux : les commentaires des élèves ne paraissent pas
 * @param {Object} [q.regles] - pour un banc : les règles de l'application (voir `_regles`)
 */
function contenu(q) {
    q = q || {};
    var R = _regles(q.regles);
    var L = _lecteur(q);
    var e = _objet(q.entete);
    var T = MOTS.entete;
    var nbEleves = _liste(L.lire('groupeEtudiants')).length;

    var entete = [];
    var cours = [_texte(e.cours), _texte(e.nomCours)].filter(Boolean).join(' \u2013 ');
    if (cours) entete.push(cours);
    var ligne = [];
    if (_texte(e.groupe)) ligne.push(T.groupe(_texte(e.groupe)));
    if (_texte(e.trimestre)) ligne.push(_texte(e.trimestre));
    ligne.push(T.eleves(nbEleves));
    entete.push(ligne.join(' \u00b7 '));
    if (_texte(e.date)) entete.push(T.produit(_texte(e.date)));

    var parties = [
        { id: 'configuration', titre: MOTS.parties.configuration, blocs: _partieConfiguration(L, R) },
        { id: 'resultats', titre: MOTS.parties.resultats, blocs: _partieResultats(L, R) },
        { id: 'retroactions', titre: MOTS.parties.retroactions, blocs: _partieRetroactions(L, R) },
        { id: 'appreciation', titre: MOTS.parties.appreciation, blocs: _partieAppreciation(q.appreciation, q.inclureCommentaires, R) },
        { id: 'bilan', titre: MOTS.parties.bilan, blocs: _partieBilan(L, R) }
    // Règle 1 : une partie sans contenu ne paraît pas, titre compris.
    ].filter(function(p) { return p.blocs.length > 0; });

    return { titre: MOTS.titre, entete: entete, parties: parties };
}

/** Tout ce que le portrait écrit, en texte : ce que les essais relisent, et ce que le contrôle des noms relit. */
function enTexte(c) {
    var lignes = [c.titre].concat(c.entete);
    c.parties.forEach(function(p) {
        lignes.push(p.titre);
        p.blocs.forEach(function(b) {
            if (b.type === 'texte' || b.type === 'sousTitre') lignes.push(b.texte);
            else if (b.type === 'citations') b.textes.forEach(function(t) { lignes.push(t); });
            else if (b.type === 'tableau') {
                lignes.push(b.entetes.join(' | '));
                b.lignes.forEach(function(l) { lignes.push(l.join(' | ')); });
            } else if (b.type === 'reponses') {
                lignes.push(b.question);
                if (b.avant) lignes.push(MOTS.bilan.avant + ' : ' + b.avant);
                if (b.apres) lignes.push(MOTS.bilan.apres + ' : ' + b.apres);
                if (b.commentaire) lignes.push(MOTS.bilan.commentaire + ' : ' + b.commentaire);
            }
        });
    });
    return lignes.join('\n');
}

function _pourNomDeFichier(texte) {
    return String(texte || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase();
}

/** `portrait-<cours>-gr-<groupe>-<trimestre>-<date>.pdf` (SP8). `dateIso` : AAAA-MM-JJ. */
function nomDuFichier(e, trimestreId, dateIso) {
    var morceaux = ['portrait', _pourNomDeFichier(e && e.cours) || 'cours'];
    if (e && _texte(e.groupe)) morceaux.push('gr-' + _pourNomDeFichier(e.groupe));
    morceaux.push(_pourNomDeFichier(trimestreId) || 'trimestre');
    morceaux.push(String(dateIso || new Date().toISOString().split('T')[0]));
    return morceaux.join('-') + '.pdf';
}

/**
 * Les chemins du document anonymisé que le portrait écrit : un passage douteux qui s'y trouve se relit
 * avant de produire le portrait ; un autre (une rétroaction finale d'élève, une note d'intervention) n'y paraît pas.
 */
function cheminsLus() {
    return ['portraitGroupe_gc_', 'autoreflexionBilan', 'parcoursBilan', 'annotationsTravaux.tampons', 'annotationsTravaux.codes',
        'productions', 'ensemblesCibles', 'bibliotheques.grilles', 'bibliotheques.echelles', 'bibliotheques.pratiques'];
}

/**
 * Noms de tiers (25 déc. 2026, décision de Grégoire) — une suite « Prénom Nom » inconnue dans un commentaire d'élève.
 * Les commentaires du portrait restent ceux gardés à l'import, mot pour mot (SP2) : seul ce motif s'y relit, et seul
 * un passage que la personne a choisi de retirer y est retiré.
 */
var MOTIF_TIERS = 'tiers-possible';
var MOT_RETIRE = '[retiré]';

function _tiersDeCommentaire(passage, dossier) {
    if (!passage || passage.motif !== MOTIF_TIERS) return false;
    if (passage.dossier && dossier && passage.dossier !== dossier) return false;
    return String(passage.chemin || '').indexOf('appreciationEnseignement_gc_') === 0;
}

/**
 * Ce passage douteux paraîtrait-il dans le portrait de CE groupe ?
 * @param {Object} [options] - { inclureCommentaires: boolean } : sans les commentaires, leurs passages ne se relisent pas
 */
function passageLu(passage, dossier, options) {
    if (!passage) return false;
    if (passage.dossier && dossier && passage.dossier !== dossier) return false;
    if (_tiersDeCommentaire(passage, dossier)) return !(options && options.inclureCommentaires === false);
    var chemin = String(passage.chemin || '');
    return cheminsLus().some(function(c) { return chemin.indexOf(c) === 0; });
}

/**
 * L'appréciation gardée à l'import, où les noms de tiers que la relecture a fait retirer le sont. Rien d'autre n'y
 * change, et l'enregistrement reçu n'est pas touché. Un passage se retrouve par le texte qui le précède.
 * @param {Object|null} appreciation - l'enregistrement de l'appréciation
 * @param {Array} passages - `session.rapport.passages`, avec le choix fait pour chacun
 * @param {string} dossier - le dossier du groupe dans le document anonymisé
 */
function commentairesRelus(appreciation, passages, dossier) {
    var textes = appreciation && appreciation.commentaires && appreciation.commentaires.textes;
    if (!Array.isArray(textes)) return appreciation;
    var aRetirer = _liste(passages).filter(function(p) { return _tiersDeCommentaire(p, dossier) && p.choix && p.choix !== 'original'; });
    if (aRetirer.length === 0) return appreciation;
    var relus = textes.slice();
    // Du dernier au premier : le texte qui précède un passage porte encore, tel quel, les passages d'avant lui.
    aRetirer.slice().reverse().forEach(function(p) {
        var avant = String(p.avant || '').replace(/^…/, '');
        var cible = avant + p.mot;
        for (var i = 0; i < relus.length; i++) {
            var ou = typeof relus[i] === 'string' ? relus[i].indexOf(cible) : -1;
            if (ou === -1) continue;
            relus[i] = relus[i].substring(0, ou + avant.length) + MOT_RETIRE + relus[i].substring(ou + cible.length);
            return;
        }
    });
    return Object.assign({}, appreciation, { commentaires: Object.assign({}, appreciation.commentaires, { textes: relus }) });
}

window.PortraitTrimestre = {
    MOTS: MOTS,
    MAX_RETROACTIONS: MAX_RETROACTIONS,
    contenu: contenu,
    enTexte: enTexte,
    nomDuFichier: nomDuFichier,
    tranchesDeNotes: tranchesDeNotes,
    cheminsLus: cheminsLus,
    passageLu: passageLu,
    commentairesRelus: commentairesRelus
};

})();
