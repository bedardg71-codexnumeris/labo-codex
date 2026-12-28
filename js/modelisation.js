/* ===============================
   MODULE: MODELISATION — l'outil « Tableau blanc » de Labo › Animation
   Outil d'annotation en projection. Tableau blanc, lot A (27 déc. 2026) : l'outil s'appelle « Tableau blanc » à l'écran
   (« Modélisation » reste le nom de l'étape de l'enseignement explicite, ailleurs) ; les noms du code ne changent pas.
   Ses documents sont rangés par trimestre (`<trimestre>_fichiersModelisation`) et par groupe (`groupeCoursId` sur la
   fiche) : la règle de ce qu'un groupe voit, la répartition de l'ancienne liste commune et ce que « Reprendre… » offre
   vivent dans js/tableau-blanc-rangement.js.
   ⚠ `fichiers` est la liste ENTIÈRE du trimestre, `affiches` ce que le groupe actif en voit. On n'écrit jamais
   `affiches`, et on relit la liste avant chaque écriture (`modifierListe`).
 Depuis le 23 déc. 2026 (#1237), c'est le quatrième outil de la page
   Labo › Animation (js/boite-outils.js, `changerOutilAnimation`) : il n'a plus d'onglet à lui. Il s'allume
   quand on le choisit dans la rangée, et se nettoie quand on choisit un autre outil ou qu'on quitte la page.
   Reutilise travaux-visionneuse, travaux-annotation, travaux-outils

   PAGE JUMELLE D'ANNOTER (1.289, retour de Grégoire du 23 déc. 2026). Son cadre est bâti des mêmes pièces que celui
   d'Annoter (`.annot-toolbar`, `.annot-barre2`, `.barre2-outils`, `.travaux-zone-canvas`, `.travaux-canvas-container`),
   et ce sont les mêmes fonctions qui le remplissent : la deuxième barre et sa palette détachée, Codes, Tampons, Texte,
   le fond, le plein écran, « Optimiser l'espace ». Elles trouvent le cadre par `travauxVisionneuse.cadreAffiche()`,
   que `setContext({ conteneur })` désigne ici. Ce que la Modélisation n'a pas : Évaluer, Verrouiller, la production
   de référence, le chronomètre, l'élève. Le banc `modelisation-jumelle-d-annoter.spec.js` joue les mêmes gestes dans
   les deux pages : un outil ajouté à Annoter sans arriver ici le fait rougir.

   DEPENDANCES:
   - travaux-stockage.js (stockage blobs IndexedDB)
   - travaux-visionneuse.js (rendu PDF/images)
   - travaux-annotation.js (dessin, surlignage, formes)
   - travaux-outils.js (palette d'outils)
   - travaux-ui.js (layout annotation partage)
   =============================== */

(function() {
    'use strict';

    /* ===============================
       ETAT DU MODULE
       =============================== */

    let fichiers = [];              // La liste ENTIÈRE du trimestre actif (jamais la liste filtrée)
    let affiches = [];              // Ce que le groupe actif en voit : ses documents et les documents communs
    let fichierOuvertId = null;     // ID du fichier actuellement ouvert
    let moduleInitialise = false;
    let outilAffiche = false;       // vrai entre l'allumage de l'outil et son nettoyage (#1237)
    const CLE_FICHIERS = 'fichiersModelisation';  // Cle localStorage distincte
    const PREFIXE_ID = 'FM_';      // Prefixe pour distinguer des fichiers travaux (FT_)
    const SESSION_KEY_FICHIER = 'model-dernier-fichier';

    /* ===============================
       INITIALISATION
       =============================== */

    function initialiserModelisation() {
        outilAffiche = true;
        if (moduleInitialise) {
            chargerFichiers();
            afficherCarrousel();
            // Restaurer le fichier ouvert si on revient d'une autre section
            var dernierFichier = sessionStorage.getItem(SESSION_KEY_FICHIER);
            if (dernierFichier && !fichierOuvertId && affiches.some(function(f) { return f.id === dernierFichier; })) {
                ouvrirFichierModelisation(dernierFichier);
            }
            rangerAncienneListe();
            return;
        }


        if (typeof travauxStockage !== 'undefined') {
            travauxStockage.initialiser();
        }
        if (typeof travauxVisionneuse !== 'undefined') {
            travauxVisionneuse.initialiser();
        }
        if (typeof travauxAnnotation !== 'undefined') {
            travauxAnnotation.initialiser();
        }

        construireUI();
        chargerFichiers();
        afficherCarrousel();

        moduleInitialise = true;
        rangerAncienneListe();
    }

    /**
     * L'ancienne liste commune (clé sans préfixe) est-elle encore là ? Si oui, elle est répartie entre les trimestres,
     * puis l'écran est refait. Le démarrage l'a déjà fait dans le cas courant ; ce rappel couvre la sortie de la démo
     * et un rangement qui a échoué.
     */
    function rangerAncienneListe() {
        var R = window.TableauBlancRangement;
        if (!R || cle(CLE_FICHIERS) === CLE_FICHIERS || db.getSync(CLE_FICHIERS, null) === null) return;
        R.rangerSansEchec().then(function(rapport) {
            if (!rapport || rapport.ajoutes === 0 || !outilAffiche) return;
            chargerFichiers();
            afficherCarrousel();
        });
    }

    /* ===============================
       CONSTRUCTION DE L'UI
       =============================== */

    function construireUI() {
        var conteneur = document.getElementById('model-conteneur-principal');
        if (!conteneur) return;
        if (document.getElementById('model-conteneur-document')) return;

        conteneur.innerHTML =
            '<div class="model-layout">' +

                '<!-- Zone document (pleine largeur) -->' +
                '<div class="travaux-zone-document model-zone-document" id="model-conteneur-document">' +

                    '<!-- Toolbar unique (badges + outils) -->' +
                    '<div class="annot-toolbar" id="model-toolbar">' +
                        '<div class="annot-toolbar-fichiers">' +
                            '<button class="model-btn-ouvrir-compact" data-action="modelisation.ouvrirFichierLocal" title="Ouvrir un fichier : PDF, JPG, PNG ; HEIC selon le navigateur">+ Ouvrir</button>' +
                            '<button class="model-btn-ouvrir-compact model-btn-reprendre" id="model-btn-reprendre" data-action="modelisation.reprendreDocument" disabled>Reprendre\u2026</button>' +
                            '<div id="model-carrousel-badges" class="annot-toolbar-badges-zone"></div>' +
                        '</div>' +
                        travauxOutils.genererHTMLBandePalettes('model-') +
                        '<div class="annot-toolbar-separateur"></div>' +
                        // #1044 (Grégoire, 9 déc. 2026) : « Largeur » et « Hauteur » en mots ; les infobulles prennent leurs accents.
                        '<div class="annot-toolbar-outils">' +
                            '<button id="model-btn-page-prec" class="travaux-btn-nav" data-action="travauxVisionneuse.pagePrecedente" disabled title="Page pr\u00e9c\u00e9dente" aria-label="Page pr\u00e9c\u00e9dente"><img src="icons/luciole/precedent.svg" alt="" class="nav-seq-icon"></button>' +
                            '<span id="model-indicateur-page">-- / --</span>' +
                            '<button id="model-btn-page-suiv" class="travaux-btn-nav" data-action="travauxVisionneuse.pageSuivante" disabled title="Page suivante" aria-label="Page suivante"><img src="icons/luciole/suivant.svg" alt="" class="nav-seq-icon"></button>' +
                            '<span class="travaux-separateur"></span>' +
                            '<button id="model-btn-fichier-prec" class="travaux-btn-nav" data-action="modelisation.fichierPrecedent" disabled title="Fichier pr\u00e9c\u00e9dent" aria-label="Fichier pr\u00e9c\u00e9dent"><img src="icons/luciole/precedent.svg" alt="" class="nav-seq-icon"></button>' +
                            '<span id="model-compteur-fichiers" class="model-compteur-fichiers"></span>' +
                            '<button id="model-btn-fichier-suiv" class="travaux-btn-nav" data-action="modelisation.fichierSuivant" disabled title="Fichier suivant" aria-label="Fichier suivant"><img src="icons/luciole/suivant.svg" alt="" class="nav-seq-icon"></button>' +
                            '<span class="travaux-separateur"></span>' +
                            '<button class="travaux-btn-zoom" data-action="travauxVisionneuse.zoomPleineLargeur" title="Ajuster \u00e0 la largeur">Largeur</button>' +
                            '<button class="travaux-btn-zoom" data-action="travauxVisionneuse.zoomPleineHauteur" title="Ajuster \u00e0 la hauteur">Hauteur</button>' +
                            '<button class="travaux-btn-zoom" data-action="travauxVisionneuse.zoom100" title="Zoom 100\u00a0%">100\u00a0%</button>' +
                            '<div class="annot-bande-soudee">' +
                                '<button class="travaux-btn-nav" id="model-btn-plein-ecran" data-action="travauxUI.togglePleinEcran" title="Plein \u00e9cran"><img src="icons/luciole/plein-ecran.svg" alt="" class="nav-seq-icon"></button>' +
                                travauxDisposition.htmlBouton('model-btn-optimiser') +
                            '</div>' +
                            '<span class="travaux-separateur"></span>' +
                            '<button class="travaux-btn-action" data-action="modelisation.fermerVisionneuse" title="Fermer le fichier">Fermer</button>' +
                        '</div>' +
                    '</div>' +

                    // La deuxième barre, comme dans Annoter : `travauxOutils.monterOutilsAnnotation` la remplit quand un
                    // fichier s'ouvre. Pas de mode à choisir ici : le premier bouton ne porte que le fond du canevas.
                    '<div class="annot-barre2 u-hide" id="model-barre2" data-sans-evaluation="1">' +
                        '<div class="actions-menu">' +
                            '<button class="travaux-btn-action barre2-btn-mode" id="model-btn-fond" aria-haspopup="true">Fond <span class="barre2-fleche" aria-hidden="true">\u25BE</span></button>' +
                            '<div class="actions-dropdown" id="model-fond-dropdown">' + travauxUI.htmlFondCanevas('model-fond-swatches') + '</div>' +
                        '</div>' +
                        '<div class="barre2-outils" id="model-barre2-outils"></div>' +
                    '</div>' +

                    '<!-- Zone du canevas : les palettes flottantes s\u2019y posent -->' +
                    '<div class="travaux-zone-canvas" id="model-zone-canvas">' +
                        '<div class="travaux-canvas-container" id="model-canvas-container" style="display:none;">' +
                            '<div class="travaux-canvas-wrapper" id="model-canvas-wrapper">' +
                                '<canvas id="model-canvas-document"></canvas>' +
                                '<canvas id="model-canvas-surligneur" class="u-hide" style="pointer-events:none;"></canvas>' +
                                '<canvas id="model-canvas-annotation" class="travaux-canvas-annotation u-hide" style="pointer-events:none;"></canvas>' +
                            '</div>' +
                        '</div>' +
                        '<div class="model-placeholder" id="model-placeholder-vide">' +
                            '<p>Cliquer sur « + Ouvrir » pour importer un fichier.</p>' +
                        '</div>' +
                    '</div>' +

                '</div>' +
            '</div>';

        var cadre = document.getElementById('model-conteneur-document');
        travauxUI.configurerMenuDeroulant(document.getElementById('model-btn-fond'), document.getElementById('model-fond-dropdown'));
        travauxUI.initialiserFondCanvas(cadre);

        window.addEventListener('travaux-page-rendue', onPageRendue);
    }

    /* ===============================
       CARROUSEL HORIZONTAL DE BADGES
       =============================== */

    function afficherCarrousel() {
        var zone = document.getElementById('model-carrousel-badges');
        if (!zone) return;

        mettreAJourBoutonReprendre();

        if (affiches.length === 0) {
            zone.innerHTML = '';
            mettreAJourPlaceholder();
            mettreAJourCompteurFichiers();
            return;
        }

        // Le nom du fichier vient de l'appareil de la personne (ou d'un codex ouvert) : il est échappé, l'id aussi.
        var html = '';
        affiches.forEach(function(f) {
            var actif = f.id === fichierOuvertId ? ' actif' : '';
            var statut = determinerStatutModelisation(f);
            var id = echapperHtml(String(f.id));
            var nom = String(f.nomFichier || '');
            html +=
                '<div class="annot-badge' + actif + '" data-id="' + id + '" data-action="modelisation.ouvrirFichier" data-param="' + id + '" title="' + echapperHtml(nom) + '">' +
                    '<span class="annot-badge-nom">' + echapperHtml(tronquerNom(nom, 22)) + '</span>' +
                    '<span class="travaux-badge-pill ' + statut.classe + '">' + statut.texte + '</span>' +
                    '<button class="annot-badge-supprimer" data-stop data-action="modelisation.supprimerFichier" data-param="' + id + '" title="Supprimer"><img src="icons/luciole/supprimer.svg" alt="" class="btn-delete-icon"></button>' +
                '</div>';
        });
        zone.innerHTML = html;

        mettreAJourPlaceholder();
        mettreAJourCompteurFichiers();
    }

    function determinerStatutModelisation(f) {
        var annotation = travauxStockage.obtenirAnnotationFichier(f.id);
        if (annotation && typeof travauxUI !== 'undefined' && travauxUI.annotationContientDuContenu(annotation)) {
            return { texte: 'Annot\u00e9', classe: 'annote' };
        }
        return { texte: 'Import\u00e9', classe: 'importe' };
    }

    function mettreAJourPlaceholder() {
        var placeholder = document.getElementById('model-placeholder-vide');
        var canvas = document.getElementById('model-canvas-container');
        var barre = document.getElementById('model-barre2');
        var ouvert = !!fichierOuvertId;

        if (placeholder) placeholder.style.display = ouvert ? 'none' : '';
        if (canvas) canvas.style.display = ouvert ? '' : 'none';
        // Sans fichier, il n'y a rien à annoter : la barre des outils n'occupe pas l'écran.
        if (barre) barre.classList.toggle('u-hide', !ouvert);
    }

    function tronquerNom(nom, max) {
        if (nom.length <= max) return nom;
        var ext = nom.lastIndexOf('.');
        if (ext > 0) {
            var base = nom.substring(0, ext);
            var extension = nom.substring(ext);
            var maxBase = max - extension.length - 1;
            return base.substring(0, maxBase) + '\u2026' + extension;
        }
        return nom.substring(0, max - 1) + '\u2026';
    }

    /* ===============================
       NAVIGATION INTER-DOCUMENTS
       =============================== */

    function fichierPrecedent() {
        if (!fichierOuvertId || affiches.length <= 1) return;
        var idx = affiches.findIndex(function(f) { return f.id === fichierOuvertId; });
        if (idx <= 0) return;
        ouvrirFichierModelisation(affiches[idx - 1].id);
    }

    function fichierSuivant() {
        if (!fichierOuvertId || affiches.length <= 1) return;
        var idx = affiches.findIndex(function(f) { return f.id === fichierOuvertId; });
        if (idx < 0 || idx >= affiches.length - 1) return;
        ouvrirFichierModelisation(affiches[idx + 1].id);
    }

    function mettreAJourCompteurFichiers() {
        var compteur = document.getElementById('model-compteur-fichiers');
        var btnPrec = document.getElementById('model-btn-fichier-prec');
        var btnSuiv = document.getElementById('model-btn-fichier-suiv');

        if (!fichierOuvertId || affiches.length === 0) {
            if (compteur) compteur.textContent = '';
            if (btnPrec) btnPrec.disabled = true;
            if (btnSuiv) btnSuiv.disabled = true;
            return;
        }

        var idx = affiches.findIndex(function(f) { return f.id === fichierOuvertId; });
        if (idx < 0) return;

        if (compteur) compteur.textContent = (idx + 1) + ' / ' + affiches.length;
        if (btnPrec) btnPrec.disabled = idx <= 0;
        if (btnSuiv) btnSuiv.disabled = idx >= affiches.length - 1;
    }

    /* ===============================
       GESTION DES FICHIERS
       =============================== */

    /** Le groupe actif et les groupes du trimestre : ce qui décide de ce qui est affiché. */
    function contexteDuGroupe() {
        var groupes = db.getSync(cle('groupesCours'), []);
        return { groupeActif: db.getSync('groupeCoursActif', null), groupes: Array.isArray(groupes) ? groupes : [] };
    }

    function chargerFichiers() {
        try {
            var lue = db.getSync(cle(CLE_FICHIERS), []);
            fichiers = Array.isArray(lue) ? lue : [];
        } catch (e) {
            fichiers = [];
        }
        affiches = window.TableauBlancRangement.documentsAffiches(fichiers, contexteDuGroupe());
    }

    /**
     * Toute écriture de la liste passe ici : la liste ENTIÈRE du trimestre est RELUE, changée, écrite. Sans la
     * relecture, la liste gardée en mémoire (celle de l'automne, celle d'avant une réunion de codex) s'écrirait sur
     * celle qui est en place.
     * @param {function(Array): Array} mutateur - reçoit la liste relue, rend la liste à écrire
     */
    function modifierListe(mutateur) {
        var cleListe = cle(CLE_FICHIERS);
        var lue = db.getSync(cleListe, []);
        db.setSync(cleListe, mutateur(Array.isArray(lue) ? lue.slice() : []));
        if (window.annoncerEcritureUsager) window.annoncerEcritureUsager(cleListe);   // lot F : geste hors témoin (ouvrir, reprendre, supprimer un document)
        chargerFichiers();
    }

    /**
     * Le groupe ou le trimestre vient de changer (`_rafraichirVuesContextDependantes`, js/trimestre-v2-orchestre.js).
     * Si l'outil est à l'écran : la liste est relue, et un document qui n'est plus de la liste affichée est fermé.
     */
    function surChangementDeContexte() {
        if (!outilAffiche || !moduleInitialise) return;
        chargerFichiers();
        if (fichierOuvertId && !affiches.some(function(f) { return f.id === fichierOuvertId; })) {
            fermerVisionneuse();
            return;
        }
        afficherCarrousel();
    }

    /* ===============================
       OUVRIR UN FICHIER LOCAL
       =============================== */

    function ouvrirFichierLocal() {
        if (window.refuserSiTrimestreClos && window.refuserSiTrimestreClos(cle(CLE_FICHIERS), 'Ouvrir un document du tableau blanc')) return;   // #1140 : trimestre clos
        var input = document.createElement('input');
        input.type = 'file';
        // #597 : ce sélecteur annonce le .heic, que ce chemin ne convertit pas (le blob est rangé tel quel,
        // sans HeicDecodeur) : seul un navigateur qui décode le HEIC l'affiche. #1152, lot 5 (29 oct. 2026) :
        // le bouton « + Ouvrir » le dit, « HEIC selon le navigateur » (décision de Cowork du 28 oct.).
        input.accept = '.pdf,.jpg,.jpeg,.png,.heic';
        input.style.display = 'none';

        input.addEventListener('change', async function(e) {
            var file = e.target.files[0];
            if (!file) return;

            try {
                var blob = new Blob([await file.arrayBuffer()], { type: file.type });
                var id = genererIdUnique(PREFIXE_ID);

                var thumbnailDataUrl = '';
                try {
                    if (file.type === 'application/pdf') {
                        var result = await travauxStockage.genererMiniaturePDF(blob);
                        thumbnailDataUrl = result.thumbnail;
                    } else if (file.type.startsWith('image/')) {
                        thumbnailDataUrl = await travauxStockage.genererMiniatureImage(blob);
                    }
                } catch (err) {
                    console.warn('[Modelisation] Erreur generation miniature:', err);
                }

                var metadata = {
                    id: id,
                    nomFichier: file.name,
                    typeMIME: file.type || 'application/pdf',
                    tailleFichier: file.size,
                    source: 'modelisation',
                    thumbnailDataUrl: '',
                    dateImport: new Date().toISOString()
                };
                // Le document est rangé avec le groupe actif. En mode cours ou sans groupe : rien n'est écrit, il est commun.
                var groupe = window.TableauBlancRangement.groupeAEcrire(db.getSync('groupeCoursActif', null));
                if (groupe) metadata.groupeCoursId = groupe;

                // Stocker la thumbnail dans IDB (pas dans les metadonnees)
                if (thumbnailDataUrl) {
                    travauxStockage.stockerThumbnail(id, thumbnailDataUrl);
                }

                await travauxStockage.stockerBlob(id, blob, '', '');
                modifierListe(function(liste) { liste.push(metadata); return liste; });
                afficherCarrousel();
                await ouvrirFichierModelisation(id);
            } catch (err) {
                console.error('[Modelisation] Erreur import fichier:', err);
                alert('Erreur lors de l\u2019importation du fichier.');
            }

            input.remove();
        });

        document.body.appendChild(input);
        input.click();
    }

    /* ===============================
       OUVRIR UN FICHIER MODELISATION
       =============================== */

    async function ouvrirFichierModelisation(id) {
        var metadata = affiches.find(function(f) { return f.id === id; });
        if (!metadata) {
            console.error('[Modelisation] Fichier introuvable:', id);
            return;
        }

        // Si un fichier est deja ouvert, le sauvegarder. Les outils restent en place : la barre et les palettes
        // (ouvertes, fermées, déplacées) ne changent pas d'un fichier à l'autre.
        if (fichierOuvertId && fichierOuvertId !== id) {
            if (travauxAnnotation.estActif()) {
                travauxAnnotation.desactiverAnnotation();
            }
            travauxVisionneuse.fermerFichier();
        }

        // Injecter le contexte dans les modules : `conteneur` fait de ce cadre la visionneuse affichée.
        var conteneurDoc = document.getElementById('model-conteneur-document');
        travauxVisionneuse.setContext({
            canvasDocument: document.getElementById('model-canvas-document'),
            conteneur: conteneurDoc
        });
        travauxAnnotation.setContext({
            canvasAnnotation: document.getElementById('model-canvas-annotation'),
            canvasSurligneur: document.getElementById('model-canvas-surligneur')
        });

        travauxVisionneuse.setConteneur(conteneurDoc);
        travauxUI.appliquerFondCanvas(conteneurDoc);   // le fond a pu être changé depuis Annoter
        // Les Codes d'un document projeté ne viennent d'aucune grille : ceux de la dernière copie d'Annoter ne restent pas.
        travauxOutils.oublierGrilleCourante();

        var canvasContainer = document.getElementById('model-canvas-container');
        travauxVisionneuse.configurerGestesZoom(canvasContainer);

        var blob = await travauxStockage.recupererBlob(id);
        if (!blob) {
            console.error('[Modelisation] Blob introuvable pour:', id);
            alert('Le fichier n\u2019a pas pu \u00eatre charge.');
            return;
        }

        // Ouvrir le fichier
        fichierOuvertId = id;
        sessionStorage.setItem(SESSION_KEY_FICHIER, id);
        mettreAJourPlaceholder();
        await travauxVisionneuse.ouvrirDepuisBlob(blob, metadata);

        // Activer l'annotation : elle monte la deuxième barre, Codes et Tampons (`travauxUI.creerLayoutAnnotation`).
        travauxAnnotation.activerAnnotation();
        travauxDisposition.reappliquer('annoter');

        // Ajuster le zoom apres que le layout flex ait ses dimensions
        // Double rAF pour attendre le reflow complet du layout flex. Palettes rangées (« Optimiser l'espace »), le
        // document prend la largeur libre, comme une copie d'Annoter ; sinon sa hauteur.
        requestAnimationFrame(function() {
            requestAnimationFrame(function() {
                travauxDisposition.recadrerCopie('annoter');
                setTimeout(function() { travauxVisionneuse.scrollerEnHaut(); }, 150);
            });
        });

        afficherCarrousel();
    }

    /* ===============================
       FERMER LA VISIONNEUSE
       =============================== */

    function fermerVisionneuse() {
        if (travauxAnnotation.estActif()) {
            travauxAnnotation.desactiverAnnotation();
        }

        travauxUI.quitterPleinEcran();
        travauxUI.detruireLayoutAnnotation('model-conteneur-document');

        travauxVisionneuse.fermerFichier();
        fichierOuvertId = null;
        sessionStorage.removeItem(SESSION_KEY_FICHIER);

        travauxVisionneuse.setContext(null);
        travauxAnnotation.setContext(null);

        mettreAJourPlaceholder();
        afficherCarrousel();
    }

    /* ===============================
       SUPPRIMER UN FICHIER
       =============================== */

    async function supprimerFichierModelisation(id) {
        if (window.refuserSiTrimestreClos && window.refuserSiTrimestreClos(cle(CLE_FICHIERS), 'Supprimer un document du tableau blanc')) return;   // #1140 : avant le blob
        // #1007 : le codex proposé s'il n'est pas à jour, avant la question habituelle.
        if (typeof Codex !== 'undefined' && !(await Codex.proposerAvantSuppression('fichierModelisation'))) return;
        if (!confirm('Supprimer ce fichier et ses annotations ?')) return;

        if (id === fichierOuvertId) {
            fermerVisionneuse();
        }

        // La fiche d'abord : c'est elle qui dit, juste après, si une autre liste désigne encore le fichier.
        modifierListe(function(liste) { return liste.filter(function(f) { return !f || f.id !== id; }); });

        try {
            var annotations = travauxStockage.obtenirAnnotations();
            var annotationsFiltrees = annotations.filter(function(a) { return a.fichierId !== id; });
            if (annotationsFiltrees.length !== annotations.length) {
                db.setSync(cle('annotationsTravaux'), annotationsFiltrees);
            }
        } catch (e) {
            console.warn('[Modelisation] Erreur suppression annotations:', e);
        }

        // Le même document peut être rangé dans deux trimestres sous le même id (la répartition de l'ancienne liste
        // l'y a mis s'il était annoté dans les deux) : son fichier et sa vignette ne partent que si plus aucune liste
        // ne le désigne. Dans le doute (règle du codex absente), ils restent.
        if (plusAucuneListeNeDesigne(id)) {
            try {
                await travauxStockage.supprimerBlob(id);
                await travauxStockage.supprimerThumbnail(id);
            } catch (e) {
                console.warn('[Modelisation] Erreur suppression blob:', e);
            }
        }

        afficherCarrousel();
    }

    /** Vrai si aucune liste de fichiers (tous trimestres, démo comprise) ne désigne plus cet id. Règle : js/codex.js. */
    function plusAucuneListeNeDesigne(id) {
        var C = window.Codex;
        if (!C || typeof C.idsReferencesParLesListes !== 'function' || typeof C.cleReferenceDesFichiers !== 'function') return false;
        var donnees = {};
        (db.keysSync() || []).forEach(function(k) {
            if (C.cleReferenceDesFichiers(k)) donnees[k] = db.getSync(k, null);
        });
        return !C.idsReferencesParLesListes(donnees)[id];
    }

    /* ===============================
       REPRENDRE UN DOCUMENT (d'un autre groupe ou d'un autre trimestre)
       =============================== */

    var MOTS_REPRISE = {
        // Mots proposés (consigne du lot A, § 5 bis), à valider par Grégoire.
        bulle: 'Reprendre un document d\u2019un autre groupe ou trimestre, sans ses annotations',
        bulleInactif: 'Aucun document \u00e0 reprendre\u00a0: les autres groupes et trimestres n\u2019en ont pas.',
        titre: 'Reprendre un document',
        message: 'Le document choisi sera repris ici, sans ses annotations. Celui d\u2019origine et ses annotations ne changent pas.',
        commun: 'Tous les groupes',
        geste: 'Reprendre un document au tableau blanc',
        absent: ['Document introuvable', 'Le fichier de ce document n\u2019est plus sur cet appareil\u00a0: rien n\u2019a \u00e9t\u00e9 repris.'],
        espace: ['Espace insuffisant', 'Le document n\u2019a pas pu \u00eatre copi\u00e9\u00a0: rien n\u2019a \u00e9t\u00e9 repris. Lib\u00e8re de l\u2019espace, puis r\u00e9essaie.']
    };

    /** Ce que « Reprendre… » offre maintenant : par trimestre, puis par groupe (js/tableau-blanc-rangement.js). */
    function autresDocuments() {
        var trimestreId = typeof window.obtenirTrimestreId === 'function' ? window.obtenirTrimestreId() : '';
        if (!trimestreId) return [];
        var donnees = { trimestres: db.getSync('trimestres', []) };
        (Array.isArray(donnees.trimestres) ? donnees.trimestres : []).forEach(function(t) {
            if (!t || !t.id) return;
            donnees[t.id + '_' + CLE_FICHIERS] = db.getSync(t.id + '_' + CLE_FICHIERS, []);
            donnees[t.id + '_groupesCours'] = db.getSync(t.id + '_groupesCours', []);
        });
        return window.TableauBlancRangement.autresDocuments(donnees, { trimestreId: trimestreId, affiches: affiches });
    }

    function mettreAJourBoutonReprendre() {
        var bouton = document.getElementById('model-btn-reprendre');
        if (!bouton) return;
        var rien = autresDocuments().length === 0;
        bouton.disabled = rien;
        bouton.title = rien ? MOTS_REPRISE.bulleInactif : MOTS_REPRISE.bulle;
    }

    /** « 601-101 · gr. 00007 » comme dans l'en-tête (nom d'insecte en mode anonymisé), ou « Tous les groupes ». */
    function libelleDuGroupe(groupe, groupesDuTrimestre) {
        if (!groupe) return MOTS_REPRISE.commun;
        var cours = (db.getSync('cours', []) || []).filter(function(c) { return c && c.id === groupe.coursId; })[0] || null;
        var sigle = cours ? (cours.codeCours || cours.code || cours.sigle || (cours.nature === 'service' ? cours.nomCours : null)) : null;
        var numero = groupe.groupeNum || '00001';
        if (typeof window._libellePrincipalGroupeEntete === 'function') {
            return window._libellePrincipalGroupeEntete(sigle, numero, groupesDuTrimestre);
        }
        return sigle ? sigle + ' \u00b7 gr. ' + numero : 'Groupe ' + numero;
    }

    /**
     * La fenêtre « Reprendre un document » : un bouton par document, sous son trimestre et son groupe, avec sa vignette.
     * Bâtie au DOM (aucun nom de fichier ne passe par innerHTML). Échap, « Annuler » et le clic dehors ne reprennent rien.
     * @returns {Promise<Object|null>} la fiche choisie
     */
    function demanderLeDocumentAReprendre(autres) {
        return new Promise(function(resolve) {
            var focusPrecedent = document.activeElement;
            var creer = function(balise, classe, texte) {
                var el = document.createElement(balise);
                if (classe) el.className = classe;
                if (texte !== undefined) el.textContent = texte;
                return el;
            };
            var fond = creer('div', 'modal-overlay actif');
            fond.id = 'overlay-model-reprise';
            fond.setAttribute('role', 'presentation');
            var fenetre = creer('div', 'modal-contenu modal-compact');
            fenetre.setAttribute('role', 'dialog');
            fenetre.setAttribute('aria-modal', 'true');
            fenetre.setAttribute('aria-labelledby', 'model-reprise-titre');
            var titre = creer('h3', 'modal-titre', MOTS_REPRISE.titre);
            titre.id = 'model-reprise-titre';
            fenetre.appendChild(titre);
            var section = creer('div', 'modal-section model-reprise-liste');
            section.appendChild(creer('p', '', MOTS_REPRISE.message));

            var termine = false;
            function repondre(doc) {
                if (termine) return;
                termine = true;
                document.removeEventListener('keydown', surTouche, true);
                fond.remove();
                if (focusPrecedent && typeof focusPrecedent.focus === 'function') { try { focusPrecedent.focus(); } catch (e) { /* élément détaché */ } }
                resolve(doc);
            }
            function surTouche(e) { if (e.key === 'Escape') { e.preventDefault(); repondre(null); } }

            var premier = null;
            autres.forEach(function(bloc) {
                var groupesDuTrimestre = db.getSync(bloc.trimestre.id + '_groupesCours', []);
                section.appendChild(creer('h4', 'model-reprise-trimestre', bloc.trimestre.nom || bloc.trimestre.id));
                bloc.groupes.forEach(function(g) {
                    section.appendChild(creer('p', 'model-reprise-groupe', libelleDuGroupe(g.groupe, groupesDuTrimestre)));
                    var liste = creer('div', 'ui-dialogue-choix');
                    g.documents.forEach(function(doc) {
                        var ligne = creer('button', 'ui-dialogue-choix-ligne model-reprise-ligne');
                        ligne.type = 'button';
                        ligne.setAttribute('data-id', String(doc.id));
                        var vignette = creer('img', 'model-reprise-vignette');
                        vignette.alt = '';
                        ligne.appendChild(vignette);
                        ligne.appendChild(creer('span', 'model-reprise-nom', String(doc.nomFichier || '')));
                        ligne.addEventListener('click', function() { repondre(doc); });
                        liste.appendChild(ligne);
                        if (!premier) premier = ligne;
                        travauxStockage.obtenirThumbnail(doc.id).then(function(url) { if (url) vignette.src = url; });
                    });
                    section.appendChild(liste);
                });
            });
            fenetre.appendChild(section);

            var actions = creer('div', 'modal-actions');
            var annuler = creer('button', 'btn btn-neutre', 'Annuler');
            annuler.type = 'button';
            annuler.addEventListener('click', function() { repondre(null); });
            actions.appendChild(annuler);
            fenetre.appendChild(actions);
            fond.appendChild(fenetre);
            fond.addEventListener('click', function(e) { if (e.target === fond) repondre(null); });
            document.addEventListener('keydown', surTouche, true);
            document.body.appendChild(fond);
            (premier || annuler).focus();
        });
    }

    /**
     * « Reprendre… » : pose dans le groupe affiché une COPIE SANS ANNOTATIONS d'un document d'un autre groupe ou d'un
     * autre trimestre, puis l'ouvre. La copie a son id, son fichier et sa vignette : l'original et ses annotations ne
     * changent pas, et supprimer l'un laisse l'autre. Le fichier d'abord, la fiche ensuite ; fichier absent ou espace
     * insuffisant : on le dit, rien n'est créé. Un trimestre clos peut être la source, jamais la destination.
     */
    async function reprendreDocument() {
        if (window.refuserSiTrimestreClos && window.refuserSiTrimestreClos(cle(CLE_FICHIERS), MOTS_REPRISE.geste)) return;
        var autres = autresDocuments();
        if (autres.length === 0) { mettreAJourBoutonReprendre(); return; }
        var source = await demanderLeDocumentAReprendre(autres);
        if (!source) return;

        var blob = null;
        try { blob = await travauxStockage.recupererBlob(source.id); } catch (e) { blob = null; }
        if (!blob) {
            notifications.erreur(MOTS_REPRISE.absent[0], MOTS_REPRISE.absent[1]);
            return;
        }
        var id = genererIdUnique(PREFIXE_ID);
        try {
            await travauxStockage.stockerBlob(id, blob, '', '', { notifier: false });
        } catch (e) {
            notifications.erreur(MOTS_REPRISE.espace[0], MOTS_REPRISE.espace[1]);
            return;
        }
        var vignette = await travauxStockage.obtenirThumbnail(source.id);
        if (vignette) travauxStockage.stockerThumbnail(id, vignette);

        var copie = {
            id: id,
            nomFichier: source.nomFichier,
            typeMIME: source.typeMIME || blob.type || 'application/pdf',
            tailleFichier: source.tailleFichier !== undefined ? source.tailleFichier : blob.size,
            source: 'modelisation',
            thumbnailDataUrl: '',
            dateImport: new Date().toISOString(),
            repriseDe: source.id
        };
        var groupe = window.TableauBlancRangement.groupeAEcrire(db.getSync('groupeCoursActif', null));
        if (groupe) copie.groupeCoursId = groupe;
        modifierListe(function(liste) { liste.push(copie); return liste; });
        afficherCarrousel();
        await ouvrirFichierModelisation(id);
    }

    /* ===============================
       MISE A JOUR NAVIGATION (listener)
       =============================== */

    function onPageRendue(e) {
        if (!fichierOuvertId) return;
        var modelCanvas = document.getElementById('model-canvas-document');
        if (!modelCanvas) return;

        var indicateur = document.getElementById('model-indicateur-page');
        if (indicateur) {
            var totalPages = travauxVisionneuse.getNombrePagesTotal();
            var pageCour = travauxVisionneuse.getPageActuelle();
            indicateur.textContent = pageCour + ' / ' + totalPages;
        }

        var btnPrec = document.getElementById('model-btn-page-prec');
        var btnSuiv = document.getElementById('model-btn-page-suiv');
        var page = travauxVisionneuse.getPageActuelle();
        var total = travauxVisionneuse.getNombrePagesTotal();
        if (btnPrec) btnPrec.disabled = page <= 1;
        if (btnSuiv) btnSuiv.disabled = page >= total;

        var indicateurZoom = document.getElementById('model-indicateur-zoom');
        if (indicateurZoom) {
            indicateurZoom.textContent = formaterPourcentage(Math.round(travauxVisionneuse.getZoomActuel() * 100));
        }
    }

    /* ===============================
       NETTOYAGE EN QUITTANT
       =============================== */

    function nettoyerModelisation() {
        // #1237 : la page Animation se quitte aussi depuis un autre outil. Sans Modélisation à l'écran, il n'y a
        // rien à éteindre, et le contexte de la visionneuse n'est pas le sien.
        if (!outilAffiche) return;
        outilAffiche = false;

        if (typeof travauxAnnotation !== 'undefined' && travauxAnnotation.estActif()) {
            travauxAnnotation.desactiverAnnotation();
        }

        if (typeof travauxUI !== 'undefined') {
            travauxUI.quitterPleinEcran();
            travauxUI.detruireLayoutAnnotation('model-conteneur-document');
        }

        if (fichierOuvertId && typeof travauxVisionneuse !== 'undefined') {
            travauxVisionneuse.fermerFichier();
            fichierOuvertId = null;
            mettreAJourPlaceholder();
        }

        if (typeof travauxVisionneuse !== 'undefined') {
            travauxVisionneuse.setContext(null);
        }
        if (typeof travauxAnnotation !== 'undefined') {
            travauxAnnotation.setContext(null);
        }
    }

    /* ===============================
       EXPORTS GLOBAUX
       =============================== */

    window.initialiserModelisation = initialiserModelisation;
    window.modelisation = {
        ouvrirFichier: ouvrirFichierModelisation,
        supprimerFichier: supprimerFichierModelisation,
        ouvrirFichierLocal: ouvrirFichierLocal,
        fermerVisionneuse: fermerVisionneuse,
        nettoyer: nettoyerModelisation,
        fichierPrecedent: fichierPrecedent,
        fichierSuivant: fichierSuivant,
        reprendreDocument: reprendreDocument,
        surChangementDeContexte: surChangementDeContexte
    };


})();
