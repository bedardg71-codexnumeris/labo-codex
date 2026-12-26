/* =====================================================================
   MODULE PRODUCTIONS-NAMESPACE-GARDE — Garde-fou anti-contamination #340

   Contexte (#340) : un changement de trimestre a écrasé `h2026_productions`
   avec le contenu intégral de `a2025_productions` (productions d'un cours
   du trimestre quitté). Mécanisme : un read-modify-write asynchrone lit la
   collection sous un namespace, puis — le trimestre actif ayant basculé —
   ré-écrit le tableau périmé sous le namespace du NOUVEAU trimestre, car
   `getCleProductions()` / `cle('productions')` se résout dynamiquement.

   L'écrivain fautif exact n'a pas pu être prouvé par analyse statique seule
   (le chemin de sauvegarde d'évaluation n'écrit jamais `productions`). Cette
   garde rend le mécanisme inoffensif QUEL QUE SOIT l'écrivain : elle bloque,
   au point de persistance (db.set / db.setSync, donc localStorage ET IDB),
   toute écriture de `<trimestre>_productions` dont le contenu appartient en
   réalité à un AUTRE trimestre, et journalise la pile d'appel du fautif pour
   le prouver sur le terrain.

   Résolution `coursId → trimestreId` via la collection GLOBALE `cours`
   (chaque cours porte `id` + `trimestreId`). Les productions sans `coursId`
   (bibliothèque, démo) ou dont le cours est introuvable sont neutres.

   FAUX POSITIFS évités : l'ajout d'UNE production issue de la bibliothèque
   partagée inter-trimestres (qui peut conserver un `coursId` étranger) reste
   autorisé. On ne bloque que la signature de la corruption : un tableau qui
   ne contient AUCUNE production du trimestre cible mais des productions
   étrangères, soit en quantité (≥ 2), soit en remplacement d'un tableau qui
   contenait jusque-là des productions natives.

   Chargé juste après db.js dans index.html. Enregistre la garde au chargement.
   ===================================================================== */

(function() {
'use strict';

/**
 * Évaluation PURE de la cohérence (testable sans db).
 *
 * @param {string} cleEcrite - clé namespacée écrite (ex. 'h2026_productions')
 * @param {Array}  valeur - tableau de productions à écrire
 * @param {Object} mapCoursTrimestre - { coursId: trimestreId }
 * @param {Array}  [valeurActuelle] - contenu actuellement stocké sous la clé
 * @returns {{coherent:boolean, raison?:string, fautifs?:Array}}
 */
function evaluerCoherenceProductions(cleEcrite, valeur, mapCoursTrimestre, valeurActuelle) {
    var m = typeof cleEcrite === 'string' ? cleEcrite.match(/^([aeh]\d{4})_productions$/) : null;
    if (!m) return { coherent: true };               // clé non namespacée (boot/legacy) — ne pas bloquer
    var trimestreCible = m[1];

    if (!Array.isArray(valeur) || valeur.length === 0) return { coherent: true };
    if (!mapCoursTrimestre) return { coherent: true };

    function trimestreDe(p) {
        if (!p || !p.coursId) return null;            // sans cours → neutre (biblio/démo)
        return mapCoursTrimestre[p.coursId] || null;  // cours inconnu → neutre (indéterminé)
    }

    var nNatif = 0;
    var fautifs = [];
    for (var i = 0; i < valeur.length; i++) {
        var tr = trimestreDe(valeur[i]);
        if (tr === null) continue;
        if (tr === trimestreCible) {
            nNatif++;
        } else {
            fautifs.push({ id: valeur[i] && valeur[i].id, coursId: valeur[i].coursId, trimestre: tr });
        }
    }

    if (fautifs.length === 0 || nNatif > 0) {
        // Aucun item étranger, ou au moins un item natif coexiste → écriture
        // légitime (y compris l'ajout ponctuel d'un item de la bibliothèque).
        return { coherent: true };
    }

    // Ici : nNatif === 0 ET fautifs.length >= 1 → tableau 100 % étranger.
    var actuelAvaitDuNatif = Array.isArray(valeurActuelle) && valeurActuelle.some(function(p) {
        return trimestreDe(p) === trimestreCible;
    });

    if (fautifs.length >= 2 || actuelAvaitDuNatif) {
        return {
            coherent: false,
            raison: 'productions du trimestre ' + fautifs[0].trimestre + ' écrites sous ' +
                trimestreCible + ' (' + fautifs.length + '/' + valeur.length +
                ' items étrangers' + (actuelAvaitDuNatif ? ', remplacement de données natives' : '') +
                ', ex. coursId ' + fautifs[0].coursId + ')',
            fautifs: fautifs
        };
    }

    // Un seul item étranger sur une cible sans natif (ex. 1re production ajoutée
    // depuis la bibliothèque inter-trimestres) → toléré.
    return { coherent: true };
}

/**
 * Garde branchée sur db : reconstruit la map cours et lit l'état actuel.
 */
/**
 * Construit la table `coursId -> trimestreId`.
 *
 * ⚠⚠ NE PAS REVENIR au magasin GLOBAL `cours` (22 aout 2026).
 *
 * Cette garde date du 30 mars 2026, quand une fiche de cours appartenait a UN
 * trimestre et portait un `trimestreId` qui voulait dire quelque chose. La
 * decision #455 (aout) a rendu le magasin `cours` GLOBAL : « identite = code
 * seul » (cf. js/cours.js). Une meme fiche « 601-101-MQ » sert desormais TOUS
 * les trimestres, et son champ `trimestreId` ne dit plus que le trimestre ou
 * elle a ete creee.
 *
 * La garde attribuait donc les productions au mauvais trimestre. Constate sur
 * les donnees reelles de Gregoire le 22 aout : une seule fiche de cours, dont
 * le `trimestreId` ne valait pas le trimestre actif ⇒ sa collection entiere
 * comptait comme ETRANGERE ⇒ la garde refusait TOUTE ecriture, des la
 * premiere, et son trimestre ne pouvait plus jamais recevoir de production.
 *
 * La source correcte est `<trimestre>_groupesCours`, qui est NAMESPACEE : un
 * groupe-cours ne vit que dans son trimestre. Regle d'attribution :
 *   · un coursId vu dans UN SEUL trimestre  -> attribuable a ce trimestre ;
 *   · un coursId vu dans PLUSIEURS          -> NON attribuable (neutre), ce
 *     qui est la verite d'un cours global reutilise d'un trimestre a l'autre ;
 *   · aucun groupe-cours nulle part         -> aucune attribution possible :
 *     la garde reste inerte plutot que de bloquer sur une base fausse.
 *
 * @returns {Object} coursId -> trimestreId (uniquement les cas non ambigus)
 */
function construireMapCoursTrimestre() {
    var map = {};
    if (typeof db === 'undefined' || !db.getSync) return map;

    var trimestres = db.getSync('trimestres', []) || [];
    if (!Array.isArray(trimestres) || trimestres.length === 0) return map;

    var vus = {};   // coursId -> { trimestreId: true }
    for (var i = 0; i < trimestres.length; i++) {
        var t = trimestres[i];
        if (!t || !t.id) continue;
        var groupes = db.getSync(t.id + '_groupesCours', []) || [];
        if (!Array.isArray(groupes)) continue;
        for (var j = 0; j < groupes.length; j++) {
            var gc = groupes[j];
            if (!gc || !gc.coursId) continue;
            if (!vus[gc.coursId]) vus[gc.coursId] = {};
            vus[gc.coursId][t.id] = true;
        }
    }

    Object.keys(vus).forEach(function (coursId) {
        var ts = Object.keys(vus[coursId]);
        if (ts.length === 1) map[coursId] = ts[0];   // sans ambiguite seulement
    });

    return map;
}

/**
 * Garde branchée sur db : reconstruit la map cours et lit l'état actuel.
 */
function gardeProductions(cleEcrite, valeur) {
    if (typeof db === 'undefined' || !db.getSync) return { coherent: true };

    // E2 (#1023, 4 oct. 2026) : le trimestre qu'on FAIT REVENIR d'une archive, et lui seul,
    // pendant ce geste seulement. La table ci-dessous ne lit que les trimestres du registre, où
    // il n'entre qu'en dernier : un cours qu'il partage avec un autre lui paraîtrait étranger
    // (mesuré : ses productions étaient bloquées, le cours 601-101 étant aussi celui du
    // trimestre en cours). Hors du geste, un trimestre absent du registre est jugé comme avant :
    // l'écrivain fautif de #340 n'a jamais été prouvé (verdict de Cowork, 4 oct., 19 h 46).
    var mCible = typeof cleEcrite === 'string' ? cleEcrite.match(/^([aeh]\d{4})_productions$/) : null;
    var RE = typeof window !== 'undefined' ? window.ReserveEmprunter : null;
    var enRetour = RE && typeof RE.trimestreEnCours === 'function' ? RE.trimestreEnCours() : null;
    var registre = db.getSync('trimestres', []) || [];
    if (mCible && enRetour === mCible[1] && Array.isArray(registre) &&
        !registre.some(function (t) { return t && t.id === mCible[1]; })) {
        return { coherent: true };
    }

    var mapCoursTrimestre = construireMapCoursTrimestre();
    if (Object.keys(mapCoursTrimestre).length === 0) {
        // Rien d'attribuable : ne jamais bloquer sur une base vide.
        return { coherent: true };
    }

    var valeurActuelle = db.getSync(cleEcrite, null);
    return evaluerCoherenceProductions(cleEcrite, valeur, mapCoursTrimestre, valeurActuelle);
}

/* =====================================================================
   1.299, lot B (25 déc. 2026) — LA LISTE DU TRIMESTRE QU'ON VIENT DE QUITTER
   (#340, #545, #1194 : productions, grilles, échelles)

   CE QUI EST ÉTABLI : rien. Aucun essai n'a reproduit un trimestre qui en écrase un
   autre ; les écritures de ces trois listes passent par `db.modifier(cle(...))`, qui
   lit et écrit la MÊME clé (banc `tests/integration/trimestre-change-pendant-ecriture`).
   CE QUI SUIT EST UNE PROTECTION, pour l'écrivain qu'on n'a pas trouvé : un écran resté
   ouvert sur le trimestre quitté, qui enregistre sa liste en mémoire après le changement.

   La garde des productions ci-dessus attribue une production par son cours. Une grille et
   une échelle n'ont pas ce lien, et la même grille vit légitimement dans deux trimestres.
   La règle d'ici ne regarde donc que les identifiants, et seulement après un changement de
   trimestre fait dans la page (rien n'est retenu d'un chargement à l'autre) :

     REFUS si la liste écrite sous le trimestre d'arrivée
       1. reprend celle du trimestre quitté (mêmes identifiants, à un près) ;
       2. apporte au moins un élément que seul le trimestre quitté avait ;
       3. fait disparaître TOUT ce que le trimestre d'arrivée avait en propre.

   Les trois ensemble : supprimer, ajouter, importer d'un autre trimestre (id neuf) ou
   réunir deux grilles ne les réunissent jamais (cas jugés dans la sentinelle). Une garde
   trop large bloquerait toute écriture : c'est arrivé le 22 août 2026.
   Ouvrir un codex, réunir deux codex ou faire revenir un trimestre écrivent des listes
   entières à bon droit : ces gestes font oublier le trimestre quitté (`oublier`).
   ===================================================================== */

var FAMILLES_GARDEES = ['productions', 'grillesTemplates', 'echellesTemplates'];
var CLE_DES_REFUS = '_refusGardeTrimestres';   // `_…` : reste à l'appareil, ne voyage pas dans le codex
var _trimestreQuitte = null;                    // { quitte, arrive } depuis le dernier changement fait dans la page
var _dernierRefusDit = 0;

function _ids(liste) {
    var ids = {};
    (Array.isArray(liste) ? liste : []).forEach(function (e) {
        if (e && e.id !== undefined && e.id !== null && e.id !== '') ids[String(e.id)] = true;
    });
    return ids;
}

/**
 * Évaluation PURE (testable sans db).
 * @param {Array} valeur - la liste qu'on veut écrire sous le trimestre d'arrivée
 * @param {Array} actuelle - ce que le trimestre d'arrivée porte sous cette clé
 * @param {Array} quittee - ce que le trimestre quitté porte sous la même clé
 * @returns {{coherent:boolean, raison?:string}}
 */
function evaluerRepriseDuTrimestreQuitte(valeur, actuelle, quittee) {
    if (!Array.isArray(valeur) || valeur.length === 0) return { coherent: true };
    if (!Array.isArray(actuelle) || actuelle.length === 0) return { coherent: true };
    if (!Array.isArray(quittee) || quittee.length === 0) return { coherent: true };
    var v = _ids(valeur), a = _ids(actuelle), q = _ids(quittee);

    var ecart = 0;                                   // 1. mêmes identifiants que la liste quittée, à un près
    Object.keys(v).forEach(function (id) { if (!q[id]) ecart++; });
    Object.keys(q).forEach(function (id) { if (!v[id]) ecart++; });
    if (ecart > 1) return { coherent: true };

    var apportes = Object.keys(v).filter(function (id) { return q[id] && !a[id]; });   // 2.
    if (apportes.length === 0) return { coherent: true };

    var enPropre = Object.keys(a).filter(function (id) { return !q[id]; });            // 3.
    if (enPropre.length === 0) return { coherent: true };
    if (enPropre.some(function (id) { return v[id]; })) return { coherent: true };

    return {
        coherent: false,
        raison: 'la liste écrite reprend celle du trimestre quitté (' + Object.keys(v).length + ' élément(s), dont ' +
            apportes.length + ' que seul ce trimestre avait) et retire les ' + enPropre.length +
            ' élément(s) propres au trimestre d\'arrivée'
    };
}

/** Garde la trace de chaque refus (les vingt derniers, sur l'appareil) et le dit à l'écran, une fois par geste. */
function noterRefus(cleEcrite, raison) {
    try {
        var pile = (new Error().stack || '').split('\n').slice(2, 9).join('\n');
        var refus = db.getSync(CLE_DES_REFUS, []) || [];
        refus.push({ quand: new Date().toISOString(), cle: cleEcrite, raison: raison, pile: pile });
        db.setSync(CLE_DES_REFUS, refus.slice(-20));
    } catch (e) {
        console.warn('[GARDE trimestre quitté] trace non écrite :', e && e.message);
    }
    var maintenant = Date.now();
    if (maintenant - _dernierRefusDit < 2000) return;   // un geste qui écrit plusieurs listes ne le dit qu'une fois
    _dernierRefusDit = maintenant;
    if (typeof window !== 'undefined' && window.notifications && typeof window.notifications.erreur === 'function') {
        // T4 (consigne du 23 déc. 2026), à valider par Grégoire.
        window.notifications.erreur('Changement non enregistré',
            'Luciole n\'a pas enregistré ce changement : il aurait remplacé le contenu d\'un autre trimestre. Recharge la page, puis recommence.');
    }
}

function gardeTrimestreQuitte(cleEcrite, valeur) {
    if (!_trimestreQuitte || typeof db === 'undefined' || !db.getSync) return { coherent: true };
    var m = typeof cleEcrite === 'string' ? cleEcrite.match(/^([aeh]\d{4})_(.+)$/) : null;
    if (!m || FAMILLES_GARDEES.indexOf(m[2]) === -1) return { coherent: true };
    if (m[1] !== _trimestreQuitte.arrive || !/^[aeh]\d{4}$/.test(_trimestreQuitte.quitte)) return { coherent: true };
    var res = evaluerRepriseDuTrimestreQuitte(valeur, db.getSync(cleEcrite, null),
        db.getSync(_trimestreQuitte.quitte + '_' + m[2], null));
    if (res.coherent === false) {
        res.raison = m[2] + ' du trimestre ' + _trimestreQuitte.quitte + ' écrites sous ' + m[1] + ' : ' + res.raison;
        noterRefus(cleEcrite, res.raison);
    }
    return res;
}

/** Les productions passent les deux règles : par leur cours (#340), puis par le trimestre quitté. */
function gardeProductionsEtTrimestreQuitte(cleEcrite, valeur) {
    var res = gardeProductions(cleEcrite, valeur);
    return res && res.coherent === false ? res : gardeTrimestreQuitte(cleEcrite, valeur);
}

window.GardeTrimestreQuitte = {
    /** Dit par `changerTrimestreActif` (trimestres.js) à chaque changement fait dans la page. */
    noter: function (quitte, arrive) { _trimestreQuitte = quitte && arrive && quitte !== arrive ? { quitte: quitte, arrive: arrive } : null; },
    /** Avant un geste qui écrit des listes entières à bon droit (ouvrir ou réunir un codex, faire revenir un trimestre). */
    oublier: function () { _trimestreQuitte = null; },
    evaluer: evaluerRepriseDuTrimestreQuitte,
    garde: gardeTrimestreQuitte,
    refus: function () { return (typeof db !== 'undefined' && db.getSync(CLE_DES_REFUS, [])) || []; }
};

// Exposer la logique pure pour les tests (sentinelle #340).
window.evaluerCoherenceProductions = evaluerCoherenceProductions;
window.gardeNamespaceProductions = gardeProductions;
window.construireMapCoursTrimestre = construireMapCoursTrimestre;

// Enregistrer les gardes dès que db est disponible.
if (typeof db !== 'undefined' && db.enregistrerGardeEcriture) {
    db.enregistrerGardeEcriture('productions', gardeProductionsEtTrimestreQuitte);
    db.enregistrerGardeEcriture('grillesTemplates', gardeTrimestreQuitte);
    db.enregistrerGardeEcriture('echellesTemplates', gardeTrimestreQuitte);
}

})();
