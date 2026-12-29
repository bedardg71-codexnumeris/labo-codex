/* ===============================
   MODULE TABLEAU-BLANC-POINTEUR — la luciole du Tableau blanc (lot C3-b, 29 déc. 2026)

   L'outil « Pointeur » montre, il n'écrit pas (Grégoire, 29 déc. 2026) : un point lumineux paraît sous le contact, le
   suit, puis s'éteint quand on lève. Il a l'aspect des lucioles du suivi du groupe (styles.css, `.barre-etudiant`), la
   couleur de la barre et, pour diamètre, l'épaisseur choisie, en px D'ÉCRAN : le zoom ne le change pas.

   DEUX USAGES, une même luciole (`creerLuciole`, un élément de la page, jamais un canevas) :
   - en direct, partout : un tableau vide (js/tableau-blanc-moteur.js), un document ouvert (js/travaux-annotation.js, par
     `creerPointage`). Rien n'est gardé ;
   - sur une vidéo QUI JOUE : son passage est gardé, puis rejoué au même moment du film à chaque lecture.

   L'OBJET GARDÉ (js/tableau-blanc-contenu.js) : `{ id, k: 'pointeur', c, e, p: [x, y, ms…], sur, sl, t }`. `t` : l'instant
   du film où il commence ; `ms` : le temps du FILM écoulé depuis `t` ; x, y : dans le repère de la vidéo.
   ⛔ LE REJEU NE LIT PAS L'HORLOGE : il ne dépend que de l'instant du film (`positionA`). Une pause fige la luciole, un
   saut ou un retour en arrière la montre où elle était, une vitesse changée la suit.

   EFFACER un passage gardé : la Gomme sur la luciole, pendant qu'elle est allumée. Annuler le remet.

   Bancs : tests/unit/tableau-blanc-pointeur.test.js, tests/integration/tableau-blanc-pointeur.spec.js.
   =============================== */

(function () {
'use strict';

var EXTINCTION = 0.4;           // s de film : la luciole rejouée s'éteint après son dernier point (à l'écran : styles.css)
var PAS_MIN = 1.5;              // px d'écran entre deux points gardés
var BATTEMENT = 0.1;            // s de film : un contact immobile laisse un point, sa durée est gardée
var DIAMETRE_MIN = 6, DIAMETRE_MAX = 120;   // un tableau reçu ne couvre pas l'écran
var MOTIF_COULEUR = /^#[0-9a-f]{3,8}$/i;

/** L'instant du film où la luciole est tout à fait éteinte. */
function finDe(o) { return o.t + o.p[o.p.length - 1] / 1000 + EXTINCTION; }

/** Le rang du dernier point passé à `ms`, par dichotomie : au Pencil, dix secondes font 2 400 points. */
function rangA(p, ms) {
    var bas = 0, haut = p.length / 3 - 1;
    while (bas < haut) {
        var m = Math.ceil((bas + haut) / 2);
        if (p[m * 3 + 2] <= ms) bas = m; else haut = m - 1;
    }
    return bas * 3;
}

/** Où est la luciole à l'instant `t` du film : `{ x, y, force }` dans le repère de sa vidéo ; null : elle est éteinte. */
function positionA(o, t) {
    if (t < o.t - 0.001 || t >= finDe(o)) return null;
    var p = o.p, ms = Math.max(0, (t - o.t) * 1000), i = rangA(p, ms);
    if (i + 3 >= p.length) return { x: p[i], y: p[i + 1], force: Math.min(1, 1 - (ms - p[i + 2]) / 1000 / EXTINCTION) };
    var ecart = p[i + 5] - p[i + 2];
    var part = ecart > 0 ? Math.max(0, (ms - p[i + 2]) / ecart) : 0;
    return { x: p[i] + (p[i + 3] - p[i]) * part, y: p[i + 1] + (p[i + 4] - p[i + 1]) * part, force: 1 };
}

/** Ajoute un point passé à l'instant `t` du film. Le temps n'y recule jamais. */
function ajouterPoint(o, x, y, t) {
    var n = o.p.length;
    var ms = Math.max(n ? o.p[n - 1] : 0, Math.round((t - o.t) * 1000));
    o.p.push(Math.round(x * 10) / 10, Math.round(y * 10) / 10, ms);
}

/** Une luciole dans `hote`. Son élément n'existe que quand elle a servi. */
function creerLuciole(hote) {
    var el = null;
    return {
        /** Au point (x, y) de l'hôte, en px ; `force`, de 0 à 1. */
        montrer: function (x, y, couleur, diametre, force) {
            if (!el) {
                el = document.createElement('div');
                el.className = 'luciole-pointeur';
                el.setAttribute('aria-hidden', 'true');
                hote.appendChild(el);
            }
            el.classList.remove('s-eteint');
            el.style.setProperty('--c', MOTIF_COULEUR.test(couleur) ? couleur : '#ffffff');
            el.style.setProperty('--diametre', Math.min(DIAMETRE_MAX, Math.max(DIAMETRE_MIN, diametre)) + 'px');
            el.style.transform = 'translate(' + x + 'px, ' + y + 'px) translate(-50%, -50%)';
            el.style.opacity = String(force);
        },
        /** `doucement` : en fondu, quand on lève. */
        eteindre: function (doucement) {
            if (!el) return;
            el.classList.toggle('s-eteint', doucement === true);
            el.style.opacity = '0';
        },
        retirer: function () { if (el) el.remove(); el = null; }
    };
}

/** Le Pointeur en direct sur un document : `commencer`, puis `suivre` et `lever`, qui disent si le contact est le sien. */
function creerPointage(hote) {
    var luciole = creerLuciole(hote), contact = null;
    function placer(e) {
        var r = hote.getBoundingClientRect();
        luciole.montrer(e.clientX - r.left, e.clientY - r.top, contact.c, contact.e, 1);
    }
    function finir(doucement) {
        contact = null;
        hote.classList.remove('luciole-allumee');
        luciole.eteindre(doucement);
    }
    return {
        hote: hote,
        commencer: function (e, couleur, diametre) {
            contact = { id: e.pointerId, c: couleur, e: diametre };
            hote.classList.add('luciole-allumee');
            try { e.target.setPointerCapture(e.pointerId); } catch (x) { /* contact déjà levé */ }
            placer(e);
        },
        suivre: function (e) {
            if (!contact || contact.id !== e.pointerId) return false;
            e.preventDefault();
            placer(e);
            return true;
        },
        lever: function (e) {
            if (!contact || contact.id !== e.pointerId) return false;
            finir(true);
            return true;
        },
        eteindre: function () { if (contact) finir(false); }
    };
}

/**
 * Le Pointeur d'un tableau ouvert : la luciole en main, et celles que ses vidéos rejouent.
 * @param {Object} env
 * @param {HTMLElement} env.scene
 * @param {function(): Array} env.objets
 * @param {function(): {x: number, y: number, z: number}} env.vue
 * @param {function(Object): Object} env.telQuEnMain
 * @param {function(string): number|null} env.instant - où en est la vidéo d'`id` donné ; null : elle n'est pas ouverte
 * @param {function(string): number} env.vitesse
 * @param {function(): boolean} env.ecritCache
 */
function creer(env) {
    var C = window.TableauBlancContenu;
    var gardes = [];                    // les passages gardés du tableau
    var rejouees = new Map();           // id de l'objet → sa luciole
    var vive = creerLuciole(env.scene); // celle du contact
    var enMain = null;                  // { c, e, objet, rep, dernier: [x, y] à l'écran } ; `objet` nul : rien n'est gardé

    /** Où une luciole gardée se voit maintenant, dans le repère de sa vidéo ; null si elle ne se voit pas. */
    function maintenant(o) {
        if (env.ecritCache()) return null;
        var t = env.instant(o.sur);
        return t === null ? null : positionA(o, t);
    }

    function peindre() {
        var v = env.vue();
        gardes.forEach(function (o) {
            var ou = maintenant(o), video = ou && C.supportDe(env.objets(), o.sur), l = rejouees.get(o.id);
            if (!video) { if (l) l.eteindre(false); return; }
            if (!l) { l = creerLuciole(env.scene); rejouees.set(o.id, l); }
            var r = C.repereSur(env.telQuEnMain(video), o.sl);
            l.montrer((r.x + ou.x * r.k - v.x) * v.z, (r.y + ou.y * r.k - v.y) * v.z, o.c, o.e, ou.force);
        });
    }

    function lacher(doucement) {
        var o = enMain && enMain.objet;
        enMain = null;
        env.scene.classList.remove('luciole-allumee');
        vive.eteindre(doucement);
        return o && o.p.length ? o : null;
    }

    return {
        /** Relit la liste du tableau. Appelée à chaque changement. */
        accorder: function () {
            gardes = env.objets().filter(C.estPointeur);
            var ids = new Set(gardes.map(function (o) { return o.id; }));
            rejouees.forEach(function (l, id) { if (!ids.has(id)) { l.retirer(); rejouees.delete(id); } });
        },
        peindre: peindre,
        /** La luciole s'allume. `video`, celle qui joue dessous et qui la gardera ; null : en direct seulement. */
        commencer: function (champs, video) {
            enMain = { c: champs.c, e: champs.e, objet: null, rep: null, dernier: null };
            env.scene.classList.add('luciole-allumee');
            if (!video) return;
            enMain.rep = C.repereSur(video, video.l);
            enMain.objet = Object.assign({ k: 'pointeur', p: [], sur: video.id, sl: video.l, t: Math.round(env.instant(video.id) * 1000) / 1000 }, champs);
        },
        /**
         * Le contact passe au point (x, y) du tableau, `retard` ms avant maintenant (un point que le navigateur a gardé
         * pour l'image suivante) ; (ex, ey) : le même point à l'écran.
         */
        passer: function (x, y, ex, ey, retard) {
            vive.montrer(ex, ey, enMain.c, enMain.e, 1);
            var o = enMain.objet, d = enMain.dernier;
            if (!o || (d && Math.hypot(ex - d[0], ey - d[1]) < PAS_MIN)) return;
            var t = env.instant(o.sur);
            if (t === null) return;
            enMain.dernier = [ex, ey];
            ajouterPoint(o, x - enMain.rep.x, y - enMain.rep.y, t - Math.max(0, retard) / 1000 * env.vitesse(o.sur));
        },
        /** À chaque image du film : un contact immobile n'envoie rien, le temps qu'il reste là serait perdu. */
        battre: function () {
            var o = enMain && enMain.objet, n = o ? o.p.length : 0;
            if (!n) return;
            var t = env.instant(o.sur);
            if (t !== null && t - o.t - o.p[n - 1] / 1000 >= BATTEMENT) ajouterPoint(o, o.p[n - 3], o.p[n - 2], t);
        },
        /** La vidéo qui garde le passage en cours, ou null. */
        surLaVideo: function () { return enMain && enMain.objet ? enMain.objet.sur : null; },
        /** On lève : rend le passage à garder, ou null. Gardé, c'est le rejeu qui l'éteint, au temps du film. */
        terminer: function () { return lacher(!(enMain && enMain.objet)); },
        abandonner: function () { lacher(false); },
        /** Ce que la Gomme peut toucher : la luciole où elle est, dans la forme qu'attend Annoter ; vide si elle est éteinte. */
        pointsMontres: function (o) { var ou = maintenant(o); return ou ? [{ x: ou.x, y: ou.y }] : []; },
        fermer: function () {
            lacher(false);
            vive.retirer();
            rejouees.forEach(function (l) { l.retirer(); });
            rejouees.clear();
        }
    };
}

window.TableauBlancPointeur = {
    finDe: finDe,
    positionA: positionA,
    ajouterPoint: ajouterPoint,
    creerPointage: creerPointage,
    creer: creer
};

})();
