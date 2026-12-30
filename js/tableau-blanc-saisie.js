/* ===============================
   MODULE TABLEAU-BLANC-SAISIE — arrêter un film à un instant et tenir son image (tableau blanc, lot D, 29 déc. 2026)

   Sert la planche des marqueurs (js/tableau-blanc-export.js). ⛔ Aucune image n'est gardée : `aller(t)` rend l'élément
   <video> arrêté à `t` ; l'appelant le dessine tout de suite, avant de demander l'instant suivant.

   LA SECONDE BALISE. Le film est ouvert une deuxième fois, dans un élément à part : la vidéo du tableau ne bouge pas.
   Si le navigateur la refuse (rien ne se charge, ou aucune image n'y est jamais présentée), la vidéo du tableau sert à
   sa place, et `fermer` la remet à l'instant où elle était.

   L'IMAGE EST-ELLE LÀ ? `seeked` dit que le film est au bon endroit, pas que l'image est peinte : sous Safari, dessinée
   trop tôt, elle peut être noire ou être la précédente. On attend donc aussi que le navigateur dise avoir présenté une
   image (`requestVideoFrameCallback`), plus proche de l'instant demandé que du précédent. Deux instants proches peuvent
   tomber sur la même image du film : rien de neuf n'est alors présenté, et l'on passe après `REPOS`.

   Dépendances, lues à l'appel : window.TableauBlancVideo (allumer, eteindre).
   Banc : tests/integration/tableau-blanc-export.spec.js (un film dont chaque seconde a sa couleur).
   PAS éprouvé par le banc : Safari et l'iPad.
   =============================== */

(function () {
'use strict';

var ATTENTE = 10000;        // ms : au-delà, l'instant ne viendra pas
var REPOS = 500;            // ms après `seeked` sans image neuve : c'est la même image du film
var PREMIERE_IMAGE = 4000;  // ms : une seconde balise qui n'a rien présenté d'ici là ne sert pas

var AVANT_LA_FIN = 0.01;    // s : arrêté à la toute fin, WebKit dit « arrivé » sans jamais présenter la dernière image

/** L'instant où prendre l'image : `t`, ou juste avant la fin du film. */
function visee(el, t) { return isFinite(el.duration) ? Math.max(0, Math.min(t, el.duration - AVANT_LA_FIN)) : t; }

function saitPresenter(el) { return typeof el.requestVideoFrameCallback === 'function'; }

/** Deux tours d'écran : l'image présentée est alors celle que le canevas lira. Une page cachée n'en fait plus : minuterie. */
function deuxTours() {
    return new Promise(function (resoudre) {
        var minuterie = setTimeout(resoudre, 200);
        requestAnimationFrame(function () { requestAnimationFrame(function () { clearTimeout(minuterie); resoudre(); }); });
    });
}

/**
 * Mène l'élément à `t` secondes et attend son image.
 * @returns {Promise<boolean>} faux : l'image n'est pas venue
 */
function mener(el, t) {
    return new Promise(function (resoudre) {
        var depart = el.currentTime, arrivee = false, presentee = !saitPresenter(el), fini = false;
        var limite = 0, repos = 0, rappel = 0;
        function finir(oui) {
            if (fini) return;
            fini = true;
            clearTimeout(limite);
            clearTimeout(repos);
            el.removeEventListener('seeked', surArrivee);
            el.removeEventListener('error', surErreur);
            if (rappel) el.cancelVideoFrameCallback(rappel);
            if (!oui) { resoudre(false); return; }
            deuxTours().then(function () { resoudre(el.readyState >= 2 && el.videoWidth > 0 && !el.error); });
        }
        function avancer() { if (arrivee && presentee) finir(true); }
        function surArrivee() {
            if (el.seeking) return;   // un autre déplacement est parti entre-temps
            arrivee = true;
            repos = setTimeout(function () { finir(true); }, REPOS);
            avancer();
        }
        function surErreur() { finir(false); }
        function surImage(_, image) {
            rappel = 0;
            if (Math.abs(image.mediaTime - t) <= Math.abs(image.mediaTime - depart)) { presentee = true; avancer(); }
            else ecouter();
        }
        function ecouter() { rappel = el.requestVideoFrameCallback(surImage); }
        limite = setTimeout(function () { finir(false); }, ATTENTE);
        el.addEventListener('seeked', surArrivee);
        el.addEventListener('error', surErreur);
        if (!presentee) ecouter();
        el.currentTime = t;
    });
}

function attendre(el, evenement, ms) {
    return new Promise(function (resoudre) {
        var minuterie = setTimeout(function () { finir(false); }, ms);
        function oui() { finir(true); }
        function non() { finir(false); }
        function finir(issue) {
            clearTimeout(minuterie);
            el.removeEventListener(evenement, oui);
            el.removeEventListener('error', non);
            resoudre(issue);
        }
        el.addEventListener(evenement, oui);
        el.addEventListener('error', non);
    });
}

/** La seconde balise sert-elle ? Son fichier s'ouvre, et une première image y est présentée. */
async function estUtilisable(el) {
    if (el.readyState < 1 && !(await attendre(el, 'loadedmetadata', PREMIERE_IMAGE))) return false;
    var presentee = !saitPresenter(el) ? Promise.resolve(true) : new Promise(function (resoudre) {
        var minuterie = setTimeout(function () { resoudre(false); }, PREMIERE_IMAGE);
        el.requestVideoFrameCallback(function () { clearTimeout(minuterie); resoudre(true); });
    });
    // Sans déplacement, Safari ne peint pas la première image d'une vidéo jamais lue.
    var arrivee = attendre(el, 'seeked', PREMIERE_IMAGE);
    el.currentTime = 0.001;
    return (await arrivee) && (await presentee);
}

/**
 * Ouvre un film pour en saisir des images.
 * @param {File} fichier
 * @param {HTMLVideoElement} duTableau - la vidéo du tableau, arrêtée : elle sert si la seconde balise est refusée
 * @returns {Promise<{aller: function(number): Promise<HTMLVideoElement|null>, fermer: function(): Promise<void>, seconde: boolean}>}
 */
async function ouvrir(fichier, duTableau) {
    var V = window.TableauBlancVideo;
    var hote = document.createElement('div');
    hote.className = 'tableau-saisie-hote';
    hote.setAttribute('aria-hidden', 'true');
    var v = V.allumer(fichier);
    v.el.muted = true;
    v.el.preload = 'auto';
    hote.appendChild(v.el);
    document.body.appendChild(hote);
    v.el.src = v.url;
    v.el.load();
    function retirer() { V.eteindre(v.el, v.url); hote.remove(); }

    if (await estUtilisable(v.el)) {
        return {
            seconde: true,
            aller: async function (t) { return (await mener(v.el, visee(v.el, t))) ? v.el : null; },
            fermer: async function () { retirer(); }
        };
    }
    retirer();
    var avant = duTableau.currentTime;
    return {
        seconde: false,
        aller: async function (t) { return (await mener(duTableau, visee(duTableau, t))) ? duTableau : null; },
        fermer: async function () { if (duTableau.currentTime !== avant) await mener(duTableau, avant); }
    };
}

window.TableauBlancSaisie = { ouvrir: ouvrir };

})();
