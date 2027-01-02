/* ===============================
   CLÔTURE D'UN TRIMESTRE — LE GESTE EN TROIS ÉTAPES (1.293, lot D)
   ===============================
   « Clore » (bibliothèque des trimestres) ouvre cette fenêtre au lieu d'une simple confirmation :

     0. (24 déc. 2026) inscrire la note finale livrée dans Léa pour chaque élève : la liste part de la dernière
        note calculée (`indicesCP`) ou de la note retenue ; une note corrigée DEVIENT la note retenue (une seule
        note officielle, décision de Grégoire, 9 h 54) ; « Clore » range la liste dans `<id>_notesLivrees` ;
     1. garder un codex data anonymisé (préparer, relire les passages douteux, enregistrer) — ou le
        refuser exprès ;
     2. clore.

   1.322 (1er janv. 2027) — « Clore » N'EFFACE PLUS les services adaptés ni la mesure d'aide (`sa`, `caf`) des
   fiches : décision de Grégoire du 28 déc. 2026, 9 h 01 (« Je veux A »), qui revoit celle du 24 déc. L'étape qui
   l'annonçait est retirée de la fenêtre. Un trimestre clos entre la 1.293 et la 1.321 a déjà perdu ces deux
   renseignements : rien ne les ramène, et « Clore définitivement » le dit encore (`etape1SansMesures`).

   « CLORE DÉFINITIVEMENT » (24 déc. 2026) — le second temps, sur un trimestre déjà clos, une fois passé
   le délai de révision de notes. La même fenêtre, en mode `definitif` : le fichier anonymisé est offert
   une dernière fois (ou rappelé, s'il a été fait à « Clore »), puis le trimestre est DÉTRUIT dans
   Luciole (`supprimerTrimestre` : ses clés, ses copies de sécurité, sa corbeille, ses fichiers). Il n'en
   reste qu'une trace sans nom dans `trimestresClosDefinitivement`. Ce geste ne passe PAS par le codex à
   part de « Supprimer… » (#1007) : ce filet est nominatif, il garderait ce qu'on détruit.

   CE QUI TIENT L'ORDRE
   - On clôt toujours un trimestre qu'on a QUITTÉ (`archiverTrimestre` refuse le trimestre actif). Rien
     ici ne lit donc par `cle()` ni par un calcul : tout se lit par `<id>_…` (`Reserve.lireGroupeCoursEnBase`).
   - Le fichier garde `sa` et `caf`. « Clore » reste éteint tant que l'étape 1 n'est ni réussie (« Il y est »)
     ni refusée exprès.
   - Rien n'est écrit dans le trimestre avant « Clore ». Annuler, à n'importe quel moment, ne laisse donc
     rien à moitié fait (un fichier déjà enregistré reste dans les Téléchargements : il est hors de Luciole).
   - Si la clôture est refusée, les notes livrées déjà rangées sont retirées : rien n'est fait à moitié.

   LES NOTES. Aucune note n'est recalculée ici : les calculs lisent le trimestre actif, et
   `simulerIndices(da, pratiqueId, donnees)` n'injecte que les évaluations et les productions (la pratique,
   les échelles et le groupe viendraient d'un AUTRE trimestre). Le fichier porte ce que le trimestre a
   enregistré quand il était ouvert (`indicesCP`, `notesRetenues`). Voir le rapport du lot.

   Dépendances : db.js, trimestres.js (obtenirTrimestres, archiverTrimestre), reserve.js
   (listerGroupesVersables, lireGroupeCoursEnBase), codex-data-anonyme.js, fichier-sortant.js, taille-fichier.js, ui-dialogues.js,
   date-en-lettres.js.
   Globales écrites : `pseudonymeCodexData` (le pseudonyme de l'enseignant·e, gardé d'un fichier à l'autre) ;
   `trimestresClosDefinitivement` (la trace sans nom des trimestres détruits). Au registre `trimestres`,
   le champ `codexDataAnonyme` d'un trimestre clos dit quel fichier a été enregistré à « Clore ».
*/
(function() {
'use strict';

var CLE_PSEUDONYME = 'pseudonymeCodexData';
var CLE_TRACES = 'trimestresClosDefinitivement';

/* ===============================
   LES MOTS DE L'ÉCRAN — validés par Grégoire le 23 déc. 2026, 18 h 06 (rapport du lot D, D-T1 à D-T24)
   `notes` et les numéros des étapes (la liste des notes est devenue l'étape 1) : validés par Grégoire le
   24 déc. 2026, 10 h 21 (rapport des notes livrées, N1 à N12 et N-S1 à N-S7).
   Tout `definitif` et `rappel` (et l'étape de l'effacement, retirée à la 1.322) : validés par Grégoire le
   25 déc. 2026, 11 h 18 (rapport du lot « Clore définitivement », F1 à F30 et S1 à S10).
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
        'nom-possible': 'Ce mot suit une salutation : c\'est peut-être le nom de quelqu\'un.',
        // 25 déc. 2026 — VALIDÉ par Grégoire (T-1, 12 h 34) : une suite « Prénom Nom » inconnue, dans l'appréciation ou « Ce que je retiens ».
        'tiers-possible': 'Ces mots ressemblent au nom d\'une personne que Luciole ne connaît pas. Si c\'en est une, retire-les.',
        // 2 janv. 2027 (« Anonymiser et figer ») — VALIDÉ par Grégoire le même jour (M1 du rapport) : un nom connu, dans un texte qui n'est celui d'aucun·e élève.
        'materiel': 'Ce mot est dans ton matériel ou tes notes, et c\'est aussi le nom d\'un·e élève du trimestre. Si ce n\'est pas cette personne, laisse-le.'
    },
    choix: {
        original: function(mot) { return 'Laisser « ' + mot + ' »'; },
        remplace: function(propose) { return 'Remplacer par « ' + propose + ' »'; },
        masque: 'Retirer le mot'
    },
    // 26 déc. 2026 (Grégoire) : la phrase finale est celle de l'Aide, plus prudente que « Relis le fichier avant de le partager ».
    limites: 'Anonymisé ne veut pas dire sans risque : un texte peut désigner quelqu\'un sans le nommer, et dans un petit groupe une combinaison rare peut suffire à le reconnaître. Garde ce fichier pour toi.',
    enregistrer: 'Enregistrer le fichier',
    fichierEnregistre: function(nom) { return 'Fichier enregistré : ' + nom; },
    fichierRefuse: 'Aucun fichier gardé : c\'est ton choix.',
    revenir: 'Préparer un fichier quand même',

    // Portrait de fin de trimestre, lot 2 (24 déc. 2026) : une étape facultative après le fichier, une ligne par
    // groupe-cours. Elle ne retient jamais « Clore ». Ses autres mots : js/portrait-trimestre-ecran.js.
    // Le chiffre d'un titre d'étape n'est qu'un défaut : `_numeroterLesEtapes` écrit le rang réel dans la fenêtre.
    portrait: {
        etape: '3. Le portrait du groupe',
        aide: 'Facultatif. Un PDF par groupe-cours, qui se lit sans Luciole : ta configuration, les résultats du groupe, tes rétroactions, l\'appréciation des élèves et ton bilan. Aucun élève n\'y est nommé.',
        attente: 'Confirme d\'abord les notes : le portrait les porte.',
        // Lot 3 (24 déc. 2026), fenêtre « Clore définitivement ». Mots VALIDÉS par Grégoire le 24 déc. 2026, 15 h 18 (P11, P12, P14 de la consigne).
        sansAppreciation: function(groupes) { return 'Aucune appréciation de l\'enseignement n\'est ajoutée pour : ' + groupes.join(', ') + '. Après la clôture définitive, tu ne pourras plus l\'ajouter.'; },
        ajouterAppreciation: 'Ajouter une appréciation',
        nonProduit: function(groupes) { return 'Portrait non produit pour : ' + groupes.join(', ') + '. Il ne pourra plus l\'être après ce geste.'; }
    },

    // 1.322 : l'étape « Les services adaptés et la mesure d'aide sont effacés » est retirée avec l'effacement.
    // À VALIDER par Grégoire : ce qui reste de son rappel, sous les étapes, tant que le fichier n'est pas décidé.
    attenteFichier: 'Décide d\'abord du fichier : prépare-le, ou choisis de ne pas en garder.',

    annuler: 'Annuler',
    clore: 'Clore',
    clos: function(nom) { return 'Trimestre « ' + nom + ' » clos.'; },

    definitif: {
        menu: 'Clore définitivement…',
        menuTitre: 'Détruire ce trimestre dans Luciole, une fois le délai de révision de notes passé',
        titre: function(nom) { return 'Clore définitivement le trimestre « ' + nom + ' »'; },
        intro: 'Clore définitivement détruit ce trimestre dans Luciole : ses élèves, leurs évaluations, leurs présences, leurs productions et leurs copies. Il ne pourra plus être rouvert ni consulté. Ce geste ne se défait pas. Après lui, les résultats du trimestre ne vivent plus que dans le fichier anonymisé de l\'étape 1.',
        etape1Aide: 'Ce fichier garde les résultats du trimestre, sans nom ni DA : les évaluations avec les niveaux par critère et les notes, les rétroactions, les cibles, les présences, les interventions et les indices de suivi, avec tes grilles, tes échelles et ta pratique de notation. Il ne garde pas les copies des élèves. Chaque élève y porte un identifiant tiré au hasard, que rien ne relie à sa fiche.',
        sansFichier: 'Tu ne gardes pas de fichier : après ce geste, il ne restera rien de ce trimestre, ni résultats, ni notes, ni rétroactions.',
        // 1.322, À VALIDER par Grégoire : « Clore » n'efface plus ; des fiches sans ces renseignements ne disent plus pourquoi.
        etape1SansMesures: 'Les fiches de ce trimestre ne portent ni services adaptés ni mesure d\'aide. Si le trimestre a été clos avant la version 1.322, ils ont été effacés à ce moment : un fichier préparé maintenant ne les porte pas.',
        dejaFait: function(nom, date) { return 'Fichier anonymisé enregistré à la clôture, le ' + date + ' : ' + nom; },
        dejaFaitAide: 'Vérifie que tu as encore ce fichier. Un nouveau fichier donnerait d\'autres identifiants aux mêmes élèves : n\'en garde qu\'un des deux.',
        refaire: 'Préparer un nouveau fichier',
        // La liste des notes à « Clore définitivement » : à faire (trimestre clos avant le 24 déc. 2026) ou à revoir.
        // Correction à S9 (25 déc. 2026) : une liste confirmée se revoit et se corrige tant que le trimestre n'est pas détruit.
        notesAide: 'Inscris pour chaque élève la note que tu as livrée dans Léa, ou corrige celle qui est déjà inscrite. Laisse le champ vide si aucune note n\'a été livrée. Le trimestre est clos : cette liste est gardée telle quelle, sans toucher aux notes retenues. Tu peux la revoir tant que le trimestre n\'est pas détruit.',
        etape2: '3. Ce qui est détruit, et ce qui ne l\'est pas',
        detruit: 'Détruit dans Luciole : les fiches des élèves, les évaluations, les rétroactions, les présences, les interventions, les productions et leurs copies, la corbeille et les copies de sécurité de ce trimestre.',
        resteDehors: 'Luciole ne peut pas détruire tes fichiers : les codex déjà enregistrés, les archives et les fichiers exportés de ce trimestre portent encore les noms. Après ce geste, mets ton codex à jour, puis supprime toi-même les anciens fichiers.',
        resteDedans: 'Ne sont pas touchés : les élèves inscrits au suivi d\'un trimestre à l\'autre et les dossiers des services d\'aide.',
        saisie: function(nom) { return 'Pour clore définitivement, retape le nom du trimestre (« ' + nom + ' ») :'; },
        clore: 'Clore définitivement',
        enCours: 'Destruction en cours…',
        // Suivi longitudinal, lot C (26 déc. 2026) : quand des élèves de ce trimestre sont suivis, « aucun nom » serait faux.
        // `suivis` absent ou 0 : la phrase validée le 24 déc., inchangée. Mots VALIDÉS par Grégoire le 26 déc. 2026, 9 h 29 (D1 à D3 du rapport du lot C ; D4 : l'Aide).
        fait: function(nom, suivis) {
            if (!(suivis > 0)) return 'Trimestre « ' + nom + ' » clos définitivement. Il ne reste aucun nom de ce trimestre dans Luciole.';
            return 'Trimestre « ' + nom + ' » clos définitivement. ' + (suivis > 1
                ? 'Il reste dans Luciole, sous leur nom, la copie du dossier de ' + suivis + ' élèves inscrits au suivi d\'un trimestre à l\'autre.'
                : 'Il reste dans Luciole, sous son nom, la copie du dossier de 1 élève inscrit au suivi d\'un trimestre à l\'autre.');   // D3
        },
        suivisNommes: function(n, noms) {
            var qui = noms ? ' : ' + noms : '';
            return n > 1
                ? n + ' élèves de ce trimestre sont inscrits au suivi d\'un trimestre à l\'autre' + qui + '. La copie de leur dossier reste dans Luciole, sous leur nom, jusqu\'à la fermeture de leur suivi.'   // D1
                : '1 élève de ce trimestre est inscrit au suivi d\'un trimestre à l\'autre' + qui + '. La copie de son dossier reste dans Luciole, sous son nom, jusqu\'à la fermeture de son suivi.';             // D2
        },
        faitSuite: 'Mets ton codex à jour, puis supprime les anciens fichiers de ce trimestre.',
        fichiersRestes: 'Des fichiers de ses productions sont restés dans ce navigateur. Réglages › Données › Maintenance les retrouve.',
        nonClos: 'Ce trimestre n\'est pas clos. Clos-le d\'abord.',
        actif: 'Ce trimestre est ouvert à l\'écran. Active un autre trimestre d\'abord.',
        traces: function(noms) {
            return (noms.length > 1 ? 'Trimestres clos définitivement : ' : 'Trimestre clos définitivement : ') + noms.join(', ') + '.';
        }
    },
    rappel: {
        ligne: function(nom, date) { return 'Le trimestre « ' + nom + ' » est clos depuis le ' + date + '. Il contient encore les noms des élèves.'; },
        aide: 'Une fois le délai de révision de notes passé, clos-le définitivement.',
        bouton: 'Clore définitivement…'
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
        var livrees = d[id + '_' + CLE_NOTES] || {};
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
                    retenue: _nombre(retenues[da] && retenues[da].note),
                    // La note déjà inscrite à une clôture d'avant (absente : `undefined` ; « aucune note livrée » : null).
                    livree: livrees[da] ? _nombre(livrees[da].note) : undefined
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
 * `options.clos` : le trimestre est déjà clos (clôture définitive) : aucune note retenue n'est écrite, la liste est rangée.
 */
async function confirmerNotes(id, liste, saisies, options) {
    var r = notesLivreesDe(liste, saisies);
    if (options && options.clos) {
        // Trimestre DÉJÀ clos (clôture définitive) : il ne s'écrit plus, la note retenue n'est donc pas touchée.
        // La liste, elle, est rangée tout de suite : le portrait de fin de trimestre la lit avant la destruction.
        window.db.setSync(id + '_' + CLE_NOTES, r.livrees);
        return r;
    }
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

/** Range les notes livrées (s'il y en a). Rend de quoi revenir en arrière. */
function _rangerLesNotes(id, notes) {
    var cleNotes = id + '_' + CLE_NOTES;
    if (!notes) return { ecrites: false };
    var avant = window.db.getSync(cleNotes, null);
    window.db.setSync(cleNotes, notes);
    return { ecrites: true, cle: cleNotes, avant: avant };
}

/**
 * Clôt le trimestre. Les fiches des élèves ne sont PAS touchées : `sa` et `caf` y restent (1.322, décision de
 * Grégoire du 28 déc. 2026). Si la clôture est refusée, les notes livrées rangées sont retirées.
 * `options.fichier` : le nom du fichier anonymisé enregistré, noté au registre.
 * `options.notes` : les notes livrées confirmées, rangées dans `<id>_notesLivrees`.
 * @returns {Object} le résultat d'`archiverTrimestre`
 */
function clore(id, options) {
    var o = options || {};
    var t = _trimestre(id);
    // Les refus connus d'avance (inconnu, déjà clos, actif) se lisent AVANT de rien écrire.
    if (!t || t.archive || t.actif) return window.archiverTrimestre(id);
    // Les notes livrées s'écrivent AVANT de clore (un trimestre clos ne s'écrit plus) et se retirent sur un refus.
    var notes = _rangerLesNotes(id, o.notes);
    var resultat;
    try {
        resultat = window.archiverTrimestre(id);
    } catch (e) {
        resultat = { success: false, error: (e && e.message) || 'erreur' };
    }
    if (!resultat || !resultat.success) {
        if (notes.ecrites) _remettre(notes.cle, notes.avant);
        return Object.assign({ success: false }, resultat);
    }
    if (o.fichier) _noterLeFichier(id, o.fichier);
    return resultat;
}

/* ===============================
   CLORE DÉFINITIVEMENT (24 déc. 2026) — la logique
   =============================== */

function estLaDemo(t) { return !!t && (t.id === 'demo' || t.isDemo === true); }

/** Les fiches de ce trimestre portent-elles encore `sa` ou `caf` ? (Un trimestre clos avant la 1.293 les garde.) */
function mesuresEncoreLa(id) {
    var fiches = window.db.getSync(id + '_groupeEtudiants', null);
    return Array.isArray(fiches) && fiches.some(function(f) { return !!f && typeof f === 'object' && !!(f.sa || f.caf); });
}

/**
 * Suivi longitudinal, lot C (26 déc. 2026) — les élèves de CE trimestre inscrits au suivi d'un trimestre à l'autre : la
 * copie de leur dossier survit, sous leur nom, à la clôture définitive (décision de Grégoire, 24 déc. 8 h 32). Lu dans la
 * clé globale `registreLongitudinal` (les modules ne se parlent pas) ; rien n'y est écrit. Triés par nom.
 */
function suivisDuTrimestre(id) {
    var registre = window.db.getSync('registreLongitudinal', null);
    var eleves = (registre && registre.eleves && typeof registre.eleves === 'object' && !Array.isArray(registre.eleves)) ? registre.eleves : {};
    return Object.keys(eleves).map(function(da) { return eleves[da]; })
        .filter(function(e) { return e && Array.isArray(e.dossiers) && e.dossiers.some(function(d) { return d && d.trimestre === id; }); })
        .map(function(e) { return { nom: String(e.nom || ''), prenom: String(e.prenom || '') }; })
        .sort(function(a, b) { return (a.nom + ' ' + a.prenom).localeCompare(b.nom + ' ' + b.prenom, 'fr'); });
}

/** La phrase qui les nomme ; sans noms en mode anonymisation (l'écran peut être projeté). '' s'il n'y en a pas. */
function _phraseDesSuivis(suivis) {
    if (!suivis.length) return '';
    var anonyme = typeof window.estModeAnonymisation === 'function' && window.estModeAnonymisation();
    var noms = anonyme ? '' : suivis.map(function(e) { return (e.prenom + ' ' + e.nom).trim(); }).join(', ');
    return MOTS.definitif.suivisNommes(suivis.length, noms);
}

function tracesGardees() {
    var t = window.db.getSync(CLE_TRACES, []);
    return Array.isArray(t) ? t : [];
}

/** Ce que la fenêtre dit d'une liste déjà inscrite : combien d'élèves, de notes fixées, de champs vides. */
function _compteDesNotes(livrees) {
    var compte = { eleves: 0, fixees: 0, vides: 0 };
    Object.keys(livrees || {}).forEach(function(da) {
        var n = livrees[da] || {};
        compte.eleves++;
        if (n.retenue) compte.fixees++;
        if (_nombre(n.note) === null) compte.vides++;
    });
    return compte;
}

/** Les notes livrées de ce trimestre sont-elles déjà inscrites ? (Un trimestre clos avant le 24 déc. 2026 n'en a pas.) */
function notesInscrites(id) {
    var n = window.db.getSync(id + '_' + CLE_NOTES, null);
    return !!n && typeof n === 'object' && !Array.isArray(n);
}

/** Pourquoi ce trimestre ne peut pas être clos définitivement, ou `null`. */
function refusDefinitif(id) {
    var t = _trimestre(id);
    if (!t) return MOTS.erreurs.introuvable;
    if (!t.archive) return MOTS.definitif.nonClos;
    // « Consulter » un trimestre clos le rend actif : `supprimerTrimestre` le refuserait de toute façon.
    if (t.actif) return MOTS.definitif.actif;
    return null;
}

/**
 * Détruit dans Luciole un trimestre DÉJÀ CLOS, et n'en garde qu'une trace sans nom.
 * La trace s'écrit APRÈS la destruction réussie : un refus ne laisse rien derrière lui.
 * @returns {Promise<Object>} le résultat de `supprimerTrimestre`, plus `trace`
 */
async function cloreDefinitivement(id, options) {
    var refus = refusDefinitif(id);
    if (refus) return { success: false, error: refus };
    var t = _trimestre(id);
    var fiches = window.db.getSync(id + '_groupeEtudiants', null);
    var trace = {
        id: id,
        nom: t.nom || id,
        dateFin: t.dateFin || null,
        closDefinitivementLe: new Date().toISOString().split('T')[0],
        eleves: Array.isArray(fiches) ? fiches.length : 0,
        fichier: (options && options.fichier) || (t.codexDataAnonyme && t.codexDataAnonyme.nom) || null
    };
    var resultat = await window.supprimerTrimestre(id);
    if (!resultat || !resultat.success) return Object.assign({ success: false }, resultat);
    window.db.setSync(CLE_TRACES, tracesGardees().filter(function(x) { return x && x.id !== id; }).concat([trace]));
    if (typeof window.db.flush === 'function') await window.db.flush();
    resultat.trace = trace;
    return resultat;
}

/** Une date `AAAA-MM-JJ` en lettres, par le seul formateur de l'application (« 1er décembre 2031 »). */
function _dateLongue(iso) {
    return window.dateEnLettres(String(iso) + 'T12:00:00') || String(iso || '');
}

/** Les trimestres clos qui portent encore des noms : ceux que l'accueil rappelle. Jamais la démo, jamais l'actif, jamais un trimestre anonymisé (2 janv. 2027). */
function trimestresARappeler() {
    var liste = typeof window.obtenirTrimestres === 'function' ? window.obtenirTrimestres() : [];
    return (liste || []).filter(function(t) { return t && t.archive === true && !t.actif && !estLaDemo(t) && !t.anonymise; });
}

/** Le rappel de l'accueil, en HTML (les noms de trimestre sont échappés). Vide s'il n'y a rien à rappeler. */
function genererRappel() {
    var e = window.echapperHtml;
    var lignes = trimestresARappeler().map(function(t) {
        return '<div class="accueil-rappel-cloture" role="note">'
            + '<p class="accueil-rappel-cloture-texte">' + e(MOTS.rappel.ligne(t.nom || t.id, _dateLongue(t.dateFin))) + ' ' + e(MOTS.rappel.aide) + '</p>'
            + '<button type="button" class="btn btn-neutre" data-action="confirmerClotureDefinitive" data-param="' + e(t.id) + '">' + e(MOTS.rappel.bouton) + '</button>'
            + '</div>';
    });
    return lignes.join('');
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
function _construireEtapeNotes(r, mode) {
    var N = MOTS.notes;
    var bloc = _el('section', 'cloture-etape', null, { 'data-etape': 'notes' });
    bloc.appendChild(_el('h4', 'cloture-etape-titre', N.etape));
    bloc.appendChild(_el('p', 'cloture-aide', mode.definitif ? MOTS.definitif.notesAide : N.aide));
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

function _ligneDeNote(e, definitif) {
    var N = MOTS.notes;
    var ligne = _el('div', 'cloture-note-ligne');
    ligne.appendChild(_el('span', 'cloture-note-nom', e.nom));
    ligne.appendChild(_el('span', 'cloture-note-calculee', e.calculee === null ? N.sansCalcul : N.calculee(_noteEnMots(e.calculee))));
    var champ = _el('input', 'controle-form cloture-note-champ', null, { type: 'text', inputmode: 'decimal', autocomplete: 'off', 'data-cloture-note-da': e.da, 'aria-label': N.champ(e.nom) });
    var depart = e.retenue !== null ? e.retenue : e.calculee;
    // Clore définitivement : une liste déjà confirmée dans cette fenêtre repart de ce qui a été inscrit.
    if (definitif && e.livree !== undefined) depart = e.livree;
    champ.value = depart === null ? '' : _noteEnMots(depart);
    ligne.appendChild(champ);
    return ligne;
}

function _dessinerListeDesNotes(r, liste, definitif) {
    r.notesListe.textContent = '';
    liste.forEach(function(g) {
        if (liste.length > 1 || g.titre) r.notesListe.appendChild(_el('h5', 'cloture-notes-groupe', g.titre));
        g.eleves.forEach(function(e) { r.notesListe.appendChild(_ligneDeNote(e, definitif)); });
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
    // Clore définitivement, notes déjà inscrites à « Clore » : pas de liste.
    if (!r.notesSaisie) { _montrer(r.attenteNotes, false); return true; }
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
            var res = await confirmerNotes(etat.id, etat.liste, lues.saisies, { clos: !!etat.definitif });
            etat.livrees = res.livrees;
            etat.compteNotes = res.compte;
            etat.notes = 'confirmees';
            // Clore définitivement : une liste revue SANS changement laisse valable le fichier fait à « Clore ».
            if (etat.dejaFait && _memesNotes(res.livrees, etat.inscrites)) etat.fichier = 'deja';
        } catch (e) {
            console.error('[Clôture] Notes livrées :', e);
            etat.messageNotes = MOTS.notes.refus;
        }
        etat.occupe = false;
    }
    _dessiner(r, etat);
    if (etat.notes === 'confirmees') _focusApresLesNotes(r, etat);
}

/** Où la fenêtre s'ouvre : sur le rappel d'appréciation s'il y en a un, sinon en haut quand des étapes précèdent le fichier. */
function _focusAOuverture(r, o) {
    var rappel = r.overlay.querySelector('[data-cloture="ajouter-appreciation"]');
    if (rappel) rappel.focus();
    else if (o.avecNotes || o.portraitDAbord) r.btnAnnuler.focus();
    else (o.deja ? r.nomRetape : r.pseudonyme).focus();
}

/** Lot 3 du portrait : à « Clore définitivement », l'étape qui suit les notes est le portrait, pas le fichier. */
function _focusApresLesNotes(r, etat) {
    var suite = etat.definitif && r.portraitLignes ? r.portraitLignes.querySelector('[data-portrait="produire"]') : null;
    (suite || (etat.fichier === 'deja' ? r.nomRetape : r.pseudonyme)).focus();
}

function _memesNotes(a, b) {
    var trie = function(o) { return JSON.stringify(Object.keys(o || {}).sort().map(function(da) { return [da, _nombre(o[da].note), !!o[da].retenue]; })); };
    return !!a && !!b && trie(a) === trie(b);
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
    _dessinerListeDesNotes(r, etat.liste, etat.definitif);
    etat.notes = 'saisie';
    _dessiner(r, etat);
}

function _construireEtape1(r, mode) {
    var bloc = _el('section', 'cloture-etape', null, { 'data-etape': '1' });
    bloc.appendChild(_el('h4', 'cloture-etape-titre', MOTS.etape1));
    bloc.appendChild(_el('p', 'cloture-aide', mode.anonymiser ? _motsAnonymiser().etape1Aide : (mode.definitif ? MOTS.definitif.etape1Aide : MOTS.etape1Aide)));
    // Clore définitivement : des fiches sans `sa` ni `caf` (effacés par « Clore » de la 1.293 à la 1.321). Dit seulement
    // quand un fichier se prépare (pas à côté du rappel d'un fichier déjà fait, qui, lui, les porte).
    if (mode.definitif && !mode.mesures) {
        r.sansMesures = _el('p', 'cloture-aide', MOTS.definitif.etape1SansMesures, { 'data-cloture-note': 'sans-mesures' });
        bloc.appendChild(r.sansMesures);
    }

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
    r.aideDeja = _el('p', 'cloture-aide', MOTS.definitif.dejaFaitAide);
    bloc.appendChild(r.etat1);
    bloc.appendChild(r.aideDeja);
    r.btnRevenir = _el('button', 'btn btn-neutre', MOTS.revenir, { type: 'button', 'data-cloture': 'revenir' });
    r.message = _el('p', 'cloture-refus', null, { role: 'alert' });
    bloc.appendChild(r.btnRevenir);
    bloc.appendChild(r.message);
    return bloc;
}

/**
 * L'étape du portrait : une ligne par groupe-cours (`PortraitTrimestreEcran.ligneDuGroupe`), posées par `ouvrir`
 * une fois l'état créé. Facultative : rien ici n'allume ni n'éteint « Clore ».
 */
function _construireEtapePortrait(r) {
    var bloc = _el('section', 'cloture-etape', null, { 'data-etape': 'portrait' });
    bloc.appendChild(_el('h4', 'cloture-etape-titre', MOTS.portrait.etape));
    bloc.appendChild(_el('p', 'cloture-aide', MOTS.portrait.aide));
    r.attentePortrait = _el('p', 'ui-dialogue-case-aide cloture-attente', MOTS.portrait.attente);
    bloc.appendChild(r.attentePortrait);
    r.portraitLignes = _el('div', 'cloture-portraits');
    bloc.appendChild(r.portraitLignes);
    return bloc;
}

/**
 * Lot 3 (24 déc. 2026) — « Clore définitivement » : le rappel des groupes-cours sans appréciation, en tête. Il ne
 * retient rien : on peut passer outre. « Ajouter une appréciation » ferme la fenêtre ; l'appelant ouvre le trimestre.
 */
function _construireRappelAppreciation(r, groupes) {
    var bloc = _el('section', 'cloture-etape', null, { 'data-etape': 'appreciation' });
    bloc.appendChild(_el('p', 'cloture-avis', MOTS.portrait.sansAppreciation(_nomsDesGroupes(groupes)), { 'data-cloture-note': 'sans-appreciation' }));
    bloc.appendChild(_el('button', 'btn btn-neutre', MOTS.portrait.ajouterAppreciation, { type: 'button', 'data-cloture': 'ajouter-appreciation' }));
    return bloc;
}

/** « groupe 00001 » ; le cours devant quand deux groupes-cours portent le même numéro. */
function _nomsDesGroupes(groupes) {
    return groupes.map(function(g) {
        var jumeaux = groupes.filter(function(x) { return x.groupe === g.groupe; }).length > 1;
        return (!g.groupe || jumeaux) ? g.titre : 'groupe ' + g.groupe;
    });
}

/** Les étapes se numérotent dans l'ordre où elles paraissent : le chiffre écrit dans `MOTS` n'est qu'un défaut. */
function _numeroterLesEtapes(corps) {
    var n = 0;
    Array.prototype.forEach.call(corps.querySelectorAll('.cloture-etape-titre'), function(titre) {
        n++;
        titre.textContent = titre.textContent.replace(/^\d+\. /, n + '. ');
    });
}

/** Les lignes du portrait lisent, au clic, les notes confirmées et le fichier déjà relu de la fenêtre. */
function _poserLesPortraits(r, etat, groupes, surProduit) {
    if (!r.portraitLignes) return;
    groupes.forEach(function(g) {
        r.portraitLignes.appendChild(window.PortraitTrimestreEcran.ligneDuGroupe(etat.id, g, {
            niveauTitre: 'h5',
            notes: function() { return etat.livrees; },
            session: function() { return etat.fichier === 'enregistre' ? etat.session : null; },
            surProduit: function(groupeCoursId, nom) { etat.portraits[groupeCoursId] = nom; if (surProduit) surProduit(); }
        }));
    });
    r.portraitLignes.appendChild(_el('p', 'cloture-aide', window.PortraitTrimestreEcran.MOTS.avertissement, { 'data-portrait': 'avertissement' }));
}

/** Les groupes-cours dont un portrait peut se produire ; aucun (ou module absent) : pas d'étape. */
function _groupesDuPortrait(id) {
    if (!window.PortraitTrimestreEcran || !window.PortraitTrimestreProduction) return [];
    try { return window.PortraitTrimestreProduction.groupes(id); } catch (e) { console.error('[Clôture] Groupes du portrait :', e); return []; }
}

/** « Clore » : ce qui retient encore le bouton. Pas une étape (1.322 : l'effacement est retiré, son étape aussi). */
function _construireAttenteFichier(r) {
    r.attente = _el('p', 'ui-dialogue-case-aide cloture-attente', MOTS.attenteFichier, { 'data-cloture-note': 'attente-fichier' });
    return r.attente;
}

/** Clore définitivement : ce qui part, ce qui reste hors de portée, et le nom à retaper. */
function _construireEtape2Definitive(r, trimestre, mode) {
    var D = MOTS.definitif;
    var bloc = _el('section', 'cloture-etape', null, { 'data-etape': '2' });
    bloc.appendChild(_el('h4', 'cloture-etape-titre', D.etape2));
    bloc.appendChild(_el('p', 'cloture-aide', D.detruit));
    bloc.appendChild(_el('p', 'cloture-aide', D.resteDehors));
    bloc.appendChild(_el('p', 'cloture-aide', D.resteDedans));
    // Lot C des suivis (26 déc. 2026) : qui, de ce trimestre, reste sous son nom.
    var phraseSuivis = _phraseDesSuivis(mode.suivis || []);
    if (phraseSuivis) bloc.appendChild(_el('p', 'cloture-avis', phraseSuivis, { 'data-cloture-note': 'suivis-nominatifs' }));
    r.sansFichierDefinitif = _el('p', 'cloture-avis', D.sansFichier, { 'data-cloture-note': 'rien-ne-reste' });
    bloc.appendChild(r.sansFichierDefinitif);
    // Lot 3 du portrait : avant la destruction, dire les portraits non produits. La phrase n'exige rien.
    if (mode.portrait) {
        r.portraitsNonProduits = _el('p', 'cloture-avis', '', { 'data-cloture-note': 'portraits-non-produits' });
        bloc.appendChild(r.portraitsNonProduits);
    }
    bloc.appendChild(_el('label', 'cloture-libelle', D.saisie(trimestre.nom || trimestre.id), { 'for': 'cloture-nom-retape' }));
    r.nomRetape = _el('input', 'controle-form', null, { type: 'text', id: 'cloture-nom-retape', autocomplete: 'off', 'data-cloture-saisie': 'nom' });
    bloc.appendChild(r.nomRetape);
    return bloc;
}

/** Les mots du geste « Anonymiser et figer » : ils vivent avec sa logique (js/anonymiser-trimestre.js). */
function _motsAnonymiser() { return window.AnonymiserTrimestre.MOTS; }

/** Anonymiser et figer : ce qui disparaît, ce qui reste, ce que Luciole ne peut pas atteindre. */
function _construireEtape2Anonymiser(r, mode) {
    var A = _motsAnonymiser();
    var bloc = _el('section', 'cloture-etape', null, { 'data-etape': 'anonymiser-bilan' });
    bloc.appendChild(_el('h4', 'cloture-etape-titre', A.etape2));
    bloc.appendChild(_el('p', 'cloture-aide', A.detruit, { 'data-cloture-note': 'anonymiser-detruit' }));
    bloc.appendChild(_el('p', 'cloture-aide', A.reste, { 'data-cloture-note': 'anonymiser-reste' }));
    bloc.appendChild(_el('p', 'cloture-aide', A.resteDehors));
    bloc.appendChild(_el('p', 'cloture-aide', A.limites));
    if ((mode.suivis || []).length > 0) bloc.appendChild(_el('p', 'cloture-avis', A.suivis(mode.suivis.length), { 'data-cloture-note': 'suivis-nominatifs' }));
    return bloc;
}

/** Anonymiser et figer : préparer, relire les passages douteux, retaper le nom. */
function _construireEtape3Anonymiser(r, trimestre) {
    var A = _motsAnonymiser();
    var bloc = _el('section', 'cloture-etape', null, { 'data-etape': 'anonymiser' });
    bloc.appendChild(_el('h4', 'cloture-etape-titre', A.etape3));
    r.attente = _el('p', 'ui-dialogue-case-aide cloture-attente', A.attenteFichier, { 'data-cloture-note': 'attente-fichier' });
    bloc.appendChild(r.attente);
    r.btnPreparerSurPlace = _el('button', 'btn btn-principal', A.preparer, { type: 'button', 'data-cloture': 'preparer-anonymisation' });
    bloc.appendChild(r.btnPreparerSurPlace);
    r.relectureSurPlace = _el('div', 'cloture-relecture');
    r.bilanSurPlace = _el('p', 'cloture-bilan', null, { role: 'status', 'data-cloture-note': 'anonymisation-prete' });
    r.passagesSurPlace = _el('div', 'cloture-passages');
    r.relectureSurPlace.appendChild(r.bilanSurPlace);
    r.relectureSurPlace.appendChild(r.passagesSurPlace);
    bloc.appendChild(r.relectureSurPlace);
    r.messageSurPlace = _el('p', 'cloture-refus', null, { role: 'alert', 'data-cloture-note': 'anonymisation-refus' });
    bloc.appendChild(r.messageSurPlace);
    bloc.appendChild(_el('label', 'cloture-libelle', A.saisie(trimestre.nom || trimestre.id), { 'for': 'cloture-nom-retape' }));
    r.nomRetape = _el('input', 'controle-form', null, { type: 'text', id: 'cloture-nom-retape', autocomplete: 'off', 'data-cloture-saisie': 'nom' });
    bloc.appendChild(r.nomRetape);
    return bloc;
}

/** La fenêtre « Anonymiser et figer » : le rappel de conservation, le fichier (facultatif), le bilan, la relecture. */
function _construireAnonymiser(r, corps, trimestre, mode) {
    var A = _motsAnonymiser();
    corps.appendChild(_el('p', null, A.intro));
    corps.appendChild(_el('p', 'cloture-avis', A.conservation, { 'data-cloture-note': 'conservation' }));
    corps.appendChild(_construireEtape1(r, mode));
    corps.appendChild(_construireEtape2Anonymiser(r, mode));
    corps.appendChild(_construireEtape3Anonymiser(r, trimestre));
}

function _construire(trimestre, mode) {
    var r = {};
    r.overlay = _el('div', 'modal-overlay actif', null, { id: 'overlay-cloture-trimestre', role: 'presentation' });
    var modal = _el('div', 'modal-contenu modal-cloture', null, { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'cloture-titre' });
    modal.appendChild(_el('h3', 'modal-titre', mode.anonymiser ? _motsAnonymiser().titre(trimestre.nom) : (mode.definitif ? MOTS.definitif.titre(trimestre.nom) : MOTS.titre(trimestre.nom)), { id: 'cloture-titre' }));
    var corps = _el('div', 'modal-section');
    if (mode.anonymiser) _construireAnonymiser(r, corps, trimestre, mode);
    else _construireLesEtapes(r, corps, trimestre, mode);
    _numeroterLesEtapes(corps);
    modal.appendChild(corps);
    var actions = _el('div', 'modal-actions');
    r.btnAnnuler = _el('button', 'btn btn-neutre', MOTS.annuler, { type: 'button', 'data-cloture': 'annuler' });
    var motDuBouton = mode.anonymiser ? _motsAnonymiser().bouton : (mode.definitif ? MOTS.definitif.clore : MOTS.clore);
    r.btnClore = _el('button', (mode.definitif || mode.anonymiser) ? 'btn btn-supprimer' : 'btn btn-principal', motDuBouton, { type: 'button', 'data-cloture': 'clore' });
    actions.appendChild(r.btnAnnuler);
    actions.appendChild(r.btnClore);
    modal.appendChild(actions);
    r.overlay.appendChild(modal);
    return r;
}

/** Les étapes de « Clore » et de « Clore définitivement ». */
function _construireLesEtapes(r, corps, trimestre, mode) {
    corps.appendChild(_el('p', null, mode.definitif ? MOTS.definitif.intro : MOTS.intro));
    // L'ordre (consigne du portrait, § 3.2). « Clore » : notes, fichier, portrait. « Clore
    // définitivement » : rappel d'appréciation, notes (à faire ou à revoir), portrait, fichier, destruction.
    if (mode.sansAppreciation && mode.sansAppreciation.length > 0) corps.appendChild(_construireRappelAppreciation(r, mode.sansAppreciation));
    corps.appendChild(_construireEtapeNotes(r, mode));
    if (mode.portrait && mode.definitif) corps.appendChild(_construireEtapePortrait(r));
    corps.appendChild(_construireEtape1(r, mode));
    if (mode.portrait && !mode.definitif) corps.appendChild(_construireEtapePortrait(r));
    corps.appendChild(mode.definitif ? _construireEtape2Definitive(r, trimestre, mode) : _construireAttenteFichier(r));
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

function _choixLus(r, conteneur) {
    var choix = {};
    Array.prototype.forEach.call((conteneur || r.passages).querySelectorAll('select[data-passage]'), function(s) {
        choix[s.getAttribute('data-passage')] = s.value;
    });
    return choix;
}

function _nomRetapeJuste(r, etat) {
    return !!r.nomRetape && r.nomRetape.value.trim() === etat.nomTrimestre;
}

/** Ce que l'étape 1 dit une fois le fichier décidé : enregistré, refusé, ou déjà fait à « Clore ». */
function _motDuFichier(etat) {
    if (etat.fichier === 'enregistre') return MOTS.fichierEnregistre(etat.nomFichier);
    if (etat.fichier === 'refuse') return MOTS.fichierRefuse;
    if (etat.fichier === 'deja') return MOTS.definitif.dejaFait(etat.dejaFait.nom, _dateLongue(etat.dejaFait.date));
    return '';
}

function _dessinerEtape1(r, etat, decide, notees) {
    _montrer(r.saisie, notees && etat.fichier === 'saisie');
    _montrer(r.relecture, etat.fichier === 'relecture');
    _montrer(r.etat1, decide);
    _montrer(r.aideDeja, etat.fichier === 'deja');
    _montrer(r.btnRevenir, etat.fichier === 'refuse' || etat.fichier === 'deja');
    r.btnRevenir.textContent = etat.fichier === 'deja' ? MOTS.definitif.refaire : MOTS.revenir;
    r.etat1.textContent = _typo(_motDuFichier(etat));
    r.message.textContent = _typo(etat.message || '');
    _montrer(r.message, !!etat.message);
    if (r.sansMesures) _montrer(r.sansMesures, etat.fichier === 'saisie' || etat.fichier === 'relecture');
    r.btnPreparer.disabled = etat.occupe;
    r.btnRefuser.disabled = etat.occupe;
    r.btnEnregistrer.disabled = etat.occupe;
    r.btnPreparer.textContent = etat.occupe && etat.fichier === 'saisie' ? MOTS.preparation : MOTS.preparer;
}

/** Clore définitivement : le nom à retaper attend le fichier, le bouton attend le nom juste. */
function _dessinerFinDefinitive(r, etat, decide) {
    _montrer(r.sansFichierDefinitif, etat.fichier === 'refuse');
    if (r.portraitsNonProduits) {
        var restants = etat.groupesPortrait.filter(function(g) { return !etat.portraits[g.id]; });
        r.portraitsNonProduits.textContent = _typo(restants.length > 0 ? MOTS.portrait.nonProduit(_nomsDesGroupes(restants)) : '');
        _montrer(r.portraitsNonProduits, restants.length > 0);
    }
    r.nomRetape.disabled = !decide || etat.occupe;
    r.btnClore.disabled = !decide || etat.occupe || !_nomRetapeJuste(r, etat);
    r.btnClore.textContent = etat.detruit ? MOTS.definitif.enCours : MOTS.definitif.clore;
}

/** Anonymiser et figer : la préparation attend le fichier ; le nom à retaper attend la préparation ; le bouton, le nom juste. */
function _dessinerFinAnonymiser(r, etat, decide) {
    var A = _motsAnonymiser();
    var pret = etat.surPlace === 'pret';
    _montrer(r.attente, !decide);
    _montrer(r.btnPreparerSurPlace, decide && !pret);
    r.btnPreparerSurPlace.disabled = etat.occupe;
    r.btnPreparerSurPlace.textContent = etat.surPlace === 'preparation' ? A.preparation : A.preparer;
    _montrer(r.relectureSurPlace, decide && pret);
    r.messageSurPlace.textContent = _typo(etat.messageSurPlace || '');
    _montrer(r.messageSurPlace, !!etat.messageSurPlace);
    r.nomRetape.disabled = !decide || !pret || etat.occupe;
    r.btnClore.disabled = !decide || !pret || etat.occupe || !_nomRetapeJuste(r, etat);
    r.btnClore.textContent = etat.detruit ? A.enCours : A.bouton;
}

/** Lit le trimestre et montre ce qu'il y a à relire avant d'anonymiser. Rien n'est écrit. */
async function _gestePreparerSurPlace(r, etat) {
    var A = _motsAnonymiser();
    etat.occupe = true;
    etat.surPlace = 'preparation';
    etat.messageSurPlace = '';
    _dessiner(r, etat);
    try {
        etat.sessionSurPlace = await window.AnonymiserTrimestre.preparer(etat.id);
        etat.surPlace = 'pret';
        var passages = etat.sessionSurPlace.rapport.passages;
        r.bilanSurPlace.textContent = _typo(A.pret(etat.sessionSurPlace.rapport.comptes.eleves));
        while (r.passagesSurPlace.firstChild) r.passagesSurPlace.removeChild(r.passagesSurPlace.firstChild);
        if (passages.length === 0) {
            r.passagesSurPlace.appendChild(_el('p', 'cloture-aide', MOTS.aucunPassage));
        } else {
            r.passagesSurPlace.appendChild(_el('h5', 'cloture-passages-titre', MOTS.passagesTitre(passages.length)));
            r.passagesSurPlace.appendChild(_el('p', 'cloture-aide', A.passagesAide));
            passages.forEach(function(p) { r.passagesSurPlace.appendChild(_lignePassage(p)); });
        }
    } catch (e) {
        if (!e || !e.code) console.error('[Clôture] Préparation de l\'anonymisation :', e);
        etat.surPlace = 'attente';
        etat.sessionSurPlace = null;
        etat.messageSurPlace = (e && e.code && e.message) || A.erreurs.preparation;
    }
    etat.occupe = false;
    _dessiner(r, etat);
    if (etat.surPlace === 'pret') r.nomRetape.focus();
}

async function _gesteAnonymiser(r, etat, fermer) {
    if (!_nomRetapeJuste(r, etat) || etat.surPlace !== 'pret') return;
    etat.occupe = true;
    etat.detruit = true;
    etat.messageSurPlace = '';
    _dessiner(r, etat);
    var resultat;
    try {
        resultat = await window.AnonymiserTrimestre.appliquer(etat.id, etat.sessionSurPlace, _choixLus(r, r.passagesSurPlace));
    } catch (e) {
        console.error('[Clôture] Anonymisation :', e);
        resultat = { success: false, error: _motsAnonymiser().erreurs.preparation };
    }
    if (resultat && resultat.success) {
        fermer({ clos: true, fige: true, fichiers: resultat.fichiers || null });
        return;
    }
    etat.occupe = false;
    etat.detruit = false;
    etat.messageSurPlace = (resultat && resultat.error) || _motsAnonymiser().erreurs.preparation;
    _dessiner(r, etat);
}

/**
 * L'écran suit l'état : 'saisie' → 'relecture' → 'enregistre', ou 'refuse'. Clore définitivement part de
 * 'deja' quand un fichier a été enregistré à « Clore » : il est rappelé, pas refait d'office.
 */
function _dessiner(r, etat) {
    var notees = _dessinerNotes(r, etat);
    var decide = notees && (etat.fichier === 'enregistre' || etat.fichier === 'refuse' || etat.fichier === 'deja');
    _dessinerEtape1(r, etat, decide, notees);
    if (r.portraitLignes) { _montrer(r.portraitLignes, notees); _montrer(r.attentePortrait, !notees); }
    if (etat.anonymiser) { _dessinerFinAnonymiser(r, etat, decide); return; }
    if (etat.definitif) { _dessinerFinDefinitive(r, etat, decide); return; }
    _montrer(r.attente, notees && !decide);
    r.btnClore.disabled = !decide || etat.occupe;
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
    if (etat.fichier === 'enregistre') _focusApresLeFichier(r, etat);
}

/** Une fois le fichier décidé : le nom à retaper, « Clore », ou la préparation de l'anonymisation. */
function _focusApresLeFichier(r, etat) {
    (etat.anonymiser ? r.btnPreparerSurPlace : (r.nomRetape || r.btnClore)).focus();
}

async function _gesteCloreDefinitivement(r, etat, fermer) {
    if (!_nomRetapeJuste(r, etat)) return;
    etat.occupe = true;
    etat.detruit = true;
    etat.message = '';
    _dessiner(r, etat);
    var resultat;
    try {
        resultat = await cloreDefinitivement(etat.id, { fichier: etat.fichier === 'enregistre' ? etat.nomFichier : null });
    } catch (e) {
        console.error('[Clôture] Clôture définitive :', e);
        resultat = { success: false, error: (e && e.message) || 'erreur' };
    }
    if (resultat && resultat.success) {
        fermer({ clos: true, definitif: true, fichiers: resultat.fichiers || null, suivis: etat.suivis || 0 });
        return;
    }
    etat.occupe = false;
    etat.detruit = false;
    etat.message = 'Erreur : ' + ((resultat && (resultat.error || resultat.message)) || 'clôture refusée');
    _dessiner(r, etat);
}

function _gesteClore(r, etat, fermer) {
    if (etat.anonymiser) { _gesteAnonymiser(r, etat, fermer); return; }
    if (etat.definitif) { _gesteCloreDefinitivement(r, etat, fermer); return; }
    var resultat = clore(etat.id, { fichier: etat.fichier === 'enregistre' ? etat.nomFichier : null, notes: etat.livrees });
    if (resultat && resultat.success) {
        fermer({ clos: true });
        return;
    }
    // Un refus de clôture remplit `message`, pas `error` (#1002).
    etat.message = 'Erreur : ' + ((resultat && (resultat.error || resultat.message)) || 'clôture refusée');
    _dessiner(r, etat);
}

/** Ce que la fenêtre sait avant de s'ouvrir, selon son mode : « Clore », « Clore définitivement », « Anonymiser et figer ». */
function _depart(id, trimestre, options) {
    var mode = options || {};
    var anonymiser = mode.anonymiser === true;
    var definitif = !anonymiser && mode.definitif === true;
    var refus = anonymiser ? window.AnonymiserTrimestre.refus(id) : (definitif ? refusDefinitif(id) : null);
    if (refus) return { refus: refus };
    var fichier = trimestre.codexDataAnonyme;
    // La liste des notes : à faire à « Clore » ; à « Clore définitivement », à faire si elle n'a jamais été inscrite,
    // sinon déjà confirmée et à revoir au besoin (« Revoir les notes »).
    var inscrites = definitif && notesInscrites(id) ? window.db.getSync(id + '_' + CLE_NOTES, {}) : null;
    var avecNotes = !inscrites && !anonymiser;
    return {
        anonymiser: anonymiser, definitif: definitif,
        deja: (definitif || anonymiser) && fichier && fichier.nom ? fichier : null,
        inscrites: inscrites, avecNotes: avecNotes, focusEnTete: avecNotes || anonymiser,
        groupesPortrait: anonymiser ? [] : _groupesDuPortrait(id)
    };
}

/**
 * Ouvre la fenêtre de clôture. Rend une promesse : `{ clos: true }` si le trimestre est clos,
 * `{ clos: false }` si la fenêtre est fermée sans clore.
 */
function ouvrir(id, options) {
    var trimestre = _trimestre(id);
    if (!trimestre) return Promise.resolve({ clos: false, erreur: MOTS.erreurs.introuvable });
    // « Anonymiser et figer » (2 janv. 2027) : la même fenêtre, sur un trimestre déjà clos. Comme à « Clore
    // définitivement », le fichier fait à « Clore » est rappelé ; il n'y a ni liste de notes ni portrait (ils restent
    // possibles après : le trimestre demeure).
    var d = _depart(id, trimestre, options);
    if (d.refus) return Promise.resolve({ clos: false, erreur: d.refus });
    var anonymiser = d.anonymiser, definitif = d.definitif, deja = d.deja, inscrites = d.inscrites, avecNotes = d.avecNotes, groupesPortrait = d.groupesPortrait;
    return new Promise(function(resolve) {
        var focusAvant = document.activeElement;
        var suivis = suivisDuTrimestre(id);   // lot C des suivis : nommés avant la destruction (seule la fenêtre définitive les montre)
        var r = _construire(trimestre, {
            suivis: suivis, anonymiser: anonymiser,
            definitif: definitif, mesures: definitif && mesuresEncoreLa(id), portrait: groupesPortrait.length > 0,
            // Lot 3 : à « Clore définitivement », les groupes-cours sans appréciation sont rappelés avant tout.
            sansAppreciation: definitif ? groupesPortrait.filter(function(g) { return !g.aAppreciation; }) : []
        });
        var etat = {
            id: id, fichier: deja ? 'deja' : 'saisie', session: null, nomFichier: '', message: '', occupe: false,
            anonymiser: anonymiser, surPlace: 'attente', sessionSurPlace: null, messageSurPlace: '',
            definitif: definitif, dejaFait: deja, nomTrimestre: String(trimestre.nom || trimestre.id).trim(), detruit: false,
            notes: avecNotes ? 'chargement' : 'confirmees', liste: [], livrees: inscrites, inscrites: inscrites, compteNotes: inscrites ? _compteDesNotes(inscrites) : null, messageNotes: '',
            portraits: {}, groupesPortrait: groupesPortrait, suivis: suivis.length
        };
        _poserLesPortraits(r, etat, groupesPortrait, function() { _dessiner(r, etat); });
        r.pseudonyme.value = pseudonymeGarde();

        function fermer(issue) {
            document.removeEventListener('keydown', surTouche, true);
            if (r.overlay.parentNode) r.overlay.parentNode.removeChild(r.overlay);
            // Le secret de la session (la correspondance) part avec elle : rien ne le garde.
            etat.session = null;
            etat.sessionSurPlace = null;
            if (focusAvant && typeof focusAvant.focus === 'function') { try { focusAvant.focus(); } catch (e) { /* élément détaché */ } }
            resolve(issue);
        }
        function surTouche(e) {
            // Une fenêtre de l'application ouverte par-dessus (« Téléchargement lancé ») répond d'abord.
            if (e.key !== 'Escape' || document.getElementById('overlay-ui-dialogue') || etat.detruit) return;
            e.preventDefault();
            fermer({ clos: false });
        }
        var gestes = {
            'confirmer-notes': function() { _gesteConfirmerNotes(r, etat); },
            'revoir-notes': function() { _gesteRevoirNotes(r, etat); },
            preparer: function() { _gestePreparer(r, etat); },
            refuser: function() { etat.fichier = 'refuse'; etat.session = null; etat.message = ''; _dessiner(r, etat); _focusApresLeFichier(r, etat); },
            'preparer-anonymisation': function() { _gestePreparerSurPlace(r, etat); },
            revenir: function() { etat.fichier = 'saisie'; etat.message = ''; _dessiner(r, etat); r.pseudonyme.focus(); },
            enregistrer: function() { _gesteEnregistrer(r, etat); },
            annuler: function() { fermer({ clos: false }); },
            'ajouter-appreciation': function() { fermer({ clos: false, ajouterAppreciation: true }); },
            clore: function() { _gesteClore(r, etat, fermer); }
        };
        r.overlay.addEventListener('click', function(e) {
            var bouton = e.target && e.target.closest ? e.target.closest('button[data-cloture]') : null;
            if (!bouton || bouton.disabled || etat.occupe) return;
            var geste = gestes[bouton.getAttribute('data-cloture')];
            if (geste) geste();
        });
        // Le nom retapé allume ou éteint « Clore définitivement » à chaque frappe.
        if (r.nomRetape) r.nomRetape.addEventListener('input', function() { _dessiner(r, etat); });
        document.addEventListener('keydown', surTouche, true);
        document.body.appendChild(r.overlay);
        _dessiner(r, etat);
        // Le focus fait défiler la fenêtre : il se pose sur la PREMIÈRE chose à lire. Lot 3 du portrait : à « Clore
        // définitivement », le rappel d'appréciation puis le portrait passent avant le fichier.
        _focusAOuverture(r, { avecNotes: d.focusEnTete, portraitDAbord: definitif && groupesPortrait.length > 0, deja: deja });
        if (avecNotes) _chargerLesNotes(r, etat);
    });
}

window.ClotureTrimestre = {
    CLE_PSEUDONYME: CLE_PSEUDONYME,
    CLE_TRACES: CLE_TRACES,
    MOTS: MOTS,
    lignePassage: _lignePassage,
    ouvrir: ouvrir,
    cloreDefinitivement: cloreDefinitivement,
    refusDefinitif: refusDefinitif,
    tracesGardees: tracesGardees,
    suivisDuTrimestre: suivisDuTrimestre,
    trimestresARappeler: trimestresARappeler,
    genererRappel: genererRappel,
    CLE_NOTES: CLE_NOTES,
    listeDesNotes: listeDesNotes,
    notesLivreesDe: notesLivreesDe,
    notesInscrites: notesInscrites,
    confirmerNotes: confirmerNotes,
    preparerFichier: preparerFichier,
    reglagesDeLaPratique: reglagesDeLaPratique,
    nomDuFichier: nomDuFichier,
    pseudonymeGarde: pseudonymeGarde,
    clore: clore
};

})();
