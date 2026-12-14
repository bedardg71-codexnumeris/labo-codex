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

   Sécurité : aucun HTML écrit ; un écouteur passif de défilement, regroupé par requestAnimationFrame.
   =============================== */

(function () {
'use strict';

const CLASSE = 'entete-compacte';
const SEUIL_ENTREE = 120;
const SEUIL_SORTIE = 40;

let attente = 0;
let hauteurOuverte = 0;   // la bande du haut, non resserrée : mesurée tant qu'elle l'est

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
    const voulu = !!entete && colle(entete) && (actif ? y > SEUIL_SORTIE : y > SEUIL_ENTREE);
    if (!actif && entete) hauteurOuverte = entete.offsetHeight;
    if (voulu !== actif) {
        body.classList.toggle(CLASSE, voulu);
        // La hauteur rendue par la bande, en marge sous elle, lue et posée dans la même image : rien de ce qui suit ne
        // bouge à l'écran. Mesurée plutôt que tenue pour 32 px : la vue simple et l'orthopédagogie, sur iPhone, ont une
        // bande à deux rangées, de hauteur libre.
        entete.style.marginBottom = voulu ? Math.max(0, hauteurOuverte - entete.offsetHeight) + 'px' : '';
    }
    mesurer();
}

function demander() {
    if (!attente) attente = requestAnimationFrame(appliquer);
}

function demarrer() {
    window.addEventListener('scroll', demander, { passive: true });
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
    appliquer();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer);
else demarrer();

window.EnteteCompacte = { mesurer: mesurer, appliquer: appliquer };

})();
