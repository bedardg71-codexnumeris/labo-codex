/**
 * demo-activation.js
 * Phases 5.B, 5.C et 5.D du chantier Autonomisation
 * (PLAN-AUTONOMISATION-UTILISATEUR.md).
 *
 * Seule source de vérité pour l'activation et la désactivation du mode démo
 * depuis le retrait de js/donnees-demo.js en Phase 5.D (Beta 99.24).
 *
 * Exports :
 *   - activerModeDemo() : appelé par toggleDemoHandler au cochage
 *   - desactiverModeDemo() : appelé par toggleDemoHandler au décochage
 *     et par le bouton « Quitter la démo » du bandeau vert
 *   - afficherBandeauDemo(show) : UI du bandeau vert
 *   - initialiserBandeauDemoSiActif() : appelée au boot pour restaurer
 *     l'affichage du bandeau si demo-actif='true' (pas de nettoyage)
 *
 * Étapes d'activation (depuis Audit 1 Table 2, docs/AUDIT-PHASE5-PRE-TENTATIVE-2.md) :
 *   1. Snapshot état utilisateur (restauré au toggle OFF)
 *   2. Flag demo-actif='true'
 *   3. Upsert trimestre 'demo' actif dans la liste globale trimestres
 *   4. Fusion des données démo vers les 6 clés globales polluées (P2 accepté)
 *   5. Pointeurs infoCours, groupeCoursActif
 *   6. Pré-sélections sidebar
 *   7. Mode normal forcé
 *   8. Calcul des 3 dérivées : calendrier, snapshots, indices
 *   9. Bandeau + navigation + rerender
 */
(function() {
'use strict';

// ============================================
// UI — Bandeau démo
// ============================================

/**
 * Affiche ou masque le bandeau vert « Mode démonstration » en bas d'écran.
 * Ajoute/retire la classe .mode-demo sur <body> pour le padding global.
 */
function afficherBandeauDemo(show) {
    var bandeau = document.getElementById('bandeau-demo');
    if (bandeau) {
        if (typeof toggleDisplay === 'function') {
            toggleDisplay(bandeau, show);
        } else {
            bandeau.style.display = show ? '' : 'none';
        }
    }
    if (show) {
        document.body.classList.add('mode-demo');
    } else {
        document.body.classList.remove('mode-demo');
    }
    majBoutonRetirerCopiesDemo();   // T3
    majBoutonTroisGroupes();        // #1425
}

/**
 * Appelée au boot. Si demo-actif='true' (rechargement pendant la démo),
 * ré-affiche le bandeau pour que l'utilisateur voie qu'il reste en démo.
 * Ne fait PAS de nettoyage : la démo reste active, les demo_* intactes.
 *
 * Remplace le legacy nettoyerResiduDemo + initialiserModuleDonneesDemo
 * depuis Phase 5.D. Le nettoyage automatique du legacy était la cause du
 * bug question 3 (suppression des clés Phase 1 permanentes).
 */
function initialiserBandeauDemoSiActif() {
    if (db.getSync('demo-actif', null) === 'true') {
        afficherBandeauDemo(true);
    }
}

/**
 * Migration silencieuse Phase 5.E — nettoyage one-shot des résidus legacy
 * au boot. Idempotente via flag 'migration-phase5-done'.
 *
 * Les cycles legacy entrerEnDemo/quitterDemo pouvaient laisser, en cas de
 * crash ou de chemin dégradé :
 *   - Items isDemo dans listeCours, cours, enseignants
 *   - Items estDemo dans grillesTemplates, echellesTemplates, cartouches_*
 *   - Trimestre 'demo' orphelin (actif=false) dans la liste globale trimestres
 *   - Flag demo-etat-precedent orphelin (sans demo-actif correspondant)
 *
 * Skippée si demo-actif='true' (mode démo actif : les items démo sont
 * légitimement présents dans les globaux, ne pas les retirer). La migration
 * s'exécutera au prochain boot hors démo.
 */
function migrerResidusPhase5() {
    if (db.getSync('migration-phase5-done', null)) return;

    // Skip si on est en plein mode démo : les items sont légitimes
    if (db.getSync('demo-actif', null) === 'true') return;

    var nbNettoyages = 0;

    // Helper : compte les items portant le flag isDemo/estDemo dans les 5 globaux
    function compterResidusFlag() {
        // #358 (G3) : grilles/échelles exclues du compte — la démo ne fusionne plus
        // de modèles vers le global, donc aucun résidu estDemo n'y subsiste.
        return (db.getSync('listeCours', []) || []).filter(function(c) { return c.isDemo; }).length
            + (db.getSync('cours', []) || []).filter(function(c) { return c.isDemo; }).length
            + (db.getSync('enseignants', []) || []).filter(function(e) { return e.isDemo; }).length;
    }

    // 1. Résidus isDemo/estDemo dans les 6 globaux + cartouches_*
    var countBefore = compterResidusFlag();

    if (countBefore > 0) {
        retirerItemsDemoDesGlobaux();
        // Recompte apres nettoyage : retirerItemsDemoDesGlobaux filtre par
        // ID-dans-pack ET flag, donc les residus legacy avec un ID non-prefixe
        // (anterieur au commit 40393ad) NE SONT PAS retires meme s'ils portent
        // le flag. Le delta reel = countBefore - countAfter.
        var countAfter = compterResidusFlag();
        nbNettoyages += (countBefore - countAfter);
    }

    // 2. Trimestre démo orphelin
    var trimestres = db.getSync('trimestres', []) || [];
    if (trimestres.some(function(t) { return t.id === 'demo'; })) {
        db.setSync('trimestres', trimestres.filter(function(t) { return t.id !== 'demo'; }));
        nbNettoyages++;
    }

    // 3. Snapshot orphelin (demo-etat-precedent sans demo-actif correspondant)
    if (db.getSync('demo-etat-precedent', null)) {
        db.removeSync('demo-etat-precedent');
        nbNettoyages++;
    }

    // Ne poser le flag QUE si vraiment rien ne reste a nettoyer. Si countAfter
    // > 0, il reste des residus legacy non couverts par retirerItemsDemoDesGlobaux
    // (ID non-prefixe). Laisser la migration retenter au prochain boot, dans
    // l'espoir qu'une future version sache les nettoyer.
    var residusRestants = compterResidusFlag();
    if (residusRestants === 0) {
        db.setSync('migration-phase5-done', '1');
    } else {
        console.warn('[Migration 5.E] ' + residusRestants + ' residus legacy NON nettoyes (ID non-prefixe). Migration NON marquee done, retry au prochain boot.');
    }

    if (nbNettoyages > 0) {
        console.warn('[Migration 5.E] ' + nbNettoyages + ' résidus legacy nettoyés');
    }
}

/**
 * Fusionne les données démo (lues depuis demo_* peuplées par Phase 1,
 * plus PACK_DEMARRAGE pour les cartouches qui ne sont pas dans demo_*)
 * vers les 6 clés globales qui servent l'UI (dropdowns Contexte, bibliothèques).
 *
 * Ces clés étaient polluées par fusionnerDonneesDemo legacy. Pré-requis P2
 * accepté : on préserve cette pollution en 5.B puisque Phase 4.B filtre déjà
 * l'affichage. Le nettoyage au toggle OFF (5.C) retire les items isDemo/estDemo.
 */
function fusionnerDemoVersGlobaux() {
    // 1. listeCours : push sans remplacer
    var listeCoursDemo = db.getSync('demo_listeCours', []) || [];
    var listeCours = db.getSync('listeCours', []) || [];
    for (var i = 0; i < listeCoursDemo.length; i++) {
        var cDemo = listeCoursDemo[i];
        var existe = listeCours.some(function(c) { return c.id === cDemo.id; });
        if (!existe) {
            var copie = Object.assign({}, cDemo, { isDemo: true });
            listeCours.push(copie);
        }
    }
    db.setSync('listeCours', listeCours);

    // 2. cours (clé canonique) : push sans remplacer (préserve les cours utilisateur
    // qui auraient le même ID qu'un cours démo)
    var coursCanoniques = db.getSync('cours', []) || [];
    for (var j = 0; j < listeCoursDemo.length; j++) {
        var cDemoCanon = listeCoursDemo[j];
        var existeCanon = coursCanoniques.some(function(c) { return c.id === cDemoCanon.id; });
        if (!existeCanon) {
            coursCanoniques.push(Object.assign({}, cDemoCanon, { isDemo: true }));
        }
    }
    db.setSync('cours', coursCanoniques);

    // 3. enseignants
    var ensDemo = db.getSync('demo_enseignants', []) || [];
    var enseignants = db.getSync('enseignants', []) || [];
    for (var k = 0; k < ensDemo.length; k++) {
        var eDemo = ensDemo[k];
        var existeEns = enseignants.some(function(e) { return e.id === eDemo.id; });
        if (!existeEns) {
            enseignants.push(Object.assign({}, eDemo, { isDemo: true }));
        }
    }
    db.setSync('enseignants', enseignants);

    // 4-5. #358 (G3) : grilles/échelles NON fusionnées vers le global.
    // Sous le namespacing, trimestreActif='demo' route cle('grillesTemplates')
    // vers demo_grillesTemplates (peuplé par peuplerNamespace en Phase 1) ; les
    // dropdowns Contexte et bibliothèques lisent via cle() / le pool de travail,
    // donc voient déjà les modèles démo SANS fusion vers la clé globale héritée.
    // (Fusionner ici réintroduirait la pollution du global que #358 supprime.)

    // 6. modalitesEvaluation : écrasement (mêmes contraintes que legacy),
    // via le module propriétaire (SSOT #328 Lot 1)
    var modDemo = db.getSync('demo_modalitesEvaluation', null);
    if (modDemo) {
        window.modalitesEvaluation.remplacer(modDemo, { discret: true });   // mode démo (lot F)
    }

    // 7. cartouches_* : lire depuis PACK_DEMARRAGE (Phase 1 ne les peuple pas
    // dans demo_*, gap Table 6). Sans ça, les niveaux de performance des
    // grilles démo seraient manquants.
    var pack = (typeof PACK_DEMARRAGE !== 'undefined' && PACK_DEMARRAGE) ? PACK_DEMARRAGE : null;
    if (pack) {
        var clesPack = Object.keys(pack);
        for (var p = 0; p < clesPack.length; p++) {
            var nom = clesPack[p];
            if (nom.indexOf('cartouches_') !== 0) continue;
            var cartouchesPack = pack[nom] || [];
            // namespacé : sans `cle()`, le matériel démo serait POSÉ sous la clé nue
            // et LU sous la clé namespacée — donc invisible. Prédit au §2.3 de Z1.
            // S5/#623 : `nom` est la clé du PACK, toujours nue. Le magasin, lui, est
            var cartouches = db.getSync(cle(nom), []) || [];
            for (var c = 0; c < cartouchesPack.length; c++) {
                var cartouche = cartouchesPack[c];
                var existeCart = cartouches.some(function(x) { return x.id === cartouche.id; });
                if (!existeCart) {
                    cartouches.push(Object.assign({}, cartouche, { estDemo: true }));
                }
            }
            db.setSync(cle(nom), cartouches);
        }
    }
}

/**
 * Active le mode démo. Appelée par toggleDemoHandler quand la case est cochée.
 */
async function activerModeDemo() {
    if (importEmpecheLaBascule(true)) return;
    try {
        // Guard résidu : si flag actif mais pas de bandeau, c'est un résidu
        if (db.getSync('demo-actif', null) === 'true') {
            var bandeau = document.getElementById('bandeau-demo');
            if (bandeau && bandeau.style.display !== 'none') {
                return;
            }
            db.setSync('demo-actif', null);
        }

        // 1. Snapshot état utilisateur (restauré au toggle OFF)
        var trimestresAvant = db.getSync('trimestres', []) || [];
        var trimActifAvant = trimestresAvant.find(function(t) { return t.actif === true; });
        db.setSync('demo-etat-precedent', {
            trimestreActifId: trimActifAvant ? trimActifAvant.id : null,
            infoCours: db.getSync('infoCours', null),
            groupeCoursActif: db.getSync('groupeCoursActif', null),
            modeApplication: db.getSync('modeApplication', 'normal'),
            modalitesEvaluation: db.getSync(cle('modalitesEvaluation'), null),
            trimestres: trimestresAvant,
            listeCours: db.getSync('listeCours', []),
            cours: db.getSync('cours', []),
            enseignants: db.getSync('enseignants', []),
            // Lot « deux temps » (12 nov. 2026) : les clés que l'entrée écrit et qui n'existaient pas avant.
            // La sortie les retire si elles sont revenues à vide, au lieu de laisser un `[]` ou un
            // « normal » là où il n'y avait rien (mesuré : `listeCours` ∅ → [], `modeApplication` ∅ → "normal").
            // L'état du tirage au sort (Animation) : clé sans préfixe, réécrite à chaque changement de
            // groupe (`initialiserTirage`, js/boite-outils.js). Passer d'un groupe à l'autre dans la démo
            // remettait à zéro le tirage réel (mesuré le 12 nov. 2026). La sortie le remet tel qu'il était.
            etatTirage: db.getSync('etatTirage', null),
            absentes: CLES_ECRITES_A_L_ENTREE.filter(function(c) { return db.getSync(c, null) === null; })
            // #358 (G3) : grilles/échelles NON capturées — sous le namespacing,
            // les modèles démo vivent dans demo_grillesTemplates/demo_echellesTemplates
            // (permanents, jamais touchés par l'activation/désactivation). Le global
            // hérité n'est plus pollué par la démo, donc rien à sauvegarder/restaurer.
        });

        // 2. Flag
        db.setSync('demo-actif', 'true');

        // 3. Upsert trimestre 'demo' actif dans la liste globale trimestres
        var trimestres = (db.getSync('trimestres', []) || []).map(function(t) {
            return Object.assign({}, t, { actif: false });
        });
        var idxDemo = trimestres.findIndex(function(t) { return t.id === 'demo'; });
        var trimestreDemo = {
            id: 'demo',
            nom: 'Démonstration',
            session: 'D',
            annee: '2025',
            actif: true,
            isDemo: true
        };
        if (idxDemo >= 0) trimestres[idxDemo] = trimestreDemo;
        else trimestres.push(trimestreDemo);
        db.setSync('trimestres', trimestres);
        db.setSync('trimestreActif', 'demo');
        window.trimestreActif = 'demo';

        // 4. Fusion des données démo vers les globaux (polluables mais nécessaire
        //    pour que les dropdowns Contexte et les bibliothèques voient les items
        //    démo). P2 accepté.
        fusionnerDemoVersGlobaux();

        // 5. Pointeur infoCours = premier cours démo (depuis demo_listeCours)
        var listeCoursDemoPour5 = db.getSync('demo_listeCours', []) || [];
        var coursDemo = listeCoursDemoPour5[0] || null;
        if (coursDemo) {
            db.setSync('infoCours', coursDemo);
        }

        // 6. Pointeur groupeCoursActif = GC_DEMO (depuis demo_groupesCours)
        var groupesCoursDemo = db.getSync('demo_groupesCours', []) || [];
        var gcDemo = groupesCoursDemo.find(function(gc) { return gc.id === 'GC_DEMO'; });
        if (gcDemo) {
            db.setSync('groupeCoursActif', gcDemo);
        }

        // 7. Pré-sélections sidebar. cle() route maintenant vers demo_* grâce
        //    aux étapes 3-6 (trimestreActif='demo').
        if (typeof cle === 'function') {
            db.setSync(cle('horaireSelectionne'), 'HOR_DEMO');
            db.setSync(cle('groupeSelectionne'), '0demo');
        }

        // 8. Force mode normal (pas d'anonymisation pendant la démo par défaut)
        db.setSync('modeApplication', 'normal');
        if (typeof initialiserSystemeModes === 'function') {
            initialiserSystemeModes();
        }
        if (typeof window.initialiserEmpreintesEvaluations === 'function') window.initialiserEmpreintesEvaluations();   // #1242 : l'empreinte des évaluations du trimestre devenu actif

        // 9. Calcul dérivée : calendrier complet pour demo
        if (typeof genererCalendrierComplet === 'function') {
            try {
                genererCalendrierComplet();
            } catch (e) {
                console.warn('[Phase5.B] genererCalendrierComplet:', e);
            }
        }

        // 10. Calcul dérivée : snapshots historiques (async, coûteux ~<1s sur
        //     200 évaluations × 20 étudiants ; P1 accepté)
        if (typeof reconstruireSnapshotsHistoriques === 'function') {
            try {
                await reconstruireSnapshotsHistoriques();
            } catch (e) {
                console.warn('[Phase5.B] reconstruireSnapshotsHistoriques:', e);
            }
        }

        // 11. Calcul dérivée : indices assiduité + cascade vers indices CP
        if (typeof calculerEtSauvegarderIndicesAssiduite === 'function') {
            try {
                calculerEtSauvegarderIndicesAssiduite();
            } catch (e) {
                console.warn('[Phase5.B] calculerEtSauvegarderIndicesAssiduite:', e);
            }
        }

        // 12. UI : bandeau vert (via fonction legacy — sera déplacée en 5.D)
        if (typeof afficherBandeauDemo === 'function') {
            afficherBandeauDemo(true);
        }

        // 13. Header : dropdown groupe-cours refresh
        if (typeof peuplerDropdownGroupeCoursActif === 'function') {
            peuplerDropdownGroupeCoursActif();
        }

        // 13 bis. #749 lot 3 (11 sept. 2026, S-6) : la saisie des présences se
        //     réinitialise sur le groupe démo — bandeau « Configuration incomplète »
        //     réévalué, date posée sur la dernière séance, préférences du trimestre
        //     démo. Mesuré le 6 sept. : sans cet appel, l'écran gardait l'état du
        //     démarrage (le mapping `suivi-saisie` de modes.js vise une fonction qui
        //     n'existe pas — #736, cité, pas rejugé). Même geste que l'orchestre au
        //     changement de groupe-cours.
        if (typeof initialiserModuleSaisiePresences === 'function') {
            try {
                initialiserModuleSaisiePresences();
            } catch (e) {
                console.warn('[Phase5.B] initialiserModuleSaisiePresences:', e);
            }
        }

        // 14. Navigation vers Suivi › Suivi du groupe (anciennement section 'apercu').
        if (typeof naviguerVers === 'function') {
            naviguerVers('suivi', 'groupe');
        }

        // 15. Rerender complet selon le mode
        if (typeof rafraichirContenuSelonMode === 'function') {
            rafraichirContenuSelonMode();
        }

    } catch (error) {
        console.error('[Phase5.B] Erreur activation démo :', error);
        // Rollback minimal
        db.setSync('demo-actif', null);
        db.removeSync('demo-etat-precedent');
    }
}

/**
 * Retire les items injectés par le pack démo dans les clés globales.
 *
 * Filtrage STRICT par ID : seuls les items dont l'identifiant correspond
 * exactement à un item présent dans PACK_DEMARRAGE sont retirés.
 *
 * Ce filtrage par ID protège les items utilisateur même s'ils portent par
 * accident un flag estDemo/isDemo (héritage d'un cycle legacy ancien). Bug
 * de l'ancienne version (filtre aveugle sur estDemo:true) qui pouvait
 * supprimer les grilles utilisateur dans certains scénarios — corrigé ici.
 */
function retirerItemsDemoDesGlobaux() {
    var pack = (typeof PACK_DEMARRAGE !== 'undefined' && PACK_DEMARRAGE) ? PACK_DEMARRAGE : null;

    function idsDuPack(collection) {
        if (!pack || !Array.isArray(pack[collection])) return new Set();
        var ids = new Set();
        for (var i = 0; i < pack[collection].length; i++) {
            var item = pack[collection][i];
            if (item && item.id) ids.add(item.id);
        }
        return ids;
    }

    // Symetrie avec fusionnerDemoVersGlobaux (cf. l. 173-176 commentant la
    // preservation des items utilisateur sur collision d'ID, fix incident du
    // 24 avril 2026). Cleanup-side : retirer un item SEULEMENT si son ID est
    // dans le pack ET qu'il porte un flag demo. Sans le flag, c'est un item
    // utilisateur qui a juste un ID en collision (cas observe pour
    // listeCours.id='demo-cours' qu'un utilisateur peut creer legitimement).
    function estItemDemo(item) {
        return !!(item && (item.isDemo === true || item.estDemo === true));
    }

    // listeCours : ID dans le pack ET flag isDemo
    var idsListeCours = idsDuPack('listeCours');
    window.COURS_DES_TROIS_GROUPES.forEach(function(id) { idsListeCours.add(id); });   // #1425 : hors du pack, ajoutés à la demande
    db.setSync('listeCours', (db.getSync('listeCours', []) || []).filter(function(c) {
        return !((idsListeCours.has(c.id) || c.creeEnDemonstration === true) && estItemDemo(c));
    }));

    // cours (clé canonique) : mêmes IDs que listeCours — PLUS un service créé pendant la
    // démonstration par Suivi › Rencontres (cadrage « Rencontres », 12 sept. 2026) : il porte
    // `creeEnDemonstration: true` avec `isDemo`, marqueur qu'aucun chemin utilisateur n'écrit.
    // Sans ce retrait, il resterait dans la vraie liste de cours de l'enseignant (clé globale).
    db.setSync('cours', (db.getSync('cours', []) || []).filter(function(c) {
        return !((idsListeCours.has(c.id) || c.creeEnDemonstration === true) && estItemDemo(c));
    }));

    // enseignants : retirer ENS_DEMO (ID synthétique fixe defini dans Phase 1).
    // Pas de risque de collision : ENS_DEMO est un ID systeme, pas un pattern
    // qu'un utilisateur creerait spontanement.
    db.setSync('enseignants', (db.getSync('enseignants', []) || []).filter(function(e) {
        return e.id !== 'ENS_DEMO';
    }));

    // #358 (G3) : grilles/échelles NON retirées du global ici. Elles n'y sont
    // plus injectées (fusionnerDemoVersGlobaux ne les fusionne plus), donc rien
    // à nettoyer. ⚠ Un filtre naïf serait FAUX : cette fonction tourne pendant
    // que trimestreActif='demo' (desactiverModeDemo l'appelle AVANT de restaurer
    // le trimestre), or cle('grillesTemplates')=demo_grillesTemplates est PERMANENT —
    // le filtrer corromprait le pack démo. Les modèles démo restent dans demo_*.

    // cartouches_* : lister dynamiquement les clés présentes dans le pack
    // et retirer uniquement les cartouches dont l'id est dans le pack ET
    // qui portent le flag estDemo.
    if (pack) {
        var clesPack = Object.keys(pack);
        for (var p = 0; p < clesPack.length; p++) {
            var nom = clesPack[p];
            if (nom.indexOf('cartouches_') !== 0) continue;
            var idsCart = new Set();
            var cartPack = pack[nom];
            if (Array.isArray(cartPack)) {
                for (var k = 0; k < cartPack.length; k++) {
                    if (cartPack[k] && cartPack[k].id) idsCart.add(cartPack[k].id);
                }
            }
            var cartouches = (db.getSync(cle(nom), []) || []).filter(function(c) {
                return !(idsCart.has(c.id) && estItemDemo(c));
            });
            if (cartouches.length === 0) {
                db.removeSync(cle(nom));
            } else {
                db.setSync(cle(nom), cartouches);
            }
        }
    }
}

/**
 * Désactive le mode démo. Appelée par toggleDemoHandler au décochage,
 * et par le bouton « Quitter la démo » du bandeau vert.
 *
 * Point clé Phase 5.C : ne supprime PAS les clés demo_* (elles sont
 * permanentes pour Phase 1). Corrige le bug question 3 à la source.
 */
/**
 * T7 du chantier du démo (6 oct. 2026) : un import de copies attend chaque fichier, et chaque
 * fiche s'écrit sous la clé du trimestre actif AU MOMENT de son écriture. Basculer entre la démo
 * et le trimestre réel en cours de route rangerait les copies suivantes du mauvais côté : les
 * copies du démo dans le trimestre restauré (en sortant), ou les vraies copies dans
 * `demo_fichiersTravaux` (en entrant ; avec T2 elles sortiraient du codex). Mécanique de #340,
 * transposée aux copies : la bascule est bloquée tant que l'import tourne, avec un avis.
 * Mots validés par Grégoire (6 oct., par Cowork).
 * @param {boolean} versLaDemo - true pour l'entrée dans la démo, false pour la sortie
 * @returns {boolean} true si la bascule est bloquée (l'avis est alors donné)
 */
function importEmpecheLaBascule(versLaDemo) {
    if (!window.travauxImport || !window.travauxImport.importEnCours) return false;
    if (window.notifications && typeof window.notifications.warning === 'function') {
        window.notifications.warning('Import en cours', versLaDemo
            ? 'Attends la fin de l\'import des productions avant d\'entrer dans la démo.'
            : 'Attends la fin de l\'import des productions avant de quitter la démo.');
    }
    return true;
}

/*
 * LE CONFINEMENT DE CE QU'ON CRÉE DANS LA DÉMO (lot « deux temps », 12 nov. 2026).
 * Mesuré avant tout code, un trimestre réel peuplé au départ : les étudiant·es, l'horaire, le
 * groupe-cours et les présences créés dans la démo s'écrivent sous `demo_*` (cle() y route). Trois
 * choses sortaient de la démo :
 *   · le COURS créé dans la démo restait dans la vraie clé `cours` (globale) ;
 *   · les séances d'un groupe-cours de la démo vivent sous `seancesCompletes_gc_<id>`, sans préfixe ;
 *   · `listeCours` et `modeApplication`, absentes avant l'entrée, restaient à `[]` et à « normal ».
 * Un cours créé dans la démo porte `isDemo` et `creeEnDemonstration` (posés par sauvegarderCoursV2,
 * comme le service de Suivi › Rencontres). À la sortie il est RANGÉ dans `demo_listeCours`, d'où
 * l'entrée le remet dans les globaux, puis retiré des globaux : il reste dans la démo, il disparaît
 * des vraies données.
 */
var CLES_ECRITES_A_L_ENTREE = ['trimestres', 'listeCours', 'cours', 'enseignants', 'modeApplication'];

/** Avant le retrait : les cours créés dans la démo passent dans `demo_listeCours` (ceux qu'on y a supprimés en sortent). */
function rangerCoursCreesDansLaDemo() {
    function cree(c) { return !!(c && c.creeEnDemonstration === true && c.isDemo === true); }
    var crees = (db.getSync('cours', []) || []).filter(cree);
    var liste = db.getSync('demo_listeCours', []) || [];
    if (!crees.length && !liste.some(cree)) return;
    db.setSync('demo_listeCours', liste.filter(function(c) { return !cree(c); }).concat(crees));
}

/**
 * Les séances des groupes-cours de la démo (`seancesCompletes_gc_<id>`, clé sans préfixe) : un cache
 * que la démo régénère à l'entrée et à l'arrivée dans la saisie. Retiré par IDENTITÉ : les ids de
 * `demo_groupesCours`, moins tout id que porte aussi un groupe-cours d'un trimestre réel.
 */
function retirerSeancesDesGroupesDeLaDemo() {
    var reels = {};
    db.keysSync().forEach(function(c) {
        if (c.indexOf('demo_') === 0 || !/(^|_)groupesCours$/.test(c)) return;
        var liste = db.getSync(c, []);
        (Array.isArray(liste) ? liste : []).forEach(function(g) { if (g && g.id) reels[g.id] = true; });
    });
    (db.getSync('demo_groupesCours', []) || []).forEach(function(g) {
        if (g && g.id && !reels[g.id]) db.removeSync('seancesCompletes_gc_' + g.id);
    });
}

/** Une clé absente avant l'entrée et revenue à vide redevient absente. */
function retirerClesAbsentesAvant(etat) {
    ((etat && etat.absentes) || []).forEach(function(c) {
        if (CLES_ECRITES_A_L_ENTREE.indexOf(c) === -1) return;
        var v = db.getSync(c, null);
        var vide = c === 'modeApplication' ? v === 'normal' : (Array.isArray(v) && v.length === 0);
        if (vide) db.removeSync(c);
    });
}

async function desactiverModeDemo() {
    if (importEmpecheLaBascule(false)) return;
    try {
        var etat = db.getSync('demo-etat-precedent', null);

        // 0. Ce qu'on a créé dans la démo y reste (lot « deux temps ») : seulement si la démo est
        //    ouverte, sinon la liste rangée serait vidée par une sortie sans entrée.
        if (db.getSync('demo-actif', null) === 'true') {
            rangerCoursCreesDansLaDemo();
            retirerSeancesDesGroupesDeLaDemo();
        }

        // 1. Filtrer les 6 globaux pour retirer items isDemo/estDemo
        retirerItemsDemoDesGlobaux();

        // 2. Retirer le trimestre 'demo' de la liste globale trimestres
        db.setSync('trimestres', (db.getSync('trimestres', []) || []).filter(function(t) {
            return t.id !== 'demo';
        }));

        // 3. Restaurer le trimestre actif précédent. changerTrimestreActif
        //    régénère aussi le calendrier du trimestre restauré et reset
        //    infoCours/groupeCoursActif à null — la restauration des pointeurs
        //    doit donc venir APRÈS.
        if (etat && etat.trimestreActifId && typeof changerTrimestreActif === 'function') {
            await changerTrimestreActif(etat.trimestreActifId);
        } else {
            // Pas de trimestre à restaurer : laisser trimestreActif vide
            db.removeSync('trimestreActif');
            window.trimestreActif = '';
        }

        // 4. Restaurer les pointeurs depuis snapshot
        if (etat) {
            if (etat.infoCours) db.setSync('infoCours', etat.infoCours);
            else db.removeSync('infoCours');

            if (etat.groupeCoursActif) db.setSync('groupeCoursActif', etat.groupeCoursActif);
            else db.removeSync('groupeCoursActif');

            if (etat.modalitesEvaluation) {
                // Restauration via le module propriétaire (SSOT #328 Lot 1)
                window.modalitesEvaluation.remplacer(etat.modalitesEvaluation, { discret: true });   // sortie du mode démo (lot F)
            }

            // Force normal si valeur legacy 'simulation'
            var mode = etat.modeApplication === 'simulation'
                ? 'normal'
                : (etat.modeApplication || 'normal');
            db.setSync('modeApplication', mode);
        }

        // 4 bis. Le tirage au sort redevient celui d'avant l'entrée (ou absent, s'il n'existait pas).
        if (etat) {
            if (etat.etatTirage) db.setSync('etatTirage', etat.etatTirage);
            else db.removeSync('etatTirage');
        }

        // 4 ter. Les clés que l'entrée a écrites là où il n'y avait rien redeviennent absentes.
        retirerClesAbsentesAvant(etat);

        // 5. Nettoyer flags (mais PAS les clés demo_* — elles restent permanentes)
        db.removeSync('demo-actif');
        db.removeSync('demo-etat-precedent');

        // 6. UI : bandeau masqué
        if (typeof afficherBandeauDemo === 'function') {
            afficherBandeauDemo(false);
        }
        // 31 oct. 2026 : un formulaire resté ouvert ne propose plus de garder une copie de la démo.
        document.querySelectorAll('.bandeau-demo-copie').forEach(function(ligne) { ligne.remove(); });

        // 7. UI : modes + header
        if (typeof initialiserSystemeModes === 'function') {
            initialiserSystemeModes();
        }
        if (typeof window.initialiserEmpreintesEvaluations === 'function') window.initialiserEmpreintesEvaluations();   // #1242 : l'empreinte des évaluations du trimestre devenu actif
        if (typeof peuplerDropdownGroupeCoursActif === 'function') {
            peuplerDropdownGroupeCoursActif();
        }

        // 7 bis. #749 lot 3 (11 sept. 2026, S-6) : la saisie des présences reprend
        //     la date et le tri du trimestre restauré — les pointeurs (étape 4) sont
        //     revenus APRÈS le rafraîchissement de `changerTrimestreActif`, qui a
        //     tourné sans groupe-cours. Miroir de l'appel à l'activation.
        if (typeof initialiserModuleSaisiePresences === 'function') {
            try {
                initialiserModuleSaisiePresences();
            } catch (e) {
                console.warn('[Phase5.C] initialiserModuleSaisiePresences:', e);
            }
        }

        // 8. Navigate vers accueil (pas aperçu — choix Accueil V3)
        if (typeof afficherSection === 'function') {
            afficherSection('accueil');
        }

        // 9. Rerender
        if (typeof rafraichirContenuSelonMode === 'function') {
            rafraichirContenuSelonMode();
        }

        // 10. La vue d'orthopédagogie suit le contexte rendu (14 déc. 2026) : les pointeurs sont remis par la base, sans
        //     passer par le changement de contexte qui la prévient. Sortie depuis la vue, sur un vrai service : sa vue
        //     revient, avec ses dossiers ; sur un cours : la vue se retire.
        if (window.HoteOrthopedagogie && typeof window.HoteOrthopedagogie.suivreContexte === 'function') {
            window.HoteOrthopedagogie.suivreContexte();
        }

    } catch (error) {
        console.error('[Phase5.C] Erreur désactivation démo :', error);
        // Fallback minimal : au moins masquer le bandeau et retirer le flag
        db.removeSync('demo-actif');
        if (typeof afficherBandeauDemo === 'function') afficherBandeauDemo(false);
    }
}

// ============================================
// T3 — Retirer les copies importées dans la démo
// ============================================

/*
 * T3 du chantier du démo (décision G3 de Grégoire, 7 oct. 2026, par Cowork). Un bouton du
 * bandeau vert, « Retirer les copies (N) », visible en démo seulement, s'il y a des copies à
 * retirer et hors d'un import. Le retrait SUPPRIME POUR DE BON les copies importées dans la
 * démo : décision explicite de Grégoire, qui ne couvre que ce geste et que ces copies.
 * Mesuré : le pack (js/pack-demo-10.js) ne livre aucune copie ; tout ce que portent les
 * listes du démo a donc été importé.
 * Sélection par IDENTITÉ (skill hygiene-donnees-partagees, constat C4 de l'audit) : les ids
 * des trois listes du démo (annotations par `fichierId`), moins tout id que porte aussi une
 * liste réelle. La règle est celle du codex (`Codex.partDuDemo`, T2), reprise telle quelle.
 * Rien hors des clés `demo_` et des vignettes `thumbnail_<id>` de ces ids. Les évaluations
 * ne sont pas touchées : elles tiennent à l'élève et à la production, pas à la copie.
 */
// Tableau blanc, lot A (27 déc. 2026) : `demo_fichiersModelisation`. Les documents ouverts au tableau blanc pendant la
// démo sont maintenant du démo (js/codex.js, LISTES_DU_DEMO) : le retrait emporte leur fichier, donc aussi leur fiche.
// Le N du bouton ne compte toujours que les productions.
// Lot C (28 déc. 2026) : `demo_imagesTableauBlanc`, les images posées sur un tableau pendant la démo, de même.
var LISTES_DES_COPIES_DU_DEMO = ['demo_fichiersTravaux', 'demo_corbeilleFichiers', 'demo_annotationsTravaux', 'demo_fichiersModelisation', 'demo_imagesTableauBlanc'];

/** Les listes qui désignent des fichiers, du démo et des trimestres réels (motif du codex). */
function _estListeDeFichiers(c) {
    return c.indexOf('fichiersTravaux') !== -1
        || /^(?:(?:[aeh]\d{4}|demo)_)?(?:corbeilleFichiers|fichiersModelisation|imagesTableauBlanc|annotationsTravaux)$/.test(c)
        // Lot C2 : la bibliothèque de tableaux désigne des fichiers RÉELS. Un modèle utilisé en démo partage les siens
        // avec `demo_imagesTableauBlanc` : sans cette liste, « Retirer les productions importées » les retirerait du magasin.
        || c === 'imagesTableauxBibliotheque';
}

/**
 * La passe à blanc : ce que le retrait emporterait, sans rien écrire.
 * @returns {Promise<{ids: Object<string, boolean>, copies: number}>} `ids` : les fichiers du
 *   démo seulement ; `copies` : le N du bouton (copies et corbeille du démo, sans les annotations)
 */
async function planDuRetraitDesCopiesDuDemo() {
    var donnees = {};
    var cles = await db.keys();
    for (var i = 0; i < cles.length; i++) {
        if (_estListeDeFichiers(cles[i])) donnees[cles[i]] = await db.get(cles[i], null);
    }
    var ids = window.Codex.partDuDemo(donnees).ids;
    var copies = {};
    ['demo_fichiersTravaux', 'demo_corbeilleFichiers'].forEach(function(c) {
        (Array.isArray(donnees[c]) ? donnees[c] : []).forEach(function(f) {
            if (f && ids[f.id]) copies[f.id] = true;
        });
    });
    return { ids: ids, copies: Object.keys(copies).length };
}

/** Le retrait, sans confirmation. Ne fait rien hors démo ni pendant un import. */
async function retirerCopiesDuDemo() {
    if (!_enDemo() || _importEnCours()) return null;
    var plan = await planDuRetraitDesCopiesDuDemo();
    var ids = Object.keys(plan.ids);
    for (var i = 0; i < ids.length; i++) {
        await window.travauxStockage.supprimerBlob(ids[i]);   // en démo : IndexedDB seulement (T4)
        await window.travauxStockage.supprimerThumbnail(ids[i]);
        db.removeSync('thumbnail_' + ids[i]);
    }
    LISTES_DES_COPIES_DU_DEMO.forEach(function(c) {
        var liste = db.getSync(c, null);
        if (!Array.isArray(liste)) return;
        var champ = c === 'demo_annotationsTravaux' ? 'fichierId' : 'id';
        var reste = liste.filter(function(e) { return !(e && plan.ids[e[champ]]); });
        if (reste.length !== liste.length) db.setSync(c, reste);
    });
    return { copies: plan.copies, fichiers: ids.length };
}

/** Les mots du bouton et de la confirmation, validés par Grégoire (7 oct.), accordés à N. */
function _motsDuRetrait(n) {
    var un = n === 1;
    return {
        bouton: (un ? 'Retirer la production importée' : 'Retirer les productions importées') + ' (' + n + ')',
        question: (un ? 'Retirer la production importée dans la démo ? ' : 'Retirer les ' + n + ' productions importées dans la démo ? ')
            + 'Les productions de tes vrais groupes et tes données ne sont pas touchées. '
            + (un ? 'Pour la retrouver, il faudra l\'importer de nouveau.' : 'Pour les retrouver, il faudra les importer de nouveau.')
    };
}

var _compteEnCours = 0;

/** Montre ou cache le bouton du bandeau, et y met le compte. */
async function majBoutonRetirerCopiesDemo() {
    var bouton = document.getElementById('bandeau-demo-retirer-copies');
    if (!bouton) return;
    var tour = ++_compteEnCours;
    var n = 0;
    if (_enDemo() && !_importEnCours() && window.Codex) {
        n = (await planDuRetraitDesCopiesDuDemo()).copies;
    }
    if (tour !== _compteEnCours) return;   // un compte plus récent est parti
    if (n > 0) bouton.textContent = _motsDuRetrait(n).bouton;
    if (typeof toggleDisplay === 'function') toggleDisplay(bouton, n > 0);
    else bouton.classList.toggle('u-hide', n === 0);
}

/** Le bouton du bandeau : compte frais, confirmation, retrait. */
async function actionRetirerCopiesDuDemo() {
    if (!_enDemo() || _importEnCours()) return;
    var n = (await planDuRetraitDesCopiesDuDemo()).copies;
    if (n > 0) {
        var accepte = await window.uiDialogues.confirmerAction({
            titre: 'Retirer les productions importées',
            message: _motsDuRetrait(n).question,
            texteAnnuler: 'Annuler',
            texteConfirmer: 'Retirer',
            variante: 'danger'   // « Annuler » a le focus ; Entrée le suit
        });
        if (accepte === true) {
            await retirerCopiesDuDemo();
            if (window.travauxUI && typeof window.travauxUI.rafraichirUI === 'function') window.travauxUI.rafraichirUI();
        }
    }
    await majBoutonRetirerCopiesDemo();
}

// ============================================
// Les trois groupes à comparer (#1425, dépistage, lot 6)
// ============================================

/** D1, D2 de la consigne du 30 déc. 2026. */
var MOTS_TROIS_GROUPES = {
    ajouter: 'Ajouter les trois groupes à comparer',
    retirer: 'Retirer les trois groupes',
    ajoutes: 'Trois groupes, les mêmes élèves, trois façons de noter.'
};

function majBoutonTroisGroupes() {
    var bouton = document.getElementById('bandeau-demo-trois-groupes');
    if (bouton) bouton.textContent = window.lesTroisGroupesSontLa() ? MOTS_TROIS_GROUPES.retirer : MOTS_TROIS_GROUPES.ajouter;
}

/** Le bouton du bandeau. L'ajout laisse la personne où elle est ; le retrait la ramène au premier groupe si elle est dans l'un des trois. */
async function basculerLesTroisGroupes() {
    if (!_enDemo()) return;
    if (window.lesTroisGroupesSontLa()) {
        var actif = db.getSync('groupeCoursActif', null);
        if (actif && window.COURS_DES_TROIS_GROUPES.indexOf(actif.coursId) !== -1) await window.changerGroupeCoursActifV2('GC_DEMO');
        await window.retirerLesTroisGroupes();
    } else if (await window.ajouterLesTroisGroupes()) {
        window.notifications.succes(MOTS_TROIS_GROUPES.ajoutes);
    }
    await window.peuplerDropdownGroupeCoursActif();
    majBoutonTroisGroupes();
}

// ============================================
// Une bascule à la fois (lot « deux temps », 12 nov. 2026)
// ============================================

/*
 * L'entrée attend ses dérivées (la reconstruction des captures écrit séance par séance, sous la clé
 * du contexte du moment). Mesuré le 12 nov. : une sortie demandée PENDANT l'entrée laissait la fin de
 * cette reconstruction écrire des séances de la démo sous la clé du trimestre réel
 * (`a2026_snapshots_…`). L'entrée et la sortie passent donc l'une après l'autre : la seconde attend
 * que la première ait fini.
 */
var _basculeEnCours = Promise.resolve();

function _enFile(bascule) {
    var suivante = _basculeEnCours.then(bascule, bascule);
    _basculeEnCours = suivante.catch(function() { /* l'échec est déjà dit par la bascule */ });
    return suivante;
}

/** L'entrée et la sortie telles que le reste de l'application les appelle (`window.activerModeDemo`, …). */
function entrerDansLaDemo() { return _enFile(activerModeDemo); }

function sortirDeLaDemo() { return _enFile(desactiverModeDemo); }

// ============================================
// « Remettre la démo à neuf » (panneau Assistance, décision de Grégoire du 12 nov. 2026, 8 h 15)
// ============================================

/**
 * La démo revient telle que le pack la donne. Sans confirmation : le panneau la demande.
 * Seules les clés `demo_*` sont effacées puis réécrites (`reinstallerDemoDuPack`,
 * js/demo-namespace.js) ; les copies importées dans la démo partent par le retrait de T3
 * (fichiers et vignettes compris), qui ne travaille que la démo ouverte. La démo ouverte se
 * referme d'abord (ce qu'elle a posé dans les globaux en sort), et se rouvre ensuite.
 * @returns {Promise<boolean>} true si la démo a été remise à neuf
 */
async function remettreDemoANeuf() {
    if (_importEnCours()) {
        if (window.notifications && typeof window.notifications.warning === 'function') {
            window.notifications.warning('Import en cours', 'Attends la fin de l\'import des productions avant de remettre la démo à neuf.');
        }
        return false;
    }
    if (window.ParcoursMoteur && window.ParcoursMoteur.actif()) window.ParcoursMoteur.fermer();
    var etaitEnDemo = _enDemo();
    var aDesCopies = window.Codex ? Object.keys((await planDuRetraitDesCopiesDuDemo()).ids).length > 0 : false;
    if (!etaitEnDemo && aDesCopies) await entrerDansLaDemo();
    if (_enDemo()) {
        if (aDesCopies) await retirerCopiesDuDemo();
        await sortirDeLaDemo();
    }
    if (_enDemo()) return false;
    var fait = await window.reinstallerDemoDuPack();
    if (etaitEnDemo) await entrerDansLaDemo();
    return fait;
}

function _enDemo() {
    return typeof window.estEnModeDemo === 'function' && window.estEnModeDemo();
}

function _importEnCours() {
    return !!(window.travauxImport && window.travauxImport.importEnCours);
}

// ============================================
// Exports
// ============================================

window.activerModeDemo = entrerDansLaDemo;      // une bascule à la fois (lot « deux temps »)
window.desactiverModeDemo = sortirDeLaDemo;
window.actionLesTroisGroupes = function() { return _enFile(basculerLesTroisGroupes); };   // #1425, le bouton du bandeau
window.importEmpecheLaBascule = importEmpecheLaBascule;   // T7
window.majBoutonRetirerCopiesDemo = majBoutonRetirerCopiesDemo;   // T3
window.actionRetirerCopiesDuDemo = actionRetirerCopiesDuDemo;     // T3, le bouton du bandeau
window.planDuRetraitDesCopiesDuDemo = planDuRetraitDesCopiesDuDemo;
window.retirerCopiesDuDemo = retirerCopiesDuDemo;
window.remettreDemoANeuf = remettreDemoANeuf;   // lot « deux temps »
window.afficherBandeauDemo = afficherBandeauDemo;
window.initialiserBandeauDemoSiActif = initialiserBandeauDemoSiActif;
window.migrerResidusPhase5 = migrerResidusPhase5;
// #358 (G3) : exposé pour la sentinelle — preuve comportementale que le nettoyage
// démo ne touche PAS aux modèles namespacés (demo_grillesTemplates est permanent).
window.retirerItemsDemoDesGlobaux = retirerItemsDemoDesGlobaux;

})();
