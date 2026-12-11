/* ===============================
   BIBLIOTHÈQUE DE CARTOUCHES DE RÉTROACTION
   ✅ REFACTORING (2 janvier 2026)

   Bibliothèque de cartouches de rétroaction.
   - Indépendante du trimestre (clé non-namespacée)
   - Stockage dans IndexedDB/localStorage
   - Import/export avec collègues
   - Plus de données hardcodées

   Clé de stockage: 'bibliothequeCartouches' (sans namespace)
   =============================== */

(function() {
'use strict';

/**
 * Clé de stockage pour la bibliothèque (NON namespacée = partagée entre trimestres)
 */
const CLE_BIBLIOTHEQUE_CARTOUCHES = 'bibliothequeCartouches';

/**
 * Obtenir toutes les cartouches de la bibliothèque
 * @returns {Promise<Array>} Tableau de toutes les cartouches disponibles
 */
async function obtenirToutesLesCartouchesBibliotheque() {
    const bibliotheque = await db.get(CLE_BIBLIOTHEQUE_CARTOUCHES) || [];
    return bibliotheque;
}

/**
 * Version synchrone pour compatibilité
 * @returns {Array} Tableau de toutes les cartouches disponibles
 */
function obtenirToutesLesCartouchesBibliothequeSync() {
    const bibliotheque = db.getSync(CLE_BIBLIOTHEQUE_CARTOUCHES) || [];
    return bibliotheque;
}

/**
 * Ajouter une cartouche à la Bibliothèque
 * @param {Object} cartouche - La cartouche à ajouter
 * @returns {Promise<boolean>} true si ajoutée, false si déjà existante
 */
async function ajouterCartoucheALaBibliotheque(cartouche) {
    // B-β — passage obligé par assainirObjet.
    const cartoucheSafe = (typeof window.assainirObjet === 'function' && window.SCHEMAS_IMPORT && window.SCHEMAS_IMPORT.cartouche)
        ? window.assainirObjet(cartouche, window.SCHEMAS_IMPORT.cartouche)
        : cartouche;

    // #599 — la présence est vérifiée DANS la file. Hors file, deux ajouts
    // concurrents du même item passaient tous les deux, et la bibliothèque
    // partagée gardait un doublon que rien ne signalait.
    let dejaPresente = false;
    const ecritLotF = await db.modifier(CLE_BIBLIOTHEQUE_CARTOUCHES, (lues) => {
        const bibliotheque = lues || [];

        const existe = bibliotheque.some(c => c.id === cartoucheSafe.id);
        if (existe) {
            dejaPresente = true;
            return undefined;
        }

        // 🆕 Beta 95.4 : Obtenir l'auteur depuis le profil enseignant si non défini
        const auteur = cartoucheSafe.auteur || (typeof obtenirProfilAuteurActifSync === 'function' ? obtenirProfilAuteurActifSync()?.auteur_original : null) || (typeof AUTEUR_SANS_PROFIL === 'string' ? AUTEUR_SANS_PROFIL : 'Inconnu');   // #1079 (2.115)

        const cartoucheBiblio = {
        ...cartoucheSafe,
        dansBibliotheque: true,
        dateAjoutBiblio: new Date().toISOString(),
        auteur: auteur
        };

        bibliotheque.push(cartoucheBiblio);
        return bibliotheque;
    }, []);
    if (ecritLotF !== undefined && window.annoncerEcritureUsager) window.annoncerEcritureUsager(CLE_BIBLIOTHEQUE_CARTOUCHES);   // lot F : geste hors témoin (ajouterCartoucheALaBibliotheque)   // #1163 : son appelant est désormais un geste, « Garder dans ma bibliothèque → » (`garderCartoucheMat`) : il annonce (#982), il ne se tait plus

    if (dejaPresente) {
        return false;
    }

    return true;
}

/**
 * Retirer une cartouche de la bibliothèque
 * @param {string} cartoucheId - ID de la cartouche à retirer
 * @returns {Promise<boolean>} true si retirée, false si non trouvée
 */
async function retirerCartoucheDeLaBibliotheque(cartoucheId) {
    // #599 — le retrait passe par la file. Hors file, un retrait et un ajout
    // concurrents sur la MÊME Bibliothèque s'écrasaient l'un l'autre :
    // les cinq familles écrivent dans un seul magasin, pas un par famille.
    let retiree = false;
    const ecritLotF = await db.modifier(CLE_BIBLIOTHEQUE_CARTOUCHES, (lues) => {
        const bibliotheque = lues || [];
        const restants = bibliotheque.filter(c => c.id !== cartoucheId);

        // Rien retiré : le mutateur rend `undefined`, aucune écriture.
        if (restants.length === bibliotheque.length) return undefined;

        retiree = true;
        return restants;
    }, []);
    if (ecritLotF !== undefined && window.annoncerEcritureUsager) window.annoncerEcritureUsager(CLE_BIBLIOTHEQUE_CARTOUCHES);   // lot F : geste hors témoin (retirerCartoucheDeLaBibliotheque)

    if (!retiree) {
        return false;
    }
    return true;
}

/* ===========================
   #1163 (décision de Grégoire du 9 déc. 2026, 18 h 19) — « GARDER DANS MA BIBLIOTHÈQUE → » POUR
   UNE CARTOUCHE DU TRIMESTRE, sur le patron des pratiques (#1164, 21 nov.) : la cartouche gardée
   emporte sa grille, et l'échelle de celle-ci ; à l'arrivée dans un trimestre (« ← Utiliser »),
   la grille et l'échelle s'y déposent si elles n'y sont pas.

   Ce que « l'échelle » veut dire ici (supposé, dit au rapport) : celle que nomme la cartouche
   (`echelleId`, ses colonnes de niveaux) ET celles que nomment les descripteurs de la grille
   (`criteres[].descripteurs.echelleId`, #1090). Les deux suivent.

   Le voyage passe par les bibliothèques des grilles et des échelles, pas par un bagage dans la
   cartouche : l'exemplaire de la bibliothèque nomme la grille et l'échelle de la bibliothèque
   (comme #1211 pour une production). Un élément du trimestre déjà lié à un exemplaire
   (`BibliothequeUI.lieeAExemplaire`, ou une copie emportée qui le nomme dans `inspireDe.sourceId`)
   n'est pas reversé : la cartouche nomme cet exemplaire. Sinon, il est gardé sous son `id`
   (« Garder → » conserve l'`id`) ; en démonstration, sous un `id` neuf et sans marque de démo
   (#1211), pour qu'il vive hors de la démo.

   Rien n'est réécrit dans le trimestre : ni la cartouche, ni sa grille, ni ses échelles.
   =========================== */

/** Lié à cet exemplaire : la relation unique, ou une copie emportée qui nomme l'élément (#1211). */
function _lieeOuEmportee(item, exemplaire) {
    if (!item || !exemplaire) return false;
    if (window.BibliothequeUI && window.BibliothequeUI.lieeAExemplaire(item, exemplaire)) return true;
    return !!(item.id && exemplaire.inspireDe && exemplaire.inspireDe.sourceId === item.id);
}

/** La copie versée : même `id` hors démo ; en démo, un `id` neuf, son nom, sans `isDemo` ni `estDemo`. */
function _copiePourBibliotheque(source, prefixe) {
    const UI = window.BibliothequeUI;
    if (UI && UI.modeDemoActif() && typeof UI.forkerItem === 'function') {
        const copie = UI.forkerItem(source, prefixe);
        copie.nom = source.nom;
        delete copie.estDemo;
        return copie;
    }
    const copie = JSON.parse(JSON.stringify(source));
    delete copie.idOriginal;
    return copie;
}

/**
 * Garde un élément du trimestre dans sa bibliothèque s'il n'y est pas déjà ; rend l'`id` de son exemplaire.
 * @param {Object} item - l'élément du trimestre
 * @param {{lire: Function, ajouter: Function, prefixe: string, preparer?: Function}} famille
 */
async function _exemplaireGarde(item, famille) {
    const biblio = (typeof famille.lire === 'function') ? (await famille.lire() || []) : [];
    const deja = biblio.find(ex => _lieeOuEmportee(item, ex));
    if (deja) return deja.id;
    const copie = _copiePourBibliotheque(item, famille.prefixe);
    if (famille.preparer) await famille.preparer(copie);
    await famille.ajouter(copie);
    return copie.id;
}

function _familleEchelles() {
    return { lire: window.obtenirToutesLesEchellesBibliotheque, ajouter: window.ajouterEchelleALaBibliotheque, prefixe: 'ECHELLE_' };
}

/** Les échelles des descripteurs de la grille copiée la suivent, et la copie les nomme (#1090, #1211). */
async function _emporterEchellesDescripteurs(grilleCopie, echellesTrimestre) {
    const ids = (window.partageFormat && typeof window.partageFormat.echellesDesDescripteurs === 'function')
        ? window.partageFormat.echellesDesDescripteurs(grilleCopie) : [];
    const nouvelId = {};
    for (const id of ids) {
        const echelle = echellesTrimestre.find(e => e && e.id === id);
        if (echelle) nouvelId[id] = await _exemplaireGarde(echelle, _familleEchelles());
    }
    (grilleCopie.criteres || []).forEach(c => {
        const d = c && c.descripteurs;
        if (d && typeof d === 'object' && nouvelId[d.echelleId]) d.echelleId = nouvelId[d.echelleId];
    });
}

/**
 * L'écriture de « Garder dans ma bibliothèque → » pour une cartouche, sans son écran.
 * @param {Object} cartouche - la cartouche du trimestre (rangée sous `cartouches_<grilleId>`)
 * @returns {Promise<{ajoutee: boolean}>} false : un exemplaire lié était déjà là, rien n'est écrit
 */
async function garderCartoucheMat(cartouche) {
    if (!cartouche || !cartouche.id) return { ajoutee: false };
    const biblio = await obtenirToutesLesCartouchesBibliotheque();
    if (biblio.some(ex => _lieeOuEmportee(cartouche, ex))) return { ajoutee: false };

    const grilles = await db.get(cle('grillesTemplates')) || [];
    const echelles = await db.get(cle('echellesTemplates')) || [];
    const copie = JSON.parse(JSON.stringify(cartouche));
    delete copie.idOriginal;

    const grille = grilles.find(g => g && g.id === cartouche.grilleId);
    if (grille) {
        copie.grilleId = await _exemplaireGarde(grille, {
            lire: window.obtenirToutesLesGrillesBibliotheque, ajouter: window.ajouterGrilleALaBibliotheque, prefixe: 'GRILLE_',
            preparer: (grilleCopie) => _emporterEchellesDescripteurs(grilleCopie, echelles)
        });
    }
    const echelle = cartouche.echelleId ? echelles.find(e => e && e.id === cartouche.echelleId) : null;
    if (echelle) copie.echelleId = await _exemplaireGarde(echelle, _familleEchelles());

    return { ajoutee: await ajouterCartoucheALaBibliotheque(copie) };
}

/**
 * À l'arrivée (« ← Utiliser dans ce trimestre ») : l'élément de la bibliothèque `id` dans ce trimestre.
 * Déjà là (par `id` ou `idOriginal`) : rien n'est écrit. Sinon, une copie profonde sous un `id` neuf qui nomme sa
 * source (`idOriginal`), par la garde d'identité de #476 ; une copie de même lignée déjà là sert telle quelle.
 * @returns {Promise<Object|null>} l'élément du trimestre, ou null si la bibliothèque ne l'a pas
 */
async function _deposerDansTrimestre(id, cleTrimestre, lireBiblio, prefixe, preparer) {
    if (!id) return null;
    const presentes = await db.get(cleTrimestre) || [];
    const enPlace = presentes.find(x => x && x.id === id) || presentes.find(x => x && x.idOriginal === id);
    if (enPlace) return enPlace;
    const source = (typeof lireBiblio === 'function') ? (await lireBiblio() || []).find(x => x && x.id === id) : null;
    if (!source) return null;
    const copie = Object.assign(JSON.parse(JSON.stringify(source)), {
        id: genererIdUnique(prefixe), idOriginal: source.id, dansBibliotheque: true, dateImport: new Date().toISOString()
    });
    if (preparer) await preparer(copie);
    let posee = null;
    const ecrit = await db.modifier(cleTrimestre, (lues) => {
        const garde = ajouterAvecGardeIdentite(lues || [], copie);
        posee = garde.ajoute ? copie : garde.conflit;
        return garde.ajoute ? garde.liste : undefined;
    }, []);
    if (ecrit !== undefined && window.annoncerEcritureUsager) window.annoncerEcritureUsager(cleTrimestre);   // lot F : geste hors témoin (#1163, arrivée d'une cartouche)
    return posee;
}

/** L'échelle de la bibliothèque `id` dans ce trimestre ; rend l'`id` à nommer (celui d'avant si rien n'est trouvé). */
async function deposerEchelleDeBibliotheque(id) {
    const posee = await _deposerDansTrimestre(id, cle('echellesTemplates'), window.obtenirToutesLesEchellesBibliotheque, 'ECH_');
    return posee ? posee.id : id;
}

/**
 * La grille de la bibliothèque `id` dans ce trimestre, avec les échelles de ses descripteurs.
 * @returns {Promise<Object|null>} la grille du trimestre, ou null si ni ce trimestre ni la bibliothèque ne l'ont
 */
async function deposerGrilleDeBibliotheque(id) {
    return _deposerDansTrimestre(id, cle('grillesTemplates'), window.obtenirToutesLesGrillesBibliotheque, 'GRILLE_', async (copie) => {
        for (const c of (copie.criteres || [])) {
            const d = c && c.descripteurs;
            if (d && typeof d === 'object' && d.echelleId) d.echelleId = await deposerEchelleDeBibliotheque(d.echelleId);
        }
    });
}

/**
 * L'arrivée d'une cartouche de la bibliothèque (« ← Utiliser dans ce trimestre », `ajouterCartoucheIndividuelle`) :
 * si ce trimestre n'a pas sa grille, elle s'y dépose avec les échelles de ses descripteurs ; l'échelle de la cartouche
 * aussi, et la copie la nommera. Rien n'est déposé pour une cartouche que la bibliothèque n'a pas.
 * @param {string} id - la cartouche de la bibliothèque
 * @param {string} grilleId - la grille qu'elle nomme
 * @param {Object|null} grilleLocale - sa grille déjà trouvée dans ce trimestre, ou null
 * @returns {Promise<{grilleLocale: Object|null, echelle: Object}>} `echelle` : `{ echelleId }` à poser sur la copie, ou `{}`
 */
async function preparerArriveeCartouche(id, grilleId, grilleLocale) {
    const exemplaire = (await obtenirToutesLesCartouchesBibliotheque()).find(c => c && c.id === id);
    if (!exemplaire) return { grilleLocale, echelle: {} };
    const grille = grilleLocale || await deposerGrilleDeBibliotheque(grilleId);
    if (!grille || !exemplaire.echelleId) return { grilleLocale: grille, echelle: {} };
    return { grilleLocale: grille, echelle: { echelleId: await deposerEchelleDeBibliotheque(exemplaire.echelleId) } };
}

// ===========================
// EXPORTS GLOBAUX
// ===========================
window.garderCartoucheMat = garderCartoucheMat;                       // #1163
window.deposerGrilleDeBibliotheque = deposerGrilleDeBibliotheque;     // #1163
window.deposerEchelleDeBibliotheque = deposerEchelleDeBibliotheque;   // #1163
window.preparerArriveeCartouche = preparerArriveeCartouche;           // #1163
window.obtenirToutesLesCartouchesBibliotheque = obtenirToutesLesCartouchesBibliotheque;
window.obtenirToutesLesCartouchesBibliothequeSync = obtenirToutesLesCartouchesBibliothequeSync;
window.ajouterCartoucheALaBibliotheque = ajouterCartoucheALaBibliotheque;
window.retirerCartoucheDeLaBibliotheque = retirerCartoucheDeLaBibliotheque;
window.CLE_BIBLIOTHEQUE_CARTOUCHES = CLE_BIBLIOTHEQUE_CARTOUCHES;

// Rétrocompatibilité: CARTOUCHES_BIBLIOTHEQUE vide (plus de hardcodé)
window.CARTOUCHES_BIBLIOTHEQUE = {};


})();
