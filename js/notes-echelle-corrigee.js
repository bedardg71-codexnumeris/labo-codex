/* ===============================
   MODULE NOTES-ECHELLE-CORRIGEE — #1080 (3.114) et #1081 (4.45), 1.289 lot A (23 déc. 2026)

   CE QUI MANQUAIT. `modifierNiveauEchelle` (echelles.js) écrit un niveau champ par champ sans rien
   dire des évaluations. La note vit dans l'évaluation (`noteFinale`, `niveauFinal`), écrite à
   l'enregistrement : une évaluation verrouillée garde donc la note d'avant. #1173 le dit une copie
   à la fois (`ligneNoteRemise`) ; il manquait le signal du moment où l'échelle change.

   LES DÉCISIONS (consigne du 22 déc. 2026, Grégoire 21 h 48 à 21 h 50) :
   · le recalcul est PROPOSÉ, jamais automatique ; le compte est nommé avant le geste ;
   · les évaluations verrouillées sont MONTRÉES, note remise et note recalculée ; rien n'est coché
     d'avance ; seules les cochées changent, et elles restent verrouillées ;
   · l'écart peut aussi venir de la grille (SA1) : l'écran parle du « calcul actuel », comme #1173 ;
   · refusé dans un trimestre clos ; jamais A2025 ni H2026 (1er sept. 2026 : ces notes ne sont pas
     rouvertes, ni signalées) : là, rien n'est compté et la ligne ne paraît pas.

   UNE SEULE RÈGLE DE CALCUL : `noteDuCalculActuel` (evaluation-calcul.js), qui passe par
   `porteeDepuisEvaluation` et `noteDepuisPortee`, la part sans écran de `calculerNote`. L'échelle
   est résolue par `resoudreEchelleEvaluation`, forme `pratique-<id>` comprise (4.45).

   CE QUI EST ÉCRIT, ET RIEN D'AUTRE : `noteFinale`, `niveauFinal`, `ponderationCouverte`, et une
   entrée au journal de l'évaluation (`note_recalculee`, avec l'avant et l'après). `verrouillee`
   reste vrai. Une seule écriture dans la file (`modifierEtAnnoncer`) ; chaque évaluation est RELUE
   dans le mutateur : changée entre-temps, elle est laissée et comptée dans le message.
   Les captures hebdomadaires et les PDF déjà remis ne changent pas ; la fenêtre le dit.
   =============================== */

(function() {
'use strict';

var TRIMESTRES_FERMES = ['a2025', 'h2026'];   // 1er sept. 2026 : ces notes ne sont pas rouvertes

var MOTS = {
    voir: 'Voir ces évaluations',
    titre: 'Évaluations verrouillées et calcul actuel',
    intro: 'Ces évaluations sont verrouillées : elles gardent la note remise. Coche celles dont la note doit suivre le calcul actuel. Elles restent verrouillées.',
    pdf: 'Les PDF déjà remis gardent l\'ancienne note.',
    toutCocher: 'Tout cocher',
    recalculer: 'Recalculer les évaluations cochées',
    fermer: 'Fermer',
    clos: 'Ce trimestre est clos : ces notes ne peuvent pas être recalculées.',
    sansCalculTitre: 'Sans note au calcul actuel',
    sansCalculIntro: 'Le calcul actuel ne donne plus de note à ces évaluations. Elles gardent la note remise.',
    geste: 'Recalculer les notes'
};

var RAISONS = {
    grille: 'La grille est introuvable.',
    echelle: 'L\'échelle est introuvable ou n\'a plus de niveau.',
    vide: 'Aucun critère ne compte dans la note.'
};

/** « 12 évaluations verrouillées gardent une note différente de celle du calcul actuel. » */
function phraseDuCompte(n) {
    if (!n || n < 1) return '';
    return n === 1
        ? '1 évaluation verrouillée garde une note différente de celle du calcul actuel.'
        : n + ' évaluations verrouillées gardent une note différente de celle du calcul actuel.';
}

/** La raison d'une note qui ne se calcule plus, en une phrase. */
function phraseDeLaRaison(calcul) {
    if (calcul.raison === 'grille' || calcul.raison === 'echelle') return RAISONS[calcul.raison];
    // « vide » comme « incomplete » : ce que la portée met hors note dit pourquoi (tous les niveaux d'une copie peuvent avoir disparu).
    var hors = (calcul.portee && calcul.portee.criteresHorsNote) || [];
    if (!hors.length) return RAISONS.vide;
    var codes = hors.filter(function(c) { return c.motif === 'niveau-sans-valeur'; })
        .map(function(c) { return '« ' + c.niveau + ' »'; })
        .filter(function(v, i, t) { return t.indexOf(v) === i; });
    if (codes.length) {
        return (codes.length === 1 ? 'Le niveau ' : 'Les niveaux ') + codes.join(', ')
            + (codes.length === 1 ? ' n\'a plus de valeur dans l\'échelle.' : ' n\'ont plus de valeur dans l\'échelle.');
    }
    return 'Un critère de la grille ne compte plus dans la note : ' + hors.map(function(c) { return c.nom; }).join(', ') + '.';
}

function _trimestreFerme() {
    var t = (typeof window.obtenirTrimestreId === 'function') ? window.obtenirTrimestreId() : null;
    return !!t && TRIMESTRES_FERMES.indexOf(String(t).toLowerCase()) !== -1;   // même lecture que `_trimestreFerme` d'evaluation-calcul.js
}

/**
 * Le trimestre actif refuse-t-il l'écriture des évaluations ? La règle de modes.js elle-même
 * (`refuserSiTrimestreClos`), interrogée en mode discret : elle répond sans faire parler le témoin.
 */
function _trimestreClos() {
    return typeof window.refuserSiTrimestreClos === 'function'
        && window.refuserSiTrimestreClos(cle('evaluationsSauvegardees'), MOTS.geste, true) === true;
}

/**
 * L'évaluation nomme-t-elle cette échelle ? Directement, ou par une pratique qui la lit (`pratique-<id>`, 4.45).
 * @param {Array} pratiques - `pratiquesConfigurables` du trimestre
 */
function nommeCetteEchelle(evaluation, echelleId, pratiques) {
    var id = String((evaluation && evaluation.echelleId) || '');
    if (!id || !echelleId) return false;
    if (id === String(echelleId)) return true;
    if (id.indexOf('pratique-') !== 0) return false;
    var pratique = (pratiques || []).find(function(p) { return p && p.id === id.replace('pratique-', ''); });
    if (!pratique || !pratique.config || !pratique.config.echelle) return false;
    var lue = (typeof window.echelleLueDeLaPratique === 'function') ? window.echelleLueDeLaPratique(pratique) : pratique.config.echelle;
    return !!lue && String(lue.echelle_id || '') === String(echelleId);
}

/**
 * Une évaluation est-elle du lot ? Verrouillée, non remplacée, avec grille, hors travail en cours, et
 * porteuse d'une note. (SA2 : une évaluation non verrouillée suit le calcul à son prochain enregistrement.)
 */
function estCandidate(evaluation) {
    return !!evaluation && evaluation.verrouillee === true && !evaluation.remplaceeParId
        && evaluation.sansGrille !== true && evaluation.travailEnCours !== true
        && typeof evaluation.noteFinale === 'number' && isFinite(evaluation.noteFinale);
}

/**
 * Ce que le calcul actuel dit d'UNE évaluation candidate. Pure (les règles viennent de `outils`).
 * @returns {null|{genre: 'ecart'|'sansCalcul', ...}} null : rien à dire (même note à la précision
 *   affichée, ou grille entièrement en points)
 */
function examiner(evaluation, grille, echelle) {
    if (grille && typeof window.grilleEntierementEnPoints === 'function' && window.grilleEntierementEnPoints(grille)) return null;
    var calcul = window.noteDuCalculActuel(evaluation, grille, echelle);
    var base = {
        id: evaluation.id, etudiantDA: evaluation.etudiantDA, etudiantNom: evaluation.etudiantNom || '',
        productionNom: evaluation.productionNom || '', remise: evaluation.noteFinale, niveauRemis: evaluation.niveauFinal || ''
    };
    if (!calcul.calculable) return Object.assign(base, { genre: 'sansCalcul', raison: phraseDeLaRaison(calcul) });
    // La même comparaison que `ligneNoteRemise` : à la précision affichée, un écart d'arrondi n'est pas une autre note.
    if (window.formaterNotePourcentage(evaluation.noteFinale) === window.formaterNotePourcentage(calcul.pourcentage)) return null;
    return Object.assign(base, {
        genre: 'ecart', recalculee: calcul.pourcentage, niveauRecalcule: calcul.niveauGlobal,
        ponderationCouverte: calcul.portee.ponderationCouverte
    });
}

/** L'examen d'une évaluation avec les collections du trimestre (grille et échelle résolues ici). */
function _examinerDansLaBase(evaluation, grilles) {
    var grille = (grilles || []).find(function(g) { return g && g.id === evaluation.grilleId; }) || null;
    var echelle = window.resoudreEchelleEvaluation(evaluation.echelleId);
    return examiner(evaluation, grille, echelle);
}

/**
 * Les évaluations touchées par cette échelle : trimestre actif, tous cours compris. N'écrit rien.
 * @returns {{ecarts: Array, sansCalcul: Array}} vides dans A2025 et H2026
 */
function inventaire(echelleId) {
    var vide = { ecarts: [], sansCalcul: [] };
    if (!echelleId || _trimestreFerme()) return vide;
    var evaluations = db.getSync(cle('evaluationsSauvegardees'), []) || [];
    var grilles = db.getSync(cle('grillesTemplates'), []) || [];
    var pratiques = db.getSync(cle('pratiquesConfigurables'), []) || [];
    evaluations.forEach(function(e) {
        if (!estCandidate(e) || !nommeCetteEchelle(e, echelleId, pratiques)) return;
        var ligne = _examinerDansLaBase(e, grilles);
        if (!ligne) return;
        (ligne.genre === 'ecart' ? vide.ecarts : vide.sansCalcul).push(ligne);
    });
    var parNom = function(a, b) {
        return String(a.productionNom).localeCompare(String(b.productionNom), 'fr') || String(a.etudiantNom).localeCompare(String(b.etudiantNom), 'fr');
    };
    vide.ecarts.sort(parNom);
    vide.sansCalcul.sort(parNom);
    return vide;
}

/* ---------- La ligne de la fiche de l'échelle ---------- */

var _echelleOuverte = null;

/**
 * La ligne sous les niveaux : paraît quand le compte n'est pas zéro, se met à jour après chaque champ
 * (`afficherNiveauxEchelle` l'appelle). Pas de fenêtre à chaque frappe : un niveau se corrige en plusieurs champs.
 * @param {Object|null} echelle - null : la fiche se ferme, ou porte une échelle en création
 */
function rafraichirLigne(echelle) {
    _echelleOuverte = (echelle && echelle.id) ? echelle.id : null;
    var ligne = document.getElementById('ligneNotesEchelleCorrigee');
    var texte = document.getElementById('texteNotesEchelleCorrigee');
    if (!ligne || !texte) return;
    var n = 0;
    if (_echelleOuverte) {
        var inv = inventaire(_echelleOuverte);
        n = inv.ecarts.length + inv.sansCalcul.length;
    }
    texte.textContent = phraseDuCompte(n);
    ligne.classList.toggle('u-hide', n === 0);
}

/* ---------- La fenêtre ---------- */

function _creer(tag, classe, texte) {
    var el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texte != null) el.textContent = String(texte);
    return el;
}

/** Le nom à l'écran : la règle commune du mode anonymisé (`anonymiserNom`), sinon le nom enregistré. */
function _nomAffiche(ligne) {
    var anonyme = (typeof window.anonymiserNom === 'function') ? window.anonymiserNom(ligne.etudiantDA) : null;
    return anonyme || ligne.etudiantNom || '';
}

function _note(n) { return window.formaterNotePourcentage(n); }

function _tableau(lignes, avecCase) {
    var enveloppe = _creer('div', 'notes-echelle-defile');
    var table = _creer('table', 'tableau notes-echelle-tableau');
    var tr = _creer('tr');
    var entetes = avecCase ? ['Élève', 'Production', 'Note remise', 'Note recalculée', 'Recalculer'] : ['Élève', 'Production', 'Note remise', 'Raison'];
    entetes.forEach(function(t) { var th = _creer('th', null, t); th.setAttribute('scope', 'col'); tr.appendChild(th); });
    var thead = _creer('thead'); thead.appendChild(tr); table.appendChild(thead);
    var tbody = _creer('tbody');
    lignes.forEach(function(l) {
        var r = _creer('tr');
        r.appendChild(_creer('td', null, _nomAffiche(l)));
        r.appendChild(_creer('td', null, l.productionNom));
        r.appendChild(_creer('td', 'notes-echelle-note', _note(l.remise)));
        if (avecCase) {
            r.appendChild(_creer('td', 'notes-echelle-note', _note(l.recalculee)));
            var td = _creer('td', 'notes-echelle-case');
            var libelle = _creer('label', 'notes-echelle-cible');
            var boite = _creer('input');
            boite.type = 'checkbox';
            boite.checked = false;   // rien n'est coché d'avance
            boite.setAttribute('data-evaluation-id', l.id);
            boite.setAttribute('aria-label', 'Recalculer la note de ' + _nomAffiche(l) + ', ' + l.productionNom);
            libelle.appendChild(boite);
            td.appendChild(libelle);
            r.appendChild(td);
        } else {
            r.appendChild(_creer('td', null, l.raison));
        }
        tbody.appendChild(r);
    });
    table.appendChild(tbody);
    enveloppe.appendChild(table);
    return enveloppe;
}

/** La fenêtre : la liste, les cases, le bouton. Rend la promesse de sa fermeture. */
function ouvrir(echelleId) {
    var id = (typeof echelleId === 'string' && echelleId) ? echelleId : _echelleOuverte;
    if (!id) return Promise.resolve();
    var inv = inventaire(id);
    var clos = _trimestreClos();
    var focusPrecedent = document.activeElement || null;

    return new Promise(function(resolve) {
        var fond = _creer('div', 'modal-overlay actif');
        fond.id = 'overlay-notes-echelle-corrigee';
        fond.setAttribute('role', 'presentation');
        var modal = _creer('div', 'modal-contenu notes-echelle-modal');
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('aria-labelledby', 'notes-echelle-titre');
        var titre = _creer('h3', 'modal-titre', MOTS.titre);
        titre.id = 'notes-echelle-titre';
        modal.appendChild(titre);

        var section = _creer('div', 'modal-section');
        var cases = [];
        var toutCocher = null;
        if (inv.ecarts.length) {
            section.appendChild(_creer('p', null, MOTS.intro));
            section.appendChild(_creer('p', 'notes-echelle-pdf', MOTS.pdf));
            if (clos) {
                var pClos = _creer('p', 'notes-echelle-clos', MOTS.clos);
                pClos.setAttribute('role', 'status');
                section.appendChild(pClos);
            } else {
                var lib = _creer('label', 'ui-dialogue-case notes-echelle-tout');
                toutCocher = _creer('input');
                toutCocher.type = 'checkbox';
                toutCocher.checked = false;
                lib.appendChild(toutCocher);
                lib.appendChild(_creer('span', null, MOTS.toutCocher));
                section.appendChild(lib);
            }
            var bloc = _tableau(inv.ecarts, true);
            cases = Array.prototype.slice.call(bloc.querySelectorAll('input[type="checkbox"]'));
            if (clos) cases.forEach(function(c) { c.disabled = true; });
            section.appendChild(bloc);
        }
        if (inv.sansCalcul.length) {
            section.appendChild(_creer('h4', 'notes-echelle-sous-titre', MOTS.sansCalculTitre));
            section.appendChild(_creer('p', null, MOTS.sansCalculIntro));
            section.appendChild(_tableau(inv.sansCalcul, false));
        }
        modal.appendChild(section);

        var actions = _creer('div', 'modal-actions');
        var btnFermer = _creer('button', 'btn btn-neutre', MOTS.fermer);
        btnFermer.type = 'button';
        var btnRecalculer = _creer('button', 'btn btn-principal', MOTS.recalculer);
        btnRecalculer.type = 'button';
        btnRecalculer.disabled = true;   // inactif sans case cochée
        actions.appendChild(btnFermer);
        if (inv.ecarts.length && !clos) actions.appendChild(btnRecalculer);
        modal.appendChild(actions);
        fond.appendChild(modal);

        function cochees() { return cases.filter(function(c) { return c.checked; }); }
        function accorder() {
            var n = cochees().length;
            btnRecalculer.disabled = n === 0;
            if (toutCocher) {
                toutCocher.checked = n > 0 && n === cases.length;
                toutCocher.indeterminate = n > 0 && n < cases.length;
            }
        }
        var termine = false;
        function fermer() {
            if (termine) return;
            termine = true;
            document.removeEventListener('keydown', surTouche, true);
            fond.remove();
            if (focusPrecedent && typeof focusPrecedent.focus === 'function') { try { focusPrecedent.focus(); } catch (e) { /* détaché */ } }
            resolve();
        }
        function surTouche(e) { if (e.key === 'Escape') { e.preventDefault(); fermer(); } }

        cases.forEach(function(c) { c.addEventListener('change', accorder); });
        if (toutCocher) toutCocher.addEventListener('change', function() {
            var etat = toutCocher.checked;
            cases.forEach(function(c) { c.checked = etat; });
            accorder();
        });
        btnFermer.addEventListener('click', fermer);
        fond.addEventListener('click', function(e) { if (e.target === fond) fermer(); });
        document.addEventListener('keydown', surTouche, true);
        btnRecalculer.addEventListener('click', async function() {
            var ids = cochees().map(function(c) { return c.getAttribute('data-evaluation-id'); });
            var attendues = inv.ecarts.filter(function(l) { return ids.indexOf(l.id) !== -1; });
            if (!attendues.length) return;
            btnRecalculer.disabled = true;
            var fait = await recalculer(attendues);
            if (fait) fermer(); else accorder();
        });

        document.body.appendChild(fond);
        btnFermer.focus();
    });
}

/* ---------- L'écriture ---------- */

/** « 3 notes recalculées. » et, s'il y a lieu, ce qui a été laissé. */
function messageDuRecalcul(changees, laissees) {
    var phrases = [];
    if (changees > 0) phrases.push(changees === 1 ? '1 note recalculée.' : changees + ' notes recalculées.');
    else phrases.push('Aucune note recalculée.');
    if (laissees > 0) {
        phrases.push(laissees === 1
            ? '1 évaluation a changé entre-temps : elle garde sa note.'
            : laissees + ' évaluations ont changé entre-temps : elles gardent leur note.');
    }
    return phrases.join(' ');
}

/**
 * Le mutateur : pour chaque ligne cochée, l'évaluation est relue ; elle ne change que si elle est encore
 * celle que l'écran a montrée (verrouillée, même note remise) et que le calcul actuel redonne la note
 * annoncée. Sinon elle est laissée, et comptée. Rend `undefined` quand rien ne change.
 */
function appliquer(evaluations, attendues, grilles, compte) {
    (attendues || []).forEach(function(attendue) {
        var e = (evaluations || []).find(function(x) { return x && x.id === attendue.id; });
        var ligne = (e && estCandidate(e) && e.noteFinale === attendue.remise) ? _examinerDansLaBase(e, grilles) : null;
        if (!ligne || ligne.genre !== 'ecart' || _note(ligne.recalculee) !== _note(attendue.recalculee)) {
            compte.laissees++;
            return;
        }
        var avant = { noteFinale: e.noteFinale, niveauFinal: e.niveauFinal, ponderationCouverte: (e.ponderationCouverte === undefined) ? null : e.ponderationCouverte };
        e.noteFinale = ligne.recalculee;
        e.niveauFinal = ligne.niveauRecalcule;
        e.ponderationCouverte = ligne.ponderationCouverte;
        var apres = { noteFinale: e.noteFinale, niveauFinal: e.niveauFinal, ponderationCouverte: e.ponderationCouverte };
        if (window.Journal && typeof window.Journal.ajouterEntree === 'function') {
            window.Journal.ajouterEntree(e, window.Journal.ACTIONS.NOTE_RECALCULEE, { avant: avant, apres: apres });
        }
        compte.changees++;
    });
    return compte.changees > 0 ? evaluations : undefined;
}

/**
 * Le geste : codex proposé avant, UNE écriture dans la file, puis le message. Refusé dans un trimestre clos
 * (`modifierEtAnnoncer` le dit par le témoin).
 * @param {Array} attendues - les lignes de l'inventaire cochées à l'écran
 * @returns {Promise<boolean>} true si l'écriture a eu lieu ou si rien ne restait à écrire
 */
async function recalculer(attendues) {
    if (!attendues || !attendues.length || _trimestreFerme()) return false;
    // Trimestre clos : refusé AVANT de proposer le codex, et dit par le témoin (la règle de modes.js).
    if (typeof window.refuserSiTrimestreClos === 'function' && window.refuserSiTrimestreClos(cle('evaluationsSauvegardees'), MOTS.geste)) return false;
    if (typeof Codex !== 'undefined' && !(await Codex.proposerAvantSuppression('recalculNotes'))) return false;

    var compte = { changees: 0, laissees: 0 };
    var grilles = db.getSync(cle('grillesTemplates'), []) || [];
    try {
        await modifierEtAnnoncer(cle('evaluationsSauvegardees'), function(lues) {
            compte.changees = 0;
            compte.laissees = 0;
            return appliquer(lues || [], attendues, grilles, compte);
        }, [], { geste: MOTS.geste });
    } catch (erreur) {
        return false;   // le témoin a dit l'échec
    }
    var message = messageDuRecalcul(compte.changees, compte.laissees);
    if (window.notifications) {
        if (compte.laissees > 0) window.notifications.warning(message);
        else window.notifications.succes(message);
    }
    rafraichirLigne(_echelleOuverte ? { id: _echelleOuverte } : null);
    return true;
}

window.NotesEchelleCorrigee = {
    inventaire: inventaire,
    examiner: examiner,
    estCandidate: estCandidate,
    nommeCetteEchelle: nommeCetteEchelle,
    phraseDuCompte: phraseDuCompte,
    phraseDeLaRaison: phraseDeLaRaison,
    messageDuRecalcul: messageDuRecalcul,
    appliquer: appliquer,
    rafraichirLigne: rafraichirLigne,
    ouvrir: ouvrir,
    recalculer: recalculer,
    MOTS: MOTS
};
window.voirEvaluationsEchelleCorrigee = function() { return ouvrir(); };

})();
