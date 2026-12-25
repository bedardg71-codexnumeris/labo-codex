/* ===============================
   MODULE : LE PORTRAIT DU GROUPE — LA PRODUCTION ET LE RANGEMENT (portrait de fin de trimestre, lot 2, 24 déc. 2026)
   Consigne : CONSIGNE-2026-12-24-portrait-lots-2-et-3.md (§ 2.1, 2.5, 2.6)

   Deux choses, sans écran :
     1. LE RANGEMENT de « Ce que je retiens de ce groupe ». PROPRIÉTAIRE (SSOT, docs/DATA-OWNERSHIP.md) de la
        famille de clés `<trim>_portraitGroupe_gc_<groupeCoursId>`, forme `{ version: 1, retenu, dateModification }`.
     2. LA PRODUCTION du portrait d'un groupe-cours d'un trimestre NOMMÉ : lire le groupe en base
        (`Reserve.lireGroupeCoursEnBase`), en faire un codex data anonymisé EN MÉMOIRE, jamais enregistré
        (`CodexDataAnonyme.construire`), en tirer le contenu (`PortraitTrimestre.contenu`), puis le PDF.

   TOUT SE LIT PAR L'IDENTIFIANT DU TRIMESTRE, jamais par `cle()` ni par le trimestre ouvert : à « Clore », le
   trimestre visé n'est pas le trimestre actif.

   Le pseudonyme : le moteur en exige un, le portrait n'en montre aucun. Un mot neutre est passé, et il n'est pas
   rangé dans `pseudonymeCodexData`.

   Dépendances (à l'appel) : db, Reserve, CodexDataAnonyme, ClotureTrimestre (reglagesDeLaPratique),
   AppreciationEnseignement, PortraitTrimestre, PortraitTrimestrePDF, FichierSortant, TailleFichier,
   obtenirTrimestres, dateEnLettres, refuserSiTrimestreClos, annoncerEcritureUsager.
   API : window.PortraitTrimestreProduction
   =============================== */

(function() {
'use strict';

var NOM_CLE = 'portraitGroupe';
var SUFFIXE_GC = '_gc_';
var VERSION = 1;
// Ce qui remplace le nom de l'enseignant·e dans un texte du portrait (une grille « de Camille Bergeron »).
var PSEUDONYME_NEUTRE = '[enseignant\u00b7e]';
var GESTE = 'Ce que je retiens de ce groupe';

function _erreur(code) {
    var e = new Error(code);
    e.code = code;
    return e;
}

/* ===============================
   1. « CE QUE JE RETIENS DE CE GROUPE »
   =============================== */

function cleDuRetenu(trimestreId, groupeCoursId) {
    if (!trimestreId || !groupeCoursId) return null;
    return trimestreId + '_' + NOM_CLE + SUFFIXE_GC + groupeCoursId;
}

function lireRetenu(trimestreId, groupeCoursId) {
    var cleCible = cleDuRetenu(trimestreId, groupeCoursId);
    var v = cleCible ? window.db.getSync(cleCible, null) : null;
    return (v && typeof v === 'object' && v.version === VERSION && typeof v.retenu === 'string') ? v.retenu : '';
}

/**
 * Écrit le champ d'un groupe-cours. Un texte vide retire la clé ; un texte inchangé n'écrit rien.
 * @returns {boolean|null} vrai si écrit (ou rien à écrire) ; `null` si le trimestre est clos (le témoin l'a dit) ; faux sinon
 */
function ecrireRetenu(trimestreId, groupeCoursId, texte) {
    var cleCible = cleDuRetenu(trimestreId, groupeCoursId);
    if (!cleCible) return false;
    var propre = String(texte === null || texte === undefined ? '' : texte).replace(/\r\n?/g, '\n').trim();
    if (propre === lireRetenu(trimestreId, groupeCoursId)) return true;
    if (window.refuserSiTrimestreClos && window.refuserSiTrimestreClos(cleCible, GESTE)) return null;
    if (propre === '') {
        window.db.removeSync(cleCible);
    } else if (window.db.setSync(cleCible, { version: VERSION, retenu: propre, dateModification: new Date().toISOString() }) === false) {
        return false;
    }
    if (window.annoncerEcritureUsager) window.annoncerEcritureUsager(cleCible, { geste: GESTE });
    return true;
}

/* ===============================
   2. LES GROUPES-COURS D'UN TRIMESTRE NOMMÉ
   =============================== */

function _trimestre(id) {
    var liste = typeof window.obtenirTrimestres === 'function' ? window.obtenirTrimestres() : [];
    return (liste || []).filter(function(t) { return t && t.id === id; })[0] || null;
}

/** Les groupes-cours du trimestre, avec ce que l'écran en dit : `{ id, cours, nomCours, groupe, titre, aAppreciation, aCommentaires }`. */
function groupes(trimestreId) {
    var liste = (window.Reserve && window.Reserve.listerGroupesVersables(trimestreId)) || [];
    return liste.filter(function(g) { return g && g.id && g.source === 'groupe-cours'; }).map(function(g) {
        var enr = window.AppreciationEnseignement ? window.AppreciationEnseignement.lire(g.id, trimestreId) : null;
        var textes = enr && enr.commentaires && Array.isArray(enr.commentaires.textes) ? enr.commentaires.textes : [];
        return {
            id: g.id, cours: g.cours || '', nomCours: g.nomCours || '', groupe: g.groupe || '',
            titre: [g.cours, g.groupe ? 'groupe ' + g.groupe : ''].filter(Boolean).join(', ') || g.id,
            aAppreciation: !!enr,
            aCommentaires: textes.some(function(t) { return typeof t === 'string' && t.trim() !== ''; })
        };
    });
}

/* ===============================
   3. PRÉPARER, COMPOSER, TÉLÉCHARGER
   =============================== */

function _notesDuGroupe(fiches, notes) {
    var siennes = {};
    (Array.isArray(fiches) ? fiches : []).forEach(function(f) {
        if (f && f.da && Object.prototype.hasOwnProperty.call(notes, String(f.da))) siennes[String(f.da)] = notes[String(f.da)];
    });
    return siennes;
}

/**
 * Prépare le portrait d'un groupe-cours : lit, anonymise en mémoire, dit les passages douteux qui y paraîtraient.
 * Rien n'est écrit.
 * @param {string} trimestreId
 * @param {string} groupeCoursId
 * @param {Object} [options]
 * @param {Object} [options.notes] - les notes livrées que la fenêtre « Clore » vient de confirmer ({ [da]: { note, retenue } }) :
 *        la base ne les reçoit qu'à « Clore ».
 * @param {boolean} [options.inclureCommentaires] - faux : les commentaires d'élèves ne paraîtront pas, leurs passages ne se relisent pas
 * @param {Object} [options.session] - la session du fichier anonymisé qui vient d'être préparé et relu dans la fenêtre :
 *        elle est reprise, avec sa relecture, plutôt qu'une neuve.
 * @returns {Promise<{trimestreId, groupeCoursId, session, dossier, passages: Array, reprise: boolean, groupe: Object}>}
 */
async function preparer(trimestreId, groupeCoursId, options) {
    var o = options || {};
    var groupe = groupes(trimestreId).filter(function(g) { return g.id === groupeCoursId; })[0];
    if (!groupe) throw _erreur('groupe-inconnu');
    var base = { trimestreId: trimestreId, groupeCoursId: groupeCoursId, groupe: groupe };

    if (o.session) {
        var dossierRepris = window.CodexDataAnonyme.dossierDuGroupe(o.session, { trimestre: trimestreId, cours: groupe.cours, groupe: groupe.groupe });
        // La session reprise a déjà été relue : aucun passage à relire.
        if (dossierRepris) return Object.assign(base, { session: o.session, dossier: dossierRepris, passages: [], reprise: true });
    }

    var lue = await window.Reserve.lireGroupeCoursEnBase(trimestreId, groupeCoursId);
    if (!lue) throw _erreur('groupe-inconnu');
    if (!(lue.nombreEtudiants > 0)) throw _erreur('aucun-eleve');
    var donnees = lue.donnees;
    if (o.notes) {
        var ajout = {};
        ajout[trimestreId + '_notesLivrees'] = _notesDuGroupe(donnees[trimestreId + '_groupeEtudiants'], o.notes);
        donnees = Object.assign({}, donnees, ajout);
    }
    var reglages = (window.ClotureTrimestre && window.ClotureTrimestre.reglagesDeLaPratique) ? window.ClotureTrimestre.reglagesDeLaPratique() : {};
    var session = window.CodexDataAnonyme.construire([{ meta: lue.meta, donnees: donnees, dossier: lue.dossier }], { pseudonyme: PSEUDONYME_NEUTRE, reglages: reglages });
    var dossier = Object.keys(session.document.groupes)[0];
    return Object.assign(base, {
        session: session, dossier: dossier, reprise: false,
        passages: session.rapport.passages.filter(function(p) { return window.PortraitTrimestre.passageLu(p, dossier, { inclureCommentaires: o.inclureCommentaires }); })
    });
}

/**
 * Compose le portrait préparé : applique la relecture, contrôle qu'aucun DA ne reste, et rend le contenu et le nom du fichier.
 * @param {Object} preparation - `preparer(...)`
 * @param {Object} [options] - { choix: { [idDuPassage]: 'original'|'remplace'|'masque' }, inclureCommentaires: boolean }
 */
function composer(preparation, options) {
    var o = options || {};
    var p = preparation;
    if (!p.reprise) {
        window.CodexDataAnonyme.appliquerRelecture(p.session, o.choix || {});
        if (window.CodexDataAnonyme.controler(p.session).das > 0) throw _erreur('fuite');
    }
    var t = _trimestre(p.trimestreId) || {};
    var maintenant = new Date();
    var entete = {
        cours: p.groupe.cours, nomCours: p.groupe.nomCours, groupe: p.groupe.groupe,
        trimestre: t.nom || p.trimestreId,
        date: window.dateEnLettres(maintenant) || maintenant.toISOString().split('T')[0]
    };
    var contenu = window.PortraitTrimestre.contenu({
        document: p.session.document, dossier: p.dossier, trimestre: p.trimestreId, entete: entete,
        // L'appréciation telle qu'elle a été gardée à l'import : ses commentaires ont été relus un à un (SP2). Seul un nom
        // de tiers que la relecture (celle du portrait, ou celle du fichier repris) a fait retirer en est retiré.
        appreciation: window.PortraitTrimestre.commentairesRelus(
            window.AppreciationEnseignement ? window.AppreciationEnseignement.lire(p.groupeCoursId, p.trimestreId) : null,
            p.session.rapport.passages, p.dossier),
        inclureCommentaires: o.inclureCommentaires !== false
    });
    return { contenu: contenu, nom: window.PortraitTrimestre.nomDuFichier(entete, p.trimestreId, maintenant.toISOString().split('T')[0]) };
}

/** Télécharge le PDF. C'est l'usager qui dit s'il y est (#988). @returns {Promise<boolean>} */
async function telecharger(compose) {
    var blob = window.PortraitTrimestrePDF.enBlob(compose.contenu);
    window.FichierSortant.telecharger(blob, compose.nom);
    return await window.FichierSortant.confirmerTelechargement(compose.nom, window.TailleFichier.dire(blob.size));
}

window.PortraitTrimestreProduction = {
    NOM_CLE: NOM_CLE,
    SUFFIXE_GC: SUFFIXE_GC,
    PSEUDONYME_NEUTRE: PSEUDONYME_NEUTRE,
    cleDuRetenu: cleDuRetenu,
    lireRetenu: lireRetenu,
    ecrireRetenu: ecrireRetenu,
    groupes: groupes,
    preparer: preparer,
    composer: composer,
    telecharger: telecharger
};

})();
