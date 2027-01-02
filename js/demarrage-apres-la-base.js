/**
 * LE CHARGEUR : LES MODULES S'EXÉCUTENT UNE FOIS LA BASE LISIBLE (1.294, lot A ; #1363)
 *
 * Dans index.html, seuls `version.js`, `js/db.js` et ce fichier ont une balise active. Toutes les autres sont
 * inertes (`type="text/luciole"`) : le navigateur ne les télécharge pas et ne les exécute pas, donc la page se
 * dessine sans les attendre, et `js/db.js` ouvre la base pendant ce temps. Quand la base est lisible
 * (`auDbPret`), ce fichier crée une balise active par balise inerte, dans l'ordre du document.
 *
 * Ce que les modules voient reste ce qu'ils voyaient avant le chargeur :
 *   - `document.readyState` répond « loading » tant qu'ils ne sont pas tous exécutés ;
 *   - `DOMContentLoaded` leur arrive une seule fois, après le dernier d'entre eux (celui du navigateur, parti
 *     avant eux, est retenu ici et n'atteint aucun écouteur).
 * Aucun module ne peut donc lire ni écrire la base avant `db-ready`, quel que soit le navigateur.
 *
 * Ce qu'il ne fait PAS, à dessein : démarrer sans la base. Les modules liraient du vide et écriraient par-dessus
 * (#1363). Si la base ne répond pas, un message le dit (`#demarrageBaseMuette`, dans index.html), et le démarrage
 * reprend dès qu'elle répond.
 *
 * L'événement `load` du navigateur ne se retient pas. S'il part avant les modules (base lente), il leur est
 * réémis après le `DOMContentLoaded` : un écouteur de `load` posé par un module part donc toujours, une fois.
 */
(function () {
    'use strict';

    var TYPE_INERTE = 'text/luciole';
    var DELAI_MESSAGE_MS = 10000;   // sans `db-ready` après ce temps, le message paraît

    var retenu = true;        // vrai tant que les modules ne sont pas tous exécutés
    var lance = false;        // les balises actives ne se créent qu'une fois
    var chargee = document.readyState === 'complete';   // l'événement `load` du navigateur est-il déjà passé ?

    // 1. Retenir la page : `readyState` et `DOMContentLoaded`.
    Object.defineProperty(document, 'readyState', {
        configurable: true,
        get: function () { return 'loading'; }
    });
    window.addEventListener('DOMContentLoaded', function (evenement) {
        if (retenu) evenement.stopImmediatePropagation();
    }, true);

    // `load` : noté, jamais retenu (voir `terminer`).
    window.addEventListener('load', function () { chargee = true; });

    // 2. Le message « la base ne répond pas ». Il ne dépend d'aucun module.
    var minuterieMessage = null;

    function elementMessage() { return document.getElementById('demarrageBaseMuette'); }

    function montrerMessage() {
        if (lance) return;
        var message = elementMessage();
        if (message) message.hidden = false;
    }

    function retirerMessage() {
        if (minuterieMessage !== null) { clearTimeout(minuterieMessage); minuterieMessage = null; }
        var message = elementMessage();
        if (message) message.hidden = true;
    }

    var boutonRecharger = document.getElementById('demarrageBaseMuetteRecharger');
    if (boutonRecharger) {
        boutonRecharger.addEventListener('click', function () { window.location.reload(); });
    }

    // 1.322 : tant qu'un autre onglet sert Luciole (en tête de js/db.js), la base ne s'ouvre pas ici, à dessein :
    // le délai ne court qu'à partir du moment où cet onglet a la main.
    var ongletPret = (window.ongletUnique && window.ongletUnique.pret) ? window.ongletUnique.pret : Promise.resolve();
    ongletPret.then(function () {
        if (!lance) minuterieMessage = setTimeout(montrerMessage, DELAI_MESSAGE_MS);
    });
    // `db.init()` a rejeté (js/db.js) : inutile d'attendre le délai.
    window.addEventListener('db-echec', montrerMessage);
    if (window.dbEchec === true) montrerMessage();

    // 3. Les modules, dans l'ordre, une fois la base lisible.
    function terminer() {
        retenu = false;
        delete document.readyState;   // rend la vraie valeur du navigateur
        document.dispatchEvent(new Event('DOMContentLoaded', { bubbles: true }));
        // Base lente : le `load` du navigateur est parti AVANT les modules, qui l'attendent encore (ils ont lu
        // « loading »). Il leur est réémis, une fois. Base rapide : les balises actives retiennent le `load` du
        // navigateur, qui part de lui-même après elles ; rien à réémettre.
        if (chargee) window.dispatchEvent(new Event('load'));
    }

    function lancerLesModules() {
        if (lance) return;
        lance = true;
        retirerMessage();

        var inertes = Array.prototype.slice.call(document.querySelectorAll('script[type="' + TYPE_INERTE + '"][src]'));
        if (inertes.length === 0) { terminer(); return; }

        var restants = inertes.length;
        var fragment = document.createDocumentFragment();
        function fini() {
            restants -= 1;
            if (restants === 0) terminer();
        }
        inertes.forEach(function (inerte) {
            var adresse = inerte.getAttribute('src');
            var active = document.createElement('script');
            active.async = false;   // exécution dans l'ordre d'insertion
            active.onload = fini;
            active.onerror = function () {
                // Comme une balise ordinaire qui ne se charge pas : on le dit, et la suite continue.
                console.error('[Démarrage] script non chargé : ' + adresse);
                fini();
            };
            active.src = adresse;
            fragment.appendChild(active);
        });
        document.body.appendChild(fragment);
    }

    if (typeof window.auDbPret === 'function') {
        window.auDbPret(lancerLesModules);
    } else {
        // `js/db.js` ne s'est pas chargé : rien ne peut démarrer, et le message le dit sans attendre.
        console.error('[Démarrage] js/db.js absent : la base ne peut pas s\'ouvrir.');
        montrerMessage();
    }
})();
