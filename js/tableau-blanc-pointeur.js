/* ===============================
   MODULE TABLEAU-BLANC-POINTEUR — le pointeur éphémère d'une vidéo (tableau blanc, lot C3-b, 29 déc. 2026)

   Bouton « Pointeur » allumé, le Stylo n'arrête plus une vidéo qui joue : il y laisse un trait qui s'efface. Le trait
   est gardé avec son minutage et reparaît au même moment du film à chaque passage (Grégoire, 27 déc. 2026). Vidéo
   arrêtée, le Stylo écrit comme d'habitude et pose un marqueur : c'est la règle de la page qu'il a essayée sur l'iPad.

   L'OBJET (js/tableau-blanc-contenu.js) : `{ id, k: 'pointeur', c, e, d, p: [x, y, ms…], sur, sl, t }`. `t` : l'instant du
   film où il commence ; `ms` : le temps du FILM écoulé depuis `t` ; `d` : ce que dure chaque point, en secondes.
   ⛔ RIEN ICI NE LIT L'HORLOGE pour dessiner : ce qu'on voit ne dépend que de l'instant du film (`largeurDuPoint`). Une
   pause fige le trait, un saut ou un retour en arrière le montre tel qu'il était, une vitesse changée le suit.

   LE DESSIN a son canevas, au-dessus de l'encre : à chaque image du film, lui seul est redessiné. Il n'a de taille que
   s'il a servi (Safari compte la mémoire des canevas).

   EFFACER : la Gomme, pendant qu'il est à l'écran. Elle arrête la vidéo, et prend le trait entier. Annuler le remet.

   Bancs : tests/unit/tableau-blanc-pointeur.test.js, tests/integration/tableau-blanc-pointeur.spec.js.
   =============================== */

(function () {
'use strict';

var DUREES = [1, 2, 3, 5, 10];  // secondes offertes
var DUREE_DE_DEPART = 3;
var PAS_MIN = 1.5;              // px d'écran entre deux points
var BATTEMENT = 0.1;            // s de film : un pointeur immobile garde sa tête à l'écran
var CRANS_DE_LARGEUR = 20;
var AMINCIT = 2.2;              // le trait garde sa pleine largeur un peu plus de la moitié de sa vie, puis s'amincit

/** La largeur d'un point (de 0 à 1 : une part de l'épaisseur) `age` secondes après qu'il est passé ; 0 : il ne se voit pas. */
function largeurDuPoint(age, duree) {
    if (age < -0.001 || age >= duree) return 0;
    return Math.min(1, (1 - Math.max(0, age) / duree) * AMINCIT);
}

/** L'instant du film où le pointeur a tout à fait disparu. */
function finDe(o) { return o.t + o.p[o.p.length - 1] / 1000 + o.d; }

/** Le pointeur se voit-il, en tout ou en partie, à l'instant `t` du film ? */
function seVoit(o, t) { return t >= o.t - 0.001 && t < finDe(o); }

/** Les points qui se voient à l'instant `t`, dans la forme qu'attend la Gomme d'Annoter : `[{ x, y }]`. */
function pointsA(o, t) {
    var points = [];
    for (var i = 0; i < o.p.length; i += 3) {
        if (largeurDuPoint(t - o.t - o.p[i + 2] / 1000, o.d) > 0) points.push({ x: o.p[i], y: o.p[i + 1] });
    }
    return points;
}

/** Ajoute un point passé à l'instant `t` du film. Le temps n'y recule jamais. */
function ajouterPoint(o, x, y, t) {
    var n = o.p.length;
    var ms = Math.max(n ? o.p[n - 1] : 0, Math.round((t - o.t) * 1000));
    o.p.push(Math.round(x * 10) / 10, Math.round(y * 10) / 10, ms);
}

/**
 * Peint le pointeur tel qu'il est à l'instant `t`, sur un contexte placé dans le repère de sa vidéo. Chaque point est
 * relié au précédent ; un point seul fait une pastille (bouts ronds). Les points de même largeur, au vingtième près,
 * se tracent d'un seul coup : au Pencil, dix secondes de trait font 2 400 points à redessiner à chaque image.
 */
function peindreA(ctx, o, t) {
    ctx.strokeStyle = o.c;
    ctx.lineCap = ctx.lineJoin = 'round';
    var courante = 0;
    for (var i = 0; i < o.p.length; i += 3) {
        var largeur = Math.ceil(largeurDuPoint(t - o.t - o.p[i + 2] / 1000, o.d) * CRANS_DE_LARGEUR) / CRANS_DE_LARGEUR;
        if (largeur !== courante) {
            if (courante) ctx.stroke();
            courante = largeur;
            var j = Math.max(0, i - 3);
            ctx.lineWidth = o.e * largeur;
            ctx.beginPath();
            ctx.moveTo(o.p[j], o.p[j + 1]);
        }
        if (largeur) ctx.lineTo(o.p[i] + 0.01, o.p[i + 1]);
    }
    if (courante) ctx.stroke();
}

/**
 * Les pointeurs d'un tableau ouvert.
 * @param {Object} env
 * @param {HTMLCanvasElement} env.canevas - à lui seul
 * @param {function(): Array} env.objets
 * @param {function(): {x: number, y: number, z: number}} env.vue
 * @param {function(): {largeur: number, hauteur: number, ratio: number}} env.taille
 * @param {function(Object): Object} env.telQuEnMain
 * @param {function(string): number|null} env.instant - où en est la vidéo d'`id` donné ; null : elle n'est pas ouverte
 * @param {function(string): number} env.vitesse
 * @param {function(): boolean} env.ecritCache
 */
function creer(env) {
    var C = window.TableauBlancContenu;
    var ctx = env.canevas.getContext('2d');
    var gardes = [];        // les pointeurs du tableau
    var enCours = null;     // { objet, rep, dernier: [x, y] à l'écran }
    var propre = true;
    env.canevas.width = env.canevas.height = 0;

    function effacer() {
        var s = env.taille(), l = Math.round(s.largeur * s.ratio), h = Math.round(s.hauteur * s.ratio);
        if (env.canevas.width !== l || env.canevas.height !== h) { env.canevas.width = l; env.canevas.height = h; return; }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, l, h);
    }

    /** Le pointeur se voit-il maintenant ? Rend l'instant de sa vidéo, sinon null. */
    function instantSIlSeVoit(o) {
        if (env.ecritCache()) return null;
        var t = env.instant(o.sur);
        return t !== null && seVoit(o, t) ? t : null;
    }

    function peindre() {
        var montres = [];
        (enCours ? gardes.concat(enCours.objet) : gardes).forEach(function (o) {
            var t = instantSIlSeVoit(o), video = t === null ? null : C.supportDe(env.objets(), o.sur);
            if (video) montres.push({ o: o, t: t, rep: C.repereSur(env.telQuEnMain(video), o.sl) });
        });
        if (!montres.length && propre) return;
        effacer();
        propre = !montres.length;
        var v = env.vue(), k = env.taille().ratio * v.z;
        montres.forEach(function (m) {
            var r = m.rep;
            ctx.setTransform(k * r.k, 0, 0, k * r.k, (r.x - v.x) * k, (r.y - v.y) * k);
            peindreA(ctx, m.o, m.t);
        });
    }

    return {
        /** Relit la liste du tableau. Appelée à chaque changement. */
        accorder: function () { gardes = env.objets().filter(C.estPointeur); },
        peindre: peindre,
        /** Un trait commence sur `video`, qui joue. */
        commencer: function (champs, video) {
            var t = env.instant(video.id);
            enCours = { rep: C.repereSur(video, video.l), dernier: null,
                objet: Object.assign({ k: 'pointeur', p: [], sur: video.id, sl: video.l, t: Math.round(t * 1000) / 1000 }, champs) };
        },
        /**
         * Le contact passe au point (x, y) du tableau, `retard` ms avant maintenant (un point que le navigateur a gardé
         * pour l'image suivante) ; (ex, ey) : le même point à l'écran.
         */
        passer: function (x, y, ex, ey, retard) {
            var d = enCours.dernier;
            if (d && Math.hypot(ex - d[0], ey - d[1]) < PAS_MIN) return;
            enCours.dernier = [ex, ey];
            var o = enCours.objet, t = env.instant(o.sur);
            if (t === null) return;
            ajouterPoint(o, x - enCours.rep.x, y - enCours.rep.y, t - Math.max(0, retard) / 1000 * env.vitesse(o.sur));
        },
        /** À chaque image du film : un contact immobile n'envoie rien, son point resterait sans suite et s'effacerait. */
        battre: function () {
            var o = enCours && enCours.objet, n = o ? o.p.length : 0;
            if (!n) return;
            var t = env.instant(o.sur);
            if (t !== null && t - o.t - o.p[n - 1] / 1000 >= BATTEMENT) ajouterPoint(o, o.p[n - 3], o.p[n - 2], t);
        },
        /** La vidéo sur laquelle on trace, ou null. */
        surLaVideo: function () { return enCours ? enCours.objet.sur : null; },
        /** Clôt le trait et le rend, prêt à être gardé ; null s'il est vide. */
        terminer: function () {
            var o = enCours && enCours.objet;
            enCours = null;
            return o && o.p.length ? o : null;
        },
        abandonner: function () { enCours = null; },
        /** Les points à l'écran d'un pointeur, dans le repère de sa vidéo ; vide s'il ne se voit pas. */
        pointsMontres: function (o) { var t = instantSIlSeVoit(o); return t === null ? [] : pointsA(o, t); }
    };
}

window.TableauBlancPointeur = {
    DUREES: DUREES,
    DUREE_DE_DEPART: DUREE_DE_DEPART,
    largeurDuPoint: largeurDuPoint,
    finDe: finDe,
    seVoit: seVoit,
    pointsA: pointsA,
    ajouterPoint: ajouterPoint,
    creer: creer
};

})();
