/* ===============================
   MODULE: TRAVAUX - STOCKAGE
   Abstraction stockage pour fichiers travaux etudiants

   Gere le stockage des blobs (PDF, images) dans IndexedDB
   avec fallback et gestion quota.

   DEPENDANCES:
   - db.js (Database, IndexedDB)
   - trimestres.js (cle() pour namespacing)
   - taille-fichier.js (window.TailleFichier.dire : #993)
   =============================== */

(function() {
    'use strict';

    /* ===============================
       CONSTANTES
       =============================== */

    const SEUIL_ALERTE_QUOTA = 0.8; // 80%
    const MAX_THUMBNAIL_WIDTH = 200;
    const MAX_THUMBNAIL_HEIGHT = 280;
    const JPEG_QUALITY_THUMBNAIL = 0.7;

    /* ===============================
       FILE SYSTEM ACCESS API (Mac Chrome/Edge)
       =============================== */

    let fsapiDisponible = typeof window.showDirectoryPicker === 'function';
    let fsapiActif = false;
    let fsapiDirectoryHandle = null;
    const FSAPI_HANDLE_KEY = 'travaux_fsapi_handle';

    /* ===============================
       FSAPI - File System Access API
       =============================== */

    /**
     * Verifie si FSAPI est disponible et supporte
     * @returns {boolean}
     */
    function estFSAPIDisponible() {
        return fsapiDisponible;
    }

    /**
     * Demande a l'utilisateur de choisir un repertoire de travail via FSAPI
     * @returns {Promise<boolean>} true si reussi
     */
    async function configurerRepertoireFSAPI() {
        if (!fsapiDisponible) return false;

        try {
            fsapiDirectoryHandle = await window.showDirectoryPicker({
                mode: 'readwrite',
                startIn: 'documents'
            });

            // Verifier/creer le sous-dossier 'travaux'
            fsapiDirectoryHandle = await fsapiDirectoryHandle.getDirectoryHandle('Monitorage_Travaux', { create: true });
            fsapiActif = true;

            // Sauvegarder le handle pour persistance
            try {
                const root = await navigator.storage.getDirectory();
                // On ne peut pas serialiser un handle, mais on peut le stocker via IDB
                await stockerHandleFSAPI(fsapiDirectoryHandle);
            } catch (e) {
                console.warn('[Travaux-Stockage] Impossible de persister le handle FSAPI');
            }

            return true;
        } catch (e) {
            if (e.name !== 'AbortError') {
                console.error('[Travaux-Stockage] Erreur FSAPI:', e);
            }
            return false;
        }
    }

    /**
     * Stocke le handle FSAPI dans IndexedDB pour persistance entre sessions
     */
    async function stockerHandleFSAPI(handle) {
        return db.storeFSAPIHandle(handle);
    }

    /**
     * Recupere le handle FSAPI depuis IndexedDB
     * @returns {Promise<FileSystemDirectoryHandle|null>}
     */
    async function recupererHandleFSAPI() {
        return db.getFSAPIHandle();
    }

    /**
     * Tente de restaurer le handle FSAPI depuis une session precedente
     * @returns {Promise<boolean>}
     */
    async function restaurerFSAPI() {
        if (!fsapiDisponible) return false;

        const handle = await recupererHandleFSAPI();
        if (!handle) return false;

        try {
            // Verifier les permissions
            const permission = await handle.queryPermission({ mode: 'readwrite' });
            if (permission === 'granted') {
                fsapiDirectoryHandle = handle;
                fsapiActif = true;
                return true;
            }

            // Demander la permission
            const newPermission = await handle.requestPermission({ mode: 'readwrite' });
            if (newPermission === 'granted') {
                fsapiDirectoryHandle = handle;
                fsapiActif = true;
                return true;
            }
        } catch (e) {
            console.warn('[Travaux-Stockage] Impossible de restaurer FSAPI:', e.message);
        }

        return false;
    }

    /**
     * Stocke un blob via FSAPI (fichier sur disque)
     * @param {string} id - ID du fichier
     * @param {Blob} blob - Le contenu
     * @returns {Promise<void>}
     */
    async function stockerBlobFSAPI(id, blob) {
        const fileHandle = await fsapiDirectoryHandle.getFileHandle(id, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(blob);
        await writable.close();
    }

    /**
     * Recupere un blob via FSAPI
     * @param {string} id - ID du fichier
     * @returns {Promise<Blob|null>}
     */
    async function recupererBlobFSAPI(id) {
        try {
            const fileHandle = await fsapiDirectoryHandle.getFileHandle(id);
            const file = await fileHandle.getFile();
            return file;
        } catch (e) {
            if (e.name === 'NotFoundError') return null;
            throw e;
        }
    }

    /**
     * Supprime un blob via FSAPI
     * @param {string} id - ID du fichier
     * @returns {Promise<void>}
     */
    async function supprimerBlobFSAPI(id) {
        try {
            await fsapiDirectoryHandle.removeEntry(id);
        } catch (e) {
            if (e.name !== 'NotFoundError') throw e;
        }
    }

    /**
     * @returns {boolean} true si FSAPI est actif
     */
    function estFSAPIActif() {
        return fsapiActif;
    }

    /* ===============================
       OPERATIONS BLOB
       =============================== */

    /**
     * T4 du chantier du démo (6 oct. 2026, décision technique de Cowork) : en démo, le dossier
     * sur disque branché (FSAPI) n'est jamais lu ni écrit — il porte les vraies copies de
     * l'enseignant. Les copies du démo passent par IndexedDB seulement, à l'écriture, à la
     * lecture et à la suppression. Seules ces trois fonctions touchent au dossier (les
     * vignettes sont des clés `thumbnail_<id>`, en base).
     * @returns {boolean} true si le dossier sur disque sert
     */
    function dossierEnJeu() {
        return fsapiActif && !(typeof window.estEnModeDemo === 'function' && window.estEnModeDemo());
    }

    /**
     * Stocke un blob (fichier) dans IndexedDB
     * @param {string} id - ID du fichier travail (FT_xxx)
     * @param {Blob} blob - Le contenu du fichier
     * @param {string} etudiantDA - DA de l'etudiant
     * @param {string} productionId - ID de la production
     * @param {{notifier?: boolean}} [options] - notifier:false = le caller
     *        journalise lui-meme les echecs (import massif : une notification
     *        par blob refuse devient une avalanche de bandeaux, cf. #334 B).
     * @returns {Promise<void>}
     */
    async function stockerBlob(id, blob, etudiantDA, productionId, options) {
        const notifier = !options || options.notifier !== false;
        // Pas de limite de taille par fichier : l'ancienne limite de 20 Mo
        // reposait sur une hypothèse périmée (« IndexedDB ~50 Mo par origin » —
        // 36 Go mesurés sur l'iPad réel). Le quota global est gardé par le
        // pré-vol d'import (#334 A) et un vrai QuotaExceededError est journalisé
        // par l'import (#334 B). Retirée le 11 juin 2026, décision Grégoire.

        // FSAPI: fichier sur disque (jamais en démo, T4)
        if (dossierEnJeu()) {
            await stockerBlobFSAPI(id, blob);
            return;
        }

        // Délégation vers db.js (store fichiers unifié)
        try {
            await db.storeBlob({
                id: id,
                etudiantDA: etudiantDA,
                productionId: productionId,
                blob: blob,
                dateStored: new Date().toISOString()
            });
        } catch (err) {
            if (notifier && err?.name === 'QuotaExceededError') {
                notifications.erreur('Stockage plein', 'L\'espace de stockage est insuffisant. Supprimez des fichiers.');
            }
            console.error(`[Travaux-Stockage] Erreur stockage blob: ${id}`, err);
            throw err;
        }
    }

    /**
     * Recupere un blob depuis IndexedDB
     * @param {string} id - ID du fichier travail
     * @returns {Promise<Blob|null>} Le blob ou null si introuvable
     */
    async function recupererBlob(id) {
        // FSAPI: fichier sur disque
        if (dossierEnJeu()) {   // jamais en démo (T4)
            return await recupererBlobFSAPI(id);
        }

        // Délégation vers db.js
        const record = await db.getBlob(id);
        return record && record.blob ? record.blob : null;
    }

    /**
     * Supprime un blob de IndexedDB
     * @param {string} id - ID du fichier travail
     * @returns {Promise<void>}
     */
    async function supprimerBlob(id) {
        // FSAPI: fichier sur disque
        if (dossierEnJeu()) {   // jamais en démo (T4)
            await supprimerBlobFSAPI(id);
            return;
        }

        // Délégation vers db.js
        await db.deleteBlob(id);
    }

    /**
     * Recupere tous les blobs d'un etudiant
     * @param {string} da - DA de l'etudiant
     * @returns {Promise<Array>} Liste des enregistrements (sans blob pour performance)
     */
    async function listerBlobsEtudiant(da) {
        // Délégation vers db.js
        const records = await db.listBlobsByStudent(da);
        // Retourner les metadonnees sans les blobs (performance)
        return records.map(r => ({
            id: r.id,
            etudiantDA: r.etudiantDA,
            productionId: r.productionId,
            dateStored: r.dateStored,
            taille: r.blob ? r.blob.size : 0
        }));
    }

    /* ===============================
       METADONNEES FICHIERS
       =============================== */

    /**
     * Obtient la liste des fichiers travaux (metadonnees)
     * @returns {Array} Liste des fichiers travaux
     */
    function obtenirFichiersTravaux() {
        return db.getSync(cle('fichiersTravaux'), []);
    }

    /**
     * Lot F (D4) : les gestes de l'usager sur les copies (import, renommer, réassigner,
     * corbeille…) écrivent ici, hors du témoin commun : ce point le dit au codex, une
     * seule fois pour tous (`signalerEcritureUsager`). Les appelants de la machine
     * (migrations, purge au démarrage, drapeau « exporté ») passent `{ discret: true }`.
     * @param {string} cleEcrite
     * @param {{discret?: boolean}} [options]
     */
    function _signalerSiGeste(cleEcrite, options) {
        if (options && options.discret) return;
        if (window.annoncerEcritureUsager) window.annoncerEcritureUsager(cleEcrite);
    }

    /**
     * #1140 (14 déc. 2026) — un geste sur les copies d'un trimestre CLOS est refusé à voix haute
     * (le témoin dit « Non enregistré – ‹geste› : ce trimestre est clos… »), par le refus commun de
     * modes.js. Les écritures de la machine (`discret` : migrations, purge, drapeau « exporté ») ne
     * sont pas touchées : elles sont relevées au rapport. L'archivage des copies (#1028,
     * `nettoyerFichiersArchives`) passe `archivage` : retirer les copies exportées d'un trimestre
     * clos est son but. « Permission d'écriture » cochée laisse tout passer (modes.js).
     * Appelée EN TÊTE de chaque geste, avant tout blob effacé ou écrit.
     * @param {string} cleEcrite
     * @param {string} geste - les mots du témoin
     * @param {{discret?: boolean, archivage?: boolean}} [options]
     * @returns {boolean} true si le geste est refusé
     */
    function _refuseSiClos(cleEcrite, geste, options) {
        if (options && (options.discret || options.archivage)) return false;
        return !!(window.refuserSiTrimestreClos && window.refuserSiTrimestreClos(cleEcrite, geste));
    }

    /**
     * Sauvegarde la liste des fichiers travaux
     * @param {Array} fichiers - Liste mise a jour
     * @param {{discret?: boolean}} [options] - voir _signalerSiGeste
     */
    function sauvegarderFichiersTravaux(fichiers, options) {
        if (_refuseSiClos(cle('fichiersTravaux'), (options && options.geste) || 'Modifier les productions reçues', options)) return false;
        db.setSync(cle('fichiersTravaux'), fichiers);
        _signalerSiGeste(cle('fichiersTravaux'), options);
        _recompterLesCopiesDuDemo();
        return true;
    }

    /**
     * T3 du chantier du démo : le compte du bouton « Retirer les copies (N) » du bandeau suit
     * chaque écriture des copies ou de la corbeille (les deux seuls écrivains de ces listes).
     */
    function _recompterLesCopiesDuDemo() {
        if (typeof window.majBoutonRetirerCopiesDemo === 'function') window.majBoutonRetirerCopiesDemo();
    }

    /**
     * Ajoute les metadonnees d'un fichier travail
     * @param {Object} metadonnees - Metadonnees du fichier
     * @returns {Object} Le fichier ajoute avec son ID
     */
    function ajouterFichierTravail(metadonnees) {
        if (_refuseSiClos(cle('fichiersTravaux'), 'Importer une production reçue')) return null;   // #1140
        const fichiers = obtenirFichiersTravaux();
        const id = genererIdUnique('FT_');

        const fichier = {
            id: id,
            etudiantDA: metadonnees.etudiantDA || '',
            productionId: metadonnees.productionId || '',
            coursId: metadonnees.coursId || '',
            groupeCoursId: metadonnees.groupeCoursId || '',
            nomFichier: metadonnees.nomFichier || '',
            typeMIME: metadonnees.typeMIME || '',
            tailleFichier: metadonnees.tailleFichier || 0,
            nombrePages: metadonnees.nombrePages || 1,
            stockage: dossierEnJeu() ? 'fsapi' : 'indexeddb',
            thumbnailDataUrl: metadonnees.thumbnailDataUrl || '',
            dateImport: new Date().toISOString(),
            dateModification: new Date().toISOString(),
            source: metadonnees.source || 'import-local',
            importePar: metadonnees.importePar || 'single',
            // Cycle de vie : present → exporte.
            // `facsimile` est un état HÉRITÉ : la fonctionnalité « alléger » qui
            // le produisait a été retirée le 28 août 2026 (décision Grégoire).
            // Les fichiers qui le portent déjà restent lisibles et gardent leur
            // badge — on ne peut simplement plus en créer de nouveaux.
            blobStatut: 'present',
            statut: metadonnees.productionId ? 'actif' : 'orphelin',  // Phase 6 : cycle de vie métier
            // Pipeline metadata
            nomFichierLea: metadonnees.nomFichierLea || '',
            leaParsed: metadonnees.leaParsed || null,
            groupeDocumentId: metadonnees.groupeDocumentId || '',
            format11x17: metadonnees.format11x17 || false,
            // Jeton de reprise
            evaluationId: metadonnees.evaluationId || '',
            estReprise: metadonnees.estReprise || false
        };

        // Extraire la thumbnail vers IDB (ne pas la stocker dans fichiersTravaux)
        if (fichier.thumbnailDataUrl) {
            stockerThumbnail(id, fichier.thumbnailDataUrl);
            fichier.thumbnailDataUrl = '';
        }

        fichiers.push(fichier);
        sauvegarderFichiersTravaux(fichiers);

        return fichier;
    }

    /**
     * Supprime un fichier travail (metadonnees + blob)
     * @param {string} id - ID du fichier
     * @returns {Promise<boolean>} true si supprime
     */
    async function supprimerFichierTravail(id, options) {
        if (_refuseSiClos(cle('fichiersTravaux'), 'Supprimer une production reçue', options)) return false;   // #1140, avant le blob
        // Supprimer le blob
        try {
            await supprimerBlob(id);
        } catch (e) {
            console.warn(`[Travaux-Stockage] Blob introuvable pour ${id}`);
        }
        // Supprimer la thumbnail IDB
        supprimerThumbnail(id).catch(function() {});

        // Supprimer les metadonnees
        const fichiers = obtenirFichiersTravaux();
        const index = fichiers.findIndex(f => f.id === id);
        if (index !== -1) {
            fichiers.splice(index, 1);
            sauvegarderFichiersTravaux(fichiers, options && options.archivage ? { archivage: true } : undefined);
            return true;
        }
        return false;
    }

    /**
     * Obtient les fichiers d'un etudiant
     * @param {string} da - DA de l'etudiant
     * @returns {Array} Fichiers de l'etudiant
     */
    function obtenirFichiersEtudiant(da) {
        return obtenirFichiersTravaux().filter(f => f.etudiantDA === da);
    }

    /**
     * Obtient les fichiers d'une production
     * @param {string} productionId - ID de la production
     * @returns {Array} Fichiers de la production
     */
    function obtenirFichiersProduction(productionId) {
        // 🔧 FIX (24 fév 2026) : Filtrer par groupe-cours actif pour ne pas mélanger les groupes
        return obtenirFichiersGroupeActif().filter(f => f.productionId === productionId);
    }

    /**
     * Obtient un fichier par son ID
     * @param {string} id - ID du fichier
     * @returns {Object|null} Le fichier ou null
     */
    function obtenirFichierParId(id) {
        return obtenirFichiersTravaux().find(f => f.id === id) || null;
    }

    /**
     * Obtient les fichiers travaux filtrés par le groupe-cours actif.
     * Pour l'affichage UI uniquement — exclut les fichiers d'autres groupes-cours.
     * Filtre strict par groupeCoursId (un même cours peut avoir plusieurs groupes).
     * Les fichiers sans groupeCoursId (anciens imports pré-Beta 98) sont exclus.
     * @returns {Array} Fichiers du groupe-cours actif
     */
    function obtenirFichiersGroupeActif() {
        const fichiers = obtenirFichiersTravaux();
        const gcActif = db.getSync('groupeCoursActif', null);
        if (!gcActif || !gcActif.id) return fichiers;

        return fichiers.filter(f => f.groupeCoursId === gcActif.id);
    }

    /**
     * #1013 — les copies que les listes MONTRENT : celles du groupe-cours actif, sans celles
     * d'un élève supprimé (`dasElevesSupprimes`, import-export.js). Un filtre d'affichage :
     * rien n'est écrit, la liste stockée et le codex gardent tout. Les lecteurs qui comptent,
     * importent ou exportent restent sur `obtenirFichiersGroupeActif`.
     * @returns {Array}
     */
    function obtenirFichiersAffiches() {
        const fichiers = obtenirFichiersGroupeActif();
        const supprimes = typeof window.dasElevesSupprimes === 'function' ? window.dasElevesSupprimes() : null;
        if (!supprimes || supprimes.size === 0) return fichiers;
        return fichiers.filter(f => !f.etudiantDA || !supprimes.has(String(f.etudiantDA)));
    }

    // Champs protégés — seul reassocierFichier() peut les modifier
    const CHAMPS_PROTEGES = ['productionId', 'etudiantDA'];

    /**
     * Met a jour les metadonnees d'un fichier travail existant.
     * REFUSE productionId et etudiantDA (utiliser reassocierFichier pour ceux-ci).
     * @param {string} id - ID du fichier
     * @param {Object} modifications - Champs a modifier
     * @returns {boolean} true si mis a jour
     */
    function mettreAJourFichier(id, modifications) {
        const fichiers = obtenirFichiersTravaux();
        const idx = fichiers.findIndex(f => f.id === id);
        if (idx === -1) return false;

        // Filtrer les champs protégés
        const modifsSafe = {};
        for (const [champ, valeur] of Object.entries(modifications)) {
            if (CHAMPS_PROTEGES.includes(champ)) {
                console.warn(`[Travaux-Stockage] mettreAJourFichier() refuse le champ protégé "${champ}" — utiliser reassocierFichier()`);
            } else if (champ === 'thumbnailDataUrl' && valeur) {
                // Router la thumbnail vers IDB au lieu de la stocker dans fichiersTravaux
                stockerThumbnail(id, valeur);
                modifsSafe.thumbnailDataUrl = '';
            } else {
                modifsSafe[champ] = valeur;
            }
        }

        if (Object.keys(modifsSafe).length === 0) return false;

        Object.assign(fichiers[idx], modifsSafe);
        fichiers[idx].dateModification = new Date().toISOString();
        return sauvegarderFichiersTravaux(fichiers) !== false;   // #1140 : false si le trimestre est clos
    }

    /**
     * Met a jour les metadonnees de plusieurs fichiers d'un coup.
     * REFUSE productionId et etudiantDA (utiliser reassocierFichiersBatch).
     * @param {Object} modifications - Map { fichierId: { champs a modifier } }
     * @returns {number} Nombre de fichiers mis a jour
     */
    function mettreAJourFichiersBatch(modifications, options) {
        const fichiers = obtenirFichiersTravaux();
        let compteur = 0;

        for (const [id, modifs] of Object.entries(modifications)) {
            const idx = fichiers.findIndex(f => f.id === id);
            if (idx === -1) continue;

            // Filtrer les champs protégés
            const modifsSafe = {};
            for (const [champ, valeur] of Object.entries(modifs)) {
                if (CHAMPS_PROTEGES.includes(champ)) {
                    console.warn(`[Travaux-Stockage] mettreAJourFichiersBatch() refuse "${champ}" pour ${id} — utiliser reassocierFichiersBatch()`);
                } else {
                    modifsSafe[champ] = valeur;
                }
            }

            if (Object.keys(modifsSafe).length > 0) {
                Object.assign(fichiers[idx], modifsSafe);
                fichiers[idx].dateModification = new Date().toISOString();
                compteur++;
            }
        }

        if (compteur > 0 && sauvegarderFichiersTravaux(fichiers, options) === false) return 0;   // #1140
        return compteur;
    }

    /**
     * Réassocie un fichier à une nouvelle production et/ou un nouvel étudiant.
     * Seule fonction autorisée à modifier productionId et etudiantDA.
     * @param {string} id - ID du fichier
     * @param {Object} association - { productionId?, etudiantDA? }
     * @param {Object} [options] - { verificationSeule: false }
     * @returns {Object|boolean} résultat ou false si introuvable
     */
    function reassocierFichier(id, association, options) {
        const fichiers = obtenirFichiersTravaux();
        const idx = fichiers.findIndex(f => f.id === id);
        if (idx === -1) return false;

        const fichier = fichiers[idx];
        const nouveauDA = association.etudiantDA !== undefined ? association.etudiantDA : fichier.etudiantDA;
        const nouveauProdId = association.productionId !== undefined ? association.productionId : fichier.productionId;

        // Phase 5 : vérifications de conflit
        if (options && options.verificationSeule) {
            const resultat = { conflit: false, evaluationOrpheline: false };

            // Vérifier conflit : un autre fichier actif existe-t-il pour (DA, prodId) ?
            // Relecture Cowork du lot #932/#934 (22 sept. 2026) — SANS ÉLÈVE, PAS DE
            // CONFLIT. Deux copies non identifiées (DA vide) sous une même production
            // ne se remplacent pas : les comparer par `'' === ''` envoyait l'une à la
            // corbeille dès qu'on réassignait l'autre, sans nom dans la question.
            if (nouveauProdId && nouveauDA) {
                const existant = fichiers.find(f =>
                    f.id !== id &&
                    f.etudiantDA === nouveauDA &&
                    f.productionId === nouveauProdId
                );
                if (existant) {
                    resultat.conflit = true;
                    resultat.fichierExistant = existant;
                }
            }

            // Vérifier évaluation orpheline : une éval existe pour (DA, ancien prodId) ?
            if (fichier.productionId && fichier.productionId !== nouveauProdId) {
                const evaluations = obtenirDonneesSelonMode('evaluationsSauvegardees') || [];
                const evalOrpheline = evaluations.find(e =>
                    !e.remplaceeParId &&
                    e.etudiantDA === fichier.etudiantDA &&
                    e.productionId === fichier.productionId
                );
                if (evalOrpheline) {
                    resultat.evaluationOrpheline = true;
                    resultat.evaluation = evalOrpheline;
                }
            }

            return resultat;
        }

        // Appliquer la réassociation
        if (association.productionId !== undefined) fichiers[idx].productionId = association.productionId;
        if (association.etudiantDA !== undefined) fichiers[idx].etudiantDA = association.etudiantDA;

        // Phase 6 : synchroniser le statut
        if (fichiers[idx].statut !== undefined) {
            fichiers[idx].statut = fichiers[idx].productionId ? 'actif' : 'orphelin';
        }

        fichiers[idx].dateModification = new Date().toISOString();
        return sauvegarderFichiersTravaux(fichiers) !== false;   // #1140 : false si le trimestre est clos
    }

    /**
     * Réassocie plusieurs fichiers en batch (ex: transfert entre groupes).
     * @param {Object} associations - Map { fichierId: { productionId?, etudiantDA?, coursId?, groupeCoursId? } }
     * @returns {number} Nombre de fichiers réassociés
     */
    function reassocierFichiersBatch(associations) {
        const fichiers = obtenirFichiersTravaux();
        let compteur = 0;

        for (const [id, assoc] of Object.entries(associations)) {
            const idx = fichiers.findIndex(f => f.id === id);
            if (idx === -1) continue;

            if (assoc.productionId !== undefined) fichiers[idx].productionId = assoc.productionId;
            if (assoc.etudiantDA !== undefined) fichiers[idx].etudiantDA = assoc.etudiantDA;
            // Permettre coursId et groupeCoursId dans le batch (transfert entre groupes)
            if (assoc.coursId !== undefined) fichiers[idx].coursId = assoc.coursId;
            if (assoc.groupeCoursId !== undefined) fichiers[idx].groupeCoursId = assoc.groupeCoursId;

            // Phase 6 : synchroniser le statut
            if (fichiers[idx].statut !== undefined) {
                fichiers[idx].statut = fichiers[idx].productionId ? 'actif' : 'orphelin';
            }

            fichiers[idx].dateModification = new Date().toISOString();
            compteur++;
        }

        if (compteur > 0 && sauvegarderFichiersTravaux(fichiers) === false) return 0;   // #1140
        return compteur;
    }

    /* ===============================
       GENERATION MINIATURES
       =============================== */

    /**
     * Genere une miniature pour une image
     * @param {Blob} blob - Le blob image
     * @returns {Promise<string>} Data URL de la miniature
     */
    function genererMiniatureImage(blob) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            const url = URL.createObjectURL(blob);

            img.onload = () => {
                URL.revokeObjectURL(url);

                const canvas = document.createElement('canvas');
                let w = img.width;
                let h = img.height;

                // Redimensionner en gardant les proportions
                if (w > MAX_THUMBNAIL_WIDTH) {
                    h = h * (MAX_THUMBNAIL_WIDTH / w);
                    w = MAX_THUMBNAIL_WIDTH;
                }
                if (h > MAX_THUMBNAIL_HEIGHT) {
                    w = w * (MAX_THUMBNAIL_HEIGHT / h);
                    h = MAX_THUMBNAIL_HEIGHT;
                }

                canvas.width = w;
                canvas.height = h;

                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, w, h);

                const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY_THUMBNAIL);
                _libererCanevas(canvas);   // #1026
                resolve(dataUrl);
            };

            img.onerror = () => {
                URL.revokeObjectURL(url);
                reject(new Error('Erreur chargement image'));
            };

            img.src = url;
        });
    }

    /**
     * #1026 — rend au navigateur la mémoire d'un canevas de travail. Un canevas qu'on lâche sans le
     * vider garde sa surface jusqu'au passage du ramasse-miettes ; sous WebKit, 394 vignettes d'affilée
     * laissaient 1,36 Go au processus graphique (mesuré le 4 oct. 2026). Le ramener à 0 × 0 la rend tout de suite.
     * @param {HTMLCanvasElement} canevas
     */
    function _libererCanevas(canevas) {
        if (!canevas) return;
        canevas.width = 0;
        canevas.height = 0;
    }

    /**
     * Genere une miniature pour la premiere page d'un PDF
     * #1026 : le document PDF.js, sa page et les deux canevas sont libérés avant de rendre la main,
     * que le rendu ait réussi ou non.
     * @param {Blob} blob - Le blob PDF
     * @returns {Promise<{thumbnail: string, nombrePages: number}>}
     */
    async function genererMiniaturePDF(blob) {
        if (typeof pdfjsLib === 'undefined') {
            return { thumbnail: '', nombrePages: 1 };
        }

        const arrayBuffer = await blob.arrayBuffer();
        const tache = pdfjsLib.getDocument({ data: arrayBuffer, isEvalSupported: false });
        let page = null;
        let canvas = null;
        let thumbCanvas = null;
        try {
            const pdf = await tache.promise;
            page = await pdf.getPage(1);

            const viewport = page.getViewport({ scale: 0.5 });
            canvas = document.createElement('canvas');
            canvas.width = viewport.width;
            canvas.height = viewport.height;

            const ctx = canvas.getContext('2d');
            await page.render({ canvasContext: ctx, viewport: viewport }).promise;

            // Redimensionner la miniature
            thumbCanvas = document.createElement('canvas');
            let w = viewport.width;
            let h = viewport.height;

            if (w > MAX_THUMBNAIL_WIDTH) {
                h = h * (MAX_THUMBNAIL_WIDTH / w);
                w = MAX_THUMBNAIL_WIDTH;
            }

            thumbCanvas.width = w;
            thumbCanvas.height = h;
            thumbCanvas.getContext('2d').drawImage(canvas, 0, 0, w, h);

            return {
                thumbnail: thumbCanvas.toDataURL('image/jpeg', JPEG_QUALITY_THUMBNAIL),
                nombrePages: pdf.numPages
            };
        } finally {
            _libererCanevas(canvas);
            _libererCanevas(thumbCanvas);
            try { if (page && typeof page.cleanup === 'function') page.cleanup(); } catch (e) { /* déjà libérée */ }
            try { if (tache && typeof tache.destroy === 'function') await tache.destroy(); } catch (e) { /* déjà détruit */ }
        }
    }

    /* ===============================
       STOCKAGE MINIATURES (IDB)
       Thumbnails stockees dans IDB keyvalue (cle thumbnail_{FT_id})
       pour eviter de gonfler fichiersTravaux dans localStorage.
       Cache memoire pour acces synchrone apres premier chargement.
       =============================== */

    const thumbnailCache = new Map();

    /**
     * Stocke une thumbnail dans IDB et le cache memoire
     * @param {string} fichierId - ID du fichier (FT_xxx)
     * @param {string} dataUrl - Data URL base64 de la miniature
     */
    function stockerThumbnail(fichierId, dataUrl) {
        if (!fichierId || !dataUrl) return;
        thumbnailCache.set(fichierId, dataUrl);
        // Ecriture IDB fire-and-forget (le cache memoire est la source synchrone)
        db.set('thumbnail_' + fichierId, dataUrl).catch(function(e) {
            console.warn('[Travaux-Stockage] Erreur stockage thumbnail IDB:', fichierId, e);
        });
    }

    /**
     * Recupere une thumbnail depuis le cache ou IDB (async)
     * @param {string} fichierId - ID du fichier (FT_xxx)
     * @returns {Promise<string>} Data URL ou '' si absente
     */
    async function obtenirThumbnail(fichierId) {
        if (!fichierId) return '';
        // Cache memoire (chaud apres migration ou premier chargement)
        var cached = thumbnailCache.get(fichierId);
        if (cached) return cached;
        // Fallback IDB
        try {
            var dataUrl = await db.get('thumbnail_' + fichierId, null);
            if (dataUrl) {
                thumbnailCache.set(fichierId, dataUrl);
                return dataUrl;
            }
        } catch (e) {
            console.warn('[Travaux-Stockage] Erreur lecture thumbnail IDB:', fichierId, e);
        }
        return '';
    }

    /**
     * Recupere une thumbnail depuis le cache memoire uniquement (synchrone)
     * Retourne '' si pas en cache — utile pour les templates innerHTML synchrones
     * @param {string} fichierId - ID du fichier (FT_xxx)
     * @returns {string} Data URL ou ''
     */
    function obtenirThumbnailSync(fichierId) {
        if (!fichierId) return '';
        return thumbnailCache.get(fichierId) || '';
    }

    /**
     * Supprime une thumbnail du cache et d'IDB
     * @param {string} fichierId - ID du fichier (FT_xxx)
     * @returns {Promise<void>}
     */
    async function supprimerThumbnail(fichierId) {
        if (!fichierId) return;
        thumbnailCache.delete(fichierId);
        try {
            await db.remove('thumbnail_' + fichierId);
        } catch (e) {
            console.warn('[Travaux-Stockage] Erreur suppression thumbnail IDB:', fichierId, e);
        }
    }

    /**
     * Pose une vignette dans son emplacement (`<img data-thumbnail-id>` ou conteneur `<div>`).
     * @param {Element} el
     * @param {string} url - data URL de la vignette
     */
    function _poserVignette(el, url) {
        if (el.tagName === 'IMG') {
            el.src = url;
            el.style.display = '';
        } else {
            // Conteneur div : creer une img a l'interieur via DOM API
            // plutot que innerHTML pour eviter une injection XSS si
            // l'URL d'un thumbnail importe contenait des guillemets et
            // un attribut event-handler. element.src = url assigne la
            // chaine telle quelle sans la parser comme HTML.
            el.textContent = '';
            var img = document.createElement('img');
            img.src = url;
            img.alt = '';
            img.style.maxWidth = '100%';
            img.style.maxHeight = '100%';
            el.appendChild(img);
        }
        // Masquer le placeholder frere
        var placeholder = el.nextElementSibling;
        if (placeholder && placeholder.tagName === 'SPAN') {
            placeholder.style.display = 'none';
        }
    }

    /**
     * Charge les thumbnails manquantes dans un conteneur DOM
     * Cherche les elements avec data-thumbnail-id et remplit leur src depuis IDB
     * #1026 : un emplacement resté sans vignette est confié à la file qui la refait à l'affichage.
     * @param {Element} conteneur - Element DOM parent
     */
    async function chargerThumbnailsConteneur(conteneur) {
        if (!conteneur) return;
        var elements = conteneur.querySelectorAll('[data-thumbnail-id]');
        if (elements.length === 0) return;

        // Collecter les IDs uniques a charger
        var ids = [];
        for (var i = 0; i < elements.length; i++) {
            var id = elements[i].getAttribute('data-thumbnail-id');
            if (id && !thumbnailCache.has(id)) {
                ids.push(id);
            }
        }

        // Charger les thumbnails manquantes en parallèle
        await Promise.all(ids.map(function(id) { return obtenirThumbnail(id); }));

        // Appliquer les thumbnails aux elements
        for (var k = 0; k < elements.length; k++) {
            var el = elements[k];
            var thumbId = el.getAttribute('data-thumbnail-id');
            var url = thumbnailCache.get(thumbId);
            if (url) _poserVignette(el, url);
            else if (thumbId) _surveillerPourRefaire(el, thumbId);
        }
    }

    /* ===============================
       #1026 — REFAIRE À L'AFFICHAGE LES VIGNETTES QUI MANQUENT

       Les vignettes ne voyagent pas dans l'archive d'un trimestre : une production revenue par
       « Faire revenir » montrait pour toujours l'icône de son type. Les refaire toutes au retour
       coûtait une minute et 1,36 Go retenus (394 PDF, WebKit, 4 oct. 2026). Ici :
         - seulement ce qui est À L'ÉCRAN (IntersectionObserver), une vignette à la fois ;
         - l'icône du type reste en place tant que la vignette n'est pas prête ;
         - un échec est retenu pour la durée de la page : il ne se retente pas en boucle ;
         - jamais pour une production aux archives, exportée, manquante, ou d'un type sans aperçu ;
         - un emplacement qui quitte l'écran (défilement, changement de section, rendu refait)
           sort de la file : quitter l'écran l'arrête.
       La vignette refaite est rangée comme à l'import (`thumbnail_<id>`, clé globale) : elle n'est
       donc refaite qu'une fois. Sans IntersectionObserver, rien n'est refait.
       =============================== */

    const _refection = {
        observateur: null,
        file: [],                 // repères visibles en attente, dans l'ordre d'arrivée
        emplacements: new WeakMap(),   // repère observé → emplacement `[data-thumbnail-id]` à remplir
        enCours: false,
        echecs: new Set(),        // ids dont la réfection a échoué depuis le chargement de la page
        ecartees: new Set()       // ids qui n'ont pas droit à une vignette refaite (lu une fois)
    };

    /** Une production dont on peut refaire la vignette ? Rend sa fiche, ou null. */
    function _ficheARefaire(id) {
        if (_refection.echecs.has(id) || _refection.ecartees.has(id)) return null;
        var fiche = obtenirFichierParId(id);
        var type = fiche ? String(fiche.typeMIME || '') : '';
        var refuse = !fiche
            || fiche.blobStatut === 'exporte' || fiche.blobStatut === 'manquant'
            || (window.ReserveCopies && typeof window.ReserveCopies.estAuxArchives === 'function'
                && window.ReserveCopies.estAuxArchives(id))
            || !(type === 'application/pdf' || type.indexOf('image/') === 0);
        if (refuse) { _refection.ecartees.add(id); return null; }
        return fiche;
    }

    function _retirerDeLaFile(el) {
        var rang = _refection.file.indexOf(el);
        if (rang !== -1) _refection.file.splice(rang, 1);
    }

    function _observateurDeRefection() {
        if (_refection.observateur || typeof IntersectionObserver !== 'function') return _refection.observateur;
        _refection.observateur = new IntersectionObserver(function(entrees) {
            entrees.forEach(function(entree) {
                var el = entree.target;
                if (entree.isIntersecting) {
                    if (_refection.file.indexOf(el) === -1) _refection.file.push(el);
                } else {
                    _retirerDeLaFile(el);
                    if (!el.isConnected) _oublier(el);
                }
            });
            _avancerLaRefection();
        });
        return _refection.observateur;
    }

    function _oublier(repere) {
        _refection.observateur.unobserve(repere);
        _refection.emplacements.delete(repere);
    }

    /**
     * Met un emplacement sans vignette sous surveillance : il entre dans la file quand il est à l'écran.
     * Une `<img>` vide est rendue en `display:none` : elle n'a pas de boîte, on observe donc son parent
     * (la case qui montre l'icône du type).
     */
    function _surveillerPourRefaire(el, id) {
        if (!_ficheARefaire(id)) return;
        var repere = el.tagName === 'IMG' ? el.parentElement : el;
        var observateur = _observateurDeRefection();
        if (!repere || !observateur) return;
        _refection.emplacements.set(repere, el);
        observateur.observe(repere);
    }

    /** Refait UNE vignette et la range. Lève une erreur si elle n'a pas pu être faite. */
    async function _refaireUneVignette(id, fiche) {
        var blob = await recupererBlob(id);
        if (!blob) throw new Error('fichier absent');
        var url = fiche.typeMIME === 'application/pdf'
            ? (await genererMiniaturePDF(blob)).thumbnail
            : await genererMiniatureImage(blob);
        if (!url) throw new Error('vignette vide');
        stockerThumbnail(id, url);
        return url;
    }

    async function _avancerLaRefection() {
        if (_refection.enCours) return;
        _refection.enCours = true;
        try {
            while (_refection.file.length > 0) {
                var repere = _refection.file.shift();
                // Section cachée depuis (`display:none`) : WebKit peut prévenir l'observateur après nous. On ne refait
                // rien, et on se remet à observer : revenir à l'écran, même sans nouveau rendu, reprend la file.
                if (repere.isConnected && !repere.getClientRects().length) {
                    _refection.observateur.unobserve(repere);
                    _refection.observateur.observe(repere);
                    continue;
                }
                var el = _refection.emplacements.get(repere);
                _oublier(repere);
                var id = el ? el.getAttribute('data-thumbnail-id') : '';
                if (!el || !el.isConnected || !id) continue;
                // Faite entre-temps (import en cours, même production affichée deux fois) : la poser, sans la refaire.
                var url = await obtenirThumbnail(id);
                if (!url) {
                    var fiche = _ficheARefaire(id);
                    if (!fiche) continue;
                    try {
                        url = await _refaireUneVignette(id, fiche);
                    } catch (e) {
                        _refection.echecs.add(id);
                        console.warn('[Travaux-Stockage] Vignette non refaite:', id, e && e.name);
                        continue;
                    }
                }
                if (el.isConnected) _poserVignette(el, url);
                // Rendre la main au navigateur entre deux vignettes : l'écran reste vif, la mémoire se rend.
                await new Promise(function(suite) { setTimeout(suite, 0); });
            }
        } finally {
            _refection.enCours = false;
        }
    }

    /**
     * Pre-remplit le cache pour une liste d'IDs de fichiers
     * @param {Array<string>} fichierIds - Liste d'IDs de fichiers
     */
    async function prechargerThumbnails(fichierIds) {
        if (!fichierIds || fichierIds.length === 0) return;
        await Promise.all(fichierIds.map(function(id) { return obtenirThumbnail(id); }));
    }

    /* ===============================
       QUOTA ET STATISTIQUES
       =============================== */

    /**
     * Estime l'espace utilise par les fichiers travaux
     * @returns {Promise<Object>} {utilise, estimationTotal, pourcentage}
     */
    async function estimerQuota() {
        if (navigator.storage && navigator.storage.estimate) {
            const estimation = await navigator.storage.estimate();
            return {
                utilise: estimation.usage || 0,
                total: estimation.quota || 0,
                pourcentage: estimation.quota ? (estimation.usage / estimation.quota) : 0,
                alerteQuota: estimation.quota ? (estimation.usage / estimation.quota) >= SEUIL_ALERTE_QUOTA : false,
                utiliseFormate: window.TailleFichier.dire(estimation.usage || 0, { decimales: 1 }),
                totalFormate: window.TailleFichier.dire(estimation.quota || 0, { decimales: 1 })
            };
        }

        return {
            utilise: 0, total: 0, pourcentage: 0,
            alerteQuota: false,
            utiliseFormate: 'Inconnu', totalFormate: 'Inconnu'
        };
    }

    /**
     * Le stockage de l'application est-il protégé de l'éviction par le navigateur ?
     * LIT l'état (`navigator.storage.persisted()`) sans rien demander : `persist()` n'est
     * jamais appelé ici (hors ligne, lot 1, Q8 ; lire n'est pas demander).
     * @returns {Promise<boolean|null>} vrai, faux, ou `null` quand le navigateur ne le dit pas
     */
    async function lireStockageProtege() {
        if (!navigator.storage || typeof navigator.storage.persisted !== 'function') return null;
        try {
            return (await navigator.storage.persisted()) === true;
        } catch (e) {
            console.warn('[Travaux-Stockage] persisted() indisponible :', e && e.message);
            return null;
        }
    }

    /**
     * La ligne « Stockage protégé » de l'encadré « Espace de stockage » (Q8). Chaîne vide
     * quand l'état est inconnu : la ligne ne paraît pas.
     */
    function direStockageProtege(etat) {
        if (etat === true) return 'Stockage protégé : oui';
        if (etat === false) return 'Stockage protégé : non, le navigateur peut effacer ces données s\'il manque de place.';
        return '';
    }

    /**
     * L'application rouvrirait-elle sans réseau ? LIT l'état de la réserve hors ligne, vérifié par le service
     * worker (js/reserve-hors-ligne.js) : « oui » seulement quand la réserve est complète (1.292, lot B).
     * @returns {Promise<boolean|null>} `null` là où la réserve n'a pas sa place (file://, aperçu, navigateur sans service worker)
     */
    async function lireOuvertureSansReseau() {
        const reserve = window.reserveHorsLigne;
        if (!reserve || typeof reserve.etat !== 'function') return null;
        try {
            const etat = await reserve.etat();
            return etat ? etat.complet === true : null;
        } catch (e) {
            console.warn('[Travaux-Stockage] état de la réserve hors ligne illisible :', e && e.message);
            return null;
        }
    }

    /** La ligne « S'ouvre sans réseau » de l'encadré « Espace de stockage ». Chaîne vide quand l'état est inconnu. */
    function direOuvertureSansReseau(etat) {
        if (etat === true) return 'S\'ouvre sans réseau : oui';
        if (etat === false) return 'S\'ouvre sans réseau : pas encore. Garde Luciole ouverte en ligne un moment.';
        return '';
    }

    /**
     * Compte le nombre total de fichiers et leur taille
     * @returns {Object} {nombre, tailleTotale, tailleFormatee}
     */
    function statistiquesFichiers() {
        const fichiers = obtenirFichiersTravaux();
        const tailleTotale = fichiers.reduce((acc, f) => acc + (f.tailleFichier || 0), 0);

        return {
            nombre: fichiers.length,
            tailleTotale: tailleTotale,
            tailleFormatee: window.TailleFichier.dire(tailleTotale, { decimales: 1 })
        };
    }

    /* ===============================
       ANNOTATIONS
       =============================== */

    /**
     * Obtient les annotations de travaux
     * @returns {Array} Liste des annotations
     */
    function obtenirAnnotations() {
        return db.getSync(cle('annotationsTravaux'), []);
    }

    /**
     * Sauvegarde les annotations
     * @param {Array} annotations - Liste des annotations
     * @param {{discret?: boolean}} [options] - voir _signalerSiGeste
     */
    function sauvegarderAnnotations(annotations, options) {
        if (_refuseSiClos(cle('annotationsTravaux'), 'Modifier les annotations', options)) return false;   // #1140
        db.setSync(cle('annotationsTravaux'), annotations);
        _signalerSiGeste(cle('annotationsTravaux'), options);
        return true;
    }

    /**
     * Obtient l'annotation d'un fichier
     * @param {string} fichierId - ID du fichier
     * @returns {Object|null} L'annotation ou null
     */
    function obtenirAnnotationFichier(fichierId) {
        const annotations = obtenirAnnotations();
        return annotations.find(a => a.fichierId === fichierId) || null;
    }

    /**
     * Sauvegarde l'annotation d'un fichier
     * @param {Object} annotation - L'annotation a sauvegarder
     * @param {{discret?: boolean}} [options] - voir _signalerSiGeste
     */
    function sauvegarderAnnotationFichier(annotation, options) {
        const annotations = obtenirAnnotations();
        const index = annotations.findIndex(a => a.id === annotation.id);

        if (index !== -1) {
            annotations[index] = annotation;
        } else {
            annotations.push(annotation);
        }

        annotation.dateModification = new Date().toISOString();
        sauvegarderAnnotations(annotations, options);
    }

    /**
     * #1075, point 7 (22 oct. 2026) — LES ANNOTATIONS SUIVENT LEUR PAGE. Elles sont rangées par
     * rang de page (`pages[0]`, `pages[1]`…, travaux-annotation.js) ; l'éditeur de pages retirait
     * ou déplaçait des pages sans les toucher : celles d'une page retirée glissaient sur la
     * suivante. Fonction pure : `origines[i]` est le rang d'ORIGINE de la page qui occupe le rang
     * `i` (null pour une page venue d'ailleurs : insérée, ou d'un fichier fusionné). Une page qui
     * n'a plus de place perd ses annotations ; une page venue d'ailleurs n'en reçoit aucune.
     * ⚠ Pivoter une page ne déplace pas ses annotations (défaut voisin, jamais signalé).
     * @param {Object} pages - `annotation.pages`
     * @param {Array<number|null>} origines
     * @returns {Object} les pages réindexées
     */
    function reindexerPagesAnnotation(pages, origines) {
        const source = pages && typeof pages === 'object' ? pages : {};
        const out = {};
        (origines || []).forEach(function (o, i) {
            if (Number.isInteger(o) && source[o]) out[i] = source[o];
        });
        return out;
    }

    /**
     * #1075, point 7 — après l'enregistrement de l'éditeur de pages : les annotations du fichier
     * suivent leurs pages. N'écrit que si l'ordre a changé.
     * @param {string} fichierId
     * @param {Array<number|null>} origines - voir `reindexerPagesAnnotation`
     * @param {{discret?: boolean}} [options]
     * @returns {number} le nombre d'annotations réécrites
     */
    function reporterAnnotationsPages(fichierId, origines, options) {
        const identite = (origines || []).every(function (o, i) { return o === i; });
        if (identite) return 0;
        let n = 0;
        const annotations = obtenirAnnotations().map(function (a) {
            if (!a || a.fichierId !== fichierId) return a;
            n++;
            return Object.assign({}, a, { pages: reindexerPagesAnnotation(a.pages, origines), dateModification: new Date().toISOString() });
        });
        if (n > 0) sauvegarderAnnotations(annotations, options);
        return n;
    }

    /* ===============================
       CORBEILLE FICHIERS
       =============================== */

    const DUREE_CORBEILLE_MS = 30 * 24 * 60 * 60 * 1000; // 30 jours

    /**
     * Obtient le contenu complet de la corbeille
     * @returns {Array} Tous les fichiers en corbeille
     */
    function obtenirCorbeilleComplete() {
        return db.getSync(cle('corbeilleFichiers'), []);
    }

    /**
     * Sauvegarde la corbeille
     * @param {Array} corbeille
     * @param {{discret?: boolean}} [options] - voir _signalerSiGeste
     */
    function sauvegarderCorbeille(corbeille, options) {
        if (_refuseSiClos(cle('corbeilleFichiers'), 'Modifier la corbeille', options)) return false;   // #1140
        db.setSync(cle('corbeilleFichiers'), corbeille);
        _signalerSiGeste(cle('corbeilleFichiers'), options);
        _recompterLesCopiesDuDemo();
        return true;
    }

    /**
     * Obtient les fichiers en corbeille filtrés par le groupe-cours actif
     * @returns {Array}
     */
    function obtenirCorbeille() {
        const corbeille = obtenirCorbeilleComplete();
        const gcActif = db.getSync('groupeCoursActif', null);
        if (!gcActif || !gcActif.id) return corbeille;
        return corbeille.filter(f => f.groupeCoursId === gcActif.id);
    }

    /**
     * Déplace un fichier dans la corbeille (soft delete)
     * @param {string} id - ID du fichier
     * @returns {boolean} true si déplacé
     */
    function deplacerEnCorbeille(id) {
        return deplacerEnCorbeilleLot([id]) > 0;
    }

    /**
     * Déplace plusieurs fichiers dans la corbeille (soft delete), en un seul geste
     * (#1174) : chaque liste est lue une fois et écrite une fois, et tout le lot
     * porte la même `dateSuppression`. Les blobs restent intacts ; aucune
     * évaluation n'est touchée. Un id absent est ignoré.
     * @param {string[]} ids - IDs des fichiers
     * @returns {number} le nombre de fichiers déplacés
     */
    function deplacerEnCorbeilleLot(ids) {
        const voulus = new Set(ids || []);
        if (voulus.size === 0) return 0;
        if (_refuseSiClos(cle('corbeilleFichiers'), 'Mettre à la corbeille')) return 0;   // #1140
        const fichiers = obtenirFichiersTravaux();
        const dateSuppression = new Date().toISOString();
        const restants = [];
        const deplaces = [];
        fichiers.forEach(f => {
            if (f && voulus.has(f.id)) deplaces.push(Object.assign({}, f, { dateSuppression }));
            else restants.push(f);
        });
        if (deplaces.length === 0) return 0;

        // Ajouter à la corbeille
        const corbeille = obtenirCorbeilleComplete();
        sauvegarderCorbeille(corbeille.concat(deplaces));

        // Retirer de la liste active (blobs intacts)
        sauvegarderFichiersTravaux(restants);

        return deplaces.length;
    }

    /**
     * Restaure un fichier depuis la corbeille
     * @param {string} id - ID du fichier
     * @returns {boolean} true si restauré
     */
    function restaurerDeCorbeille(id) {
        if (_refuseSiClos(cle('corbeilleFichiers'), 'Restaurer de la corbeille')) return false;   // #1140
        const corbeille = obtenirCorbeilleComplete();
        const index = corbeille.findIndex(f => f.id === id);
        if (index === -1) return false;

        // Retirer de la corbeille et enlever dateSuppression
        const fichier = Object.assign({}, corbeille[index]);
        delete fichier.dateSuppression;

        corbeille.splice(index, 1);
        sauvegarderCorbeille(corbeille);

        // Remettre dans la liste active
        const fichiers = obtenirFichiersTravaux();
        fichiers.push(fichier);
        sauvegarderFichiersTravaux(fichiers);

        return true;
    }

    /**
     * Supprime définitivement un fichier de la corbeille (blob + métadonnées)
     * @param {string} id - ID du fichier
     * @returns {Promise<boolean>}
     */
    async function supprimerDefinitivement(id) {
        if (_refuseSiClos(cle('corbeilleFichiers'), 'Supprimer définitivement')) return false;   // #1140, avant le blob
        // Supprimer le blob
        try {
            await supprimerBlob(id);
        } catch (e) {
            console.warn(`[Travaux-Stockage] Blob introuvable pour ${id}`);
        }
        // Supprimer la thumbnail IDB
        supprimerThumbnail(id).catch(function() {});

        // #572 — les annotations du fichier partent avec lui (elles restaient
        // orphelines en base, sans plus aucun fichier pour les lire).
        supprimerAnnotationsFichiers([id]);

        // Retirer de la corbeille
        const corbeille = obtenirCorbeilleComplete();
        const index = corbeille.findIndex(f => f.id === id);
        if (index !== -1) {
            corbeille.splice(index, 1);
            sauvegarderCorbeille(corbeille);
            return true;
        }
        return false;
    }

    /**
     * #572 — Retire les annotations des fichiers donnés (suppression définitive,
     * purge de la corbeille). N'écrit rien s'il n'y a rien à retirer.
     * @param {string[]} ids
     * @param {{discret?: boolean}} [options] - voir _signalerSiGeste
     * @returns {number} nombre d'annotations retirées
     */
    function supprimerAnnotationsFichiers(ids, options) {
        const cibles = new Set(ids || []);
        if (cibles.size === 0) return 0;
        const annotations = obtenirAnnotations();
        const restantes = annotations.filter(a => !(a && cibles.has(a.fichierId)));
        const retirees = annotations.length - restantes.length;
        if (retirees > 0) sauvegarderAnnotations(restantes, options);
        return retirees;
    }

    /**
     * Purge les fichiers expirés de la corbeille (> 30 jours)
     * @returns {Promise<number>} Nombre de fichiers purgés
     */
    async function purgerCorbeilleExpiree() {
        // #1140 (14 déc. 2026, décision de Grégoire, 5 h 58) : ouvrir un trimestre CLOS épargne sa corbeille.
        // C'était la seule écriture sans geste qui détruisait une donnée d'élève (copies et annotations).
        if (typeof estTrimestreArchive === 'function' && estTrimestreArchive()) return 0;   // global (trimestres.js)
        const corbeille = obtenirCorbeilleComplete();
        const maintenant = Date.now();
        const expirees = [];
        const restantes = [];

        for (const f of corbeille) {
            const dateSup = new Date(f.dateSuppression).getTime();
            if (maintenant - dateSup > DUREE_CORBEILLE_MS) {
                expirees.push(f);
            } else {
                restantes.push(f);
            }
        }

        if (expirees.length === 0) return 0;

        // #572 — leurs annotations aussi. Purge au démarrage : pas un geste (lot F).
        supprimerAnnotationsFichiers(expirees.map(f => f.id), { discret: true });

        // Supprimer les blobs expirés
        for (const f of expirees) {
            try {
                await supprimerBlob(f.id);
            } catch (e) {
                console.warn(`[Travaux-Stockage] Blob introuvable pour ${f.id}`);
            }
        }

        sauvegarderCorbeille(restantes, { discret: true });
        return expirees.length;
    }

    /**
     * Détruit définitivement les fichiers de corbeille DONNÉS (blobs + vignettes
     * + métadonnées).
     *
     * ⚠ #556 — LA LISTE EST OBLIGATOIRE, et c'est tout l'objet du correctif.
     * Cette fonction itérait `obtenirCorbeilleComplete()` puis terminait par
     * `sauvegarderCorbeille([])`, alors que son unique appelant — la modale
     * « Vider la corbeille ? » — n'annonce que la corbeille du groupe-cours
     * ACTIF (`obtenirCorbeille()`, filtrée). Les fichiers des AUTRES
     * groupes-cours du trimestre étaient donc détruits sans avoir jamais été
     * comptés à l'écran : perte définitive et silencieuse.
     * ⮕ Détruire toute la corbeille du trimestre reste possible, mais il faut
     * désormais le DEMANDER, en passant `obtenirCorbeilleComplete()`. Ce n'est
     * plus ce qu'on obtient par omission.
     *
     * @param {Array<Object>} fichiers - Les fichiers à détruire, c'est-à-dire
     *        exactement ceux qui ont été annoncés à l'utilisateur.
     * @returns {Promise<number>} Nombre de fichiers réellement retirés de la corbeille
     */
    async function viderCorbeille(fichiers) {
        if (!Array.isArray(fichiers)) {
            console.warn('[Travaux-Stockage] viderCorbeille appelée sans la liste des fichiers à détruire — aucune suppression (#556).');
            return 0;
        }
        if (fichiers.length === 0) return 0;
        if (_refuseSiClos(cle('corbeilleFichiers'), 'Vider la corbeille')) return 0;   // #1140, avant les blobs

        const aDetruire = new Set(fichiers.map(f => f.id));

        for (const f of fichiers) {
            try {
                await supprimerBlob(f.id);
            } catch (e) {
                console.warn(`[Travaux-Stockage] Blob introuvable pour ${f.id}`);
            }
            supprimerThumbnail(f.id).catch(function() {});
        }

        // Relecture APRÈS les await : un fichier mis en corbeille pendant les
        // suppressions de blobs doit survivre à la réécriture des métadonnées.
        const avant = obtenirCorbeilleComplete();
        const restantes = avant.filter(f => !aDetruire.has(f.id));
        sauvegarderCorbeille(restantes);
        return avant.length - restantes.length;
    }

    /* ===============================
       CYCLE DE VIE DES BLOBS
       =============================== */

    /**
     * Migration : ajoute blobStatut = 'present' aux fichiers existants sans ce champ
     */
    function migrerBlobStatut() {
        const fichiers = obtenirFichiersTravaux();
        let modifie = false;
        for (const f of fichiers) {
            if (!f.blobStatut) {
                f.blobStatut = 'present';
                modifie = true;
            }
        }
        if (modifie) {
            sauvegarderFichiersTravaux(fichiers, { discret: true });
        }
    }

    /**
     * Marque un fichier comme exporte
     * @param {string} fichierId - ID du fichier
     */
    function marquerExporte(fichierId) {
        const fichiers = obtenirFichiersTravaux();
        const f = fichiers.find(x => x.id === fichierId);
        if (f) {
            f.blobStatut = 'exporte';
            f.dateExport = new Date().toISOString();
            // Lot T de la 1.279 (règle de Grégoire, 17 déc. 2026) : à l'export du PDF, la copie fige le nom, le dessin
            // et la phrase de chacun de ses tampons. Le figé vit ICI, sur la métadonnée de la copie : il s'écrit avec
            // la marque d'export (une seule écriture), une copie annotée sans évaluation en a un aussi, et il voyage
            // avec elle (codex, Réserve). Ré-export : un tampon déjà figé garde son figé (`figerTamponsDeLaCopie`).
            if (window.travauxOutils && typeof window.travauxOutils.figerTamponsDeLaCopie === 'function') {
                const fige = window.travauxOutils.figerTamponsDeLaCopie(obtenirAnnotationFichier(fichierId), f.tamponsFiges, f.dateExport);
                if (fige) f.tamponsFiges = fige;
                else delete f.tamponsFiges;
            }
            sauvegarderFichiersTravaux(fichiers, { discret: true });
        }
    }

    /**
     * Lot T (1.279) — le figé des tampons d'une copie (`tamponsFiges`), ou null : copie jamais exportée depuis la
     * 1.279, ou sans tampon. Les lecteurs (écran, PDF, synthèse, rétroaction) le passent au résolveur de
     * travaux-outils.js. Une copie exportée avant la 1.279 n'en a pas et suit les réglages du moment.
     * @param {string} fichierId
     * @returns {{date: string, tampons: Object}|null}
     */
    function obtenirTamponsFiges(fichierId) {
        if (!fichierId) return null;
        const f = obtenirFichiersTravaux().find(x => x && x.id === fichierId);
        const fige = f && f.tamponsFiges;
        return (fige && typeof fige === 'object' && fige.tampons && typeof fige.tampons === 'object') ? fige : null;
    }


    /* ===============================
       MIGRATION THUMBNAILS
       =============================== */

    /**
     * Migration one-shot : extrait les thumbnailDataUrl de fichiersTravaux
     * et de la corbeille vers IDB keyvalue (cle thumbnail_{FT_id}).
     * Idempotente grace au flag _migration_thumbnails_done.
     */
    async function _migrerThumbnailsVersIDB() {
        if (db.getSync('_migration_thumbnails_done', false)) return;
        // 13 nov. 2026 : pas dans la démo. Elle y lisait les fichiers de la démo (le pack n'en porte aucun à migrer),
        // puis posait son témoin, qui est GLOBAL : les fichiers du vrai trimestre n'étaient alors jamais migrés, et une
        // clé changeait hors de la démo (banc `deux-temps-modeles-2026-11-13`). Elle passera hors de la démo.
        if (typeof estEnModeDemo === 'function' && estEnModeDemo()) return;

        var compteur = 0;

        // 1. Migrer fichiersTravaux
        var fichiers = obtenirFichiersTravaux();
        for (var i = 0; i < fichiers.length; i++) {
            if (fichiers[i].thumbnailDataUrl) {
                await db.set('thumbnail_' + fichiers[i].id, fichiers[i].thumbnailDataUrl);
                thumbnailCache.set(fichiers[i].id, fichiers[i].thumbnailDataUrl);
                fichiers[i].thumbnailDataUrl = '';
                compteur++;
            }
        }
        if (compteur > 0) {
            sauvegarderFichiersTravaux(fichiers, { discret: true });
        }

        // 2. Migrer la corbeille
        var compteurCorbeille = 0;
        var corbeille = obtenirCorbeilleComplete();
        for (var j = 0; j < corbeille.length; j++) {
            if (corbeille[j].thumbnailDataUrl) {
                await db.set('thumbnail_' + corbeille[j].id, corbeille[j].thumbnailDataUrl);
                thumbnailCache.set(corbeille[j].id, corbeille[j].thumbnailDataUrl);
                corbeille[j].thumbnailDataUrl = '';
                compteurCorbeille++;
            }
        }
        if (compteurCorbeille > 0) {
            sauvegarderCorbeille(corbeille, { discret: true });
        }

        db.setSync('_migration_thumbnails_done', true);

        if (compteur + compteurCorbeille > 0) {
            console.warn('[Travaux-Stockage] Migration thumbnails: ' + (compteur + compteurCorbeille) + ' miniature(s) extraite(s) vers IDB');
        }
    }

    /* ===============================
       INITIALISATION
       =============================== */

    async function initialiserStockageTravaux() {
        try {
            // Le store fichiers est désormais géré par db.js (MonitoragePedagogique v2)

            // Tenter de restaurer le FSAPI si disponible
            if (fsapiDisponible) {
                const restaure = await restaurerFSAPI();
                if (restaure) {
                }
            }

            // Demander le stockage persistant si disponible. La demande part SANS être attendue
            // (22 déc. 2026) : sous Firefox, persist() pose une invite et sa promesse reste en
            // attente tant que personne n'y répond ; attendue ici, elle retenait les migrations
            // et la corbeille, et Annoter comme Évaluer ne trouvaient plus les productions reçues.
            // Le résultat n'a jamais servi à la suite.
            if (navigator.storage && navigator.storage.persist) {
                try {
                    Promise.resolve(navigator.storage.persist()).catch(function (e) {
                        console.warn('[Travaux-Stockage] persist() indisponible :', e && e.message);
                    });
                } catch (ePersist) {
                    console.warn('[Travaux-Stockage] persist() indisponible :', ePersist && ePersist.message);
                }
            }

            // Migration blobStatut pour fichiers existants
            migrerBlobStatut();

            // Migration thumbnails : extraire vers IDB pour desaturer localStorage
            await _migrerThumbnailsVersIDB();

            // Purger les fichiers expirés de la corbeille (> 30 jours)
            purgerCorbeilleExpiree();

        } catch (error) {
            console.error('[Travaux-Stockage] Erreur initialisation:', error);
        }
    }

    // #892 — « Exporté » n'est posé que sur ce qui est réellement parti depuis
    // 1.142.17 (#891, 16 sept. 2026). Une marque plus ancienne ne garantit rien,
    // et le stock mal marqué chez les testeurs le reste : on ne s'y fie pas.
    const BORNE_MARQUE_EXPORT_FIABLE = new Date(2026, 8, 16).getTime();

    /**
     * #892 — Trie les copies qu'on peut retirer SANS RIEN PERDRE. Fonction pure.
     *
     * Une copie n'est proposée que si son fichier est sorti, et que la marque
     * qui le dit est fiable : `blobStatut === 'exporte'`, une `dateExport`
     * lisible, postérieure à la borne du 16 septembre 2026, et aucune
     * annotation posée APRÈS l'export (ce travail-là n'est pas dans le fichier
     * sorti). L'âge ne sert qu'à ordonner la liste.
     *
     * @param {Array} fichiers - métadonnées des copies (le groupe affiché)
     * @param {Array} annotations - annotations du trimestre
     * @returns {{ aRetirer: Array, marqueAncienne: Array }}
     */
    function selectionnerCopiesARetirer(fichiers, annotations) {
        const derniereAnnotation = {};
        (annotations || []).forEach(a => {
            const t = Date.parse(a && a.dateModification);
            if (a && a.fichierId && !isNaN(t)) {
                derniereAnnotation[a.fichierId] = Math.max(derniereAnnotation[a.fichierId] || 0, t);
            }
        });

        const aRetirer = [];
        const marqueAncienne = [];
        (fichiers || []).forEach(f => {
            if (!f || f.blobStatut !== 'exporte') return;
            const exporteLe = Date.parse(f.dateExport);
            if (isNaN(exporteLe)) return;
            if (exporteLe < BORNE_MARQUE_EXPORT_FIABLE) {
                marqueAncienne.push(f);
                return;
            }
            if ((derniereAnnotation[f.id] || 0) > exporteLe) return;
            aRetirer.push(f);
        });

        aRetirer.sort((a, b) => Date.parse(a.dateExport) - Date.parse(b.dateExport));
        return { aRetirer: aRetirer, marqueAncienne: marqueAncienne };
    }

    /**
     * Retire des copies déjà exportées (blob, vignette, métadonnées).
     *
     * #892 — la garde est ICI, dans l'écrivain : chaque id est repassé par
     * `selectionnerCopiesARetirer` sur le stock relu au moment d'effacer. Un id
     * qui n'est pas (ou plus) une copie exportée est ignoré, quel que soit
     * l'appelant : cette fonction ne peut pas effacer un fichier non exporté.
     *
     * @param {Array} fichiersArchives - IDs des copies à retirer
     * @returns {Promise<number>} Nombre de fichiers supprimes
     */
    async function nettoyerFichiersArchives(fichiersArchives) {
        const permis = new Set(
            selectionnerCopiesARetirer(obtenirFichiersTravaux(), obtenirAnnotations()).aRetirer.map(f => f.id)
        );
        let supprimes = 0;
        for (const id of (fichiersArchives || [])) {
            if (!permis.has(id)) {
                console.warn(`[Travaux-Stockage] Nettoyage refusé pour ${id} : copie non exportée`);
                continue;
            }
            try {
                if (await supprimerFichierTravail(id, { archivage: true })) supprimes++;   // #1140 : permis en trimestre clos
            } catch (e) {
                console.warn(`[Travaux-Stockage] Erreur nettoyage ${id}:`, e);
            }
        }
        return supprimes;
    }

    /* ===============================
       EXPORTS GLOBAUX
       =============================== */

    window.travauxStockage = {
        initialiser: initialiserStockageTravaux,
        // Blobs
        stockerBlob: stockerBlob,
        recupererBlob: recupererBlob,
        supprimerBlob: supprimerBlob,
        listerBlobsEtudiant: listerBlobsEtudiant,
        // Metadonnees
        obtenirFichiersTravaux: obtenirFichiersTravaux,
        obtenirFichiersGroupeActif: obtenirFichiersGroupeActif,
        obtenirFichiersAffiches: obtenirFichiersAffiches, // #1013
        ajouterFichierTravail: ajouterFichierTravail,
        supprimerFichierTravail: supprimerFichierTravail,
        obtenirFichiersEtudiant: obtenirFichiersEtudiant,
        obtenirFichiersProduction: obtenirFichiersProduction,
        obtenirFichierParId: obtenirFichierParId,
        mettreAJourFichier: mettreAJourFichier,
        mettreAJourFichiersBatch: mettreAJourFichiersBatch,
        reassocierFichier: reassocierFichier,
        reassocierFichiersBatch: reassocierFichiersBatch,
        // Miniatures — generation
        genererMiniatureImage: genererMiniatureImage,
        genererMiniaturePDF: genererMiniaturePDF,
        // Miniatures — stockage IDB
        stockerThumbnail: stockerThumbnail,
        obtenirThumbnail: obtenirThumbnail,
        obtenirThumbnailSync: obtenirThumbnailSync,
        supprimerThumbnail: supprimerThumbnail,
        chargerThumbnailsConteneur: chargerThumbnailsConteneur,
        prechargerThumbnails: prechargerThumbnails,
        // Quota
        estimerQuota: estimerQuota,
        lireStockageProtege: lireStockageProtege,
        direStockageProtege: direStockageProtege,
        lireOuvertureSansReseau: lireOuvertureSansReseau,
        direOuvertureSansReseau: direOuvertureSansReseau,
        statistiquesFichiers: statistiquesFichiers,
        // Annotations
        obtenirAnnotations: obtenirAnnotations,
        obtenirAnnotationFichier: obtenirAnnotationFichier,
        sauvegarderAnnotationFichier: sauvegarderAnnotationFichier,
        reindexerPagesAnnotation: reindexerPagesAnnotation,   // #1075, point 7
        reporterAnnotationsPages: reporterAnnotationsPages,
        // FSAPI
        estFSAPIDisponible: estFSAPIDisponible,
        estFSAPIActif: estFSAPIActif,
        dossierEnJeu: dossierEnJeu,   // T4 : le dossier sert-il ? (jamais en démo)
        configurerRepertoireFSAPI: configurerRepertoireFSAPI,
        // Nettoyage
        selectionnerCopiesARetirer: selectionnerCopiesARetirer,
        nettoyerFichiersArchives: nettoyerFichiersArchives,
        // Cycle de vie des blobs
        marquerExporte: marquerExporte,
        obtenirTamponsFiges: obtenirTamponsFiges,   // lot T (1.279)
        // Sauvegarde (expose pour reimport)
        sauvegarderFichiersTravaux: sauvegarderFichiersTravaux,
        // Corbeille
        obtenirCorbeille: obtenirCorbeille,
        deplacerEnCorbeille: deplacerEnCorbeille,
        deplacerEnCorbeilleLot: deplacerEnCorbeilleLot,
        restaurerDeCorbeille: restaurerDeCorbeille,
        supprimerDefinitivement: supprimerDefinitivement,
        supprimerAnnotationsFichiers: supprimerAnnotationsFichiers,   // #572
        purgerCorbeilleExpiree: purgerCorbeilleExpiree,
        viderCorbeille: viderCorbeille
    };

})();
