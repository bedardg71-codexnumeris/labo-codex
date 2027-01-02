/* ===============================
   MODULE: TRAVAUX - VISIONNEUSE
   Rendu PDF (PDF.js) et images, zoom/pan, navigation pages

   DEPENDANCES:
   - libs/pdf.min.js (PDF.js)
   - travaux-stockage.js (recupererBlob)
   =============================== */

(function() {
    'use strict';

    /* ===============================
       CONSTANTES
       =============================== */

    const ZOOM_MIN = 0.25;
    const ZOOM_MAX = 4.0;
    const ZOOM_PAS = 0.1;
    // Zoom molette/trackpad : le facteur suit l'AMPLITUDE du geste (deltaY).
    // Avant, un pas fixe de 3 % par evenement ignorait deltaY. MESURE au trackpad
    // Chrome/macOS le 31 aout 2026 : un pincement de 834 ms emmenait le zoom de
    // 50 % a 227 %, soit x4,5 -- le zoom courait plus vite que les doigts.
    // CALCULE depuis cette mesure (et non observe) : ~51 evenements pour ce geste,
    // |deltaY| median 0,80, donc une somme d'amplitude d'environ 41. A 0,025, le
    // meme geste rend x2,8. Baisser cette constante ralentit proportionnellement :
    // 0,015 rendrait x1,8. Calee a l'usage par Gregoire, pas depuis un ideal.
    const ZOOM_SENSIBILITE_MOLETTE = 0.025;
    // Borne par evenement : une molette de souris envoie des deltaY de ~100,
    // qui donneraient un facteur x12 d'un seul cran sans ce plafond.
    const ZOOM_FACTEUR_MAX_EVENEMENT = 1.25;
    const ZOOM_DEFAUT = 1.0;
    const ZOOM_FIT = 'fit'; // Ajuster a la fenetre
    const ZOOM_FIT_WIDTH = 'fit-width';   // Pleine largeur
    const ZOOM_FIT_HEIGHT = 'fit-height'; // Pleine hauteur
    const ZOOM_FILL_WIDTH = 'fill-width'; // Toute la largeur libre, sans marge (« Optimiser l'espace », 1.278)
    const MODES_AJUSTES = [ZOOM_FIT, ZOOM_FIT_WIDTH, ZOOM_FIT_HEIGHT, ZOOM_FILL_WIDTH];

    /* ===============================
       ETAT DU MODULE
       =============================== */

    let fichierActuel = null;       // Metadonnees du fichier ouvert
    let ouvertSansFichier = null;   // #1028 : la copie ouverte n'a pas son fichier ('archives' | 'manquant' | 'introuvable')
    let pdfDocument = null;         // Instance PDF.js
    let pageActuelle = 1;
    let nombrePagesTotal = 1;
    let zoomActuel = ZOOM_DEFAUT;
    let modeZoom = ZOOM_FIT;        // 'fit' ou valeur numerique
    let canvasDocument = null;       // Canvas de rendu
    let ctxDocument = null;
    let conteneurVisionneuse = null;
    let enRendu = false;

    // Contexte externe (injection par module Modelisation)
    let contextExterne = null; // { canvasDocument } — injecte par module externe

    // Cache de pre-rendu pour pages adjacentes
    const cachePages = new Map(); // Map<numPage, {canvas, scale}>
    const MAX_CACHE_PAGES = 5;

    // Dimensions originales du document (avant zoom)
    let dimensionsOriginales = { w: 0, h: 0 };

    // LA POSITION DE LECTURE (1.280, lot 1 ; demande de Grégoire du 17 déc. 2026). Pour chaque copie ouverte pendant la
    // séance : la page où on l'a quittée, le zoom choisi à la main, et, page par page, l'endroit qu'on y lisait. Revenir
    // sur une page ou sur une copie y ramène, au lieu de recentrer la page ou de remonter en haut de la page 1.
    // En mémoire seulement : perdue au rechargement de l'app, jamais écrite chez l'utilisateur.
    // Map<fichierId, { page, zoomManuel: number|null, pages: Map<numPage, { fx, fy }> }>
    const memoireLecture = new Map();

    /* ===============================
       INITIALISATION PDF.js
       =============================== */

    // Chemin servi du worker PDF.js. Le garde pre-commit et release.mjs (#602)
    // lisent l'affectation de workerSrc ci-dessous : la garder litterale.
    const CHEMIN_WORKER_PDF = 'libs/pdf.worker.min.js?v=3.11.174';   // #602 : la version de PDF.js, comme pdf.min.js

    // Promesse du worker charge UNE fois pour la vie de l'onglet. Un echec
    // n'y reste jamais : elle est remise a null pour que l'essai suivant
    // redemande le fichier (voir assurerWorkerPDF).
    let promesseWorkerPDF = null;

    /**
     * Configure PDF.js worker
     */
    function configurerPDFjs() {
        if (typeof pdfjsLib !== 'undefined') {
            if (!promesseWorkerPDF) {
                pdfjsLib.GlobalWorkerOptions.workerSrc = 'libs/pdf.worker.min.js?v=3.11.174';
            }
            // Precharge sans attendre ni signaler : a l'entree du module la
            // session est le plus souvent fraiche. Un echec ici est repris,
            // et dit, par ouvrirPDF.
            assurerWorkerPDF().catch(() => {});
        } else {
            console.warn('[Travaux-Visionneuse] PDF.js non disponible');
        }
    }

    /**
     * Charge le worker PDF.js une seule fois et le sert ensuite depuis la
     * memoire (URL blob, permise par worker-src de la CSP).
     *
     * POURQUOI (bug du 17 sept. 2026) : PDF.js cree un Worker par document
     * ouvert, donc redemande libs/pdf.worker.min.js au serveur a CHAQUE copie
     * (libs/ est revalide, netlify.toml). Onglet ouvert depuis des heures,
     * session Cloudflare Access expiree ou reseau coupe : la requete echoue,
     * PDF.js tente son repli (« fake worker »), qui echoue aussi — et PDF.js
     * MEMORISE cet echec (_setupFakeWorkerGlobal garde la promesse rejetee) :
     * plus aucun PDF ne s'ouvre jusqu'au rechargement de la page.
     * Ici le fichier est demande par fetch AVANT tout getDocument : s'il ne
     * vient pas, PDF.js n'est pas appele, rien n'est memorise, et le prochain
     * essai repart de zero. S'il vient, les neuf appelants de getDocument
     * (visionneuse, import, export, vignettes) n'ont plus besoin du reseau.
     *
     * @returns {Promise<boolean>} resolue quand workerSrc pointe le worker charge
     */
    function assurerWorkerPDF() {
        // Ouverture par double-clic : fetch est refuse sur file://, et le repli
        // de PDF.js (balise script) y fonctionne sans reseau. Ne rien changer.
        if (location.protocol === 'file:') return Promise.resolve(true);
        if (typeof pdfjsLib === 'undefined') return Promise.reject(new Error('PDF.js non disponible'));

        if (!promesseWorkerPDF) {
            promesseWorkerPDF = fetch(CHEMIN_WORKER_PDF)
                .then(reponse => {
                    // Une page de connexion rendue a la place du script repond
                    // parfois 200 : le type de contenu departage.
                    const type = reponse.headers.get('content-type') || '';
                    if (!reponse.ok || !/javascript/i.test(type)) {
                        throw new Error('Worker PDF.js non servi (' + reponse.status + ')');
                    }
                    return reponse.blob();
                })
                .then(blob => {
                    pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(blob);
                    return true;
                })
                .catch(erreur => {
                    promesseWorkerPDF = null;
                    throw erreur;
                });
        }
        return promesseWorkerPDF;
    }

    /* ===============================
       OUVERTURE FICHIER
       =============================== */

    /**
     * Ouvre un fichier dans la visionneuse
     * @param {string} fichierId - ID du fichier travail
     * @returns {Promise<boolean>} true si ouvert avec succes
     */
    async function ouvrirFichier(fichierId) {
        const fichier = travauxStockage.obtenirFichierParId(fichierId);
        if (!fichier) {
            console.error('[Travaux-Visionneuse] Fichier introuvable:', fichierId);
            return false;
        }

        // La copie qu'on quitte garde l'endroit où on la lisait — tant qu'elle est encore à l'écran.
        noterLecture();

        // Recuperer le blob
        let blob = null;
        try { blob = await travauxStockage.recupererBlob(fichierId); } catch (e) {
            console.warn('[Travaux-Visionneuse] Lecture du fichier refusée :', fichierId, e && e.message || e);
        }
        if (!blob) {
            // #1028 (verdict de Cowork) : une copie SANS FICHIER — aux archives, manquante ou
            // introuvable — s'ouvre quand même et le dit. Jamais la copie précédente laissée à
            // l'écran : « Évaluer » s'enchaînait sur elle (une note sur la mauvaise copie).
            const raison = (window.ReserveCopies && window.ReserveCopies.estAuxArchives(fichierId)) ? 'archives'
                : (fichier.blobStatut === 'manquant' ? 'manquant' : 'introuvable');
            ouvrirSansFichier(fichier, raison);
            return true;
        }

        // 🔧 FIX (5 mars 2026) : Nettoyer l'ancien document PDF et le cache de pages
        // avant d'ouvrir le nouveau fichier, pour éviter un flash de contenu stale.
        if (pdfDocument) {
            try { pdfDocument.cleanup(); } catch (_) { console.warn('[Visionneuse] PDF cleanup skipped:', _.message || _); }
            pdfDocument = null;
        }
        cachePages.clear();

        fichierActuel = fichier;
        ouvertSansFichier = null;
        pageActuelle = 1;
        modeZoom = ZOOM_FIT;
        const pageDepart = _reprendreZoomEtPage(fichier.id);
        afficherBandeauImagePerdue(false);

        // 3 sept. 2026 (codes par grille, lot 2) — AVANT le premier rendu de
        // page : la palette des codes et leur dessin sur la copie suivent la grille
        // de CETTE copie (`travaux-outils.js`, `_poserGrilleCourante`). Le pendant
        // de `travaux-fichier-ferme`, émis à la fermeture.
        window.dispatchEvent(new CustomEvent('travaux-fichier-ouvert', { detail: { fichier: fichier } }));

        if (fichier.typeMIME === 'application/pdf') {
            await ouvrirPDF(blob, pageDepart);
        } else if (fichier.typeMIME.startsWith('image/')) {
            await ouvrirImage(blob);
        }

        mettreAJourNavigation();
        replacerLecture();
        // Replacer après que le layout soit finalisé (PDF/image async)
        // Double requestAnimationFrame pour attendre le rendu complet
        requestAnimationFrame(() => { requestAnimationFrame(() => replacerLecture()); });
        return true;
    }

    /** #1028 — Ce que dit la page d'une copie sans fichier qui n'est pas aux archives. */
    const MOTS_SANS_FICHIER = {
        manquant: 'Fichier manquant — rouvre le codex après avoir libéré de l\'espace',
        introuvable: 'Le fichier de cette production est introuvable.'
    };

    /**
     * Les mots d'une copie sans fichier. Dans un trimestre anonymisé, « manquant » n'est pas un import incomplet :
     * le fichier a été retiré exprès, et la page le dit (mots d'`AnonymiserTrimestre`).
     */
    function motsSansFichier(raison) {
        const AT = window.AnonymiserTrimestre;
        if (raison === 'manquant' && AT && AT.actifEstAnonymise()) return AT.MOTS.production.message;
        return MOTS_SANS_FICHIER[raison];
    }

    /**
     * #1028 — Une copie sans fichier : l'ancienne copie et ses annotations quittent l'écran
     * (« travaux-fichier-ferme »), celle-ci devient la copie ouverte, et la page dit pourquoi
     * son fichier n'est pas là. Aucune page n'est rendue : aucune annotation n'est dessinée.
     * @param {Object} fichier - la fiche de la copie
     * @param {string} raison - 'archives' | 'manquant' | 'introuvable'
     */
    function ouvrirSansFichier(fichier, raison) {
        afficherBandeauImagePerdue(false);
        if (pdfDocument) {
            try { pdfDocument.cleanup(); } catch (_) { console.warn('[Visionneuse] PDF cleanup skipped:', _.message || _); }
            pdfDocument = null;
        }
        cachePages.clear();
        window.dispatchEvent(new CustomEvent('travaux-fichier-ferme'));
        fichierActuel = fichier;
        ouvertSansFichier = raison;
        pageActuelle = 1;
        nombrePagesTotal = 1;
        modeZoom = ZOOM_FIT;
        window.dispatchEvent(new CustomEvent('travaux-fichier-ouvert', { detail: { fichier: fichier } }));
        if (raison === 'archives') {
            const RC = window.ReserveCopies;
            const t = RC.trimestreDeLaCopie(fichier.id);
            const lignes = RC.MOTS.copie.message(RC.nomDuTrimestre(t)).split('\n');
            afficherErreur(RC.MOTS.copie.etiquette, null, { couleur: '#495057', lignes: lignes });
        } else if (raison === 'manquant' && window.AnonymiserTrimestre && window.AnonymiserTrimestre.actifEstAnonymise()) {
            // Retirée exprès à l'anonymisation : un titre et la phrase sur plusieurs lignes, en gris comme « Aux archives ».
            const P = window.AnonymiserTrimestre.MOTS.production;
            afficherErreur(P.etiquette, null, { couleur: '#495057', lignes: [P.message] });
        } else {
            afficherErreur(motsSansFichier(raison));
        }
        mettreAJourNavigation();
    }

    /**
     * #1233 (5 nov. 2026) — Une page de cette copie a perdu son image (`PdfImagePerdue`).
     * Mots proposés, à Grégoire en fin de file avec les Nouvelles.
     */
    const MOTS_IMAGE_PERDUE = {
        message: 'Une page de cette production s\'affiche blanche : sa photo est encore dans le fichier, mais mal enregistrée.',
        bouton: 'Réparer la production'
    };

    /**
     * Le message de la copie ouverte dont une page a perdu son image, avec le geste qui
     * la répare (`travauxUI.reparerImagePerdue`). Retiré à chaque ouverture et fermeture.
     * @param {boolean} visible
     */
    function afficherBandeauImagePerdue(visible) {
        document.querySelectorAll('.travaux-bandeau-image-perdue').forEach((b) => b.remove());
        if (!visible) return;
        const conteneur = _obtenirConteneurZoom();
        // Pas dans la vue côte à côte du formulaire d'évaluation : la réparation rouvre la copie
        // dans Annoter, ce qui ferait quitter un formulaire peut-être non enregistré (relecture neuve).
        if (!conteneur || conteneur.id === 'travaux-split-document-container') return;
        const bandeau = document.createElement('div');
        bandeau.className = 'alerte alerte-attention travaux-bandeau-image-perdue';
        bandeau.setAttribute('role', 'status');
        const texte = document.createElement('span');
        texte.textContent = MOTS_IMAGE_PERDUE.message;
        const bouton = document.createElement('button');
        bouton.type = 'button';
        bouton.className = 'btn btn-principal';
        bouton.dataset.action = 'travauxUI.reparerImagePerdue';
        bouton.textContent = MOTS_IMAGE_PERDUE.bouton;
        bandeau.append(texte, bouton);
        const barre = conteneur.querySelector(':scope > .annot-toolbar');
        if (barre) barre.after(bandeau);
        else conteneur.prepend(bandeau);
    }

    /**
     * Ouvre un PDF dans la visionneuse
     * @param {Blob} blob - Le blob PDF
     * @param {number} [pageDepart] - La page à montrer d'abord (1 par défaut)
     */
    async function ouvrirPDF(blob, pageDepart) {
        if (typeof pdfjsLib === 'undefined') {
            afficherErreur('PDF.js non disponible');
            return;
        }

        // try/catch pour gerer les rejets de pdfjsLib.getDocument :
        // PDF corrompu (InvalidPDFException), chiffre (PasswordException),
        // worker non charge (MissingPDFException). Sans ce catch, la rejection
        // remontait dans ouvrirFichier qui avait deja mis fichierActuel et
        // efface pdfDocument -> etat incoherent (claim un fichier ouvert avec
        // pdfDocument === null) sans erreur visible. Symetrie avec ouvrirImage
        // qui gere son img.onerror via afficherErreur.
        // Le worker d'abord, et HORS du try ci-dessous : s'il ne charge pas,
        // getDocument n'est pas appele (PDF.js memoriserait l'echec) et le
        // message dit quoi faire — ce n'est pas la copie qui est en cause.
        try {
            await assurerWorkerPDF();
        } catch (e) {
            console.error('[Travaux-Visionneuse] Worker PDF.js non charge:', e);
            pdfDocument = null;
            fichierActuel = null;
            afficherErreur('Lecteur PDF non chargé', 'Vérifie la connexion, puis recharge la page.');
            return;
        }

        try {
            const arrayBuffer = await blob.arrayBuffer();
            // #1233 — AVANT getDocument, qui transfère le tampon au worker.
            afficherBandeauImagePerdue(!contextExterne && typeof PdfImagePerdue !== 'undefined'
                && PdfImagePerdue.aLeDefaut(new Uint8Array(arrayBuffer)));
            pdfDocument = await pdfjsLib.getDocument({ data: arrayBuffer, isEvalSupported: false }).promise;
            nombrePagesTotal = pdfDocument.numPages;
            // La page où la copie avait été quittée (position de lecture), bornée au document ; sinon la première.
            await rendrePage(Math.min(Math.max(parseInt(pageDepart, 10) || 1, 1), nombrePagesTotal));
        } catch (e) {
            console.error('[Travaux-Visionneuse] Erreur ouverture PDF:', e);
            pdfDocument = null;
            fichierActuel = null;
            afficherErreur('Erreur ouverture PDF');
        }
    }

    /**
     * Ouvre une image dans la visionneuse
     * @param {Blob} blob - Le blob image
     */
    async function ouvrirImage(blob) {
        pdfDocument = null;
        nombrePagesTotal = 1;

        return new Promise((resolve) => {
            const img = new Image();
            const url = URL.createObjectURL(blob);

            img.onload = () => {
                URL.revokeObjectURL(url);
                rendreImage(img);
                resolve();
            };

            img.onerror = () => {
                URL.revokeObjectURL(url);
                afficherErreur('Erreur chargement image');
                resolve();
            };

            img.src = url;
        });
    }

    /* ===============================
       RENDU
       =============================== */

    /**
     * Rend une page PDF sur le canvas
     * @param {number} numPage - Numero de page (1-indexed)
     */
    async function rendrePage(numPage) {
        if (!pdfDocument || enRendu) return;
        if (numPage < 1 || numPage > nombrePagesTotal) return;

        enRendu = true;
        pageActuelle = numPage;

        try {
            const page = await pdfDocument.getPage(numPage);

            // Stocker les dimensions originales (avant zoom)
            const viewportOriginal = page.getViewport({ scale: 1 });
            dimensionsOriginales = { w: viewportOriginal.width, h: viewportOriginal.height };

            const zoomEffectif = calculerZoomEffectif(page);
            const viewport = page.getViewport({ scale: zoomEffectif });

            // Verifier le cache
            const cached = cachePages.get(numPage);
            initialiserCanvas();

            if (cached && cached.scale === zoomEffectif) {
                // Utiliser la page pre-rendue
                canvasDocument.width = cached.canvas.width;
                canvasDocument.height = cached.canvas.height;
                ctxDocument.drawImage(cached.canvas, 0, 0);
            } else {
                // Rendre la page normalement
                canvasDocument.width = viewport.width;
                canvasDocument.height = viewport.height;
                await page.render({
                    canvasContext: ctxDocument,
                    viewport: viewport
                }).promise;
            }

            // Notifier pour l'overlay d'annotation
            window.dispatchEvent(new CustomEvent('travaux-page-rendue', {
                detail: {
                    page: numPage,
                    width: viewport.width,
                    height: viewport.height,
                    scale: zoomEffectif
                }
            }));

            // Pre-rendre les pages adjacentes en arriere-plan
            preRendreAdjacentes(numPage, zoomEffectif).catch(err => {
                console.warn('[Travaux-Visionneuse] Erreur pré-rendu adjacentes:', err);
            });

        } catch (e) {
            console.error('[Travaux-Visionneuse] Erreur rendu page:', e);
        }

        enRendu = false;
        mettreAJourNavigation();
    }

    /**
     * Pre-rend les pages adjacentes dans des canvas hors-ecran
     * @param {number} numPage - Page courante
     * @param {number} scale - Echelle de rendu
     */
    async function preRendreAdjacentes(numPage, scale) {
        if (!pdfDocument) return;

        // Nettoyer le cache si trop grand
        if (cachePages.size > MAX_CACHE_PAGES) {
            const pagesToKeep = new Set([numPage, numPage - 1, numPage + 1]);
            for (const key of cachePages.keys()) {
                if (!pagesToKeep.has(key)) {
                    cachePages.delete(key);
                }
            }
        }

        const pagesToRender = [];
        if (numPage + 1 <= nombrePagesTotal && !cachePages.has(numPage + 1)) {
            pagesToRender.push(numPage + 1);
        }
        if (numPage - 1 >= 1 && !cachePages.has(numPage - 1)) {
            pagesToRender.push(numPage - 1);
        }

        for (const num of pagesToRender) {
            try {
                const page = await pdfDocument.getPage(num);
                const viewport = page.getViewport({ scale: scale });
                const offscreen = document.createElement('canvas');
                offscreen.width = viewport.width;
                offscreen.height = viewport.height;
                const ctx = offscreen.getContext('2d');

                await page.render({ canvasContext: ctx, viewport: viewport }).promise;
                cachePages.set(num, { canvas: offscreen, scale: scale });
            } catch (e) {
                // Silencieux - le pre-rendu n'est pas critique
            }
        }
    }

    /**
     * Rend une image sur le canvas
     * @param {HTMLImageElement} img - L'image chargee
     */
    function rendreImage(img) {
        initialiserCanvas();
        // 27 déc. 2026 (onglet Animation) : l'image peut finir de charger APRÈS que l'écran a rendu la visionneuse
        // (on touche « Animation », le tableau blanc rouvre son document, on repart aussitôt). Plus de canevas : rien à dessiner.
        if (!canvasDocument) return;

        // Stocker les dimensions originales (avant zoom)
        dimensionsOriginales = { w: img.naturalWidth || img.width, h: img.naturalHeight || img.height };

        const zoomEffectif = calculerZoomImage(img);
        const w = img.width * zoomEffectif;
        const h = img.height * zoomEffectif;

        canvasDocument.width = w;
        canvasDocument.height = h;
        ctxDocument.drawImage(img, 0, 0, w, h);

        // Stocker l'image pour re-rendu lors du zoom
        canvasDocument._imageSource = img;

        window.dispatchEvent(new CustomEvent('travaux-page-rendue', {
            detail: {
                page: 1,
                width: w,
                height: h,
                scale: zoomEffectif
            }
        }));

        mettreAJourNavigation();
    }

    /**
     * Calcule le zoom effectif pour un PDF
     * @param {Object} page - Page PDF.js
     * @returns {number} Scale a appliquer
     */
    function calculerZoomEffectif(page) {
        if (MODES_AJUSTES.indexOf(modeZoom) === -1) {
            return zoomActuel;
        }

        const viewport = page.getViewport({ scale: 1.0 });
        const conteneur = _obtenirConteneurZoom();
        if (!conteneur) return 1.0;
        zoomActuel = _zoomAjuste(conteneur, viewport.width, viewport.height);
        return zoomActuel;
    }

    /**
     * LA COPIE GARDE SA TAILLE D'OUVERTURE (consigne du 2 nov. 2026). Depuis que la zone de travail tient dans l'écran
     * (`_garderVisionneuseDansEcran`, travaux-ui.js, 1er nov.), son cadre est plus court de ce qui l'entoure : ajusté à
     * cette hauteur, le document s'ouvrait 43 % plus étroit (212 px contre 373 à 1280 × 720). En Annoter et en Évaluer,
     * hors plein écran, la hauteur d'ajustement est donc celle qu'avait le cadre dans la 1.229.0 — la zone y mesurait
     * `calc(100vh - 120px)`, 400 px au moins ; ce qui dépasse le cadre se parcourt dans le cadre, comme après un zoom.
     * Depuis le 3 nov. 2026, la page défile de nouveau et la zone remplit l'écran sous la navigation : le cadre réel est
     * d'ordinaire plus haut que celui de la 1.229.0, et c'est lui qui sert ; la hauteur de la 1.229.0 reste un plancher,
     * pour un écran où la navigation collée est haute. `innerHeight` tient lieu de `100vh`.
     * Ailleurs (Modélisation, plein écran), le cadre réel sert, comme avant.
     * @param {HTMLElement} conteneur
     * @returns {number} La hauteur, en px, à laquelle ajuster le document (marge retirée).
     */
    function _hauteurAjustement(conteneur) {
        const hauteurCadre = conteneur.clientHeight - 40;
        const zone = conteneur.closest('.travaux-visionneuse-layout');
        if (!zone || conteneur.closest('.travaux-plein-ecran')) return hauteurCadre;
        const hauteurZone1229 = Math.max(400, window.innerHeight - 120);
        return hauteurCadre + Math.max(0, hauteurZone1229 - zone.clientHeight);
    }

    /**
     * La largeur que la disposition optimisée garde aux palettes rangées (1.276, lot B) : `--disposition-reserve`, posée
     * sur la zone par `travauxDisposition`. Zéro partout ailleurs : sans elle, « pleine largeur » glisserait la copie sous les palettes.
     */
    function _largeurReservee(conteneur) {
        const zone = conteneur.querySelector('.travaux-zone-canvas');
        return zone ? (parseFloat(getComputedStyle(zone).getPropertyValue('--disposition-reserve')) || 0) : 0;
    }

    /**
     * Toute la largeur libre pour la copie (1.278) : celle du cadre qui la porte, que la réserve des palettes rangées a
     * déjà raccourci (`margin` posée par `.disposition-reserve-*`) et dont la barre de défilement, s'il y en a une, est
     * déjà retranchée. Aucune marge : la copie va d'un bord à l'autre. Sans cadre connu, le calcul de « pleine largeur ».
     */
    function _largeurLibre(conteneur) {
        const cadre = conteneur.querySelector('.travaux-canvas-container');
        return cadre && cadre.clientWidth > 0 ? cadre.clientWidth : conteneur.clientWidth - _largeurReservee(conteneur);
    }

    /**
     * L'échelle des modes d'ajustement, pour un document de `largeur` × `hauteur` à l'échelle 1.
     * La hauteur d'ajustement (`_hauteurAjustement`) ne fait jamais déborder le document en largeur au-delà de ce que
     * le cadre réel faisait déjà.
     */
    function _zoomAjuste(conteneur, largeur, hauteur) {
        const echelleLargeur = (conteneur.clientWidth - 40 - _largeurReservee(conteneur)) / largeur; // marge
        const echelleCadre = (conteneur.clientHeight - 40) / hauteur;
        const echelleHauteur = Math.max(echelleCadre, Math.min(_hauteurAjustement(conteneur) / hauteur, echelleLargeur));
        if (modeZoom === ZOOM_FILL_WIDTH) return Math.min(_largeurLibre(conteneur) / largeur, ZOOM_MAX);
        if (modeZoom === ZOOM_FIT_WIDTH) return Math.min(echelleLargeur, ZOOM_MAX);
        if (modeZoom === ZOOM_FIT_HEIGHT) return Math.min(echelleHauteur, ZOOM_MAX);
        return Math.min(echelleLargeur, echelleHauteur, 2.0); // cap a 2x
    }

    /**
     * Retourne le conteneur de référence pour le calcul de zoom.
     */
    function _obtenirConteneurZoom() {
        return conteneurVisionneuse || document.getElementById('travaux-conteneur-document');
    }

    /**
     * Calcule le zoom effectif pour une image
     * @param {HTMLImageElement} img - L'image
     * @returns {number} Scale a appliquer
     */
    function calculerZoomImage(img) {
        if (MODES_AJUSTES.indexOf(modeZoom) === -1) {
            return zoomActuel;
        }

        const conteneur = _obtenirConteneurZoom();
        if (!conteneur) return 1.0;
        zoomActuel = _zoomAjuste(conteneur, img.width, img.height);
        return zoomActuel;
    }

    /**
     * Initialise ou recupere le canvas de rendu
     * Toujours rafraichir depuis le DOM (le HTML peut etre regenere)
     */
    function initialiserCanvas() {
        if (contextExterne && contextExterne.canvasDocument) {
            canvasDocument = contextExterne.canvasDocument;
        } else {
            canvasDocument = document.getElementById('travaux-canvas-document');
        }
        if (canvasDocument) {
            ctxDocument = canvasDocument.getContext('2d');
        }
    }

    /**
     * Affiche un message d'erreur dans la visionneuse
     * @param {string} message - Le message d'erreur
     */
    function afficherErreur(message, precision, options) {
        initialiserCanvas();
        if (!canvasDocument) return;

        // #1028 : `options.lignes` (un texte en plusieurs lignes, coupé à la largeur) et
        // `options.couleur` (une information, pas une erreur).
        const lignes = [];
        if (options && Array.isArray(options.lignes)) {
            ctxDocument.font = '13px sans-serif';
            options.lignes.forEach(function(texte) {
                let courante = '';
                String(texte).split(' ').forEach(function(mot) {
                    const essai = courante ? courante + ' ' + mot : mot;
                    if (courante && ctxDocument.measureText(essai).width > 440) { lignes.push(courante); courante = mot; }
                    else courante = essai;
                });
                if (courante) lignes.push(courante);
            });
        }
        const largeur = lignes.length ? 480 : 400;
        const hauteur = lignes.length ? Math.max(200, 90 + lignes.length * 20) : 200;
        canvasDocument.width = largeur;
        canvasDocument.height = hauteur;
        ctxDocument.fillStyle = '#f8f9fa';
        ctxDocument.fillRect(0, 0, largeur, hauteur);
        ctxDocument.fillStyle = (options && options.couleur) || '#dc3545';
        ctxDocument.font = '16px sans-serif';
        ctxDocument.textAlign = 'center';
        if (lignes.length) {
            ctxDocument.fillText(message, largeur / 2, 50);
            ctxDocument.font = '13px sans-serif';
            lignes.forEach(function(l, i) { ctxDocument.fillText(l, largeur / 2, 80 + i * 20); });
            return;
        }
        ctxDocument.fillText(message, 200, precision ? 90 : 100);
        if (precision) {
            ctxDocument.font = '13px sans-serif';
            ctxDocument.fillText(precision, 200, 116);
        }
    }

    /* ===============================
       NAVIGATION
       =============================== */

    /**
     * Page suivante
     */
    async function pageSuivante() {
        if (pageActuelle < nombrePagesTotal) {
            await changerDePage(pageActuelle + 1);
        }
    }

    /**
     * Page precedente
     */
    async function pagePrecedente() {
        if (pageActuelle > 1) {
            await changerDePage(pageActuelle - 1);
        }
    }

    /**
     * Aller a une page specifique
     * @param {number} num - Numero de page
     */
    async function allerAPage(num) {
        num = parseInt(num, 10);
        if (num >= 1 && num <= nombrePagesTotal) {
            await changerDePage(num);
        }
    }

    /**
     * Passe à une autre page de la copie : la page quittée garde l'endroit qu'on y lisait, la page d'arrivée retrouve le
     * sien (son haut, la première fois). Hors d'Annoter et d'Évaluer (Modélisation), la page est recentrée, comme avant.
     * @param {number} num - Numéro de la page d'arrivée
     */
    async function changerDePage(num) {
        noterLecture();
        await rendrePage(num);
        if (_lectureSuivie()) replacerLecture();
        else recentrerVue();
    }

    /**
     * Met a jour l'affichage de la navigation de pages
     */
    /**
     * @param {number} [zoomAffiche] - Zoom a afficher pendant un geste en cours,
     *   quand l'apercu CSS devance le re-rendu et que zoomActuel n'a pas encore bouge.
     */
    function mettreAJourNavigation(zoomAffiche) {
        const indicateur = document.getElementById('travaux-indicateur-page');
        if (indicateur) {
            indicateur.textContent = `${pageActuelle}/${nombrePagesTotal}`;
        }

        // Toolbar standard ET toolbar split-view (vue cote-a-cote). Ces 2
        // toolbars utilisent des IDs differents -- avant 99.30, seuls les
        // boutons standard etaient mis a jour, laissant les boutons split
        // disabled a perpetuite, rendant la navigation multi-pages impossible
        // dans la vue cote-a-cote.
        const btnsPrec = [
            document.getElementById('travaux-btn-page-prec'),
            document.getElementById('travaux-split-btn-page-prec')
        ].filter(Boolean);
        const btnsSuiv = [
            document.getElementById('travaux-btn-page-suiv'),
            document.getElementById('travaux-split-btn-page-suiv')
        ].filter(Boolean);

        btnsPrec.forEach(b => { b.disabled = pageActuelle <= 1; });
        btnsSuiv.forEach(b => { b.disabled = pageActuelle >= nombrePagesTotal; });

        // Zoom — mettre à jour le bouton zoom100 avec le pourcentage réel
        var btnZoom100 = document.getElementById('travaux-btn-zoom100');
        if (btnZoom100) {
            btnZoom100.textContent = formaterPourcentage(Math.round((zoomAffiche || zoomActuel) * 100));
        }
    }

    /* ===============================
       ZOOM
       =============================== */

    /**
     * Zoom avant
     */
    /**
     * Zoom avec recentrage : préserve le point focal (centre de la vue)
     */
    /**
     * Change le zoom en gardant sous le meme point de l'ecran la portion de
     * document qui s'y trouvait.
     *
     * ⚠ La position du canvas dans la zone defilable est MESUREE, jamais
     * deduite des marges du wrapper. MESURE du 31 aout 2026, ecran de Gregoire :
     * le conteneur porte `justify-content: center`, et le centrage absorbe une
     * part de la marge de depart -- part qui DEPEND DE LA TAILLE DU CONTENU,
     * donc qui change a chaque zoom. Le code deduisait l'origine du canvas de
     * `margin-left` (810 px mesures) alors que le canvas commencait a 222 :
     * 588 px d'erreur en X, croissante avec l'ampleur du zoom, maximale sur un
     * gros dezoom. Le `padding: 16px` du conteneur ajoutait la sienne, de 16 px,
     * visible en Y ou le centrage ne joue pas (`align-items: flex-start`).
     * Une correction de mai (99.30) avait deja vu que la marge ne scale pas avec
     * le zoom ; elle n'avait pas vu que la marge n'est pas l'origine.
     *
     * @param {Function} appliquerZoom - Applique le zoom et re-rend (async)
     * @param {number} viseX - Point focal en X, relatif au conteneur
     * @param {number} viseY - Point focal en Y, relatif au conteneur
     */
    async function rezoomerEnGardantLePoint(appliquerZoom, viseX, viseY) {
        const conteneur = conteneurGestesZoom;
        if (!conteneur || !canvasDocument) {
            await appliquerZoom();
            return;
        }

        // Ou tombe le point vise DANS le canvas, en fraction de sa taille ?
        // Une fraction survit au changement d'echelle ; une distance en pixels non.
        const avantC = conteneur.getBoundingClientRect();
        const avantK = canvasDocument.getBoundingClientRect();
        const fx = avantK.width ? (viseX - (avantK.left - avantC.left)) / avantK.width : 0.5;
        const fy = avantK.height ? (viseY - (avantK.top - avantC.top)) / avantK.height : 0.5;

        await appliquerZoom();

        // Remettre cette meme fraction sous le point vise. L'origine du canvas
        // est relue APRES le re-rendu : le centrage a pu la deplacer.
        const apresC = conteneur.getBoundingClientRect();
        const apresK = canvasDocument.getBoundingClientRect();
        const origineX = (apresK.left - apresC.left) + conteneur.scrollLeft;
        const origineY = (apresK.top - apresC.top) + conteneur.scrollTop;
        conteneur.scrollLeft = origineX + fx * apresK.width - viseX;
        conteneur.scrollTop = origineY + fy * apresK.height - viseY;
    }

    async function zoomAvecRecentrage() {
        if (!conteneurGestesZoom) {
            await reRendrePageActuelle();
            return;
        }
        // Les boutons +/- et 100 % n'ont pas de curseur : le point garde est le
        // centre de la vue.
        await rezoomerEnGardantLePoint(
            () => reRendrePageActuelle(),
            conteneurGestesZoom.clientWidth / 2,
            conteneurGestesZoom.clientHeight / 2
        );
    }

    async function zoomAvant() {
        modeZoom = 'manual';
        zoomActuel = Math.min(zoomActuel + ZOOM_PAS, ZOOM_MAX);
        mettreAJourNavigation();
        cachePages.clear();
        await zoomAvecRecentrage();
    }

    /**
     * Zoom arriere
     */
    async function zoomArriere() {
        modeZoom = 'manual';
        zoomActuel = Math.max(zoomActuel - ZOOM_PAS, ZOOM_MIN);
        mettreAJourNavigation();
        cachePages.clear();
        await zoomAvecRecentrage();
    }

    /**
     * Ajuster a la fenetre
     */
    async function zoomAjuster() {
        modeZoom = ZOOM_FIT;
        cachePages.clear();
        await reRendrePageActuelle();
        recentrerVue();
    }

    /**
     * Zoom pleine largeur : le document couvre toute la largeur du conteneur
     */
    async function zoomPleineLargeur() {
        modeZoom = ZOOM_FIT_WIDTH;
        cachePages.clear();
        await reRendrePageActuelle();
        recentrerVue();
    }

    /**
     * Toute la largeur libre (1.278, « Optimiser l'espace ») : la copie va du bord de l'écran aux palettes rangées, sans
     * bande de chaque côté, et montre son haut. Un zoom ou un déplacement fait ensuite à la main reste ce qu'il est.
     */
    async function zoomRemplirLargeur() {
        modeZoom = ZOOM_FILL_WIDTH;
        cachePages.clear();
        await reRendrePageActuelle();
        scrollerEnHaut();
    }

    /**
     * Zoom pleine hauteur : le document tient en hauteur dans le conteneur
     */
    async function zoomPleineHauteur() {
        modeZoom = ZOOM_FIT_HEIGHT;
        cachePages.clear();
        await reRendrePageActuelle();
        recentrerVue();
    }

    /**
     * Zoom 100% : remet le zoom a exactement 1.0
     */
    async function zoom100() {
        modeZoom = 'manual';
        zoomActuel = 1.0;
        cachePages.clear();
        await zoomAvecRecentrage();
    }

    /**
     * Zoom a un niveau specifique (ex: 1.65 pour 165%)
     * @param {number} niveau - Facteur de zoom
     */
    async function setZoomManuel(niveau) {
        modeZoom = 'manual';
        zoomActuel = Math.max(ZOOM_MIN, Math.min(niveau, ZOOM_MAX));
        cachePages.clear();
        await reRendrePageActuelle();
    }

    /**
     * Re-rend la page actuelle (apres zoom)
     */
    async function reRendrePageActuelle() {
        if (pdfDocument) {
            await rendrePage(pageActuelle);
        } else if (canvasDocument && canvasDocument._imageSource) {
            rendreImage(canvasDocument._imageSource);
        }
    }

    /* ===============================
       GESTES ZOOM (Pinch & Molette)
       Safari: gesturestart/gesturechange (fiable pour bloquer le zoom natif)
       Chrome/Firefox: wheel avec ctrlKey (trackpad pinch)
       Touch events en fallback pour navigateurs non-Safari
       =============================== */

    let conteneurGestesZoom = null;
    let wrapperGestesZoom = null;
    const estSafari = typeof GestureEvent !== 'undefined';

    // Etat du geste molette (Mac trackpad / souris Ctrl+molette)
    let gesteZoomMolette = {
        actif: false,
        zoomDepart: 1,
        zoomCible: null,
        origineFixee: false,
        viewX: 0,
        viewY: 0,
        timer: null
    };

    // Etat du pinch (gesture Safari ou touch)
    let pinchState = {
        actif: false,
        zoomInitial: 1,
        zoomCible: null,
        origineFixee: false,
        centreX: 0,
        centreY: 0,
        echelleEngagee: null,
        // Touch-only
        distanceInitiale: 0
    };

    // Etat du pan (glisser-deplacer la vue)
    let panState = {
        actif: false,
        spaceActif: false,
        startX: 0,
        startY: 0,
        scrollXDepart: 0,
        scrollYDepart: 0
    };

    // Les cadres qui portent déjà les écouteurs des gestes.
    const cadresEquipes = new WeakSet();

    /**
     * Configure les gestes de zoom sur le conteneur du document, et en fait le cadre que les gestes déplacent.
     *
     * ⚠ UN SEUL CADRE À LA FOIS, ET LE DERNIER DÉSIGNÉ GAGNE (rapport de Grégoire du 2 nov. 2026, iPad : « je ne peux pas
     * scroller dans la page d'annotation et d'évaluation »). La vue côte à côte et la Modélisation désignent leur propre
     * cadre ; la visionneuse d'Annoter, créée une seule fois, ne se redésignait pas au retour. Deux doigts sur sa copie
     * annulaient alors le défilement natif et faisaient défiler le cadre du détour, caché ou retiré : rien ne bougeait,
     * en Annoter comme en Évaluer. Rappelée sur un cadre déjà équipé, la fonction le redésigne sans doubler ses écouteurs.
     * @param {HTMLElement} conteneur - .travaux-canvas-container
     */
    function configurerGestesZoom(conteneur) {
        if (!conteneur) return;
        conteneurGestesZoom = conteneur;
        wrapperGestesZoom = conteneur.querySelector('.travaux-canvas-wrapper');
        if (cadresEquipes.has(conteneur)) return;
        cadresEquipes.add(conteneur);

        // Molette zoom (Chrome/Firefox trackpad pinch, ou Ctrl+molette souris)
        conteneur.addEventListener('wheel', onWheelZoom, { passive: false });

        if (estSafari) {
            // Safari (iPad + macOS) : gesturestart/gesturechange
            // Ces events sont les plus fiables pour bloquer le zoom natif Safari
            conteneur.addEventListener('gesturestart', onSafariGestureStart, { passive: false });
            conteneur.addEventListener('gesturechange', onSafariGestureChange, { passive: false });
            conteneur.addEventListener('gestureend', onSafariGestureEnd);
        } else {
            // Non-Safari : touch events classiques
            conteneur.addEventListener('touchstart', onPinchStart, { passive: false });
            conteneur.addEventListener('touchmove', onPinchMove, { passive: false });
            conteneur.addEventListener('touchend', onPinchEnd);
            conteneur.addEventListener('touchcancel', onPinchEnd);
        }

        // Deux doigts déplacent la page, quel que soit l'outil (iPad). Sur Mac, aucun de ces événements.
        conteneur.addEventListener('touchstart', amorcerPanDeuxDoigts, { passive: true });
        conteneur.addEventListener('touchmove', onPanDeuxDoigtsMove, { passive: false });
        conteneur.addEventListener('touchend', amorcerPanDeuxDoigts);
        conteneur.addEventListener('touchcancel', amorcerPanDeuxDoigts);

        // Prevention supplementaire : bloquer le zoom natif sur tout le document
        // quand un pinch est en cours dans notre zone
        document.addEventListener('touchmove', onDocumentTouchMove, { passive: false });

        configurerPan(conteneur);

    }

    /**
     * Bloque le zoom natif a l'echelle du document pendant un pinch actif
     */
    function onDocumentTouchMove(e) {
        if (pinchState.actif && e.touches.length > 1) {
            e.preventDefault();
        }
    }

    /* --- Deux doigts déplacent la page (iPad) --- */

    // Un Pencil posé ou levé depuis moins que ce délai : les « doigts » sont la paume. Même valeur que le
    // rejet de paume du tracé (DELAI_PAUME_MS, travaux-annotation.js).
    const DELAI_PAUME_PAN_MS = 500;
    // Sous ce rapport de distance entre les doigts, ils glissent : ils ne pincent pas. Sans ce seuil, le léger
    // écart de tout glissé à deux doigts changeait le zoom et re-rendait la page.
    const SEUIL_PINCEMENT = 0.06;
    let panDeuxDoigts = null;
    let dernierStyletPanMs = 0;

    /**
     * Pose ou repose le point de départ du déplacement à chaque doigt posé ou levé : c'est ce qui évite un saut
     * quand le nombre de doigts change. Le stylet n'est jamais un doigt.
     */
    function amorcerPanDeuxDoigts(e) {
        const touches = Array.from(e.touches || []);
        const estStylet = (t) => t.touchType === 'stylus';
        if (touches.some(estStylet) || Array.from(e.changedTouches || []).some(estStylet)) dernierStyletPanMs = Date.now();
        if (touches.length < 2 || !fichierActuel || !conteneurGestesZoom || Date.now() - dernierStyletPanMs < DELAI_PAUME_PAN_MS) {
            panDeuxDoigts = null;
            return;
        }
        panDeuxDoigts = {
            x: (touches[0].clientX + touches[1].clientX) / 2,
            y: (touches[0].clientY + touches[1].clientY) / 2,
            scrollX: conteneurGestesZoom.scrollLeft,
            scrollY: conteneurGestesZoom.scrollTop
        };
        // Le déplacement d'un doigt de l'outil Position cède la place.
        if (panState.actif) {
            panState.actif = false;
            conteneurGestesZoom.classList.remove('travaux-pan-actif');
            conteneurGestesZoom.classList.add('travaux-pan-pret');
        }
    }

    function onPanDeuxDoigtsMove(e) {
        // Non annulable : le navigateur défile déjà de lui-même (canevas d'annotation inactif), on le laisse faire.
        if (!panDeuxDoigts || !e.touches || e.touches.length < 2 || !e.cancelable) return;
        e.preventDefault();
        const x = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const y = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        const avantX = conteneurGestesZoom.scrollLeft;
        const avantY = conteneurGestesZoom.scrollTop;
        conteneurGestesZoom.scrollLeft = panDeuxDoigts.scrollX - (x - panDeuxDoigts.x);
        conteneurGestesZoom.scrollTop = panDeuxDoigts.scrollY - (y - panDeuxDoigts.y);
        // Pendant un pincement, le point fixe de l'aperçu défile avec la page : la fin du geste doit le retrouver
        // là où il est, sinon le document saute au re-rendu.
        if (pinchState.origineFixee) {
            pinchState.centreX -= conteneurGestesZoom.scrollLeft - avantX;
            pinchState.centreY -= conteneurGestesZoom.scrollTop - avantY;
        }
    }

    /**
     * L'échelle d'un pincement, à partir de l'échelle brute du geste. Tant que des doigts posés restent sous le
     * seuil, ils glissent : null, le zoom ne bouge pas. Le seuil franchi, l'échelle repart de 1, sans saut.
     * Sans doigts suivis (trackpad du Mac), l'échelle brute, comme avant.
     */
    function echelleDuPincement(brute) {
        if (!panDeuxDoigts) return brute;
        if (pinchState.echelleEngagee === null) {
            if (Math.abs(brute - 1) < SEUIL_PINCEMENT) return null;
            pinchState.echelleEngagee = brute;
        }
        return brute / pinchState.echelleEngagee;
    }

    /* --- Safari Gesture Events (iPad + macOS Safari) --- */

    /**
     * Debut du geste Safari (pinch detecte)
     */
    function onSafariGestureStart(e) {
        if (!fichierActuel) return;
        e.preventDefault();

        pinchState.actif = true;
        pinchState.zoomInitial = zoomActuel;
        pinchState.zoomCible = zoomActuel;
        pinchState.origineFixee = false;
        pinchState.echelleEngagee = null;
    }

    /**
     * Mouvement du geste Safari - e.scale est cumulatif depuis gesturestart
     */
    function onSafariGestureChange(e) {
        if (!pinchState.actif || !fichierActuel) return;
        e.preventDefault();

        const echelle = echelleDuPincement(e.scale);
        if (echelle === null) return;
        const zoomCible = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, pinchState.zoomInitial * echelle));

        if (wrapperGestesZoom) {
            // Fixer le centre de zoom une seule fois
            if (!pinchState.origineFixee) {
                const wrapperRect = wrapperGestesZoom.getBoundingClientRect();
                const cx = e.pageX - wrapperRect.left - window.scrollX;
                const cy = e.pageY - wrapperRect.top - window.scrollY;
                wrapperGestesZoom.style.transformOrigin = `${cx}px ${cy}px`;
                pinchState.origineFixee = true;

                const containerRect = conteneurGestesZoom.getBoundingClientRect();
                pinchState.centreX = e.pageX - containerRect.left - window.scrollX;
                pinchState.centreY = e.pageY - containerRect.top - window.scrollY;
            }

            const scaleVisuel = zoomCible / zoomActuel;
            wrapperGestesZoom.style.transform = `scale(${scaleVisuel})`;
            pinchState.zoomCible = zoomCible;
        }
    }

    /**
     * Fin du geste Safari - re-rendu a la resolution finale
     */
    async function onSafariGestureEnd(e) {
        if (!pinchState.actif) return;
        pinchState.actif = false;

        await finaliserPinchZoom();
    }

    /* --- Touch Events (non-Safari fallback) --- */

    /**
     * Distance euclidienne entre deux points de toucher
     */
    function distanceTouches(t1, t2) {
        return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
    }

    /**
     * Debut du pinch (deux doigts) - non-Safari
     */
    function onPinchStart(e) {
        if (e.touches.length !== 2 || !fichierActuel) return;

        e.preventDefault();
        pinchState.actif = true;
        pinchState.distanceInitiale = distanceTouches(e.touches[0], e.touches[1]);
        pinchState.zoomInitial = zoomActuel;
        pinchState.zoomCible = zoomActuel;
        pinchState.origineFixee = false;
        pinchState.echelleEngagee = null;
    }

    /**
     * Mouvement du pinch - non-Safari
     */
    function onPinchMove(e) {
        if (!pinchState.actif || e.touches.length !== 2) return;

        e.preventDefault();

        const distanceCourante = distanceTouches(e.touches[0], e.touches[1]);
        const ratio = echelleDuPincement(distanceCourante / pinchState.distanceInitiale);
        if (ratio === null) return;
        const zoomCible = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, pinchState.zoomInitial * ratio));

        if (wrapperGestesZoom) {
            if (!pinchState.origineFixee) {
                const wrapperRect = wrapperGestesZoom.getBoundingClientRect();
                const cx = ((e.touches[0].clientX + e.touches[1].clientX) / 2) - wrapperRect.left;
                const cy = ((e.touches[0].clientY + e.touches[1].clientY) / 2) - wrapperRect.top;
                wrapperGestesZoom.style.transformOrigin = `${cx}px ${cy}px`;
                pinchState.origineFixee = true;

                const containerRect = conteneurGestesZoom.getBoundingClientRect();
                pinchState.centreX = ((e.touches[0].clientX + e.touches[1].clientX) / 2) - containerRect.left;
                pinchState.centreY = ((e.touches[0].clientY + e.touches[1].clientY) / 2) - containerRect.top;
            }

            const scaleVisuel = zoomCible / zoomActuel;
            wrapperGestesZoom.style.transform = `scale(${scaleVisuel})`;
            pinchState.zoomCible = zoomCible;
        }
    }

    /**
     * Fin du pinch - non-Safari
     */
    async function onPinchEnd(e) {
        if (!pinchState.actif) return;
        if (e.touches.length > 0) return;

        pinchState.actif = false;
        await finaliserPinchZoom();
    }

    /* --- Finalisation commune (Safari + non-Safari) --- */

    /**
     * Re-rend le document a la resolution finale apres un pinch
     */
    /**
     * Applique le zoom vise a la fin d'un geste -- pinch Safari OU molette/trackpad.
     * Retire l'apercu CSS, re-rend a la resolution finale, puis recale le
     * defilement pour que le point vise reste sous les doigts ou le curseur.
     * @param {number} zoomCible - Zoom a appliquer
     * @param {number} centreX - Point focal en X, relatif au conteneur
     * @param {number} centreY - Point focal en Y, relatif au conteneur
     */
    async function finaliserZoomGeste(zoomCible, centreX, centreY) {
        // Retirer le transform CSS de preview
        if (wrapperGestesZoom) {
            wrapperGestesZoom.style.transform = '';
            wrapperGestesZoom.style.transformOrigin = '';
        }

        if (!zoomCible || Math.abs(zoomCible - zoomActuel) < 0.01) return;

        const viseX = centreX || (conteneurGestesZoom.clientWidth / 2);
        const viseY = centreY || (conteneurGestesZoom.clientHeight / 2);

        await rezoomerEnGardantLePoint(async () => {
            modeZoom = 'manual';
            zoomActuel = zoomCible;
            cachePages.clear();
            await reRendrePageActuelle();
        }, viseX, viseY);
    }

    async function finaliserPinchZoom() {
        pinchState.origineFixee = false;
        await finaliserZoomGeste(pinchState.zoomCible, pinchState.centreX, pinchState.centreY);
        pinchState.zoomCible = null;
    }

    /* --- Déplacement à deux doigts au trackpad (molette sans Ctrl) --- */

    /**
     * Deux doigts sur le trackpad déplacent la copie dans les DEUX sens à la fois (retour de Grégoire, 17 déc. 2026,
     * Safari sur Mac, déjà vrai en 1.279 : « c'est l'un ou l'autre, jamais les deux axes en même temps »). Laissé au
     * navigateur, le défilement du cadre se verrouille sur un axe par geste. Le cadre est donc déplacé ici, des deux
     * composantes du geste.
     *
     * ⚠ TOUT le geste est retenu, dès son premier événement (souvent sans déplacement). Un geste dont le premier
     * événement est laissé au navigateur lui appartient jusqu'au bout : les suivants ne se retiennent plus, et le
     * verrouillage revient (premier essai du 17 déc., sans effet dans Safari). Ce que le cadre ne peut plus prendre en
     * hauteur (bout de course) est donc donné à la page ici même : elle continue de défiler sous le cadre (3 nov. 2026).
     * Une molette à crans (`deltaMode` en lignes) reste au navigateur.
     */
    function deplacerParMolette(e) {
        const cadre = e.currentTarget;
        if (!cadre || !fichierActuel || e.deltaMode !== 0 || !e.cancelable) return;
        e.preventDefault();
        const avantY = cadre.scrollTop;
        cadre.scrollLeft += e.deltaX;
        cadre.scrollTop = avantY + e.deltaY;
        const reste = e.deltaY - (cadre.scrollTop - avantY);
        if (Math.abs(reste) >= 1) window.scrollBy(0, reste);
    }

    /* --- Wheel Zoom (Mac trackpad / Ctrl+molette) --- */

    /**
     * Zoom via molette (Ctrl+molette ou pinch trackpad non-Safari)
     */
    function onWheelZoom(e) {
        if (!e.ctrlKey && !e.metaKey) { deplacerParMolette(e); return; }
        if (!fichierActuel) return;
        if (pinchState.actif) return; // Safari gesture en cours, eviter le double-zoom

        e.preventDefault();

        // Un deltaY nul est un evenement neutre : le trackpad en emet (minimum
        // mesure = 0). L'ancien `deltaY > 0 ? 0.97 : 1.03` les versait tous dans
        // la branche « zoom avant » -- le zoom avancait sur un geste immobile.
        if (!e.deltaY) return;

        const rect = conteneurGestesZoom.getBoundingClientRect();

        if (!gesteZoomMolette.actif) {
            gesteZoomMolette.actif = true;
            gesteZoomMolette.zoomDepart = zoomActuel;
            gesteZoomMolette.zoomCible = zoomActuel;
            gesteZoomMolette.origineFixee = false;
            // Le point focal se fige au PREMIER evenement du geste, et il est le
            // MEME pour l'apercu et pour le recalage final. Le reecrire a chaque
            // evenement faisait zoomer l'apercu autour du point de depart, puis
            // recaler le defilement sur le point d'ARRIVEE du curseur : le
            // document derivait d'autant que les doigts avaient bouge. Plus
            // visible au dezoom, ou le pincement vers l'interieur deplace le
            // curseur davantage (retour de Gregoire, 31 aout 2026).
            gesteZoomMolette.viewX = e.clientX - rect.left;
            gesteZoomMolette.viewY = e.clientY - rect.top;
        }

        // Le facteur suit l'amplitude du geste, et se cumule sur la CIBLE du
        // geste en cours -- pas sur zoomActuel, qui reste celui du canvas rendu.
        const facteurBrut = Math.exp(-e.deltaY * ZOOM_SENSIBILITE_MOLETTE);
        const facteur = Math.min(ZOOM_FACTEUR_MAX_EVENEMENT,
            Math.max(1 / ZOOM_FACTEUR_MAX_EVENEMENT, facteurBrut));
        const zoomCible = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, gesteZoomMolette.zoomCible * facteur));
        gesteZoomMolette.zoomCible = zoomCible;

        // Apercu immediat par transform CSS, sans re-rendu : c'est le patron du
        // pinch Safari, que ce chemin n'avait pas. Sans lui, rien ne bouge a
        // l'ecran pendant le geste et le document saute d'un bloc a la fin.
        if (wrapperGestesZoom) {
            if (!gesteZoomMolette.origineFixee) {
                const wrapperRect = wrapperGestesZoom.getBoundingClientRect();
                wrapperGestesZoom.style.transformOrigin =
                    (e.clientX - wrapperRect.left) + 'px ' + (e.clientY - wrapperRect.top) + 'px';
                gesteZoomMolette.origineFixee = true;
            }
            wrapperGestesZoom.style.transform =
                'scale(' + (zoomCible / gesteZoomMolette.zoomDepart) + ')';
        }

        modeZoom = 'manual';
        mettreAJourNavigation(zoomCible);

        if (gesteZoomMolette.timer) clearTimeout(gesteZoomMolette.timer);
        gesteZoomMolette.timer = setTimeout(async () => {
            gesteZoomMolette.actif = false;
            await finaliserZoomGeste(gesteZoomMolette.zoomCible,
                gesteZoomMolette.viewX, gesteZoomMolette.viewY);
            gesteZoomMolette.zoomCible = null;
        }, 100);
    }

    /* ===============================
       PAN (glisser-deplacer la vue)
       =============================== */

    function configurerPan(conteneur) {
        if (!conteneur) return;
        document.addEventListener('keydown', onPanKeyDown);
        document.addEventListener('keyup', onPanKeyUp);
        conteneur.addEventListener('pointerdown', onPanPointerDown);
        conteneur.addEventListener('pointermove', onPanPointerMove, { passive: true });
        conteneur.addEventListener('pointerup', onPanPointerUp);
        conteneur.addEventListener('pointercancel', onPanPointerUp);
        conteneur.addEventListener('mousedown', function(e) {
            if (e.button === 1) e.preventDefault(); // Empecher auto-scroll molette
        });

        // Curseur grab quand l'outil Position est actif
        window.addEventListener('travaux-outil-change', function(e) {
            if (!conteneurGestesZoom) return;
            if (e.detail.outil.id === 'position') {
                conteneurGestesZoom.classList.add('travaux-pan-pret');
            } else {
                conteneurGestesZoom.classList.remove('travaux-pan-pret');
            }
        });

        // Appliquer le curseur initial si l'outil actif est deja position
        if (typeof travauxOutils !== 'undefined' && travauxOutils.getOutilActif().id === 'position') {
            conteneur.classList.add('travaux-pan-pret');
        }
    }

    function onPanKeyDown(e) {
        if (e.key !== ' ' || e.repeat) return;
        // #1120, lot 3 (27 oct. 2026) : un bouton qui a le focus garde sa barre d'espace (l'activer au clavier) ; sans
        // `button`, Espace ne déclenchait aucun bouton des palettes tant qu'un fichier était ouvert.
        if (e.target.matches('input, select, textarea, button, [contenteditable]')) return;
        if (!fichierActuel) return;
        e.preventDefault();
        panState.spaceActif = true;
        if (conteneurGestesZoom) conteneurGestesZoom.classList.add('travaux-pan-pret');
        window.dispatchEvent(new CustomEvent('travaux-pan-mode', { detail: { actif: true } }));
    }

    function onPanKeyUp(e) {
        if (e.key !== ' ') return;
        panState.spaceActif = false;
        if (!panState.actif && conteneurGestesZoom) {
            // Garder travaux-pan-pret si l'outil Position est actif
            var estModePosition = typeof travauxOutils !== 'undefined'
                && travauxOutils.getOutilActif().id === 'position';
            if (!estModePosition) {
                conteneurGestesZoom.classList.remove('travaux-pan-pret');
            }
            conteneurGestesZoom.classList.remove('travaux-pan-actif');
        }
        window.dispatchEvent(new CustomEvent('travaux-pan-mode', { detail: { actif: false } }));
    }

    function onPanPointerDown(e) {
        if (!fichierActuel) return;
        if (e.pointerType === 'touch' && !e.isPrimary) return; // un second doigt : voir amorcerPanDeuxDoigts
        var estModePosition = typeof travauxOutils !== 'undefined'
            && travauxOutils.getOutilActif().id === 'position';
        var estSpaceDrag = panState.spaceActif && e.button === 0;
        var estMoletteMilieu = e.button === 1;
        var estPositionDrag = estModePosition && e.button === 0;
        if (!estSpaceDrag && !estMoletteMilieu && !estPositionDrag) return;
        e.preventDefault();
        e.stopPropagation();
        panState.actif = true;
        panState.startX = e.clientX;
        panState.startY = e.clientY;
        panState.scrollXDepart = conteneurGestesZoom.scrollLeft;
        panState.scrollYDepart = conteneurGestesZoom.scrollTop;
        if (conteneurGestesZoom) {
            conteneurGestesZoom.classList.add('travaux-pan-actif');
            conteneurGestesZoom.classList.remove('travaux-pan-pret');
            conteneurGestesZoom.setPointerCapture(e.pointerId);
        }
    }

    var _panRAF = null;
    function onPanPointerMove(e) {
        if (!panState.actif) return;
        // Stocker les dernières coordonnées
        panState.lastX = e.clientX;
        panState.lastY = e.clientY;
        // Throttle à 1 update par frame (fluidité)
        if (_panRAF) return;
        _panRAF = requestAnimationFrame(function() {
            _panRAF = null;
            var dx = panState.lastX - panState.startX;
            var dy = panState.lastY - panState.startY;
            conteneurGestesZoom.scrollLeft = panState.scrollXDepart - dx;
            conteneurGestesZoom.scrollTop = panState.scrollYDepart - dy;
        });
    }

    function onPanPointerUp(e) {
        if (!panState.actif) return;
        panState.actif = false;
        if (conteneurGestesZoom) {
            conteneurGestesZoom.classList.remove('travaux-pan-actif');
            var estModePosition = typeof travauxOutils !== 'undefined'
                && travauxOutils.getOutilActif().id === 'position';
            if (panState.spaceActif || estModePosition) {
                conteneurGestesZoom.classList.add('travaux-pan-pret');
            } else {
                conteneurGestesZoom.classList.remove('travaux-pan-pret');
            }
            try { conteneurGestesZoom.releasePointerCapture(e.pointerId); } catch(ex) { console.warn('[Visionneuse] pointer release skipped:', ex.message || ex); }
        }
    }

    function recentrerVue() {
        if (!conteneurGestesZoom) return;
        if (wrapperGestesZoom) {
            var wrapperCenterX = wrapperGestesZoom.offsetLeft + wrapperGestesZoom.offsetWidth / 2;
            var wrapperCenterY = wrapperGestesZoom.offsetTop + wrapperGestesZoom.offsetHeight / 2;
            conteneurGestesZoom.scrollLeft = wrapperCenterX - conteneurGestesZoom.clientWidth / 2;
            conteneurGestesZoom.scrollTop = wrapperCenterY - conteneurGestesZoom.clientHeight / 2;
        } else {
            conteneurGestesZoom.scrollLeft = (conteneurGestesZoom.scrollWidth - conteneurGestesZoom.clientWidth) / 2;
            conteneurGestesZoom.scrollTop = (conteneurGestesZoom.scrollHeight - conteneurGestesZoom.clientHeight) / 2;
        }
    }

    /**
     * Scroll pour aligner le haut du document avec le haut du viewport
     * Centre horizontalement
     */
    function scrollerEnHaut() {
        if (!conteneurGestesZoom) return;
        if (wrapperGestesZoom) {
            var wrapperCenterX = wrapperGestesZoom.offsetLeft + wrapperGestesZoom.offsetWidth / 2;
            conteneurGestesZoom.scrollLeft = wrapperCenterX - conteneurGestesZoom.clientWidth / 2;
            conteneurGestesZoom.scrollTop = wrapperGestesZoom.offsetTop;
        } else {
            conteneurGestesZoom.scrollLeft = (conteneurGestesZoom.scrollWidth - conteneurGestesZoom.clientWidth) / 2;
            conteneurGestesZoom.scrollTop = 0;
        }
    }

    /* ===============================
       POSITION DE LECTURE (1.280, lot 1)
       =============================== */

    /** La position de lecture est suivie pour une copie d'Annoter ou d'Évaluer qui a son fichier ; pas en Modélisation. */
    function _lectureSuivie() {
        return !contextExterne && !ouvertSansFichier && !!fichierActuel && fichierActuel.id != null;
    }

    /**
     * Une copie déjà ouverte pendant la séance revient à son zoom choisi à la main et à sa page. Un zoom d'ajustement
     * n'est pas repris : il suit la disposition du moment (`travauxDisposition.recadrerCopie`).
     * @param {string} fichierId
     * @returns {number} la page où ouvrir la copie (1 à sa première ouverture)
     */
    function _reprendreZoomEtPage(fichierId) {
        const souvenir = contextExterne ? null : memoireLecture.get(fichierId);
        if (!souvenir) return 1;
        if (souvenir.zoomManuel) {
            modeZoom = 'manual';
            zoomActuel = souvenir.zoomManuel;
        }
        return souvenir.page;
    }

    /**
     * Retient où en est la lecture de la copie ouverte : sa page, son zoom s'il a été choisi à la main, et l'endroit de
     * la page qui se trouve en haut du cadre (au milieu, en largeur). L'endroit est une FRACTION de la page, mesurée sur
     * le canvas comme dans `rezoomerEnGardantLePoint` : elle reste juste si le zoom ou la disposition changent entre-temps.
     * À appeler AVANT de quitter la page, la copie ou le mode, tant que la page est encore à l'écran.
     */
    function noterLecture() {
        if (!_lectureSuivie() || !conteneurGestesZoom || !canvasDocument) return;
        const cadre = conteneurGestesZoom.getBoundingClientRect();
        const page = canvasDocument.getBoundingClientRect();
        if (!page.width || !page.height) return;
        let souvenir = memoireLecture.get(fichierActuel.id);
        if (!souvenir) {
            souvenir = { page: 1, zoomManuel: null, pages: new Map() };
            memoireLecture.set(fichierActuel.id, souvenir);
        }
        souvenir.page = pageActuelle;
        souvenir.zoomManuel = MODES_AJUSTES.indexOf(modeZoom) === -1 ? zoomActuel : null;
        souvenir.pages.set(pageActuelle, {
            fx: (conteneurGestesZoom.clientWidth / 2 - (page.left - cadre.left)) / page.width,
            fy: -(page.top - cadre.top) / page.height,
            // Le haut de la page en vue, plus bas que le bord du cadre : cet écart ne suit pas le zoom, il se retient en px.
            margeHaut: Math.max(0, page.top - cadre.top),
            zoom: zoomActuel
        });
    }

    /**
     * Remet la page affichée à l'endroit retenu pour elle. Une page jamais vue pendant la séance montre son haut.
     * @returns {boolean} true si un endroit retenu a été retrouvé
     */
    function replacerLecture() {
        if (!conteneurGestesZoom) return false;
        const souvenir = _lectureSuivie() ? memoireLecture.get(fichierActuel.id) : null;
        const endroit = souvenir ? souvenir.pages.get(pageActuelle) : null;
        const page = endroit && canvasDocument ? canvasDocument.getBoundingClientRect() : null;
        if (!page || !page.width || !page.height) {
            scrollerEnHaut();
            return false;
        }
        // Le haut de la page était en vue. Au même zoom, la page revient exactement où elle était, sa marge du haut
        // comprise (retours de Grégoire, 17 déc. 2026 : elle remontait de cette marge en changeant de mode). Si le zoom a
        // changé entre-temps (recadrage), son haut est posé comme `scrollerEnHaut` le pose : la marge ne suit pas le zoom.
        const hautEnVue = endroit.fy <= 0;
        const memeZoom = Math.abs(zoomActuel - endroit.zoom) < 0.001;
        if (hautEnVue && !memeZoom) scrollerEnHaut();
        const cadre = conteneurGestesZoom.getBoundingClientRect();
        const origineX = (page.left - cadre.left) + conteneurGestesZoom.scrollLeft;
        const origineY = (page.top - cadre.top) + conteneurGestesZoom.scrollTop;
        conteneurGestesZoom.scrollLeft = origineX + endroit.fx * page.width - conteneurGestesZoom.clientWidth / 2;
        if (!hautEnVue) conteneurGestesZoom.scrollTop = origineY + endroit.fy * page.height;
        else if (memeZoom) conteneurGestesZoom.scrollTop = origineY - endroit.margeHaut;
        return true;
    }

    /**
     * Retourne le margin du wrapper (pour les calculs de zoom centrage)
     */
    function estModePanActif() {
        return panState.spaceActif || panState.actif;
    }

    /* ===============================
       FERMETURE
       =============================== */

    /**
     * Ferme le fichier actuel
     */
    function fermerFichier() {
        noterLecture();
        // destroy() libere completement le document cote worker PDF.js (canal,
        // ArrayBuffer transfere, polices decodees). Sans cet appel, le worker
        // maintient le document en memoire jusqu'a ce que le GC collecte le
        // proxy (non-deterministe). Sur sessions longues : leak cumulatif.
        if (pdfDocument) {
            try { pdfDocument.destroy(); } catch (_) { /* deja detruit, ignorer */ }
        }
        fichierActuel = null;
        ouvertSansFichier = null;
        afficherBandeauImagePerdue(false);
        pdfDocument = null;
        pageActuelle = 1;
        nombrePagesTotal = 1;
        zoomActuel = ZOOM_DEFAUT;
        modeZoom = ZOOM_FIT;
        cachePages.clear();

        if (canvasDocument) {
            canvasDocument.width = 0;
            canvasDocument.height = 0;
            canvasDocument._imageSource = null;
        }

        window.dispatchEvent(new CustomEvent('travaux-fichier-ferme'));
    }

    /* ===============================
       ACCESSEURS
       =============================== */

    function getFichierActuel() { return fichierActuel; }
    function getPageActuelle() { return pageActuelle; }
    function getNombrePagesTotal() { return nombrePagesTotal; }
    function getZoomActuel() { return zoomActuel; }
    function getCanvas() { return canvasDocument; }
    function getPdfDocument() { return pdfDocument; }
    function getDimensionsOriginales() { return dimensionsOriginales; }

    /**
     * Definit le conteneur de la visionneuse
     * @param {HTMLElement} element - Le conteneur
     */
    function setConteneur(element) {
        conteneurVisionneuse = element;
    }

    /* ===============================
       CONTEXTE EXTERNE (Modelisation)
       =============================== */

    /**
     * Injecte un contexte externe (canvas alternatifs)
     * Permet de reutiliser la visionneuse dans un autre conteneur
     * @param {Object|null} ctx - { canvasDocument, conteneur } ou null pour reset
     */
    function setContext(ctx) {
        contextExterne = ctx || null;
    }

    /**
     * LA VISIONNEUSE AFFICHÉE (1.289). Annoter et la Modélisation sont deux pages jumelles : chacune a son cadre, bâti des
     * mêmes pièces (les classes ci-dessous). Les outils partagés (barre, palettes, Texte, fond, plein écran, « Optimiser
     * l'espace ») passent TOUS par ici pour trouver où agir ; aucun ne nomme la page d'Annoter par son identifiant. Avant,
     * ils la nommaient : dans la Modélisation, Codes et Tampons ne se posaient nulle part et Texte n'ouvrait rien.
     * Le cadre est celui que la Modélisation désigne (`setContext({ conteneur })`) tant qu'elle est à l'écran, sinon
     * celui d'Annoter.
     * @returns {{conteneur: HTMLElement, zone: HTMLElement, cadreCanvas: HTMLElement|null, barre: HTMLElement|null,
     *            barreOutils: HTMLElement|null, canvasAnnotation: HTMLElement|null}|null} null si aucune visionneuse n'existe
     */
    function cadreAffiche() {
        const conteneur = (contextExterne && contextExterne.conteneur) || document.getElementById('travaux-conteneur-document');
        if (!conteneur) return null;
        return {
            conteneur: conteneur,
            zone: conteneur.querySelector('.travaux-zone-canvas') || conteneur,
            cadreCanvas: conteneur.querySelector('.travaux-canvas-container'),
            barre: conteneur.querySelector('.annot-barre2'),
            barreOutils: conteneur.querySelector('.barre2-outils'),
            canvasAnnotation: conteneur.querySelector('.travaux-canvas-annotation')
        };
    }

    /**
     * Ouvre un fichier depuis un blob et ses metadonnees (sans passer par travauxStockage)
     * Utilise par le module Modelisation
     * @param {Blob} blob - Le blob du fichier
     * @param {Object} metadata - { id, typeMIME, nomFichier, ... }
     * @returns {Promise<boolean>} true si ouvert avec succes
     */
    async function ouvrirDepuisBlob(blob, metadata) {
        // Nettoyage symetrique de ouvrirFichier (fix 5 mars 2026) : sans cleanup
        // ici, switcher entre documents via Modelisation laisse l'ancien
        // pdfDocument en memoire cote worker, et cachePages (key par numPage
        // seul) peut servir une page de l'ancien document si le zoom matche.
        if (pdfDocument) {
            try { pdfDocument.cleanup(); } catch (_) { /* noop */ }
            pdfDocument = null;
        }
        cachePages.clear();
        fichierActuel = metadata;
        pageActuelle = 1;
        modeZoom = ZOOM_FIT;

        if (metadata.typeMIME === 'application/pdf') {
            await ouvrirPDF(blob);
        } else if (metadata.typeMIME.startsWith('image/')) {
            await ouvrirImage(blob);
        }

        mettreAJourNavigation();
        recentrerVue();
        requestAnimationFrame(() => { requestAnimationFrame(() => recentrerVue()); });
        return true;
    }

    /* ===============================
       INITIALISATION
       =============================== */

    function initialiserVisionneuse() {
        configurerPDFjs();
    }

    /* ===============================
       EXPORTS GLOBAUX
       =============================== */

    window.travauxVisionneuse = {
        initialiser: initialiserVisionneuse,
        setConteneur: setConteneur,
        setContext: setContext,
        cadreAffiche: cadreAffiche,
        ouvrirDepuisBlob: ouvrirDepuisBlob,
        // Ouverture
        ouvrirFichier: ouvrirFichier,
        fermerFichier: fermerFichier,
        // Navigation
        pageSuivante: pageSuivante,
        pagePrecedente: pagePrecedente,
        allerAPage: allerAPage,
        // Zoom
        zoomAvant: zoomAvant,
        zoomArriere: zoomArriere,
        zoomAjuster: zoomAjuster,
        zoomPleineLargeur: zoomPleineLargeur,
        zoomPleineHauteur: zoomPleineHauteur,
        zoomRemplirLargeur: zoomRemplirLargeur,
        zoom100: zoom100,
        setZoomManuel: setZoomManuel,
        configurerGestesZoom: configurerGestesZoom,
        // Accesseurs
        getFichierActuel: getFichierActuel,
        estOuvertAuxArchives: function() { return ouvertSansFichier === 'archives'; },
        // #1028 : la raison pour laquelle la copie ouverte n'a pas son fichier, ou null.
        raisonSansFichier: function() { return ouvertSansFichier; },
        MOTS_SANS_FICHIER: MOTS_SANS_FICHIER,
        motsSansFichier: motsSansFichier,
        getPageActuelle: getPageActuelle,
        getNombrePagesTotal: getNombrePagesTotal,
        getZoomActuel: getZoomActuel,
        // #1229 : la copie de référence rend à la copie annotée son ajustement d'avant la vue côte à côte.
        getModeZoom: function() { return modeZoom; },
        getCanvas: getCanvas,
        getPdfDocument: getPdfDocument,
        recentrerVue: recentrerVue,
        scrollerEnHaut: scrollerEnHaut,
        // Position de lecture (1.280) : retenir l'endroit avant de quitter, y revenir ensuite.
        noterLecture: noterLecture,
        replacerLecture: replacerLecture,
        estModePanActif: estModePanActif,
        getDimensionsOriginales: getDimensionsOriginales
    };

})();
