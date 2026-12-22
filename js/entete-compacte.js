/* ===============================
   MODULE ENTETE-COMPACTE — L'en-tête resserré au défilement
   Date : 14 décembre 2026 (#1239 ; décisions de Grégoire du 10 déc., 8 h 50 ;
   maquette `nuit-2026-12-09/session-9/MAQUETTE-1239-en-tete-compacte.md`)

   Vocation
     Pose `entete-compacte` sur <body> une fois la page défilée, et la retire quand on revient en haut. Les règles
     (hauteurs, logo, lucioles, ce qui colle) sont dans styles.css, bloc « #1239 ».
     Tient aussi, sur <html>, deux mesures que d'autres règles lisent :
       --entete-hauteur : la bande du haut (84 px, 52 resserrée ; 56 et 44 sur iPhone) ;
       --entete-colle   : tout ce qui reste collé en haut de l'écran (bande du haut, et onglets et groupe s'ils collent).

   Deux seuils, pour que la bande ne batte pas : elle se resserre passé 120 px de défilement et ne se rouvre que sous
   40 px. La page ne saute pas : la hauteur que la bande rend (32 px, 12 sur iPhone) devient une marge sous elle, posée
   dans la même image ; cette marge est hors de l'écran tant que la page est défilée de plus de 40 px.

   Rien ne se resserre quand la bande du haut ne colle pas (Annoter : la page entière y monte, et la copie ne doit pas
   sauter sous le doigt).

   Un défilement que la page fait d'elle-même (un clic sur une étape d'une chaîne, `scrollIntoView` en douceur) ne voit
   pas la bande changer en route : WebKit arrête ce défilement si la bande, sa marge ou `scroll-padding-top` changent
   pendant qu'il glisse (verdict de la 1.275.0 : la cible restait 600 à 1 400 px plus bas). La bande attend donc qu'il
   soit fini. Un défilement à la main (molette, doigt, clavier, barre de défilement) la change au passage du seuil.

   Sécurité : aucun HTML écrit ; un écouteur passif de défilement, regroupé par requestAnimationFrame.
   =============================== */

(function () {
'use strict';

const CLASSE = 'entete-compacte';
const CLASSE_PARCOURS = 'parcours-actif';
const SEUIL_ENTREE = 120;
const SEUIL_SORTIE = 40;

let attente = 0;
let hauteurOuverte = 0;   // la bande du haut, non resserrée : mesurée tant qu'elle l'est
let dernierDefilement = 0;   // performance.now() du dernier évènement de défilement
let dernierGesteDeLaMain = -Infinity;   // performance.now() de la dernière molette, du dernier doigt, d'une touche qui défile
let report = 0;
const CALME_MS = 150;        // un défilement est fini quand aucun évènement n'est venu depuis ce délai
const MAIN_MS = 1000;        // un défilement qui suit un geste de la main de moins d'une seconde est le sien (élan compris)
const TOUCHES_QUI_DEFILENT = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '];

function colle(el) {
    if (!el) return false;
    const s = getComputedStyle(el);
    return s.position === 'sticky' && s.display !== 'none' && s.display !== 'contents';
}

/** Les deux mesures, sur <html>. Seulement quand elles changent : l'écriture d'une variable relance le style. */
function mesurer() {
    const entete = document.querySelector('header.entete');
    if (!entete) return;
    const racine = document.documentElement;
    const haut = colle(entete) ? entete.offsetHeight : 0;
    let total = haut;
    if (haut) {
        // À partir de 780 px, `.entete-bas` entière ; sous 780 px, la seule rangée des onglets ; la vue
        // d'orthopédagogie a sa propre rangée.
        ['.entete-bas', '.entete-rangee-sections', '#ortho-sous-navigation'].forEach(function (sel) {
            const el = document.querySelector(sel);
            if (colle(el)) total += el.offsetHeight;
        });
    }
    const vHaut = haut + 'px', vTotal = total + 'px';
    if (racine.style.getPropertyValue('--entete-hauteur') !== vHaut) racine.style.setProperty('--entete-hauteur', vHaut);
    if (racine.style.getPropertyValue('--entete-colle') !== vTotal) racine.style.setProperty('--entete-colle', vTotal);
}

function appliquer() {
    attente = 0;
    const body = document.body;
    if (!body) return;
    const entete = document.querySelector('header.entete');
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    const actif = body.classList.contains(CLASSE);
    // Pendant un parcours guidé (`parcours-actif`, posée par le moteur), rien ne colle (styles.css) et la bande reste
    // ouverte : les bulles et leurs flèches gardent la place qu'elles avaient avant #1239.
    const voulu = !!entete && colle(entete) && !body.classList.contains(CLASSE_PARCOURS)
        && (actif ? y > SEUIL_SORTIE : y > SEUIL_ENTREE);
    if (!actif && entete) hauteurOuverte = entete.offsetHeight;
    if (voulu !== actif) {
        const maintenant = performance.now();
        const enRoute = maintenant - dernierDefilement < CALME_MS;
        const aLaMain = maintenant - dernierGesteDeLaMain < MAIN_MS;
        if (enRoute && !aLaMain) {
            // Un défilement de la page elle-même, encore en route : on attend qu'il soit fini.
            clearTimeout(report);
            report = setTimeout(function () { report = 0; demander(); }, CALME_MS);
            return;
        }
        // La hauteur rendue par la bande, en marge sous elle, lue et posée dans la même image : rien de ce qui suit ne
        // bouge à l'écran. Mesurée plutôt que tenue pour 32 px : la vue simple et l'orthopédagogie, sur iPhone, ont une
        // bande à deux rangées, de hauteur libre.
        // La page ne raccourcit jamais, même le temps de la mesure : au bas du document, lire la bande resserrée avant
        // d'avoir posé sa marge ramenait le défilement de 32 px vers le haut (le navigateur le borne au nouveau bas).
        // Assemblage de la 1.276.0 : « Appliquer au cours actif », amené en bas de l'écran, y finissait coupé de 12 px.
        // On pose donc d'abord une marge de toute la bande ouverte, puis la bonne.
        if (voulu) entete.style.marginBottom = hauteurOuverte + 'px';
        body.classList.toggle(CLASSE, voulu);
        entete.style.marginBottom = voulu ? Math.max(0, hauteurOuverte - entete.offsetHeight) + 'px' : '';
    }
    mesurer();
}

function demander() {
    if (!attente) attente = requestAnimationFrame(appliquer);
}

function auDefilement() {
    dernierDefilement = performance.now();
    demander();
}

function noterLaMain() {
    dernierGesteDeLaMain = performance.now();
}

function demarrer() {
    window.addEventListener('scroll', auDefilement, { passive: true });
    window.addEventListener('wheel', noterLaMain, { passive: true });
    window.addEventListener('touchmove', noterLaMain, { passive: true });
    window.addEventListener('keydown', function (e) {
        // Espace sur un bouton ou dans un champ ne fait pas défiler la page.
        if (e.key === ' ' && e.target !== document.body && e.target !== document.documentElement) return;
        if (TOUCHES_QUI_DEFILENT.indexOf(e.key) !== -1) noterLaMain();
    }, true);
    // La barre de défilement : le pointeur s'y pose sur <html> lui-même.
    window.addEventListener('pointerdown', function (e) { if (e.target === document.documentElement) noterLaMain(); }, true);
    window.addEventListener('resize', demander);
    if (typeof ResizeObserver === 'function') {
        // La bande change de hauteur (resserrée, menu, vue simple sur deux rangées) ; les onglets paraissent ou partent.
        const obs = new ResizeObserver(demander);
        ['header.entete', '.entete-bas', '.entete-rangee-sections', '.bande-groupe', '#ortho-sous-navigation'].forEach(function (sel) {
            const el = document.querySelector(sel);
            if (el) obs.observe(el);
        });
    }
    // Le changement de section (Annoter n'est pas collé) passe par les classes : la mesure suit au prochain défilement,
    // et ici au clic, qui précède tout changement d'écran.
    document.addEventListener('click', function () { setTimeout(demander, 0); }, true);
    // Un parcours qui s'ouvre ou se ferme (`parcours-actif` sur <body>) : la bande s'ouvre ou peut se resserrer de nouveau.
    if (typeof MutationObserver === 'function') {
        let avecParcours = document.body.classList.contains(CLASSE_PARCOURS);
        new MutationObserver(function () {
            const maintenant = document.body.classList.contains(CLASSE_PARCOURS);
            if (maintenant !== avecParcours) { avecParcours = maintenant; demander(); }
        }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }
    appliquer();
}

if (document.readyState === 'loading' || window.scriptsEnChargement) document.addEventListener('DOMContentLoaded', demarrer);
else demarrer();

/**
 * Le bas de ce qui couvre le haut de l'écran, en px depuis le haut de l'écran : la bande du haut, puis ce qui colle
 * sous elle (onglets, bande du groupe, rangée de l'orthopédagogie). Pour qui pose quelque chose « sous l'en-tête »
 * (bulles et flèches des parcours) : depuis #1239, la bande du haut n'est plus seule à coller.
 * La bande du haut compte comme avant #1239 (son bas, collée ou non). Une autre partie ne compte que si elle colle,
 * et pour la place qu'elle prendra une fois collée, même encore plus bas dans la page : juste après un saut en haut,
 * la bande reste resserrée le temps que le défilement finisse et les onglets sont encore sous sa marge (mesuré,
 * parcours 7, étape 7). Une partie qui ne colle pas défile avec la page : elle ne couvre rien. Pendant un parcours,
 * rien ne colle (styles.css, `parcours-actif`) : le compte redevient celui d'avant #1239.
 */
function basDuHaut() {
    const entete = document.querySelector('header.entete');
    let bas = entete ? Math.max(0, entete.getBoundingClientRect().bottom) : 0;
    ['.entete-bas', '.entete-rangee-sections', '#ortho-sous-navigation'].forEach(function (sel) {
        const el = document.querySelector(sel);
        if (!colle(el)) return;
        const r = el.getBoundingClientRect();
        if (r.height <= 0) return;
        bas = Math.max(bas, r.bottom, (parseFloat(getComputedStyle(el).top) || 0) + r.height);
    });
    return bas;
}

/** Vrai tant qu'une décision de la bande est en suspens (une image demandée, ou la fin d'un défilement attendue). */
function enAttente() {
    return attente !== 0 || report !== 0;
}

window.EnteteCompacte = { mesurer: mesurer, appliquer: appliquer, enAttente: enAttente, basDuHaut: basDuHaut };

})();
