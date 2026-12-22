/* ===============================
   MODULE CHARGEMENT-DIFFERE — Dire qu'on est encore en train de charger les scripts
   Date : 22 décembre 2026 (machines modestes, piste A ; consigne du 20 déc.)

   Vocation
     Les scripts d'index.html portent tous `defer` : le navigateur lit toute la page d'un trait, puis les exécute
     dans l'ordre, sans recalculer les styles entre deux fichiers (mesuré le 20 déc. : 520 passes, ~6 s sur une
     machine quatre fois plus lente).

     Effet de bord de `defer` : pendant qu'un script différé s'exécute, `document.readyState` vaut déjà
     « interactive », plus « loading ». Le motif courant
         if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
     lancerait donc `init` tout de suite, au milieu du chargement, avant les modules qui suivent. Ce fichier, chargé
     le PREMIER, tient le témoin `window.scriptsEnChargement` : vrai jusqu'à DOMContentLoaded, faux ensuite. Les
     modules le lisent à côté de `readyState` et gardent ainsi l'ordre de démarrage d'avant `defer`.

     Sans ce fichier (bancs Vitest qui chargent un module seul), le témoin est `undefined` : le motif retombe sur
     `readyState`, comme avant.

   Sécurité : aucun HTML écrit, aucune donnée lue.
   =============================== */

(function () {
'use strict';

window.scriptsEnChargement = document.readyState !== 'complete';

function finDuChargement() {
    window.scriptsEnChargement = false;
}

if (window.scriptsEnChargement) {
    // En capture sur `document`, et posé le premier : passe avant les écouteurs des modules.
    document.addEventListener('DOMContentLoaded', finDuChargement, true);
    // Filet : si DOMContentLoaded est déjà passé (script injecté après coup), `load` rend la main.
    window.addEventListener('load', finDuChargement);
}
})();
