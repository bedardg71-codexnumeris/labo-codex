/* ===============================
   MODULE : RELECTURE D'UNE COHORTE DEPUIS UN CODEX DATA (28 déc. 2026)
   Consigne : plans de travail/CONSIGNE-2026-12-28-moteur-relit-une-cohorte-d-un-fichier.md
   Rapport : plans de travail/RAPPORT-2026-12-28-moteur-relit-une-cohorte-d-un-fichier.md

   Vocation
     Refaire, à partir d'un codex data anonymisé SEUL (le fichier fait à « Clore »), ce que le moteur dit de chaque
     élève d'un groupe : l'état des objets suivis, le jugement propre à la pratique, la note. Le trimestre du fichier
     n'a pas à être ouvert, ni même présent dans l'appareil. AUCUN ÉCRAN, AUCUNE ÉCRITURE, AUCUNE RÈGLE DE CALCUL :
     ce module range le fichier sous la forme que le moteur lit, ferme la source (modes.js, « source fermée »), puis
     appelle les lecteurs qui existent (`simulerIndices`, `lireObjetSuivi`, `NoteCibles.lireEleve`,
     `denotationJugements.lireJugementDenotation`). Il ne calcule aucune mesure de comparaison et ne choisit aucun étalon.

   Ce qu'il rend, par élève (structure approuvée par Grégoire, 28 déc. 2026, 9 h 46)
     1. `objetsSuivis` : ce que rend `lireObjetSuivi` (critères du cours ou cibles de la pratique, trois états).
     2. `jugement` : selon la famille de la pratique (voir `_jugement…`).
     3. `note` : la note de `simulerIndices`, et sa position devant les deux seuils d'une échelle quand UNE échelle
        se désigne sans deviner (celle de la pratique ; sinon la seule du fichier). Sinon : sans repère, et on le dit.

   L'identifiant des élèves
     Le fichier nomme chaque élève par un identifiant au hasard (« E- » et huit lettres). Le moteur, lui, refuse en
     neuf endroits un identifiant qui n'a pas sept caractères (`da.length !== 7` : pratique-sommative.js,
     pratique-pan-specifications.js, pratique-pan-standards.js). Plutôt que de toucher au moteur, ce module PRÊTE à
     chaque élève, le temps du calcul, un identifiant de sept caractères (comme le fait le générateur de profils types,
     profils-types-generateur.js) et rend dans ses résultats l'identifiant du fichier. Rien n'est écrit nulle part.

   API (window.RelectureCohorte)
     simulerCohorteDepuisCodexData(document, dossierDuGroupe, pratiqueId?, echelleId?) → { ok, motif, groupe, pratique,
                                              eleves, echellesDuFichier, lecturesAbsentes, champsEcartesLus }
       `pratique.construction` : la fiche des six paramètres de la pratique, lue dans le fichier.
     dossiers(document) → les noms des groupes du document
   =============================== */

(function() {
'use strict';

var META_DU_GROUPE = ['uuid', 'trimestre', 'cours', 'groupe', 'date_archive'];
var MOTIFS = {
    DOCUMENT: 'document-illisible',          // pas un codex data
    GROUPE: 'groupe-introuvable',            // le dossier demandé n'est pas dans le document
    GROUPE_COURS: 'groupe-cours-introuvable',// le groupe ne porte pas sa fiche de groupe-cours
    AUCUN_ELEVE: 'aucun-eleve',
    PRATIQUE_ABSENTE: 'pratique-non-designee',   // ni demandée, ni portée par le groupe-cours
    PRATIQUE_INTROUVABLE: 'pratique-introuvable' // demandée, mais ni dans le fichier ni au registre de l'application
};

function _estObjet(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function _liste(v) { return Array.isArray(v) ? v : []; }
function _copie(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }
function _echec(motif, plus) { return Object.assign({ ok: false, motif: motif, eleves: [], lecturesAbsentes: {}, champsEcartesLus: [] }, plus || {}); }

function dossiers(document) {
    return (_estObjet(document) && _estObjet(document.groupes)) ? Object.keys(document.groupes) : [];
}

/* ------------------------------------------------------------------ Du document aux lectures du moteur */

/** Les clés du trimestre que porte le groupe, sans leur préfixe ; les métadonnées du groupe n'en sont pas. */
function _clesDuGroupe(groupe, prefixe) {
    var lues = {};
    Object.keys(groupe).forEach(function(k) {
        if (prefixe && k.indexOf(prefixe) === 0) lues[k.substring(prefixe.length)] = groupe[k];
        else if (META_DU_GROUPE.indexOf(k) === -1) lues[k] = groupe[k];   // un fichier sans préfixe (trimestre inconnu)
    });
    return lues;
}

/** La fiche de groupe-cours du groupe : la seule qu'il porte, sinon celle dont le cours est celui de ses élèves. */
function _groupeCoursDuGroupe(lues) {
    var fiches = _liste(lues.groupesCours).filter(function(g) { return g && g.id; });
    if (fiches.length <= 1) return fiches[0] || null;
    var cours = {};
    _liste(lues.groupeEtudiants).forEach(function(e) { if (e && e.coursId) cours[e.coursId] = (cours[e.coursId] || 0) + 1; });
    var candidats = fiches.filter(function(g) { return cours[g.coursId]; });
    return candidats.length === 1 ? candidats[0] : null;
}

/**
 * UNE PRODUCTION NON RECEVABLE PART SANS SA NOTE (règle 7 du fichier anonymisé), et le calcul ne compte pas une copie
 * sans note : relue telle quelle, elle disparaissait de la cumulative au lieu d'y valoir 0. Décision de Grégoire
 * (28 déc. 2026, 11 h 41) : le fichier ne change pas ; la relecture la compte comme l'application, en lisant son
 * statut. On rend donc à la copie, DANS LA LECTURE SEULEMENT (le document n'est pas touché), une note qui la fait
 * entrer au calcul : c'est la règle de la pratique (`sortCopieNonRecevable`) qui décide ensuite, comme dans
 * l'application, si elle vaut 0 ou si elle est écartée. La valeur rendue ne compte jamais par elle-même.
 */
function _rendreLeurPlaceAuxNonRecevables(evaluations) {
    if (!Array.isArray(evaluations)) return evaluations;
    return evaluations.map(function(e) {
        var sansNote = _estObjet(e) && e.non_recevable && (e.noteFinale === null || e.noteFinale === undefined);
        if (!sansNote) return e;
        return Object.assign({}, e, { noteFinale: 0, statutIntegrite: e.statutIntegrite || e.non_recevable, noteRetireeAuFichier: true });
    });
}

/**
 * Les lectures d'une source fermée : ce que le moteur lira à la place du trimestre ouvert.
 * `lectures` : les clés du trimestre (le groupe, puis les bibliothèques du fichier sous leur nom de clé).
 * `globales` : les trois clés sans trimestre que le calcul lit (le cours actif, le groupe-cours actif, les cours).
 */
function _lecturesDuDocument(document, groupe, gc, pratiqueId) {
    var prefixe = groupe.trimestre ? String(groupe.trimestre) + '_' : '';
    var lectures = _clesDuGroupe(groupe, prefixe);
    var biblio = _estObjet(document.bibliotheques) ? document.bibliotheques : {};
    lectures.pratiquesConfigurables = _liste(biblio.pratiques);
    lectures.echellesTemplates = _liste(biblio.echelles);
    lectures.grillesTemplates = _liste(biblio.grilles);
    lectures.evaluationsSauvegardees = _rendreLeurPlaceAuxNonRecevables(lectures.evaluationsSauvegardees);
    var globales = {};
    if (_estObjet(biblio.cartouches)) {
        Object.keys(biblio.cartouches).forEach(function(grilleId) {
            lectures['cartouches_' + grilleId] = biblio.cartouches[grilleId];
            globales['cartouches_' + grilleId] = biblio.cartouches[grilleId];
        });
    }
    // Le groupe-cours du fichier devient « l'actif » de la lecture, et il pointe la pratique qu'on simule : les
    // lecteurs qui demandent « la pratique active » (l'objet suivi) lisent ainsi la même que le calcul de la note.
    var actif = Object.assign({}, gc, { actif: true, pratiqueId: pratiqueId });
    lectures.groupesCours = [actif];
    var cours = _liste(biblio.cours);
    var ficheCours = cours.filter(function(c) { return c && c.id === gc.coursId; })[0] || {};
    globales.cours = cours;
    globales.infoCours = Object.assign({}, ficheCours, { id: gc.coursId, groupe: gc.groupeNum || null });
    globales.groupeCoursActif = { id: gc.id, coursId: gc.coursId, groupeNum: gc.groupeNum || null };
    return { lectures: lectures, globales: globales, prefixe: prefixe };
}

/* ------------------------------------------------------------------ L'identifiant prêté le temps du calcul */

function _echapper(t) { return String(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

/**
 * Remplace, dans TOUTES les lectures (valeurs, clés d'objets, identifiants composés), l'identifiant de chaque élève
 * par un identifiant de sept caractères. Rend les lectures refaites et les deux tables. Les lectures d'origine (le
 * document) ne sont pas touchées : on travaille sur leur texte.
 */
function _preterDesIdentifiants(source, identifiants) {
    var texte = JSON.stringify({ lectures: source.lectures, globales: source.globales });
    // Une lettre de tête que le texte ne porte devant aucune suite de six chiffres : aucun prêt ne peut se confondre.
    var tete = ['R', 'Q', 'X', 'Z', 'K', 'W', 'J', 'V'].filter(function(l) { return !new RegExp(l + '\\d{6}').test(texte); })[0];
    if (!tete) return null;
    var versPret = {};
    var versFichier = {};
    identifiants.forEach(function(id, i) {
        var pret = tete + String(i + 1).padStart(6, '0');
        versPret[id] = pret;
        versFichier[pret] = id;
    });
    // Les plus longs d'abord : un identifiant qui en contient un autre ne se coupe pas.
    var motif = identifiants.slice().sort(function(a, b) { return b.length - a.length; }).map(_echapper).join('|');
    var refait = motif ? texte.replace(new RegExp(motif, 'g'), function(m) { return versPret[m]; }) : texte;
    var lu = JSON.parse(refait);
    return { lectures: lu.lectures, globales: lu.globales, versPret: versPret, versFichier: versFichier };
}

/** Rend à une valeur de sortie (objet, liste, texte) les identifiants du fichier. */
function _rendreLesIdentifiants(valeur, versFichier) {
    var prets = Object.keys(versFichier);
    if (valeur === undefined || valeur === null || prets.length === 0) return valeur;
    var re = new RegExp(prets.map(_echapper).join('|'), 'g');
    return JSON.parse(JSON.stringify(valeur).replace(re, function(m) { return versFichier[m]; }));
}

/* ------------------------------------------------------------------ La pratique */

function _typeDeLaFiche(fiche) {
    if (!fiche) return null;
    return (fiche.configuration && fiche.configuration.type) || fiche.type || (fiche.config && fiche.config.type) || null;
}

/** La pratique simulée : sa fiche dans le fichier, sinon ce que le registre de l'application en sait (pratique d'usine). */
function _decrireLaPratique(pratiqueId, instance) {
    var fiche = (typeof window.trouverPratiqueEnBibliotheque === 'function') ? window.trouverPratiqueEnBibliotheque(pratiqueId) : null;
    var code = (instance && typeof instance.obtenirCode === 'function') ? instance.obtenirCode() : null;
    return {
        id: pratiqueId,
        nom: (fiche && fiche.nom) || ((instance && typeof instance.obtenirNom === 'function') ? instance.obtenirNom() : null),
        type: _typeDeLaFiche(fiche),
        famille: code,
        // 'fichier' : la pratique et ses réglages viennent du document. 'application' : le fichier ne la porte pas,
        // elle vient du registre de l'application (ses réglages sont ceux de la version qui relit, pas du trimestre).
        source: fiche ? 'fichier' : 'application',
        configuration: fiche ? _copie(fiche.configuration || fiche.config || null) : null,
        // La fiche des six paramètres, pour un écran qui met des trimestres en colonnes (28 déc. 2026).
        construction: _constructionDeLaPratique(fiche, code)
    };
}

/**
 * La fiche des six paramètres de la pratique (`ConstructionAttributs.extraire`), lue ICI parce que la source est
 * fermée : la configuration se résout (`construireConfigComplete`) devant les échelles et les cibles DU FICHIER, pas
 * devant celles du trimestre ouvert. Même lecture que la Comparaison des pratiques (`_contexteExtraction`,
 * comparateur-pratiques.js). Une pratique d'usine (sans fiche) : son seul type. null : l'extracteur n'est pas chargé.
 */
var TYPE_DE_LA_FAMILLE = { SOM: 'sommative', STD: 'standards', SPE: 'specifications', DEN: 'denotation' };

function _contexteDesCibles(config) {
    var conf = (config && config.configuration) || {};
    if (String((config && config.type) || conf.type || '').toLowerCase() !== 'cibles') return undefined;
    var EC = window.EnsemblesCibles, NC = window.NoteCibles;
    var ensemble = EC ? EC.lireParId(conf.ensembleCiblesId) : null;
    return {
        cibles: ensemble ? EC.normaliserCibles(ensemble.cibles) : null,
        doubleSeuil: NC ? NC.lireDoubleSeuil(conf) : undefined,
        regleRetenu: NC ? NC.lireRegleRetenu(conf) : undefined
    };
}

function _constructionDeLaPratique(fiche, code) {
    var CA = window.ConstructionAttributs;
    if (!CA || typeof CA.extraire !== 'function') return null;
    var config = (fiche && typeof window.construireConfigComplete === 'function') ? window.construireConfigComplete(fiche) : fiche;
    if (!config) config = { type: TYPE_DE_LA_FAMILLE[code] || null };
    return _copie(CA.extraire(config, _contexteDesCibles(config)).attributs);
}

/* ------------------------------------------------------------------ Étage 2 : le jugement propre à la pratique */

function _parId(liste, id) {
    if (id === undefined || id === null || id === '') return null;
    return _liste(liste).filter(function(x) { return x && String(x.id) === String(id); })[0] || null;
}

/**
 * Familles à critères (cumulative, hybride) : par évaluation de l'élève, chaque critère avec son type, son niveau et
 * la donnée brute qui y mène. Rien n'est calculé : tout est lu sur l'évaluation et sur sa grille.
 * `compte` dit si l'évaluation entre dans la note (les règles du moteur : `evaluationEntreDansLaNote`,
 * `evaluationNonRecevable`, production diagnostique) ; une évaluation qui ne compte pas reste listée.
 */
function _nombre(v) { return (typeof v === 'number') ? v : null; }
function _texteOuNul(v) { return (v === undefined || v === null) ? null : String(v); }
function _valeurA(objet, champ) { return (_estObjet(objet) && champ in objet) ? objet[champ] : null; }
/** Le verdict d'un lecteur du moteur sur une évaluation ; null si ce lecteur n'est pas chargé. */
function _verdict(nom, e, toutes) { return (typeof window[nom] === 'function') ? !!window[nom](e, toutes) : null; }

function _estDiagnostique(production) {
    var lecteur = window.ProductionDiagnostique;
    return !!(lecteur && typeof lecteur.estDiagnostique === 'function' && production && lecteur.estDiagnostique(production));
}

function _critereDeLaGrille(grille, c) {
    if (!grille) return null;
    return _parId(grille.criteres, c.critereId)
        || _liste(grille.criteres).filter(function(g) { return g && g.nom === c.critereNom; })[0] || null;
}

function _decrireCritere(c, e, grille) {
    var g = _critereDeLaGrille(grille, c) || {};
    var ponderation = _nombre(c.ponderation);
    return {
        critereId: c.critereId || null,
        nom: c.critereNom || g.nom || null,
        // null : la grille de l'évaluation n'est pas dans le fichier, ou ne porte plus ce critère.
        type: g.type || null,
        niveau: (c.niveauSelectionne === '') ? null : _texteOuNul(c.niveauSelectionne),
        ponderation: (ponderation === null) ? _nombre(g.ponderation) : ponderation,
        donneeBrute: {
            niveauAttribue: c.niveauSelectionne === undefined ? null : c.niveauSelectionne,
            points: _valeurA(e.pointsAnalytiques, c.critereId),
            comptes: _valeurA(e.donneesAlgorithmiques, c.critereId)
        }
    };
}

/** null : un des deux lecteurs du moteur n'est pas chargé, on ne tranche pas à sa place. */
function _entreDansLaNote(entre, nonRecevable, diagnostique) {
    if (entre === null || nonRecevable === null) return null;
    return entre && !nonRecevable && !diagnostique;
}

function _decrireEvaluation(e, fonds) {
    var production = _parId(fonds.productions, e.productionId);
    var prod = production || {};
    var grille = _parId(fonds.grilles, e.grilleId) || _parId(fonds.grilles, prod.grilleId);
    var diagnostique = _estDiagnostique(production);
    var entre = _verdict('evaluationEntreDansLaNote', e, fonds.evaluations);
    var nonRecevable = _verdict('evaluationNonRecevable', e);
    return {
        evaluationId: e.id || null,
        productionId: e.productionId || null,
        productionNom: e.productionNom || prod.titre || null,
        date: e.dateEvaluation || null,
        grilleId: e.grilleId || prod.grilleId || null,
        echelleId: e.echelleId || null,
        compte: _entreDansLaNote(entre, nonRecevable, diagnostique),
        diagnostique: diagnostique,
        nonRecevable: nonRecevable,
        noteFinale: e.noteRetireeAuFichier ? null : _nombre(e.noteFinale),
        niveauFinal: e.niveauFinal || null,
        criteres: _liste(e.criteres).filter(Boolean).map(function(c) { return _decrireCritere(c, e, grille); })
    };
}

function _jugementParCriteres(da, fonds) {
    var miennes = fonds.evaluations.filter(function(e) { return e && String(e.etudiantDA) === String(da); });
    return miennes.map(function(e) { return _decrireEvaluation(e, fonds); });
}

/** « Par standards » : par cible, le niveau retenu et la règle qui l'a retenu (`NoteCibles.lireEleve`, tel quel). */
function _decrireCible(l, regle, lignesDeLaNote) {
    var d = lignesDeLaNote.filter(function(n) { return n && n.cible && n.cible.id === l.cible.id; })[0] || {};
    var niveau = l.niveau || {};
    return {
        cibleId: l.cible.id,
        nom: l.cible.etiquette || null,
        poids: _nombre(l.cible.poids),
        terminale: l.cible.terminale === true,
        niveau: _texteOuNul((l.retenu || {}).niveau),
        niveauNom: niveau.nom || niveau.code || null,
        sansDonnee: !!l.sansDonnee,
        regle: (typeof window.NoteCibles.regleDeLaCible === 'function') ? window.NoteCibles.regleDeLaCible(l.cible, regle) : null,
        inscriptions: _liste(l.historique).filter(function(h) { return h && h.inscription && !h.annulation; }).length,
        compteDansLaNote: d.compte || null,
        valeur: _nombre(d.valeur)
    };
}

function _jugementParCibles(da, pratique, fonds) {
    if (!window.NoteCibles || typeof window.NoteCibles.lireEleve !== 'function') return null;
    var config = pratique.configuration || {};
    var lu = window.NoteCibles.lireEleve(config, da, fonds.inscriptions) || {};
    var retenue = lu.retenue || {};
    var note = lu.note || {};
    var lignesDeLaNote = _liste(note.lignes);
    return {
        echelleId: (lu.echelle || {}).id || config.echelleId || null,
        regleDeLaPratique: retenue.regle || lu.regle || null,
        etat: note.etat || null,
        motif: note.motif || null,
        cibles: _liste(retenue.lignes).filter(function(l) { return l && l.cible; })
            .map(function(l) { return _decrireCible(l, retenue.regle, lignesDeLaNote); })
    };
}

/**
 * Par spécifications : par production, acceptable ou non et le seuil du type ; l'ensemble de productions atteint.
 * Le détail vient de `jugerLesTravaux` (pratique-pan-specifications.js), les comptes et l'ensemble des lecteurs du
 * calcul lui-même. `lisible: false` : l'instance ne se construit pas (réglages incomplets), on ne rend rien d'inventé.
 */
function _jugementParSpecifications(da, instance, pratique) {
    var inst = instance;
    if (inst && typeof inst._instanceSpecifications === 'function') inst = inst._instanceSpecifications();
    var sortie = { lisible: false, productions: [], comptesParType: null, ensembleAtteint: null, noteDeLEnsemble: null };
    if (!inst || typeof inst.jugerLesTravaux !== 'function') return sortie;
    var juges = inst.jugerLesTravaux(da);
    var comptes = inst._compterTravauxAcceptables(da, inst._copiesQuiComptent(inst._lireEvaluations() || [], da));
    var note = inst._determinerPalierBundle(comptes);
    var ensembles = _liste(inst.config && inst.config.tableBundles);
    sortie.lisible = true;
    sortie.comptesParType = _copie(comptes);
    sortie.noteDeLEnsemble = (typeof note === 'number') ? note : null;
    sortie.ensembleAtteint = _copie(ensembles.filter(function(p) { return p && p.noteFixe === note; })[0] || null);
    sortie.productions = juges.map(function(j) {
        return {
            evaluationId: j.evaluation.id || null, productionId: j.evaluation.productionId || null,
            productionNom: j.evaluation.productionNom || null,
            type: j.typeTravail.id || null, typeNom: j.typeTravail.nom || null,
            note: (typeof j.evaluation.noteFinale === 'number') ? j.evaluation.noteFinale : null,
            seuil: j.seuil, acceptable: j.acceptable
        };
    });
    return sortie;
}

/** Dénotation : la note saisie par l'enseignant·e et les cibles confirmées atteintes (`lireJugementDenotation`, tel quel). */
function _jugementParDenotation(da, pratique) {
    var lire = window.denotationJugements && window.denotationJugements.lireJugementDenotation;
    if (typeof lire !== 'function') return null;
    var saisie = lire(pratique.id, da);
    if (!saisie) return { saisi: false, noteSaisie: null, ciblesAtteintes: null, date: null };
    return {
        saisi: true,
        noteSaisie: (typeof saisie.noteFinale === 'number') ? saisie.noteFinale : null,
        ciblesAtteintes: _copie(saisie.ciblesAtteintes === undefined ? null : saisie.ciblesAtteintes),
        date: saisie.date || null
    };
}

/** La forme du jugement suit le TYPE de la pratique (ce que le calcul suit), puis le code de sa famille. */
function _formeDuJugement(pratique) {
    var type = pratique.type ? String(pratique.type) : '';
    if (type === 'cibles') return 'cibles';
    if (pratique.famille === 'SPE') return 'specifications';
    if (pratique.famille === 'DEN') return 'denotation';
    return 'criteres';   // cumulative (SOM) et hybride (STD)
}

/* ------------------------------------------------------------------ Étage 3 : la note devant les deux seuils */

/**
 * L'échelle devant laquelle situer la note. C'est l'utilisateur qui tranche, pas Luciole (Grégoire, 28 déc. 2026) :
 * celle que l'appelant DÉSIGNE ; sinon celle que la pratique désigne (un réglage de l'enseignant·e) ; sinon la seule du
 * fichier, quand il n'y en a qu'une (rien à choisir : `obtenirEchelleResolue()` ne répond sans désignation que dans ce
 * cas). Sinon aucune : la note est rendue « sans repère », raison « echelle-non-designee ». Rien n'est déduit des
 * évaluations du groupe.
 */
function _echelleDeLaNote(pratique, echelleDesignee) {
    var resoudre = window.obtenirEchelleResolue;
    if (typeof resoudre !== 'function') return { echelle: null, raison: 'lecteur-absent' };
    var parQui = echelleDesignee ? 'utilisateur' : 'pratique';
    var designee = echelleDesignee || (pratique.configuration && pratique.configuration.echelleId);
    if (designee) {
        var e = resoudre(designee);
        return e ? { echelle: e, raison: null, par: parQui } : { echelle: null, raison: 'echelle-introuvable' };
    }
    var seule = resoudre(null);
    if (seule) return { echelle: seule, raison: null, par: 'seule-echelle' };
    return { echelle: null, raison: 'echelle-non-designee' };
}

/** Les échelles du fichier, pour qu'un écran puisse demander laquelle situe la note. */
function _echellesDuFichier() {
    return _liste(window.db.getSync(window.cle('echellesTemplates'), [])).filter(function(e) { return e && e.id; })
        .map(function(e) { return { id: String(e.id), nom: e.nom || null }; });
}

function _positionDeLaNote(note, choix) {
    var sans = function(raison) { return { etat: 'sansRepere', raison: raison, echelleId: null, niveau: null, seuilSuffisance: null, seuilMaitrise: null }; };
    if (typeof note !== 'number' || !isFinite(note)) return sans('note-non-constructible');
    if (!choix.echelle) return sans(choix.raison);
    var echelle = choix.echelle;
    var base = { echelleId: echelle.id || null, echelleChoisiePar: choix.par, seuilSuffisance: echelle.seuilSuffisance || null, seuilMaitrise: echelle.seuilMaitrise || null };
    if (typeof window.situerPourcentageDansEchelle !== 'function' || typeof window.ordonnerNiveauxParPlage !== 'function' || !window.ObjetSuivi) {
        return Object.assign(sans('lecteur-absent'), base);
    }
    var niveau = window.situerPourcentageDansEchelle(note, echelle);
    if (!niveau) return Object.assign(sans('note-sous-l-echelle'), base);
    var norme = function(c) { return (c === undefined || c === null) ? '' : String(c).trim().toUpperCase(); };
    var ranges = window.ordonnerNiveauxParPlage(echelle.niveaux) || [];
    var rangDe = function(code) {
        var n = norme(code) ? ranges.filter(function(r) { return r && norme(r.code) === norme(code); })[0] : null;
        return (n && typeof n.rang === 'number') ? n.rang : null;
    };
    var situation = window.ObjetSuivi.situer(rangDe(niveau.code), rangDe(echelle.seuilMaitrise), rangDe(echelle.seuilSuffisance));
    return Object.assign({ etat: situation.etat, raison: situation.raison, niveau: { code: String(niveau.code), nom: niveau.nom || null } }, base);
}

/* ------------------------------------------------------------------ Ce que le fichier dit avoir laissé */

/**
 * Les champs que la liste blanche de l'anonymisation ne laisse pas partir et que le moteur LIT quand ils existent
 * (lu au code le 28 déc. 2026) : la fiche d'une pratique (`construireConfigComplete`, `_champEcrit`,
 * pratique-registre.js : la forme d'import `.config` #712, les règles spéciales #897, la structure des évaluations…)
 * et les points d'un critère analytique (`_pointsAnalytiquesDe`, evaluation-calcul.js). Un fichier qui en a écarté un
 * le dit dans `metadata.anonymisation.champs_ecartes` : la relecture le répète, pour que personne ne prenne une note
 * refaite sans eux pour la note de l'application. Ce module n'y change rien : la liste blanche est une décision.
 */
var CHAMPS_LUS_PAR_LE_CALCUL = [
    'bibliotheques.pratiques.config', 'bibliotheques.pratiques.reglesSpeciales', 'bibliotheques.pratiques.structure_evaluations',
    'bibliotheques.pratiques.systeme_reprises', 'bibliotheques.pratiques.gestion_criteres', 'bibliotheques.pratiques.seuils',
    'bibliotheques.pratiques.portfolio', 'bibliotheques.pratiques.objectifs', 'bibliotheques.pratiques.variante',
    'bibliotheques.pratiques.nbEvaluationsPrevues', 'evaluationsSauvegardees.pointsAnalytiques',
    // 1er janv. 2027 : un fichier fait avant la version 1.3 des règles a écarté le jugement d'un résultat sans grille
    // (spécifications notées au tableau de notation) ; ses productions se relisent alors sans jugement.
    'evaluationsSauvegardees.acceptable'
];

function _champsEcartesQueLeCalculLit(document) {
    var a = document && document.metadata && document.metadata.anonymisation;
    var ecartes = _liste(a && a.champs_ecartes);
    return CHAMPS_LUS_PAR_LE_CALCUL.filter(function(c) { return ecartes.indexOf(c) !== -1; });
}

/* ------------------------------------------------------------------ La relecture */

/**
 * Relit une cohorte dans un codex data, en ne lisant QUE le document.
 * @param {Object} document - un codex data (anonymisé ou non), tel que lu du fichier
 * @param {string} dossierDuGroupe - le nom du groupe dans `document.groupes`
 * @param {string} [pratiqueId] - absente : la pratique du groupe-cours ; sinon une pratique de `bibliotheques.pratiques`
 * @param {string} [echelleId] - l'échelle que l'utilisateur désigne pour situer la note devant les deux seuils
 * @returns {{ok:boolean, motif:?string, groupe:?Object, pratique:?Object, eleves:Array, lecturesAbsentes:Object, champsEcartesLus:Array<string>}}
 */
function _moteurPresent() {
    return ['definirContexteSimulation', 'effacerContexteSimulation', 'simulerIndices'].every(function(n) { return typeof window[n] === 'function'; });
}

function _decrireLeGroupe(dossier, groupe, gc) {
    return { dossier: dossier, trimestre: groupe.trimestre || null, cours: groupe.cours || null, groupe: groupe.groupe || null,
        coursId: gc.coursId || null, pratiqueDuGroupe: gc.pratiqueId || null };
}

/** Tout ce qui se décide AVANT de fermer la source. Rend `{ echec }` ou de quoi relire. */
function _preparerLaRelecture(document, dossierDuGroupe, pratiqueId) {
    if (!_estObjet(document) || !_estObjet(document.groupes)) return { echec: _echec(MOTIFS.DOCUMENT) };
    var groupe = document.groupes[dossierDuGroupe];
    if (!_estObjet(groupe)) return { echec: _echec(MOTIFS.GROUPE) };
    var prefixe = groupe.trimestre ? String(groupe.trimestre) + '_' : '';
    var gc = _groupeCoursDuGroupe(_clesDuGroupe(groupe, prefixe));
    if (!gc) return { echec: _echec(MOTIFS.GROUPE_COURS) };
    var idPratique = pratiqueId || gc.pratiqueId || null;
    var decritGroupe = _decrireLeGroupe(dossierDuGroupe, groupe, gc);
    if (!idPratique) return { echec: _echec(MOTIFS.PRATIQUE_ABSENTE, { groupe: decritGroupe }) };
    if (!_moteurPresent()) return { echec: _echec('moteur-absent', { groupe: decritGroupe }) };

    var source = _lecturesDuDocument(document, groupe, gc, idPratique);
    var identifiants = _liste(source.lectures.groupeEtudiants).map(function(e) { return e && e.da ? String(e.da) : null; }).filter(Boolean);
    if (identifiants.length === 0) return { echec: _echec(MOTIFS.AUCUN_ELEVE, { groupe: decritGroupe }) };
    var pretee = _preterDesIdentifiants(source, identifiants);
    if (!pretee) return { echec: _echec('identifiants-non-pretables', { groupe: decritGroupe }) };
    return { echec: null, idPratique: idPratique, decritGroupe: decritGroupe, source: source, pretee: pretee };
}

function _jugementDeLEleve(da, c) {
    if (c.forme === 'cibles') return _jugementParCibles(da, c.pratique, c.fonds);
    if (c.forme === 'specifications') return _jugementParSpecifications(da, c.instance, c.pratique);
    if (c.forme === 'denotation') return _jugementParDenotation(da, c.pratique);
    return _jugementParCriteres(da, c.fonds);
}

/** Les trois étages d'un élève. `c` : ce qui vaut pour toute la cohorte (pratique, forme, fonds, échelle de la note). */
function _ligneDeLEleve(e, c) {
    var da = String(e.da);
    var r = window.simulerIndices(da, c.idPratique) || {};
    var constructible = r.noteConstructible === true;
    var note = constructible ? r.P : null;
    return {
        da: da,
        surnom: e.surnom || [e.prenom, e.nom].filter(Boolean).join(' ') || null,
        // Ce que rend `simulerIndices`, tel quel.
        P: _nombre(r.P),
        C: _nombre(r.C),
        noteConstructible: constructible,
        details: r.details === undefined ? null : r.details,
        causeNonConstructible: r.causeNonConstructible || null,
        // Étage 1.
        objetsSuivis: (typeof window.lireObjetSuivi === 'function') ? window.lireObjetSuivi(da) : null,
        // Étage 2.
        jugement: { forme: c.forme, valeur: _jugementDeLEleve(da, c) },
        // Étage 3.
        note: { valeur: note, constructible: constructible, cause: r.causeNonConstructible || null, position: _positionDeLaNote(note, c.echelle) }
    };
}

/** Le calcul lui-même, à jouer DANS le try/finally de l'appelant : il pose le contexte, l'appelant l'efface. */
function _relireSousSourceFermee(fermee, p) {
    // Premier temps : la source est fermée, sans corpus injecté. Les élèves, les productions et les évaluations du
    // groupe se lisent par la porte ordinaire (`obtenirDonneesSelonMode`), qui applique SON filtre de cours.
    window.definirContexteSimulation({ sourceFermee: fermee });
    var eleves = _liste(window.obtenirDonneesSelonMode('groupeEtudiants'));
    var productions = _liste(window.obtenirDonneesSelonMode('productions'));
    var evaluations = _liste(window.obtenirDonneesSelonMode('evaluationsSauvegardees'));
    // Second temps : ce corpus est injecté comme le fait le Comparateur, ce qui écarte aussi les mémoires de lot
    // du moteur (elles ne servent pas sous simulation).
    window.definirContexteSimulation({ sourceFermee: fermee, evaluationsSauvegardees: evaluations, productions: productions });

    var instance = (typeof window.obtenirPratiqueParId === 'function') ? window.obtenirPratiqueParId(p.idPratique) : null;
    var pratique = _decrireLaPratique(p.idPratique, instance);
    if (!instance) return _echec(MOTIFS.PRATIQUE_INTROUVABLE, { groupe: p.decritGroupe, pratique: pratique });
    var lecteurDesCibles = window.InscriptionsCibles;
    var c = {
        idPratique: p.idPratique, instance: instance, pratique: pratique, forme: _formeDuJugement(pratique),
        fonds: {
            evaluations: evaluations, productions: productions,
            grilles: _liste(window.db.getSync(window.cle('grillesTemplates'), [])),
            inscriptions: (lecteurDesCibles && typeof lecteurDesCibles.lireToutes === 'function') ? lecteurDesCibles.lireToutes() : []
        },
        echelle: _echelleDeLaNote(pratique, p.echelleId)
    };
    var lignes = eleves.filter(function(e) { return e && e.da; }).map(function(e) { return _ligneDeLEleve(e, c); });
    return { ok: true, motif: null, groupe: p.decritGroupe, pratique: pratique, eleves: lignes, echellesDuFichier: _echellesDuFichier() };
}

function simulerCohorteDepuisCodexData(document, dossierDuGroupe, pratiqueId, echelleId) {
    var p = _preparerLaRelecture(document, dossierDuGroupe, pratiqueId);
    if (p.echec) return p.echec;
    p.echelleId = echelleId ? String(echelleId) : null;
    var fermee = { lectures: p.pretee.lectures, globales: p.pretee.globales, prefixeDuFichier: p.source.prefixe, absentes: {} };
    var sortie;
    try {
        sortie = _relireSousSourceFermee(fermee, p);
    } finally {
        window.effacerContexteSimulation();
    }
    // Les résultats ne gardent aucune référence aux lectures, et retrouvent les identifiants du fichier.
    sortie = _rendreLesIdentifiants(sortie, p.pretee.versFichier);
    // Ce que le calcul a demandé et que le fichier ne porte pas (il a reçu le défaut de l'appelant), et les champs que
    // le fichier dit avoir laissés alors que le calcul les lit : à montrer à côté de toute note refaite.
    sortie.lecturesAbsentes = Object.assign({}, fermee.absentes);
    sortie.champsEcartesLus = _champsEcartesQueLeCalculLit(document);
    return sortie;
}

window.RelectureCohorte = {
    MOTIFS: MOTIFS,
    dossiers: dossiers,
    simulerCohorteDepuisCodexData: simulerCohorteDepuisCodexData
};

})();
