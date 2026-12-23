/* ===============================
   MODULE: TRAVAUX - IMPORT
   Import de fichiers travaux (PDF, images)
   Drag-drop, import en masse, jumelage auto par DA

   DEPENDANCES:
   - travaux-stockage.js (stockerBlob, ajouterFichierTravail, etc.)
   - trimestres.js (cle())
   - config.js (echapperHtml)
   - taille-fichier.js (window.TailleFichier.dire : #993)
   =============================== */

(function() {
    'use strict';

    /* ===============================
       CONSTANTES
       =============================== */

    const TYPES_ACCEPTES = [
        'application/pdf',
        'image/jpeg',
        'image/png',
        'image/heic',
        'image/heif',
        'image/webp'
    ];

    const EXTENSIONS_ACCEPTEES = ['.pdf', '.jpg', '.jpeg', '.png', '.heic', '.heif', '.webp'];

    /**
     * « Photographier une production », lot 2 (20 déc. 2026) : le dépôt lit aussi un ZIP de copies.
     * Le ZIP n'est PAS un format de copie : il est ouvert au dépôt (`lireZipDeCopies`) et ses
     * fichiers entrent dans la file un à un. `EXTENSIONS_ACCEPTEES` reste la liste des copies
     * (la réimportation d'une copie, elle, ne prend pas de ZIP).
     */
    const EXTENSIONS_DU_DEPOT = EXTENSIONS_ACCEPTEES.concat(['.zip']);

    /**
     * Poids au-delà duquel un ZIP est refusé au dépôt : 500 Mo (base 1000, comme `TailleFichier`).
     * ⚠ Seuil PROPOSÉ, pas mesuré sur l'iPad : JSZip lit l'archive entière en mémoire, puis chaque
     * copie en sort une seconde fois ; le navigateur de l'iPad coupe l'onglet bien avant 2 Go
     * (limite de `validerZipSecurite`). Repère : 30 élèves × 4 photos de 3 Mo font 360 Mo.
     */
    const TAILLE_MAX_ZIP_DEPOT = 500 * 1000 * 1000;

    /**
     * Vérifie les magic bytes d'un fichier pour confirmer son type réel.
     * @param {File|Blob} fichier - Le fichier à vérifier
     * @returns {Promise<boolean>} true si les magic bytes correspondent à un format image/PDF supporte
     */
    async function validerMagicBytes(fichier) {
        try {
            // Lire 16 octets : suffisant pour PDF/PNG/JPEG (4) + WebP signature
            // a l'offset 8-11 + HEIF ftyp + brand a l'offset 8-11.
            var slice = fichier.slice(0, 16);
            var buffer = await slice.arrayBuffer();
            var bytes = new Uint8Array(buffer);
            if (bytes.length < 4) return false;

            // PDF : %PDF (25 50 44 46)
            if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) return true;
            // PNG : 89 50 4E 47
            if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47) return true;
            // JPEG : FF D8 FF
            if (bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF) return true;
            // WebP : RIFF....WEBP (52 49 46 46 xx xx xx xx 57 45 42 50)
            // Necessite 12 octets minimum (offset 8-11). Le slice precedent
            // ne lisait que 8 octets, donc cette branche n'etait JAMAIS prise.
            if (bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
                bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return true;
            // HEIC/HEIF : ftyp a l'offset 4-7 + brand a l'offset 8-11.
            // Verifier le brand evite d'accepter MP4/MOV/3GP qui ont aussi ftyp.
            // Brands d'image legitimes : heic, heix, mif1, msf1, heim, heis, hevc,
            // hevx, avif (HEIF derive). Source : ISO/IEC 14496-12, ISO/IEC 23008-12.
            if (bytes.length >= 12 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
                var brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
                var brandsImage = ['heic', 'heix', 'mif1', 'msf1', 'heim', 'heis', 'hevc', 'hevx', 'avif'];
                if (brandsImage.indexOf(brand) !== -1) return true;
                // Sinon : c'est un autre conteneur ISO BMFF (MP4, MOV, etc.) -> rejeter
                return false;
            }

            return false;
        } catch (e) {
            console.warn('[Travaux-Import] Impossible de lire les magic bytes:', e);
            // Sur erreur de lecture : refuser plutot qu'accepter. Le fallback
            // "accepter par defaut" defait completement le check de securite :
            // un attaquant pouvait fabriquer un fichier qui erreur a la lecture
            // pour bypasser la validation.
            return false;
        }
    }

    // Patterns pour detecter un DA dans le nom de fichier
    // Ex: "1234567_travail.pdf", "Beaulieu_Emma_1234567.pdf", etc.
    const PATTERNS_DA = [
        /\b(\d{7})\b/,                    // 7 chiffres contigus
        /DA[_\-\s]?(\d{7})/i,             // DA1234567 ou DA_1234567
        /(\d{7})[_\-\s]/,                 // 1234567_ au debut
        /[_\-\s](\d{7})\./,               // _1234567. avant extension
    ];

    /**
     * T1 (chantier du demo, 6 oct. 2026) — DA du pack demo : « DEMO » + trois
     * chiffres (`DEMO011`). Aucun motif a sept chiffres ne le lit : les pages
     * d'une remise demo restaient sans DA, donc sans `groupeDocumentId`, et la
     * deuxieme tombait sur la garde de doublon (« Doublon detecte » vecu par
     * Gregoire, 5 oct.). C'est une DETECTION, pas une creation de DA : la regle
     * des sept chiffres reste intacte, et le motif n'est essaye qu'en mode demo,
     * APRES les motifs a sept chiffres.
     *
     * Tolerant a la casse et a l'accent (« demo », « démo », « De\u0301mo » en
     * NFD tel que macOS peut nommer un fichier) ; le DA rendu est normalise en
     * `DEMO###`, la forme du pack.
     */
    const PATTERN_DA_DEMO = /(?:^|[^a-z0-9\u00e0-\u00ff])(d(?:e|\u00e9|e\u0301)mo(\d{3}))(?![0-9])/i;

    /* ===============================
       PARSER NOM FICHIER LEA
       =============================== */

    /**
     * Suffixe de PAGE d'une remise multi-fichiers, en fin de nom de production.
     *
     * #603 — Une remise Lea qui arrive en plusieurs pages est numerotee a la
     * main au dezippage : « …_Portrait_de_lecteur-p1__Remis_le_… » et
     * « …-p2__Remis_le_… ». Ce suffixe designe LA PAGE, pas une autre
     * production : le laisser dans `nomProduction` donne deux
     * `groupeDocumentId` differents pour un seul document.
     *
     * Formes reconnues, en FIN de chaine seulement : « -p2 », « _p 2 »,
     * « page 2 », « partie 2 », « part2 », « (2) ».
     */
    const SUFFIXE_PAGE = /[\s\-_]*(?:\((\d{1,3})\)|(?:p(?:age)?|part(?:ie)?)\s*(\d{1,3}))$/i;

    /**
     * Parse un nom de fichier au format Lea :
     * NOM_DA_Production_Remis_le_AAAA-MM-JJ_HHhMMmSSs.ext
     * ou NOM_DA_Production__Remis_le_AAAA-MM-JJ_HHhMMmSSs.ext
     * @param {string} nomFichier - Le nom complet du fichier
     * @returns {Object} { nom, da, nomProduction, page, dateRemise, raw }
     */
    function parserNomFichierLea(nomFichier) {
        const resultat = { nom: '', da: '', nomProduction: '', page: null, dateRemise: null, raw: nomFichier };

        // Retirer l'extension
        const sanExt = nomFichier.replace(/\.[^.]+$/, '');

        // Separer sur _Remis_le_ ou __Remis_le_
        const separateur = /_?_Remis_le_/;
        const parties = sanExt.split(separateur);

        if (parties.length < 2) return resultat;

        const partieIdentite = parties[0];
        const partieDate = parties.slice(1).join('_Remis_le_');

        // Parser la date : AAAA-MM-JJ_HHhMMmSSs
        const matchDate = partieDate.match(/(\d{4})-(\d{2})-(\d{2})_(\d{2})h(\d{2})m(\d{2})s/);
        if (matchDate) {
            resultat.dateRemise = new Date(
                parseInt(matchDate[1]), parseInt(matchDate[2]) - 1, parseInt(matchDate[3]),
                parseInt(matchDate[4]), parseInt(matchDate[5]), parseInt(matchDate[6])
            );
        }

        // Extraire le DA depuis la partie identite. T1 — on coupe a la POSITION
        // du motif trouve, pas par `indexOf(da)` : un DA demo normalise
        // (`DEMO004`) n'est pas la sous-chaine ecrite (`demo004`).
        const trouve = localiserDA(partieIdentite);
        resultat.da = trouve ? trouve.da : '';

        if (trouve) {
            // Nom = tout avant le DA (nettoye des separateurs)
            resultat.nom = partieIdentite.substring(0, trouve.debut).replace(/[_\-]+$/, '').replace(/_/g, ' ').trim();

            // Production = tout apres le DA (nettoye des separateurs)
            resultat.nomProduction = partieIdentite.substring(trouve.fin).replace(/^[_\-]+/, '').replace(/_/g, ' ').trim();

            // #603 — Detacher le suffixe de page AVANT que `nomProduction` ne
            // serve de cle de regroupement. Sans cela, « -p1 » et « -p2 »
            // fabriquent deux documents la ou il n'y en a qu'un : pas
            // d'assemblage multi-pages, et un faux doublon a la confirmation
            // d'import. Le suffixe n'est retire que s'il RESTE un nom de
            // production apres coup — « 9000058_p2 » sans titre garde le sien.
            const matchPage = resultat.nomProduction.match(SUFFIXE_PAGE);
            if (matchPage) {
                const resteProduction = resultat.nomProduction.slice(0, matchPage.index).replace(/[\s\-_]+$/, '').trim();
                if (resteProduction) {
                    resultat.page = parseInt(matchPage[1] || matchPage[2], 10);
                    resultat.nomProduction = resteProduction;
                }
            }
        }

        return resultat;
    }

    /**
     * Cle de regroupement d'une remise LEA : DA + nom de production.
     *
     * #873 (decision Gregoire du 15 sept. 2026) — l'horodatage n'y entre plus :
     * tous les fichiers d'un eleve pour une production forment un document.
     * #876 — UN SEUL calcul, pour le depot ET pour la file restauree : une
     * cle recopiee depuis sessionStorage ressuscitait l'ancien format.
     *
     * @param {Object} parseLea - Resultat de parserNomFichierLea
     * @returns {string} '' si le nom n'est pas au format LEA complet
     */
    function cleDocumentLea(parseLea) {
        if (!parseLea || !parseLea.da || !parseLea.nomProduction) return '';
        return parseLea.da + '_' + parseLea.nomProduction.replace(/\s+/g, '-');
    }

    /**
     * #1231 — préfixe de la clé d'une copie RÉUNIE À LA MAIN (« Réunir en une
     * copie »). Elle ne dérive d'aucun nom : la restauration de la file la
     * recopie telle quelle au lieu de la recalculer depuis le nom Léa, et le
     * tri par page/date de `regrouperParDocument` ne la touche pas (l'ordre des
     * pages est celui que l'utilisateur a réglé aux flèches).
     */
    const PREFIXE_COPIE_REUNIE = 'copie_';

    function estCopieReunie(cleGroupe) {
        return typeof cleGroupe === 'string' && cleGroupe.indexOf(PREFIXE_COPIE_REUNIE) === 0;
    }

    /* ===============================
       ECRIRE UN NOM AU FORMAT LEA (« Photographier une production », 20 déc. 2026)
       =============================== */

    /** Un segment du nom : lettres (accents compris) et chiffres ; tout le reste devient « _ ». */
    function segmentDeNomLea(texte, avecChiffres) {
        const interdits = avecChiffres ? /[^a-zA-ZÀ-ÖØ-öø-ÿ0-9]+/g : /[^a-zA-ZÀ-ÖØ-öø-ÿ]+/g;
        return String(texte == null ? '' : texte).normalize('NFC')
            .replace(interdits, '_').replace(/^_+|_+$/g, '');
    }

    const EXTENSION_PAR_TYPE = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/heic': '.heic', 'image/heif': '.heif', 'image/webp': '.webp', 'application/pdf': '.pdf' };

    /**
     * Le nom d'une copie au format de Léa, l'inverse de `parserNomFichierLea` :
     * `Nom_DA_Production-p2_Remis_le_AAAA-MM-JJ_HHhMMmSSs.jpg`.
     *
     * Une copie photographiée dans Luciole, ou envoyée d'un appareil à l'autre, porte ce nom :
     * l'import de l'autre appareil y relit le DA, la production et la page, comme pour une
     * remise de Léa. Le nom de famille perd ses chiffres (le DA doit être le premier nombre lu) ;
     * le suffixe de page est toujours écrit quand `page` est donné, pour qu'un titre qui finit
     * comme un numéro de page (« Récap 2 ») ne soit pas rogné par `SUFFIXE_PAGE`.
     *
     * Fonction pure (verrouillée par tests/unit/photographier-une-copie.test.js).
     * @param {{nom: string, da: string, titreProduction: string, page: (number|null), date: Date, typeMIME: string}} p
     * @returns {string}
     */
    function ecrireNomFichierLea(p) {
        const deux = (n) => String(n).padStart(2, '0');
        const d = p.date instanceof Date && !isNaN(p.date) ? p.date : new Date();
        const horodatage = d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate())
            + '_' + deux(d.getHours()) + 'h' + deux(d.getMinutes()) + 'm' + deux(d.getSeconds()) + 's';
        const production = segmentDeNomLea(p.titreProduction, true) || 'Production';
        const page = p.page ? '-p' + p.page : '';
        return (segmentDeNomLea(p.nom, false) || 'Copie') + '_' + String(p.da || '')
            + '_' + production + page + '_Remis_le_' + horodatage
            + (EXTENSION_PAR_TYPE[p.typeMIME] || '.jpg');
    }

    /* ===============================
       LIRE UN ZIP DE COPIES (lot 2, 20 déc. 2026)
       =============================== */

    function estZip(fichier) {
        if (!fichier) return false;
        return /\.zip$/i.test(fichier.name || '')
            || fichier.type === 'application/zip' || fichier.type === 'application/x-zip-compressed';
    }

    /**
     * Le tri des entrées d'un ZIP, sans les lire : ce qui est une copie possible, ce qui est
     * écarté (et sera nommé), ce qui est ignoré sans bruit.
     *
     * Ignorés sans bruit : les dossiers, tout ce qui vit sous un dossier ou un nom caché
     * (`__MACOSX`, `.DS_Store`, `._photo.jpg`), les deux fichiers que l'export des travaux de
     * Luciole joint à ses archives (`_evaluations.json`, `_resume.json`) et la version annotée
     * (`…_annote.pdf`) d'une copie dont l'originale est dans le même dossier : l'importer
     * ferait deux copies d'une seule.
     *
     * Fonction pure (verrouillée par tests/unit/photographier-une-copie.test.js).
     * @param {string[]} chemins - noms des entrées qui ne sont pas des dossiers
     * @returns {{gardes: string[], ecartes: string[]}}
     */
    function trierEntreesDuZip(chemins) {
        const tous = new Set(chemins);
        const gardes = [];
        const ecartes = [];
        chemins.forEach(function (chemin) {
            const segments = String(chemin).split('/').filter(Boolean);
            if (segments.length === 0) return;
            if (segments.some(function (s) { return s === '__MACOSX' || s.charAt(0) === '.'; })) return;
            const nom = segments[segments.length - 1];
            if (segments.length === 1 && (nom === '_evaluations.json' || nom === '_resume.json')) return;
            const pos = nom.lastIndexOf('.');
            const ext = pos > 0 ? nom.slice(pos).toLowerCase() : '';
            if (!EXTENSIONS_ACCEPTEES.includes(ext)) { ecartes.push(nom); return; }
            const base = nom.slice(0, pos);
            if (/_annote$/.test(base)) {
                const originale = chemin.slice(0, chemin.length - nom.length) + base.replace(/_annote$/, '') + nom.slice(pos);
                if (tous.has(originale)) return;
            }
            gardes.push(chemin);
        });
        return { gardes: gardes, ecartes: ecartes };
    }

    /**
     * Ouvre un ZIP déposé et rend ses copies comme des fichiers déposés un à un.
     *
     * Défenses (règles de sécurité 3) : `validerZipSecurite` sur l'archive, `validerMagicBytes`
     * sur chaque copie ; garde de poids `TAILLE_MAX_ZIP_DEPOT` avant toute lecture.
     * Un ZIP dans le ZIP n'est pas ouvert : il est écarté et nommé.
     *
     * @param {File} fichierZip
     * @returns {Promise<{fichiers: File[], ecartes: string[], erreur: (string|null)}>}
     */
    async function lireZipDeCopies(fichierZip) {
        const rien = (erreur) => ({ fichiers: [], ecartes: [], erreur: erreur });
        if (fichierZip.size > TAILLE_MAX_ZIP_DEPOT) {
            return rien('Ce ZIP est trop lourd pour être ouvert ici ('
                + window.TailleFichier.dire(fichierZip.size, { decimales: 0 }) + ' ; limite : '
                + window.TailleFichier.dire(TAILLE_MAX_ZIP_DEPOT, { decimales: 0 })
                + '). Décompresse-le et dépose ses fichiers, ou envoie les productions en plus petits lots.');
        }
        if (typeof JSZip === 'undefined') return rien('Ce ZIP ne peut pas être ouvert ici. Décompresse-le et dépose ses fichiers.');
        let zip;
        try {
            zip = await JSZip.loadAsync(await fichierZip.arrayBuffer());
        } catch (e) {
            console.warn('[Travaux-Import] ZIP illisible :', e);
            return rien('Ce ZIP est illisible. Il est peut-être incomplet ou protégé par un mot de passe.');
        }
        const verdict = typeof validerZipSecurite === 'function' ? validerZipSecurite(zip) : { valide: false, erreur: 'Vérification du ZIP indisponible.' };
        if (!verdict.valide) return rien(verdict.erreur);

        const chemins = Object.keys(zip.files).filter(function (n) { return !zip.files[n].dir; });
        const tri = trierEntreesDuZip(chemins);
        const fichiers = [];
        const ecartes = tri.ecartes.slice();
        for (const chemin of tri.gardes) {
            const entree = zip.files[chemin];
            const nom = chemin.split('/').pop();
            try {
                const octets = await entree.async('arraybuffer');
                const type = determinerTypeMIME({ type: '', name: nom });
                const fichier = new File([octets], nom, {
                    type: type,
                    lastModified: entree.date instanceof Date && !isNaN(entree.date) ? entree.date.getTime() : Date.now()
                });
                if (await validerMagicBytes(fichier)) fichiers.push(fichier);
                else ecartes.push(nom);
            } catch (e) {
                console.warn('[Travaux-Import] Entrée du ZIP illisible :', e);
                ecartes.push(nom);
            }
        }
        return { fichiers: fichiers, ecartes: ecartes, erreur: null };
    }

    /**
     * Ce que l'écran dit d'un ZIP ouvert au dépôt : combien de fichiers y ont été lus, lesquels
     * sont écartés. Fonction pure (même banc).
     * @param {string} nomZip
     * @param {number} nbLus
     * @param {string[]} nomsEcartes
     * @returns {{type: string, message: string, details: string, journal: string}}
     */
    function bilanDuZip(nomZip, nbLus, nomsEcartes) {
        const ecartes = nomsEcartes || [];
        const pl = (n, un, plusieurs) => (n > 1 ? plusieurs : un);
        let message = 'ZIP « ' + nomZip + ' » : ' + nbLus + ' ' + pl(nbLus, 'fichier lu', 'fichiers lus');
        const journal = 'ZIP : ' + nbLus + ' ' + pl(nbLus, 'lu', 'lus') + ', ' + ecartes.length + ' ' + pl(ecartes.length, 'écarté', 'écartés');
        if (ecartes.length === 0) return { type: nbLus > 0 ? 'info' : 'warning', message: message + '.', details: '', journal: journal };
        message += ', ' + ecartes.length + ' ' + pl(ecartes.length, 'écarté', 'écartés') + ' (format non pris en charge)';
        return { type: 'warning', message: message, details: ecartes.join(', '), journal: journal };
    }

    // Compression images iPad (1400px, JPEG 0.80 pour import standard)
    const MAX_IMAGE_DIMENSION = 1400;
    const JPEG_QUALITY_IMPORT = 0.80;

    /* ===============================
       ETAT DU MODULE
       =============================== */

    let fichiersEnAttente = [];
    // La production choisie pour le lot (« S'applique à tout le lot ») ; elle tombe avec le lot (#1271,
    // `oublierProductionDuLot`). Lu au code le 27 nov. 2026, sans symptôme vécu : après un rechargement en
    // plein lot, cette variable repart vide alors que l'Inspecteur peut encore afficher la production gardée
    // en session (`genererEtape2Colonnes`, troisième repli) ; les fichiers déposés ensuite ne la reçoivent pas.
    let productionSelectionnee = '';
    let importEnCours = false;

    // Limiteur de concurrence pour la génération de thumbnails
    const THUMB_CONCURRENCE_MAX = 4;
    let _thumbEnCours = 0;
    let _thumbFile = [];
    let _thumbRefreshTimer = null;

    function _planifierRefreshUI() {
        if (_thumbRefreshTimer) return;
        _thumbRefreshTimer = setTimeout(function() {
            _thumbRefreshTimer = null;
            if (typeof window.rafraichirPipelineUI === 'function') {
                window.rafraichirPipelineUI();
            }
        }, 500);
    }

    async function _traiterThumbQueue() {
        while (_thumbEnCours < THUMB_CONCURRENCE_MAX && _thumbFile.length > 0) {
            const fichierPrepare = _thumbFile.shift();
            _thumbEnCours++;
            genererThumbnailQueue(fichierPrepare)
                .catch(function(err) { console.warn('[Travaux-Import] Erreur thumbnail:', err); })
                .finally(function() {
                    _thumbEnCours--;
                    _traiterThumbQueue();
                });
        }
    }

    function planifierThumbnail(fichierPrepare) {
        marquerHeicNonDecodable(fichierPrepare);
        _thumbFile.push(fichierPrepare);
        _traiterThumbQueue();
    }

    /**
     * Marque, DÈS L'ENTRÉE DANS LA FILE, un HEIC que ce contexte ne peut pas décoder.
     *
     * Sans ce marquage, l'impossibilité ne se découvrait qu'au moment de la
     * miniature : le fichier s'affichait « Dimensions inconnues », comme un
     * fichier corrompu, et ne disait ni ce qu'il était ni quoi faire (#597).
     * Ouverte par double-clic, l'application ne PEUT PAS décoder un HEIC — voir
     * `HeicDecodeur.decodagePossible()`. Autant le dire tout de suite.
     *
     * @param {Object} fichierPrepare - Le fichier prepare (modifie sur place)
     * @returns {boolean} true si le fichier a été marqué comme non décodable
     */
    function marquerHeicNonDecodable(fichierPrepare) {
        if (!fichierPrepare || fichierPrepare.heicConverti) return false;
        if (typeof window.HeicDecodeur === 'undefined') return false;
        if (!window.HeicDecodeur.estHeic(fichierPrepare.fichier, fichierPrepare.nomFichier)) return false;
        if (window.HeicDecodeur.decodagePossible()) return false;

        fichierPrepare.heicEchec = true;
        fichierPrepare.heicRaison = 'L\'application est ouverte directement depuis le disque : '
            + 'elle ne peut pas décoder le format HEIC dans ce mode. Convertis la photo en JPEG '
            + 'avant de l\'importer, ou demande une remise en JPEG.';
        return true;
    }

    /* ===============================
       DETECTION DA
       =============================== */

    /**
     * Tente d'extraire un DA depuis un nom de fichier
     * @param {string} nomFichier - Le nom du fichier
     * @returns {string} Le DA detecte ou chaine vide
     */
    function detecterDA(nomFichier) {
        const trouve = localiserDA(nomFichier);
        return trouve ? trouve.da : '';
    }

    /**
     * DA detecte ET sa place dans la chaine, pour que le parseur Lea coupe nom
     * et production au bon endroit.
     * @param {string} chaine
     * @returns {{da: string, debut: number, fin: number}|null}
     */
    function localiserDA(chaine) {
        for (const pattern of PATTERNS_DA) {
            const match = chaine.match(pattern);
            if (match && match[1]) {
                // Sept chiffres : position de la premiere occurrence, comme avant T1.
                const debut = chaine.indexOf(match[1]);
                return { da: match[1], debut: debut, fin: debut + match[1].length };
            }
        }
        // T1 — DA demo, en mode demo seulement, apres les sept chiffres.
        if (typeof estEnModeDemo === 'function' && estEnModeDemo()) {
            const match = chaine.match(PATTERN_DA_DEMO);
            if (match) {
                const debut = match.index + match[0].length - match[1].length;
                return { da: 'DEMO' + match[2], debut: debut, fin: debut + match[1].length };
            }
        }
        return null;
    }

    /**
     * Tente de jumeler un DA a un etudiant du groupe
     * @param {string} da - Le DA detecte
     * @returns {Object|null} L'etudiant trouve ou null
     */
    function trouverEtudiantParDA(da) {
        if (!da) return null;
        const etudiants = obtenirDonneesSelonMode('groupeEtudiants');
        return etudiants.find(e => e.da === da) || null;
    }

    /**
     * Beta 99.30 : Recense les fichiers de la file d'attente dont le DA détecté
     * appartient à un étudiant d'UN AUTRE groupe-cours du trimestre actif (ou
     * dont le coursId n'est pas celui du GC actif). Permet d'avertir l'utilisateur
     * qu'il importe potentiellement dans le mauvais contexte.
     *
     * @returns {Array<{gcId: string, groupe: string, gc: Object, count: number, das: string[]}>}
     *   Une entrée par GC concerné, ou [] si rien à signaler.
     */
    function detecterFichiersAutreGC() {
        try {
            const queue = obtenirFileDAttente();
            if (!queue || queue.length === 0) return [];

            // Lire la collection brute (non filtrée par GC actif)
            const tousEtudiants = (typeof db !== 'undefined' && typeof cle === 'function')
                ? (db.getSync(cle('groupeEtudiants'), []) || [])
                : [];
            const groupesCours = (typeof db !== 'undefined' && typeof cle === 'function')
                ? (db.getSync(cle('groupesCours'), []) || [])
                : [];
            if (!Array.isArray(tousEtudiants) || !Array.isArray(groupesCours)) return [];

            const gcActif = groupesCours.find(function(gc) { return gc && gc.actif; });
            const gcActifId = gcActif && gcActif.id;
            const normaliser = function(g) { return String(g || '').padStart(5, '0'); };

            const repartition = Object.create(null);
            queue.forEach(function(f) {
                if (!f) return;
                // Identifier l'étudiant probable. On NE se fie PAS à f.etudiantAssocie
                // pour décider si l'étudiant est du bon GC : obtenirDonneesSelonMode
                // filtre par coursId mais pas systématiquement par groupe, donc
                // f.etudiantAssocie peut pointer vers un étudiant d'un autre GC du
                // même cours. On revérifie ici via la collection brute.
                let etu = null;
                if (f.etudiantAssocie && f.etudiantAssocie.da) {
                    etu = tousEtudiants.find(function(e) { return e && e.da === f.etudiantAssocie.da; }) || f.etudiantAssocie;
                }
                if (!etu) {
                    const da = (f.parseLea && f.parseLea.da) || f.etudiantDA || f.daDetecte;
                    if (da) etu = tousEtudiants.find(function(e) { return e && e.da === da; });
                }
                // #611 — meme fonction que l'appariement d'import, sur la
                // collection BRUTE : `detecterFichiersAutreGC` sert justement a
                // trouver un eleve qui n'est PAS dans le groupe actif.
                if (!etu) etu = _apparierParNom(f.nomFichier, tousEtudiants);
                if (!etu) return;
                // Retrouver le GC d'appartenance via coursId + groupe
                const groupeEtu = etu.groupe || etu.groupeReel;
                const gcCible = groupesCours.find(function(gc) {
                    return gc
                        && gc.coursId === etu.coursId
                        && normaliser(gc.groupeNum) === normaliser(groupeEtu);
                });
                if (!gcCible || gcCible.id === gcActifId) return;
                if (!repartition[gcCible.id]) {
                    repartition[gcCible.id] = {
                        gcId: gcCible.id,
                        groupe: gcCible.groupeNum || '?',
                        gc: gcCible,
                        count: 0,
                        das: []
                    };
                }
                repartition[gcCible.id].count++;
                if (etu.da && repartition[gcCible.id].das.indexOf(etu.da) === -1) {
                    repartition[gcCible.id].das.push(etu.da);
                }
            });

            return Object.keys(repartition).map(function(k) { return repartition[k]; });
        } catch (e) {
            console.warn('[Travaux-Import] Erreur detecterFichiersAutreGC:', e);
            return [];
        }
    }

    /**
     * Minuscules et accents retires, pour comparer un nom de fiche a un nom de
     * fichier. « Côté » et « Cote » doivent etre le meme mot : Lea ne met pas
     * toujours les accents, et le systeme de fichiers de l'appareil non plus.
     *
     * @param {string} texte
     * @returns {string}
     */
    function _normaliserPourAppariement(texte) {
        return String(texte || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }

    /**
     * Decoupe en MOTS : tout ce qui n'est pas lettre latine ou chiffre separe.
     *
     * @param {string} texte
     * @returns {string[]} les mots, sans les vides
     */
    function _motsPourAppariement(texte) {
        return _normaliserPourAppariement(texte).split(/[^a-z0-9]+/).filter(Boolean);
    }

    /**
     * #611 (S5, constat S3 de l'audit du 30 aout 2026) — apparie un nom de
     * fichier a UN eleve d'une collection donnee, par MOTS ENTIERS normalises.
     *
     * L'ancienne version cherchait la SOUS-CHAINE : « Martineau_Yann.pdf »
     * contient « martin », donc le devoir de Yann Martineau partait chez Lea
     * Martin — sans un mot, puisque le bandeau « sans DA » ne se declenche que
     * lorsque AUCUNE association n'a ete faite. A l'inverse, « Roy » (trois
     * lettres, sous le seuil `nom.length > 3`) et « Côté » (accent absent du
     * nom de fichier) n'etaient jamais reconnus.
     *
     * DEUX CHANGEMENTS DE COMPORTEMENT, VOULUS, verrouilles par la sentinelle
     * `sentinelle-611-appariement-par-nom.test.js` :
     * 1. Un nom ambigu rend `null` au lieu de designer le premier de la liste.
     *    Une association fausse coute plus cher qu'une association manquante :
     *    elle range le travail sous le DA de quelqu'un d'autre.
     * 2. Les correspondances COMPLETES (nom ET prenom) sont examinees sur toute
     *    la collection avant le repli « nom seul ». L'ancienne boucle tranchait
     *    eleve par eleve, donc un homonyme place plus tot l'emportait sur
     *    l'eleve que le fichier nomme en entier.
     *
     * Fonction unique, appelee par `trouverEtudiantParNom` (collection du
     * groupe-cours actif) ET par `detecterFichiersAutreGC` (collection BRUTE,
     * qui doit justement trouver un eleve hors du groupe actif). Ce second
     * appel portait une copie de la logique fautive : elle est retiree.
     *
     * @param {string} nomFichier - Le nom du fichier
     * @param {Array} etudiants - La collection ou chercher
     * @returns {Object|null} L'eleve trouve, ou null si aucun ou plusieurs
     */
    function _apparierParNom(nomFichier, etudiants) {
        // Garde reprise de la copie locale de `detecterFichiersAutreGC` :
        // `trouverEtudiantParNom` LEVAIT sur un nom absent. Ses deux appelants
        // ont ete verifies un par un — `preparerFichier` passe `fichier.name`,
        // `reevaluerAssociationsQueue` teste `f.nomFichier` avant d'appeler :
        // aucun ne s'appuie sur ce jet. C'est cette verification qui autorise
        // le passage a `null`, pas la propriete du code.
        if (!nomFichier) return null;
        const liste = Array.isArray(etudiants) ? etudiants.filter(e => e && e.nom) : [];
        if (liste.length === 0) return null;

        const motsFichier = new Set(_motsPourAppariement(String(nomFichier).replace(/\.[^.]+$/, '')));

        // Tous les mots de `valeur` figurent dans le nom du fichier, en entier.
        // La condition `mots.length > 0` n'est PAS une precaution : sans elle,
        // une fiche dont le nom ne produit aucun mot apres normalisation (nom
        // fait de ponctuation, ou ecrit dans un alphabet que la decoupe efface)
        // passerait par `[].every() === true`, s'apparierait a TOUS les
        // fichiers, et rendrait ambigu — donc `null` — tout appariement
        // legitime du groupe.
        const presentEnEntier = (valeur) => {
            const mots = _motsPourAppariement(valeur);
            return mots.length > 0 && mots.every(mot => motsFichier.has(mot));
        };

        // 1. Nom ET prenom presents comme mots entiers : un seul, ou rien.
        const complets = liste.filter(e => presentEnEntier(e.nom) && presentEnEntier(e.prenom));
        if (complets.length > 0) return complets.length === 1 ? complets[0] : null;

        // 2. Repli : le nom seul, et un seul eleve de la collection le porte.
        const parNom = liste.filter(e => presentEnEntier(e.nom));
        return parNom.length === 1 ? parNom[0] : null;
    }

    /**
     * Tente de jumeler par nom dans le fichier, parmi les eleves du
     * groupe-cours actif.
     * @param {string} nomFichier - Le nom du fichier
     * @returns {Object|null} L'etudiant trouve ou null
     */
    function trouverEtudiantParNom(nomFichier) {
        return _apparierParNom(nomFichier, obtenirDonneesSelonMode('groupeEtudiants'));
    }

    /* ===============================
       VALIDATION FICHIERS
       =============================== */

    /**
     * Verifie si un fichier est d'un type accepte
     * @param {File} fichier - Le fichier a verifier
     * @returns {boolean}
     */
    function estTypeAccepte(fichier) {
        if (TYPES_ACCEPTES.includes(fichier.type)) return true;
        const ext = '.' + fichier.name.split('.').pop().toLowerCase();
        return EXTENSIONS_ACCEPTEES.includes(ext);
    }

    /**
     * Determine le type MIME a partir du fichier
     * @param {File} fichier - Le fichier
     * @returns {string} Type MIME
     */
    function determinerTypeMIME(fichier) {
        if (fichier.type) return fichier.type;
        const ext = fichier.name.split('.').pop().toLowerCase();
        const types = {
            'pdf': 'application/pdf',
            'jpg': 'image/jpeg', 'jpeg': 'image/jpeg',
            'png': 'image/png',
            'heic': 'image/heic', 'heif': 'image/heif',
            'webp': 'image/webp'
        };
        return types[ext] || 'application/octet-stream';
    }

    /**
     * Verifie si c'est un PDF
     * @param {string} typeMIME - Le type MIME
     * @returns {boolean}
     */
    function estPDF(typeMIME) {
        return typeMIME === 'application/pdf';
    }

    /**
     * Verifie si c'est une image
     * @param {string} typeMIME - Le type MIME
     * @returns {boolean}
     */
    function estImage(typeMIME) {
        return typeMIME.startsWith('image/');
    }

    /* ===============================
       COMPRESSION IMAGES
       =============================== */

    /**
     * Les dimensions qu'une photo garde quand elle est importée SEULE (#1286).
     *
     * Son grand côté est plafonné à `MAX_IMAGE_DIMENSION` (1 400 px ; maintenu par Grégoire
     * le 22 déc. 2026). Deux photos réunies en un PDF échappent à ce plafond : elles ne
     * passent pas par `compresserImageSiNecessaire`.
     *
     * Source unique de `compresserImageSiNecessaire` (ce qui est fait) et de l'Aperçu
     * d'Évaluation › Préparer (ce que l'écran annonce, `tailleGardee` dans travaux-ui.js) :
     * ils ne peuvent plus se contredire.
     *
     * @param {number} w - Largeur en pixels
     * @param {number} h - Hauteur en pixels
     * @returns {{w: number, h: number}} Inchangées si la photo tient sous le plafond
     */
    function dimensionsPhotoSeule(w, h) {
        if (w <= MAX_IMAGE_DIMENSION && h <= MAX_IMAGE_DIMENSION) return { w: w, h: h };
        if (w > h) return { w: MAX_IMAGE_DIMENSION, h: Math.round(h * (MAX_IMAGE_DIMENSION / w)) };
        return { w: Math.round(w * (MAX_IMAGE_DIMENSION / h)), h: MAX_IMAGE_DIMENSION };
    }

    /**
     * Compresse une image si necessaire (iPad)
     * Redimensionne et convertit en JPEG
     * @param {Blob} blob - Le blob image original
     * @param {string} typeMIME - Le type MIME
     * @returns {Promise<Blob>} Le blob compresse
     */
    async function compresserImageSiNecessaire(blob, typeMIME) {
        // Les PDF ne sont pas compresses
        if (estPDF(typeMIME)) return blob;

        return new Promise((resolve, reject) => {
            const img = new Image();
            const url = URL.createObjectURL(blob);

            img.onload = () => {
                URL.revokeObjectURL(url);

                // Le plafond d'une photo gardée seule : `dimensionsPhotoSeule`, que l'Aperçu lit aussi.
                const { w, h } = dimensionsPhotoSeule(img.width, img.height);

                // Pas de compression si deja petit
                if (w === img.width && h === img.height) {
                    resolve(blob);
                    return;
                }

                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, w, h);

                canvas.toBlob(
                    (blobCompresse) => {
                        resolve(blobCompresse);
                    },
                    'image/jpeg',
                    JPEG_QUALITY_IMPORT
                );
            };

            img.onerror = () => {
                URL.revokeObjectURL(url);
                resolve(blob); // fallback: garder l'original
            };

            img.src = url;
        });
    }

    /* ===============================
       IMPORT FICHIERS
       =============================== */

    /**
     * Traite un fichier pour l'import
     * @param {File} fichier - Le fichier a importer
     * @returns {Object} Infos du fichier en attente
     */
    function preparerFichier(fichier) {
        const typeMIME = determinerTypeMIME(fichier);
        const daDetecte = detecterDA(fichier.name);
        const etudiant = trouverEtudiantParDA(daDetecte) || trouverEtudiantParNom(fichier.name);
        const parseLea = parserNomFichierLea(fichier.name);

        // Cle de regroupement pour assemblage multi-pages
        let groupeDocumentId = '';
        if (parseLea.da && parseLea.nomProduction) {
            // Format LEA complet : DA + nom production. Tous les fichiers d'un
            // eleve pour une production forment UN document ; l'enseignant
            // trie a la main dans le pipeline (« Defaire le regroupement »,
            // apercus classes par date).
            //
            // #873 (decision Gregoire du 15 sept. 2026) — l'horodatage de #609
            // est RETIRE de la cle. #609 supposait que Lea horodate la remise
            // et que les pages en partagent la seconde : mesure fausse sur le
            // lot reel du 15 sept., ou les photos d'une meme remise portent
            // 09h46m45s, 09h46m55s… Chaque page devenait son propre document,
            // rien ne s'assemblait, et toutes les pages apres la premiere
            // etaient annoncees « doublon » (a renommer) a la confirmation.
            groupeDocumentId = cleDocumentLea(parseLea);
        } else if (daDetecte && productionSelectionnee) {
            // Fallback : DA detecte + production globale selectionnee
            groupeDocumentId = daDetecte + '_' + productionSelectionnee;
        } else if (daDetecte) {
            // Fallback minimal : regrouper par DA seul
            groupeDocumentId = daDetecte + '_auto';
        }

        return {
            fichier: fichier,
            fichierOriginal: fichier,
            nomFichier: fichier.name,
            typeMIME: typeMIME,
            tailleFichier: fichier.size,
            // #610 (S2) — la taille du `File` DÉPOSÉ, figée une fois pour toutes.
            // `tailleFichier` bouge : la préparation compresse, et un HEIC devient
            // un JPEG (`convertirSiHeic`). Rattacher un blob en comparant
            // `tailleFichier` échouerait donc sur toutes les photos d'iPhone.
            tailleOriginale: fichier.size,
            daDetecte: daDetecte,
            etudiantAssocie: etudiant,
            etudiantDA: etudiant ? etudiant.da : daDetecte,
            estPDF: estPDF(typeMIME),
            estImage: estImage(typeMIME),
            statut: 'en-attente',
            // Pipeline
            parseLea: parseLea,
            pipelineStatut: 'apercu',
            groupeDocumentId: groupeDocumentId,
            thumbnailDataUrl: null,
            productionId: '',
            // Metadata import
            modeImport: 'lea',
            nomDocumentLibre: '',
            dateFichier: new Date(fichier.lastModified),
            operations: []
        };
    }

    /**
     * Ajoute des fichiers a la liste d'attente
     * @param {FileList|Array} fichiers - Les fichiers a ajouter
     * @returns {Array} Les fichiers prepares
     */
    function ajouterFichiersEnAttente(fichiers) {
        const acceptes = [];

        for (const fichier of fichiers) {
            if (estTypeAccepte(fichier)) {
                const prepare = preparerFichier(fichier);
                detecterFormatEtRouter(prepare);
                // Mode jeton de reprise : marquer les fichiers ajoutés pendant que le mode est actif
                if (productionSelectionnee === '__jeton_reprise__') {
                    prepare.estReprise = true;
                    prepare.productionIdParLea = false;
                    // Le productionId sera défini par le sous-sélecteur de jeton
                    var jetonProd = (typeof sessionStorage !== 'undefined') ? sessionStorage.getItem(cle('travaux-jeton-production')) : '';
                    if (jetonProd) {
                        prepare.productionId = jetonProd;
                    }
                }
                // Sélecteur global explicite : prime sur parseLea (intention utilisateur forte)
                else if (productionSelectionnee) {
                    prepare.productionId = productionSelectionnee;
                    prepare.productionIdParLea = false;
                }
                // Pas de sélecteur global : matching par nom LEA si disponible
                else if (!prepare.productionId && prepare.parseLea && prepare.parseLea.nomProduction) {
                    const productions = obtenirDonneesSelonMode('productions');
                    const nomNorm = normaliserNomProduction(prepare.parseLea.nomProduction);
                    if (nomNorm && productions.length) {
                        const prodTrouvee = productions.find(p => {
                            const titre = normaliserNomProduction(p.titre || p.nom || '');
                            return titre && correspondanceProduction(titre, nomNorm);
                        }) || productions.find(p => {
                            const titre = normaliserNomProduction(p.titre || p.nom || '');
                            return titre && correspondanceProduction(nomNorm, titre);
                        });
                        if (prodTrouvee) {
                            prepare.productionId = prodTrouvee.id;
                            prepare.productionIdParLea = true;
                        }
                    }
                }
                fichiersEnAttente.push(prepare);
                acceptes.push(prepare);
                // Générer les thumbnails via le planificateur (max 4 concurrentes)
                planifierThumbnail(prepare);
            } else {
                console.warn(`[Travaux-Import] Type refuse: ${fichier.name} (${fichier.type})`);
            }
        }

        // Lot « d'un seul tenant » (10 nov. 2026) : les pages d'une production se suivent dès
        // le dépôt, dans l'ordre de remise. Seules les productions qui viennent de recevoir une
        // page sont triées ; les autres gardent l'ordre réglé aux flèches.
        rassemblerLaFile(new Set(acceptes.map(f => f.groupeDocumentId).filter(Boolean)));
        persisterFileDAttente();
        return acceptes;
    }

    /**
     * Importe un seul fichier
     * @param {Object} fichierPrepare - Le fichier prepare
     * @param {string} productionId - ID de la production
     * @returns {Promise<Object>} Le fichier importe
     */
    async function importerFichier(fichierPrepare, productionId) {
        if (!fichierPrepare.fichier) {
            throw new Error('Le fichier original n\'est plus disponible (session expirée). Veuillez re-déposer le fichier.');
        }

        // Filet : la file peut contenir un HEIC non converti si la génération de
        // miniature n'a pas eu lieu (blob rattaché tardivement, échec passager).
        // Sans ce second passage, on archiverait un fichier illisible.
        try {
            await convertirSiHeic(fichierPrepare);
        } catch (e) {
            throw new Error('Le fichier « ' + (fichierPrepare.nomFichier || 'inconnu')
                + ' » est au format HEIC et n\'a pas pu être converti : ' + (e.message || e)
                + '. Demande une remise en JPEG ou en PDF.');
        }

        const typeMIME = fichierPrepare.typeMIME;
        let blob = fichierPrepare.fichier;

        // Validation magic bytes (A2 — audit sécurité)
        var magicValide = await validerMagicBytes(blob);
        if (!magicValide) {
            throw new Error('Le fichier « ' + (fichierPrepare.nomFichier || 'inconnu') + ' » ne correspond pas à un format d\'image ou PDF valide. Il a peut-être été renommé.');
        }

        // Compresser les images si necessaire
        if (fichierPrepare.estImage) {
            blob = await compresserImageSiNecessaire(blob, typeMIME);
        }

        // Generer la miniature
        let thumbnail = '';
        let nombrePages = 1;

        if (fichierPrepare.estPDF) {
            try {
                const result = await travauxStockage.genererMiniaturePDF(blob);
                thumbnail = result.thumbnail;
                nombrePages = result.nombrePages;
            } catch (e) {
                console.warn('[Travaux-Import] Erreur miniature PDF:', e);
            }
        } else if (fichierPrepare.estImage) {
            try {
                thumbnail = await travauxStockage.genererMiniatureImage(blob);
            } catch (e) {
                console.warn('[Travaux-Import] Erreur miniature image:', e);
            }
        }

        // Phase 4 : vérifier s'il existe déjà un fichier actif avec (etudiantDA, productionId)
        // Les fichiers de reprise (jeton) et les livrables additionnels assumés
        // ne sont pas des doublons — ils coexistent avec l'original.
        //
        // #604 — `remplaceExistant` est le TROISIÈME contournement, et il
        // manquait. Sans lui, la branche « Remplacer l'existant » rappelait
        // cette fonction sur le même couple, récupérait le sentinel
        // `{doublon:true}` — donc n'importait RIEN — puis jetait quand même
        // l'ancien fichier à la corbeille. Les deux disparaissaient.
        if (fichierPrepare.etudiantDA && productionId &&
            !fichierPrepare.estReprise && !fichierPrepare.livrableAdditionnel &&
            !fichierPrepare.remplaceExistant) {
            const existants = travauxStockage.obtenirFichiersGroupeActif()
                .filter(f => f.etudiantDA === fichierPrepare.etudiantDA && f.productionId === productionId);
            if (existants.length > 0) {
                return { doublon: true, fichierExistant: existants[0], fichierPrepare: fichierPrepare, productionId: productionId };
            }
        }

        // #610 (S1) — LE DOUBLON DES FICHIERS QU'ON NE PEUT PAS IDENTIFIER.
        // La clé (DA, production) ci-dessus ne peut rien dire d'un fichier sans
        // DA ou sans production — or la confirmation autorise explicitement
        // l'import « sans production associée », et le bandeau « sans DA » n'est
        // pas bloquant. Scénario mesuré : 40 photos sans DA, l'iPad en veille au
        // 25e fichier ; au retour la file en affiche 40 « à re-déposer » ;
        // l'enseignant re-dépose et confirme. 25 fichiers en double, aucun
        // avertissement, et l'écran annonce « 40 fichier(s) importé(s) ».
        //
        // À défaut d'identité, on reconnaît les mêmes OCTETS : nom d'origine et
        // taille, dans le groupe-cours actif. `blob.size` est la taille après
        // compression, donc comparable au `tailleFichier` stocké.
        //
        // Les trois contournements assumés valent ici comme au-dessus : un
        // remplacement et un livrable additionnel ne sont pas des doublons.
        if ((!fichierPrepare.etudiantDA || !productionId)
            && !fichierPrepare.estReprise
            && !fichierPrepare.livrableAdditionnel
            && !fichierPrepare.remplaceExistant) {
            const memesOctets = travauxStockage.obtenirFichiersGroupeActif()
                .filter(f => f.nomFichierLea === fichierPrepare.nomFichier
                          && f.tailleFichier === blob.size);
            if (memesOctets.length > 0) {
                return {
                    doublon: true,
                    fichierExistant: memesOctets[0],
                    fichierPrepare: fichierPrepare,
                    productionId: productionId,
                    critere: 'nom-taille'
                };
            }
        }

        // Identifier le cours actif pour taguer le fichier
        const coursActif = (typeof db !== 'undefined') ? db.getSync('infoCours', null) : null;
        const gcActif = (typeof db !== 'undefined') ? db.getSync('groupeCoursActif', null) : null;

        // Creer les metadonnees
        const metadonnees = {
            etudiantDA: fichierPrepare.etudiantDA,
            productionId: productionId,
            coursId: coursActif ? coursActif.id : '',
            groupeCoursId: gcActif ? gcActif.id : '',
            // Un HEIC converti est archivé sous un nom en .jpg : le nom voyage
            // jusque dans l'export, et « .HEIC » sur un contenu JPEG ferait
            // échouer l'ouverture chez qui reçoit le fichier.
            nomFichier: fichierPrepare.heicConverti
                ? window.HeicDecodeur.renommerEnJpg(fichierPrepare.nomFichier)
                : fichierPrepare.nomFichier,
            typeMIME: typeMIME,
            tailleFichier: blob.size,
            nombrePages: nombrePages,
            thumbnailDataUrl: thumbnail,
            source: 'import-local',
            importePar: 'single',
            // Pipeline metadata
            nomFichierLea: fichierPrepare.nomFichier,
            leaParsed: fichierPrepare.parseLea || null,
            groupeDocumentId: fichierPrepare.groupeDocumentId || '',
            // Metadata import (LEA / Libre)
            modeImport: fichierPrepare.modeImport || 'lea',
            nomDocumentLibre: fichierPrepare.nomDocumentLibre || '',
            dateFichier: fichierPrepare.dateFichier ? fichierPrepare.dateFichier.toISOString() : null,
            format11x17: fichierPrepare.format11x17 || false,
            // Jeton de reprise
            evaluationId: fichierPrepare.evaluationId || '',
            estReprise: fichierPrepare.estReprise || false,
            // Livrable additionnel assumé (PDF + image, plusieurs versions, etc.)
            livrableAdditionnel: fichierPrepare.livrableAdditionnel || false
        };

        // Ajouter les metadonnees
        const fichierTravail = travauxStockage.ajouterFichierTravail(metadonnees);
        // #1140 : trimestre clos, l'ajout est refusé (le témoin l'a dit) ; aucun blob n'est écrit.
        if (!fichierTravail) throw new Error('Trimestre clos : production non importée.');

        // Stocker le blob (avec rollback des métadonnées si échec)
        try {
            await travauxStockage.stockerBlob(
                fichierTravail.id,
                blob,
                fichierPrepare.etudiantDA,
                productionId
            );
        } catch (e) {
            // Rollback : supprimer les métadonnées orphelines
            travauxStockage.supprimerFichierTravail(fichierTravail.id);
            throw e;
        }

        fichierPrepare.statut = 'importe';
        fichierPrepare.id = fichierTravail.id;

        return fichierTravail;
    }

    /**
     * Importe tous les fichiers en attente
     * @param {string} productionId - ID de la production cible
     * @param {Function} onProgression - Callback de progression (index, total)
     * @returns {Promise<Object>} Resultat de l'import {importes, erreurs}
     */
    async function importerTous(productionId, onProgression) {
        if (importEnCours) {
            console.warn('[Travaux-Import] Import deja en cours');
            return { importes: 0, erreurs: 0 };
        }

        // #1140 (14 déc. 2026) : trimestre clos, l'import entier est refusé à voix haute, avant
        // tout fichier traité ; la file d'attente reste telle quelle.
        if (window.refuserSiTrimestreClos && window.refuserSiTrimestreClos(cle('fichiersTravaux'), 'Importer les productions reçues')) {
            return { importes: 0, erreurs: 0, doublons: [], total: fichiersEnAttente.length, refuse: true };
        }

        importEnCours = true;
        if (typeof window.majBoutonRetirerCopiesDemo === 'function') window.majBoutonRetirerCopiesDemo();   // T3 : caché pendant l'import
        let importes = 0;
        let erreurs = 0;
        const doublonsDetectes = [];
        const total = fichiersEnAttente.length;

        for (let i = 0; i < fichiersEnAttente.length; i++) {
            const fichier = fichiersEnAttente[i];
            if (fichier.statut === 'importe') continue;

            try {
                // En mode pipeline, la productionId individuelle du fichier prime sur la globale
                const prodId = fichier.productionId || productionId || '';
                const resultat = await importerFichier(fichier, prodId);

                // Phase 4 : détection de doublons
                if (resultat && resultat.doublon) {
                    doublonsDetectes.push(resultat);
                    fichier.statut = 'doublon';
                    console.warn(`[Travaux-Import] Doublon détecté: ${fichier.nomFichier} (${fichier.etudiantDA}, ${prodId})`);
                } else {
                    importes++;
                }
            } catch (e) {
                console.error(`[Travaux-Import] Erreur import ${fichier.nomFichier}:`, e);
                fichier.statut = 'erreur';
                fichier.erreur = e.message;
                erreurs++;
            }

            if (onProgression) {
                onProgression(i + 1, total);
            }

            // #610 (S1) — persister à CHAQUE pas, pas seulement en fin de lot.
            // Le retrait d'un fichier importé doit survivre à une interruption :
            // iPad en veille, onglet fermé, batterie. Sans cela, la file
            // persistée reste celle d'avant l'import, et tout le lot revient
            // « à re-déposer » alors que la moitié est déjà en base.
            persisterFileDAttente();
        }

        importEnCours = false;
        if (typeof window.majBoutonRetirerCopiesDemo === 'function') window.majBoutonRetirerCopiesDemo();   // T3
        window.mesurerGesteSi?.(importes > 0, 'Copies importées');   // une fois par lot

        // Nettoyer les fichiers importes avec succes
        const avantMenage = fichiersEnAttente.length;
        fichiersEnAttente = fichiersEnAttente.filter(f => f.statut !== 'importe');

        // #558 B1 — PERSISTER le retrait, sinon sessionStorage garde les fichiers
        // déjà importés : au rechargement, `restaurerFileDAttente` les ressuscite
        // avec un blob nul et l'utilisateur voit des fantômes « à re-déposer »,
        // qu'il risque de ré-importer en doublon. La file en mémoire et la file
        // persistée doivent bouger ENSEMBLE.
        persisterFileDAttente();
        oublierProductionSiLotImporte(avantMenage - fichiersEnAttente.length);   // #1271

        return { importes, erreurs, doublons: doublonsDetectes, total };
    }

    /**
     * Retire de la file les fichiers effectivement ecrits, et persiste le retrait.
     *
     * #604 — `importerTous` fait ce menage AVANT que les doublons ne soient
     * arbitres : les fichiers importes depuis la modale « Doublon detecte »
     * (remplacement, jeton, livrable additionnel, orphelin) restaient donc dans
     * la file, deja stockes mais affiches comme s'ils attendaient encore.
     * L'appelant rejoue ce menage APRES l'arbitrage.
     *
     * @returns {number} Nombre de fichiers retires
     */
    function purgerFichiersImportes() {
        const avant = fichiersEnAttente.length;
        fichiersEnAttente = fichiersEnAttente.filter(f => f.statut !== 'importe');
        const retires = avant - fichiersEnAttente.length;
        if (retires > 0) persisterFileDAttente();
        oublierProductionSiLotImporte(retires);   // #1271
        return retires;
    }

    /**
     * #1271 (décision de Grégoire, 27 nov. 2026) — LA PRODUCTION CHOISIE POUR LE LOT VIT LE
     * TEMPS DU LOT. Le choix « S'applique à tout le lot » de l'Inspecteur survivait à une
     * importation et à « Annuler tout » : le dépôt suivant le recevait, et il passait avant le
     * nom de production porté par les fichiers de Léa (`ajouterFichiersEnAttente`).
     *
     * Il vit à deux endroits, qui tombent ensemble : `productionSelectionnee` ici, et la clé de
     * session que l'Inspecteur relit au rendu (`travaux-ui.js`, `genererEtape2Colonnes`), avec
     * la production visée par un jeton de reprise. Appelée par « Annuler tout »
     * (`travauxUI.annulerImport`) et quand une importation a vidé la file.
     */
    function oublierProductionDuLot() {
        productionSelectionnee = '';
        if (typeof sessionStorage === 'undefined') return;
        const cleSession = (nom) => (typeof cle === 'function' ? cle(nom) : nom);
        try {
            sessionStorage.removeItem(cleSession('travaux-pipeline-production'));
            sessionStorage.removeItem(cleSession('travaux-jeton-production'));
        } catch (e) {
            console.warn('[Travaux-Import] #1271 : choix du lot non effacé de la session :', e);
        }
    }

    /**
     * #1271 — une importation est « réussie » quand elle a écrit des fichiers et vidé la file :
     * le lot est fini. Si des fichiers restent (une erreur, un doublon laissé de côté), c'est
     * encore le même lot, et le choix reste.
     * @param {number} retires - fichiers que ce ménage vient de retirer de la file
     */
    function oublierProductionSiLotImporte(retires) {
        if (retires > 0 && fichiersEnAttente.length === 0) oublierProductionDuLot();
    }

    /**
     * Vide la liste des fichiers en attente
     */
    function viderFileDAttente() {
        fichiersEnAttente = [];
        persisterFileDAttente();
    }

    /**
     * Retourne les fichiers en attente
     * @returns {Array}
     */
    function obtenirFileDAttente() {
        return fichiersEnAttente;
    }

    /* ===============================
       PERSISTANCE SESSIONSTORE
       =============================== */

    /**
     * Persiste les metadonnees de la file d'attente dans sessionStorage.
     * Les blobs File ne sont pas serialisables — on ne garde que les metadonnees.
     */
    function persisterFileDAttente() {
        try {
            // #464 suite de porte (21 août 2026, relevé 2.5 de Grégoire) : ce site
            // appelait cle(chaîne vide) en croyant obtenir le préfixe du trimestre —
            // ce qui a toujours rendu la chaîne vide (fallthrough) : la file était PARTAGÉE entre
            // trimestres. 'pipeline_queue' est désormais une clé du registre
            // (CLES_NAMESPACEES) : cle() la préfixe réellement. File transitoire
            // (sessionStorage, métadonnées seules) — aucune migration nécessaire.
            const cleSession = (typeof cle === 'function') ? cle('pipeline_queue') : 'pipeline_queue';
            const donnees = fichiersEnAttente.map(f => ({
                nomFichier: f.nomFichier,
                typeMIME: f.typeMIME,
                tailleFichier: f.tailleFichier,
                // #610 — persister sans restaurer ne servirait à rien : la
                // symétrie des deux mappings est ce qui rend le champ utile.
                tailleOriginale: f.tailleOriginale || f.tailleFichier || 0,
                daDetecte: f.daDetecte,
                etudiantDA: f.etudiantDA,
                estPDF: f.estPDF,
                estImage: f.estImage,
                statut: f.statut,
                parseLea: f.parseLea,
                pipelineStatut: f.pipelineStatut,
                groupeDocumentId: f.groupeDocumentId,
                // thumbnailDataUrl omis : regeneree depuis le blob au reattachement
                productionId: f.productionId,
                // #314 : ces deux drapeaux d'intention DOIVENT survivre au round-trip
                // sessionStorage. Sans eux, productionIdParLea redevient undefined au
                // restore → associerProductionGlobale('') efface une production détectée
                // par le parse Léa (perte silencieuse : « Non associé »).
                productionIdParLea: !!f.productionIdParLea,
                estReprise: !!f.estReprise,
                largeurOriginale: f.largeurOriginale || 0,
                hauteurOriginale: f.hauteurOriginale || 0,
                definitionPDF: f.definitionPDF || null,
                // #558 B3 — six champs qui manquaient, tous CONSOMMÉS ailleurs :
                // sans eux, le round-trip sessionStorage les perdait en silence.
                //   · productionIdParFichier : second drapeau d'intention, jumeau de
                //     productionIdParLea ci-dessus. C'est LUI que lit la protection
                //     #313 (travaux-ui.js) pour ne pas écraser un choix explicite —
                //     inopérante après reload tant qu'il ne survivait pas.
                //   · modeImport / dateFichier / nomDocumentLibre / operations : lus
                //     au rendu de la file ; perdus, la ligne se réaffiche vide ou
                //     retombe sur ses défauts.
                //   · skipBalance / format11x17 : lus par le pipeline batch. Perdus,
                //     un fichier explicitement exclu de la balance des blancs y
                //     repasse au rechargement.
                productionIdParFichier: !!f.productionIdParFichier,
                modeImport: f.modeImport || 'lea',
                // Normalisé en ISO : la valeur circule tantôt en Date, tantôt en
                // chaîne selon le chemin d'entrée (l. 493 vs 637).
                dateFichier: f.dateFichier
                    ? (f.dateFichier instanceof Date ? f.dateFichier.toISOString() : f.dateFichier)
                    : null,
                nomDocumentLibre: f.nomDocumentLibre || '',
                operations: Array.isArray(f.operations) ? f.operations : [],
                skipBalance: !!f.skipBalance,
                format11x17: !!f.format11x17
            }));
            sessionStorage.setItem(cleSession, JSON.stringify(donnees));
        } catch (e) {
            console.warn('[Travaux-Import] Erreur persistance sessionStorage:', e);
        }
    }

    /**
     * Restaure les metadonnees de la file d'attente depuis sessionStorage.
     * Les fichiers restaures ont fichier=null (blob absent) — l'utilisateur
     * doit re-deposer le fichier pour le traiter/importer.
     */
    function restaurerFileDAttente() {
        try {
            // #464 suite de porte (21 août 2026, relevé 2.5 de Grégoire) : ce site
            // appelait cle(chaîne vide) en croyant obtenir le préfixe du trimestre —
            // ce qui a toujours rendu la chaîne vide (fallthrough) : la file était PARTAGÉE entre
            // trimestres. 'pipeline_queue' est désormais une clé du registre
            // (CLES_NAMESPACEES) : cle() la préfixe réellement. File transitoire
            // (sessionStorage, métadonnées seules) — aucune migration nécessaire.
            const cleSession = (typeof cle === 'function') ? cle('pipeline_queue') : 'pipeline_queue';
            const json = sessionStorage.getItem(cleSession);
            if (!json) return;

            const donnees = JSON.parse(json);
            if (!Array.isArray(donnees) || donnees.length === 0) return;

            fichiersEnAttente = donnees.map(d => ({
                fichier: null,
                nomFichier: d.nomFichier || '',
                typeMIME: d.typeMIME || '',
                tailleFichier: d.tailleFichier || 0,
                // #610 — pendant de l'écriture ci-dessus. Le repli sur
                // `tailleFichier` couvre les files persistées AVANT ce correctif.
                tailleOriginale: d.tailleOriginale || d.tailleFichier || 0,
                daDetecte: d.daDetecte || '',
                etudiantAssocie: d.etudiantDA ? trouverEtudiantParDA(d.etudiantDA) : null,
                etudiantDA: d.etudiantDA || '',
                estPDF: !!d.estPDF,
                estImage: !!d.estImage,
                statut: d.statut || 'en-attente',
                // #876 — `dateRemise` revient de JSON en chaîne : la rendre en Date,
                // sinon le tri par date de regrouperParDocument calcule NaN.
                parseLea: d.parseLea
                    ? Object.assign({}, d.parseLea, { dateRemise: d.parseLea.dateRemise ? new Date(d.parseLea.dateRemise) : null })
                    : { nom: '', da: '', nomProduction: '', dateRemise: null, raw: '' },
                pipelineStatut: d.pipelineStatut || 'apercu',
                // #876 — la cle est DERIVEE du nom : la recalculer, pas la
                // recopier. Une file deposee sous 1.142.2 portait l'horodatage
                // de #609 ; « Re-deposer les fichiers » la ressuscitait, et
                // chaque page redevenait un « doublon ». Une cle videe a la
                // main (« Defaire le regroupement ») reste vide.
                // #1231 — une copie réunie à la main ne dérive pas du nom : sa clé
                // revient telle quelle, sinon un fichier au nom Léa la quitterait
                // au rechargement et la copie serait scindée.
                groupeDocumentId: estCopieReunie(d.groupeDocumentId)
                    ? d.groupeDocumentId
                    : ((d.groupeDocumentId && cleDocumentLea(d.parseLea)) || d.groupeDocumentId || ''),
                thumbnailDataUrl: null, // regeneree au reattachement des blobs
                productionId: d.productionId || '',
                // #314 : restaurer les drapeaux d'intention (cf. persisterFileDAttente).
                productionIdParLea: !!d.productionIdParLea,
                estReprise: !!d.estReprise,
                largeurOriginale: d.largeurOriginale || 0,
                hauteurOriginale: d.hauteurOriginale || 0,
                definitionPDF: d.definitionPDF || null,
                // #558 B3 — pendant de l'écriture : le mapping est explicite des
                // DEUX côtés, donc persister sans restaurer n'aurait servi à rien.
                productionIdParFichier: !!d.productionIdParFichier,
                modeImport: d.modeImport || 'lea',
                // Rendue en Date : le rendu fait `new Date(f.dateFichier)`, qui
                // accepte les deux, mais le reste du module manipule des Date.
                dateFichier: d.dateFichier ? new Date(d.dateFichier) : null,
                nomDocumentLibre: d.nomDocumentLibre || '',
                operations: Array.isArray(d.operations) ? d.operations : [],
                skipBalance: !!d.skipBalance,
                format11x17: !!d.format11x17
            }));

            // Lot « d'un seul tenant » (10 nov. 2026) : une file persistée avant le correctif
            // garde l'ordre du dépôt. Rassemblée sans retri (l'ordre des flèches est gardé), et
            // persistée seulement si elle a bougé.
            if (rassemblerLaFile(null)) persisterFileDAttente();
        } catch (e) {
            console.warn('[Travaux-Import] Erreur restauration sessionStorage:', e);
        }
    }

    /* ===============================
       PIPELINE : DETECTION FORMAT ET ROUTAGE
       =============================== */

    /**
     * Detecte le format d'un fichier et route vers le bon statut pipeline
     * PDF → 'pret' (ou 'identifie' si parseLea reussit)
     * Image → 'a-optimiser'
     * @param {Object} fichierPrepare - Le fichier prepare
     */
    /**
     * Normalise un nom de production pour la comparaison.
     * LEA transforme le nom original en retirant accents et caractères
     * spéciaux (°, /, parenthèses, etc.). On reproduit la même chose
     * pour que "Artefact n°3" (titre) matche "Artefact n3" (fichier LEA).
     */
    function normaliserNomProduction(nom) {
        return nom.toLowerCase()
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')  // accents : é→e, è→e, etc.
            .replace(/[^a-z0-9\s]/g, '')                        // retirer °, /, (, ), #, etc.
            .replace(/(^|\s)n\s*(\d)/g, '$1$2')                 // "n1" isolé → "1" (résidu de n°)
            .replace(/\s+/g, ' ')
            .trim();
    }

    /**
     * Match avec word boundary : "labo 1" matche "labo 1 portrait" mais PAS "labo 10"
     */
    function correspondanceProduction(titreNorm, nomNorm) {
        if (titreNorm === nomNorm) return true;
        const escaped = nomNorm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp('(^|\\s)' + escaped + '(\\s|$)');
        return re.test(titreNorm);
    }

    function detecterFormatEtRouter(fichierPrepare) {
        if (fichierPrepare.estPDF) {
            // Les PDF sont prets directement
            fichierPrepare.pipelineStatut = 'pret';
            // Si parseLea a reussi et on trouve un etudiant, passer en identifie
            if (fichierPrepare.parseLea.da && fichierPrepare.etudiantAssocie) {
                // Si un sélecteur global explicite est actif (hors jeton), il primera —
                // ne pas matcher par parseLea ici. Le pipeline est marqué identifié quand
                // même puisque l'étudiant est connu ; productionId sera assigné par
                // ajouterFichiersEnAttente.
                const selecteurGlobalActif = productionSelectionnee
                    && productionSelectionnee !== '__jeton_reprise__';
                if (selecteurGlobalActif) {
                    fichierPrepare.pipelineStatut = 'identifie';
                } else {
                    const productions = obtenirDonneesSelonMode('productions');
                    const prodTrouvee = productions.find(p => {
                        const titre = normaliserNomProduction(p.titre || p.nom || '');
                        const nomProd = normaliserNomProduction(fichierPrepare.parseLea.nomProduction);
                        return nomProd && titre && (correspondanceProduction(titre, nomProd) || correspondanceProduction(nomProd, titre));
                    });
                    if (prodTrouvee) {
                        fichierPrepare.productionId = prodTrouvee.id;
                        fichierPrepare.productionIdParLea = true;
                        fichierPrepare.pipelineStatut = 'identifie';
                    }
                }
            }
        } else if (fichierPrepare.estImage) {
            fichierPrepare.pipelineStatut = 'a-optimiser';
        }
        persisterFileDAttente();
    }

    /**
     * Convertit un HEIC en JPEG, sur place, dans l'entrée de la file.
     *
     * Aucun navigateur sauf Safari ne décode le HEIC : sans cette conversion,
     * le fichier traverse tout le pipeline sans miniature, sans dimensions et
     * sans être annotable (#597). On remplace donc le blob dès l'entrée, pour
     * que rien en aval n'ait à connaître ce format.
     *
     * Idempotente : rappelée sur une entrée déjà convertie, elle ne fait rien.
     *
     * @param {Object} fichierPrepare - Le fichier prepare (modifie sur place)
     * @returns {Promise<boolean>} true si une conversion a eu lieu
     */
    async function convertirSiHeic(fichierPrepare) {
        if (!fichierPrepare || fichierPrepare.heicConverti) return false;
        if (!fichierPrepare.fichier) return false;
        if (typeof window.HeicDecodeur === 'undefined') return false;
        if (!window.HeicDecodeur.estHeic(fichierPrepare.fichier, fichierPrepare.nomFichier)) return false;

        const resultat = await window.HeicDecodeur.convertirEnJpeg(fichierPrepare.fichier);

        // Le HEIC d'origine n'est lisible par rien ici : le remplacer PARTOUT,
        // y compris `fichierOriginal`, dont l'aperçu « Originaux » fait un
        // <img> direct (travaux-ui.js) qui échouerait sur le HEIC.
        fichierPrepare.fichier = resultat.blob;
        fichierPrepare.fichierOriginal = resultat.blob;
        fichierPrepare.typeMIME = 'image/jpeg';
        fichierPrepare.tailleFichier = resultat.blob.size;
        fichierPrepare.estImage = true;
        fichierPrepare.estPDF = false;
        fichierPrepare.largeurOriginale = resultat.largeur;
        fichierPrepare.hauteurOriginale = resultat.hauteur;
        fichierPrepare.heicConverti = true;

        // `nomFichier` reste celui du dépôt : c'est la clé de correspondance de
        // reattacherBlobs (session restaurée) et la source du parse Léa. Le
        // renommage en .jpg se fait à l'import, sur les métadonnées.
        return true;
    }

    /**
     * Genere la thumbnail d'un fichier en attente (async, fire-and-forget)
     * @param {Object} fichierPrepare - Le fichier prepare
     */
    async function genererThumbnailQueue(fichierPrepare) {
        try {
            // Avant toute chose : un HEIC devient un JPEG, sinon tout ce qui
            // suit échoue en silence.
            // Le marquage est REFAIT ici parce que `reattacherBlobs` (session
            // restaurée) appelle cette fonction SANS passer par
            // `planifierThumbnail` — et `heicEchec`/`heicRaison` ne survivent pas
            // au round-trip sessionStorage. Idempotent.
            marquerHeicNonDecodable(fichierPrepare);
            try {
                await convertirSiHeic(fichierPrepare);
            } catch (e) {
                console.warn('[Travaux-Import] Conversion HEIC echouee (' + fichierPrepare.nomFichier + '):', e.message || e);
                fichierPrepare.heicEchec = true;
                // La raison voyage jusqu'a l'interface : un echec qui ne dit pas
                // POURQUOI se lit comme un fichier corrompu (#597).
                if (!fichierPrepare.heicRaison) {
                    fichierPrepare.heicRaison = String(e.message || e);
                }
            }

            if (fichierPrepare.estImage) {
                fichierPrepare.thumbnailDataUrl = await travauxStockage.genererMiniatureImage(fichierPrepare.fichier);
                // Stocker les dimensions originales pour detection paysage
                try {
                    const imgUrl = URL.createObjectURL(fichierPrepare.fichier);
                    const img = new Image();
                    await new Promise((resolve, reject) => {
                        img.onload = resolve;
                        img.onerror = reject;
                        img.src = imgUrl;
                    });
                    fichierPrepare.largeurOriginale = img.naturalWidth;
                    fichierPrepare.hauteurOriginale = img.naturalHeight;
                    URL.revokeObjectURL(imgUrl);
                } catch (e) {
                    console.warn('[Travaux-Import] Erreur dimensions image:', e);
                }
            } else if (fichierPrepare.estPDF) {
                const result = await travauxStockage.genererMiniaturePDF(fichierPrepare.fichier);
                fichierPrepare.thumbnailDataUrl = result.thumbnail;
                fichierPrepare.nombrePages = result.nombrePages;
                // 15 nov. 2026 : l'écran d'import dit la définition de tous les fichiers.
                try {
                    fichierPrepare.definitionPDF = await definitionDuPDF(fichierPrepare.fichier, { sansOrdre: true });
                } catch (e) {
                    console.warn('[Travaux-Import] Définition du PDF illisible (' + fichierPrepare.nomFichier + '):', e.message || e);
                }
            }
        } catch (e) {
            console.warn('[Travaux-Import] Erreur thumbnail queue:', e);
        }
        persisterFileDAttente();
        // Planifier un refresh UI groupé (évite 68 re-renders)
        _planifierRefreshUI();
    }

    /**
     * Regroupe les fichiers en attente par groupeDocumentId
     * @returns {Map<string, Array>} Map de cle de regroupement vers fichiers
     */
    function regrouperParDocument() {
        const groupes = new Map();
        fichiersEnAttente.forEach((f, i) => {
            // #609 — un fichier sans cle de document est SEUL. Le nom de fichier
            // ne dit rien de l'eleve : deux `IMG_0412.jpg` venus de deux
            // appareils sont deux copies, pas deux pages. L'index de la file
            // n'est partage par personne, donc chacun garde son groupe.
            const cle = f.groupeDocumentId || ('_solo_' + i);
            if (!groupes.has(cle)) groupes.set(cle, []);
            groupes.get(cle).push(f);
        });
        // Lot « d'un seul tenant » (10 nov. 2026) — LA LISTE FAIT FOI : les pages de chaque
        // production sont dans l'ordre de la file, pour TOUTES les productions. Le tri par
        // numéro de page puis date (#603, #873) se fait au dépôt (`rassemblerLaFile`) ; le
        // refaire ici défaisait, à l'assemblage, l'ordre réglé aux flèches d'une production Léa.
        return groupes;
    }

    /**
     * L'ordre de remise de deux pages d'une même production : numéro de page d'abord, date
     * de remise Léa ensuite. #603 — quand des pages portent la même `dateRemise`, la date ne
     * départage rien : sans le numéro, l'ordre retombait sur l'ordre de sélection. #873 — la
     * date range les remises successives d'un même élève : la plus récente arrive en dernier.
     * Ni l'un ni l'autre : 0 (le tri est stable, l'ordre de la file reste).
     */
    function comparerOrdreDeRemise(a, b) {
        const la = (a && a.parseLea) || {};
        const lb = (b && b.parseLea) || {};
        if (la.page && lb.page && la.page !== lb.page) return la.page - lb.page;
        const da = la.dateRemise;
        const db = lb.dateRemise;
        if (!da && !db) return 0;
        if (!da) return 1;
        if (!db) return -1;
        return da - db;
    }

    /**
     * Lot « d'un seul tenant » (10 nov. 2026) — rend la file D'UN SEUL TENANT : chaque
     * production (clé `groupeDocumentId`) prend la place de son premier fichier, ses autres
     * pages se rangent derrière lui ; les fichiers seuls gardent leur ordre. Stable. Modifie
     * la file EN PLACE (`obtenirFileDAttente` rend sa référence). Ne persiste pas.
     *
     * Vécu par Grégoire (1.241.0) : déposées d'un coup, les remises Léa d'un groupe gardaient
     * l'ordre du dépôt ; « Originaux » emboîtait les cadres en escalier.
     *
     * @param {Set<string>|null} clesATrier - productions dont les pages sont rangées par ordre
     *   de remise (`comparerOrdreDeRemise`) ; jamais une production réunie à la main.
     * @returns {boolean} true si la file a bougé
     */
    function rassemblerLaFile(clesATrier) {
        const pagesParCle = new Map();
        fichiersEnAttente.forEach(f => {
            const k = f && f.groupeDocumentId;
            if (!k) return;
            if (!pagesParCle.has(k)) pagesParCle.set(k, []);
            pagesParCle.get(k).push(f);
        });
        const rangee = [];
        const placees = new Set();
        fichiersEnAttente.forEach(f => {
            const k = f && f.groupeDocumentId;
            if (!k) { rangee.push(f); return; }
            if (placees.has(k)) return;
            placees.add(k);
            const pages = pagesParCle.get(k);
            if (clesATrier && clesATrier.has(k) && !estCopieReunie(k)) pages.sort(comparerOrdreDeRemise);
            rangee.push(...pages);
        });
        const aBouge = rangee.some((f, i) => f !== fichiersEnAttente[i]);
        if (aBouge) fichiersEnAttente.splice(0, fichiersEnAttente.length, ...rangee);
        return aBouge;
    }

    /* ===============================
       DRAG & DROP
       =============================== */

    /**
     * LE COMPTE DU DÉPÔT (9 déc. 2026, rapport iPad de Grégoire en 1.269.0).
     *
     * Vécu : 63 photos sélectionnées dans Fichiers (iCloud) pour l'artefact 9 de 24 élèves ;
     * 15 élèves seulement ont eu leur copie, sans erreur ni « Non associé ». L'application
     * prend ce que le sélecteur lui REMET : un fichier iCloud pas encore téléchargé sur
     * l'iPad n'arrive pas, et un format refusé partait sans un mot (`console.warn`, absent
     * du rapport). Rien ne laissait voir l'écart avant l'import.
     *
     * Ici : le compte reçu est DIT à chaque dépôt, et les refusés sont nommés. Le
     * journal du rapport de bug garde les seuls nombres et extensions : jamais un nom de
     * fichier, qui porte souvent le nom d'un élève (#1075, point 10).
     * Ce que ce compte ne peut pas faire : voir un fichier que le sélecteur n'a pas remis.
     * C'est à l'enseignant·e de comparer avec ce qu'il ou elle a sélectionné.
     *
     * Fonction pure (verrouillée par tests/unit/import-compte-au-depot.test.js).
     * @param {number} nbRemis - fichiers remis par le sélecteur ou le glisser-déposer
     * @param {string[]} nomsRefuses - noms des fichiers écartés (format non pris en charge)
     * @returns {{type: string, message: string, details: string, journal: string}}
     */
    function bilanDuDepot(nbRemis, nomsRefuses) {
        const refuses = nomsRefuses || [];
        const recus = nbRemis - refuses.length;
        const pl = (n, un, plusieurs) => (n > 1 ? plusieurs : un);
        let message = recus + ' ' + pl(recus, 'fichier reçu', 'fichiers reçus');
        if (refuses.length === 0) {
            return { type: 'info', message: message + '.', details: '', journal: recus + ' ' + pl(recus, 'reçu', 'reçus') + ', 0 refusé' };
        }
        message += ', ' + refuses.length + ' ' + pl(refuses.length, 'refusé', 'refusés') + ' (format non pris en charge)';
        const extensions = Array.from(new Set(refuses.map(n => {
            const m = String(n || '').match(/\.[^.]+$/);
            return m ? m[0].toLowerCase() : 'sans extension';
        })));
        return {
            type: 'warning',
            message: message,
            details: refuses.join(', '),
            journal: recus + ' ' + pl(recus, 'reçu', 'reçus') + ', ' + refuses.length + ' ' + pl(refuses.length, 'refusé', 'refusés') + ' (' + extensions.join(', ') + ')'
        };
    }

    /**
     * Dit le bilan d'un dépôt à l'écran et l'inscrit au journal du rapport de bug.
     * @param {FileList|Array} fichiers - ce que le sélecteur ou le glisser-déposer a remis
     * @param {Array} prepares - ce que la file a accepté
     */
    function annoncerDepot(fichiers, prepares) {
        const remis = Array.from(fichiers || []);
        const acceptes = new Set((prepares || []).map(p => p.fichierOriginal));
        const nomsRefuses = remis.filter(f => !acceptes.has(f)).map(f => {
            const nom = f && f.name ? f.name : '';
            return typeof anonymiserNomFichier === 'function' ? anonymiserNomFichier(nom, '') : nom;
        });
        const bilan = bilanDuDepot(remis.length, nomsRefuses);
        if (typeof window !== 'undefined' && typeof window.enregistrerAction === 'function') {
            window.enregistrerAction('dépôt', bilan.journal);
        }
        if (typeof notifications !== 'undefined' && typeof notifications[bilan.type] === 'function') {
            notifications[bilan.type](bilan.message, bilan.details);
        }
    }

    /**
     * Le dépôt, ZIP compris (lot 2, 20 déc. 2026) : chaque ZIP est ouvert, ses copies rejoignent
     * les autres fichiers remis, et le tout entre dans la file comme un seul dépôt. Les deux
     * entrées (glisser-déposer, sélecteur) passent ici.
     *
     * @param {FileList|Array} fichiers
     * @returns {Promise<Array>} les fichiers préparés
     */
    async function deposerFichiers(fichiers) {
        const remis = [];
        const dire = (type, message, details) => {
            if (typeof notifications !== 'undefined' && typeof notifications[type] === 'function') notifications[type](message, details || '');
        };
        const nomALEcran = (nom) => (typeof anonymiserNomFichier === 'function' ? anonymiserNomFichier(nom, '') : nom);
        for (const fichier of Array.from(fichiers || [])) {
            if (!estZip(fichier)) { remis.push(fichier); continue; }
            const lu = await lireZipDeCopies(fichier);
            if (lu.erreur) {
                dire('erreur', 'ZIP non ouvert', lu.erreur);
                if (typeof window.enregistrerAction === 'function') window.enregistrerAction('dépôt', 'ZIP refusé');
                continue;
            }
            const bilan = bilanDuZip(nomALEcran(fichier.name), lu.fichiers.length, lu.ecartes.map(nomALEcran));
            dire(bilan.type, bilan.message, bilan.details);
            if (typeof window.enregistrerAction === 'function') window.enregistrerAction('dépôt', bilan.journal);
            lu.fichiers.forEach(function (f) { remis.push(f); });
        }
        if (remis.length === 0) return [];
        const prepares = ajouterFichiersEnAttente(remis);
        annoncerDepot(remis, prepares);
        return prepares;
    }

    /**
     * « Photographier une production », lot 1 (20 déc. 2026) : les photos prises depuis la ligne d'un
     * élève entrent dans la file, élève et production PRÉREMPLIS par la ligne (pas devinés du
     * nom). La préparation et la confirmation restent celles de l'import : rien n'est enregistré
     * ici.
     *
     * @param {File[]} fichiers - photos déjà nommées au format de Léa
     * @param {{da: string, productionId: string}} cible
     * @returns {Array} les fichiers préparés
     */
    function ajouterPhotosDeCopie(fichiers, cible) {
        const prepares = ajouterFichiersEnAttente(fichiers);
        const etudiant = trouverEtudiantParDA(cible.da);
        prepares.forEach(function (p) {
            p.etudiantAssocie = etudiant;
            p.etudiantDA = cible.da;
            p.productionId = cible.productionId;
            // Un choix explicite, que ni le nom Léa ni le sélecteur du lot ne remplace (#313).
            p.productionIdParLea = false;
            p.productionIdParFichier = true;
            // La ligne dit de quelle production il s'agit : pas une reprise par jeton, même si
            // le sélecteur de l'import était resté sur ce mode.
            p.estReprise = false;
        });
        persisterFileDAttente();
        return prepares;
    }

    /**
     * Initialise la zone de drag-and-drop
     * @param {HTMLElement} zone - L'element zone de depot
     * @param {Function} onFichiersAjoutes - Callback appele avec les fichiers prepares
     */
    function initialiserDropZone(zone, onFichiersAjoutes) {
        if (!zone) return;

        zone.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.stopPropagation();
            zone.classList.add('drag-over');
        });

        zone.addEventListener('dragleave', (e) => {
            e.preventDefault();
            e.stopPropagation();
            zone.classList.remove('drag-over');
        });

        zone.addEventListener('drop', (e) => {
            e.preventDefault();
            e.stopPropagation();
            zone.classList.remove('drag-over');

            // Copié tout de suite : la liste du glisser-déposer ne survit pas à l'événement.
            const fichiers = Array.from(e.dataTransfer.files);
            if (fichiers.length > 0) {
                deposerFichiers(fichiers).then((prepares) => {
                    if (onFichiersAjoutes) onFichiersAjoutes(prepares);
                });
            }
        });

        // Support clic pour ouvrir le selecteur
        // L'input doit etre dans le DOM pour que Safari declenche le change event
        zone.addEventListener('click', () => {
            const input = document.createElement('input');
            input.type = 'file';
            input.multiple = true;
            input.accept = EXTENSIONS_DU_DEPOT.join(',');
            input.style.position = 'absolute';
            input.style.opacity = '0';
            input.style.pointerEvents = 'none';
            document.body.appendChild(input);

            input.addEventListener('change', () => {
                const fichiers = Array.from(input.files);
                input.remove();
                if (fichiers.length > 0) {
                    deposerFichiers(fichiers).then((prepares) => {
                        if (onFichiersAjoutes) onFichiersAjoutes(prepares);
                    });
                }
            });

            input.click();
        });
    }

    /* ===============================
       IMAGE DROITE POUR LE PDF (5 nov. 2026)
       =============================== */

    /**
     * Orientation EXIF (balise 0x0112) d'un JPEG ; 1 si l'image n'est pas un
     * JPEG, n'a pas d'EXIF, ou si l'en-tête est illisible.
     *
     * @param {Uint8Array} octets - Les octets du fichier
     * @returns {number} 1 à 8
     */
    function lireOrientationExif(octets) {
        if (!octets || octets.length < 4 || octets[0] !== 0xFF || octets[1] !== 0xD8) return 1;
        let pos = 2;
        while (pos + 4 <= octets.length && octets[pos] === 0xFF) {
            const marqueur = octets[pos + 1];
            if (marqueur === 0xDA || marqueur === 0xD9) return 1;   // début de l'image : plus d'en-tête
            const longueur = (octets[pos + 2] << 8) | octets[pos + 3];
            if (longueur < 2) return 1;
            if (marqueur === 0xE1 && estEnteteExif(octets, pos + 4)) {
                return orientationDuTiff(octets, pos + 10, Math.min(octets.length, pos + 2 + longueur));
            }
            pos += 2 + longueur;
        }
        return 1;
    }

    /** « Exif\0\0 » à la position `i`. */
    function estEnteteExif(octets, i) {
        const attendu = [0x45, 0x78, 0x69, 0x66, 0x00, 0x00];
        return i + 6 <= octets.length && attendu.every((o, k) => octets[i + k] === o);
    }

    /**
     * La balise Orientation (0x0112) du premier IFD d'un bloc TIFF ; 1 si absente.
     * @param {Uint8Array} octets
     * @param {number} tiff - Début du bloc TIFF
     * @param {number} fin - Fin du segment APP1 (rien n'est lu au-delà)
     */
    function orientationDuTiff(octets, tiff, fin) {
        if (tiff + 8 > fin) return 1;
        const petit = octets[tiff] === 0x49 && octets[tiff + 1] === 0x49;
        if (!petit && !(octets[tiff] === 0x4D && octets[tiff + 1] === 0x4D)) return 1;
        const u16 = (i) => (petit ? (octets[i] | (octets[i + 1] << 8)) : ((octets[i] << 8) | octets[i + 1]));
        const u32 = (i) => (petit ? u16(i) + u16(i + 2) * 0x10000 : u16(i) * 0x10000 + u16(i + 2));
        const ifd = tiff + u32(tiff + 4);
        if (ifd + 2 > fin) return 1;
        for (let k = 0, n = u16(ifd); k < n && ifd + 2 + k * 12 + 12 <= fin; k++) {
            const e = ifd + 2 + k * 12;
            if (u16(e) !== 0x0112) continue;
            const v = u16(e + 8);
            return (v >= 1 && v <= 8) ? v : 1;
        }
        return 1;
    }

    // RIFF....WEBP : jsPDF le décode lui-même, transparence comprise (un canevas la noircirait).
    const SIGNATURES_IMAGE = [
        { type: 'image/jpeg', motifs: [[0, [0xFF, 0xD8, 0xFF]]] },
        { type: 'image/png', motifs: [[0, [0x89, 0x50, 0x4E, 0x47]]] },
        { type: 'image/webp', motifs: [[0, [0x52, 0x49, 0x46, 0x46]], [8, [0x57, 0x45, 0x42, 0x50]]] }
    ];

    /**
     * Le type d'une image que jsPDF sait coller telle quelle, lu dans ses
     * premiers octets : 'image/jpeg', 'image/png', 'image/webp', ou '' pour tout le reste.
     * @param {Uint8Array} octets
     * @returns {string}
     */
    function typeImageDesOctets(octets) {
        const s = SIGNATURES_IMAGE.find((sig) => sig.motifs.every(([debut, attendus]) =>
            attendus.every((o, k) => !!octets && octets[debut + k] === o)));
        return s ? s.type : '';
    }

    /**
     * Une image prête pour `doc.addImage`, telle que le navigateur l'AFFICHE.
     *
     * Une photo de téléphone stocke ses pixels couchés et dit dans son EXIF
     * comment les redresser. Le navigateur applique cette balise (aperçu,
     * `new Image()`) ; jsPDF, lui, colle les octets JPEG tels quels, et un PDF
     * ignore l'EXIF. Le cadre de la page (dimensions vues droites) et l'image
     * collée (pixels couchés) ne concordaient plus : la page s'enregistrait
     * couchée et étirée (vécu par Grégoire le 5 nov. 2026, « + Ajouter des
     * pages »). Seule une image dont l'orientation n'est pas 1 est redessinée ;
     * les autres partent intactes, sans recompression.
     *
     * Source commune des deux assemblages d'images en PDF : `reassemblerPages`
     * (éditeur de pages : ajout, fusion, pivot) et `pagesImagesDuFichier`
     * (import groupé). Les dimensions rendues sont celles des pixels collés :
     * le cadre ne peut plus les contredire.
     *
     * Le type de la data URL vient des OCTETS, jamais de `blob.type` (vécu par
     * Grégoire sur l'iPad le 5 nov. 2026, page 1 blanche après « Modifier ») :
     * un blob sans type, comme en rend l'ouverture d'un codex, se lit en
     * `data:application/octet-stream;base64,…`, que jsPDF 2.5.1 ne reconnaît
     * pas (son motif `\w*\/\w*` refuse le tiret). Il collait alors le texte de
     * la data URL au lieu de l'image : `/Width 0 /Height 0`, page blanche. Une
     * image ni JPEG, ni PNG, ni WebP est redessinée en JPEG, faute d'un type à nommer.
     *
     * @param {Blob} blob - Image (JPEG, PNG…), typée ou non
     * @returns {Promise<{imgData: string, largeur: number, hauteur: number}>}
     */
    async function imagePourPDF(blob) {
        // L'en-tête EXIF est dans les premiers 64 Ko d'un JPEG.
        const tete = new Uint8Array(await blob.slice(0, 65536).arrayBuffer());
        const type = typeImageDesOctets(tete);
        const imgData = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(type ? blob.slice(0, blob.size, type) : blob);
        });
        const img = await new Promise((resolve, reject) => {
            const i = new Image();
            i.onload = () => resolve(i);
            i.onerror = reject;
            i.src = imgData;
        });
        const largeur = img.naturalWidth;
        const hauteur = img.naturalHeight;
        if (type && lireOrientationExif(tete) === 1) return { imgData, largeur, hauteur };

        // Le navigateur redresse en dessinant : les pixels du canevas sont droits.
        const canvas = document.createElement('canvas');
        canvas.width = largeur;
        canvas.height = hauteur;
        canvas.getContext('2d').drawImage(img, 0, 0);
        const droite = canvas.toDataURL('image/jpeg', 0.92);
        canvas.width = 0;
        return { imgData: droite, largeur, hauteur };
    }

    /* ===============================
       ASSEMBLAGE PDF MULTI-IMAGES
       =============================== */

    /**
     * Assemble un groupe d'images et de PDF en un seul PDF via jsPDF (#880)
     * @param {Array} fichiersDuGroupe - Liste de fichiers prepares (images ou PDF)
     * @param {number} [dpi=250] - DPI pour la conversion pixels → mm
     * @returns {Promise<Blob>} Le blob PDF assemble
     */
    async function assemblerPDFGroupe(fichiersDuGroupe, dpi) {
        const { jsPDF } = window.jspdf;
        let doc = null;

        const pages = [];
        for (const f of fichiersDuGroupe) {
            pages.push(...await pagesImagesDuFichier(f, dpi));
        }

        for (let i = 0; i < pages.length; i++) {
            const { imgData, pageW, pageH } = pages[i];

            if (i === 0) {
                doc = new jsPDF({
                    orientation: pageW > pageH ? 'landscape' : 'portrait',
                    unit: 'mm',
                    format: [pageW, pageH]
                });
            } else {
                doc.addPage([pageW, pageH], pageW > pageH ? 'landscape' : 'portrait');
            }

            doc.addImage(imgData, 'JPEG', 0, 0, pageW, pageH);
        }

        if (!doc) throw new Error('Aucune image a assembler');
        return doc.output('blob');
    }

    /**
     * Pages d'un fichier du groupe, en images JPEG dimensionnees en mm.
     *
     * #880 (decision Gregoire du 16 sept. 2026) — les PDF d'un eleve pour une
     * production se fusionnent comme ses photos. Depuis #873 ils partageaient
     * la cle, mais l'assemblage ne lisait que des images : quatre PDF
     * restaient quatre documents, alors que la confirmation annoncait « 1 PDF ».
     * Un PDF est rendu page par page (pdf.js) ; sa page garde sa taille
     * physique, et le texte n'est plus selectionnable.
     *
     * @param {Object} f - Fichier de la file (image ou PDF)
     * @param {number} [dpi=250] - DPI pour la conversion pixels → mm d'une image
     * @returns {Promise<Array<{imgData: string, pageW: number, pageH: number}>>}
     */
    async function pagesImagesDuFichier(f, dpi) {
        if (f.estPDF) {
            // 15 nov. 2026 — réunir ne réduit plus la définition : chaque page était rendue à
            // 1 400 px au plus. Même moyen que l'éditeur de pages (`imagesDuPDF`) : les octets
            // de la page repris tels quels quand le PDF est de l'application, sinon un rendu à
            // la définition de son image numérisée (250 ppp pour du texte). La page garde sa
            // taille physique.
            const pages = [];
            for (const p of await imagesDuPDF(f.fichier)) {
                const { imgData } = await imagePourPDF(p.blob);
                pages.push({ imgData: imgData, pageW: p.largeurPt * 25.4 / 72, pageH: p.hauteurPt * 25.4 / 72 });
            }
            return pages;
        }

        const { imgData, largeur, hauteur } = await imagePourPDF(f.fichier);
        const mmPerPx = 25.4 / (dpi || 250);
        return [{ imgData, pageW: largeur * mmPerPx, pageH: hauteur * mmPerPx }];
    }

    /* ===============================
       INTERFACE LISTE FICHIERS EN ATTENTE
       =============================== */

    /**
     * Genere le HTML de la liste des fichiers en attente
     * @returns {string} HTML
     */
    function genererHTMLFileDAttente() {
        if (fichiersEnAttente.length === 0) {
            return '<p class="texte-muted">Aucun fichier en attente</p>';
        }

        const etudiants = obtenirDonneesSelonMode('groupeEtudiants');

        let html = '<div class="travaux-file-attente">';

        fichiersEnAttente.forEach((f, index) => {
            const etudiantNom = f.etudiantAssocie
                ? `${echapperHtml(f.etudiantAssocie.nom)}, ${echapperHtml(f.etudiantAssocie.prenom)}`
                : (f.etudiantDA ? `DA: ${echapperHtml(f.etudiantDA)}` : 'Non associe');

            const icone = f.estPDF ? '<span class="icone-inline icone-inline--seule icone-inline--document" aria-hidden="true"></span>' : '<span class="icone-inline icone-inline--seule icone-inline--image" aria-hidden="true"></span>';
            const taille = window.TailleFichier.dire(f.tailleFichier, { decimales: 1 });
            const statutClass = f.statut === 'erreur' ? 'statut-erreur' : '';

            html += `
                <div class="travaux-fichier-item ${statutClass}" data-index="${index}">
                    <span class="travaux-fichier-icone">${icone}</span>
                    <div class="travaux-fichier-info">
                        <div class="travaux-fichier-nom">${echapperHtml(f.nomFichier)}</div>
                        <div class="travaux-fichier-details">${taille}</div>
                    </div>
                    <div class="travaux-fichier-etudiant">
                        <select class="form-select travaux-select-etudiant" data-index="${index}" data-on-change="travauxImportChangerEtudiant" data-param="${index}">
                            <option value="">-- Associer --</option>
                            ${[...etudiants].sort((a,b) => (a.nom||'').localeCompare(b.nom||'')).map(e => `<option value="${echapperHtml(e.da)}" ${f.etudiantDA === e.da ? 'selected' : ''}>${echapperHtml(e.nom + ', ' + e.prenom + ' (' + obtenirDAAffichage(e) + ')')}</option>`).join('')}
                        </select>
                    </div>
                    <button class="btn-supprimer-fichier" data-action="travauxImportRetirerFichier" data-param="${index}" title="Retirer">
                        &times;
                    </button>
                </div>`;
        });

        html += '</div>';
        return html;
    }

    /**
     * Change l'association etudiant d'un fichier en attente
     * @param {number} index - Index dans la file d'attente
     * @param {string} da - Nouveau DA
     */
    function changerEtudiant(index, da) {
        if (index >= 0 && index < fichiersEnAttente.length) {
            fichiersEnAttente[index].etudiantDA = da;
            fichiersEnAttente[index].etudiantAssocie = trouverEtudiantParDA(da);
        }
    }

    /**
     * Retire un fichier de la file d'attente
     * @param {number} index - Index du fichier a retirer
     */
    function retirerFichier(index) {
        if (index >= 0 && index < fichiersEnAttente.length) {
            fichiersEnAttente.splice(index, 1);
            persisterFileDAttente();
            // Rafraichir l'affichage
            if (typeof window.rafraichirImportTravaux === 'function') {
                window.rafraichirImportTravaux();
            }
        }
    }

    /* ===============================
       RE-IMPORT (Cycle de vie des blobs)
       =============================== */

    /**
     * Ouvre le file picker pour reimporter un fichier (fac-simile -> original)
     * Le nouveau blob remplace l'ancien avec le MEME id
     * @param {string} fichierId - ID du fichier existant
     */
    async function reimporterFichier(fichierId) {
        // #1140 : trimestre clos, refusé avant le sélecteur de fichier (le blob serait remplacé).
        if (window.refuserSiTrimestreClos && window.refuserSiTrimestreClos(cle('fichiersTravaux'), 'Réimporter la production reçue')) return;
        const fichier = travauxStockage.obtenirFichierParId(fichierId);
        if (!fichier) {
            notifications.erreur('Fichier introuvable.');
            return;
        }

        const input = document.createElement('input');
        input.type = 'file';
        input.accept = EXTENSIONS_ACCEPTEES.join(',');

        input.addEventListener('change', async () => {
            if (!input.files || input.files.length === 0) return;

            const nouveauFichier = input.files[0];
            if (!estTypeAccepte(nouveauFichier)) {
                notifications.erreur('Type de fichier non accepté.');
                return;
            }

            // Symetrie avec ajouterFichiersEnAttente : verifier les magic bytes
            // pour s'assurer que le contenu correspond au MIME declare. Sans ce
            // check, un attaquant pouvait reimporter un fichier malveillant
            // deguise (ex: HTML renomme en .pdf) sur un fichier deja accepte.
            const magicOk = await validerMagicBytes(nouveauFichier);
            if (!magicOk) {
                notifications.erreur('Le contenu du fichier ne correspond pas à son extension.', 'Réimport refusé.');
                return;
            }

            try {
                let blob = nouveauFichier;
                const typeMIME = determinerTypeMIME(nouveauFichier);

                // Compresser si c'est une image
                if (estImage(typeMIME)) {
                    blob = await compresserImageSiNecessaire(blob, typeMIME);
                }

                // Stocker avec le MEME id
                await travauxStockage.stockerBlob(
                    fichierId,
                    blob,
                    fichier.etudiantDA,
                    fichier.productionId
                );

                // Mettre a jour les metadonnees
                const fichiers = travauxStockage.obtenirFichiersTravaux();
                const idx = fichiers.findIndex(f => f.id === fichierId);
                if (idx !== -1) {
                    fichiers[idx].tailleFichier = blob.size;
                    fichiers[idx].blobStatut = 'present';
                    fichiers[idx].dateModification = new Date().toISOString();
                    delete fichiers[idx].dateFacsimile;
                    travauxStockage.sauvegarderFichiersTravaux(fichiers);
                }

                // Regenerer la miniature
                let thumbnail = '';
                if (estImage(typeMIME)) {
                    try { thumbnail = await travauxStockage.genererMiniatureImage(blob); } catch (e) { console.warn('[Travaux-Import] image thumbnail generation failed:', e.message || e); }
                } else if (estPDF(typeMIME)) {
                    try {
                        const result = await travauxStockage.genererMiniaturePDF(blob);
                        thumbnail = result.thumbnail;
                    } catch (e) { console.warn('[Travaux-Import] PDF thumbnail generation failed:', e.message || e); }
                }
                if (thumbnail && idx !== -1) {
                    fichiers[idx].thumbnailDataUrl = thumbnail;
                    travauxStockage.sauvegarderFichiersTravaux(fichiers);
                }

                notifications.succes('Fichier reimporte avec succes');

                // Rafraichir l'UI
                if (typeof travauxUI !== 'undefined' && typeof travauxUI.rafraichirUI === 'function') {
                    travauxUI.rafraichirUI();
                }
            } catch (e) {
                console.error('[Travaux-Import] Erreur reimport:', e);
                notifications.erreur('Erreur lors du réimport : ' + e.message);
            }
        });

        input.click();
    }

    /* ===============================
       RE-ATTACHEMENT DES BLOBS (session restaurée)
       =============================== */

    /**
     * Re-attache les blobs File aux entrées de la queue restaurée depuis sessionStorage.
     *
     * #610 (S2) — LA CORRESPONDANCE EXIGE LE NOM **ET** LA TAILLE D'ORIGINE.
     * Par nom seul, deux entrées `devoir.pdf` associées à la main à deux élèves
     * différents recevaient les blobs dans l'ordre où le navigateur les rend :
     * le premier `File` prenait la première entrée libre, quel que soit son
     * contenu. Le travail d'un élève se retrouvait stocké sous le DA d'un autre,
     * sans trace et sans message.
     *
     * ⚠ `tailleOriginale`, jamais `tailleFichier` : la seconde est la taille
     * APRÈS préparation (compression, conversion HEIC → JPEG) et ne correspond
     * plus au fichier que l'enseignant re-dépose.
     *
     * @param {FileList|Array} fichiers - Les fichiers re-déposés par l'utilisateur
     * @returns {{rattaches: number, ignores: string[]}} les noms ignorés sont DITS
     *   à l'enseignant : un fichier muettement écarté est indistinguable d'un
     *   fichier rattaché.
     */
    function reattacherBlobs(fichiers) {
        let rattaches = 0;
        const ignores = [];
        const rejeux = [];
        for (const fichier of fichiers) {
            const index = fichiersEnAttente.findIndex(f =>
                f.nomFichier === fichier.name
                && f.tailleOriginale === fichier.size
                && !f.fichier
                && !f.reglagesEnRejeu);
            if (index === -1) { ignores.push(fichier.name); continue; }
            rattaches++;
            // #884 — le fichier re-déposé est l'ORIGINAL : les réglages
            // spécifiques (perspective, rognage…) avaient été cuits dans le
            // blob perdu au rechargement. Les rejouer avant de rattacher.
            if (Array.isArray(fichiersEnAttente[index].operations)
                && fichiersEnAttente[index].operations.length > 0) {
                rejeux.push(rejouerReglagesSpecifiques(fichiersEnAttente[index], fichier));
                continue;
            }
            fichiersEnAttente[index].fichier = fichier;
            fichiersEnAttente[index].fichierOriginal = fichier;
            if (!fichiersEnAttente[index].thumbnailDataUrl) {
                genererThumbnailQueue(fichiersEnAttente[index]).catch(err => {
                    console.warn('[Travaux-Import] Erreur génération thumbnail:', err);
                });
            }
        }
        if (rattaches > 0) persisterFileDAttente();
        // `rejeu` : les noms dont les réglages ont été réappliqués, et ceux
        // dont ils n'ont PAS pu l'être (à dire à l'enseignant·e).
        const rejeu = Promise.all(rejeux).then(resultats => ({
            rejoues: resultats.filter(r => r.ok).map(r => r.nom),
            echecs: resultats.filter(r => !r.ok).map(r => r.nom)
        }));
        return { rattaches: rattaches, ignores: ignores, rejeu: rejeu };
    }

    /**
     * #884 — Réapplique les réglages spécifiques d'une entrée restaurée sur le
     * fichier original re-déposé.
     *
     * Au « Confirmer » du poste de préparation, les opérations sont CUITES dans
     * le blob de la file ; seule leur liste survit au rechargement. Sans ce
     * rejeu, « Re-déposer les fichiers » rattachait la photo brute pendant que
     * la file affichait encore « Perspective » : l'import partait sans
     * correction, en silence.
     *
     * Le blob n'est posé qu'à la FIN : pendant le rendu, `reglagesEnRejeu`
     * bloque l'import (travaux-ui.js), qui sinon verrait un fichier manquant.
     * Échec du rendu : l'original est rattaché et la liste d'opérations vidée,
     * pour que la file ne prétende plus une correction qui n'a pas eu lieu.
     *
     * @param {Object} entree - Entrée de la file (modifiée sur place)
     * @param {File} fichier - Le fichier re-déposé
     * @returns {Promise<{nom: string, ok: boolean}>}
     */
    async function rejouerReglagesSpecifiques(entree, fichier) {
        entree.reglagesEnRejeu = true;
        // Copie de travail : `convertirSiHeic` écrit sur l'objet qu'on lui passe,
        // et l'entrée ne doit pas recevoir de blob avant la fin du rendu.
        const travail = Object.assign({}, entree, { fichier: fichier, fichierOriginal: fichier });
        let ok = false;
        try {
            await convertirSiHeic(travail);
            if (typeof window.travauxPreparation === 'undefined'
                || typeof window.travauxPreparation.renduFinal !== 'function') {
                throw new Error('poste de préparation indisponible');
            }
            const blob = await window.travauxPreparation.renduFinal({
                fichier: travail.fichier,
                operations: entree.operations
            });
            if (!blob) throw new Error('rendu vide');
            Object.assign(entree, {
                typeMIME: travail.typeMIME,
                estImage: travail.estImage,
                estPDF: travail.estPDF,
                heicConverti: travail.heicConverti,
                largeurOriginale: travail.largeurOriginale,
                hauteurOriginale: travail.hauteurOriginale,
                fichierOriginal: travail.fichierOriginal,
                fichier: blob,
                tailleFichier: blob.size,
                thumbnailDataUrl: null
            });
            ok = true;
        } catch (e) {
            console.warn('[Travaux-Import] Réglages spécifiques non réappliqués (' + entree.nomFichier + '):', e.message || e);
            entree.fichier = fichier;
            entree.fichierOriginal = fichier;
            entree.operations = [];
        }
        entree.reglagesEnRejeu = false;
        genererThumbnailQueue(entree).catch(err => {
            console.warn('[Travaux-Import] Erreur génération thumbnail:', err);
        });
        persisterFileDAttente();
        return { nom: entree.nomFichier, ok: ok };
    }

    /* ===============================
       INITIALISATION : RESTAURER LA FILE
       =============================== */

    restaurerFileDAttente();

    /* ===============================
       EXPORTS GLOBAUX
       =============================== */

    /**
     * Monte un fichier d'un cran dans la file d'attente (index - 1)
     * @param {number} index - Position actuelle du fichier
     */
    function monterFichier(index) {
        if (index <= 0 || index >= fichiersEnAttente.length) return;
        // #1231 — une page d'une copie ne sort pas de sa copie par les flèches,
        // et un fichier seul saute une copie entière au lieu d'y entrer.
        const cleIci = cleDeCopie(index);
        const cleAuDessus = cleDeCopie(index - 1);
        if (cleIci && cleIci !== cleAuDessus) return;
        let cible = index - 1;
        if (!cleIci && cleAuDessus) {
            while (cible > 0 && cleDeCopie(cible - 1) === cleAuDessus) cible--;
        }
        const [f] = fichiersEnAttente.splice(index, 1);
        fichiersEnAttente.splice(cible, 0, f);
        persisterFileDAttente();
        return cible;
    }

    /**
     * Descend un fichier d'un cran dans la file d'attente (index + 1)
     * @param {number} index - Position actuelle du fichier
     */
    function descendreFichier(index) {
        if (index < 0 || index >= fichiersEnAttente.length - 1) return;
        // #1231 — symétrique de `monterFichier`.
        const cleIci = cleDeCopie(index);
        const cleAuDessous = cleDeCopie(index + 1);
        if (cleIci && cleIci !== cleAuDessous) return;
        let cible = index + 1;
        if (!cleIci && cleAuDessous) {
            while (cible < fichiersEnAttente.length - 1 && cleDeCopie(cible + 1) === cleAuDessous) cible++;
        }
        const [f] = fichiersEnAttente.splice(index, 1);
        fichiersEnAttente.splice(cible, 0, f);
        persisterFileDAttente();
        return cible;
    }

    /* ===============================
       #1231 — RÉUNIR PLUSIEURS FICHIERS EN UNE COPIE
       =============================== */

    /**
     * La clé de la copie à plusieurs fichiers dont fait partie l'entrée `index`,
     * ou '' si le fichier est seul. Une clé portée par un seul fichier ne fait
     * pas une copie à plusieurs fichiers (même règle que la colonne « Originaux »).
     */
    function cleDeCopie(index) {
        const f = fichiersEnAttente[index];
        if (!f || !f.groupeDocumentId) return '';
        const cleCopie = f.groupeDocumentId;
        let n = 0;
        for (const g of fichiersEnAttente) {
            if (g && g.groupeDocumentId === cleCopie && ++n >= 2) return cleCopie;
        }
        return '';
    }

    /**
     * Les indices des fichiers de la copie de l'entrée `index` (elle-même seule
     * si elle n'appartient à aucune copie à plusieurs fichiers).
     * @param {number} index
     * @returns {number[]}
     */
    function indicesDeLaCopie(index) {
        if (index < 0 || index >= fichiersEnAttente.length) return [];
        const cleCopie = cleDeCopie(index);
        if (!cleCopie) return [index];
        const indices = [];
        fichiersEnAttente.forEach((f, i) => { if (f && f.groupeDocumentId === cleCopie) indices.push(i); });
        return indices;
    }

    /**
     * Écrit des champs sur TOUS les fichiers de la copie de l'entrée `index` :
     * une copie a un élève, une production, une date — jamais deux.
     * @param {number} index
     * @param {Object} champs
     * @returns {number[]} les indices écrits
     */
    function ecrireSurLaCopie(index, champs) {
        const indices = indicesDeLaCopie(index);
        indices.forEach(i => Object.assign(fichiersEnAttente[i], champs));
        if (indices.length > 0) persisterFileDAttente();
        return indices;
    }

    /**
     * « Réunir en une production » : EXACTEMENT les fichiers cochés deviennent UNE
     * production (lot « d'un seul tenant », 10 nov. 2026, règle B acceptée par Grégoire ;
     * #1231 prenait toute la production d'un fichier coché, si bien que « Réunir » ne
     * pouvait pas détacher des pages, et refaisait à l'identique une production dont on
     * cochait deux pages). Ils se placent ensemble à la position du premier coché, dans
     * leur ordre de la file ; les pages non cochées restent dans leur production d'origine,
     * qui se referme (`rassemblerLaFile`). Ils reçoivent une clé posée à la main, et l'élève
     * et la production (ou le jeton de reprise) du premier fichier qui en porte.
     *
     * Si les fichiers cochés forment déjà exactement une production entière, rien ne bouge :
     * le retour porte `dejaUneProduction`.
     *
     * Tout l'aval sait déjà traiter un groupe : la colonne « Originaux »,
     * `assemblerPDFGroupe`, l'exemption des doublons, le jeton.
     *
     * @param {number[]} indices - indices de la file
     * @returns {{debut: number, nombre: number, cle: string, dejaUneProduction?: boolean}|null}
     */
    function reunirEnUneCopie(indices) {
        const valides = Array.from(new Set((indices || []).map(Number)))
            .filter(i => Number.isInteger(i) && i >= 0 && i < fichiersEnAttente.length);
        if (valides.length < 2) return null;

        const ordre = valides.sort((a, b) => a - b);
        const membres = ordre.map(i => fichiersEnAttente[i]);

        const cleCommune = membres[0].groupeDocumentId;
        if (cleCommune && membres.every(f => f.groupeDocumentId === cleCommune)
            && fichiersEnAttente.filter(f => f && f.groupeDocumentId === cleCommune).length === membres.length) {
            return { debut: ordre[0], nombre: membres.length, cle: cleCommune, dejaUneProduction: true };
        }

        const sourceEleve = membres.find(f => f.etudiantDA) || null;
        const sourceProduction = membres.find(f => f.estReprise || f.productionId) || null;
        const cleCopie = PREFIXE_COPIE_REUNIE + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);

        membres.forEach(f => {
            f.groupeDocumentId = cleCopie;
            if (sourceEleve) {
                f.etudiantDA = sourceEleve.etudiantDA;
                f.etudiantAssocie = sourceEleve.etudiantAssocie;
            }
            if (sourceProduction) {
                f.productionId = sourceProduction.productionId;
                f.estReprise = !!sourceProduction.estReprise;
                f.productionIdParLea = !!sourceProduction.productionIdParLea;
                f.productionIdParFichier = !!sourceProduction.productionIdParFichier;
            }
        });

        // Les rendre contigus, à la place du premier coché ; puis la production d'origine
        // dont on a détaché des pages se referme.
        for (let k = ordre.length - 1; k >= 0; k--) fichiersEnAttente.splice(ordre[k], 1);
        fichiersEnAttente.splice(ordre[0], 0, ...membres);
        rassemblerLaFile(null);

        persisterFileDAttente();
        return { debut: fichiersEnAttente.indexOf(membres[0]), nombre: membres.length, cle: cleCopie };
    }

    /**
     * Definit la production globale selectionnee
     * @param {string} id - ID de la production
     */
    function setProductionGlobale(id) {
        productionSelectionnee = id || '';
    }

    /**
     * Retourne la production globale selectionnee
     * @returns {string}
     */
    function getProductionGlobale() {
        return productionSelectionnee;
    }

    /* ===============================
       DECOMPOSITION / REASSEMBLAGE PDF
       (Editeur de pages)
       =============================== */

    /*
     * LA DÉFINITION EST GARDÉE (15 nov. 2026).
     *
     * Vécu par Grégoire sur l'iPad (1.247.0) : une copie de deux pages, dont une photo de
     * 2 728 × 1 748 px, floue dans Annoter même à 400 %, après qu'il a inversé l'ordre de ses
     * pages. Chaque page était redessinée à 1 000 px de large (JPEG 0,85) à l'ouverture de
     * l'éditeur, et le pivot tournait cette image déjà réduite.
     *
     * Le moyen :
     *  - une page d'un PDF écrit par l'application est une image JPEG pleine page : ses
     *    OCTETS sont repris tels quels dans le fichier (`PdfImagePerdue.lireImagesDesPages`,
     *    `blob.slice` : ni décodage, ni réencodage, ni copie en mémoire) ;
     *  - toute autre page (PDF d'un autre producteur, PNG, image à balise EXIF) est rendue
     *    par pdf.js à la définition de son image numérisée, ou à 250 ppp si elle est du
     *    texte ou du dessin ;
     *  - l'éditeur n'affiche qu'une vignette (`COTE_VIGNETTE_EDITEUR`) ; la pleine définition
     *    n'est décodée qu'une page à la fois ;
     *  - un pivot se note en quarts de tour et se fait à l'enregistrement, sur la page à
     *    pleine définition (`reassemblerPages`). Quatre quarts : la page repart intacte.
     */

    /** Plus grand côté de la vignette d'une page dans l'éditeur, en pixels. */
    const COTE_VIGNETTE_EDITEUR = 1000;
    /** Aire maximale d'un canevas sur l'iPad (Safari : largeur × hauteur ≤ 16 777 216). */
    const AIRE_MAX_CANEVAS = 16777216;
    /** Définition du rendu d'une page de texte ou de dessin, en points par pouce. */
    const PPP_PAGE_TEXTE = 250;
    /** Part de la page qu'une image doit couvrir pour que la page soit dite numérisée. */
    const PART_IMAGE_PLEINE_PAGE = 0.8;

    /** Formats de papier connus, en points (1/72 po), petit côté puis grand côté. */
    const FORMATS_PAPIER = [
        ['Lettre', 612, 792], ['Légal', 612, 1008], ['11 x 17 po', 792, 1224],
        ['A4', 595, 842], ['A3', 842, 1191], ['A5', 420, 595]
    ];

    /** Le déterminant d'une matrice PDF [a b c d e f] : le facteur d'aire. */
    function determinant(m) {
        return m ? m[0] * m[3] - m[1] * m[2] : 1;
    }

    /**
     * Le nom d'un format de page : « Lettre », « Lettre (paysage) », ou ses côtés en pouces.
     * @param {number} largeurPt
     * @param {number} hauteurPt
     * @returns {string}
     */
    function nomDuFormat(largeurPt, hauteurPt) {
        const petit = Math.min(largeurPt, hauteurPt);
        const grand = Math.max(largeurPt, hauteurPt);
        const connu = FORMATS_PAPIER.find((f) => Math.abs(f[1] - petit) <= 6 && Math.abs(f[2] - grand) <= 6);
        if (connu) return connu[0] + (largeurPt > hauteurPt ? ' (paysage)' : '');
        const po = (pt) => window.formaterNombre(Math.round(pt / 72 * 10) / 10);
        return po(largeurPt) + ' x ' + po(hauteurPt) + ' po';
    }

    /** Les pixels de l'image que peint une opération de pdf.js : [largeur, hauteur] ; `null` si elle n'en peint pas. */
    function pixelsDeLImagePeinte(fn, args) {
        if (fn === pdfjsLib.OPS.paintImageXObject) return [args[1], args[2]];
        if (fn === pdfjsLib.OPS.paintInlineImageXObject && args[0]) return [args[0].width, args[0].height];
        return null;
    }

    /**
     * La plus grande image qui couvre la page, lue dans la liste d'opérations de pdf.js.
     * L'aire qu'occupe une image est le déterminant de la matrice courante, suivi au fil
     * des opérations (`save`, `restore`, `transform`, entrée et sortie d'un formulaire).
     *
     * @param {{fnArray: number[], argsArray: Array}} ops
     * @param {number} airePage - en points carrés
     * @returns {{largeur: number, hauteur: number}|null} ses pixels ; `null` sans image pleine page
     */
    function imagePleinePage(ops, airePage) {
        const OPS = pdfjsLib.OPS;
        let aire = 1;
        const pile = [];
        const empiler = () => { pile.push(aire); };
        const depiler = () => { if (pile.length) aire = pile.pop(); };
        const gestes = {
            [OPS.save]: empiler,
            [OPS.restore]: depiler,
            [OPS.transform]: (args) => { aire *= Math.abs(determinant(args)); },
            [OPS.paintFormXObjectBegin]: (args) => { empiler(); aire *= Math.abs(determinant(args && args[0])); },
            [OPS.paintFormXObjectEnd]: depiler
        };
        let image = null;
        ops.fnArray.forEach((fn, i) => {
            const args = ops.argsArray[i];
            if (gestes[fn]) { gestes[fn](args); return; }
            const px = pixelsDeLImagePeinte(fn, args);
            if (!px || !(px[0] > 0 && px[1] > 0) || aire < PART_IMAGE_PLEINE_PAGE * airePage) return;
            if (!image || px[0] * px[1] > image.largeur * image.hauteur) image = { largeur: px[0], hauteur: px[1] };
        });
        return image;
    }

    /**
     * Ce qu'est une page de PDF : une image numérisée (ses pixels) ou du texte (son format).
     *
     * La page est dite numérisée quand une image en couvre au moins les quatre cinquièmes
     * (`imagePleinePage`) ; les pixels sont ceux de l'image, pas ceux d'un rendu.
     *
     * @param {PDFPageProxy} page
     * @returns {Promise<{sorte: 'image', largeur: number, hauteur: number}|{sorte: 'texte', format: string, largeurPt: number, hauteurPt: number}>}
     */
    async function decrirePagePDF(page) {
        const vue = page.getViewport({ scale: 1 });
        const image = imagePleinePage(await page.getOperatorList(), vue.width * vue.height);
        if (!image) {
            return { sorte: 'texte', format: nomDuFormat(vue.width, vue.height), largeurPt: vue.width, hauteurPt: vue.height };
        }
        // Une image posée de côté (page tournée) : ses pixels se disent dans le sens de la page.
        const carree = Math.abs(image.largeur - image.hauteur) <= 2 || Math.abs(vue.width - vue.height) <= 2;
        const couchee = !carree && (image.largeur > image.hauteur) !== (vue.width > vue.height);
        return couchee
            ? { sorte: 'image', largeur: image.hauteur, hauteur: image.largeur }
            : { sorte: 'image', largeur: image.largeur, hauteur: image.hauteur };
    }

    /** Plus petit côté, en pixels, d'une image qu'on peut prendre pour une page numérisée. */
    const COTE_MIN_PAGE_NUMERISEE = 600;

    /** Deux rapports de côtés se valent-ils, dans un sens ou dans l'autre (à 5 % près) ? */
    function memesProportions(l1, h1, l2, h2) {
        const r1 = Math.max(l1, h1) / Math.min(l1, h1);
        const r2 = Math.max(l2, h2) / Math.min(l2, h2);
        return Math.abs(r1 - r2) <= 0.05 * r2;
    }

    /**
     * La définition d'un PDF lue dans ses dictionnaires d'images, SANS DÉCODER aucune image.
     *
     * Mesuré le 15 nov. 2026 : lire la liste d'opérations de pdf.js décode chaque image
     * (quatre pages de 4 000 x 3 000 px : 1,9 s et 673 Mo de pic). À l'import, où des
     * dizaines de fichiers arrivent ensemble sur l'iPad, c'est exclu.
     *
     * Rend une réponse quand le PDF se lit sans doute : aucune image (du texte), ou une
     * image par page, chacune aux proportions d'une page. Sinon `null` : l'appelant passe
     * par pdf.js. ⚠ Les images sont dans l'ordre du FICHIER, pas des pages : assez pour
     * dire la plus petite définition, pas pour dire « Page 2 ».
     *
     * @param {Uint8Array} octets - Rendus inutilisables : pdf.js les garde
     * @returns {Promise<{nombrePages: number, pages: Array}|null>}
     */
    async function definitionSansDecodage(octets) {
        const images = typeof PdfImagePerdue !== 'undefined' ? PdfImagePerdue.dimensionsDesImages(octets) : null;
        if (!images) return null;
        const pdf = await pdfjsLib.getDocument({ data: octets }).promise;
        try {
            const formats = [];
            for (let n = 1; n <= pdf.numPages; n++) {
                const vue = (await pdf.getPage(n)).getViewport({ scale: 1 });
                formats.push({ sorte: 'texte', format: nomDuFormat(vue.width, vue.height), largeurPt: vue.width, hauteurPt: vue.height });
            }
            if (!images.length) return { nombrePages: pdf.numPages, pages: formats };
            const pageNumerisee = (im) => Math.min(im.largeur, im.hauteur) >= COTE_MIN_PAGE_NUMERISEE
                && formats.some((f) => memesProportions(im.largeur, im.hauteur, f.largeurPt, f.hauteurPt));
            if (images.length !== pdf.numPages || !images.every(pageNumerisee)) return null;
            return { nombrePages: pdf.numPages, pages: images.map((im) => ({ sorte: 'image', largeur: im.largeur, hauteur: im.hauteur })) };
        } finally {
            pdf.destroy();
        }
    }

    /**
     * La définition de chaque page d'un PDF, par pdf.js : exacte et dans l'ordre des pages,
     * mais chaque image est décodée (voir `definitionSansDecodage`).
     */
    async function definitionParPdfJs(blob) {
        const pdf = await pdfjsLib.getDocument({ data: await blob.arrayBuffer() }).promise;
        try {
            const pages = [];
            for (let n = 1; n <= pdf.numPages; n++) {
                const page = await pdf.getPage(n);
                pages.push(await decrirePagePDF(page));
                page.cleanup();
            }
            return { nombrePages: pdf.numPages, pages: pages };
        } finally {
            pdf.destroy();
        }
    }

    /**
     * La définition de chaque page d'un PDF, sans le rendre.
     *
     * Du moins coûteux au plus coûteux :
     *  1. un PDF écrit par l'application : les pixels de l'image de chaque page, lus dans
     *     le fichier, dans l'ordre des pages, sans décodage ;
     *  2. si l'ordre des pages n'importe pas (`sansOrdre`, l'écran d'import, qui ne dit
     *     que la plus petite définition) : `definitionSansDecodage` ;
     *  3. sinon pdf.js (`definitionParPdfJs`), qui décode.
     *
     * @param {Blob} blob - Le PDF
     * @param {{sansOrdre?: boolean}} [options]
     * @returns {Promise<{nombrePages: number, pages: Array}>} `pages` : voir `decrirePagePDF`
     */
    async function definitionDuPDF(blob, options) {
        if (typeof pdfjsLib === 'undefined') throw new Error('PDF.js non disponible');
        const octets = new Uint8Array(await blob.arrayBuffer());
        const deLApplication = typeof PdfImagePerdue !== 'undefined' ? PdfImagePerdue.lireImagesDesPages(octets) : null;
        if (deLApplication && deLApplication.every(Boolean)) {
            return {
                nombrePages: deLApplication.length,
                pages: deLApplication.map((p) => ({ sorte: 'image', largeur: p.largeur, hauteur: p.hauteur }))
            };
        }
        const rapide = options && options.sansOrdre ? await definitionSansDecodage(octets) : null;
        return rapide || definitionParPdfJs(blob);
    }

    /**
     * La définition d'un PDF, en mots d'écran (écran d'import) : DEUX lignes courtes.
     *
     * [« PDF, 2 pages », « 2728 x 1748 px »] ; [« PDF, 1 page », « Lettre »] ; quand les
     * pages diffèrent, la plus petite, et c'est dit : [« PDF, 4 pages », « min. 1632 x 3042 px »].
     * Un PDF qui mêle pages numérisées et pages de texte dit ses pages numérisées : ce sont
     * elles qu'une définition trop basse rend illisibles (les Propriétés disent chaque page).
     *
     * 15 nov. 2026 (Grégoire, iPad couché) : « PDF, 4 pages · la plus petite : 1632 x 3042 px »
     * se cassait sur cinq lignes dans la colonne « Originaux ». Chaque ligne tient d'un seul tenant.
     *
     * @param {{nombrePages: number, pages: Array}|null} definition - de `definitionDuPDF`
     * @param {number} [nombrePages] - connu avant la définition (miniature)
     * @returns {string[]} une ligne (définition inconnue) ou deux
     */
    function lignesDefinitionPDF(definition, nombrePages) {
        const n = (definition && definition.nombrePages) || nombrePages || 0;
        const tete = n ? 'PDF, ' + n + (n > 1 ? ' pages' : ' page') : 'PDF';
        if (!definition || !definition.pages || !definition.pages.length) return [tete];

        const images = definition.pages.filter((p) => p.sorte === 'image');
        const textes = definition.pages.filter((p) => p.sorte === 'texte');
        const plusPetite = (liste, aire) => liste.reduce((a, b) => (aire(b) < aire(a) ? b : a));
        const toutesPareilles = (liste, trait) => liste.every((p) => trait(p) === trait(liste[0]));

        if (images.length) {
            const p = plusPetite(images, (x) => x.largeur * x.hauteur);
            const mots = p.largeur + ' x ' + p.hauteur + ' px';
            return [tete, toutesPareilles(images, (x) => x.largeur + 'x' + x.hauteur) ? mots : 'min. ' + mots];
        }
        const p = plusPetite(textes, (x) => x.largeurPt * x.hauteurPt);
        return [tete, toutesPareilles(textes, (x) => x.format) ? p.format : 'min. ' + p.format];
    }

    /** Une image chargée depuis une adresse (blob: ou data:). */
    function chargerImage(adresse) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error('Image illisible'));
            img.src = adresse;
        });
    }

    /**
     * Une image dessinée sur un canevas, tournée de `quarts` quarts de tour horaires et
     * réduite au besoin pour tenir dans `coteMax` et dans l'aire d'un canevas d'iPad.
     * L'appelant libère le canevas (`canvas.width = 0`).
     */
    function dessinerTournee(img, quarts, coteMax) {
        const l = img.naturalWidth;
        const h = img.naturalHeight;
        let facteur = Math.min(1, Math.sqrt(AIRE_MAX_CANEVAS / (l * h)));
        if (coteMax) facteur = Math.min(facteur, coteMax / Math.max(l, h));
        const lc = Math.max(1, Math.round(l * facteur));
        const hc = Math.max(1, Math.round(h * facteur));
        const q = ((quarts || 0) % 4 + 4) % 4;
        const canvas = document.createElement('canvas');
        canvas.width = q % 2 ? hc : lc;
        canvas.height = q % 2 ? lc : hc;
        const ctx = canvas.getContext('2d');
        // Un JPEG n'a pas de transparence : le fond d'un PNG ne doit pas sortir noir.
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate(q * Math.PI / 2);
        ctx.drawImage(img, -lc / 2, -hc / 2, lc, hc);
        return canvas;
    }

    /**
     * Une page de l'éditeur à partir d'une image : le blob INTACT, ses pixels, et une
     * vignette pour l'écran. La pleine définition n'est pas gardée décodée.
     * @param {Blob} blob - L'image de la page
     * @returns {Promise<{blob: Blob, dataUrl: string, largeur: number, hauteur: number}>}
     */
    async function pageDepuisImage(blob) {
        const adresse = URL.createObjectURL(blob);
        try {
            const img = await chargerImage(adresse);
            const canvas = dessinerTournee(img, 0, COTE_VIGNETTE_EDITEUR);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
            canvas.width = 0;
            return { blob: blob, dataUrl: dataUrl, largeur: img.naturalWidth, hauteur: img.naturalHeight };
        } finally {
            URL.revokeObjectURL(adresse);
        }
    }

    /**
     * Une image tournée de `quarts` quarts de tour horaires, à sa pleine définition.
     * @param {Blob} blob
     * @param {number} quarts
     * @returns {Promise<Blob>} JPEG ; le blob reçu si `quarts` est un tour complet
     */
    async function pivoterImage(blob, quarts) {
        if (!(((quarts || 0) % 4 + 4) % 4)) return blob;
        const adresse = URL.createObjectURL(blob);
        try {
            const canvas = dessinerTournee(await chargerImage(adresse), quarts, 0);
            const tournee = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
            canvas.width = 0;
            if (!tournee) throw new Error('Pivot impossible : image trop grande pour cet appareil');
            return tournee;
        } finally {
            URL.revokeObjectURL(adresse);
        }
    }

    /** La vignette d'une page, tournée d'un quart de tour horaire. */
    async function pivoterVignette(dataUrl) {
        const canvas = dessinerTournee(await chargerImage(dataUrl), 1, 0);
        const tournee = canvas.toDataURL('image/jpeg', 0.8);
        canvas.width = 0;
        return tournee;
    }

    /**
     * Une page de PDF rendue en image à sa pleine définition : celle de son image
     * numérisée, ou 250 ppp pour du texte. Repli des pages dont les octets ne se
     * reprennent pas tels quels.
     * @param {PDFPageProxy} page
     * @returns {Promise<Blob>} JPEG
     */
    async function rendrePagePleineDefinition(page) {
        const description = await decrirePagePDF(page);
        const base = page.getViewport({ scale: 1 });
        let echelle = description.sorte === 'image' ? description.largeur / base.width : PPP_PAGE_TEXTE / 72;
        let largeur = description.sorte === 'image' ? description.largeur : Math.round(base.width * echelle);
        let hauteur = description.sorte === 'image' ? description.hauteur : Math.round(base.height * echelle);
        if (largeur * hauteur > AIRE_MAX_CANEVAS) {
            const facteur = Math.sqrt(AIRE_MAX_CANEVAS / (largeur * hauteur));
            echelle *= facteur;
            largeur = Math.floor(largeur * facteur);
            hauteur = Math.floor(hauteur * facteur);
        }
        const canvas = document.createElement('canvas');
        canvas.width = largeur;
        canvas.height = hauteur;
        await page.render({ canvasContext: canvas.getContext('2d'), viewport: page.getViewport({ scale: echelle }) }).promise;
        const image = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
        canvas.width = 0;
        page.cleanup();
        if (!image) throw new Error('Page illisible : rendu vide');
        return image;
    }

    /**
     * Les pages d'un PDF, chacune en image à sa pleine définition. Une page d'un PDF de
     * l'application garde ses octets (`sansPerte`) ; les autres sont rendues par pdf.js.
     * Une page à la fois : jamais deux pleines définitions décodées.
     *
     * Source commune de l'éditeur de pages (`pagesDuPDF`) et du PDF réuni à l'import
     * (`pagesImagesDuFichier`).
     *
     * @param {Blob} blob - Le PDF
     * @returns {Promise<Array<{blob: Blob, sansPerte: boolean, largeurPt: number, hauteurPt: number}>>}
     *   `largeurPt`, `hauteurPt` : la taille de la page d'origine, en points (1/72 po)
     */
    async function imagesDuPDF(blob) {
        if (typeof pdfjsLib === 'undefined') {
            throw new Error('PDF.js non disponible');
        }
        const octets = new Uint8Array(await blob.arrayBuffer());
        const positions = (typeof PdfImagePerdue !== 'undefined' && PdfImagePerdue.lireImagesDesPages(octets)) || null;
        const reprises = (positions || []).map((p) => {
            if (!p) return null;
            // Un PDF ignore la balise EXIF ; `imagePourPDF` la suivrait. Une telle page est rendue.
            const tete = octets.subarray(p.debut, p.debut + Math.min(p.longueur, 65536));
            if (lireOrientationExif(tete) !== 1) return null;
            return { blob: blob.slice(p.debut, p.debut + p.longueur, 'image/jpeg'), sansPerte: true, largeurPt: p.largeurPt, hauteurPt: p.hauteurPt };
        });

        let pdf = null;
        const images = [];
        try {
            if (!positions || reprises.some((r) => !r)) {
                // pdf.js garde les octets qu'on lui donne : il reçoit les siens.
                pdf = await pdfjsLib.getDocument({ data: octets }).promise;
            }
            const nombre = pdf ? pdf.numPages : reprises.length;
            for (let i = 0; i < nombre; i++) {
                if (reprises[i]) { images.push(reprises[i]); continue; }
                const page = await pdf.getPage(i + 1);
                const vue = page.getViewport({ scale: 1 });
                images.push({ blob: await rendrePagePleineDefinition(page), sansPerte: false, largeurPt: vue.width, hauteurPt: vue.height });
            }
        } finally {
            if (pdf) pdf.destroy();
        }
        return images;
    }

    /**
     * Les pages d'un PDF pour l'éditeur de pages : `imagesDuPDF`, plus une vignette par page.
     *
     * @param {Blob} blob - Le PDF
     * @returns {Promise<Array<{pageNum: number, blob: Blob, dataUrl: string, largeur: number, hauteur: number, sansPerte: boolean}>>}
     *   `dataUrl` est une vignette ; `largeur` et `hauteur` sont les pixels de `blob`
     */
    async function pagesDuPDF(blob) {
        const pages = [];
        for (const image of await imagesDuPDF(blob)) {
            pages.push(Object.assign({ pageNum: pages.length + 1, sansPerte: image.sansPerte }, await pageDepuisImage(image.blob)));
        }
        return pages;
    }

    /**
     * Decompose un PDF importe en pages individuelles, à leur pleine définition
     * @param {string} fichierId - ID du fichier importe
     * @returns {Promise<Array>} Voir `pagesDuPDF`
     */
    async function decomposerPDF(fichierId) {
        const blob = await travauxStockage.recupererBlob(fichierId);
        if (!blob) throw new Error('Blob introuvable pour ' + fichierId);
        return pagesDuPDF(blob);
    }

    /**
     * Reassemble un tableau de pages (blobs images) en un PDF
     * @param {Array} pages - Tableau de {blob, quarts?, ...} ; la taille de chaque page vient
     *   de son image (`imagePourPDF`), pas des champs `largeur`/`hauteur`. `quarts` : les
     *   quarts de tour horaires demandés dans l'éditeur, faits ici à pleine définition.
     *   Une page sans pivot part avec ses octets, sans recompression.
     * @returns {Promise<Blob>} Le blob PDF reassemble
     */
    async function reassemblerPages(pages) {
        const { jsPDF } = window.jspdf;
        let doc = null;

        for (let i = 0; i < pages.length; i++) {
            // L'image telle qu'affichée, et SES dimensions : jamais `page.largeur/hauteur`,
            // qui peuvent décrire une image vue droite quand les octets sont couchés (EXIF).
            const source = await pivoterImage(pages[i].blob, pages[i].quarts);
            const { imgData, largeur, hauteur } = await imagePourPDF(source);

            // Dimensions en mm (250 DPI)
            const mmPerPx = 25.4 / 250;
            const pageW = largeur * mmPerPx;
            const pageH = hauteur * mmPerPx;

            if (i === 0) {
                doc = new jsPDF({
                    orientation: pageW > pageH ? 'landscape' : 'portrait',
                    unit: 'mm',
                    format: [pageW, pageH]
                });
            } else {
                doc.addPage([pageW, pageH], pageW > pageH ? 'landscape' : 'portrait');
            }

            doc.addImage(imgData, 'JPEG', 0, 0, pageW, pageH);
        }

        if (!doc) throw new Error('Aucune page a reassembler');
        return doc.output('blob');
    }

    /**
     * Beta 99.30 : Détecte les fichiers de la file d'attente dont le nom ne
     * contient aucun DA. Sans DA, l'association à l'étudiant n'est pas fiable
     * et le regroupement multi-pages ne fonctionne pas.
     *
     * @returns {Array<Object>} Les fichiers concernés (entrées de la queue)
     */
    function detecterFichiersSansDA() {
        try {
            const queue = obtenirFileDAttente();
            if (!queue || queue.length === 0) return [];
            return queue.filter(function(f) {
                if (!f) return false;
                const da = (f.parseLea && f.parseLea.da) || f.daDetecte;
                return !da;
            });
        } catch (e) {
            console.warn('[Travaux-Import] Erreur detecterFichiersSansDA:', e);
            return [];
        }
    }

    /**
     * #612 (T6.3, constat S4 de l'audit du 30 août 2026) — les fichiers de la
     * file dont le nom porte un DA qui ne correspond à AUCUN élève du groupe
     * actif. Distinct de `detecterFichiersSansDA` : ici l'association n'est pas
     * ABSENTE, elle est FAUSSE. Le fichier part quand même sous ce DA
     * (`etudiantDA: etudiant ? etudiant.da : daDetecte`, `preparerFichier`),
     * donc dans un groupe où l'élève n'existe pas — et il n'a alors aucune
     * ligne dans la liste des évaluations. Cas nommés par le constat : faute de
     * frappe, `12345678_devoir.pdf` tronqué à sept chiffres par
     * `PATTERNS_DA[2]`, élève non inscrit ici.
     *
     * Les deux détecteurs PARTITIONNENT la file : aucun fichier dans les deux,
     * aucun fichier non associé hors des deux. C'est ce trou-là que S4 décrit.
     *
     * ⚠ Le prédicat porte sur `daDetecte` SEUL, pas sur
     * `(f.parseLea && f.parseLea.da) || f.daDetecte` comme son voisin. Ce n'est
     * pas une omission, c'est mesuré : `parseLea.da` vaut
     * `detecterDA(partieIdentite)`, où `partieIdentite` est un PRÉFIXE du nom
     * complet dont `daDetecte` est tiré. Un DA trouvé dans le préfixe l'est
     * forcément dans le nom entier — `parseLea.da` non vide implique
     * `daDetecte` non vide. Aligner les deux expressions ne changerait rien.
     *
     * @returns {Array<Object>} Les entrées concernées de la file d'attente.
     */
    function detecterFichiersDAInconnu() {
        try {
            const queue = obtenirFileDAttente();
            if (!queue || queue.length === 0) return [];
            return queue.filter(function(f) {
                return !!(f && f.daDetecte && !f.etudiantAssocie);
            });
        } catch (e) {
            console.warn('[Travaux-Import] Erreur detecterFichiersDAInconnu:', e);
            return [];
        }
    }

    /**
     * Beta 99.30 : Détecte les fichiers de la file d'attente qui dupliquent un
     * fichier déjà importé dans le GC actif (même couple etudiantDA + productionId)
     * ou un autre fichier de la file. Une entrée par fichier "nouveau" en doublon.
     *
     * @returns {Array<{nouveau: Object, idxNouveau: number, stockes: Array, queue: Array}>}
     */
    function detecterDoublonsStockage() {
        try {
            const queue = obtenirFileDAttente();
            if (!queue || queue.length === 0) return [];

            const fichiersStockes = (typeof travauxStockage !== 'undefined'
                && typeof travauxStockage.obtenirFichiersGroupeActif === 'function')
                ? (travauxStockage.obtenirFichiersGroupeActif() || [])
                : [];

            const doublons = [];
            queue.forEach(function(fNouveau, idxNouveau) {
                if (!fNouveau) return;
                // #1231 — une copie à plusieurs fichiers est UNE copie : seul son
                // premier fichier la représente (sinon trois pages d'une copie
                // déjà importée = trois doublons annoncés).
                if (fNouveau.groupeDocumentId && queue.slice(0, idxNouveau).some(function(fA) {
                    return fA && fA.groupeDocumentId === fNouveau.groupeDocumentId;
                })) return;
                const da = fNouveau.etudiantDA;
                const prodId = fNouveau.productionId;
                if (!da || !prodId) return;
                // #1222 (3 nov. 2026) — les trois contournements d'`importerFichier` valent
                // ici : une reprise (jeton), un livrable additionnel ou un remplacement
                // coexistent avec l'original stocké. Les annoncer en doublons faisait
                // renommer ou intégrer chaque copie d'un lot de reprises, une à une.
                const coexiste = fNouveau.estReprise || fNouveau.livrableAdditionnel || fNouveau.remplaceExistant;
                const dejaStockes = coexiste ? [] : fichiersStockes.filter(function(fS) {
                    return fS && fS.etudiantDA === da && fS.productionId === prodId;
                });
                // Beta 99.30 : les fichiers de la file qui partagent un même
                // groupeDocumentId non vide sont des pages d'un même document
                // (assemblage multi-pages automatique) — pas un doublon.
                const dansQueue = queue.slice(0, idxNouveau).filter(function(fA) {
                    if (!fA || fA.etudiantDA !== da || fA.productionId !== prodId) return false;
                    // Une reprise et une remise ordinaire du même élève coexistent aussi.
                    if (!!fA.estReprise !== !!fNouveau.estReprise) return false;
                    if (fNouveau.groupeDocumentId && fA.groupeDocumentId === fNouveau.groupeDocumentId) return false;
                    return true;
                });
                if (dejaStockes.length > 0 || dansQueue.length > 0) {
                    doublons.push({
                        nouveau: fNouveau,
                        idxNouveau: idxNouveau,
                        stockes: dejaStockes,
                        queue: dansQueue
                    });
                }
            });
            return doublons;
        } catch (e) {
            console.warn('[Travaux-Import] Erreur detecterDoublonsStockage:', e);
            return [];
        }
    }

    /**
     * Renomme un fichier en file d'attente avant import. Modifie uniquement
     * `nomFichier` (et `nomFichierLea` si présent — utilisé pour parser DA).
     * L'association étudiant/production déjà calculée est préservée.
     *
     * Cas d'usage : doublon détecté en modale « Confirmer l'import » — l'utilisateur
     * veut distinguer les deux fichiers (ex. « Artefact 9 - Partie 2 »).
     *
     * @param {number} idx - Index dans fichiersEnAttente
     * @param {string} nouveauNom - Nouveau nom (extension conservée si présente dans l'original)
     * @returns {boolean} true si renommage appliqué, false sinon
     */
    function renommerFichierDansFile(idx, nouveauNom) {
        if (typeof idx !== 'number' || idx < 0 || idx >= fichiersEnAttente.length) {
            return false;
        }
        const f = fichiersEnAttente[idx];
        if (!f) return false;
        const nettoye = (nouveauNom || '').trim();
        if (!nettoye) return false;

        // Préserver l'extension du fichier original si absente du nouveau nom
        const ancienNom = f.nomFichier || '';
        const matchExt = ancienNom.match(/\.[^./\\]+$/);
        let nomFinal = nettoye;
        if (matchExt && !nettoye.match(/\.[^./\\]+$/)) {
            nomFinal = nettoye + matchExt[0];
        }

        f.nomFichier = nomFinal;
        if (f.nomFichierLea !== undefined) {
            f.nomFichierLea = nomFinal;
        }
        persisterFileDAttente();
        return true;
    }

    /**
     * Beta 99.30 : Réévalue les associations DA→étudiant pour tous les fichiers
     * en file d'attente. Appelé après un changement de groupe-cours actif pour
     * que les fichiers parseLea reconnus s'associent correctement aux étudiants
     * du nouveau contexte.
     */
    function reevaluerAssociationsQueue() {
        if (!fichiersEnAttente || fichiersEnAttente.length === 0) return;
        fichiersEnAttente.forEach(function(f) {
            if (!f) return;
            const da = f.parseLea && f.parseLea.da ? f.parseLea.da : f.daDetecte;
            const etu = da ? trouverEtudiantParDA(da) : null;
            const fallback = !etu && f.nomFichier ? trouverEtudiantParNom(f.nomFichier) : null;
            const choisi = etu || fallback || null;
            f.etudiantAssocie = choisi;
            f.etudiantDA = choisi ? choisi.da : (da || '');
        });
        persisterFileDAttente();
    }

    window.travauxImport = {
        // Detection
        detecterDA: detecterDA,
        trouverEtudiantParDA: trouverEtudiantParDA,
        detecterFichiersAutreGC: detecterFichiersAutreGC,
        detecterFichiersSansDA: detecterFichiersSansDA,
        detecterFichiersDAInconnu: detecterFichiersDAInconnu,   // #612 (T6.3)
        detecterDoublonsStockage: detecterDoublonsStockage,
        reevaluerAssociationsQueue: reevaluerAssociationsQueue,
        renommerFichierDansFile: renommerFichierDansFile,
        // Parser Lea
        parserNomFichierLea: parserNomFichierLea,
        // Validation
        estTypeAccepte: estTypeAccepte,
        validerMagicBytes: validerMagicBytes,
        // Conversion HEIC (#597) — exposee pour les sentinelles
        convertirSiHeic: convertirSiHeic,
        marquerHeicNonDecodable: marquerHeicNonDecodable,
        // File d'attente
        ajouterFichiersEnAttente: ajouterFichiersEnAttente,
        // « Photographier une production » (20 déc. 2026)
        ajouterPhotosDeCopie: ajouterPhotosDeCopie,
        ecrireNomFichierLea: ecrireNomFichierLea,
        deposerFichiers: deposerFichiers,
        lireZipDeCopies: lireZipDeCopies,
        trierEntreesDuZip: trierEntreesDuZip,
        bilanDuZip: bilanDuZip,
        TAILLE_MAX_ZIP_DEPOT: TAILLE_MAX_ZIP_DEPOT,
        obtenirFileDAttente: obtenirFileDAttente,
        // #609 (M5) — expose parce que `assemblerGroupesPipeline` splice la file
        // en memoire : sans cet appel, la file PERSISTEE garde les entrees
        // fusionnees, qui ressuscitent au rechargement comme « a re-deposer ».
        persisterFileDAttente: persisterFileDAttente,
        viderFileDAttente: viderFileDAttente,
        purgerFichiersImportes: purgerFichiersImportes,
        changerEtudiant: changerEtudiant,
        retirerFichier: retirerFichier,
        monterFichier: monterFichier,
        descendreFichier: descendreFichier,
        // #1231 — réunir des fichiers en une copie
        reunirEnUneCopie: reunirEnUneCopie,
        indicesDeLaCopie: indicesDeLaCopie,
        ecrireSurLaCopie: ecrireSurLaCopie,
        estCopieReunie: estCopieReunie,
        // Pipeline
        detecterFormatEtRouter: detecterFormatEtRouter,
        regrouperParDocument: regrouperParDocument,
        assemblerPDFGroupe: assemblerPDFGroupe,
        dimensionsPhotoSeule: dimensionsPhotoSeule,   // #1286 : lue par l'Aperçu (travaux-ui.js)
        PLAFOND_PHOTO_SEULE: MAX_IMAGE_DIMENSION,
        // Import
        importerFichier: importerFichier,
        importerTous: importerTous,
        reimporterFichier: reimporterFichier,
        reattacherBlobs: reattacherBlobs,
        // Drag & Drop
        initialiserDropZone: initialiserDropZone,
        bilanDuDepot: bilanDuDepot,   // compte du dépôt (9 déc. 2026)
        // UI
        genererHTMLFileDAttente: genererHTMLFileDAttente,
        // Production globale
        setProductionGlobale: setProductionGlobale,
        getProductionGlobale: getProductionGlobale,
        oublierProductionDuLot: oublierProductionDuLot,   // #1271
        // Editeur de pages
        decomposerPDF: decomposerPDF,
        reassemblerPages: reassemblerPages,
        // La définition gardée (15 nov. 2026)
        pagesDuPDF: pagesDuPDF,
        pageDepuisImage: pageDepuisImage,
        pivoterVignette: pivoterVignette,
        definitionDuPDF: definitionDuPDF,
        lignesDefinitionPDF: lignesDefinitionPDF,
        nomDuFormat: nomDuFormat,
        // Image droite pour le PDF (EXIF, 5 nov. 2026)
        lireOrientationExif: lireOrientationExif,
        // Etat
        get importEnCours() { return importEnCours; }
    };

    // Wrappers délégués (data-action / data-on-change)
    window.travauxImportRetirerFichier = function(index) {
        travauxImport.retirerFichier(Number(index));
    };
    window.travauxImportChangerEtudiant = function(index, el) {
        travauxImport.changerEtudiant(Number(index), el.value);
    };

    // Validation magic bytes — exposée pour la suite de tests automatisés
    // (Défense I, scénario I-02 polyglotte image+JS). Le check est utilisé
    // en interne par travaux-import, mais le test l'invoque directement.
    window.validerMagicBytes = validerMagicBytes;

})();
