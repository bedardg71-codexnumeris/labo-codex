/**
 * partage-section.js — Lot P4 : section « Partagés » dans les bibliothèques
 *
 * Chantier #329 Voûte Phase 1, lot P4 (avancé avant le jalon pilote,
 * décision Grégoire 10 juin 2026 — sans elle, un .lcz importé n'est
 * utilisable nulle part dans l'app).
 * Plan canonique : `plans de travail/PLAN-VOUTE-PHASES-1-8.md`.
 *
 * Rôle : chaque modale de bibliothèque affiche une 3e section « Partagés
 * par des collègues » listant les items des clés `partage_*` (importés par
 * js/partage-import.js). Ces items sont NON MODIFIABLES : on ne les édite
 * pas, on les « Duplique vers ce trimestre », ce qui crée une copie
 * MODIFIABLE dans les collections de l'utilisateur. L'interdiction de
 * référencer un item partagé dans un assemblage est garantie PAR
 * CONSTRUCTION : les items partagés n'entrent jamais dans les collections
 * que lisent les sélecteurs.
 *
 * Non modifiable ne veut pas dire subi : le menu ⋮ de chaque carte porte
 * « Exporter pour partager » et « Supprimer » (25 août 2026, demande de
 * Grégoire puis décision 3.2 de la porte #490 — voir les blocs dédiés plus
 * bas). Le ré-export transmet l'attribution d'origine avec le fichier.
 *
 * DUPLICATION AVEC DÉPENDANCES (cohérent avec le modèle d'export) :
 *  - grille      → copie + SES cartouches partagées (grilleId remappé,
 *                  écrites dans `cartouches_{nouvelId}`) + l'échelle de ses
 *                  descripteurs, sauf si le trimestre l'a déjà (#1090)
 *  - cartouche   → duplique SA grille parente entière (une cartouche sans
 *                  sa grille est inutilisable — ancrage cartouches_{grilleId})
 *  - production  → copie + sa grille partagée (et les cartouches de
 *                  celle-ci) si grilleId pointe un item partagé
 *  - echelle, pratique → copie directe
 *
 * CONVENTIONS DE COPIE (mêmes que les `dupliquer*Bibliotheque` existants) :
 * id neuf via genererIdUnique, auteur = window.BibliothequeUI.obtenirAuteurActif(),
 * dansBibliotheque: true, metadata_cc retiré ; `inspireDe` posé à l'import
 * (auteur d'origine + idOriginal, D7) est CONSERVÉ — c'est la trace CC.
 * Les collections `partage_*` ne sont JAMAIS modifiées par la duplication.
 *
 * SÉCURITÉ : les noms viennent de packages importés (déjà sanitisés par
 * validerPackage niveau 5) — ré-échappés ici par défense en profondeur
 * avant insertion dans le HTML des cartes.
 *
 * Tests : tests/unit/partage-section-P4.test.js (duplication par type,
 * dépendances, invariant « la duplication n'écrit pas dans partage_* »,
 * suppression et sa cascade, chaîne d'attribution du ré-export) + flux
 * Playwright dans tests/integration/partage-import-rendu.spec.js.
 */
(function () {
    'use strict';

    var partageSection = {};

    var CLES_STOCKAGE = {
        grille: 'partage_grilles',
        echelle: 'partage_echelles',
        cartouche: 'partage_cartouches',
        production: 'partage_productions',
        pratique: 'partage_pratiques'
    };

    var PREFIXES_ID = {
        grille: 'GRILLE_',
        echelle: 'ECH_',
        cartouche: 'CART_',
        production: 'PROD_',
        pratique: 'pratique_'
    };

    // Modale à rafraîchir après duplication, par type.
    var FONCTIONS_MODALE = {
        grille: 'afficherBibliothequeGrilles',
        echelle: 'afficherBibliothequeEchelles',
        cartouche: 'afficherBibliothequeCartouches',
        production: 'afficherBibliothequeProductions',
        pratique: 'afficherBibliothequePratiques'
    };

    var IDS_MODALE = {
        grille: 'modalBibliothequeGrilles',
        echelle: 'modalBibliothequeEchelles',
        cartouche: 'modalBibliothequeCartouches',
        production: 'modalBibliothequeProductions',
        pratique: 'modalBibliothequePratiques'
    };

    // Le menu déroulant de l'écran, derrière la fenêtre : la copie entre dans le trimestre, donc
    // dans ce menu (retour de Grégoire, 21 déc. 2026 : il fallait quitter l'onglet pour l'y trouver).
    var FONCTIONS_MENU = {
        grille: 'afficherListeGrilles',
        echelle: 'afficherListeEchelles',
        cartouche: 'afficherBanqueCartouches',
        production: 'afficherListeProductions',
        pratique: 'afficherListePratiquesMateriel'
    };

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    function lire(cle) {
        if (typeof db === 'undefined' || !db.getSync) return [];
        var v = db.getSync(cle, []);
        return Array.isArray(v) ? v : [];
    }

    function ecrire(cle, valeur) {
        db.setSync(cle, valeur);
        if (window.annoncerEcritureUsager) window.annoncerEcritureUsager(cle);   // lot F : geste hors témoin (ecrire)
    }

    function nomDe(item) {
        return String(item.nom || item.titre || '(sans nom)');
    }

    function auteurDe(item) {
        return (item.inspireDe && item.inspireDe.auteur) ? String(item.inspireDe.auteur) : 'auteur inconnu';
    }

    /**
     * Copie « propre » d'un item partagé vers les documents de l'utilisateur :
     * id neuf, auteur actif, visible en sidebar, metadata_cc retiré,
     * inspireDe (trace de provenance posée à l'import, D7) conservé.
     */
    function copiePropre(item, type) {
        var copie = JSON.parse(JSON.stringify(item));
        copie.id = genererIdUnique(PREFIXES_ID[type]);
        copie.auteur = (window.BibliothequeUI && window.BibliothequeUI.obtenirAuteurActif)
            ? window.BibliothequeUI.obtenirAuteurActif() : (typeof AUTEUR_SANS_PROFIL === 'string' ? AUTEUR_SANS_PROFIL : 'Inconnu');
        copie.dansBibliotheque = true;
        copie.isDemo = false;
        copie.dateCreation = new Date().toISOString();
        copie.dateModification = copie.dateCreation;
        delete copie.metadata_cc;
        delete copie.dateAjoutBiblio;
        return copie;
    }

    function cleProductions() {
        if (typeof getCleProductions === 'function') return getCleProductions();
        return window.cle('productions');
    }

    function ajouterACollection(cle, item) {
        var collection = lire(cle);
        collection.push(item);
        ecrire(cle, collection);
    }

    // ------------------------------------------------------------------
    // Duplication (storage pur — testé en Vitest)
    // ------------------------------------------------------------------

    /**
     * Lecteur des cartouches SOURCE pour la Voûte : collection PLATE
     * partage_cartouches filtrée par grilleId. Lecteur par défaut de
     * dupliquerGrillePartagee.
     */
    function lireCartouchesPartageDe(grille) {
        return lire(CLES_STOCKAGE.cartouche).filter(function (c) {
            return c.grilleId === grille.id;
        });
    }

    /** Lecteur des échelles SOURCE pour la Voûte : la collection plate partage_echelles. */
    function lireEchellePartageeParId(id) {
        return lire(CLES_STOCKAGE.echelle).find(function (e) { return e && e.id === id; }) || null;
    }

    /**
     * #656 (11 oct. 2026) — L'ÉCHELLE D'UNE CARTOUCHE COPIÉE SE RATTACHE COMME À L'IMPORT.
     *
     * Le cadrage des briques C-D (§2.4) reportait « D-C4 » au pas 4 : une cartouche copiée
     * gardait l'`echelleId` de sa source. Le pas 4 est passé à côté, et le report n'a jamais
     * été statué. L'import, lui, rattache depuis le lot 3 du 10 oct. (#952) : une échelle de
     * MÊME NOM et aux MÊMES CODES de niveaux est tenue pour déjà là, et ce qui la désignait la
     * suit. La copie applique la même règle, sur l'échelle telle qu'elle est dans la source :
     *   1. l'id existe dans le trimestre actif → gardé ;
     *   2. sinon, une échelle locale de même nom aux mêmes codes → son id ;
     *   3. sinon → gardé tel quel (il se résout encore par le pool inter-trimestre).
     * Rien n'est copié ni écrit ici : on choisit seulement l'id posé sur la copie.
     *
     * @param {string} echelleId - l'échelle désignée par l'objet copié
     * @param {Function} [lireEchelleSource] - (id) => l'échelle dans la source, ou null
     * @returns {string} l'id à poser sur la copie
     */
    function rattacherEchelle(echelleId, lireEchelleSource) {
        if (!echelleId) return echelleId;
        var locales = lire(window.cle('echellesTemplates'));
        if (locales.some(function (e) { return e && e.id === echelleId; })) return echelleId;
        var source = (typeof lireEchelleSource === 'function') ? lireEchelleSource(echelleId) : null;
        if (source && source.nom && typeof memesIdentifiantsElements === 'function') {
            var memeNom = locales.find(function (e) { return e && e.nom === source.nom; });
            if (memeNom && memeNom.id && memesIdentifiantsElements(source, memeNom, 'niveaux', 'code')) {
                return memeNom.id;
            }
        }
        return echelleId;
    }

    /**
     * #1090 (27 nov. 2026) — L'ÉCHELLE DES DESCRIPTEURS D'UNE GRILLE PARTAGÉE ENTRE DANS LE TRIMESTRE.
     *
     * Un paquet de grille emporte désormais l'échelle que nomment ses descripteurs
     * (`partage-format.js`) ; l'import la range dans `partage_echelles` et y rebranche la grille. Pour
     * la copie dans les documents, chaque échelle nommée est cherchée dans le trimestre actif — là où
     * `rendreDescripteursNiveaux` (grilles.js) la lit :
     *   1. l'id y est déjà → rien ;
     *   2. l'échelle source est introuvable (fichier d'avant ce lot) → rien : la copie garde l'id, comme avant ;
     *   3. une échelle locale de même identité (`memeIdentite`, identite-item.js : id, `idOriginal`,
     *      `inspireDe.idOriginal`, `inspireDe.sourceId`) → la copie la désigne, aucune échelle n'est écrite ;
     *   4. sinon → l'échelle est copiée comme par « Dupliquer » sur une échelle partagée (`copiePropre`).
     * Le nom ne suffit pas (#450 : deux échelles homonymes peuvent être toutes deux en usage) : une échelle
     * de même nom et d'une autre lignée reste distincte, et la copie s'ajoute à côté.
     * Écrit seulement dans `cle('echellesTemplates')`, par ajout (aucun remplacement) ; `partage_*` n'est
     * jamais touché.
     *
     * @param {Object} grilleSource
     * @param {Function} lireEchelleSource - (id) => échelle dans la source, ou null
     * @returns {Object<string, string>} id source → id posé, pour les seules échelles qui changent d'id
     */
    function rapporterEchellesDeGrille(grilleSource, lireEchelleSource) {
        var ids = (window.partageFormat && typeof window.partageFormat.echellesDesDescripteurs === 'function')
            ? window.partageFormat.echellesDesDescripteurs(grilleSource) : [];
        return rapporterEchelles(ids, lireEchelleSource);
    }

    /** Les quatre cas de `rapporterEchellesDeGrille`, pour une liste d'ids d'échelles de la source. */
    function rapporterEchelles(ids, lireEchelleSource) {
        var table = {};
        ids.forEach(function (id) {
            var locales = lire(window.cle('echellesTemplates'));
            if (locales.some(function (e) { return e && e.id === id; })) return;
            var source = lireEchelleSource(id);
            if (!source) return;
            var enPlace = (typeof window.memeIdentite === 'function')
                ? locales.find(function (e) { return e && e.id && window.memeIdentite(e, source); }) : null;
            if (enPlace) {
                table[id] = enPlace.id;
                return;
            }
            var copie = copiePropre(source, 'echelle');
            ajouterACollection(window.cle('echellesTemplates'), copie);
            table[id] = copie.id;
        });
        return table;
    }

    /**
     * Duplique une grille (d'une SOURCE quelconque) + ses cartouches liées vers
     * les documents de l'utilisateur. Retourne { grille, nbCartouches }.
     *
     * Brique C (namespacing) : la lecture des cartouches liées est INJECTÉE via
     * lireCartouchesDe(grille), pour que la même mécanique serve deux sources aux
     * stockages différents — la Voûte (collection plate partage_cartouches, lecteur
     * par défaut) et un import inter-trimestre (cartouches par CLÉ cartouches_{grilleId},
     * lues via cleSource au pas 4). La source n'est JAMAIS mutée (copiePropre fait une
     * copie profonde). La destination = les collections du trimestre actif via cle()
     * (#358 Option A, Brique D : `cle('grillesTemplates')` = `<trim>_grillesTemplates`).
     * Les cartouches restent ancrées par `cartouches_{nouvelId}` (clé neuve, non
     * namespacée par modèle — hors périmètre #358).
     *
     * #656 : l'`echelleId` de chaque cartouche copiée est rattaché par `rattacherEchelle`
     * (D-C4, jamais statué, l'est ici). Celui de la grille ne bouge pas : l'import ne le
     * rebranche pas non plus.
     *
     * #1090 (27 nov. 2026, décision de Grégoire) : avec `options.emporterEchelles`, l'échelle que
     * nomment les descripteurs de la grille la suit (`rapporterEchellesDeGrille`), et la copie la
     * désigne. Seuls les trois appels du partage, plus bas, le demandent : la copie d'une grille
     * depuis un autre trimestre (`copierGrilleDepuisTrimestre`, `copierCartoucheDepuisTrimestre`)
     * passe aussi par ici, et elle reste telle qu'avant ce lot.
     *
     * @param {Object} grilleSource - grille à copier (objet déjà résolu par le caller)
     * @param {Function} [lireCartouchesDe] - (grille) => Array des cartouches liées ;
     *                   défaut = lecteur Voûte (collection plate)
     * @param {Function} [lireEchelleSource] - (id) => échelle dans la source ;
     *                   défaut = lecteur Voûte (partage_echelles)
     * @param {{emporterEchelles?: boolean}} [options]
     */
    function dupliquerGrillePartagee(grilleSource, lireCartouchesDe, lireEchelleSource, options) {
        var lireEchelle = (typeof lireEchelleSource === 'function') ? lireEchelleSource : lireEchellePartageeParId;
        var copie = copiePropre(grilleSource, 'grille');
        var tableEchelles = (options && options.emporterEchelles) ? rapporterEchellesDeGrille(grilleSource, lireEchelle) : {};
        // La règle commune des imports (#627, import-export.js) : les descripteurs suivent la table.
        if (typeof window.rebrancherReferences === 'function') {
            window.rebrancherReferences(copie, 'grille', { echelles: tableEchelles });
        }
        ajouterACollection(window.cle('grillesTemplates'), copie);

        var lecteur = (typeof lireCartouchesDe === 'function') ? lireCartouchesDe : lireCartouchesPartageDe;
        var cartouchesLiees = lecteur(grilleSource) || [];
        var tableCartouches = {};   // #329 : id source → id de la copie, pour qui désignait une cartouche
        if (cartouchesLiees.length) {
            var copies = cartouchesLiees.map(function (c) {
                var cc = copiePropre(c, 'cartouche');
                tableCartouches[c.id] = cc.id;
                cc.grilleId = copie.id;
                // #1090 : rien à suivre ici — une cartouche partagée arrive sans `echelleId` (le schéma de
                // partage ne le déclare pas) ; celle d'un autre trimestre ne reçoit pas de table d'échelles.
                if (cc.echelleId) cc.echelleId = rattacherEchelle(cc.echelleId, lireEchelle);
                return cc;
            });
            // Clé neuve (ancrage de la grille copiée) — rien d'existant à préserver.
            ecrire(window.cle('cartouches_' + copie.id), copies);
        }
        return { grille: copie, nbCartouches: cartouchesLiees.length, tableCartouches: tableCartouches, tableEchelles: tableEchelles };
    }

    /**
     * Duplique un item partagé vers les documents de l'utilisateur, avec
     * ses dépendances. Retourne { libelle, idNouveau } ou null si impossible
     * (item introuvable, cartouche orpheline).
     */
    // #1090 : la copie d'un partagé emporte l'échelle des descripteurs (voir `rapporterEchellesDeGrille`).
    var AVEC_ECHELLES = { emporterEchelles: true };

    /**
     * #329 (Grégoire, 1er janv. 2027) — la copie d'une production partagée garde l'échelle et la cartouche
     * choisies. La cartouche suit la copie faite avec la grille ; l'échelle, celle déjà rapportée avec la grille,
     * sinon elle est rapportée ici par la même règle (#1090 : déjà là, de même identité, ou copiée).
     * Un choix qui désigne encore le namespace partagé après cela est retiré : une copie de l'utilisateur ne
     * pointe JAMAIS vers `partage_*` (même règle que `grilleId`, plus bas).
     */
    function suivreChoixDeLaProduction(copieP, tables) {
        var echelles = Object.assign({}, tables.echelles);
        if (copieP.echelleId && !Object.prototype.hasOwnProperty.call(echelles, copieP.echelleId)) {
            Object.assign(echelles, rapporterEchelles([copieP.echelleId], lireEchellePartageeParId));
        }
        if (typeof window.rebrancherReferences === 'function') {
            window.rebrancherReferences(copieP, 'production', { echelles: echelles, cartouches: tables.cartouches });
        }
        ['echelleId', 'cartoucheId'].forEach(function (champ) {
            if (typeof copieP[champ] === 'string' && copieP[champ].indexOf('PARTAGE_') === 0) delete copieP[champ];
        });
    }

    partageSection.dupliquerVersMesDocuments = function (type, id) {
        var item = null;
        lire(CLES_STOCKAGE[type] || '').forEach(function (i) {
            if (i.id === id) item = i;
        });
        if (!item) {
            console.error('[partage-section] Item partagé introuvable :', type, id);
            return null;
        }

        if (type === 'grille') {
            var resG = dupliquerGrillePartagee(item, lireCartouchesPartageDe, null, AVEC_ECHELLES);
            return {
                idNouveau: resG.grille.id,
                libelle: 'Grille « ' + nomDe(item) + ' » copiée dans ce trimestre'
                    + (resG.nbCartouches ? ' (avec ' + resG.nbCartouches + ' cartouche' + (resG.nbCartouches > 1 ? 's' : '') + ')' : '')
            };
        }

        if (type === 'cartouche') {
            // Une cartouche est inutilisable sans sa grille (ancrage
            // cartouches_{grilleId}) : on duplique la grille parente entière.
            var parent = null;
            lire(CLES_STOCKAGE.grille).forEach(function (g) {
                if (g.id === item.grilleId) parent = g;
            });
            if (!parent) {
                alert('Cette cartouche est liée à une grille qui n\'est plus dans tes partagés — impossible de la dupliquer seule.');
                return null;
            }
            var resC = dupliquerGrillePartagee(parent, lireCartouchesPartageDe, null, AVEC_ECHELLES);
            return {
                idNouveau: resC.grille.id,
                libelle: 'Grille « ' + nomDe(parent) + ' » copiée avec ses ' + resC.nbCartouches
                    + ' cartouche' + (resC.nbCartouches > 1 ? 's' : '')
            };
        }

        if (type === 'production') {
            var copieP = copiePropre(item, 'production');
            var complement = '';
            var tables = { echelles: {}, cartouches: {} };
            if (copieP.grilleId) {
                var grilleLiee = null;
                lire(CLES_STOCKAGE.grille).forEach(function (g) {
                    if (g.id === copieP.grilleId) grilleLiee = g;
                });
                if (grilleLiee) {
                    var resPG = dupliquerGrillePartagee(grilleLiee, lireCartouchesPartageDe, null, AVEC_ECHELLES);
                    copieP.grilleId = resPG.grille.id;
                    tables = { echelles: resPG.tableEchelles, cartouches: resPG.tableCartouches };
                    complement = ' (avec sa grille' + (resPG.nbCartouches ? ' et ' + resPG.nbCartouches + ' cartouche' + (resPG.nbCartouches > 1 ? 's' : '') : '') + ')';
                } else if (copieP.grilleId.indexOf('PARTAGE_') === 0) {
                    // Référence partagée introuvable : ne JAMAIS laisser une
                    // copie utilisateur pointer vers le namespace partage_*.
                    console.warn('[partage-section] Grille partagée introuvable pour la production', id, '— référence vidée');
                    copieP.grilleId = '';
                    complement = ' (sa grille n\'était plus disponible : à réassocier)';
                }
            }
            suivreChoixDeLaProduction(copieP, tables);
            ajouterACollection(cleProductions(), copieP);
            return {
                idNouveau: copieP.id,
                libelle: 'Production « ' + nomDe(item) + ' » copiée dans ce trimestre' + complement
            };
        }

        if (type === 'echelle') {
            var copieE = copiePropre(item, 'echelle');
            ajouterACollection(window.cle('echellesTemplates'), copieE);
            return { idNouveau: copieE.id, libelle: 'Échelle « ' + nomDe(item) + ' » copiée dans ce trimestre' };
        }

        if (type === 'pratique') {
            var copiePr = copiePropre(item, 'pratique');
            ajouterACollection(window.cle('pratiquesConfigurables'), copiePr);
            return { idNouveau: copiePr.id, libelle: 'Pratique « ' + nomDe(item) + ' » copiée dans ce trimestre' };
        }

        console.error('[partage-section] Type inconnu :', type);
        return null;
    };

    // ------------------------------------------------------------------
    // Suppression d'un item partagé (Grégoire, 25 août 2026)
    //
    // « Je voudrais pouvoir supprimer les cartouches partagées. Il n'y a pas
    // de menu pour le faire, comme dans les autres cartes. » La section
    // « Partagés » n'offrait QUE « Dupliquer » : un package importé une fois
    // ne pouvait plus être défait item par item — seulement en bloc, depuis
    // Réglages › Données, et à condition de savoir que cette carte existe.
    //
    // Ce qui est supprimé : la COPIE importée, dans les collections
    // `partage_*`. Jamais les documents de l'utilisateur, jamais ce qu'il a
    // déjà dupliqué, jamais le fichier .lcz d'origine — un réimport le
    // ramène tel quel.
    // ------------------------------------------------------------------

    function trouverPartage(type, id) {
        var trouve = null;
        lire(CLES_STOCKAGE[type] || '').forEach(function (i) {
            if (i.id === id) trouve = i;
        });
        return trouve;
    }

    /**
     * Ce qu'une suppression emporte, SANS RIEN ÉCRIRE — de quoi nommer les
     * conséquences dans la confirmation avant de les produire.
     *
     * Seule la grille a des dépendants dans le namespace partagé :
     *  - ses cartouches partagées, qui partent AVEC elle. Une cartouche
     *    partagée sans sa grille est une carte morte : `dupliquer` refuse
     *    (« liée à une grille qui n'est plus dans tes partagés »). La laisser
     *    derrière, ce serait laisser à l'écran un bouton qui échoue.
     *  - ses productions partagées, qui SURVIVENT : leur duplication sait
     *    déjà vider une référence de grille absente et le dire (« à
     *    réassocier »). On les nomme, on ne les détruit pas.
     *
     * ⚠ Divergence assumée avec la garde des grilles de l'utilisateur (1.95.4,
     * qui REFUSE de supprimer une grille portant des cartouches) : là-bas
     * l'objet détruit est du travail écrit par Grégoire, irrécupérable. Ici
     * tout est une copie réimportable depuis le .lcz — le coût d'une erreur
     * n'est pas le même, et un refus obligerait à supprimer 20 cartouches à
     * la main avant d'atteindre leur grille.
     *
     * @returns {Object|null} { item, cartouches: [], productions: [] }
     */
    partageSection.consequencesSuppression = function (type, id) {
        var item = trouverPartage(type, id);
        if (!item) return null;

        var cartouches = [];
        var productions = [];
        if (type === 'grille') {
            cartouches = lire(CLES_STOCKAGE.cartouche).filter(function (c) {
                return c.grilleId === item.id;
            });
            productions = lire(CLES_STOCKAGE.production).filter(function (p) {
                return p.grilleId === item.id;
            });
        }
        return { item: item, cartouches: cartouches, productions: productions };
    };

    /**
     * Retire un item partagé (et, pour une grille, ses cartouches partagées)
     * des collections `partage_*`, puis met le registre des packages importés
     * à jour pour qu'il n'annonce plus ce qui n'est plus là.
     *
     * @returns {Object|null} { nom, supprimes: {type: [ids]}, nbCartouches }
     */
    partageSection.supprimerDuPartage = function (type, id) {
        var conseq = partageSection.consequencesSuppression(type, id);
        if (!conseq) {
            console.error('[partage-section] Item partagé introuvable :', type, id);
            return null;
        }

        var supprimes = {};

        var idsCartouches = conseq.cartouches.map(function (c) { return c.id; });
        if (idsCartouches.length) {
            ecrire(CLES_STOCKAGE.cartouche, lire(CLES_STOCKAGE.cartouche).filter(function (c) {
                return idsCartouches.indexOf(c.id) === -1;
            }));
            supprimes.cartouche = idsCartouches;
        }

        ecrire(CLES_STOCKAGE[type], lire(CLES_STOCKAGE[type]).filter(function (i) {
            return i.id !== id;
        }));
        supprimes[type] = (supprimes[type] || []).concat([id]);

        if (window.partageImport && typeof window.partageImport.oublierEntites === 'function') {
            window.partageImport.oublierEntites(supprimes);
        }

        return { nom: nomDe(conseq.item), supprimes: supprimes, nbCartouches: idsCartouches.length };
    };

    /** Au plus 8 noms : une confirmation illisible n'est plus une confirmation. */
    function listerNoms(items) {
        var noms = items.slice(0, 8).map(function (i) { return '\u2022 ' + nomDe(i); });
        if (items.length > 8) noms.push('\u2022 … et ' + (items.length - 8) + ' autre'
            + (items.length - 8 > 1 ? 's' : ''));
        return noms.join('\n');
    }

    /** data-action="partageSection.supprimer" param=type param2=id */
    partageSection.supprimer = function (type, id) {
        var conseq = partageSection.consequencesSuppression(type, id);
        if (!conseq) return;

        var lignes = ['Supprimer « ' + nomDe(conseq.item) + ' » de tes partagés ?', ''];

        if (conseq.cartouches.length) {
            lignes.push('Ses ' + conseq.cartouches.length + ' cartouche'
                + (conseq.cartouches.length > 1 ? 's' : '') + ' partagée'
                + (conseq.cartouches.length > 1 ? 's partent' : ' part') + ' avec elle — '
                + 'sans sa grille, une cartouche partagée n\'est plus duplicable :');
            lignes.push(listerNoms(conseq.cartouches));
            lignes.push('');
        }
        if (conseq.productions.length) {
            lignes.push(conseq.productions.length + ' production'
                + (conseq.productions.length > 1 ? 's partagées perdront' : ' partagée perdra')
                + ' cette grille : il faudra lui en réassocier une à la duplication.');
            lignes.push('');
        }

        lignes.push('Seule la copie importée est retirée : tes propres documents, '
            + 'y compris ce que tu as déjà dupliqué, ne sont pas touchés. '
            + 'Tu pourras réimporter le fichier reçu.');

        if (!confirm(lignes.join('\n'))) return;

        var resultat = partageSection.supprimerDuPartage(type, id);
        if (!resultat) return;

        if (typeof notifications !== 'undefined' && notifications.succes) {
            notifications.succes('« ' + resultat.nom + ' » supprimé de tes partagés'
                + (resultat.nbCartouches
                    ? ' (avec ' + resultat.nbCartouches + ' cartouche'
                        + (resultat.nbCartouches > 1 ? 's' : '') + ')'
                    : ''));
        }

        rafraichirApres(type);
    };

    function rafraichirFenetre(type) {
        var fn = window[FONCTIONS_MODALE[type]];
        if (typeof fn === 'function' && document.getElementById(IDS_MODALE[type])) {
            fn();
        }
    }

    /**
     * Redessine les bibliothèques ouvertes. Appelée par l'import (partage-import.js) : le paquet
     * peut être lu depuis n'importe laquelle, et porter d'autres types que le sien.
     */
    partageSection.rafraichirFenetresOuvertes = function () {
        Object.keys(FONCTIONS_MODALE).forEach(rafraichirFenetre);
    };

    /**
     * Rafraîchit ce que l'action vient de changer : la modale d'où elle part,
     * et — si la carte Réglages › Données est à l'écran — le tableau des
     * packages, dont la colonne « Contenu » vient de bouger.
     */
    function rafraichirApres(type) {
        rafraichirFenetre(type);
        if (window.partageImport && typeof window.partageImport.rafraichirSection === 'function') {
            window.partageImport.rafraichirSection();
        }
    }

    // ------------------------------------------------------------------
    // Ré-export d'un item partagé (Grégoire, décision 3.2 de la porte #490)
    //
    // « Faut-il aussi pouvoir "Exporter pour partager" un item partagé ? »
    // — « oui ». Trois obstacles MESURÉS au navigateur avant d'écrire, pas
    // supposés :
    //   1. `partageExport.resoudreEntite` ne balaie que les collections de
    //      l'utilisateur → l'export s'arrêtait sur « item introuvable » ;
    //   2. `rassemblerDependances` rendait 0 cartouche là où 2 étaient liées
    //      (les cartouches partagées vivent dans une collection PLATE, pas
    //      sous `cartouches_{grilleId}`) → un package parti AMPUTÉ, en
    //      silence. Le pire des trois ;
    //   3. la chaîne d'attribution sortait VIDE, avec le seul nom de qui
    //      exporte. Un item importé n'a pas de `metadata_cc` : sa provenance
    //      vit dans `inspireDe`. Ré-émettre le travail d'un collègue sans
    //      maillon serait une faute de licence, pas un détail.
    // ------------------------------------------------------------------

    /**
     * Lecteurs de dépendances pour le namespace partagé, à passer au format.
     * Même contrat que `partageFormat.LECTEURS_UTILISATEUR`, autre rangement.
     */
    function lecteursPartage() {
        return {
            cartouchesDeGrille: function (grilleId) {
                return lire(CLES_STOCKAGE.cartouche).filter(function (c) {
                    return c.grilleId === grilleId;
                });
            },
            grilleParId: function (grilleId) {
                var trouvee = null;
                lire(CLES_STOCKAGE.grille).forEach(function (g) {
                    if (g.id === grilleId) trouvee = g;
                });
                return trouvee;
            },
            // #1075, point 9 : l'échelle d'une pratique partagée, dans la même collection plate.
            echelleParId: lireEchellePartageeParId
        };
    }

    function normaliserAuteur(nom) {
        if (window.trustTofu && window.trustTofu.normaliserNomAuteur) {
            return window.trustTofu.normaliserNomAuteur(nom);
        }
        return String(nom || '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
    }

    /** Entrée du registre d'import qui contient cet id, ou null. */
    function importDOrigine(id) {
        if (!window.partageImport || typeof window.partageImport.listerImports !== 'function') return null;
        var trouve = null;
        window.partageImport.listerImports().forEach(function (entree) {
            var ids = entree.idsIntegres || {};
            Object.keys(ids).forEach(function (type) {
                if ((ids[type] || []).indexOf(id) !== -1) trouve = entree;
            });
        });
        return trouve;
    }

    /**
     * Chaîne d'attribution à ré-émettre pour un item partagé : la chaîne du
     * package REÇU (mémorisée au registre à l'import), plus un maillon pour
     * l'auteur d'origine si elle ne le nomme pas déjà.
     *
     * ⚠ Le maillon est OMIS quand l'auteur d'origine est celui qui exporte.
     * Le cas est le sien : ses partagés portent « par Grégoire Bédard » — ce
     * sont ses propres exports réimportés. Un maillon « Grégoire Bédard » sur
     * un package de Grégoire Bédard n'apprend rien au destinataire et
     * ressemble à une erreur, alors que le manifeste le nomme déjà comme
     * auteur. L'identité est comparée avec la MÊME normalisation que le TOFU,
     * pour ne pas inventer une seconde notion d'« même personne ».
     */
    partageSection.chaineAttributionPour = function (item, auteurExport) {
        var entree = importDOrigine(item.id);
        var chaine = (entree && Array.isArray(entree.chaineAttribution))
            ? JSON.parse(JSON.stringify(entree.chaineAttribution)) : [];

        var origine = (item.inspireDe && item.inspireDe.auteur) ? String(item.inspireDe.auteur) : '';
        if (!origine) return chaine;
        if (auteurExport && normaliserAuteur(origine) === normaliserAuteur(auteurExport)) return chaine;

        var dejaNomme = chaine.some(function (maillon) {
            return maillon && normaliserAuteur(maillon.auteur) === normaliserAuteur(origine);
        });
        if (dejaNomme) return chaine;

        chaine.push({
            niveau: chaine.length,
            auteur: origine,
            nomItem: String((item.inspireDe && item.inspireDe.nom) || nomDe(item))
        });
        return chaine;
    };

    /**
     * #840 — le code de la nature du contexte d'origine d'un item partagé, lu au registre d'import
     * (`natureContexte` de son package), ou null : package reçu avant ce lot, ou fichier qui ne la portait pas.
     * @returns {string|null}
     */
    partageSection.natureContextePour = function (item) {
        var entree = item ? importDOrigine(item.id) : null;
        return (entree && typeof entree.natureContexte === 'string') ? entree.natureContexte : null;
    };

    /** #840 — « par Auteur·e », suivi de « Provenance : … » quand le package d'origine la porte. */
    function ligneAuteurEtProvenance(item) {
        var provenance = (window.partageFormat && window.partageFormat.ligneProvenance)
            ? window.partageFormat.ligneProvenance(partageSection.natureContextePour(item)) : '';
        return 'par ' + auteurDe(item) + (provenance ? ' · ' + provenance : '');
    }

    /** data-action="partageSection.exporterPourPartager" param=type param2=id */
    partageSection.exporterPourPartager = function (type, id) {
        var item = trouverPartage(type, id);
        if (!item) {
            console.error('[partage-section] Item partagé introuvable :', type, id);
            return Promise.resolve(false);
        }
        if (!window.partageExport || typeof window.partageExport.exporterEntite !== 'function') {
            console.error('[partage-section] partageExport.exporterEntite indisponible');
            return Promise.resolve(false);
        }

        var auteurExport = (window.BibliothequeUI && window.BibliothequeUI.obtenirAuteurActif)
            ? window.BibliothequeUI.obtenirAuteurActif() : '';

        return window.partageExport.exporterEntite(item, type, {
            lecteurs: lecteursPartage(),
            chaineAttribution: partageSection.chaineAttributionPour(item, auteurExport),
            // #840 : la nature d'ORIGINE repart telle quelle ; `null` quand le document n'en portait pas
            // (jamais celle du contexte de qui retransmet).
            natureContexte: partageSection.natureContextePour(item)
        });
    };

    // ------------------------------------------------------------------
    // Handler data-action (bouton « Dupliquer » des cartes)
    // ------------------------------------------------------------------

    /** La copie est écrite : la fenêtre la montre dans « Dans ce trimestre », le menu de l'écran la propose. */
    function rafraichirApresCopie(type) {
        var menu = window[FONCTIONS_MENU[type]];
        if (typeof menu === 'function') menu();
        rafraichirApres(type);
    }

    /** data-action="partageSection.dupliquer" param=type param2=id */
    partageSection.dupliquer = function (type, id) {
        // Lot pratique-std-voyage (21 nov. 2026) : une pratique « Par standards » partagée DÉPOSE ses cibles et son
        // échelle dans le trimestre avant d'y être copiée (asynchrone : l'écriture passe par le propriétaire des cibles).
        var EC = window.EnsemblesCibles;
        var partagee = (type === 'pratique' && EC) ? trouverPartage(type, id) : null;
        if (partagee && EC.aEmporte(partagee)) {
            return partageSection.dupliquerPratiqueAvecCibles(partagee).then(function (resultat) {
                if (!resultat) return;
                if (typeof notifications !== 'undefined' && notifications.succes) notifications.succes(resultat.libelle);
                rafraichirApresCopie(type);
            });
        }
        var resultat = partageSection.dupliquerVersMesDocuments(type, id);
        if (!resultat) return;
        if (typeof notifications !== 'undefined' && notifications.succes) {
            notifications.succes(resultat.libelle);
        }
        // Une « Par standards » d'un partage d'avant le voyage des cibles : elle arrive sans elles, et ça se dit.
        if (partagee && EC.arriveSansCibles(partagee) && typeof notifications !== 'undefined' && notifications.info) {
            var avis = EC.avisSansCibles(nomDe(partagee));
            notifications.info(avis.titre, avis.detail);
        }
        rafraichirApresCopie(type);
    };

    /**
     * La copie d'une pratique « Par standards » partagée : ses cibles et son échelle sont déposées d'abord
     * (`EnsemblesCibles.deposer`), puis la pratique est écrite, sans bagage, en nommant l'ensemble recréé.
     * Dépôt refusé : rien n'est écrit (le témoin l'a dit). Retourne { libelle, idNouveau } ou null.
     */
    partageSection.dupliquerPratiqueAvecCibles = function (item) {
        var copie = copiePropre(item, 'pratique');
        return window.EnsemblesCibles.deposer(copie, { geste: 'Dupliquer' }).then(function (prete) {
            if (!prete) return null;
            ajouterACollection(window.cle('pratiquesConfigurables'), prete);
            return { idNouveau: prete.id, libelle: 'Pratique « ' + nomDe(item) + ' » copiée dans ce trimestre, avec ses cibles' };
        });
    };

    // ------------------------------------------------------------------
    // Rendu de la section « Partagés » (HTML pour creerModal)
    // ------------------------------------------------------------------

    function descriptionPour(type, item) {
        if (type === 'grille') {
            var nb = lire(CLES_STOCKAGE.cartouche).filter(function (c) {
                return c.grilleId === item.id;
            }).length;
            var nbCrit = (item.criteres || []).length;
            return nbCrit + ' critère' + (nbCrit > 1 ? 's' : '')
                + (nb ? ' · ' + nb + ' cartouche' + (nb > 1 ? 's' : '') + ' incluse' + (nb > 1 ? 's' : '') : '');
        }
        if (type === 'echelle') {
            var nbNiv = (item.niveaux || []).length;
            return nbNiv + ' niveau' + (nbNiv > 1 ? 'x' : '');
        }
        return String(item.description || item.contexte || item.objectif || '');
    }

    // #1156 (25 oct. 2026) — `genererSectionHTML` (la section en cartes de `creerModal`) est retirée :
    // les cinq fenêtres qui la lisaient (grilles, échelles, cartouches, productions, pratiques) sont en
    // deux colonnes et lisent `rangeesDeuxColonnes`.

    /**
     * #1154 — La même section, en DONNÉES pour la fenêtre en deux colonnes
     * (`BibliothequeUI.creerFenetreDeuxColonnes`, colonne « Dans ta bibliothèque ») :
     * mêmes mots, mêmes gestes que l'ancienne `genererSectionHTML` (retirée au lot 3, #1156).
     * Texte brut : la fenêtre échappe.
     * @returns {{titre: string, phrase: string, rangees: Array}|null}
     */
    partageSection.rangeesDeuxColonnes = function (type) {
        var items = lire(CLES_STOCKAGE[type] || '');
        if (!items.length) return null;
        return {
            titre: 'Partagés par des collègues',
            phrase: 'Importés par fichier .luciole, non modifiables ici. « Dupliquer » crée une copie ' +
                'modifiable dans ce trimestre — l\'attribution d\'origine est conservée. ' +
                'Le menu ⋮ retransmet un item à un collègue ou supprime la copie importée ; ' +
                'pour retirer un package entier : Réglages › Données.',
            rangees: items.map(function (item) {
                return {
                    id: item.id,
                    nom: window.BibliothequeUI.formaterTitre(nomDe(item)),
                    ligne: ligneAuteurEtProvenance(item),
                    apercu: { paragraphes: [descriptionPour(type, item)] },
                    passage: {
                        label: type === 'cartouche' ? 'Dupliquer avec sa grille' : 'Dupliquer vers ce trimestre',
                        action: 'partageSection.dupliquer',
                        param: type,
                        param2: item.id,
                        sens: null,
                        title: 'Créer une copie modifiable dans ce trimestre (l\'original partagé reste intact)'
                    },
                    menu: [{
                        label: 'Exporter pour partager',
                        action: 'partageSection.exporterPourPartager',
                        param: type,
                        param2: item.id,
                        title: 'Générer un fichier .luciole signé — l\'attribution d\'origine part avec lui'
                    }, {
                        label: 'Supprimer',
                        action: 'partageSection.supprimer',
                        param: type,
                        param2: item.id,
                        classe: 'btn-supprimer',
                        title: 'Supprimer cette copie importée (tes documents ne sont pas touchés)'
                    }]
                };
            })
        };
    };

    // Exposé pour réutilisation (Brique C : l'import inter-trimestre du pas 4
    // l'appellera avec un lecteur de cartouches par CLÉ via cleSource) et pour
    // la sentinelle storage-pur. copiePropre reste interne tant qu'aucun caller externe.
    partageSection.dupliquerGrillePartagee = dupliquerGrillePartagee;
    partageSection.rattacherEchelle = rattacherEchelle;   // #656 — aussi pour copierCartoucheDepuisTrimestre

    window.partageSection = partageSection;
})();
