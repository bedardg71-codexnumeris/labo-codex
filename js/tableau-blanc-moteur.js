/* ===============================
   MODULE TABLEAU-BLANC-MOTEUR — le tableau sans bord : son canevas, ses gestes, sa vue (lot B, 28 déc. 2026)

   Le tableau vide a son propre moteur, porté de l'ébauche que Grégoire a essayée sur l'iPad le 27 déc. 2026. Il ne
   passe pas par celui d'Annoter, qui suppose une page (ses dimensions, un canevas à sa taille, une page courante).
   Ce qui est PARTAGÉ avec Annoter, et jamais recopié : la barre d'outils (l'outil, la couleur et l'épaisseur se lisent
   dans `travauxOutils`), le lissage du Stylo (`travauxOutils.calculerTraceLisse`) et la règle de la Gomme
   (`travauxOutils.traitToucheParLaGomme`).

   CE QUI TIENT LA FLUIDITÉ (mesuré le 28 déc. 2026 : 3 000 traits avec pression, redessinés segment par segment,
   prenaient 788 ms) :
   - le contour de chaque trait est calculé une fois et gardé (`Path2D`) ;
   - seul ce qui est dans la fenêtre est redessiné ;
   - le trait en cours a son canevas : l'écrire ne redessine rien d'autre ;
   - quand le redessin de l'encre dépasse `LOURD` millisecondes, un déplacement fait glisser l'encre déjà peinte (une
     transformation CSS) et ne la redessine qu'à l'arrêt.
   ⛔ Les canevas restent à la taille de l'écran, quelle que soit l'étendue du tableau (limite de Safari sur iPad).

   LES GESTES (ceux de l'ébauche) :
   - deux doigts déplacent et agrandissent, toujours ; un geste commencé à un doigt est alors défait sans trace ;
   - le stylet fait toujours l'outil choisi ; dès qu'il a servi, un doigt seul déplace le tableau, sauf si « Écrire
     au doigt » est rallumé ;
   - un contact tactile pendant que le stylet agit est ignoré (la paume) ;
   - souris : la molette et le pavé déplacent, Ctrl ou ⌘ agrandit.

   Le moteur ne connaît ni la base ni les trimestres : il reçoit un contenu, le change, et prévient par
   `surModification`. Celui qui le monte (js/modelisation.js) enregistre.

   LES IMAGES (lot C, 28 déc. 2026). Photos et pages de documents ont leur canevas, SOUS le surligneur et l'encre ;
   il glisse avec eux pendant un déplacement lourd. Le moteur ne décode que les images proches de la fenêtre, à la
   taille utile, et libère les autres (js/tableau-blanc-images.js, `creerMemoire`). Ce qui commence sur une image lui
   est attaché (`sur`) et se dessine dans SON repère : déplacer ou agrandir l'image ne réécrit rien de ce qui est
   écrit dessus (js/tableau-blanc-contenu.js). « Cacher ce qui est écrit » ne peint plus que les images ; écrire le
   remontre. L'état n'est pas gardé : un tableau rouvert montre tout.

   LES VIDÉOS (lot C3, 28 déc. 2026). Chacune est un élément de la page, entre les images et le surligneur
   (js/tableau-blanc-video.js) ; le moteur lui donne sa place à chaque peinture. Écrire sur une vidéo l'arrête, et ce
   qui est écrit ne se voit qu'à cet instant (`estMontre`). Sans son fichier, elle est un cadre, sur lequel on n'écrit pas.

   LE POINTEUR (lot C3-b, 29 déc. 2026) : une luciole sous le contact, partout sur le tableau. Il n'écrit rien et n'arrête
   pas une vidéo ; sur une vidéo qui joue, son passage est gardé et rejoué (js/tableau-blanc-pointeur.js).

   L'EXPORTATION (lot D, 29 déc. 2026). Le même moteur, monté hors de l'écran par js/tableau-blanc-rendu.js, dessine la
   petite vue d'un modèle, la page exportée et les images de la planche : `ratio`, `zoomMin` et `imageDeVideo` ne
   servent qu'à lui.

   LES SIGNES (lot E1, 31 déc. 2026). Un signe est du matériel : il se peint sur le canevas des images, à son rang parmi
   elles, donc sous l'encre, et « Cacher ce qui est écrit » le laisse. Son dessin est celui de js/tableau-blanc-signes.js,
   seul lecteur de ses pièces. Rien ne s'attache à lui.

   Dépendances, lues à l'appel : window.TableauBlancContenu, window.TableauBlancSignes, window.TableauBlancImages,
   window.TableauBlancVideo, window.TableauBlancPointeur, window.travauxOutils.
   Bancs : tests/integration/tableau-blanc-tableau-vide.spec.js, tableau-blanc-objets.spec.js, tableau-blanc-images.spec.js,
   tableau-blanc-video.spec.js, tableau-blanc-pointeur.spec.js.
   =============================== */

(function () {
'use strict';

var PAS_DU_MOTIF = 40;      // l'écart des lignes à 100 %, en unités du tableau
var ECART_MIN_ECRAN = 12;   // en dessous de cet écart à l'écran, une ligne sur deux disparaît
var ZOOM_MIN = 0.05;
var ZOOM_MAX = 8;
var LOURD = 10;             // ms : au-delà, l'encre glisse pendant un déplacement au lieu d'être redessinée
var REPOS_APRES_GLISSE = 140;   // ms sans mouvement avant de redessiner l'encre glissée
var MARGE_TOUT_VOIR = 48;   // px d'écran autour de ce que « Tout voir » montre
var OPACITE_SURLIGNEUR = 0.5;
var COULEUR_MOTIF = 'rgba(120, 138, 156, 0.5)';
var MARGE_DES_IMAGES = 0.5;     // en fenêtres : une image à moins d'une demi-fenêtre du bord est tenue décodée
var PART_DE_LA_FENETRE = 0.6;   // la largeur d'une image posée, au plus, en part de la fenêtre
var DECALAGE_DE_POSE = 24;      // unités du tableau : l'écart d'une image posée avec la précédente
var MOT_IMAGE_ABSENTE = 'Image absente de cet appareil';   // mot à valider par Grégoire (consigne du lot C, § 8)
var COULEUR_CADRE_VIDEO = '#26323b';
var COULEUR_NOM_VIDEO = '#eef3f6';
var OUTILS_QUI_ECRIVENT = ['stylo', 'surligneur', 'gomme'];

function borner(v, min, max) { return Math.min(max, Math.max(min, v)); }

/**
 * Monte un tableau dans `scene` (un élément vide, placé et dimensionné par la page).
 * @param {HTMLElement} scene
 * @param {Object} [options]
 * @param {function(): boolean} [options.peutEcrire] - faux : le trimestre est clos, on se déplace sans écrire
 * @param {function(): void} [options.surModification] - le contenu vient de changer (trait posé, gomme, annuler…)
 * @param {function(): void} [options.surVue] - la place ou l'agrandissement vient de changer
 * @param {function(): void} [options.surSelection] - ce qui est pris, ou le polygone qui se trace, vient de changer (l'état des boutons)
 * @param {function(): void} [options.surStylet] - un stylet vient d'être reconnu (« Écrire au doigt » s'éteint)
 * @param {function(string): Promise<Blob|null>} [options.lireImage] - le fichier d'une image posée (lot C)
 * @param {function(): void} [options.surEcritCache] - « Cacher ce qui est écrit » vient de changer
 * @param {boolean} [options.videos] - faux : aucune vidéo ne s'ouvre, toutes sont des cadres (la petite vue d'un modèle)
 * @param {function(): boolean} [options.enLectureSeule] - vrai au trimestre clos, sans rien dire à la personne
 * @param {function(string): void} [options.choisirVideo] - « Choisir de nouveau » le fichier de la vidéo d'`id` donné
 * @param {number} [options.ratio] - pixels par point, au lieu de ceux de l'écran (un moteur hors de l'écran)
 * @param {number} [options.zoomMin] - un agrandissement plus petit que celui des gestes (idem)
 * @param {function(string): {source: CanvasImageSource|null, marqueur: number|null, mot: string|undefined}|null} [options.imageDeVideo] -
 *   sans lecteur (`videos` faux) : l'image à peindre à la place d'une vidéo et le marqueur où elle est arrêtée ; `source`
 *   nulle : son cadre, avec `mot` sous le nom
 * @param {function(): void} [options.surVideoAbsente] - on a voulu écrire sur une vidéo dont le fichier n'est pas là
 */
function creer(scene, options) {
    options = options || {};
    var C = window.TableauBlancContenu;
    var outils = function () { return window.travauxOutils; };

    var contenu = C.vide();
    var historique = C.creerHistorique();
    var fond = C.FONDS[0];
    var vue = { x: 0, y: 0, z: 1 };

    var largeur = 1, hauteur = 1, ratio = 1;
    var cadreScene = { left: 0, top: 0 };

    var geste = null;               // le geste en cours : trait, gomme, déplacement, pincement
    var doigts = new Map();         // les contacts tactiles suivis : id → { x, y }
    var ignores = new Set();        // les contacts à ignorer jusqu'à leur levée (paume, doigts restés après un pincement)
    var ecrireAuDoigt = true;
    var styletVu = false;

    var aPeindre = { fond: false, encre: false, vue: false, vif: false };
    var peintureDemandee = false;
    var coutEncre = 0;              // la durée du dernier redessin de l'encre, en ms
    var vuePeinte = null;           // la vue du dernier redessin de l'encre (pour la faire glisser)
    var minuterieGlisse = 0;
    var ferme = false;
    // Lot E2-d : une image d'un signe (emoji, SVG) vient d'être décodée : ce qui la porte se repeint.
    var plusDImages = window.TableauBlancPiecesImages ? window.TableauBlancPiecesImages.ecouter(function () { demander({ encre: true, vif: true }); }) : function () {};
    var ecritCache = false;         // « Cacher ce qui est écrit » : seules les images sont peintes ; jamais gardé

    var chemins = typeof WeakMap === 'function' ? new WeakMap() : null;

    /* ----- les canevas ----- */

    function couche(classe) {
        var c = document.createElement('canvas');
        c.className = 'tableau-couche ' + classe;
        scene.appendChild(c);
        return c;
    }
    scene.classList.add('tableau-scene');
    var canevasFond = couche('tableau-couche-fond');
    var canevasImages = couche('tableau-couche-images');   // lot C : photos et pages, sous le surligneur et l'encre
    var canevasSurligneur = couche('tableau-couche-surligneur');
    var canevasEncre = couche('tableau-couche-encre');
    var canevasVif = couche('tableau-couche-vif');
    canevasSurligneur.style.opacity = String(OPACITE_SURLIGNEUR);
    var ctxFond = canevasFond.getContext('2d');
    var ctxImages = canevasImages.getContext('2d');
    var ctxSurligneur = canevasSurligneur.getContext('2d');
    var ctxEncre = canevasEncre.getContext('2d');
    var ctxVif = canevasVif.getContext('2d');
    var canevas = [canevasFond, canevasImages, canevasSurligneur, canevasEncre, canevasVif];
    var glissants = [canevasImages, canevasSurligneur, canevasEncre];   // ce qui glisse d'un bloc pendant un déplacement lourd

    // Les images décodées : celles qu'on voit, à la taille utile (js/tableau-blanc-images.js).
    var memoire = window.TableauBlancImages.creerMemoire({
        lire: function (id) { return options.lireImage ? options.lireImage(id) : Promise.resolve(null); },
        surPrete: function () { demander({ encre: true, vif: true }); }
    });

    // Formes, lignes, tampons, codes, texte et sélection (lot B2) : un module à part, qui reçoit ce qu'il lui faut.
    var objets = window.TableauBlancObjets.creer({
        scene: scene,
        objets: function () { return contenu.objets; },
        historique: function () { return historique; },
        vue: function () { return vue; },
        versTableau: versTableau,
        demander: demander,
        modifie: modifie,
        idNeuf: idNeuf,
        peindreObjet: peindreObjet,
        finesse: function () { return ratio * vue.z; },
        montre: estMontre,
        instantDe: instantDe,
        ecritCache: function () { return ecritCache; },
        aimant: function () { return !options.aimant || options.aimant(); },   // lot E2-b : allumé, sauf si l'hôte l'éteint
        surSelection: function () { if (options.surSelection) options.surSelection(); }
    });

    // Les vidéos posées (lot C3) : des éléments de la page, sous le surligneur et l'encre.
    var videos = options.videos === false ? null : window.TableauBlancVideo.creer({
        scene: scene,
        dessous: canevasSurligneur,
        objets: function () { return contenu.objets; },
        vue: function () { return vue; },
        telQuEnMain: objets.telQuEnMain,
        surChange: function () { objets.purger(); demander({ encre: true, vif: true }); },
        avantGeste: terminerGeste,
        ecritCache: function () { return ecritCache; },
        surImage: function () { pointeurs.battre(); demander({}); },
        surArret: function (id) { if (pointeurs.surLaVideo() === id) terminerGeste(); },
        estPointee: function (id) { return pointeurs.surLaVideo() === id; },
        choisir: function (id) { if (options.choisirVideo) options.choisirVideo(id); },
        basculerLaMarge: basculerLaMarge
    });

    // Le Pointeur (lot C3-b) : une luciole. Rejouée, elle ne dépend que de l'instant de sa vidéo.
    var pointeurs = window.TableauBlancPointeur.creer({
        scene: scene,
        objets: function () { return contenu.objets; },
        vue: function () { return vue; },
        telQuEnMain: objets.telQuEnMain,
        instant: function (id) { return videos ? videos.instant(id) : null; },
        vitesse: function (id) { return videos.vitesse(id); },
        ecritCache: function () { return ecritCache; }
    });

    /** Ce que `options.imageDeVideo` donne pour cette vidéo, ou null. */
    function imageFigee(id) { return options.imageDeVideo ? options.imageDeVideo(id) : null; }

    /** L'objet se voit-il ? Ce qui est écrit sur une vidéo ne se voit que vidéo arrêtée à son instant. */
    function estMontre(o) {
        if (o.cache && C.estSigne(o)) return false;   // absent de l'étape montrée (atelier, lot E2-c)
        if (C.estEnMargeFermee(o, contenu.objets)) return false;
        if (o.t === undefined || o.sur === undefined) return true;
        var support = C.supportDe(contenu.objets, o.sur);
        if (!support || !C.estVideo(support)) return true;
        var figee = imageFigee(support.id);
        if (figee) return figee.marqueur === o.t;
        return !!videos && videos.marqueurMontre(support.id) === o.t;
    }

    /** L'instant auquel lier ce qui commence sur ce support : celui de la vidéo arrêtée ; null sur une image. */
    function instantDe(support) { return videos && C.estVideo(support) ? videos.instantPourEcrire(support.id) : null; }

    function tailler() {
        if (ferme) return;
        var r = scene.getBoundingClientRect();
        cadreScene = r;
        if (r.width < 1 || r.height < 1) return;   // caché : on garde la dernière taille
        largeur = r.width;
        hauteur = r.height;
        ratio = options.ratio || Math.min(2, window.devicePixelRatio || 1);
        canevas.forEach(function (c) {
            c.width = Math.round(largeur * ratio);
            c.height = Math.round(hauteur * ratio);
        });
        vuePeinte = null;
        demander({ fond: true, encre: true, vif: true });
    }
    var observateur = typeof ResizeObserver === 'function' ? new ResizeObserver(tailler) : null;
    if (observateur) observateur.observe(scene);

    /* ----- la géométrie ----- */

    function versTableau(x, y) { return [vue.x + x / vue.z, vue.y + y / vue.z]; }

    function positionDe(e) { return [e.clientX - cadreScene.left, e.clientY - cadreScene.top]; }

    function poserTransformation(ctx) {
        var k = ratio * vue.z;
        ctx.setTransform(k, 0, 0, k, -vue.x * k, -vue.y * k);
    }

    function effacerCanevas(ctx) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    }

    /* ----- le dessin d'un trait ----- */

    /**
     * Le dessin d'un trait du Stylo : le tracé lissé d'Annoter (épaisseur selon la pression), découpé en MORCEAUX
     * d'une même épaisseur, chacun TRACÉ (bouts et jointures ronds), jamais rempli.
     * ⚠ Ne pas revenir à un contour rempli. Deux essais sur l'iPad de Grégoire (28 déc. 2026) ont laissé des éclats
     * blancs dans le trait : un contour unique se recoupe dans les courbes serrées, et l'union de quadrilatères et de
     * disques, pleine sous Chromium, restait trouée sous Safari. Un tracé ne dépend d'aucune règle de remplissage.
     * @returns {Array<{largeur: number, chemin: Path2D}>}
     */
    function morceauxDuStylo(trait) {
        var trace = outils().calculerTraceLisse(
            { points: C.pointsPourAnnoter(trait), tool: 'stylo', lineWidth: trait.e, largeurAuTrace: 1 }, 1, 1);
        if (trace.point) return [unPoint(trace.point.x, trace.point.y, trace.point.rayon * 2)];
        var morceaux = [];
        var courant = null, finX = 0, finY = 0;
        trace.segments.forEach(function (s) {
            var largeur = Math.max(0.5, Math.round(s.epaisseur * PAS_PAR_PIXEL) / PAS_PAR_PIXEL);
            if (!courant || courant.largeur !== largeur) {
                courant = { largeur: largeur, chemin: new Path2D() };
                morceaux.push(courant);
                courant.chemin.moveTo(s.x1, s.y1);
            } else if (s.x1 !== finX || s.y1 !== finY) {
                courant.chemin.moveTo(s.x1, s.y1);
            }
            // Un segment nul ne trace rien : un cheveu le rend visible (le bout rond fait le point).
            if (s.x2 === s.x1 && s.y2 === s.y1) courant.chemin.lineTo(s.x2 + 0.01, s.y2);
            else courant.chemin.lineTo(s.x2, s.y2);
            finX = s.x2; finY = s.y2;
        });
        return morceaux;
    }

    /** L'épaisseur d'un morceau est arrondie au quart de pixel : au-delà, l'œil ne voit pas la marche. */
    var PAS_PAR_PIXEL = 4;

    function unPoint(x, y, largeur) {
        var chemin = new Path2D();
        chemin.moveTo(x, y);
        chemin.lineTo(x + 0.01, y);
        return { largeur: Math.max(1, largeur), chemin: chemin };
    }

    /** L'axe d'un trait du Surligneur : une courbe qui passe par les milieux, tracée d'une épaisseur constante. */
    function axeDuSurligneur(trait) {
        var p = trait.p;
        var n = p.length / 3;
        var forme = new Path2D();
        forme.moveTo(p[0], p[1]);
        if (n === 1) { forme.lineTo(p[0] + 0.01, p[1]); return forme; }
        forme.lineTo((p[0] + p[3]) / 2, (p[1] + p[4]) / 2);
        for (var i = 1; i < n - 1; i++) {
            var j = 3 * i;
            forme.quadraticCurveTo(p[j], p[j + 1], (p[j] + p[j + 3]) / 2, (p[j + 1] + p[j + 4]) / 2);
        }
        forme.lineTo(p[3 * n - 3], p[3 * n - 2]);
        return forme;
    }

    function formeDe(trait) { return trait.o === 'surligneur' ? axeDuSurligneur(trait) : morceauxDuStylo(trait); }

    /** La forme d'un trait POSÉ, calculée une fois. */
    function formeGardee(trait) {
        var f = chemins ? chemins.get(trait) : null;
        if (!f) {
            f = formeDe(trait);
            if (chemins) chemins.set(trait, f);
        }
        return f;
    }

    /** Peint un trait sur un contexte déjà placé (`poserTransformation`). Même dessin en cours de tracé et posé. */
    function peindreTrait(ctx, trait, forme) {
        if (trait.o === 'surligneur') {
            ctx.strokeStyle = trait.c;
            ctx.lineWidth = trait.e;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.stroke(forme);
        } else {
            ctx.strokeStyle = trait.c;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            for (var i = 0; i < forme.length; i++) {
                ctx.lineWidth = forme[i].largeur;
                ctx.stroke(forme[i].chemin);
            }
        }
    }

    function contexteDe(trait) { return trait.o === 'surligneur' ? ctxSurligneur : ctxEncre; }

    /** Place un contexte déjà en unités du tableau dans le repère d'un objet attaché. À défaire par `ctx.restore()`. */
    function entrerDansLeRepere(ctx, rep) {
        ctx.save();
        ctx.translate(rep.x, rep.y);
        ctx.scale(rep.k, rep.k);
    }

    /**
     * Peint un objet quel qu'il soit, sur un contexte déjà placé (un objet en main, sur le canevas du trait en cours).
     * @param {Object} [rep] - le repère où le peindre ; par défaut le sien (une image en main donne le sien à ce qui la suit)
     */
    function peindreObjet(ctx, o, rep) {
        if (C.estImage(o)) { peindreImage(ctx, o); return; }
        if (C.estVideo(o)) { peindreMarge(ctx, o); peindreCadreDeVideo(ctx, o); return; }
        if (C.estSigne(o)) { window.TableauBlancSignes.peindre(ctx, o); return; }
        if (!estMontre(o)) return;
        rep = rep || C.repereDe(o, contenu.objets);
        if (!rep) return;
        var attache = rep !== C.REPERE_DU_TABLEAU;
        if (attache) entrerDansLeRepere(ctx, rep);
        if (C.estTrait(o)) peindreTrait(ctx, o, formeDe(o));
        else objets.peindre(ctx, o, attache ? rep.k : 1);
        if (attache) ctx.restore();
    }

    /* ----- le dessin d'une image (lot C) ----- */

    /** Le cadre gris d'une image qui n'est pas (encore) là ; `absente` : son fichier manque sur cet appareil. */
    function peindreCadre(ctx, o, absente) {
        var h = o.l * o.r;
        ctx.save();
        ctx.fillStyle = absente ? '#e3e6ea' : '#f1f3f5';
        ctx.fillRect(o.x, o.y, o.l, h);
        ctx.strokeStyle = '#9aa5b1';
        ctx.lineWidth = 1 / vue.z;
        ctx.strokeRect(o.x, o.y, o.l, h);
        if (absente) {
            // Le mot garde sa taille à l'écran, et rétrécit seulement pour tenir dans le cadre.
            var taille = 14 / vue.z;
            ctx.font = taille + 'px sans-serif';
            var large = ctx.measureText(MOT_IMAGE_ABSENTE).width;
            if (large > o.l * 0.9) { taille *= o.l * 0.9 / large; ctx.font = taille + 'px sans-serif'; }
            ctx.fillStyle = '#4a5560';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(MOT_IMAGE_ABSENTE, o.x + o.l / 2, o.y + h / 2);
        }
        ctx.restore();
    }

    /** Peint une image sur un contexte déjà placé. Pas encore décodée : un cadre, et elle sera repeinte dès qu'elle l'est. */
    function peindreImage(ctx, o) {
        var e = memoire.demander(o.img, o.l * vue.z * ratio, o.r);
        if (e.source) {
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(e.source, o.x, o.y, o.l, o.l * o.r);
        } else {
            peindreCadre(ctx, o, e.etat === 'absente');
        }
    }

    /* ----- le cadre d'une vidéo dont le fichier n'est pas là (lot C3) ----- */

    /** Le texte, raccourci par la fin pour tenir dans `large` ; la police du contexte est déjà choisie. */
    function raccourci(ctx, texte, large) {
        if (ctx.measureText(texte).width <= large) return texte;
        var n = texte.length;
        while (n > 1 && ctx.measureText(texte.slice(0, n) + '\u2026').width > large) n--;
        return texte.slice(0, n) + '\u2026';
    }

    /** La marge ouverte d'une vidéo (lot D-b) : un fond léger et un bord, pour qu'on sache ce qui y est lié. */
    function peindreMarge(ctx, o) {
        if (!C.margeOuverte(o)) return;
        var b = C.boiteDeLaMarge(o);
        ctx.save();
        ctx.fillStyle = 'rgba(120, 145, 165, 0.12)';
        ctx.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
        ctx.strokeStyle = '#8494a3';
        ctx.lineWidth = 1 / vue.z;
        ctx.strokeRect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
        ctx.restore();
    }

    /** Le cadre : le nom du fichier et le nombre de marqueurs, à la taille de l'écran. Rien quand la vidéo est ouverte. */
    function peindreCadreDeVideo(ctx, o) {
        if (videos && videos.aUnLecteur(o.id)) return;
        var figee = imageFigee(o.id);
        if (figee && figee.source) {
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(figee.source, o.x, o.y, o.l, o.l * o.r);
            return;
        }
        var h = o.l * o.r, taille = Math.min(14 / vue.z, h / 4);
        ctx.save();
        ctx.fillStyle = COULEUR_CADRE_VIDEO;
        ctx.fillRect(o.x, o.y, o.l, h);
        ctx.fillStyle = COULEUR_NOM_VIDEO;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '600 ' + taille + 'px sans-serif';
        var x = o.x + o.l / 2, y = o.y + Math.min(h / 4, 30 / vue.z);
        ctx.fillText(raccourci(ctx, o.nom, o.l * 0.9), x, y);
        ctx.font = taille + 'px sans-serif';
        ctx.fillText((figee && figee.mot) || window.TableauBlancVideo.MOTS.marqueurs(C.marqueursDe(contenu.objets, o.id).length), x, y + taille * 1.5);
        ctx.restore();
    }

    /* ----- la peinture ----- */

    function demander(quoi) {
        if (ferme) return;
        Object.keys(quoi).forEach(function (k) { if (quoi[k]) aPeindre[k] = true; });
        if (peintureDemandee) return;
        peintureDemandee = true;
        requestAnimationFrame(peindre);
    }

    function peindre() {
        peintureDemandee = false;
        if (ferme) return;
        if (aPeindre.fond) { aPeindre.fond = false; peindreFond(); }
        if (aPeindre.vue) {
            aPeindre.vue = false;
            if (!aPeindre.encre) {
                if (coutEncre < LOURD || !vuePeinte) aPeindre.encre = true;
                else glisserEncre();
            }
        }
        if (aPeindre.encre) { aPeindre.encre = false; peindreEncre(); }
        if (aPeindre.vif) { aPeindre.vif = false; peindreVif(); }
        if (videos) videos.placer();
        pointeurs.peindre();
    }

    function peindreFond() {
        effacerCanevas(ctxFond);
        if (fond === 'vierge') return;
        var z = vue.z;
        var pas = PAS_DU_MOTIF;
        while (pas * z < ECART_MIN_ECRAN) pas *= 2;
        ctxFond.setTransform(ratio, 0, 0, ratio, 0, 0);
        var x, y, ecran;
        var x0 = Math.floor(vue.x / pas) * pas, y0 = Math.floor(vue.y / pas) * pas;
        var x1 = vue.x + largeur / z, y1 = vue.y + hauteur / z;
        if (fond === 'pointille') {
            var rayon = borner(1.1 * Math.sqrt(z), 1, 2.2);
            ctxFond.fillStyle = COULEUR_MOTIF;
            ctxFond.beginPath();
            for (y = y0; y < y1; y += pas) {
                var ey = (y - vue.y) * z;
                for (x = x0; x < x1; x += pas) {
                    var ex = (x - vue.x) * z;
                    ctxFond.moveTo(ex + rayon, ey);
                    ctxFond.arc(ex, ey, rayon, 0, Math.PI * 2);
                }
            }
            ctxFond.fill();
            return;
        }
        ctxFond.strokeStyle = COULEUR_MOTIF;
        ctxFond.lineWidth = 1;
        ctxFond.beginPath();
        for (y = y0; y < y1; y += pas) {
            ecran = Math.round((y - vue.y) * z) + 0.5;
            ctxFond.moveTo(0, ecran);
            ctxFond.lineTo(largeur, ecran);
        }
        if (fond === 'quadrille') {
            for (x = x0; x < x1; x += pas) {
                ecran = Math.round((x - vue.x) * z) + 0.5;
                ctxFond.moveTo(ecran, 0);
                ctxFond.lineTo(ecran, hauteur);
            }
        }
        ctxFond.stroke();
    }

    /** Une image proche de la fenêtre : peinte, ou seulement gardée décodée quand elle est en main (peinte ailleurs). */
    function peindreImageProche(o, f, mx, my) {
        if (o.x + o.l < f.x0 - mx || o.x > f.x1 + mx || o.y + o.l * o.r < f.y0 - my || o.y > f.y1 + my) return;
        if (objets.estCache(o)) memoire.demander(o.img, o.l * vue.z * ratio, o.r);
        else peindreImage(ctxImages, o);
    }

    /** Un signe : peint avec les images, s'il croise la fenêtre et n'est pas en main. */
    function peindreSigneProche(o, f) {
        if (objets.estCache(o)) return;
        var b = window.TableauBlancSignes.boite(o);
        // Un faisceau déborde du cadre de son signe : on compte large avant d'écarter.
        var m = Math.max(b[2] - b[0], b[3] - b[1]) + 400 * (o.s > 0 ? o.s : 1);
        if (b[2] + m < f.x0 || b[0] - m > f.x1 || b[3] + m < f.y0 || b[1] - m > f.y1) return;
        window.TableauBlancSignes.peindre(ctxImages, o);
    }

    /** Vrai quand la boîte `b` (marge `m`), vue par le repère `rep`, est hors de la fenêtre `f`. */
    function horsDeLaFenetre(b, m, rep, f) {
        return rep.x + (b[2] + m) * rep.k < f.x0 || rep.x + (b[0] - m) * rep.k > f.x1 ||
            rep.y + (b[3] + m) * rep.k < f.y0 || rep.y + (b[1] - m) * rep.k > f.y1;
    }

    /** Un objet écrit (trait, forme, texte, tampon), dans son repère : celui du tableau, ou celui de son image. */
    function peindreEcrit(o, liste, f) {
        var rep = C.repereDe(o, liste);
        if (!rep) return;   // attaché à une image qui n'est plus là : gardé, pas dessiné
        var trait = C.estTrait(o);
        var b = trait ? C.boite(o) : C.boiteDe(o, objets.mesurer);
        if (horsDeLaFenetre(b, C.margeDe(o), rep, f)) return;
        var ctx = trait ? contexteDe(o) : ctxEncre;
        var attache = rep !== C.REPERE_DU_TABLEAU;
        if (attache) entrerDansLeRepere(ctx, rep);
        if (trait) peindreTrait(ctx, o, formeGardee(o));
        else objets.peindre(ctx, o, rep.k);
        if (attache) ctx.restore();
    }

    function peindreEncre() {
        var debut = performance.now();
        clearTimeout(minuterieGlisse);
        glissants.forEach(function (c) { c.style.transform = ''; });
        vuePeinte = { x: vue.x, y: vue.y, z: vue.z };
        effacerCanevas(ctxImages);
        effacerCanevas(ctxEncre);
        effacerCanevas(ctxSurligneur);
        poserTransformation(ctxImages);
        poserTransformation(ctxEncre);
        poserTransformation(ctxSurligneur);
        var x0 = vue.x, y0 = vue.y, x1 = vue.x + largeur / vue.z, y1 = vue.y + hauteur / vue.z;
        // Une image est tenue décodée un peu avant d'entrer dans la fenêtre ; plus loin, elle est libérée.
        var mx = MARGE_DES_IMAGES * largeur / vue.z, my = MARGE_DES_IMAGES * hauteur / vue.z;
        var fenetre = { x0: x0, y0: y0, x1: x1, y1: y1 };
        var liste = contenu.objets, cadres = [];
        memoire.debutDePeinture();
        for (var i = 0; i < liste.length; i++) {
            var o = liste[i];
            if (!C.estConnu(o)) continue;   // un type inconnu reste dans le contenu et n'est pas dessiné
            if (C.estImage(o)) peindreImageProche(o, fenetre, mx, my);
            else if (C.estVideo(o)) cadres.push(o);
            else if (C.estSigne(o)) peindreSigneProche(o, fenetre);
            else if (!ecritCache && !objets.estCache(o) && estMontre(o)) peindreEcrit(o, liste, fenetre);
        }
        cadres = cadres.filter(function (o) { return !objets.estCache(o); });   // une vidéo est au-dessus des images, et des marges
        cadres.forEach(function (o) { peindreMarge(ctxImages, o); });
        cadres.forEach(function (o) { peindreCadreDeVideo(ctxImages, o); });
        memoire.finDePeinture();
        coutEncre = performance.now() - debut;
    }

    /** Pendant un déplacement lourd : l'encre déjà peinte suit le doigt, et se redessine à l'arrêt. */
    function glisserEncre() {
        var t = 'translate(' + ((vuePeinte.x - vue.x) * vue.z) + 'px,' + ((vuePeinte.y - vue.y) * vue.z) + 'px) scale(' + (vue.z / vuePeinte.z) + ')';
        glissants.forEach(function (c) { c.style.transform = t; });
        clearTimeout(minuterieGlisse);
        minuterieGlisse = setTimeout(function () { demander({ encre: true }); }, REPOS_APRES_GLISSE);
    }

    /** Le trait en cours, seul sur son canevas : rien d'autre n'est redessiné pendant qu'on écrit. */
    function peindreVif() {
        effacerCanevas(ctxVif);
        if (!geste || geste.type !== 'trait') {
            // La forme glissée, les objets en main, le cadre de ce qui est pris (js/tableau-blanc-objets.js).
            canevasVif.style.opacity = '';
            poserTransformation(ctxVif);
            objets.peindreVif(ctxVif);
            if (geste && geste.type === 'gomme') peindreLaGomme();
            return;
        }
        if (geste.trait.p.length === 0) return;
        canevasVif.style.opacity = geste.trait.o === 'surligneur' ? String(OPACITE_SURLIGNEUR) : '';
        poserTransformation(ctxVif);
        if (geste.rep) entrerDansLeRepere(ctxVif, geste.rep);
        peindreTrait(ctxVif, geste.trait, formeDe(geste.trait));
        if (geste.rep) ctxVif.restore();
    }

    /**
     * Le cercle de la Gomme, tant qu'elle passe : au Pencil et au doigt il n'y a pas de curseur, et l'on ne voyait pas
     * ce qu'elle touchait (Grégoire, 28 déc.). Sa taille est celle qui efface : `rayon` px d'écran, à tout agrandissement.
     */
    function peindreLaGomme() {
        var d = geste.dernier;
        if (!d) return;
        var r = geste.rayon / vue.z;
        ctxVif.save();
        ctxVif.beginPath();
        ctxVif.arc(d.x, d.y, r, 0, Math.PI * 2);
        ctxVif.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctxVif.fill();
        ctxVif.lineWidth = 1.5 / vue.z;
        ctxVif.strokeStyle = 'rgba(60, 60, 60, 0.85)';
        ctxVif.stroke();
        ctxVif.restore();
    }

    /* ----- la vue ----- */

    function vueChangee() {
        demander({ fond: true, vue: true, vif: true });
        objets.surVue();
        if (options.surVue) options.surVue();
    }

    function zoomer(facteur, x, y) {
        if (x === undefined) { x = largeur / 2; y = hauteur / 2; }
        var z = borner(vue.z * facteur, ZOOM_MIN, ZOOM_MAX);
        var m = versTableau(x, y);
        vue.z = z;
        vue.x = m[0] - x / z;
        vue.y = m[1] - y / z;
        vueChangee();
    }

    function toutVoir() {
        var b = C.etendue(contenu.objets, objets.mesurer);
        if (!b) { vue.x = 0; vue.y = 0; vue.z = 1; vueChangee(); return; }
        var z = borner(Math.min(
            (largeur - 2 * MARGE_TOUT_VOIR) / Math.max(1, b[2] - b[0]),
            (hauteur - 2 * MARGE_TOUT_VOIR) / Math.max(1, b[3] - b[1]),
            1), ZOOM_MIN, ZOOM_MAX);
        vue.z = z;
        vue.x = (b[0] + b[2]) / 2 - largeur / z / 2;
        vue.y = (b[1] + b[3]) / 2 - hauteur / z / 2;
        vueChangee();
    }

    /* ----- les gestes ----- */

    function evenementsFondus(e) {
        var liste = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
        return liste.length ? liste : [e];
    }

    function capter(e) {
        try { scene.setPointerCapture(e.pointerId); } catch (x) { /* pointeur déjà levé */ }
    }

    function commencerDeplacement(e, x, y, source) {
        geste = { type: 'deplacement', source: source, id: e.pointerId, x: x, y: y, depart: { x: vue.x, y: vue.y, z: vue.z }, distance: 0 };
        scene.classList.add('tableau-en-deplacement');
        capter(e);
        e.preventDefault();
    }

    /**
     * Un doigt se pose. Rend true quand le geste est réglé ici (paume ignorée, pincement commencé, troisième doigt,
     * déplacement à un doigt) ; false quand ce doigt doit faire l'outil choisi (« Écrire au doigt » allumé).
     */
    function appuiDuDoigt(e, x, y) {
        if (geste && doigts.size === 0) { ignores.add(e.pointerId); return true; }   // le stylet ou la souris agit : la paume
        doigts.set(e.pointerId, { x: x, y: y });
        if (doigts.size === 2) { commencerPincement(e); return true; }
        if (doigts.size > 2) return true;
        if (!ecrireAuDoigt) { commencerDeplacement(e, x, y, 'touch'); return true; }
        return false;
    }

    function commencerPincement(e) {
        abandonnerGeste();   // le geste commencé à un doigt est défait sans trace
        var paire = Array.from(doigts);
        geste = { type: 'pincement', source: 'touch', id1: paire[0][0], id2: paire[1][0],
            depart: { x: vue.x, y: vue.y, z: vue.z }, a: { x: paire[0][1].x, y: paire[0][1].y }, b: { x: paire[1][1].x, y: paire[1][1].y } };
        capter(e);
        e.preventDefault();
    }

    /** Le premier contact du stylet : « Écrire au doigt » s'éteint, un doigt seul déplacera le tableau. */
    function noterLeStylet(source) {
        if (source !== 'pen' || styletVu) return;
        styletVu = true;
        ecrireAuDoigt = false;
        if (options.surStylet) options.surStylet();
    }

    /** Une paume posée AVANT le stylet : son geste est défait (un court déplacement revient à sa place), ses doigts ignorés. */
    function ecarterLaPaume() {
        if (!geste || geste.source !== 'touch') return;
        if (geste.type === 'deplacement' && geste.distance < 40) {
            vue.x = geste.depart.x; vue.y = geste.depart.y; vue.z = geste.depart.z;
            vueChangee();
        }
        abandonnerGeste();
        doigts.forEach(function (_, id) { ignores.add(id); });
        doigts.clear();
    }

    /** Le stylet ou la souris se pose. Rend true quand le geste est réglé ici ; false : l'outil choisi agit. */
    function appuiDuStyletOuDeLaSouris(e, x, y, source) {
        noterLeStylet(source);
        ecarterLaPaume();
        if (geste) return true;
        if (source === 'mouse' && e.button === 1) { commencerDeplacement(e, x, y, source); return true; }
        return e.button > 0;
    }

    /** Le geste d'un trait neuf. Un trait qui COMMENCE sur une image lui est attaché : ses points s'écrivent dans le repère de l'image. */
    function commencerTrait(outil, x, y, source, idPointeur) {
        var g = { type: 'trait', source: source, id: idPointeur, avecPression: source === 'pen', dernier: null, rep: null,
            trait: C.nouveauTrait({ id: idNeuf(), outil: outil.id, couleur: outils().getCouleurActive(), epaisseur: outils().getEpaisseurActive() }) };
        var depart = versTableau(x, y);
        var a = C.attacheAuPoint(contenu.objets, depart[0], depart[1]), image = a && a.support;
        if (image) {
            if (a.enMarge) g.trait.enMarge = true;
            g.trait.sur = image.id;
            g.trait.sl = image.l;
            g.rep = C.repereSur(image, image.l);
            var instant = instantDe(image);
            if (instant !== null) g.trait.t = instant;
        }
        return g;
    }

    /**
     * On va écrire au point (x, y). Sur une vidéo ouverte, ou dans sa marge : elle s'arrête. Sur une vidéo sans son fichier : rend faux,
     * on n'écrit pas (ce serait lié à aucun instant).
     */
    function pretAEcrire(x, y) {
        var m = versTableau(x, y);
        var a = C.attacheAuPoint(contenu.objets, m[0], m[1]), support = a && a.support;
        if (!videos || !support || !C.estVideo(support)) return true;
        if (!videos.estOuverte(support.id)) return false;
        videos.arreter(support.id);
        return true;
    }

    /** La luciole s'allume. Sur une vidéo qui joue, et qu'on peut modifier, son passage est gardé ; ailleurs, elle ne laisse rien. */
    function commencerPointeur(x, y, source, idPointeur) {
        var m = versTableau(x, y);
        var support = C.supportAuPoint(contenu.objets, m[0], m[1]);
        var garde = !!support && !!videos && videos.joue(support.id) && (!options.peutEcrire || options.peutEcrire());
        pointeurs.commencer({ id: idNeuf(), c: outils().getCouleurActive(), e: outils().getEpaisseurActive() }, garde ? support : null);
        return { type: 'pointeur', source: source, id: idPointeur };
    }

    /** Le contact passe : `e`, son événement, ou l'un de ceux que le navigateur a gardés pour `actuel`. */
    function pointer(e, actuel) {
        var p = positionDe(e), m = versTableau(p[0], p[1]);
        pointeurs.passer(m[0], m[1], p[0], p[1], actuel.timeStamp - e.timeStamp);
        demander({});
    }

    /** L'outil Position, un trimestre clos, une vidéo sans son fichier (c'est alors dit) : le geste déplace le tableau. */
    function neFaitQueDeplacer(outil, x, y) {
        var agit = window.TableauBlancObjets.prend(outil) || OUTILS_QUI_ECRIVENT.indexOf(outil.id) !== -1;
        if (!agit || (options.peutEcrire && !options.peutEcrire())) return true;
        if (outil.id === 'selection' || pretAEcrire(x, y)) return false;
        if (options.surVideoAbsente) options.surVideoAbsente();
        return true;
    }

    function surAppui(e) {
        if (ferme || objets.estLaZoneDeSaisie(e.target)) return;
        objets.validerTexte();   // l'appui est retenu (preventDefault) : la zone de saisie ne perdrait pas le curseur seule
        cadreScene = scene.getBoundingClientRect();
        var pos = positionDe(e), x = pos[0], y = pos[1];
        var source = e.pointerType;
        if (source === 'touch' ? appuiDuDoigt(e, x, y) : appuiDuStyletOuDeLaSouris(e, x, y, source)) return;

        var outil = outils().getOutilActif();
        if (outil.id === 'pointeur') {   // il montre, il n'écrit pas : ni vidéo arrêtée, ni écriture remontrée
            e.preventDefault();
            capter(e);
            objets.deselectionner();
            geste = commencerPointeur(x, y, source, e.pointerId);
            pointer(e, e);
            return;
        }
        // Lot E2-d : un contour à points se trace quel que soit l'outil de la barre.
        var contourTrace = objets.traceUnContour();
        var pourLesObjets = contourTrace || window.TableauBlancObjets.prend(outil);
        if (!contourTrace && neFaitQueDeplacer(outil, x, y)) {
            commencerDeplacement(e, x, y, source);
            return;
        }
        e.preventDefault();
        capter(e);
        // Un déplacement lourd a pu laisser l'encre glissée : elle reprend sa place avant qu'on agisse dessus.
        if (canevasEncre.style.transform) peindreEncre();
        // Écrire remontre ce qui est écrit ; la Sélection, elle, prend et déplace les images sans rien remontrer.
        if (ecritCache && outil.id !== 'selection') cacherEcrit(false);
        if (pourLesObjets) {
            geste = objets.commencer(outil, x, y, source);
            geste.id = e.pointerId;
            return;
        }
        objets.deselectionner();
        if (outil.id === 'gomme') {
            geste = { type: 'gomme', source: source, id: e.pointerId, rayon: outil.rayon || 12, origine: contenu.objets.slice(), retires: [], dernier: null };
            gommer(x, y);
            return;
        }
        geste = commencerTrait(outil, x, y, source, e.pointerId);
        ajouterPoint(x, y, e.pressure);
    }

    function idNeuf() {
        return 'o' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    }

    function ajouterPoint(x, y, pression) {
        var d = geste.dernier;
        if (d && Math.hypot(x - d[0], y - d[1]) < 0.7) return;   // moins d'un pixel d'écran : le capteur qui tremble
        geste.dernier = [x, y];
        var m = versTableau(x, y);
        var r = geste.rep;
        if (r) { m[0] -= r.x; m[1] -= r.y; }   // l'unité du repère vaut une unité du tableau au moment d'écrire
        if (C.ajouterPoint(geste.trait, m[0], m[1], geste.avecPression ? pression : 0)) demander({ vif: true });
    }

    /** Ce que la gomme peut toucher d'un objet : un trait qui se voit, une luciole allumée ; sinon rien. */
    function pointsAGommer(o) {
        if (C.estPointeur(o)) return pointeurs.pointsMontres(o);
        return C.estTrait(o) && estMontre(o) ? C.pointsPourAnnoter(o) : [];
    }

    /** La gomme passe du dernier point à celui-ci : chaque trait touché part entier, tout de suite. */
    function gommer(x, y) {
        var m = versTableau(x, y);
        var b = { x: m[0], y: m[1] };
        var a = geste.dernier || b;
        geste.dernier = b;
        demander({ vif: true });   // le cercle de la Gomme suit le contact
        var rayon = geste.rayon / vue.z;
        var touches = [];
        var liste = contenu.objets;
        liste.forEach(function (o) {
            var points = pointsAGommer(o);
            if (!points.length) return;
            var rep = C.repereDe(o, liste);
            if (!rep) return;
            var da = a, db_ = b, r = rayon;
            if (rep !== C.REPERE_DU_TABLEAU) {
                // Un trait attaché à une image : la gomme passe dans le repère de l'image.
                da = { x: (a.x - rep.x) / rep.k, y: (a.y - rep.y) / rep.k };
                db_ = { x: (b.x - rep.x) / rep.k, y: (b.y - rep.y) / rep.k };
                r = rayon / rep.k;
            }
            // Le diamètre d'une luciole est à l'écran ; l'épaisseur d'un trait, dans son repère.
            var demi = C.estPointeur(o) ? o.e / 2 / vue.z / rep.k : o.e / 2;
            if (outils().traitToucheParLaGomme({ points: points }, da, db_, 1, 1, r + demi)) touches.push(o);
        });
        if (touches.length === 0) return;
        C.retirer(contenu.objets, touches);
        touches.forEach(function (o) { geste.retires.push(o); });
        demander({ encre: true });
    }

    function surMouvement(e) {
        if (ferme || ignores.has(e.pointerId)) return;
        var pos = positionDe(e), x = pos[0], y = pos[1];
        var doigt = doigts.get(e.pointerId);
        if (doigt) { doigt.x = x; doigt.y = y; }
        if (!geste) {
            if (e.pointerType !== 'touch') objets.survol(x, y);
            return;
        }
        if (geste.type === 'pincement') {
            var a = doigts.get(geste.id1), b = doigts.get(geste.id2);
            if (a && b) pincer(a, b);
            return;
        }
        if (geste.id !== e.pointerId) return;
        if (geste.type === 'trait') {
            evenementsFondus(e).forEach(function (c) { var p = positionDe(c); ajouterPoint(p[0], p[1], c.pressure); });
        } else if (geste.type === 'pointeur') {
            evenementsFondus(e).forEach(function (c) { pointer(c, e); });
        } else if (geste.type === 'gomme') {
            evenementsFondus(e).forEach(function (c) { var p = positionDe(c); gommer(p[0], p[1]); });
        } else if (geste.type === 'objets') {
            objets.mouvement(geste, x, y);
        } else if (geste.type === 'deplacement') {
            geste.distance = Math.max(geste.distance, Math.hypot(x - geste.x, y - geste.y));
            vue.x = geste.depart.x - (x - geste.x) / vue.z;
            vue.y = geste.depart.y - (y - geste.y) / vue.z;
            vueChangee();
        }
    }

    function pincer(a, b) {
        var p = geste;
        var mx0 = (p.a.x + p.b.x) / 2, my0 = (p.a.y + p.b.y) / 2;
        var d0 = Math.hypot(p.a.x - p.b.x, p.a.y - p.b.y) || 1;
        var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        var d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        var z = borner(p.depart.z * d / d0, ZOOM_MIN, ZOOM_MAX);
        vue.z = z;
        vue.x = p.depart.x + mx0 / p.depart.z - mx / z;
        vue.y = p.depart.y + my0 / p.depart.z - my / z;
        vueChangee();
    }

    function surLevee(e) {
        if (ignores.delete(e.pointerId)) return;
        doigts.delete(e.pointerId);
        if (!geste) return;
        if (geste.type === 'pincement') {
            if (e.pointerId === geste.id1 || e.pointerId === geste.id2) {
                geste = null;
                doigts.forEach(function (_, id) { ignores.add(id); });   // le doigt resté ne commence rien
                doigts.clear();
            }
            return;
        }
        if (geste.id !== e.pointerId) return;
        if (e.type === 'pointercancel' && geste.source === 'touch') { abandonnerGeste(); return; }
        terminerGeste();
    }

    /** Clôt le geste en cours et GARDE ce qu'il a fait : le trait est posé, le passage de la gomme devient annulable. */
    function terminerGeste() {
        var g = geste;
        geste = null;
        scene.classList.remove('tableau-en-deplacement');
        if (!g) { objets.validerTexte(); return; }   // un texte en cours de saisie est gardé (Annuler, enregistrer, page cachée)
        if (g.type === 'trait') {
            effacerCanevas(ctxVif);
            if (g.trait.p.length === 0) return;
            contenu.objets.push(g.trait);
            historique.noter({ type: 'ajout', objets: [g.trait] });
            // Le trait rejoint l'encre sans que le reste soit redessiné.
            if (canevasEncre.style.transform || !vuePeinte) demander({ encre: true });
            else {
                var ctx = contexteDe(g.trait);
                poserTransformation(ctx);
                if (g.rep) entrerDansLeRepere(ctx, g.rep);
                peindreTrait(ctx, g.trait, formeGardee(g.trait));
                if (g.rep) ctx.restore();
            }
            modifie();
        } else if (g.type === 'pointeur') {
            var trace = pointeurs.terminer();
            if (!trace) return;
            historique.noter(C.ajouter(contenu.objets, [trace]));
            modifie();
        } else if (g.type === 'gomme') {
            demander({ vif: true });   // le cercle part avec le contact
            if (g.retires.length === 0) return;
            historique.noter({ type: 'retrait', rangs: g.retires.map(function (o) { return { rang: g.origine.indexOf(o), objet: o }; }) });
            modifie();
        } else if (g.type === 'objets') {
            objets.terminer(g);
        }
    }

    /** Défait le geste en cours sans rien garder (un deuxième doigt est arrivé, le contact a été annulé). */
    function abandonnerGeste() {
        var g = geste;
        geste = null;
        scene.classList.remove('tableau-en-deplacement');
        if (!g) return;
        if (g.type === 'trait') effacerCanevas(ctxVif);
        else if (g.type === 'pointeur') { pointeurs.abandonner(); demander({}); }
        else if (g.type === 'objets') objets.abandonner();
        else if (g.type === 'gomme') demander({ vif: true });
        if (g.type === 'gomme' && g.retires.length > 0) {
            contenu.objets.length = 0;
            g.origine.forEach(function (o) { contenu.objets.push(o); });
            demander({ encre: true });
        }
    }

    function surMolette(e) {
        if (ferme) return;
        e.preventDefault();
        cadreScene = scene.getBoundingClientRect();
        var unite = e.deltaMode === 1 ? 16 : (e.deltaMode === 2 ? hauteur : 1);
        if (e.ctrlKey || e.metaKey) {
            var pos = positionDe(e);
            zoomer(Math.exp(-borner(e.deltaY * unite, -60, 60) * 0.01), pos[0], pos[1]);
        } else {
            vue.x += e.deltaX * unite / vue.z;
            vue.y += e.deltaY * unite / vue.z;
            vueChangee();
        }
    }

    // Safari sur Mac : le pincement du pavé tactile arrive par ces événements. Sur l'iPad, les deux doigts sont déjà
    // suivis plus haut ; les annuler ici empêche Safari d'agrandir la page entière.
    var echelleDuGeste = 1;
    function surGesteDebut(e) { e.preventDefault(); echelleDuGeste = 1; }
    function surGesteChange(e) {
        e.preventDefault();
        if (doigts.size || geste || ferme) return;
        cadreScene = scene.getBoundingClientRect();
        zoomer(e.scale / echelleDuGeste, e.clientX - cadreScene.left, e.clientY - cadreScene.top);
        echelleDuGeste = e.scale;
    }
    function surGesteFin(e) { e.preventDefault(); }
    // Ni défilement de la page, ni retour arrière de Safari. SAUF dans la zone de saisie d'un texte : un toucher annulé n'y
    // place pas le curseur, n'y prend pas un mot et n'ouvre pas « Copier, Coller » (essai iPad de Grégoire, 28 déc.).
    function surToucher(e) { if (!objets.estLaZoneDeSaisie(e.target)) e.preventDefault(); }
    function surMenuContextuel(e) { if (!objets.estLaZoneDeSaisie(e.target)) e.preventDefault(); }

    /** Le clavier ne va au tableau que s'il est à l'écran, qu'on n'écrit pas dans un champ et qu'aucune fenêtre n'est ouverte. */
    function clavierPourLeTableau(e) {
        if (ferme || !scene.isConnected || scene.offsetParent === null) return false;
        if (e.target && e.target.matches && e.target.matches('input, select, textarea, [contenteditable]')) return false;
        return !document.querySelector('.modal-overlay.actif, .ui-dialogue-overlay');
    }

    /** Ctrl ou Cmd + Z, Maj + Z, Y. Rend true si la touche était l'une d'elles. */
    function toucheDHistorique(e, touche) {
        if (touche !== 'z' && touche !== 'y') return false;
        e.preventDefault();
        if (touche === 'z' && !e.shiftKey) annuler(); else retablir();
        return true;
    }

    /** Suppr ou Retour arrière retire ce qui est pris ; Échap le lâche. Rend true si la touche a servi. */
    function toucheDeSelection(e, touche) {
        if (objets.selection().length === 0) return false;
        if (touche === 'delete' || touche === 'backspace') { e.preventDefault(); supprimerSelection(); return true; }
        if (touche === 'escape') { e.preventDefault(); objets.deselectionner(); return true; }
        return false;
    }

    function surTouche(e) {
        if (!clavierPourLeTableau(e)) return;
        var commande = e.ctrlKey || e.metaKey;
        var touche = String(e.key || '').toLowerCase();
        if (commande) { toucheDHistorique(e, touche); return; }
        if (touche === 'escape' && objets.abandonnerPolygone()) { e.preventDefault(); return; }
        if (toucheDeSelection(e, touche)) return;
        // Les raccourcis d'Annoter.
        if (e.altKey || touche.length !== 1 || !outils().obtenirItemParTouche) return;
        var item = outils().obtenirItemParTouche(e.key);
        if (item && outils().activerItemParId(item)) e.preventDefault();
    }

    scene.addEventListener('pointerdown', surAppui);
    window.addEventListener('pointermove', surMouvement);
    window.addEventListener('pointerup', surLevee);
    window.addEventListener('pointercancel', surLevee);
    scene.addEventListener('wheel', surMolette, { passive: false });
    scene.addEventListener('gesturestart', surGesteDebut);
    scene.addEventListener('gesturechange', surGesteChange);
    scene.addEventListener('gestureend', surGesteFin);
    scene.addEventListener('touchstart', surToucher, { passive: false });
    scene.addEventListener('contextmenu', surMenuContextuel);
    document.addEventListener('keydown', surTouche);

    /* ----- les gestes de la barre ----- */

    function modifie() {
        pointeurs.accorder();
        if (videos) videos.accorder();
        if (options.surModification) options.surModification();
    }

    function annuler() {
        terminerGeste();
        if (objets.retirerSommet()) return true;   // un polygone se trace : son dernier sommet part, pas l'objet d'avant
        objets.finirGlisse();
        if (!historique.annuler(contenu.objets)) return false;
        objets.purger();
        demander({ encre: true, vif: true });
        modifie();
        return true;
    }

    function retablir() {
        terminerGeste();
        objets.finirGlisse();
        if (!historique.retablir(contenu.objets)) return false;
        objets.purger();
        demander({ encre: true, vif: true });
        modifie();
        return true;
    }

    /** « Effacer le tableau » : tout part ; Annuler le remet. Rend faux si le tableau était déjà vide. */
    function toutEffacer() {
        terminerGeste();
        objets.abandonnerPolygone();
        var g = C.toutEffacer(contenu.objets);
        if (!g) return false;
        historique.noter(g);
        objets.purger();
        demander({ encre: true, vif: true });
        modifie();
        return true;
    }

    function supprimerSelection() {
        terminerGeste();
        return (!options.peutEcrire || options.peutEcrire()) && objets.supprimerSelection();
    }

    function dupliquerSelection() {
        terminerGeste();
        return (!options.peutEcrire || options.peutEcrire()) && objets.dupliquerSelection();
    }

    /* ----- les images (lot C) ----- */

    /** « Mettre devant » (vrai) ou « Mettre derrière » les images, les vidéos et les signes pris. Rend faux si rien ne change. */
    function ordonnerSelection(devant) {
        terminerGeste();
        if (options.peutEcrire && !options.peutEcrire()) return false;
        var g = C.reordonner(contenu.objets, objets.selection().filter(C.estMateriel), devant === true);
        if (!g) return false;
        historique.noter(g);
        demander({ encre: true, vif: true });
        modifie();
        return true;
    }

    /* ----- les signes (lot E1) ----- */

    /** « Déverrouiller » le schéma pris, ou « Verrouiller » ceux qu'on en a libérés. Rend faux si rien ne change. */
    function verrouillerSelection(oui) {
        terminerGeste();
        if (options.peutEcrire && !options.peutEcrire()) return false;
        return oui ? objets.verrouiller() : objets.deverrouiller();
    }

    /** L'atelier (lot E2-a) : « Grouper » ce qui est pris en un signe (rendu, ou null), « Dégrouper » le signe pris. */
    function grouperSelection(reglages) {
        terminerGeste();
        if (options.peutEcrire && !options.peutEcrire()) return null;
        return objets.grouper(reglages);
    }
    function degrouperSelection() {
        terminerGeste();
        if (options.peutEcrire && !options.peutEcrire()) return false;
        return objets.degrouper();
    }

    /** Lot E2-b : « Retourner » les signes pris, « Décrocher » ce qui est pris, donner une poignée au signe pris (atelier). */
    function changerLesSignes(geste, valeur) {
        terminerGeste();
        if (options.peutEcrire && !options.peutEcrire()) return false;
        return objets[geste](valeur);
    }

    /**
     * Pose des signes au centre de ce qui est affiché, tous pris. UN geste : Annuler les retire tous.
     * @param {Array} signes - des objets `k: 'signe'` ; chacun reçoit des ids neufs, pièces comprises
     * @returns {Array} les objets posés
     */
    function poserSignes(signes) {
        terminerGeste();
        if (!signes || !signes.length || (options.peutEcrire && !options.peutEcrire())) return [];
        var S = window.TableauBlancSignes;
        var cx = vue.x + largeur / vue.z / 2, cy = vue.y + hauteur / vue.z / 2;
        var poses = signes.filter(C.estSigne).map(function (o, i) {
            var c = S.avecIdsNeufs(o, idNeuf), m = S.centre(c);
            c.x = Math.round((c.x + cx - m[0] + i * DECALAGE_DE_POSE) * 10) / 10;
            c.y = Math.round((c.y + cy - m[1] + i * DECALAGE_DE_POSE) * 10) / 10;
            return c;
        });
        return poserSupports(poses);
    }

    /** Montre ou cache ce qui est écrit (traits, textes, formes, tampons) ; les images, les vidéos et les signes restent. */
    function cacherEcrit(oui) {
        oui = oui === true;
        if (ecritCache === oui) return;
        terminerGeste();
        ecritCache = oui;
        objets.abandonnerPolygone();
        if (oui) objets.garderLesImages();   // ce qui est caché ne reste pas pris
        demander({ encre: true, vif: true });
        if (options.surEcritCache) options.surEcritCache();
    }

    /**
     * La place d'un support neuf de `large` × `haut` pixels : au centre de ce qui est affiché, à sa taille sans dépasser
     * une part de la fenêtre. Tant qu'un support a déjà ce centre, on décale (posés l'un sur l'autre, ils se cacheraient).
     * @param {Array} neufs - ce qui se pose dans le même geste
     */
    function placeDePose(large, haut, neufs) {
        var r = haut / large;
        var l = Math.min(large, PART_DE_LA_FENETRE * largeur / vue.z, PART_DE_LA_FENETRE * hauteur / vue.z / r);
        l = Math.max(24, Math.round(l * 10) / 10);
        var cx = vue.x + largeur / vue.z / 2, cy = vue.y + hauteur / vue.z / 2;
        var occupe = function (o) { return C.estSupport(o) && Math.abs(o.x + o.l / 2 - cx) < 1 && Math.abs(o.y + o.l * o.r / 2 - cy) < 1; };
        while (contenu.objets.some(occupe) || neufs.some(occupe)) { cx += DECALAGE_DE_POSE; cy += DECALAGE_DE_POSE; }
        return { x: Math.round((cx - l / 2) * 10) / 10, y: Math.round((cy - l * r / 2) * 10) / 10, l: l, r: Math.round(r * 10000) / 10000 };
    }

    /** Pose des supports neufs, tous pris. UN geste : Annuler les retire tous. */
    function poserSupports(poses) {
        var g = C.ajouter(contenu.objets, poses);
        if (!g) return [];
        historique.noter(g);
        objets.prendre(poses);
        demander({ encre: true, vif: true });
        modifie();
        return poses;
    }

    /**
     * Pose des images déjà rangées au magasin : au centre de ce qui est affiché, chacune légèrement décalée de la
     * précédente, toutes prises. UN geste : Annuler les retire toutes.
     * @param {Array<{img: string, largeur: number, hauteur: number}>} images - l'id du fichier, sa taille en pixels
     * @returns {Array} les objets posés
     */
    function poserImages(images) {
        terminerGeste();
        if (!images || !images.length || (options.peutEcrire && !options.peutEcrire())) return [];
        var posees = [];
        images.forEach(function (i) {
            if (!i || !i.img || !(i.largeur > 0) || !(i.hauteur > 0)) return;
            posees.push(Object.assign({ id: idNeuf(), k: 'image', img: String(i.img) }, placeDePose(i.largeur, i.hauteur, posees)));
        });
        posees.forEach(function (o) { memoire.oublier(o.img); });   // un fichier noté absent avant d'être rangé est relu
        return poserSupports(posees);
    }

    /* ----- les vidéos (lot C3) ----- */

    /**
     * Pose une vidéo de l'appareil, comme une image. Le fichier est retenu le temps de la page, jamais rangé.
     * @param {File} fichier
     * @param {{nom: string, taille: number, duree: number, largeur: number, hauteur: number}} mesures - `TableauBlancVideo.sonder`
     * @returns {Array} l'objet posé, seul ; vide si on ne peut pas écrire
     */
    function poserVideo(fichier, mesures) {
        terminerGeste();
        if (!videos || (options.peutEcrire && !options.peutEcrire())) return [];
        window.TableauBlancVideo.retenir(fichier);
        return poserSupports([Object.assign({ id: idNeuf(), k: 'video', nom: mesures.nom, taille: mesures.taille, duree: mesures.duree }, placeDePose(mesures.largeur, mesures.hauteur, []))]);
    }

    /**
     * Rend son fichier à une vidéo. Le même : rien ne change sur le tableau. Un autre, que la personne a accepté : ses
     * nom, poids, durée et proportions remplacent les anciens, sur cette vidéo et ses copies, d'un geste que l'on peut
     * annuler ; au trimestre clos, il s'ouvre sans rien écrire.
     */
    function ouvrirVideo(id, fichier, mesures) {
        terminerGeste();
        var o = C.supportDe(contenu.objets, id);
        if (!videos || !o || !C.estVideo(o)) return;
        window.TableauBlancVideo.retenir(fichier);
        if (o.nom === mesures.nom && o.taille === mesures.taille) videos.accorder();
        else if (options.peutEcrire && !options.peutEcrire()) videos.forcer(id, fichier);
        else {
            var champs = { nom: mesures.nom, taille: mesures.taille, duree: mesures.duree, r: Math.round(mesures.hauteur / mesures.largeur * 10000) / 10000 };
            historique.noter(C.echanger(contenu.objets, contenu.objets
                .filter(function (v) { return C.estVideo(v) && v.nom === o.nom && v.taille === o.taille; })
                .map(function (v) { return { avant: v, apres: Object.assign({}, v, champs) }; })));
            objets.purger();
            modifie();
        }
        demander({ encre: true, vif: true });
    }

    /**
     * Ouvre ou ferme la marge d'une vidéo (lot D-b) : un geste, qu'Annuler défait. Au trimestre clos, la marge s'ouvre
     * pour lire ce qui y est, et rien ne s'écrit : l'objet change sur place, sans prévenir personne d'une modification.
     */
    function basculerLaMarge(id) {
        terminerGeste();
        var o = C.supportDe(contenu.objets, id);
        if (!o || !C.estVideo(o)) return;
        if (options.enLectureSeule && options.enLectureSeule()) {
            o.marge = !C.margeOuverte(o);
            objets.purger();
            videos.accorder();
        } else {
            var apres = Object.assign({}, o, { marge: !C.margeOuverte(o) });
            historique.noter(C.echanger(contenu.objets, [{ avant: o, apres: apres }]));
            objets.prendre(objets.selection().map(function (s) { return s === o ? apres : s; }));
            objets.purger();
            modifie();
        }
        demander({ encre: true, vif: true });
        amenerLaMarge(C.supportDe(contenu.objets, id));
    }

    /** Une marge qui vient de s'ouvrir hors de la fenêtre y vient : on glisse ; trop large avec sa vidéo, on recule. */
    function amenerLaMarge(o) {
        if (!C.margeOuverte(o)) return;
        var bord = MARGE_TOUT_VOIR / 2, droite = C.boiteDeLaMarge(o)[2], large = droite - o.x;
        if ((droite - vue.x) * vue.z <= largeur) return;
        var z = borner(Math.min(vue.z, (largeur - 2 * bord) / large), ZOOM_MIN, ZOOM_MAX);
        // Le haut de la vidéo garde sa place à l'écran.
        vue.y = o.y - (o.y - vue.y) * vue.z / z;
        vue.z = z;
        vue.x = droite + bord / z - largeur / z;
        vueChangee();
    }

    /**
     * Ouvre un contenu (déjà rendu sûr par `TableauBlancContenu.normaliser`). L'historique repart de zéro.
     * @param {Object} nouveau - `{ version, objets }`
     * @param {{fond?: string, vue?: {x: number, y: number, z: number}}} [reglages]
     */
    function ouvrir(nouveau, reglages) {
        abandonnerGeste();
        objets.validerTexte();
        objets.abandonnerPolygone();
        objets.deselectionner();
        contenu = nouveau;
        ecritCache = false;   // un tableau rouvert montre toujours ce qui est écrit
        historique = C.creerHistorique();
        fond = C.fondConnu(reglages && reglages.fond);
        var v = reglages && reglages.vue;
        vue = v && isFinite(v.x) && isFinite(v.y) && v.z > 0 ? { x: +v.x, y: +v.y, z: borner(+v.z, options.zoomMin || ZOOM_MIN, ZOOM_MAX) } : { x: 0, y: 0, z: 1 };
        vuePeinte = null;
        coutEncre = 0;
        tailler();
        pointeurs.accorder();
        if (videos) videos.accorder();
        demander({ fond: true, encre: true, vif: true });
        attendreLaPolice();
    }

    /** Les textes des signes s'écrivent en Luciole : si la police arrive après la première peinture, on repeint. */
    function attendreLaPolice() {
        if (!contenu.objets.some(C.estSigne) || !document.fonts || !document.fonts.load) return;
        var police = '700 16px ' + window.TableauBlancSignes.POLICE;
        if (document.fonts.check && document.fonts.check(police)) return;
        Promise.all([document.fonts.load(police), document.fonts.load('400 16px ' + window.TableauBlancSignes.POLICE)])
            .then(function () { demander({ encre: true, vif: true }); }, function () { /* sans la police : celle de repli */ });
    }

    function fermer() {
        abandonnerGeste();
        objets.fermer();
        ferme = true;
        plusDImages();
        pointeurs.fermer();
        if (videos) videos.fermer();
        memoire.fermer();
        clearTimeout(minuterieGlisse);
        if (observateur) observateur.disconnect();
        scene.removeEventListener('pointerdown', surAppui);
        window.removeEventListener('pointermove', surMouvement);
        window.removeEventListener('pointerup', surLevee);
        window.removeEventListener('pointercancel', surLevee);
        scene.removeEventListener('wheel', surMolette);
        scene.removeEventListener('gesturestart', surGesteDebut);
        scene.removeEventListener('gesturechange', surGesteChange);
        scene.removeEventListener('gestureend', surGesteFin);
        scene.removeEventListener('touchstart', surToucher);
        scene.removeEventListener('contextmenu', surMenuContextuel);
        document.removeEventListener('keydown', surTouche);
        canevas.forEach(function (c) { c.width = c.height = 0; c.remove(); });   // Safari rend la mémoire d'un canevas vidé
        scene.classList.remove('tableau-scene', 'tableau-en-deplacement');
    }

    return {
        ouvrir: ouvrir,
        fermer: fermer,
        contenu: function () { return contenu; },
        fond: function () { return fond; },
        definirFond: function (f) { fond = C.fondConnu(f); demander({ fond: true }); },
        vue: function () { return { x: vue.x, y: vue.y, z: vue.z }; },
        zoomer: function (facteur) { zoomer(facteur); },
        zoomCent: function () { zoomer(1 / vue.z); },
        toutVoir: toutVoir,
        /** Ce que la fenêtre montre du tableau : `{ x, y, z, largeur, hauteur }`, la taille en px d'écran (lot D). */
        fenetre: function () { return { x: vue.x, y: vue.y, z: vue.z, largeur: largeur, hauteur: hauteur }; },
        /** L'étendue de ce qui SE VOIT (caché, ou écrit à un autre instant d'une vidéo : non compté), ou null (lot D). */
        etendueVisible: function () {
            return C.etendue(contenu.objets.filter(function (o) { return C.estMateriel(o) || (!ecritCache && C.estEcrit(o) && estMontre(o)); }), objets.mesurer);
        },
        /** L'étendue d'une liste d'objets, les textes mesurés comme ils sont dessinés (lot D). */
        etendueDe: function (liste) { return C.etendue(liste, objets.mesurer); },
        annuler: annuler,
        retablir: retablir,
        toutEffacer: toutEffacer,
        selection: function () { return objets.selection(); },
        supprimerSelection: supprimerSelection,
        dupliquerSelection: dupliquerSelection,
        ordonnerSelection: ordonnerSelection,
        peutDeverrouiller: function () { return objets.peutDeverrouiller(); },
        peutVerrouiller: function () { return objets.peutVerrouiller(); },
        verrouillerSelection: verrouillerSelection,
        poserSignes: poserSignes,
        grouperSelection: grouperSelection,
        degrouperSelection: degrouperSelection,
        peutGrouper: function () { return objets.peutGrouper(); },
        peutDegrouper: function () { return objets.peutDegrouper(); },
        /** Lot E2-c, les étapes. Dans l'atelier : en ajouter, en retirer, passer de l'une à l'autre, cacher ou remontrer un signe. */
        etapes: function () { return objets.etatDesEtapes(); },
        ajouterEtape: function () { return changerLesSignes('ajouterEtape'); },
        retirerEtape: function () { return changerLesSignes('retirerEtape'); },
        changerDEtape: function (pas) { return changerLesSignes('changerDEtape', pas); },
        cacherALEtape: function () { return changerLesSignes('cacherALEtape'); },
        remontrerALEtape: function (id) { return changerLesSignes('remontrerALEtape', id); },
        /** Sur un tableau : le schéma à étapes passe à la précédente (-1) ou à la suivante (1). */
        jouerLeSchema: function (pas) { return changerLesSignes('jouerLeSchema', pas); },
        peutRetourner: function () { return objets.peutRetourner(); },
        retournerSelection: function () { return changerLesSignes('retourner'); },
        peutDecrocher: function () { return objets.peutDecrocher(); },
        decrocherSelection: function () { return changerLesSignes('decrocher'); },
        poigneeDuSignePris: function () { return objets.poigneeDuSignePris(); },
        donnerPoignee: function (sorte) { return changerLesSignes('donnerPoignee', sorte); },
        /** Lot E2-d, le contour à points : le tracer, le finir, retoucher ses points. */
        contour: function () { return objets.etatDuContour(); },
        tracerUnContour: function () { return changerLesSignes('tracerUnContour'); },
        finirLeContour: function (ferme) { return changerLesSignes('finirLeContour', ferme); },
        abandonnerLeContour: function () { terminerGeste(); return objets.abandonnerPolygone(); },
        retoucherLeContour: function (oui) { return changerLesSignes('retoucherLeContour', oui); },
        changerLeContour: function (quoi) { return changerLesSignes('changerLeContour', quoi); },
        /** Lot E2-d : le signe pris seul, réécrit (le texte d'une pièce). */
        remplacerLeSignePris: function (signe) { return changerLesSignes('remplacerLeSignePris', signe); },
        gesteEnMain: function () { return objets.enMain(); },
        poserImages: poserImages,
        poserVideo: poserVideo,
        ouvrirVideo: ouvrirVideo,
        videos: function () { return videos ? videos.etat() : []; },   // pour les bancs, et l'exportation
        /** Lot D : l'élément et le fichier de la vidéo d'`id` donné ; null tant qu'elle n'est pas ouverte. */
        lecteurDe: function (id) { return videos ? videos.lecteurDe(id) : null; },
        arreterLesVideos: function () { terminerGeste(); if (videos) videos.toutArreter(); },
        cacherEcrit: cacherEcrit,
        ecritEstCache: function () { return ecritCache; },
        saisieEnCours: function () { return objets.saisieEnCours(); },
        validerTexte: function () { objets.validerTexte(); },
        peutAnnuler: function () { return objets.traceUnPolygone() || historique.peutAnnuler(); },
        peutRetablir: function () { return historique.peutRetablir(); },
        gesteEnCours: function () { return !!geste || objets.saisieEnCours(); },
        terminerGeste: terminerGeste,
        ecritAuDoigt: function () { return ecrireAuDoigt; },
        definirEcrireAuDoigt: function (oui) { ecrireAuDoigt = oui === true; },
        retailler: tailler,
        // Lot C2 : les couches peintes, pour en tirer la petite vue d'un modèle (js/tableau-blanc-bibliotheque.js).
        couches: function () {
            return { fond: canevasFond, images: canevasImages, surligneur: canevasSurligneur, encre: canevasEncre, opaciteSurligneur: OPACITE_SURLIGNEUR };
        },
        // Pour les bancs et les mesures : force la peinture en attente et rend ce qu'elle a coûté.
        mesurer: function () {
            aPeindre.encre = true;
            aPeindre.fond = true;
            var debut = performance.now();
            peindre();
            return { objets: contenu.objets.length, redessinMs: performance.now() - debut, encreMs: coutEncre, largeur: largeur, hauteur: hauteur, ratio: ratio, glisse: coutEncre >= LOURD, images: memoire.etat() };
        }
    };
}

window.TableauBlancMoteur = {
    creer: creer,
    ZOOM_MIN: ZOOM_MIN,
    ZOOM_MAX: ZOOM_MAX
};

})();
