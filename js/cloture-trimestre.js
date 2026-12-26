/* ===============================
   CLÔTURE D'UN TRIMESTRE — LE GESTE EN TROIS ÉTAPES (1.293, lot D)
   ===============================
   « Clore » (bibliothèque des trimestres) ouvre cette fenêtre au lieu d'une simple confirmation :

     0. (24 déc. 2026) inscrire la note finale livrée dans Léa pour chaque élève : la liste part de la dernière
        note calculée (`indicesCP`) ou de la note retenue ; une note corrigée DEVIENT la note retenue (une seule
        note officielle, décision de Grégoire, 9 h 54) ; « Clore » range la liste dans `<id>_notesLivrees` ;
     1. garder un codex data anonymisé (préparer, relire les passages douteux, enregistrer) — ou le
        refuser exprès ;
     2. les services adaptés et la mesure d'aide (`sa`, `caf`) sont effacés des fiches, D'OFFICE
        (décision de Grégoire, 24 déc. 2026, 8 h 40 : la case à décocher du 23 déc. est retirée) ;
     3. clore.

   CE QUI TIENT L'ORDRE
   - On clôt toujours un trimestre qu'on a QUITTÉ (`archiverTrimestre` refuse le trimestre actif). Rien
     ici ne lit donc par `cle()` ni par un calcul : tout se lit par `<id>_…` (`Reserve.lireGroupeCoursEnBase`).
   - Le fichier garde `sa` et `caf` : il se fait AVANT l'effacement. « Clore » reste éteint tant que
     l'étape 1 n'est ni réussie (« Il y est ») ni refusée exprès.
   - Rien n'est écrit dans le trimestre avant « Clore ». Annuler, à n'importe quel moment, ne laisse donc
     rien à moitié fait (un fichier déjà enregistré reste dans les Téléchargements : il est hors de Luciole).
   - « Clore » efface puis clôt. Si la clôture est refusée, les fiches sont remises comme elles étaient.

   LES NOTES. Aucune note n'est recalculée ici : les calculs lisent le trimestre actif, et
   `simulerIndices(da, pratiqueId, donnees)` n'injecte que les évaluations et les productions (la pratique,
   les échelles et le groupe viendraient d'un AUTRE trimestre). Le fichier porte ce que le trimestre a
   enregistré quand il était ouvert (`indicesCP`, `notesRetenues`). Voir le rapport du lot.

   Dépendances : db.js, trimestres.js (obtenirTrimestres, archiverTrimestre), reserve.js
   (listerGroupesVersables, lireGroupeCoursEnBase), codex-data-anonyme.js, fichier-sortant.js, taille-fichier.js, ui-dialogues.js.
   Globale écrite : `pseudonymeCodexData` (le pseudonyme de l'enseignant·e, gardé d'un fichier à l'autre).
   Au registre `trimestres`, le champ `codexDataAnonyme` d'un trimestre clos dit quel fichier a été enregistré à « Clore ».
*/
(function() {
'use strict';

var CLE_PSEUDONYME = 'pseudonymeCodexData';

/* ===============================
   LES MOTS DE L'ÉCRAN — validés par Grégoire le 23 déc. 2026, 18 h 06 (rapport du lot D, D-T1 à D-T24)
   `notes` et les numéros des étapes (la liste des notes est devenue l'étape 1) : validés par Grégoire le
   24 déc. 2026, 10 h 21 (rapport des notes livrées, N1 à N12 et N-S1 à N-S7).
   `etape2`, `effacerDOffice`, `effacerSansFichier` : validés par Grégoire le 25 déc. 2026, 9 h 29.
   =============================== */
var MOTS = {
    titre: function(nom) { return 'Clore le trimestre « ' + nom + ' »'; },
    intro: 'Un trimestre clos passe en lecture seule. Tu peux le rouvrir par le bouton « Rouvrir ».',

    notes: {
        etape: '1. Les notes finales',
        aide: 'Inscris pour chaque élève la note que tu as livrée dans Léa. Chaque champ part de la note que tu as déjà fixée ou, sinon, de la dernière note que Luciole a calculée. Une note que tu corriges ici devient la note retenue de l\'élève. Laisse le champ vide si aucune note n\'a été livrée.',
        chargement: 'Lecture des notes…',
        calculee: function(note) { return 'Calculée : ' + note; },
        sansCalcul: 'Aucune note calculée',
        champ: function(nom) { return 'Note livrée, ' + nom; },
        confirmer: 'Confirmer les notes',
        illisible: function(nom) { return nom + ' : écris une note de 0 à 100, au dixième au plus (par exemple 59,5), ou vide le champ.'; },
        refus: 'Les notes n\'ont pas pu être enregistrées.',
        confirmees: function(c) {
            return 'Notes confirmées : ' + c.eleves + (c.eleves > 1 ? ' élèves' : ' élève') + ', dont ' + c.fixees + (c.fixees > 1 ? ' notes fixées par toi' : ' note fixée par toi')
                + (c.vides ? ' et ' + c.vides + ' sans note' : '') + '.';
        },
        revoir: 'Revoir les notes',
        attente: 'Confirme d\'abord les notes : le fichier les porte.'
    },

    etape1: '2. Garder un codex data anonymisé',
    etape1Aide: 'Un fichier pour la recherche : les évaluations, les rétroactions et les indices du trimestre, sans nom ni DA. Chaque élève y porte un identifiant tiré au hasard, que rien ne relie à sa fiche. Le fichier garde les services adaptés et la mesure d\'aide.',
    pseudonyme: 'Ton pseudonyme dans le fichier',
    pseudonymeAide: 'Il remplace ton nom partout. Garde le même d\'un trimestre à l\'autre pour que tes fichiers se suivent.',
    preparer: 'Préparer le fichier',
    refuser: 'Ne pas garder de fichier',
    preparation: 'Préparation du fichier…',
    bilan: function(eleves, groupes) {
        return 'Fichier prêt : ' + eleves + (eleves > 1 ? ' élèves' : ' élève') + ', ' + groupes + (groupes > 1 ? ' groupes' : ' groupe') + '.';
    },
    passagesTitre: function(n) { return n > 1 ? n + ' passages à relire' : '1 passage à relire'; },
    passagesAide: 'Dans les textes, ces mots sont peut-être des noms. Pour chacun, dis ce qu\'il devient dans le fichier.',
    aucunPassage: 'Aucun passage douteux dans les textes.',
    motifs: {
        'minuscule': 'Ce mot est aussi le nom de quelqu\'un du groupe. Écrit sans majuscule, il est laissé.',
        'mot-courant': 'Ce nom est remplacé, mais il s\'écrit ailleurs comme un mot courant.',
        'nom-possible': 'Ce mot suit une salutation : c\'est peut-être le nom de quelqu\'un.'
    },
    choix: {
        original: function(mot) { return 'Laisser « ' + mot + ' »'; },
        remplace: function(propose) { return 'Remplacer par « ' + propose + ' »'; },
        masque: 'Retirer le mot'
    },
    limites: 'Anonymisé ne veut pas dire sans risque : un texte peut désigner quelqu\'un sans le nommer, et dans un petit groupe une combinaison rare peut suffire à le reconnaître. Relis le fichier avant de le partager.',
    enregistrer: 'Enregistrer le fichier',
    fichierEnregistre: function(nom) { return 'Fichier enregistré : ' + nom; },
    fichierRefuse: 'Aucun fichier gardé : c\'est ton choix.',
    revenir: 'Préparer un fichier quand même',

    etape2: '3. Les services adaptés et la mesure d\'aide sont effacés',
    effacerDOffice: 'Clore efface ces deux renseignements des fiches des élèves de ce trimestre. Ils servent pendant le trimestre ; une fois le trimestre clos, Luciole ne les garde pas.',
    effacerSansFichier: 'Tu ne gardes pas de fichier anonymisé : ces deux renseignements ne seront gardés nulle part.',
    effacerAide: 'Les codex et les archives déjà enregistrés gardent ces renseignements. Les dossiers des services d\'aide ne sont pas touchés. Rouvrir le trimestre ne ramène pas ce qui est effacé.',
    effacerAttente: 'Décide d\'abord du fichier : il garde ces renseignements, il doit donc être fait avant.',

    etape3: '4. Clore',
    annuler: 'Annuler',
    clore: 'Clore',
    clos: function(nom) { return 'Trimestre « ' + nom + ' » clos.'; },
    closEtEfface: function(nom, n) {
        return 'Trimestre « ' + nom + ' » clos. Services adaptés et mesure d\'aide effacés de ' + n + (n > 1 ? ' fiches.' : ' fiche.');
    },

    erreurs: {
        introuvable: 'Trimestre non trouvé',
        pseudonymeManquant: 'Écris un pseudonyme d\'au moins deux lettres.',
        pseudonymeIdentifiant: 'Ce pseudonyme porte un nom du trimestre (le tien, celui d\'un·e collègue ou d\'un·e élève). Choisis-en un autre.',
        aucunEleve: 'Ce trimestre n\'a aucun élève : il n\'y a pas de fichier à préparer.',
        fuite: 'Le fichier n\'est pas enregistré : il porte encore un nom ou un DA. Revois les passages laissés tels quels.',
        preparation: 'Le fichier n\'a pas pu être préparé. Rien n\'est changé dans le trimestre.',
        nonEnregistre: 'Le fichier n\'est pas compté comme enregistré. Tu peux l\'enregistrer de nouveau.'
    }
};

/* ===============================
   LA LOGIQUE (sans écran)
   =============================== */

function _trimestre(id) {
    var liste = typeof window.obtenirTrimestres === 'function' ? window.obtenirTrimestres() : [];
    return (liste || []).filter(function(t) { return t && t.id === id; })[0] || null;
}

function pseudonymeGarde() {
    var p = window.db.getSync(CLE_PSEUDONYME, '');
    return typeof p === 'string' ? p : '';
}

/**
 * Prépare le codex data anonymisé d'un trimestre NOMMÉ, sans rien écrire. Rend la session du moteur
 * (`CodexDataAnonyme.construire`). Erreurs à code : 'pseudonyme-manquant', 'pseudonyme-identifiant', 'aucun-eleve'.
 */
/** Ce que chaque groupe-cours du trimestre NOMMÉ tient en base (les groupes sans élève sont laissés). */
async function _lectures(id) {
    var groupes = window.Reserve.listerGroupesVersables(id) || [];
    var lectures = [];
    for (var i = 0; i < groupes.length; i++) {
        var lue = await window.Reserve.lireGroupeCoursEnBase(id, groupes[i].id);
        if (lue && lue.nombreEtudiants > 0) lectures.push({ meta: lue.meta, donnees: lue.donnees, dossier: lue.dossier });
    }
    return lectures;
}

/* ===============================
   LES NOTES LIVRÉES (24 déc. 2026)
   Rien n'est calculé ici : la note « calculée » est celle que l'application a ENREGISTRÉE la dernière fois que le
   groupe était ouvert (`indicesCP[da].actuel.P`). Elle peut être en retard : c'est pourquoi la liste se montre.
   =============================== */

var CLE_NOTES = 'notesLivrees';
var MEME_NOTE = 0.05;   // deux notes au dixième sont la même sous cet écart

function _nombre(v) { return typeof v === 'number' && isFinite(v) ? v : null; }

function _noteCalculeeGardee(indices, da) {
    var a = indices && indices[da] && indices[da].actuel;
    return a && a.noteConstructible !== false ? _nombre(a.P) : null;
}

/**
 * La liste des élèves du trimestre, par groupe, avec la note calculée gardée et la note retenue.
 * @returns {Promise<Array<{dossier: string, titre: string, eleves: Array<{da, nom, calculee, retenue}>}>>}
 */
async function listeDesNotes(id) {
    var lectures = await _lectures(id);
    return lectures.map(function(l) {
        var d = l.donnees || {};
        var indices = d[id + '_indicesCP'] || {};
        var retenues = d[id + '_notesRetenues'] || {};
        var fiches = Array.isArray(d[id + '_groupeEtudiants']) ? d[id + '_groupeEtudiants'] : [];
        return {
            dossier: l.dossier,
            titre: [l.meta.cours, l.meta.groupe ? 'groupe ' + l.meta.groupe : ''].filter(Boolean).join(', '),
            eleves: fiches.filter(function(f) { return f && f.da; }).map(function(f) {
                var da = String(f.da);
                return {
                    da: da,
                    nom: [f.prenom, f.nom].filter(Boolean).join(' ') || da,
                    calculee: _noteCalculeeGardee(indices, da),
                    retenue: _nombre(retenues[da] && retenues[da].note)
                };
            })
        };
    });
}

/** Ce qu'une saisie devient pour UN élève : la note livrée, et le changement à porter à sa note retenue (ou null). */
function _noteLivreeDUnEleve(e, saisie) {
    var avait = e.retenue !== null;
    if (saisie === null) return { livree: { note: null, retenue: false }, changement: avait ? { note: null, calculee: e.calculee } : null };
    if (e.calculee !== null && Math.abs(saisie - e.calculee) < MEME_NOTE) {
        // La note livrée est la note calculée : aucune note retenue n'a lieu d'être (une ancienne est retirée).
        return { livree: { note: saisie, retenue: false }, changement: avait ? { note: null, calculee: e.calculee } : null };
    }
    var meme = avait && Math.abs(e.retenue - saisie) < MEME_NOTE;
    return { livree: { note: saisie, retenue: true }, changement: meme ? null : { note: saisie, calculee: e.calculee } };
}

/**
 * Pure. Des saisies ({ [da]: nombre | null }) à ce qui s'écrit : `livrees` (la liste gardée à « Clore »),
 * `changements` (ce que la note retenue doit devenir), `compte` (ce que la fenêtre dit).
 */
function notesLivreesDe(liste, saisies) {
    var livrees = {};
    var changements = {};
    var compte = { eleves: 0, fixees: 0, vides: 0 };
    (liste || []).forEach(function(g) {
        g.eleves.forEach(function(e) {
            var s = saisies && Object.prototype.hasOwnProperty.call(saisies, e.da) ? _nombre(saisies[e.da]) : null;
            var r = _noteLivreeDUnEleve(e, s);
            livrees[e.da] = r.livree;
            if (r.changement) changements[e.da] = r.changement;
            compte.eleves++;
            if (r.livree.retenue) compte.fixees++;
            if (r.livree.note === null) compte.vides++;
        });
    });
    return { livrees: livrees, changements: changements, compte: compte };
}

/**
 * Confirme la liste : les notes corrigées deviennent des notes retenues (par leur propriétaire, `note-retenue.js`).
 * La liste elle-même ne s'écrit qu'à « Clore » (`clore`, `options.notes`).
 */
async function confirmerNotes(id, liste, saisies) {
    var r = notesLivreesDe(liste, saisies);
    if (Object.keys(r.changements).length > 0) {
        var ok = await window.NoteRetenue.fixerPlusieurs(id, r.changements);
        if (!ok) throw _erreur('notes-refusees');
    }
    return r;
}

/**
 * @param {Object} [notes] - les notes livrées confirmées ({ [da]: { note, retenue } }) : le fichier les porte, alors
 *        que la base ne les reçoit qu'à « Clore ».
 */
async function preparerFichier(id, pseudonyme, notes) {
    var p = String(pseudonyme || '').trim();
    if (p.length < 2) throw _erreur('pseudonyme-manquant');
    var lectures = await _lectures(id);
    if (lectures.length === 0) throw _erreur('aucun-eleve');
    // Comme la Réserve le fait pour une clé par DA : chaque groupe ne reçoit que les notes de SES élèves.
    if (notes) lectures.forEach(function(l) { l.donnees = Object.assign({}, l.donnees, _objet(id + '_' + CLE_NOTES, _notesDuGroupe(l.donnees[id + '_groupeEtudiants'], notes))); });
    return window.CodexDataAnonyme.construire(lectures, { pseudonyme: p, reglages: reglagesDeLaPratique() });
}

/**
 * Les réglages communs à tous les trimestres qui retracent la pratique (24 déc. 2026) : la palette de tampons au
 * complet, la liste des codes, les seuils d'interprétation. Lus par les lecteurs de l'application, sans rien écrire ;
 * un lecteur absent laisse simplement sa part de côté.
 */
function reglagesDeLaPratique() {
    var T = window.travauxOutils;
    var C = window.codesAnnotation;
    var r = {};
    if (T && typeof T.obtenirAutocollants === 'function' && typeof T.figerTamponsDeLaCopie === 'function') {
        var ids = T.obtenirAutocollants().map(function(a) { return a.id; });
        // Le lecteur des tampons rend ce qu'un tampon est maintenant (nom, phrase, catégorie) ; les jetons n'y sont pas.
        var lus = T.figerTamponsDeLaCopie({ pages: { 0: { stickers: ids.map(function(id) { return { autocollantId: id }; }) } } }, null);
        var mots = (lus && lus.tampons) || {};
        r.tampons = ids.filter(function(id) { return !!mots[id]; }).map(function(id) {
            return { id: id, nom: mots[id].nom, phrase: mots[id].phrase, categorie: mots[id].nomCategorie };
        });
    }
    if (C && typeof C.listeCodes === 'function') {
        r.codes = C.listeCodes(null).map(function(c) { return { id: c.id, numero: c.numero, nom: c.nom, retroaction: c.retroaction }; });
    }
    if (typeof window.chargerSeuilsInterpretation === 'function') r.seuilsInterpretation = window.chargerSeuilsInterpretation();
    return r;
}

function _notesDuGroupe(fiches, notes) {
    var siennes = {};
    (Array.isArray(fiches) ? fiches : []).forEach(function(f) {
        if (f && f.da && Object.prototype.hasOwnProperty.call(notes, String(f.da))) siennes[String(f.da)] = notes[String(f.da)];
    });
    return siennes;
}

function _objet(nom, valeur) { var o = {}; o[nom] = valeur; return o; }

function _erreur(code) {
    var e = new Error(code);
    e.code = code;
    return e;
}

function nomDuFichier(id, session) {
    return 'codex-data-anonyme-' + id + '-' + session.document.metadata.date_extraction + '.json';
}

/** Les fiches telles qu'elles seraient après l'effacement, et combien en portaient. Ne touche à rien. */
function _fichesSansMesures(fiches) {
    var touchees = 0;
    var nettes = fiches.map(function(f) {
        if (!f || typeof f !== 'object' || (!f.sa && !f.caf)) return f;
        touchees++;
        return Object.assign({}, f, { sa: '', caf: '' });
    });
    return { fiches: nettes, touchees: touchees };
}

/** Écrit au registre, sur le trimestre nommé, le fichier anonymisé enregistré à « Clore » (son nom, sa date : rien d'un élève). */
function _noterLeFichier(id, nomFichier) {
    var liste = window.obtenirTrimestres() || [];
    var t = liste.filter(function(x) { return x && x.id === id; })[0];
    if (!t) return;
    t.codexDataAnonyme = { nom: String(nomFichier), date: new Date().toISOString().split('T')[0] };
    window.db.setSync('trimestres', liste);
}

function _remettre(nomCle, avant) {
    if (avant === null || avant === undefined) window.db.removeSync(nomCle);
    else window.db.setSync(nomCle, avant);
}

/**
 * Clôt le trimestre. Vide TOUJOURS d'abord `sa` et `caf` des fiches de `<id>_groupeEtudiants` (24 déc. 2026).
 * Si la clôture est refusée, les fiches sont remises comme elles étaient : rien n'est fait à moitié.
 * `options.fichier` : le nom du fichier anonymisé enregistré, noté au registre.
 * `options.notes` : les notes livrées confirmées, rangées dans `<id>_notesLivrees`.
 * @returns {Object} le résultat d'`archiverTrimestre`, plus `effaces` (le nombre de fiches vidées)
 */
/** Vide `sa` et `caf` des fiches du trimestre. Rend de quoi les remettre (`avant`, null si rien n'a bougé). */
function _viderLesMesures(id) {
    var cleFiches = id + '_groupeEtudiants';
    var fiches = window.db.getSync(cleFiches, null);
    var apres = Array.isArray(fiches) ? _fichesSansMesures(fiches) : { touchees: 0 };
    if (apres.touchees === 0) return { cle: cleFiches, avant: null, effaces: 0 };
    window.db.setSync(cleFiches, apres.fiches);
    return { cle: cleFiches, avant: fiches, effaces: apres.touchees };
}

/** Range les notes livrées (s'il y en a). Rend de quoi revenir en arrière. */
function _rangerLesNotes(id, notes) {
    var cleNotes = id + '_' + CLE_NOTES;
    if (!notes) return { ecrites: false };
    var avant = window.db.getSync(cleNotes, null);
    window.db.setSync(cleNotes, notes);
    return { ecrites: true, cle: cleNotes, avant: avant };
}

function clore(id, options) {
    var o = options || {};
    var t = _trimestre(id);
    // Les refus connus d'avance (inconnu, déjà clos, actif) se lisent AVANT de toucher aux fiches.
    if (!t || t.archive || t.actif) return window.archiverTrimestre(id);
    var mesures = _viderLesMesures(id);
    // Les notes livrées s'écrivent AVANT de clore (un trimestre clos ne s'écrit plus) et se retirent sur un refus.
    var notes = _rangerLesNotes(id, o.notes);
    var resultat;
    try {
        resultat = window.archiverTrimestre(id);
    } catch (e) {
        resultat = { success: false, error: (e && e.message) || 'erreur' };
    }
    if (!resultat || !resultat.success) {
        if (mesures.avant) window.db.setSync(mesures.cle, mesures.avant);
        if (notes.ecrites) _remettre(notes.cle, notes.avant);
        return Object.assign({ success: false }, resultat, { effaces: 0 });
    }
    if (o.fichier) _noterLeFichier(id, o.fichier);
    resultat.effaces = mesures.effaces;
    return resultat;
}

/* ===============================
   LA FENÊTRE
   =============================== */

/**
 * Les espaces insécables du français, posées au RENDU : dans les guillemets et devant « ; : ? ! ». Les mots validés
 * (`MOTS`) et les bancs qui les lisent gardent leurs espaces ordinaires (même partage que `typographier`,
 * js/parcours-moteur.js). 25 déc. 2026, vu par Grégoire sur l'iPad : « Rouvrir » perdait son guillemet ouvrant en fin de ligne.
 */
function _typo(t) {
    return String(t).replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»').replace(/ ([;:?!])/g, '\u00a0$1');
}

function _el(tag, classe, texte, attrs) {
    var el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texte !== undefined && texte !== null) el.textContent = _typo(texte);
    Object.keys(attrs || {}).forEach(function(k) { el.setAttribute(k, attrs[k]); });
    return el;
}

function _montrer(el, oui) { el.hidden = !oui; }

/** Une note comme l'application l'écrit (le seul formateur : js/note-pourcentage.js). */
function _noteEnMots(n) { return window.formaterNoteNombre(n); }

/** L'étape des notes : la liste se remplit quand elle est lue (`_dessinerListeDesNotes`). */
function _construireEtapeNotes(r) {
    var N = MOTS.notes;
    var bloc = _el('section', 'cloture-etape', null, { 'data-etape': 'notes' });
    bloc.appendChild(_el('h4', 'cloture-etape-titre', N.etape));
    bloc.appendChild(_el('p', 'cloture-aide', N.aide));
    r.notesSaisie = _el('div', 'cloture-notes');
    r.notesListe = _el('div', 'cloture-notes-liste', N.chargement);
    r.btnConfirmerNotes = _el('button', 'btn btn-principal', N.confirmer, { type: 'button', 'data-cloture': 'confirmer-notes' });
    r.notesSaisie.appendChild(r.notesListe);
    r.notesSaisie.appendChild(r.btnConfirmerNotes);
    bloc.appendChild(r.notesSaisie);
    r.etatNotes = _el('p', 'cloture-etat-notes', null, { role: 'status', 'data-cloture-note': 'notes-confirmees' });
    r.btnRevoirNotes = _el('button', 'btn btn-neutre', N.revoir, { type: 'button', 'data-cloture': 'revoir-notes' });
    r.messageNotes = _el('p', 'cloture-avis', null, { role: 'alert' });
    bloc.appendChild(r.etatNotes);
    bloc.appendChild(r.btnRevoirNotes);
    bloc.appendChild(r.messageNotes);
    return bloc;
}

function _ligneDeNote(e) {
    var N = MOTS.notes;
    var ligne = _el('div', 'cloture-note-ligne');
    ligne.appendChild(_el('span', 'cloture-note-nom', e.nom));
    ligne.appendChild(_el('span', 'cloture-note-calculee', e.calculee === null ? N.sansCalcul : N.calculee(_noteEnMots(e.calculee))));
    var champ = _el('input', 'controle-form cloture-note-champ', null, { type: 'text', inputmode: 'decimal', autocomplete: 'off', 'data-cloture-note-da': e.da, 'aria-label': N.champ(e.nom) });
    var depart = e.retenue !== null ? e.retenue : e.calculee;
    champ.value = depart === null ? '' : _noteEnMots(depart);
    ligne.appendChild(champ);
    return ligne;
}

function _dessinerListeDesNotes(r, liste) {
    r.notesListe.textContent = '';
    liste.forEach(function(g) {
        if (liste.length > 1 || g.titre) r.notesListe.appendChild(_el('h5', 'cloture-notes-groupe', g.titre));
        g.eleves.forEach(function(e) { r.notesListe.appendChild(_ligneDeNote(e)); });
    });
}

/** Lit les champs. Rend `{ saisies }`, ou `{ illisible: nom }` au premier champ qui n'est pas une note. */
function _saisiesLues(r, liste) {
    var noms = {};
    liste.forEach(function(g) { g.eleves.forEach(function(e) { noms[e.da] = e.nom; }); });
    var saisies = {};
    var champs = r.notesListe.querySelectorAll('input[data-cloture-note-da]');
    for (var i = 0; i < champs.length; i++) {
        var da = champs[i].getAttribute('data-cloture-note-da');
        var v = window.NoteRetenue.lireSaisie(champs[i].value);
        if (v === undefined) { champs[i].focus(); return { illisible: noms[da] || da }; }
        saisies[da] = v;
    }
    return { saisies: saisies };
}

function _dessinerNotes(r, etat) {
    var confirmees = etat.notes === 'confirmees';
    _montrer(r.notesSaisie, !confirmees);
    _montrer(r.etatNotes, confirmees);
    _montrer(r.btnRevoirNotes, confirmees);
    r.etatNotes.textContent = _typo(confirmees ? MOTS.notes.confirmees(etat.compteNotes) : '');
    r.messageNotes.textContent = _typo(etat.messageNotes || '');
    _montrer(r.messageNotes, !!etat.messageNotes);
    r.btnConfirmerNotes.disabled = etat.notes !== 'saisie' || etat.occupe;
    _montrer(r.attenteNotes, !confirmees);
    return confirmees;
}

async function _gesteConfirmerNotes(r, etat) {
    var lues = _saisiesLues(r, etat.liste);
    etat.messageNotes = lues.illisible ? MOTS.notes.illisible(lues.illisible) : '';
    if (!lues.illisible) {
        etat.occupe = true;
        _dessiner(r, etat);
        try {
            var res = await confirmerNotes(etat.id, etat.liste, lues.saisies);
            etat.livrees = res.livrees;
            etat.compteNotes = res.compte;
            etat.notes = 'confirmees';
        } catch (e) {
            console.error('[Clôture] Notes livrées :', e);
            etat.messageNotes = MOTS.notes.refus;
        }
        etat.occupe = false;
    }
    _dessiner(r, etat);
    if (etat.notes === 'confirmees') r.pseudonyme.focus();
}

/** « Revoir les notes » : la liste est relue en base, et le fichier, qui porte les notes, est à refaire. */
async function _gesteRevoirNotes(r, etat) {
    etat.notes = 'chargement';
    etat.livrees = null;
    etat.fichier = 'saisie';
    etat.session = null;
    _dessiner(r, etat);
    await _chargerLesNotes(r, etat);
}

async function _chargerLesNotes(r, etat) {
    try {
        etat.liste = await listeDesNotes(etat.id);
    } catch (e) {
        console.error('[Clôture] Lecture des notes :', e);
        etat.liste = [];
    }
    _dessinerListeDesNotes(r, etat.liste);
    etat.notes = 'saisie';
    _dessiner(r, etat);
}

function _construireEtape1(r) {
    var bloc = _el('section', 'cloture-etape', null, { 'data-etape': '1' });
    bloc.appendChild(_el('h4', 'cloture-etape-titre', MOTS.etape1));
    bloc.appendChild(_el('p', 'cloture-aide', MOTS.etape1Aide));

    r.attenteNotes = _el('p', 'ui-dialogue-case-aide cloture-attente', MOTS.notes.attente);
    bloc.appendChild(r.attenteNotes);
    r.saisie = _el('div', 'cloture-saisie');
    var libelle = _el('label', 'cloture-libelle', MOTS.pseudonyme, { 'for': 'cloture-pseudonyme' });
    r.pseudonyme = _el('input', 'controle-form', null, { type: 'text', id: 'cloture-pseudonyme', autocomplete: 'off', maxlength: '60', 'aria-describedby': 'cloture-pseudonyme-aide' });
    r.saisie.appendChild(libelle);
    r.saisie.appendChild(r.pseudonyme);
    r.saisie.appendChild(_el('p', 'cloture-aide', MOTS.pseudonymeAide, { id: 'cloture-pseudonyme-aide' }));
    var boutons = _el('div', 'cloture-boutons');
    r.btnPreparer = _el('button', 'btn btn-principal', MOTS.preparer, { type: 'button', 'data-cloture': 'preparer' });
    r.btnRefuser = _el('button', 'btn btn-neutre', MOTS.refuser, { type: 'button', 'data-cloture': 'refuser' });
    boutons.appendChild(r.btnPreparer);
    boutons.appendChild(r.btnRefuser);
    r.saisie.appendChild(boutons);
    bloc.appendChild(r.saisie);

    r.relecture = _el('div', 'cloture-relecture');
    r.bilan = _el('p', 'cloture-bilan');
    r.passages = _el('div', 'cloture-passages');
    r.relecture.appendChild(r.bilan);
    r.relecture.appendChild(r.passages);
    r.relecture.appendChild(_el('p', 'cloture-aide', MOTS.limites));
    r.btnEnregistrer = _el('button', 'btn btn-principal', MOTS.enregistrer, { type: 'button', 'data-cloture': 'enregistrer' });
    r.relecture.appendChild(r.btnEnregistrer);
    bloc.appendChild(r.relecture);

    r.etat1 = _el('p', 'cloture-etat', null, { role: 'status' });
    r.btnRevenir = _el('button', 'btn btn-neutre', MOTS.revenir, { type: 'button', 'data-cloture': 'revenir' });
    r.message = _el('p', 'cloture-refus', null, { role: 'alert' });
    bloc.appendChild(r.etat1);
    bloc.appendChild(r.btnRevenir);
    bloc.appendChild(r.message);
    return bloc;
}

function _construireEtape2(r) {
    var bloc = _el('section', 'cloture-etape', null, { 'data-etape': '2' });
    bloc.appendChild(_el('h4', 'cloture-etape-titre', MOTS.etape2));
    // 24 déc. 2026 : plus de case. L'effacement est d'office ; l'étape le DIT, elle ne le demande plus.
    bloc.appendChild(_el('p', 'cloture-aide', MOTS.effacerDOffice, { 'data-cloture-note': 'efface-d-office' }));
    bloc.appendChild(_el('p', 'ui-dialogue-case-aide', MOTS.effacerAide));
    r.sansFichier = _el('p', 'cloture-avis', MOTS.effacerSansFichier, { 'data-cloture-note': 'sans-fichier' });
    bloc.appendChild(r.sansFichier);
    r.attente = _el('p', 'ui-dialogue-case-aide cloture-attente', MOTS.effacerAttente);
    bloc.appendChild(r.attente);
    return bloc;
}

function _construire(trimestre) {
    var r = {};
    r.overlay = _el('div', 'modal-overlay actif', null, { id: 'overlay-cloture-trimestre', role: 'presentation' });
    var modal = _el('div', 'modal-contenu modal-cloture', null, { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'cloture-titre' });
    modal.appendChild(_el('h3', 'modal-titre', MOTS.titre(trimestre.nom), { id: 'cloture-titre' }));
    var corps = _el('div', 'modal-section');
    corps.appendChild(_el('p', null, MOTS.intro));
    corps.appendChild(_construireEtapeNotes(r));
    corps.appendChild(_construireEtape1(r));
    corps.appendChild(_construireEtape2(r));
    modal.appendChild(corps);
    var actions = _el('div', 'modal-actions');
    r.btnAnnuler = _el('button', 'btn btn-neutre', MOTS.annuler, { type: 'button', 'data-cloture': 'annuler' });
    r.btnClore = _el('button', 'btn btn-principal', MOTS.clore, { type: 'button', 'data-cloture': 'clore' });
    actions.appendChild(r.btnAnnuler);
    actions.appendChild(r.btnClore);
    modal.appendChild(actions);
    r.overlay.appendChild(modal);
    return r;
}

/** Un passage douteux : le mot dans son contexte, ce qui le rend douteux, et le choix. */
function _lignePassage(p) {
    var ligne = _el('div', 'cloture-passage');
    var extrait = _el('p', 'cloture-extrait');
    extrait.appendChild(document.createTextNode(p.avant));
    extrait.appendChild(_el('mark', null, p.mot));
    extrait.appendChild(document.createTextNode(p.apres));
    ligne.appendChild(extrait);
    var idChoix = 'cloture-choix-' + p.id;
    ligne.appendChild(_el('label', 'cloture-aide', MOTS.motifs[p.motif] || '', { 'for': idChoix }));
    var choix = _el('select', 'controle-form', null, { id: idChoix, 'data-passage': p.id });
    var options = [['original', MOTS.choix.original(p.mot)]];
    if (p.propose !== null && p.propose !== undefined) options.push(['remplace', MOTS.choix.remplace(p.propose)]);
    options.push(['masque', MOTS.choix.masque]);
    options.forEach(function(o) {
        var option = _el('option', null, o[1], { value: o[0] });
        choix.appendChild(option);
    });
    choix.value = options.some(function(o) { return o[0] === p.choix; }) ? p.choix : 'original';
    ligne.appendChild(choix);
    return ligne;
}

function _dessinerPassages(r, session) {
    var passages = session.rapport.passages;
    var comptes = session.rapport.comptes;
    r.bilan.textContent = _typo(MOTS.bilan(comptes.eleves, comptes.groupes));
    while (r.passages.firstChild) r.passages.removeChild(r.passages.firstChild);
    if (passages.length === 0) {
        r.passages.appendChild(_el('p', 'cloture-aide', MOTS.aucunPassage));
        return;
    }
    r.passages.appendChild(_el('h5', 'cloture-passages-titre', MOTS.passagesTitre(passages.length)));
    r.passages.appendChild(_el('p', 'cloture-aide', MOTS.passagesAide));
    passages.forEach(function(p) { r.passages.appendChild(_lignePassage(p)); });
}

function _choixLus(r) {
    var choix = {};
    Array.prototype.forEach.call(r.passages.querySelectorAll('select[data-passage]'), function(s) {
        choix[s.getAttribute('data-passage')] = s.value;
    });
    return choix;
}

/** L'écran suit l'état : 'saisie' → 'relecture' → 'enregistre', ou 'refuse'. */
function _dessiner(r, etat) {
    var notees = _dessinerNotes(r, etat);
    var decide = notees && (etat.fichier === 'enregistre' || etat.fichier === 'refuse');
    _montrer(r.saisie, notees && etat.fichier === 'saisie');
    _montrer(r.relecture, etat.fichier === 'relecture');
    _montrer(r.etat1, decide);
    _montrer(r.btnRevenir, etat.fichier === 'refuse');
    r.etat1.textContent = _typo(etat.fichier === 'enregistre' ? MOTS.fichierEnregistre(etat.nomFichier)
        : (etat.fichier === 'refuse' ? MOTS.fichierRefuse : ''));
    r.message.textContent = _typo(etat.message || '');
    _montrer(r.message, !!etat.message);
    _montrer(r.sansFichier, etat.fichier === 'refuse');
    _montrer(r.attente, !decide);
    r.btnClore.disabled = !decide || etat.occupe;
    r.btnPreparer.disabled = etat.occupe;
    r.btnRefuser.disabled = etat.occupe;
    r.btnEnregistrer.disabled = etat.occupe;
    r.btnPreparer.textContent = etat.occupe && etat.fichier === 'saisie' ? MOTS.preparation : MOTS.preparer;
}

function _motDeLErreur(e) {
    var parCode = {
        'pseudonyme-manquant': MOTS.erreurs.pseudonymeManquant,
        'pseudonyme-identifiant': MOTS.erreurs.pseudonymeIdentifiant,
        'aucun-eleve': MOTS.erreurs.aucunEleve,
        'fuite': MOTS.erreurs.fuite
    };
    if (e && e.message === 'Pseudonyme manquant') return MOTS.erreurs.pseudonymeManquant;
    return (e && parCode[e.code]) || MOTS.erreurs.preparation;
}

async function _gestePreparer(r, etat) {
    etat.occupe = true;
    etat.message = '';
    _dessiner(r, etat);
    try {
        etat.session = await preparerFichier(etat.id, r.pseudonyme.value, etat.livrees);
        etat.fichier = 'relecture';
        _dessinerPassages(r, etat.session);
    } catch (e) {
        if (!e || !e.code) console.error('[Clôture] Préparation du codex data anonymisé :', e);
        etat.message = _motDeLErreur(e);
    }
    etat.occupe = false;
    _dessiner(r, etat);
    if (etat.fichier === 'relecture') r.btnEnregistrer.focus();
}

async function _gesteEnregistrer(r, etat) {
    etat.occupe = true;
    etat.message = '';
    _dessiner(r, etat);
    try {
        window.CodexDataAnonyme.appliquerRelecture(etat.session, _choixLus(r));
        var doc = await window.CodexDataAnonyme.sceller(etat.session);
        var blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
        var nom = nomDuFichier(etat.id, etat.session);
        window.FichierSortant.telecharger(blob, nom);
        var yEst = await window.FichierSortant.confirmerTelechargement(nom, window.TailleFichier.dire(blob.size));
        if (yEst) {
            etat.fichier = 'enregistre';
            etat.nomFichier = nom;
            window.db.setSync(CLE_PSEUDONYME, String(r.pseudonyme.value).trim());
        } else {
            etat.message = MOTS.erreurs.nonEnregistre;
        }
    } catch (e) {
        if (!e || !e.code) console.error('[Clôture] Enregistrement du codex data anonymisé :', e);
        etat.message = _motDeLErreur(e);
    }
    etat.occupe = false;
    _dessiner(r, etat);
    if (etat.fichier === 'enregistre') r.btnClore.focus();
}

function _gesteClore(r, etat, fermer) {
    var resultat = clore(etat.id, { fichier: etat.fichier === 'enregistre' ? etat.nomFichier : null, notes: etat.livrees });
    if (resultat && resultat.success) {
        fermer({ clos: true, effaces: resultat.effaces || 0 });
        return;
    }
    // Un refus de clôture remplit `message`, pas `error` (#1002).
    etat.message = 'Erreur : ' + ((resultat && (resultat.error || resultat.message)) || 'clôture refusée');
    _dessiner(r, etat);
}

/**
 * Ouvre la fenêtre de clôture. Rend une promesse : `{ clos: true, effaces }` si le trimestre est clos,
 * `{ clos: false }` si la fenêtre est fermée sans clore.
 */
function ouvrir(id) {
    var trimestre = _trimestre(id);
    if (!trimestre) return Promise.resolve({ clos: false, erreur: MOTS.erreurs.introuvable });
    return new Promise(function(resolve) {
        var focusAvant = document.activeElement;
        var r = _construire(trimestre);
        var etat = {
            id: id, fichier: 'saisie', session: null, nomFichier: '', message: '', occupe: false,
            notes: 'chargement', liste: [], livrees: null, compteNotes: null, messageNotes: ''
        };
        r.pseudonyme.value = pseudonymeGarde();

        function fermer(issue) {
            document.removeEventListener('keydown', surTouche, true);
            if (r.overlay.parentNode) r.overlay.parentNode.removeChild(r.overlay);
            // Le secret de la session (la correspondance) part avec elle : rien ne le garde.
            etat.session = null;
            if (focusAvant && typeof focusAvant.focus === 'function') { try { focusAvant.focus(); } catch (e) { /* élément détaché */ } }
            resolve(issue);
        }
        function surTouche(e) {
            // Une fenêtre de l'application ouverte par-dessus (« Téléchargement lancé ») répond d'abord.
            if (e.key !== 'Escape' || document.getElementById('overlay-ui-dialogue')) return;
            e.preventDefault();
            fermer({ clos: false });
        }
        var gestes = {
            'confirmer-notes': function() { _gesteConfirmerNotes(r, etat); },
            'revoir-notes': function() { _gesteRevoirNotes(r, etat); },
            preparer: function() { _gestePreparer(r, etat); },
            refuser: function() { etat.fichier = 'refuse'; etat.session = null; etat.message = ''; _dessiner(r, etat); r.btnClore.focus(); },
            revenir: function() { etat.fichier = 'saisie'; etat.message = ''; _dessiner(r, etat); r.pseudonyme.focus(); },
            enregistrer: function() { _gesteEnregistrer(r, etat); },
            annuler: function() { fermer({ clos: false }); },
            clore: function() { _gesteClore(r, etat, fermer); }
        };
        r.overlay.addEventListener('click', function(e) {
            var bouton = e.target && e.target.closest ? e.target.closest('button[data-cloture]') : null;
            if (!bouton || bouton.disabled || etat.occupe) return;
            var geste = gestes[bouton.getAttribute('data-cloture')];
            if (geste) geste();
        });
        document.addEventListener('keydown', surTouche, true);
        document.body.appendChild(r.overlay);
        _dessiner(r, etat);
        r.btnAnnuler.focus();
        _chargerLesNotes(r, etat);
    });
}

window.ClotureTrimestre = {
    CLE_PSEUDONYME: CLE_PSEUDONYME,
    MOTS: MOTS,
    ouvrir: ouvrir,
    CLE_NOTES: CLE_NOTES,
    listeDesNotes: listeDesNotes,
    notesLivreesDe: notesLivreesDe,
    confirmerNotes: confirmerNotes,
    preparerFichier: preparerFichier,
    reglagesDeLaPratique: reglagesDeLaPratique,
    nomDuFichier: nomDuFichier,
    pseudonymeGarde: pseudonymeGarde,
    clore: clore
};

})();
