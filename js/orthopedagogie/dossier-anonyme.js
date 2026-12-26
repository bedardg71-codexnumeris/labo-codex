/* ===============================
   MODULE : LE FICHIER ANONYMISÉ D'UN DOSSIER D'AIDE (23 déc. 2026)
   Décisions de Grégoire (23 déc. 2026, revue de la Loi 25, constat 2) : avant de détruire un dossier d'aide, OFFRIR
   d'en garder un fichier anonymisé, comme à la clôture d'un trimestre ; un fichier PAR DOSSIER ; les dates réelles y
   restent. Le moteur : `CodexDataAnonyme.construireDossier` (js/codex-data-anonyme.js). Ici : la conversation seulement
   (offre, pseudonyme, relecture des passages douteux, sceau, téléchargement). RIEN n'est écrit au stockage : le
   pseudonyme enregistré par la clôture (`pseudonymeCodexData`) est LU s'il existe, jamais écrit d'ici.

   API (window.DossierAnonyme)
     offrir(service, dossier, typeService) → Promise<'fichier' | 'sans' | null>
     faire(construireAvec) → Promise<document scellé | null> : pseudonyme, relecture, sceau (sert aussi aux suivis longitudinaux)
       'fichier' : le fichier est scellé et son téléchargement lancé ; 'sans' : refus exprès ; null : on arrête tout.
   Mots A1 à A14 : VALIDÉS par Grégoire le 24 déc. 2026, 6 h 43 (Toronto).
   =============================== */
(function() {
'use strict';

var MOTS = {
    titre: 'Garder un fichier anonymisé ?',                                                              // A1
    question: 'Avant de détruire ce dossier, tu peux en garder un fichier anonymisé : sans nom, sans DA, avec un surnom tiré au hasard. Les dates y restent. Ce fichier raconte le suivi d\'une seule personne : quelqu\'un qui la connaît pourrait la reconnaître à son parcours.',   // A2
    choixFichier: 'Enregistrer un fichier anonymisé, puis détruire',                                     // A3
    choixSans: 'Détruire sans garder de fichier',                                                        // A4
    continuer: 'Continuer',                                                                              // A5
    pseudoTitre: 'Ton pseudonyme',                                                                       // A6
    pseudoQuestion: 'Le fichier sera signé de ce pseudonyme, à la place de ton nom.',                    // A7
    pseudoCourt: 'Écris un pseudonyme d\'au moins deux caractères.',                                     // A8
    pseudoNom: 'Ce pseudonyme porte un nom connu. Choisis-en un autre.',                                 // A9
    relireTitre: function(i, n) { return 'Passage à relire (' + i + ' de ' + n + ')'; },                 // A10
    relireQuestion: function(p) { return '« ' + p.avant + '[' + p.mot + ']' + p.apres + ' » Le mot entre crochets est peut-être un nom. Que devient-il dans le fichier ?'; },   // A11
    relireLaisser: 'Le laisser : ce n\'est pas un nom',                                                  // A12
    relireRemplacer: function(p) { return 'Le remplacer par « ' + p.propose + ' »'; },                   // A12
    relireRetirer: 'Le retirer',                                                                         // A12
    // 26 déc. 2026 : un texte écrit pour tout un sous-groupe, relu en entier (fichier des suivis). Mots VALIDÉS par Grégoire le 26 déc. 2026, 7 h 46 (G1 à G3).
    relireGroupeQuestion: function(p) { return '« ' + p.mot + ' » Ce texte a été écrit pour tout un sous-groupe. Relis-le : nomme-t-il encore quelqu\'un ?'; },   // G1
    relireGroupeGarder: 'Le garder dans le fichier',                                                     // G2
    relireGroupeRetirer: 'Retirer ce texte du fichier',                                                  // G3
    fuite: 'Le fichier porte encore un nom ou un DA : il n\'a pas été enregistré, et le dossier n\'est pas détruit.',   // A13
    echec: 'Le fichier n\'a pas pu être fait. Le dossier n\'est pas détruit.',                           // A14
    nomFichier: function(id, jour) { return 'dossier-aide-anonyme-' + id + '-' + jour + '.json'; }
};

function _dialogues() { return window.uiDialogues; }
function _lireGlobale(nom) { try { return (typeof db !== 'undefined' && db.getSync) ? db.getSync(nom, null) : null; } catch (e) { return null; } }

/** Le pseudonyme : celui que la clôture a gardé, sinon demandé. null : annulé. */
async function _pseudonyme() {
    var garde = _lireGlobale('pseudonymeCodexData');
    if (typeof garde === 'string' && garde.trim().length >= 2) return garde.trim();
    var saisi = await _dialogues().demanderSaisie({
        titre: MOTS.pseudoTitre, message: MOTS.pseudoQuestion, texteConfirmer: MOTS.continuer,
        valider: function(v) { return String(v || '').trim().length >= 2 ? '' : MOTS.pseudoCourt; }
    });
    return saisi === null ? null : String(saisi).trim();
}

function _questionDuPassage(p, rang, total) {
    if (p.entier) {
        return {
            titre: MOTS.relireTitre(rang, total), message: MOTS.relireGroupeQuestion(p), texteConfirmer: MOTS.continuer,
            choix: [{ valeur: 'original', libelle: MOTS.relireGroupeGarder }, { valeur: 'masque', libelle: MOTS.relireGroupeRetirer }]
        };
    }
    var options = [{ valeur: 'original', libelle: MOTS.relireLaisser }];
    if (p.propose) options.push({ valeur: 'remplace', libelle: MOTS.relireRemplacer(p) });
    options.push({ valeur: 'masque', libelle: MOTS.relireRetirer });
    return { titre: MOTS.relireTitre(rang, total), message: MOTS.relireQuestion(p), choix: options, texteConfirmer: MOTS.continuer };
}

/** La relecture : un passage douteux à la fois. Rend les choix, ou null si la personne arrête. */
async function _relire(passages) {
    var choix = {};
    var retires = {};   // les textes retirés en entier : leurs mots ne sont plus demandés
    for (var i = 0; i < passages.length; i++) {
        var p = passages[i];
        if (!p.entier && retires[p._texte]) continue;
        var c = await _dialogues().demanderChoix(_questionDuPassage(p, i + 1, passages.length));
        if (c === null) return null;
        choix[p.id] = c;
        if (p.entier && c === 'masque') retires[p._texte] = true;
    }
    return choix;
}

function _construire(service, dossier, typeService, pseudonyme) {
    return window.CodexDataAnonyme.construireDossier({
        dossier: dossier, observations: service.observations, releves: service.releves, typeService: typeService,
        processus: (service.ensemble && Array.isArray(service.ensemble.cibles)) ? service.ensemble.cibles : []
    }, { pseudonyme: pseudonyme, profilEnseignant: _lireGlobale('profilEnseignant'), enseignants: _lireGlobale('enseignants') });
}

/**
 * Du pseudonyme au fichier scellé. Rend le document, ou null si la personne arrête en chemin.
 * `construireAvec(pseudonyme)` rend la session du moteur : le fichier d'un dossier d'aide ici, celui des suivis
 * longitudinaux dans js/registre-longitudinal.js (25 déc. 2026) : une seule conversation pour les deux.
 */
async function faire(construireAvec) {
    var session = null;
    while (!session) {
        var pseudonyme = await _pseudonyme();
        if (pseudonyme === null) return null;
        try { session = construireAvec(pseudonyme); }
        catch (e) {
            if (!e || e.code !== 'pseudonyme-identifiant') throw e;
            // Le pseudonyme gardé par la clôture porte un nom de CE dossier : on en demande un autre, sans rien écrire.
            var autre = await _dialogues().demanderSaisie({
                titre: MOTS.pseudoTitre, message: MOTS.pseudoNom, texteConfirmer: MOTS.continuer,
                valider: function(v) { return String(v || '').trim().length >= 2 ? '' : MOTS.pseudoCourt; }
            });
            if (autre === null) return null;
            try { session = construireAvec(String(autre).trim()); }
            catch (e2) { if (!e2 || e2.code !== 'pseudonyme-identifiant') throw e2; }
        }
    }
    var choix = await _relire(session.rapport.passages);
    if (choix === null) return null;
    window.CodexDataAnonyme.appliquerRelecture(session, choix);
    return window.CodexDataAnonyme.sceller(session);
}

async function offrir(service, dossier, typeService) {
    if (!window.CodexDataAnonyme || !window.FichierSortant || !_dialogues()) return 'sans';   // sans le moteur : le geste reste celui d'avant
    var reponse = await _dialogues().demanderChoix({
        titre: MOTS.titre, message: MOTS.question, texteConfirmer: MOTS.continuer,
        choix: [{ valeur: 'fichier', libelle: MOTS.choixFichier }, { valeur: 'sans', libelle: MOTS.choixSans }]
    });
    if (reponse !== 'fichier') return reponse;
    try {
        var doc = await faire(function(pseudonyme) { return _construire(service, dossier, typeService, pseudonyme); });
        if (!doc) return null;
        var blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
        window.FichierSortant.telecharger(blob, MOTS.nomFichier(doc.dossier_aide.id, doc.metadata.date_extraction));
        return 'fichier';
    } catch (e) {
        console.error('[dossier anonymisé]', e && e.code ? e.code : e);
        await _dialogues().informer({ titre: MOTS.titre, message: (e && e.code === 'fuite') ? MOTS.fuite : MOTS.echec });
        return null;
    }
}

window.DossierAnonyme = { MOTS: MOTS, offrir: offrir, faire: faire };

})();
