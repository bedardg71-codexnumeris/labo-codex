/* ===============================
   MODULE ATTRIBUTION-PRATIQUES-STOCK — #342 : mesurer, et réparer sur accord, l'auteur faux des
   pratiques déjà enregistrées (10 déc. 2026, session de la nuit)

   LE STOCK. La prévention de #342 (19 juin 2026, 1.20.0, PR n° 53 : plus de repli silencieux sur
   `enseignantsReels[0]`, « Inconnu » par défaut) TARIT LA SOURCE. Elle ne touche pas ce qui est déjà
   écrit : cas connu, « PAN-Littérature A25 », créée par Grégoire, s'affiche « par Bruno V. »
   (CLAUDE.md, « tarir n'est pas réparer »).

   À LA CONSOLE de l'onglet, sur le modèle de `ComptesErreurs.verifier()` (#1142) :
     await AttributionPratiques.verifier()                    → la liste ; n'écrit RIEN
     await AttributionPratiques.verifier({ reparer: true })   → réécrit les seules pratiques proposées
   ⛔ La réparation écrit dans ses données : elle ne tourne que sur l'accord de Grégoire, après
   qu'il a vu la liste, et exige un codex à jour (`Codex.estAJour`).

   OÙ L'ON CHERCHE : la bibliothèque des pratiques (`bibliothequePratiques`, globale) et les pratiques
   du trimestre actif (`cle('pratiquesConfigurables')`). Les modèles fournis intacts et la démo ne
   sont pas examinés. Un auteur n'est pas une note : la règle des notes d'A2025 et d'H2026 ne ferme
   rien ici, mais seul le trimestre actif est lu (les autres attendent un relevé à part, si besoin).

   L'AUTEUR AFFICHÉ est celui que lit la bibliothèque (`lignePratiqueBibliotheque`, pratiques-gestion.js) :
   `metadata_cc.auteur_original`, sinon `auteur`. L'AUTEUR RÉEL se déduit, sans certitude, de la
   provenance :
     reçue    la pratique porte une marque d'import (`auteurOriginal` ou `dateImport`) : son auteur
              réel est `auteurOriginal` ; listée si l'affiché en diffère
     d'ici    aucune marque d'import : créée ou copiée dans ce navigateur ; son auteur réel est
              l'utilisateur actif (`obtenirIdentiteCCUtilisateur`) ; listée si l'affiché en diffère
   PROPOSITION (règle posée le 10 déc. par la session de la nuit, à relire par Grégoire) : une pratique
   listée reçoit une proposition si l'auteur réel déduit est connu (ni vide ni « Inconnu »). Sinon elle
   est listée SANS proposition. Une pratique dont l'affiché est vide ou « Inconnu » n'est pas un auteur
   FAUX (c'est le cousin, l'auteur absent) : elle est comptée à part, sans être listée.

   ⚠ Limite assumée : une pratique d'un·e collègue reçue AVANT que l'import pose `auteurOriginal` paraît
   « d'ici » et serait proposée à tort. D'où la liste lue par Grégoire avant toute réparation.
   La réparation réécrit, dans chaque pratique proposée, les champs qui portent le nom faux
   (`metadata_cc.auteur_original`, `auteur`) et rien d'autre. Aucun nom d'élève n'est lu ni rendu.
   Spec : tests/integration/attribution-pratiques-stock-342.spec.js.
   =============================== */

(function() {
'use strict';

var CLE_BIBLIOTHEQUE = 'bibliothequePratiques';

function _copie(v) { return JSON.parse(JSON.stringify(v)); }

/** Comparaison des noms : sans accents, sans casse, espaces réduits. */
function _normaliser(nom) {
    return String(nom || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
}

function _estConnu(nom) {
    var n = _normaliser(nom);
    return n !== '' && n !== 'inconnu';
}

/** L'auteur que la bibliothèque affiche (`lignePratiqueBibliotheque`). */
function auteurAffiche(pratique) {
    return (pratique.metadata_cc && pratique.metadata_cc.auteur_original) || pratique.auteur || '';
}

function _ignoree(pratique) {
    if (!pratique || typeof pratique !== 'object') return true;
    if (pratique.estDemo || pratique.isDemo || pratique.estGabarit) return true;
    return typeof window.estModeleFourniIntact === 'function' && window.estModeleFourniIntact(pratique);
}

/**
 * Une pratique : null si rien à dire, sinon la ligne du rapport.
 * @param {Object} pratique
 * @param {string} lieu - 'bibliotheque' | 'trimestre'
 * @param {string} auteurActif
 * @returns {{ligne: Object|null, absent: boolean}}
 */
function examiner(pratique, lieu, auteurActif) {
    var affiche = auteurAffiche(pratique);
    if (!_estConnu(affiche)) return { ligne: null, absent: true };
    var recue = !!(pratique.auteurOriginal || pratique.dateImport);
    var reel = recue ? (pratique.auteurOriginal || '') : auteurActif;
    if (_estConnu(reel) && _normaliser(reel) === _normaliser(affiche)) return { ligne: null, absent: false };
    // Reçue sans `auteurOriginal` (seulement `dateImport`) : l'auteur réel n'est pas connu, l'affiché ne se juge pas.
    if (recue && !_estConnu(reel)) return { ligne: null, absent: false };
    return {
        absent: false,
        ligne: {
            lieu: lieu,
            id: pratique.id,
            nom: String(pratique.nom || ''),
            affiche: affiche,
            provenance: recue ? 'reçue' : 'd\'ici',
            proposition: _estConnu(reel) ? reel : null,
            pourquoi: recue
                ? 'reçue (auteurOriginal « ' + reel + ' »), affichée « par ' + affiche + ' »'
                : 'aucune marque d\'import : créée ou copiée ici, où l\'utilisateur actif est « ' + (auteurActif || 'Inconnu') + ' »'
        }
    };
}

/** La mesure, sans rien écrire. */
function mesurer(bibliotheque, duTrimestre, auteurActif) {
    var rapport = { trimestre: window.obtenirTrimestreId ? window.obtenirTrimestreId() : null, auteurActif: auteurActif,
        examinees: 0, auteurAbsent: 0, proposees: [], sansProposition: [] };
    [['bibliotheque', bibliotheque], ['trimestre', duTrimestre]].forEach(function(paire) {
        (paire[1] || []).forEach(function(pratique) {
            if (_ignoree(pratique)) return;
            rapport.examinees++;
            var r = examiner(pratique, paire[0], auteurActif);
            if (r.absent) rapport.auteurAbsent++;
            if (r.ligne) (r.ligne.proposition !== null ? rapport.proposees : rapport.sansProposition).push(r.ligne);
        });
    });
    return rapport;
}

/** La réparation d'une liste : les champs qui portent le nom faux, dans les seules pratiques proposées. */
function reparer(pratiques, proposees, lieu) {
    var ecrites = [];
    proposees.filter(function(l) { return l.lieu === lieu; }).forEach(function(ligne) {
        var pratique = pratiques.find(function(p) { return p && p.id === ligne.id; });
        if (!pratique || auteurAffiche(pratique) !== ligne.affiche) return;
        if (pratique.metadata_cc && pratique.metadata_cc.auteur_original === ligne.affiche) {
            pratique.metadata_cc = Object.assign(_copie(pratique.metadata_cc), { auteur_original: ligne.proposition });
        }
        if (pratique.auteur === ligne.affiche) pratique.auteur = ligne.proposition;
        ecrites.push({ lieu: lieu, id: ligne.id, nom: ligne.nom, avant: ligne.affiche, apres: ligne.proposition });
    });
    return ecrites;
}

/** La liste à la console, une ligne par pratique. */
function _dire(rapport) {
    console.warn('[#342] ' + rapport.examinees + ' pratique(s) examinée(s) (bibliothèque et trimestre ' + rapport.trimestre + ', utilisateur actif « '
        + rapport.auteurActif + ' ») : ' + rapport.proposees.length + ' auteur(s) à corriger proposé(s), ' + rapport.sansProposition.length
        + ' sans proposition (à toi de trancher), ' + rapport.auteurAbsent + ' sans auteur (non listées).');
    rapport.proposees.forEach(function(l) { console.warn('[#342] ' + l.lieu + ' · « ' + l.nom + ' » (' + l.id + ') : « ' + l.affiche + ' » → « ' + l.proposition + ' » — ' + l.pourquoi); });
    rapport.sansProposition.forEach(function(l) { console.warn('[#342] SANS PROPOSITION ' + l.lieu + ' · « ' + l.nom + ' » (' + l.id + ') : « ' + l.affiche + ' » — ' + l.pourquoi); });
}

/**
 * L'écriture des pratiques proposées, sur des copies : au-delà de 25 Ki, le tableau que `getSync` rend EST le cache
 * mémoire. Rend la liste des pratiques écrites, ou null si rien n'a pu l'être.
 */
function _ecrire(bibliotheque, duTrimestre, proposees) {
    var bibAEcrire = _copie(bibliotheque);
    var ecritesBib = reparer(bibAEcrire, proposees, 'bibliotheque');
    if (ecritesBib.length && db.setSync(CLE_BIBLIOTHEQUE, bibAEcrire) === false) {
        console.warn('[#342] L\'écriture de la bibliothèque a échoué : rien n\'est réparé.');
        return null;
    }
    if (ecritesBib.length && window.annoncerEcritureUsager) window.annoncerEcritureUsager(CLE_BIBLIOTHEQUE);
    var triAEcrire = _copie(duTrimestre);
    var ecritesTri = reparer(triAEcrire, proposees, 'trimestre');
    if (ecritesTri.length && sauvegarderDonneesSelonMode('pratiquesConfigurables', triAEcrire, { geste: 'Réparation de l\'auteur des pratiques (#342)' }) !== true) {
        console.warn('[#342] L\'écriture des pratiques du trimestre a échoué : ' + ecritesBib.length + ' pratique(s) de la bibliothèque réparée(s), aucune du trimestre.');
        return ecritesBib;
    }
    return ecritesBib.concat(ecritesTri);
}

/**
 * La fonction de console. Sans paramètre : la mesure, rien d'écrit. `{ reparer: true }` : la
 * réparation des pratiques proposées par la MÊME mesure, refaite au moment d'écrire.
 * @param {{reparer?: boolean}} [options]
 * @returns {Promise<Object|null>} le rapport (et `ecrites` après une réparation) ; null sur refus
 */
async function verifier(options) {
    if (typeof window.cle !== 'function' || !window.db) {
        console.warn('[#342] L\'application n\'est pas prête : rien n\'est mesuré.');
        return null;
    }
    var auteurActif = (typeof window.obtenirIdentiteCCUtilisateur === 'function') ? window.obtenirIdentiteCCUtilisateur() : 'Inconnu';
    var bibliotheque = db.getSync(CLE_BIBLIOTHEQUE, []) || [];
    var duTrimestre = db.getSync(cle('pratiquesConfigurables'), []) || [];
    var rapport = mesurer(bibliotheque, duTrimestre, auteurActif);
    var sortie = _copie(rapport);
    _dire(rapport);
    if (!options || options.reparer !== true) return sortie;

    // ⛔ L'ÉCRITURE : un codex à jour d'abord, et rien d'autre que les pratiques proposées.
    if (typeof window.Codex === 'undefined' || typeof window.Codex.estAJour !== 'function' || !window.Codex.estAJour()) {
        console.warn('[#342] Réparation refusée : mets d\'abord ton codex à jour (menu Codex), puis relance. Rien n\'est écrit.');
        return null;
    }
    var ecrites = rapport.proposees.length ? _ecrire(bibliotheque, duTrimestre, rapport.proposees) : [];
    if (ecrites === null) return null;
    sortie.ecrites = ecrites;
    console.warn('[#342] ' + ecrites.length + ' auteur(s) corrigé(s).');
    return sortie;
}

window.AttributionPratiques = { verifier: verifier, auteurAffiche: auteurAffiche };

})();
