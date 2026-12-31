/* ===============================
   MODULE: MODELISATION — l'outil « Tableau blanc », premier sous-onglet de l'onglet Animation
   Outil d'annotation en projection. Tableau blanc, lot A (27 déc. 2026) : l'outil s'appelle « Tableau blanc » à l'écran
   (« Modélisation » reste le nom de l'étape de l'enseignement explicite, ailleurs) ; les noms du code ne changent pas.
   Ses documents sont rangés par trimestre (`<trimestre>_fichiersModelisation`) et par groupe (`groupeCoursId` sur la
   fiche) : la règle de ce qu'un groupe voit, la répartition de l'ancienne liste commune et ce que « Reprendre… » offre
   vivent dans js/tableau-blanc-rangement.js.
   ⚠ `fichiers` est la liste ENTIÈRE du trimestre, `affiches` ce que le groupe actif en voit. On n'écrit jamais
   `affiches`, et on relit la liste avant chaque écriture (`modifierListe`).
 Depuis le 27 déc. 2026, c'est le premier sous-onglet de l'onglet Animation (`animation-tableau-blanc`,
   js/config.js) : il s'allume quand son sous-onglet s'ouvre, donc à chaque ouverture de l'onglet, et se nettoie quand
   on le quitte (js/navigation.js, `_eteindreTableauBlancEnQuittant`).
   Reutilise travaux-visionneuse, travaux-annotation, travaux-outils

   PAGE JUMELLE D'ANNOTER (1.289, retour de Grégoire du 23 déc. 2026). Son cadre est bâti des mêmes pièces que celui
   d'Annoter (`.annot-toolbar`, `.annot-barre2`, `.barre2-outils`, `.travaux-zone-canvas`, `.travaux-canvas-container`),
   et ce sont les mêmes fonctions qui le remplissent : la deuxième barre et sa palette détachée, Codes, Tampons, Texte,
   le fond, le plein écran, « Optimiser l'espace ». Elles trouvent le cadre par `travauxVisionneuse.cadreAffiche()`,
   que `setContext({ conteneur })` désigne ici. Ce que la Modélisation n'a pas : Évaluer, Verrouiller, la production
   de référence, le chronomètre, l'élève. Le banc `modelisation-jumelle-d-annoter.spec.js` joue les mêmes gestes dans
   les deux pages : un outil ajouté à Annoter sans arriver ici le fait rougir.

   LE TABLEAU VIDE (lot B, 28 déc. 2026). À côté des documents, l'outil ouvre des tableaux vides, sans bord : on y
   écrit avec la même barre, on les déplace, on les retrouve avec leur groupe. Ce fichier ne fait que passer d'un
   module à l'autre : la forme du contenu (js/tableau-blanc-contenu.js), son rangement, une clé par tableau
   (js/tableau-blanc-tableaux.js), le canevas et les gestes (js/tableau-blanc-moteur.js), ce qu'on voit du menu
   (js/tableau-blanc-menu.js). Un tableau et un document s'excluent : ouvrir l'un ferme l'autre après l'avoir
   enregistré. La barre est celle d'Annoter ; ses boutons arrivent au tableau par `travauxAnnotation.setContext({ moteur })`.
   Lot B2 : le tableau porte toute la barre, palettes Codes et Tampons comprises (js/tableau-blanc-objets.js).
   Lot C : on pose sur un tableau des photos et des pages de documents (js/tableau-blanc-pose.js les prépare). Ce
   fichier range chaque image AVANT de la poser (le fichier, sa fiche dans la liste du trimestre, puis le contenu), et
   libère à la fermeture du tableau celles qu'il ne désigne plus (js/tableau-blanc-tableaux.js).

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
    const SESSION_KEY_TABLEAU = 'model-dernier-tableau';

    // LE TABLEAU OUVERT (lot B). `trimestreId` est le trimestre D'OUVERTURE : tout s'enregistre sous lui, même si le
    // trimestre actif a changé entre le dernier trait et l'enregistrement.
    // { id, trimestreId, moteur, aEnregistrer, minuterie, minuterieVue, enCours, refusDit, echecDit, ferme, imagesVues }
    // `imagesVues` (lot C) : les fichiers d'images que ce tableau a désignés depuis son ouverture, `{ id: true }`. À la
    // fermeture, ceux que son contenu ne désigne plus sont libérés ; jamais avant (Annuler peut les ramener).
    let tableau = null;
    let tableaux = [];              // Les tableaux que le groupe actif voit, du plus récent au plus ancien
    const DELAI_ENREGISTREMENT = 800;       // ms après la dernière touche
    // La place et l'agrandissement de chaque tableau : une préférence de CET appareil. Le préfixe `_codex_` est celui des
    // clés que le codex n'emporte jamais (js/codex.js, `genererCodex`) et que la réunion de deux codex ignore : sans lui,
    // la place prise sur le Mac arrivait sur l'iPad avec le codex (mesuré le 28 déc. 2026, toute clé du stockage part).
    const CLE_VUES = '_codex_appareil_vuesTableauBlanc';
    const VUES_GARDEES = 60;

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
            rouvrirLeDernierTableau();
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
        rouvrirLeDernierTableau();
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
                        // Le menu des tableaux reste HORS de la bande des fichiers : elle défile (`overflow`) et couperait sa liste.
                        window.TableauBlancMenu.htmlDuMenu() +
                        '<div class="annot-toolbar-fichiers">' +
                            '<button class="model-btn-ouvrir-compact" data-action="modelisation.ouvrirFichierLocal" title="Ouvrir un fichier : PDF, JPG, PNG ; HEIC selon le navigateur">+ Ouvrir</button>' +
                            '<button class="model-btn-ouvrir-compact model-btn-reprendre" id="model-btn-reprendre" data-action="modelisation.reprendreDocument" disabled>Reprendre\u2026</button>' +
                            '<div id="model-carrousel-badges" class="annot-toolbar-badges-zone"></div>' +
                        '</div>' +
                        travauxOutils.genererHTMLBandePalettes('model-') +
                        '<div class="annot-toolbar-separateur"></div>' +
                        // #1044 (Grégoire, 9 déc. 2026) : « Largeur » et « Hauteur » en mots ; les infobulles prennent leurs accents.
                        '<div class="annot-toolbar-outils">' +
                            // Ce qui ne vaut que pour un document (pages, fichiers, zoom de la page) ; un tableau vide a les siennes.
                            '<span class="model-doc-seul">' +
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
                            '</span>' +
                            '<span class="model-tableau-seul">' + window.TableauBlancMenu.htmlDesCommandes() + window.TableauBlancMenu.htmlDesImages() + '</span>' +
                            '<div class="annot-bande-soudee">' +
                                '<button class="travaux-btn-nav" id="model-btn-plein-ecran" data-action="travauxUI.togglePleinEcran" title="Plein \u00e9cran"><img src="icons/luciole/plein-ecran.svg" alt="" class="nav-seq-icon"></button>' +
                                travauxDisposition.htmlBouton('model-btn-optimiser') +
                            '</div>' +
                            '<span class="travaux-separateur"></span>' +
                            '<button class="travaux-btn-action" id="model-btn-fermer" data-action="modelisation.fermer" title="Fermer">Fermer</button>' +
                        '</div>' +
                    '</div>' +

                    // La deuxième barre, comme dans Annoter : `travauxOutils.monterOutilsAnnotation` la remplit quand un
                    // fichier s'ouvre. Pas de mode à choisir ici : le premier bouton ne porte que le fond du canevas.
                    '<div class="annot-barre2 u-hide" id="model-barre2" data-sans-evaluation="1">' +
                        '<div class="actions-menu">' +
                            '<button class="travaux-btn-action barre2-btn-mode" id="model-btn-fond" aria-haspopup="true">Fond <span class="barre2-fleche" aria-hidden="true">\u25BE</span></button>' +
                            '<div class="actions-dropdown" id="model-fond-dropdown">' + travauxUI.htmlFondCanevas('model-fond-swatches') + '<div class="model-motifs-du-document">' + window.FondCanevas.html() + '</div>' + window.TableauBlancMenu.htmlDesMotifs() + '</div>' +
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
                        // Le tableau vide : le moteur y pose ses canevas, à la taille de l'écran (js/tableau-blanc-moteur.js).
                        '<div class="tableau-scene-hote u-hide" id="model-tableau-scene"></div>' +
                        window.TableauBlancMenu.htmlSurLeTableau() +
                        '<div class="model-placeholder" id="model-placeholder-vide">' + window.TableauBlancMenu.htmlDeLEcranVide() + '</div>' +
                    '</div>' +

                '</div>' +
            '</div>';

        var cadre = document.getElementById('model-conteneur-document');
        travauxUI.configurerMenuDeroulant(document.getElementById('model-btn-fond'), document.getElementById('model-fond-dropdown'));
        travauxUI.initialiserFondCanvas(cadre);
        travauxUI.configurerMenuDeroulant(document.getElementById('model-btn-tableaux'), document.getElementById('model-tableaux-dropdown'));
        travauxUI.configurerMenuDeroulant(document.getElementById('model-btn-image'), document.getElementById('model-image-dropdown'));
        // La couleur du fond vaut aussi pour le tableau ouvert (elle est gardée par `initialiserFondCanvas`, avant ce clic-ci).
        document.getElementById('model-fond-swatches').addEventListener('click', appliquerCouleurAuTableau);

        window.addEventListener('travaux-page-rendue', onPageRendue);
        // Un tableau s'enregistre quand la page est cachée ou quittée : un trait en cours est posé d'abord.
        document.addEventListener('visibilitychange', function() { if (document.hidden) enregistrerTableau(); });
        window.addEventListener('pagehide', function() { enregistrerTableau(); });
    }

    /* ===============================
       CARROUSEL HORIZONTAL DE BADGES
       =============================== */

    function afficherCarrousel() {
        var zone = document.getElementById('model-carrousel-badges');
        if (!zone) return;

        mettreAJourBoutonReprendre();
        afficherMenuDesTableaux();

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
        var scene = document.getElementById('model-tableau-scene');
        var cadre = document.getElementById('model-conteneur-document');
        var ouvert = !!fichierOuvertId;

        if (placeholder) placeholder.style.display = (ouvert || tableau) ? 'none' : '';
        if (canvas) canvas.style.display = ouvert ? '' : 'none';
        if (scene) scene.classList.toggle('u-hide', !tableau);
        if (cadre) cadre.classList.toggle('tableau-ouvert', !!tableau);
        // Sans fichier ni tableau, il n'y a rien à annoter : la barre des outils n'occupe pas l'écran.
        if (barre) barre.classList.toggle('u-hide', !ouvert && !tableau);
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
        tableaux = window.TableauBlancTableaux.tableauxAffiches(window.TableauBlancTableaux.lireListe(trimestreAffiche()), contexteDuGroupe());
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
        // Un tableau ouvert qui n'est plus de la liste affichée (autre groupe, autre trimestre) est enregistré sous
        // SON trimestre, puis fermé.
        if (tableau && !tableau.atelier && (tableau.trimestreId !== trimestreAffiche() || !ficheDuTableau(tableau.id))) {
            fermerTableau();
        }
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
        // Un tableau et un document s'excluent : le tableau ouvert est enregistré, puis fermé (et une ouverture de
        // tableau encore en lecture est abandonnée).
        fermerTableau();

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
        // Mots du lot A (validés) ; ceux des tableaux (lot C-b, consigne § 6) sont proposés, à valider par Grégoire.
        bulle: 'Reprendre un document d\u2019un autre groupe ou trimestre, sans ses annotations',
        bulleAvecTableaux: 'Reprendre un document ou un tableau d\u2019un autre groupe ou trimestre',
        bulleInactif: 'Aucun document \u00e0 reprendre\u00a0: les autres groupes et trimestres n\u2019en ont pas.',
        titre: 'Reprendre un document',
        titreTableau: 'Reprendre un tableau',
        titreLesDeux: 'Reprendre un document ou un tableau',
        message: 'Le document choisi sera repris ici, sans ses annotations. Celui d\u2019origine et ses annotations ne changent pas.',
        partDocuments: 'Documents',
        partTableaux: 'Tableaux',
        messageTableau: 'Le tableau choisi sera copi\u00e9 ici. Celui d\u2019origine ne change pas.',
        avecEcrit: 'Avec ce qui est \u00e9crit',
        commun: 'Tous les groupes',
        geste: 'Reprendre un document au tableau blanc',
        gesteTableau: 'Reprendre un tableau',
        absent: ['Document introuvable', 'Le fichier de ce document n\u2019est plus sur cet appareil\u00a0: rien n\u2019a \u00e9t\u00e9 repris.'],
        tableauAbsent: ['Tableau introuvable', 'Ce tableau n\u2019est plus l\u00e0\u00a0: rien n\u2019a \u00e9t\u00e9 repris.'],
        espace: ['Espace insuffisant', 'Le document n\u2019a pas pu \u00eatre copi\u00e9\u00a0: rien n\u2019a \u00e9t\u00e9 repris. Lib\u00e8re de l\u2019espace, puis r\u00e9essaie.']
    };

    /** Les listes de tous les trimestres sous ce nom, avec leurs groupes : ce que la règle de « Reprendre… » lit. */
    function donneesDesTrimestres(nomDeLaListe) {
        var donnees = { trimestres: db.getSync('trimestres', []) };
        (Array.isArray(donnees.trimestres) ? donnees.trimestres : []).forEach(function(t) {
            if (!t || !t.id) return;
            donnees[t.id + '_' + nomDeLaListe] = db.getSync(t.id + '_' + nomDeLaListe, []);
            donnees[t.id + '_groupesCours'] = db.getSync(t.id + '_groupesCours', []);
        });
        return donnees;
    }

    /** Ce que « Reprendre… » offre maintenant : par trimestre, puis par groupe (js/tableau-blanc-rangement.js). */
    function autresDocuments() {
        var trimestreId = typeof window.obtenirTrimestreId === 'function' ? window.obtenirTrimestreId() : '';
        if (!trimestreId) return [];
        return window.TableauBlancRangement.autresDocuments(donneesDesTrimestres(CLE_FICHIERS), { trimestreId: trimestreId, affiches: affiches });
    }

    /** Les tableaux des autres groupes et des autres trimestres, rangés comme les documents (lot C-b). */
    function autresTableaux() {
        var trimestreId = typeof window.obtenirTrimestreId === 'function' ? window.obtenirTrimestreId() : '';
        if (!trimestreId) return [];
        var nom = window.TableauBlancTableaux.NOM_LISTE;
        return window.TableauBlancRangement.autresDocuments(donneesDesTrimestres(nom), { trimestreId: trimestreId, affiches: tableaux, nom: nom });
    }

    function mettreAJourBoutonReprendre() {
        var bouton = document.getElementById('model-btn-reprendre');
        if (!bouton) return;
        var desTableaux = autresTableaux().length > 0;
        var rien = !desTableaux && autresDocuments().length === 0;
        bouton.disabled = rien;
        bouton.title = rien ? MOTS_REPRISE.bulleInactif : (desTableaux ? MOTS_REPRISE.bulleAvecTableaux : MOTS_REPRISE.bulle);
    }

    /** « 601-101 · gr. 00007 » comme dans l'en-tête (nom d'insecte en mode anonymisé), ou « Tous les groupes ». */
    function libelleDuGroupe(groupe, groupesDuTrimestre) {
        if (!groupe) return MOTS_REPRISE.commun;
        var cours = (db.getSync('cours', []) || []).filter(function(c) { return c && c.id === groupe.coursId; })[0] || null;
        var sigle = cours ? (cours.codeCours || cours.code || cours.sigle || cours.nomCours || null) : null;
        var numero = groupe.groupeNum || '00001';
        if (typeof window._libellePrincipalGroupeEntete === 'function') {
            return window._libellePrincipalGroupeEntete(sigle, numero, groupesDuTrimestre);
        }
        return sigle ? sigle + ' \u00b7 gr. ' + numero : 'Groupe ' + numero;
    }

    function creerElement(balise, classe, texte) {
        var el = document.createElement(balise);
        if (classe) el.className = classe;
        if (texte !== undefined) el.textContent = texte;
        return el;
    }

    /**
     * Les lignes d'une part de la fenêtre (documents ou tableaux), sous leur trimestre et leur groupe. Bâties au DOM :
     * aucun nom ne passe par innerHTML. `ligneDe(fiche, trimestre)` rend le bouton d'une fiche.
     */
    function ajouterLesBlocs(section, blocs, ligneDe) {
        blocs.forEach(function(bloc) {
            var groupesDuTrimestre = db.getSync(bloc.trimestre.id + '_groupesCours', []);
            section.appendChild(creerElement('h4', 'model-reprise-trimestre', bloc.trimestre.nom || bloc.trimestre.id));
            bloc.groupes.forEach(function(g) {
                section.appendChild(creerElement('p', 'model-reprise-groupe', libelleDuGroupe(g.groupe, groupesDuTrimestre)));
                var liste = creerElement('div', 'ui-dialogue-choix');
                g.documents.forEach(function(fiche) { liste.appendChild(ligneDe(fiche, bloc.trimestre)); });
                section.appendChild(liste);
            });
        });
    }

    function ligneDuDocument(doc, repondre) {
        var ligne = creerElement('button', 'ui-dialogue-choix-ligne model-reprise-ligne');
        ligne.type = 'button';
        ligne.setAttribute('data-id', String(doc.id));
        var vignette = creerElement('img', 'model-reprise-vignette');
        vignette.alt = '';
        ligne.appendChild(vignette);
        ligne.appendChild(creerElement('span', 'model-reprise-nom', String(doc.nomFichier || '')));
        ligne.addEventListener('click', function() { repondre({ document: doc }); });
        travauxStockage.obtenirThumbnail(doc.id).then(function(url) { if (url) vignette.src = url; });
        return ligne;
    }

    function ligneDuTableau(fiche, trimestre, repondre, avecEcrit) {
        var ligne = creerElement('button', 'ui-dialogue-choix-ligne model-reprise-ligne model-reprise-tableau');
        ligne.type = 'button';
        ligne.setAttribute('data-tableau', String(fiche.id));
        ligne.appendChild(creerElement('span', 'model-reprise-nom', String(fiche.nom || '')));
        ligne.addEventListener('click', function() {
            repondre({ tableau: fiche, trimestreId: trimestre.id, avecEcrit: avecEcrit.checked });
        });
        return ligne;
    }

    /** La part « Tableaux » : sa phrase, la case « Avec ce qui est écrit » (cochée), puis les tableaux. */
    function ajouterLesTableaux(section, blocs, repondre) {
        section.appendChild(creerElement('p', '', MOTS_REPRISE.messageTableau));
        var etiquette = creerElement('label', 'model-reprise-case');
        var avecEcrit = creerElement('input');
        avecEcrit.type = 'checkbox';
        avecEcrit.id = 'model-reprise-avec-ecrit';
        avecEcrit.checked = true;
        etiquette.appendChild(avecEcrit);
        etiquette.appendChild(creerElement('span', '', MOTS_REPRISE.avecEcrit));
        section.appendChild(etiquette);
        ajouterLesBlocs(section, blocs, function(fiche, trimestre) { return ligneDuTableau(fiche, trimestre, repondre, avecEcrit); });
    }

    /**
     * La fenêtre « Reprendre… » : les documents, puis à part les tableaux (lot C-b), chacun sous son trimestre et son
     * groupe. Échap, « Annuler » et le clic dehors ne reprennent rien.
     * @returns {Promise<{document: Object}|{tableau: Object, trimestreId: string, avecEcrit: boolean}|null>}
     */
    function demanderQuoiReprendre(documentsOfferts, tableauxOfferts) {
        return new Promise(function(resolve) {
            var focusPrecedent = document.activeElement;
            var lesDeux = documentsOfferts.length > 0 && tableauxOfferts.length > 0;
            var fond = creerElement('div', 'modal-overlay actif');
            fond.id = 'overlay-model-reprise';
            fond.setAttribute('role', 'presentation');
            var fenetre = creerElement('div', 'modal-contenu modal-compact');
            fenetre.setAttribute('role', 'dialog');
            fenetre.setAttribute('aria-modal', 'true');
            fenetre.setAttribute('aria-labelledby', 'model-reprise-titre');
            var titre = creerElement('h3', 'modal-titre', lesDeux ? MOTS_REPRISE.titreLesDeux : (tableauxOfferts.length ? MOTS_REPRISE.titreTableau : MOTS_REPRISE.titre));
            titre.id = 'model-reprise-titre';
            fenetre.appendChild(titre);
            var section = creerElement('div', 'modal-section model-reprise-liste');

            var termine = false;
            function repondre(choix) {
                if (termine) return;
                termine = true;
                document.removeEventListener('keydown', surTouche, true);
                fond.remove();
                if (focusPrecedent && typeof focusPrecedent.focus === 'function') { try { focusPrecedent.focus(); } catch (e) { /* élément détaché */ } }
                resolve(choix);
            }
            function surTouche(e) { if (e.key === 'Escape') { e.preventDefault(); repondre(null); } }

            if (documentsOfferts.length > 0) {
                if (lesDeux) section.appendChild(creerElement('h4', 'model-reprise-part', MOTS_REPRISE.partDocuments));
                section.appendChild(creerElement('p', '', MOTS_REPRISE.message));
                ajouterLesBlocs(section, documentsOfferts, function(doc) { return ligneDuDocument(doc, repondre); });
            }
            if (tableauxOfferts.length > 0) {
                if (lesDeux) section.appendChild(creerElement('h4', 'model-reprise-part', MOTS_REPRISE.partTableaux));
                ajouterLesTableaux(section, tableauxOfferts, repondre);
            }
            fenetre.appendChild(section);

            var actions = creerElement('div', 'modal-actions');
            var annuler = creerElement('button', 'btn btn-neutre', 'Annuler');
            annuler.type = 'button';
            annuler.addEventListener('click', function() { repondre(null); });
            actions.appendChild(annuler);
            fenetre.appendChild(actions);
            fond.appendChild(fenetre);
            fond.addEventListener('click', function(e) { if (e.target === fond) repondre(null); });
            document.addEventListener('keydown', surTouche, true);
            document.body.appendChild(fond);
            (section.querySelector('.model-reprise-ligne') || annuler).focus();
        });
    }

    /**
     * « Reprendre… » un TABLEAU (lot C-b) : une copie dans le groupe affiché, avec ou sans ce qui est écrit, puis elle
     * s'ouvre. L'original ne change pas ; les images sont partagées. Un trimestre clos n'est jamais la destination.
     */
    async function reprendreTableau(choix) {
        var T = window.TableauBlancTableaux;
        var trimestreId = trimestreAffiche();
        if (!trimestreId) return;
        if (refuseAuTrimestreClos(T.cleListe(trimestreId), MOTS_REPRISE.gesteTableau)) return;
        var copie = null;
        try {
            copie = await T.reprendre({ deTrimestre: choix.trimestreId, versTrimestre: trimestreId, id: choix.tableau.id },
                { groupeActif: db.getSync('groupeCoursActif', null), avecEcrit: choix.avecEcrit });
        } catch (e) {
            console.warn('[Tableau blanc] Le tableau \u00e0 reprendre n\u2019a pas pu \u00eatre lu\u00a0:', e && e.name);
        }
        if (!copie) {
            notifications.erreur(MOTS_REPRISE.tableauAbsent[0], MOTS_REPRISE.tableauAbsent[1]);
            return;
        }
        annoncerLesCles([T.cleContenu(trimestreId, copie.id), T.cleListe(trimestreId), T.cleImages(trimestreId)], MOTS_REPRISE.gesteTableau);
        chargerFichiers();
        afficherCarrousel();
        await ouvrirTableau(copie.id);
    }

    /**
     * « Reprendre… » : pose dans le groupe affiché une COPIE SANS ANNOTATIONS d'un document d'un autre groupe ou d'un
     * autre trimestre, puis l'ouvre. La copie a son id, son fichier et sa vignette : l'original et ses annotations ne
     * changent pas, et supprimer l'un laisse l'autre. Le fichier d'abord, la fiche ensuite ; fichier absent ou espace
     * insuffisant : on le dit, rien n'est créé. Un trimestre clos peut être la source, jamais la destination.
     */
    async function reprendreDocument() {
        // Un trimestre clos n'est la destination ni d'un document ni d'un tableau : le refus vient avant la fenêtre.
        if (window.refuserSiTrimestreClos && window.refuserSiTrimestreClos(cle(CLE_FICHIERS), MOTS_REPRISE.geste)) return;
        var autres = autresDocuments();
        var lesTableaux = autresTableaux();
        if (autres.length === 0 && lesTableaux.length === 0) { mettreAJourBoutonReprendre(); return; }
        var choix = await demanderQuoiReprendre(autres, lesTableaux);
        if (!choix) return;
        if (choix.tableau) { await reprendreTableau(choix); return; }
        var source = choix.document;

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
       LE TABLEAU VIDE (lot B, 28 déc. 2026)
       =============================== */

    // Mots proposés (consigne du lot B, § 9), à valider par Grégoire ; ceux du menu sont dans js/tableau-blanc-menu.js.
    var MOTS_TABLEAU = {
        gesteEcrire: '\u00c9crire au tableau blanc',
        gesteCreer: 'Ouvrir un tableau',
        gesteRenommer: 'Renommer un tableau',
        gesteDupliquer: 'Dupliquer un tableau',
        gesteSupprimer: 'Supprimer un tableau',
        gesteFond: 'Changer le fond d\u2019un tableau',
        renommer: { titre: 'Renommer le tableau', message: 'Nom du tableau', confirmer: 'Renommer', vide: 'Donne un nom au tableau.' },
        supprimer: { message: 'Tout ce qui y est \u00e9crit sera effac\u00e9 pour de bon.', confirmer: 'Supprimer' },
        effacer: { titre: 'Effacer tout ce qui est \u00e9crit sur ce tableau\u00a0?', message: 'Tu pourras le r\u00e9tablir avec la fl\u00e8che de retour arri\u00e8re.', confirmer: 'Effacer' },
        echec: ['Tableau non enregistr\u00e9', 'Ce tableau n\u2019a pas pu \u00eatre enregistr\u00e9 sur cet appareil. Il reste \u00e0 l\u2019\u00e9cran\u00a0: Luciole r\u00e9essaie toute seule.'],
        echecOuverture: ['Tableau non ouvert', 'Ce tableau n\u2019a pas pu \u00eatre lu sur cet appareil. Il n\u2019a pas \u00e9t\u00e9 chang\u00e9\u00a0: essaie de l\u2019ouvrir de nouveau.']
    };

    /** Le trimestre affiché, ou null : sans trimestre, pas de tableau (js/tableau-blanc-tableaux.js). */
    function trimestreAffiche() {
        return typeof window.obtenirTrimestreId === 'function' ? (window.obtenirTrimestreId() || null) : null;
    }

    function ficheDuTableau(id) {
        return tableaux.filter(function(t) { return t.id === id; })[0] || null;
    }

    function afficherMenuDesTableaux() {
        var ouverte = tableau ? ficheDuTableau(tableau.id) : null;
        window.TableauBlancMenu.remplir({
            fiches: tableaux,
            ouvertId: tableau ? tableau.id : null,
            nomOuvert: tableau && tableau.atelier ? MOTS_ATELIER.nom : (ouverte ? String(ouverte.nom || '') : null),
            trimestreId: trimestreAffiche(),
            ouvertEstVide: !tableau || tableau.moteur.contenu().objets.length === 0
        });
    }

    /** Le codex apprend l'écriture, et le témoin dit « Enregistré » (comme les gestes des documents). */
    function annoncerLesCles(cles, geste) {
        if (window.annoncerEcritureUsager) window.annoncerEcritureUsager(cles, { geste: geste });
    }

    function refuseAuTrimestreClos(cleEcrite, geste, discret) {
        return !!(window.refuserSiTrimestreClos && window.refuserSiTrimestreClos(cleEcrite, geste, discret));
    }

    /* ----- la vue : une préférence de l'appareil, hors du codex. Se déplacer ne marque pas le codex. ----- */

    function lireVues() {
        try {
            var v = JSON.parse(localStorage.getItem(CLE_VUES));
            return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
        } catch (e) {
            return {};
        }
    }

    function cleDeLaVue(t) { return t.trimestreId + '/' + t.id; }

    /** Garde la vue du tableau `t` ; `vue` nulle : l'oublie (tableau supprimé). Les plus anciennes sortent au-delà de `VUES_GARDEES`. */
    function ecrireVue(t, vue) {
        try {
            var vues = lireVues();
            delete vues[cleDeLaVue(t)];
            if (vue) vues[cleDeLaVue(t)] = { x: Math.round(vue.x * 10) / 10, y: Math.round(vue.y * 10) / 10, z: Math.round(vue.z * 1000) / 1000 };
            var noms = Object.keys(vues);
            noms.slice(0, Math.max(0, noms.length - VUES_GARDEES)).forEach(function(n) { delete vues[n]; });
            localStorage.setItem(CLE_VUES, JSON.stringify(vues));
        } catch (e) { /* stockage refusé : la vue repartira de l'origine */ }
    }

    function surVueChangee() {
        var t = tableau;
        if (!t) return;
        var zoom = document.getElementById('model-tableau-zoom');
        if (zoom) zoom.textContent = Math.round(t.moteur.vue().z * 100) + '\u00a0%';
        clearTimeout(t.minuterieVue);
        t.minuterieVue = setTimeout(function() { ecrireVue(t, t.moteur.vue()); }, 400);
    }

    /* ----- la barre d'Annoter, au service du tableau ----- */

    function mettreAJourBoutonsDuTableau() {
        if (!tableau) return;
        var cadre = document.getElementById('model-conteneur-document');
        if (!cadre) return;
        cadre.querySelectorAll('#travaux-btn-undo').forEach(function(b) { b.disabled = !tableau.moteur.peutAnnuler(); });
        cadre.querySelectorAll('#travaux-btn-redo').forEach(function(b) { b.disabled = !tableau.moteur.peutRetablir(); });
        var pris = tableau.moteur.selection();
        var rienDePris = pris.length === 0;
        cadre.querySelectorAll('#travaux-btn-supprimer, #travaux-btn-dupliquer').forEach(function(b) { b.disabled = rienDePris; });
        // « Mettre devant », « Mettre derrière » : seulement quand une image, une vidéo ou un signe est pris.
        var ordre = document.getElementById('model-tableau-ordre');
        if (ordre) ordre.classList.toggle('u-hide', !pris.some(window.TableauBlancContenu.estMateriel));
        // Lot E1 : « Déverrouiller » un schéma pris seul, « Verrouiller » les signes qu'on en a libérés.
        var deverrouiller = document.getElementById('model-btn-deverrouiller');
        if (deverrouiller) deverrouiller.classList.toggle('u-hide', !tableau.moteur.peutDeverrouiller());
        var verrouiller = document.getElementById('model-btn-verrouiller');
        if (verrouiller) verrouiller.classList.toggle('u-hide', !tableau.moteur.peutVerrouiller());
        // Lot E2-b : « Retourner » un signe pris, « Décrocher » ce qui suit un autre objet.
        var retourner = document.getElementById('model-btn-retourner');
        if (retourner) retourner.classList.toggle('u-hide', !tableau.moteur.peutRetourner());
        var decrocher = document.getElementById('model-btn-decrocher');
        if (decrocher) decrocher.classList.toggle('u-hide', !tableau.moteur.peutDecrocher());
        marquerLesEtapes();
        if (tableau.atelier) window.TableauBlancPalette.marquerAtelier(tableau.moteur);
        window.TableauBlancMenu.marquerExporter(tableau.moteur.contenu().objets.length === 0);
    }

    /**
     * Lot E2-c : la barre des étapes paraît quand il y en a à jouer. Dans l'atelier, ce sont celles de la surface ;
     * sur un tableau, celles du schéma pris, sinon du premier schéma qui en a.
     */
    function etapesAJouer() {
        var e = tableau.moteur.etapes();
        if (tableau.atelier && e.surface) return { n: e.surface.n, j: e.surface.j, nom: '', surface: true };
        return e.schema ? { n: e.schema.n, j: e.schema.j, nom: e.schema.nom, surface: false } : null;
    }

    function marquerLesEtapes() {
        var barre = document.getElementById('model-tableau-etapes');
        if (!barre) return;
        var e = etapesAJouer();
        barre.classList.toggle('u-hide', !e);
        if (!e) return;
        document.getElementById('model-etapes-nom').textContent = window.TableauBlancMenu.MOTS.etapeDe(e.j + 1, e.n, e.nom);
        // Dans un trimestre clos, le schéma reste à l'étape où il a été laissé : en changer serait écrire.
        var fige = tableauEnLectureSeule();
        document.getElementById('model-btn-etape-prec').disabled = fige || e.j === 0;
        document.getElementById('model-btn-etape-suiv').disabled = fige || e.j >= e.n - 1;
    }

    function changerDEtape(pas) {
        if (!tableau) return;
        var e = etapesAJouer();
        if (!e) return;
        if (e.surface) tableau.moteur.changerDEtape(pas); else tableau.moteur.jouerLeSchema(pas);
    }

    /** Lot E2-b : l'aimant est une préférence de l'appareil ; son bouton dit s'il est allumé. */
    function marquerAimant() {
        var bouton = document.getElementById('model-btn-aimant');
        if (bouton) bouton.setAttribute('aria-pressed', window.TableauBlancPalette.aimantAllume() ? 'true' : 'false');
    }

    function basculerAimant() {
        window.TableauBlancPalette.basculerAimant();
        marquerAimant();
    }

    function marquerEcritCache() {
        var bouton = document.getElementById('model-btn-cacher-ecrit');
        if (bouton) bouton.setAttribute('aria-pressed', tableau && tableau.moteur.ecritEstCache() ? 'true' : 'false');
    }

    /** « Cacher ce qui est écrit » : seules les images et les vidéos restent ; écrire, ou un second toucher, remontre tout. */
    function basculerEcritCache() {
        if (tableau) tableau.moteur.cacherEcrit(!tableau.moteur.ecritEstCache());
    }

    /** « Effacer le tableau » : la fenêtre de Luciole, puis tout part ; Annuler le remet. */
    async function effacerLeTableau() {
        var t = tableau;
        if (!t || t.moteur.contenu().objets.length === 0) return;
        if (!tableauPeutEcrire()) return;
        if (typeof uiDialogues !== 'undefined') {
            var oui = await uiDialogues.confirmerAction({
                titre: MOTS_TABLEAU.effacer.titre,
                message: MOTS_TABLEAU.effacer.message,
                texteAnnuler: 'Annuler',
                texteConfirmer: MOTS_TABLEAU.effacer.confirmer,
                variante: 'danger'
            });
            if (oui !== true) return;
        }
        if (tableau !== t) return;   // le tableau a changé pendant la question
        t.moteur.toutEffacer();
    }

    // Ce que la barre d'Annoter sait demander à un moteur (`travauxAnnotation.setContext({ moteur })`).
    var moteurPourLaBarre = {
        annuler: function() { if (tableau) tableau.moteur.annuler(); },
        retablir: function() { if (tableau) tableau.moteur.retablir(); },
        dupliquerSelection: function() { if (tableau) tableau.moteur.dupliquerSelection(); },
        supprimerSelection: function() { if (tableau) tableau.moteur.supprimerSelection(); },
        effacerPage: effacerLeTableau,
        mettreAJourBoutonsHistorique: mettreAJourBoutonsDuTableau
    };

    /** Un trimestre clos : on ouvre, on se déplace, on n'écrit pas. Le refus est dit une fois par ouverture. */
    function tableauPeutEcrire() {
        var t = tableau;
        if (!t) return false;
        if (t.atelier) return true;   // la surface de l'atelier n'est d'aucun trimestre
        var refuse = refuseAuTrimestreClos(window.TableauBlancTableaux.cleContenu(t.trimestreId, t.id), MOTS_TABLEAU.gesteEcrire, t.refusDit);
        if (refuse) t.refusDit = true;
        return !refuse;
    }

    /** Le trimestre est-il clos ? Sans le dire : on regarde seulement (la marge d'une vidéo, lot D-b). */
    function tableauEnLectureSeule() {
        if (tableau && tableau.atelier) return false;
        return !tableau || refuseAuTrimestreClos(window.TableauBlancTableaux.cleContenu(tableau.trimestreId, tableau.id), MOTS_TABLEAU.gesteEcrire, true);
    }

    /* ----- enregistrer ----- */

    function surTableauModifie() {
        var t = tableau;
        if (!t) return;
        t.aEnregistrer = true;
        mettreAJourBoutonsDuTableau();
        planifierEnregistrement(t, DELAI_ENREGISTREMENT);
    }

    /** Différé après la dernière touche ; jamais pendant un trait ni un déplacement (l'échéance est repoussée). */
    function planifierEnregistrement(t, delai) {
        clearTimeout(t.minuterie);
        t.minuterie = setTimeout(function() {
            if (t.moteur.gesteEnCours()) { planifierEnregistrement(t, DELAI_ENREGISTREMENT); return; }
            enregistrerTableau(t);
        }, delai);
    }

    /** L'écriture du contenu : un tableau sous son trimestre ; l'atelier sur sa surface à lui (en démo, rien n'y entre : null). */
    function ecrireLeContenu(t, aEcrire) {
        if (t.atelier) return Promise.resolve(window.TableauBlancCollections.enregistrerAtelier(aEcrire));
        return window.TableauBlancTableaux.enregistrerContenu(t.trimestreId, t.id, aEcrire);
    }

    function annoncerLeContenu(t) {
        var T = window.TableauBlancTableaux;
        if (t.atelier) annoncerLesCles(window.TableauBlancCollections.CLE_ATELIER, MOTS_ATELIER.geste);
        else annoncerLesCles([T.cleContenu(t.trimestreId, t.id), T.cleListe(t.trimestreId)], MOTS_TABLEAU.gesteEcrire);
    }

    /**
     * Enregistre le tableau ouvert, tout de suite, sous son trimestre D'OUVERTURE. Un trait en cours est posé d'abord
     * (page cachée en plein trait). Un échec se dit, le contenu reste en mémoire, et un nouvel essai est planifié.
     * L'écriture part dans le même tour que l'appel : elle tient même si la page est quittée juste après.
     * @param {Object} [t] - le tableau à enregistrer ; par défaut, celui qui est ouvert
     * @returns {Promise<boolean>} faux si l'écriture a échoué
     */
    async function enregistrerTableau(t) {
        t = t || tableau;
        if (!t) return true;
        clearTimeout(t.minuterie);
        if (!t.ferme) t.moteur.terminerGeste();
        if (!t.aEnregistrer) return t.enCours ? (await t.enCours) !== false : true;
        if (t.enCours) {
            await t.enCours;
            if (!t.aEnregistrer) return true;
        }
        var contenu = t.moteur.contenu();
        // Une copie de la liste : le moteur continue d'y ajouter pendant que la base écrit celle-ci.
        var aEcrire = Object.assign({}, contenu, { objets: contenu.objets.slice() });
        t.aEnregistrer = false;
        t.enCours = ecrireLeContenu(t, aEcrire);
        var issue = await t.enCours;
        t.enCours = null;
        if (issue === false) {
            t.aEnregistrer = true;
            if (!t.echecDit && typeof notifications !== 'undefined') notifications.erreur(MOTS_TABLEAU.echec[0], MOTS_TABLEAU.echec[1]);
            t.echecDit = true;
            if (!t.ferme) planifierEnregistrement(t, 5000);
            return false;
        }
        t.echecDit = false;
        if (issue === true) annoncerLeContenu(t);
        return true;
    }

    /* ----- ouvrir, fermer ----- */

    function appliquerCouleurAuTableau() {
        var scene = document.getElementById('model-tableau-scene');
        if (scene) scene.style.background = db.getSync('travaux-fond-canvas', null) || '';
    }

    function marquerEcrireAuDoigt(oui) {
        var barre = document.getElementById('model-barre2');
        if (barre) barre.dataset.doigt = oui ? '1' : '0';
        var bouton = document.getElementById('model-btn-doigt');
        if (bouton) bouton.setAttribute('aria-pressed', oui ? 'true' : 'false');
    }

    function basculerEcrireAuDoigt() {
        if (!tableau) return;
        var oui = !tableau.moteur.ecritAuDoigt();
        tableau.moteur.definirEcrireAuDoigt(oui);
        marquerEcrireAuDoigt(oui);
    }

    function marquerOutilSurLaScene() {
        var scene = document.getElementById('model-tableau-scene');
        if (scene && typeof travauxOutils !== 'undefined') scene.dataset.outil = travauxOutils.getOutilActif().id;
    }
    window.addEventListener('travaux-outil-change', function() {
        if (!tableau) return;
        marquerOutilSurLaScene();
        // Quitter l'outil Texte garde ce qui est écrit (la zone de saisie ne se valide plus à la perte du curseur).
        if (!tableau.ferme && travauxOutils.getOutilActif().id !== 'texte') tableau.moteur.validerTexte();
    });

    /**
     * Ouvre un tableau de la liste affichée. Le document ou le tableau déjà ouvert est enregistré, puis fermé.
     */
    var rangDOuverture = 0;                       // la dernière ouverture demandée gagne
    var derniereFermeture = Promise.resolve();    // l'écriture du dernier tableau fermé

    /**
     * Le contenu du tableau à ouvrir, lu dans la base (il n'est pas en mémoire : clé à la demande, js/db.js).
     * L'écriture du tableau qu'on vient de fermer est attendue d'abord. Rend null quand on n'ouvre pas : un autre
     * geste a pris la place pendant la lecture, ou la lecture a échoué (c'est dit ; jamais un tableau vide à la
     * place du vrai, que le premier trait écraserait).
     */
    async function lireLeTableauAOuvrir(trimestreId, id) {
        var demande = ++rangDOuverture;
        var contenu;
        try {
            await derniereFermeture;
            contenu = await window.TableauBlancTableaux.lireContenu(trimestreId, id);
        } catch (e) {
            console.error('[Tableau blanc] Le tableau n\'a pas pu être lu :', e && e.name);
            if (demande === rangDOuverture && typeof notifications !== 'undefined') notifications.erreur(MOTS_TABLEAU.echecOuverture[0], MOTS_TABLEAU.echecOuverture[1]);
            return null;
        }
        if (demande !== rangDOuverture || tableau || fichierOuvertId) return null;
        if (trimestreAffiche() !== trimestreId || !ficheDuTableau(id)) return null;
        return contenu;
    }

    async function ouvrirTableau(id) {
        var fiche = ficheDuTableau(id);
        var trimestreId = trimestreAffiche();
        if (!fiche || !trimestreId) return;
        if (tableau && tableau.id === id && tableau.trimestreId === trimestreId) return;
        fermerTableau();
        if (fichierOuvertId) fermerVisionneuse();

        var T = window.TableauBlancTableaux;
        var contenu = await lireLeTableauAOuvrir(trimestreId, id);
        if (!contenu) return;

        installerLeTableau(id, trimestreId, contenu, { fond: fiche.fond });
    }

    /**
     * Monte le moteur sur la scène et la barre d'Annoter à son service : la partie commune à un tableau et à l'atelier.
     * @param {{fond: string, atelier?: boolean, retour?: string}} reglages - `atelier` : la surface de l'atelier, qui n'est
     *   d'aucun trimestre ; `retour` : le tableau à rouvrir en la quittant
     */
    function installerLeTableau(id, trimestreId, contenu, reglages) {
        var conteneurDoc = document.getElementById('model-conteneur-document');
        var barre = document.getElementById('model-barre2');
        var scene = document.getElementById('model-tableau-scene');
        // `conteneur` fait de ce cadre la visionneuse affichée : la barre d'Annoter s'y monte.
        travauxVisionneuse.setContext({ canvasDocument: document.getElementById('model-canvas-document'), conteneur: conteneurDoc });
        barre.dataset.tableau = '1';
        if (reglages.atelier) barre.dataset.atelier = '1';
        barre.dataset.doigt = '1';

        var moteur = window.TableauBlancMoteur.creer(scene, {
            peutEcrire: tableauPeutEcrire,
            enLectureSeule: tableauEnLectureSeule,
            surModification: surTableauModifie,
            surVue: surVueChangee,
            surSelection: mettreAJourBoutonsDuTableau,
            surStylet: function() { marquerEcrireAuDoigt(false); },
            lireImage: function(idFichier) { return travauxStockage.recupererBlob(idFichier); },
            surEcritCache: marquerEcritCache,
            aimant: function() { return window.TableauBlancPalette.aimantAllume(); },   // lot E2-b
            choisirVideo: choisirVideoDeNouveau,
            surVideoAbsente: direVideoAbsente
        });
        var imagesVues = {};
        window.TableauBlancContenu.fichiersDesImages(contenu.objets).forEach(function(i) { imagesVues[i] = true; });
        tableau = { id: id, trimestreId: trimestreId, atelier: !!reglages.atelier, retour: reglages.retour || null, moteur: moteur, aEnregistrer: false, minuterie: 0, minuterieVue: 0, enCours: null, refusDit: false, echecDit: false, videoAbsenteDite: false, ferme: false, imagesVues: imagesVues };
        travauxAnnotation.setContext({ moteur: moteurPourLaBarre });

        mettreAJourPlaceholder();
        appliquerCouleurAuTableau();
        travauxUI.monterBarreSeule();
        marquerOutilSurLaScene();
        if (typeof travauxDisposition !== 'undefined') travauxDisposition.reappliquer('annoter');

        moteur.ouvrir(contenu, { fond: reglages.fond, vue: lireVues()[cleDeLaVue(tableau)] });
        window.TableauBlancMenu.marquerMotif(moteur.fond());
        if (!reglages.atelier) sessionStorage.setItem(SESSION_KEY_TABLEAU, id);
        sessionStorage.removeItem(SESSION_KEY_FICHIER);
        window.TableauBlancPalette.surOuverture({ atelier: !!reglages.atelier, moteur: moteur });
        marquerAimant();
        mettreAJourBoutonsDuTableau();
        marquerEcritCache();
        surVueChangee();
        afficherCarrousel();
    }

    /* ----- l'atelier de signes (lot E2-a) : le même moteur, sur une surface à part ----- */

    // Mots proposés (consigne du lot E, § 9), à valider par Grégoire.
    var MOTS_ATELIER = {
        nom: 'Atelier de signes',
        geste: 'Dessiner dans l\u2019atelier de signes'
    };

    /** Ouvre l'atelier. Le tableau ouvert est enregistré, fermé, et se rouvrira en quittant l'atelier. */
    function ouvrirAtelier() {
        if (tableau && tableau.atelier) return;
        var retour = tableau ? tableau.id : null;
        fermerTableau({ garderLeDernier: true });   // si l'on quitte l'outil depuis l'atelier, ce tableau se rouvrira au retour
        if (fichierOuvertId) fermerVisionneuse();
        installerLeTableau('atelier', '', window.TableauBlancCollections.lireAtelier(), { fond: 'quadrille', atelier: true, retour: retour });
        afficherMenuDesTableaux();
    }

    /** Quitte l'atelier (sa surface est enregistrée) et rouvre le tableau d'où l'on venait, s'il est encore de la liste. */
    function fermerAtelier() {
        if (!tableau || !tableau.atelier) return;
        var retour = tableau.retour;
        fermerTableau();
        if (retour && ficheDuTableau(retour)) ouvrirTableau(retour);
    }

    /**
     * Ferme le tableau ouvert, après l'avoir enregistré (l'écriture part avant que le moteur ne s'éteigne).
     * @param {{garderLeDernier?: boolean, sansEnregistrer?: boolean}} [options] - `garderLeDernier` : il se rouvrira au
     *   retour dans l'outil ; `sansEnregistrer` : le tableau vient d'être supprimé
     */
    function fermerTableau(options) {
        rangDOuverture++;   // une ouverture encore en lecture est abandonnée : on vient de demander autre chose
        var t = tableau;
        if (!t) return;
        options = options || {};
        clearTimeout(t.minuterieVue);
        if (options.sansEnregistrer) clearTimeout(t.minuterie);
        else {
            // Les images que ce tableau ne désigne plus sont libérées APRÈS son enregistrement, et seulement s'il a réussi.
            var plusDesignees = imagesPlusDesignees(t);
            derniereFermeture = enregistrerTableau(t).catch(function() { return false; }).then(function(ecrit) {
                return ecrit === false || t.atelier ? ecrit : libererLesImages(t.trimestreId, plusDesignees).then(function() { return ecrit; });
            });
            ecrireVue(t, t.moteur.vue());
        }
        tableau = null;
        t.ferme = true;
        t.moteur.fermer();
        travauxUI.detruireLayoutAnnotation('model-conteneur-document');
        var barre = document.getElementById('model-barre2');
        if (barre) { delete barre.dataset.tableau; delete barre.dataset.doigt; delete barre.dataset.atelier; }
        window.TableauBlancPalette.surFermeture();
        var ordre = document.getElementById('model-tableau-ordre');
        if (ordre) ordre.classList.add('u-hide');
        travauxVisionneuse.setContext(null);
        travauxAnnotation.setContext(null);
        if (!options.garderLeDernier) sessionStorage.removeItem(SESSION_KEY_TABLEAU);
        mettreAJourPlaceholder();
        afficherMenuDesTableaux();
    }

    /** « Fermer » : le tableau ou le document ouvert. */
    function fermer() {
        if (!tableau) { fermerVisionneuse(); return; }
        travauxUI.quitterPleinEcran();
        fermerTableau();
    }

    /** Au retour dans l'outil : le dernier tableau ouvert se rouvre s'il est de la liste affichée. */
    function rouvrirLeDernierTableau() {
        var dernier = sessionStorage.getItem(SESSION_KEY_TABLEAU);
        if (dernier && !tableau && !fichierOuvertId && ficheDuTableau(dernier)) ouvrirTableau(dernier);
    }

    /* ----- les images (lot C) ----- */

    // Mots proposés (consigne du lot C, § 8), à valider par Grégoire ; ceux des boutons sont dans js/tableau-blanc-menu.js,
    // ceux de la fenêtre des pages dans js/tableau-blanc-pose.js.
    var MOTS_IMAGES = {
        geste: 'Poser une image sur un tableau',
        illisible: function(n) {
            return ['Image non pos\u00e9e', n === 1
                ? 'Un fichier n\u2019a pas pu \u00eatre lu comme une image\u00a0: il n\u2019a pas \u00e9t\u00e9 pos\u00e9.'
                : n + ' fichiers n\u2019ont pas pu \u00eatre lus comme des images\u00a0: ils n\u2019ont pas \u00e9t\u00e9 pos\u00e9s.'];
        },
        espace: ['Espace insuffisant', 'L\u2019image n\u2019a pas pu \u00eatre rang\u00e9e sur cet appareil\u00a0: elle n\u2019a pas \u00e9t\u00e9 pos\u00e9e. Lib\u00e8re de l\u2019espace, puis r\u00e9essaie.']
    };

    /** Les fichiers que le tableau `t` a désignés depuis son ouverture et que son contenu ne désigne plus. */
    function imagesPlusDesignees(t) {
        var encore = {};
        window.TableauBlancContenu.fichiersDesImages(t.moteur.contenu().objets).forEach(function(i) { encore[i] = true; });
        return Object.keys(t.imagesVues).filter(function(i) { return !encore[i]; });
    }

    /** Libère des images (js/tableau-blanc-tableaux.js) et l'annonce au codex si la liste du trimestre a changé. Ne lève jamais. */
    async function libererLesImages(trimestreId, ids) {
        if (!ids || ids.length === 0) return;
        var T = window.TableauBlancTableaux;
        try {
            var rapport = await T.libererImages(trimestreId, ids);
            if (rapport.sorties.length) annoncerLesCles(T.cleImages(trimestreId), MOTS_IMAGES.geste);
        } catch (e) {
            console.error('[Tableau blanc] Des images n\'ont pas pu être libérées ; elles restent rangées :', e && e.name);
        }
    }

    /**
     * Range puis pose des images sur le tableau `t`. Pour chacune, dans l'ordre : la préparer (`preparer()` rend
     * `{ blob, largeur, hauteur }`), ranger son FICHIER et sa fiche, puis seulement la poser. Une image illisible est
     * comptée et dite, les autres passent ; un fichier qui ne se range pas (espace) arrête la série et ne pose rien de plus.
     * @param {Object} t - le tableau ouvert au moment du geste
     * @param {Array<function(): Promise<Object>>} preparations
     */
    async function rangerPuisPoser(t, preparations) {
        var T = window.TableauBlancTableaux;
        var rangees = [], illisibles = 0, sansEspace = false;
        for (var i = 0; i < preparations.length && !sansEspace; i++) {
            var prete;
            try { prete = await preparations[i](); } catch (e) { illisibles++; continue; }
            try {
                var fiche = await T.inscrireImage(t.trimestreId, prete.blob, { largeur: prete.largeur, hauteur: prete.hauteur });
                t.imagesVues[fiche.id] = true;
                rangees.push({ img: fiche.id, largeur: prete.largeur, hauteur: prete.hauteur });
            } catch (e) {
                sansEspace = true;
            }
        }
        if (illisibles > 0 && typeof notifications !== 'undefined') { var m = MOTS_IMAGES.illisible(illisibles); notifications.erreur(m[0], m[1]); }
        if (sansEspace && typeof notifications !== 'undefined') notifications.erreur(MOTS_IMAGES.espace[0], MOTS_IMAGES.espace[1]);
        if (rangees.length === 0) return;
        var ids = rangees.map(function(r) { return r.img; });
        // Le tableau a été fermé pendant la préparation, ou la pose est refusée : rien ne désigne ces fichiers, ils repartent.
        var posees = tableau === t ? t.moteur.poserImages(rangees) : [];
        if (posees.length === 0) { await libererLesImages(t.trimestreId, ids); return; }
        annoncerLesCles(T.cleImages(t.trimestreId), MOTS_IMAGES.geste);
        travauxOutils.setOutilActif('selection');   // l'image arrive prise, l'outil Sélection en main
    }

    /** « Photo… » : une ou plusieurs photos de l'appareil (ou prises sur place, sur l'iPad). */
    async function poserPhotos() {
        var t = tableau;
        if (!t || t.atelier || !tableauPeutEcrire()) return;
        var fichiers = await window.TableauBlancPose.choisirPhotos();
        if (!fichiers.length) return;
        await rangerPuisPoser(t, fichiers.map(function(f) { return function() { return window.TableauBlancPose.preparerPhoto(f); }; }));
    }

    /** « Page d'un document… » : des pages d'un PDF de l'appareil ou d'un document du tableau blanc, avec ou sans ses annotations. */
    async function poserPages() {
        var t = tableau;
        if (!t || t.atelier || !tableauPeutEcrire()) return;
        var pages = await window.TableauBlancPose.choisirPages({
            documents: affiches,
            lireFichier: function(idDoc) { return travauxStockage.recupererBlob(idDoc); },
            annotationDe: function(idDoc) {
                var a = travauxStockage.obtenirAnnotationFichier(idDoc);
                return a && travauxUI.annotationContientDuContenu(a) ? a : null;
            }
        });
        if (!pages || !pages.length) return;
        await rangerPuisPoser(t, pages.map(function(p) { return function() { return Promise.resolve(p); }; }));
    }

    /* ----- les vidéos (lot C3) ----- */

    // Mots proposés (consigne du lot C3, § 8), à valider par Grégoire ; ceux des commandes sont dans js/tableau-blanc-video.js.
    var MOTS_VIDEO = {
        illisible: ['Vid\u00e9o non pos\u00e9e', 'Ce navigateur ne sait pas lire ce fichier vid\u00e9o. Essaie un fichier MP4 (H.264).'],
        illisibleDeNouveau: ['Vid\u00e9o non ouverte', 'Ce navigateur ne sait pas lire ce fichier vid\u00e9o. Rien n\u2019a chang\u00e9 sur le tableau.'],
        absente: ['Fichier de la vid\u00e9o \u00e0 choisir', 'Pour \u00e9crire sur cette vid\u00e9o, touche d\u2019abord \u00ab\u00a0Choisir de nouveau\u00a0\u00bb\u00a0: ce que tu \u00e9cris se lie \u00e0 un instant du film.'],
        autre: {
            titre: 'Ce n\u2019est pas le m\u00eame fichier',
            message: function(attendu, choisi) {
                return 'Le tableau attend ' + attendu + '. Tu as choisi ' + choisi + '. Si le film n\u2019est pas le m\u00eame, ce qui est \u00e9crit dessus ne tombera pas aux bons moments.';
            },
            confirmer: 'Utiliser ce fichier'
        }
    };

    /** Choisit une vidéo et la sonde. Null si on annule, ou si le navigateur ne la lit pas (dit avec `mots`). */
    async function choisirEtSonder(mots) {
        var fichier = await window.TableauBlancPose.choisirVideo();
        if (!fichier) return null;
        try {
            return { fichier: fichier, mesures: await window.TableauBlancVideo.sonder(fichier) };
        } catch (e) {
            if (typeof notifications !== 'undefined') notifications.erreur(mots[0], mots[1]);
            return null;
        }
    }

    /** « Vidéo… » : une vidéo de l'appareil. Le fichier y reste ; seuls son nom, son poids et sa durée vont au tableau. */
    async function poserVideo() {
        var t = tableau;
        if (!t || t.atelier || !tableauPeutEcrire()) return;
        var choix = await choisirEtSonder(MOTS_VIDEO.illisible);
        if (!choix || tableau !== t) return;
        if (t.moteur.poserVideo(choix.fichier, choix.mesures).length) travauxOutils.setOutilActif('selection');
    }

    function direLeFichier(v) {
        return '\u00ab\u00a0' + v.nom + '\u00a0\u00bb (' + window.TableauBlancVideo.minutes(v.duree) + ', ' + window.TailleFichier.dire(v.taille, { decimales: 1 }) + ')';
    }

    /** « Choisir de nouveau » : le fichier de la vidéo `id`. Un autre fichier n'est pris qu'après un avertissement. */
    async function choisirVideoDeNouveau(id) {
        var t = tableau;
        var choix = t && await choisirEtSonder(MOTS_VIDEO.illisibleDeNouveau);
        if (!choix || tableau !== t) return;
        var attendu = window.TableauBlancContenu.supportDe(t.moteur.contenu().objets, id);
        if (!attendu) return;
        if (!window.TableauBlancVideo.estLeMeme(attendu, choix.mesures)) {
            var oui = await uiDialogues.confirmerAction({
                titre: MOTS_VIDEO.autre.titre,
                message: MOTS_VIDEO.autre.message(direLeFichier(attendu), direLeFichier(choix.mesures)),
                texteConfirmer: MOTS_VIDEO.autre.confirmer
            });
            if (!oui || tableau !== t) return;
        }
        t.moteur.ouvrirVideo(id, choix.fichier, choix.mesures);
    }

    /** « Exporter… » (lot D). Rien n'est écrit : permis dans un trimestre clos et en démo. */
    function exporterTableau() {
        var t = tableau;
        if (!t || t.moteur.contenu().objets.length === 0) return;
        var fiche = ficheDuTableau(t.id);
        window.TableauBlancExportUI.ouvrir({
            moteur: t.moteur,
            nom: String((fiche && fiche.nom) || ''),
            couleur: db.getSync('travaux-fond-canvas', null) || '',
            lireImage: function(idFichier) { return travauxStockage.recupererBlob(idFichier); },
            choisirVideo: choisirVideoDeNouveau
        });
    }

    /** On a voulu écrire sur une vidéo sans son fichier : dit une fois par ouverture du tableau. */
    function direVideoAbsente() {
        if (!tableau || tableau.videoAbsenteDite || typeof notifications === 'undefined') return;
        tableau.videoAbsenteDite = true;
        notifications.info(MOTS_VIDEO.absente[0], MOTS_VIDEO.absente[1]);
    }

    /* ----- les gestes du menu ----- */

    /** « + Tableau » : un tableau vide, au groupe affiché (commun sans groupe), ouvert aussitôt. */
    async function nouveauTableau() {
        var T = window.TableauBlancTableaux;
        var trimestreId = trimestreAffiche();
        if (!trimestreId) return;
        if (refuseAuTrimestreClos(T.cleListe(trimestreId), MOTS_TABLEAU.gesteCreer)) return;
        var fiche = T.creer(trimestreId, { groupeActif: db.getSync('groupeCoursActif', null) });
        if (!fiche) return;
        annoncerLesCles([T.cleContenu(trimestreId, fiche.id), T.cleListe(trimestreId)], MOTS_TABLEAU.gesteCreer);
        chargerFichiers();
        await ouvrirTableau(fiche.id);
    }

    /** Lot C2 : un tableau vient d'être créé hors d'ici (tiré d'un modèle de la bibliothèque) ; la liste est relue, il s'ouvre. */
    async function ouvrirTableauCree(id) {
        chargerFichiers();
        afficherCarrousel();
        await ouvrirTableau(id);
    }

    async function renommerTableau(id) {
        var T = window.TableauBlancTableaux;
        var trimestreId = trimestreAffiche();
        var fiche = ficheDuTableau(id);
        if (!fiche || !trimestreId) return;
        if (refuseAuTrimestreClos(T.cleListe(trimestreId), MOTS_TABLEAU.gesteRenommer)) return;
        var nom = await uiDialogues.demanderSaisie({
            titre: MOTS_TABLEAU.renommer.titre,
            message: MOTS_TABLEAU.renommer.message,
            valeurInitiale: String(fiche.nom || ''),
            texteConfirmer: MOTS_TABLEAU.renommer.confirmer,
            valider: function(v) { return String(v || '').trim() ? '' : MOTS_TABLEAU.renommer.vide; }
        });
        if (nom === null || String(nom).trim() === String(fiche.nom || '')) return;
        if (!T.renommer(trimestreId, id, nom)) return;
        annoncerLesCles(T.cleListe(trimestreId), MOTS_TABLEAU.gesteRenommer);
        chargerFichiers();
        afficherCarrousel();
    }

    /** Dupliquer : la copie reçoit ce qui est enregistré (le tableau ouvert l'est d'abord), puis s'ouvre. */
    async function dupliquerTableau(id) {
        var T = window.TableauBlancTableaux;
        var trimestreId = trimestreAffiche();
        if (!ficheDuTableau(id) || !trimestreId) return;
        if (refuseAuTrimestreClos(T.cleListe(trimestreId), MOTS_TABLEAU.gesteDupliquer)) return;
        if (tableau && tableau.id === id && !(await enregistrerTableau(tableau))) return;
        var copie = await T.dupliquer(trimestreId, id, { groupeActif: db.getSync('groupeCoursActif', null) });
        if (!copie) return;
        annoncerLesCles([T.cleContenu(trimestreId, copie.id), T.cleListe(trimestreId)], MOTS_TABLEAU.gesteDupliquer);
        chargerFichiers();
        await ouvrirTableau(copie.id);
    }

    /** Supprimer : le codex proposé s'il n'est pas à jour, puis la fenêtre de Luciole. La fiche part avant le contenu. */
    async function supprimerTableau(id) {
        var T = window.TableauBlancTableaux;
        var trimestreId = trimestreAffiche();
        var fiche = ficheDuTableau(id);
        if (!fiche || !trimestreId) return;
        if (refuseAuTrimestreClos(T.cleListe(trimestreId), MOTS_TABLEAU.gesteSupprimer)) return;
        if (tableau && tableau.id === id) await enregistrerTableau(tableau);   // le codex proposé porte le dernier trait
        if (typeof Codex !== 'undefined' && !(await Codex.proposerAvantSuppression('tableauBlanc'))) return;
        var oui = await uiDialogues.confirmerAction({
            titre: 'Supprimer le tableau «\u00a0' + String(fiche.nom || '') + '\u00a0»\u00a0?',
            message: MOTS_TABLEAU.supprimer.message,
            texteAnnuler: 'Annuler',
            texteConfirmer: MOTS_TABLEAU.supprimer.confirmer,
            variante: 'danger'
        });
        if (oui !== true) return;
        var images = [];
        if (tableau && tableau.id === id && tableau.trimestreId === trimestreId) {
            images = Object.keys(tableau.imagesVues);   // celles qu'il a désignées depuis son ouverture, encore posées ou non
            fermerTableau({ sansEnregistrer: true });
        }
        images = images.concat(T.supprimer(trimestreId, id));
        ecrireVue({ trimestreId: trimestreId, id: id }, null);
        // La fiche est partie : ses images ne restent que si un autre tableau les désigne (une copie les partage).
        await libererLesImages(trimestreId, images);
        annoncerLesCles(T.cleListe(trimestreId), MOTS_TABLEAU.gesteSupprimer);
        chargerFichiers();
        afficherCarrousel();
    }

    /** Le motif du tableau ouvert (Vierge, Ligné, Quadrillé, Pointillé) : gardé sur sa fiche. */
    function choisirMotif(fond) {
        var t = tableau;
        if (!t || t.atelier) return;
        var T = window.TableauBlancTableaux;
        if (refuseAuTrimestreClos(T.cleListe(t.trimestreId), MOTS_TABLEAU.gesteFond)) return;
        var motif = window.TableauBlancContenu.fondConnu(fond);
        if (!T.modifierFiche(t.trimestreId, t.id, function(f) { f.fond = motif; f.dateModification = new Date().toISOString(); })) return;
        t.moteur.definirFond(motif);
        window.TableauBlancMenu.marquerMotif(motif);
        annoncerLesCles(T.cleListe(t.trimestreId), MOTS_TABLEAU.gesteFond);
        chargerFichiers();
        afficherMenuDesTableaux();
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
        // Sans le tableau blanc à l'écran, il n'y a rien à éteindre, et le contexte de la visionneuse n'est pas le sien.
        if (!outilAffiche) return;
        outilAffiche = false;

        // Le tableau ouvert est enregistré et fermé ; il se rouvrira au retour (`rouvrirLeDernierTableau`).
        fermerTableau({ garderLeDernier: true });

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
        fermer: fermer,
        nettoyer: nettoyerModelisation,
        // Le tableau vide (lot B)
        nouveauTableau: nouveauTableau,
        ouvrirTableau: ouvrirTableau,
        ouvrirAtelier: ouvrirAtelier,
        fermerAtelier: fermerAtelier,
        ouvrirTableauCree: ouvrirTableauCree,
        renommerTableau: renommerTableau,
        dupliquerTableau: dupliquerTableau,
        supprimerTableau: supprimerTableau,
        choisirMotif: choisirMotif,
        tableauZoomMoins: function() { if (tableau) tableau.moteur.zoomer(1 / 1.25); },
        tableauZoomPlus: function() { if (tableau) tableau.moteur.zoomer(1.25); },
        tableauZoomCent: function() { if (tableau) tableau.moteur.zoomCent(); },
        tableauToutVoir: function() { if (tableau) tableau.moteur.toutVoir(); },
        basculerEcrireAuDoigt: basculerEcrireAuDoigt,
        // Les images (lot C)
        poserPhotos: poserPhotos,
        poserPages: poserPages,
        poserVideo: poserVideo,
        basculerEcritCache: basculerEcritCache,
        exporterTableau: exporterTableau,   // lot D
        imageDevant: function() { if (tableau) tableau.moteur.ordonnerSelection(true); },
        imageDerriere: function() { if (tableau) tableau.moteur.ordonnerSelection(false); },
        deverrouillerSchema: function() { if (tableau) tableau.moteur.verrouillerSelection(false); },   // lot E1
        verrouillerSchema: function() { if (tableau) tableau.moteur.verrouillerSelection(true); },
        retournerSigne: function() { if (tableau) tableau.moteur.retournerSelection(); },   // lot E2-b
        decrocherSigne: function() { if (tableau) tableau.moteur.decrocherSelection(); },
        basculerAimant: basculerAimant,
        etapePrecedente: function() { changerDEtape(-1); },   // lot E2-c
        etapeSuivante: function() { changerDEtape(1); },
        // Avant l'enregistrement du codex (js/codex.js) : le dernier trait y est.
        enregistrerTableau: function() { return enregistrerTableau(); },
        tableauOuvert: function() { return tableau ? { id: tableau.id, trimestreId: tableau.trimestreId, moteur: tableau.moteur, aEnregistrer: tableau.aEnregistrer } : null; },
        fichierPrecedent: fichierPrecedent,
        fichierSuivant: fichierSuivant,
        reprendreDocument: reprendreDocument,
        surChangementDeContexte: surChangementDeContexte
    };


})();
