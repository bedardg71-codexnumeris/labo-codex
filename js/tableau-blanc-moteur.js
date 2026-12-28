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

   Dépendances, lues à l'appel : window.TableauBlancContenu, window.travauxOutils.
   Banc : tests/integration/tableau-blanc-moteur.spec.js.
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
var OUTILS_QUI_ECRIVENT = ['stylo', 'surligneur', 'gomme'];
var OUTILS_DU_MOTEUR = ['position', 'stylo', 'surligneur', 'gomme'];

/** Un outil de la barre que le tableau sait porter : ceux du moteur, et ceux des objets (js/tableau-blanc-objets.js). */
function porte(outil) {
    return !!outil && (OUTILS_DU_MOTEUR.indexOf(outil.id) !== -1 || window.TableauBlancObjets.prend(outil));
}

function borner(v, min, max) { return Math.min(max, Math.max(min, v)); }

/**
 * Monte un tableau dans `scene` (un élément vide, placé et dimensionné par la page).
 * @param {HTMLElement} scene
 * @param {Object} [options]
 * @param {function(): boolean} [options.peutEcrire] - faux : le trimestre est clos, on se déplace sans écrire
 * @param {function(): void} [options.surModification] - le contenu vient de changer (trait posé, gomme, annuler…)
 * @param {function(): void} [options.surVue] - la place ou l'agrandissement vient de changer
 * @param {function(): void} [options.surSelection] - ce qui est pris vient de changer (Dupliquer et Supprimer)
 * @param {function(): void} [options.surStylet] - un stylet vient d'être reconnu (« Écrire au doigt » s'éteint)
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
    var canevasSurligneur = couche('tableau-couche-surligneur');
    var canevasEncre = couche('tableau-couche-encre');
    var canevasVif = couche('tableau-couche-vif');
    canevasSurligneur.style.opacity = String(OPACITE_SURLIGNEUR);
    var ctxFond = canevasFond.getContext('2d');
    var ctxSurligneur = canevasSurligneur.getContext('2d');
    var ctxEncre = canevasEncre.getContext('2d');
    var ctxVif = canevasVif.getContext('2d');
    var canevas = [canevasFond, canevasSurligneur, canevasEncre, canevasVif];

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
        surSelection: function () { if (options.surSelection) options.surSelection(); }
    });

    function tailler() {
        if (ferme) return;
        var r = scene.getBoundingClientRect();
        cadreScene = r;
        if (r.width < 1 || r.height < 1) return;   // caché : on garde la dernière taille
        largeur = r.width;
        hauteur = r.height;
        ratio = Math.min(2, window.devicePixelRatio || 1);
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

    /** Peint un objet quel qu'il soit, sur un contexte déjà placé (un objet en main, sur le canevas du trait en cours). */
    function peindreObjet(ctx, o) {
        if (C.estTrait(o)) peindreTrait(ctx, o, formeDe(o));
        else objets.peindre(ctx, o);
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

    function peindreEncre() {
        var debut = performance.now();
        clearTimeout(minuterieGlisse);
        canevasEncre.style.transform = canevasSurligneur.style.transform = '';
        vuePeinte = { x: vue.x, y: vue.y, z: vue.z };
        effacerCanevas(ctxEncre);
        effacerCanevas(ctxSurligneur);
        poserTransformation(ctxEncre);
        poserTransformation(ctxSurligneur);
        var x0 = vue.x, y0 = vue.y, x1 = vue.x + largeur / vue.z, y1 = vue.y + hauteur / vue.z;
        var liste = contenu.objets;
        for (var i = 0; i < liste.length; i++) {
            var o = liste[i];
            if (!C.estConnu(o) || objets.estCache(o)) continue;   // un type inconnu reste dans le contenu et n'est pas dessiné
            var trait = C.estTrait(o);
            var b = trait ? C.boite(o) : C.boiteDe(o, objets.mesurer), m = C.margeDe(o);
            if (b[2] + m < x0 || b[0] - m > x1 || b[3] + m < y0 || b[1] - m > y1) continue;
            if (trait) peindreTrait(contexteDe(o), o, formeGardee(o));
            else objets.peindre(ctxEncre, o);
        }
        coutEncre = performance.now() - debut;
    }

    /** Pendant un déplacement lourd : l'encre déjà peinte suit le doigt, et se redessine à l'arrêt. */
    function glisserEncre() {
        var t = 'translate(' + ((vuePeinte.x - vue.x) * vue.z) + 'px,' + ((vuePeinte.y - vue.y) * vue.z) + 'px) scale(' + (vue.z / vuePeinte.z) + ')';
        canevasEncre.style.transform = canevasSurligneur.style.transform = t;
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
        peindreTrait(ctxVif, geste.trait, formeDe(geste.trait));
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

    function outilCourant() {
        var o = outils().getOutilActif();
        return porte(o) ? o : { id: 'position' };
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

    function surAppui(e) {
        if (ferme || objets.estLaZoneDeSaisie(e.target)) return;
        objets.validerTexte();   // l'appui est retenu (preventDefault) : la zone de saisie ne perdrait pas le curseur seule
        cadreScene = scene.getBoundingClientRect();
        var pos = positionDe(e), x = pos[0], y = pos[1];
        var source = e.pointerType;
        if (source === 'touch' ? appuiDuDoigt(e, x, y) : appuiDuStyletOuDeLaSouris(e, x, y, source)) return;

        var outil = outilCourant();
        var pourLesObjets = window.TableauBlancObjets.prend(outil);
        if ((!pourLesObjets && OUTILS_QUI_ECRIVENT.indexOf(outil.id) === -1) || (options.peutEcrire && !options.peutEcrire())) {
            commencerDeplacement(e, x, y, source);
            return;
        }
        e.preventDefault();
        capter(e);
        // Un déplacement lourd a pu laisser l'encre glissée : elle reprend sa place avant qu'on agisse dessus.
        if (canevasEncre.style.transform) peindreEncre();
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
        geste = { type: 'trait', source: source, id: e.pointerId, avecPression: source === 'pen', dernier: null,
            trait: C.nouveauTrait({ id: idNeuf(), outil: outil.id, couleur: outils().getCouleurActive(), epaisseur: outils().getEpaisseurActive() }) };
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
        if (C.ajouterPoint(geste.trait, m[0], m[1], geste.avecPression ? pression : 0)) demander({ vif: true });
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
        contenu.objets.forEach(function (o) {
            if (!C.estTrait(o)) return;
            if (outils().traitToucheParLaGomme({ points: C.pointsPourAnnoter(o) }, a, b, 1, 1, rayon + o.e / 2)) touches.push(o);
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
        if (!geste) return;
        if (geste.type === 'pincement') {
            var a = doigts.get(geste.id1), b = doigts.get(geste.id2);
            if (a && b) pincer(a, b);
            return;
        }
        if (geste.id !== e.pointerId) return;
        if (geste.type === 'trait') {
            evenementsFondus(e).forEach(function (c) { var p = positionDe(c); ajouterPoint(p[0], p[1], c.pressure); });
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
                peindreTrait(ctx, g.trait, formeGardee(g.trait));
            }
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
    function surToucher(e) { e.preventDefault(); }   // ni défilement de la page, ni retour arrière de Safari
    function surMenuContextuel(e) { e.preventDefault(); }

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
        if (toucheDeSelection(e, touche)) return;
        // Les raccourcis d'Annoter, pour les outils que le tableau porte.
        if (e.altKey || touche.length !== 1 || !outils().obtenirItemParTouche) return;
        var item = outils().obtenirItemParTouche(e.key);
        if (item && item !== 'polygone' && outils().activerItemParId(item)) e.preventDefault();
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
        if (options.surModification) options.surModification();
    }

    function annuler() {
        terminerGeste();
        if (!historique.annuler(contenu.objets)) return false;
        objets.purger();
        demander({ encre: true, vif: true });
        modifie();
        return true;
    }

    function retablir() {
        terminerGeste();
        if (!historique.retablir(contenu.objets)) return false;
        objets.purger();
        demander({ encre: true, vif: true });
        modifie();
        return true;
    }

    /** « Effacer le tableau » : tout part ; Annuler le remet. Rend faux si le tableau était déjà vide. */
    function toutEffacer() {
        terminerGeste();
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

    /**
     * Ouvre un contenu (déjà rendu sûr par `TableauBlancContenu.normaliser`). L'historique repart de zéro.
     * @param {Object} nouveau - `{ version, objets }`
     * @param {{fond?: string, vue?: {x: number, y: number, z: number}}} [reglages]
     */
    function ouvrir(nouveau, reglages) {
        abandonnerGeste();
        objets.validerTexte();
        objets.deselectionner();
        contenu = nouveau;
        historique = C.creerHistorique();
        fond = C.fondConnu(reglages && reglages.fond);
        var v = reglages && reglages.vue;
        vue = v && isFinite(v.x) && isFinite(v.y) && v.z > 0 ? { x: +v.x, y: +v.y, z: borner(+v.z, ZOOM_MIN, ZOOM_MAX) } : { x: 0, y: 0, z: 1 };
        vuePeinte = null;
        coutEncre = 0;
        tailler();
        demander({ fond: true, encre: true, vif: true });
    }

    function fermer() {
        abandonnerGeste();
        objets.fermer();
        ferme = true;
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
        annuler: annuler,
        retablir: retablir,
        toutEffacer: toutEffacer,
        selection: function () { return objets.selection(); },
        supprimerSelection: supprimerSelection,
        dupliquerSelection: dupliquerSelection,
        saisieEnCours: function () { return objets.saisieEnCours(); },
        validerTexte: function () { objets.validerTexte(); },
        peutAnnuler: function () { return historique.peutAnnuler(); },
        peutRetablir: function () { return historique.peutRetablir(); },
        gesteEnCours: function () { return !!geste || objets.saisieEnCours(); },
        terminerGeste: terminerGeste,
        ecritAuDoigt: function () { return ecrireAuDoigt; },
        definirEcrireAuDoigt: function (oui) { ecrireAuDoigt = oui === true; },
        retailler: tailler,
        // Pour les bancs et les mesures : force la peinture en attente et rend ce qu'elle a coûté.
        mesurer: function () {
            aPeindre.encre = true;
            aPeindre.fond = true;
            var debut = performance.now();
            peindre();
            return { objets: contenu.objets.length, redessinMs: performance.now() - debut, encreMs: coutEncre, largeur: largeur, hauteur: hauteur, ratio: ratio, glisse: coutEncre >= LOURD };
        }
    };
}

window.TableauBlancMoteur = {
    creer: creer,
    ZOOM_MIN: ZOOM_MIN,
    ZOOM_MAX: ZOOM_MAX,
    porte: porte
};

})();
