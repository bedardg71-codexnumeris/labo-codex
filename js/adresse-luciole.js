/* ===================================
   LE PASSAGE À app.luciole.education (consigne du 8 déc. 2026, jour J le 14 déc.)

   Le navigateur range les données par adresse : app.luciole.education s'ouvre vide. Le chemin des
   données est le codex : « Mettre à jour le codex » à l'ancienne adresse, « Ouvrir un codex… »
   à la nouvelle. Ce module ne déplace aucune donnée : il guide.

     - à l'ancienne adresse, un bandeau (#bandeau-demenagement) qui ne bloque rien, se replie,
       et revient à chaque visite (son repli n'est gardé nulle part) ;
     - à la nouvelle adresse, quand l'espace est vide (aucun trimestre réel, démo exclu, hors
       démo), l'accueil montre d'abord « Ouvrir un codex… » (js/accueil.js lit `ouvrirEnPremier`).

   Aucune redirection ici (netlify.toml : un 301 est retenu par les navigateurs).

   Les deux adresses vivent dans ADRESSES, et nulle part ailleurs : quand la migration sera finie,
   `migrationEnCours: false` éteint le bandeau et l'accueil d'arrivée d'un seul geste.

   Aperçu de PR et localhost : ni bandeau ni accueil changé, sauf si l'adresse est forcée par
   `?adresse=ancienne` ou `?adresse=nouvelle` (pour éprouver). Le forçage n'a aucun effet sur les
   deux vraies adresses.
   =================================== */

(function () {
    'use strict';

    const ADRESSES = Object.freeze({
        ancienne: 'app.codexnumeris.org',
        nouvelle: 'app.luciole.education',   // 10 déc. 2026 : luciole.org était pris ; luciole.education acheté par Grégoire (6 h 38)
        migrationEnCours: true   // rallumé après l'essai aller de Grégoire (10 déc. 2026, 11 h 47 : Safari à l'ancienne adresse vers Chrome à la nouvelle, « sans problème ») ; false éteint tout
    });

    /**
     * Quelle adresse est-ce ? Fonction pure.
     * @param {string} hote - location.hostname
     * @param {string} [recherche] - location.search (pour le forçage hors des vraies adresses)
     * @param {object} [adresses] - ADRESSES par défaut (les tests passent les leurs)
     * @returns {'ancienne'|'nouvelle'|'autre'}
     */
    function quelleAdresse(hote, recherche, adresses) {
        const a = adresses || ADRESSES;
        if (!a.migrationEnCours) return 'autre';
        const h = String(hote || '').toLowerCase();
        if (h === a.ancienne) return 'ancienne';
        if (h === a.nouvelle) return 'nouvelle';
        const force = lireForcage(recherche);
        return force || 'autre';
    }

    function lireForcage(recherche) {
        const m = /[?&]adresse=(ancienne|nouvelle)(?:&|$)/.exec(String(recherche || ''));
        return m ? m[1] : null;
    }

    /**
     * L'espace est-il vide ? Aucun trimestre réel (le démo ne compte pas). Fonction pure.
     * @param {Array} trimestres - la liste `trimestres` de la base
     * @param {boolean} [demoActif] - la démo est ouverte : on ne parle pas du codex par-dessus elle
     */
    function espaceVide(trimestres, demoActif) {
        if (demoActif) return false;
        const liste = Array.isArray(trimestres) ? trimestres : [];
        return !liste.some((t) => t && t.id && t.id !== 'demo' && !t.isDemo);
    }

    /** Le bandeau paraît-il ? Seulement à l'ancienne adresse. */
    function bandeauVisible(adresse) {
        return adresse === 'ancienne';
    }

    /** « Ouvrir un codex… » en premier à l'accueil ? À la nouvelle adresse, l'espace vide. */
    function accueilOuvrirEnPremier(adresse, vide) {
        return adresse === 'nouvelle' && !!vide;
    }

    /* ------------------------- Ce que lit la page ------------------------- */

    function adresseCourante() {
        try { return quelleAdresse(window.location.hostname, window.location.search); } catch (e) { return 'autre'; }
    }

    function espaceVideCourant() {
        try {
            if (typeof db === 'undefined' || !db || typeof db.getSync !== 'function') return false;
            return espaceVide(db.getSync('trimestres', []), db.getSync('demo-actif', null) === 'true');
        } catch (e) { return false; }
    }

    /** Pour js/accueil.js : le bloc d'arrivée, ou '' (le plus souvent). */
    function genererArrivee() {
        if (!accueilOuvrirEnPremier(adresseCourante(), espaceVideCourant())) return '';
        return `
        <section class="arrivee-luciole carte" aria-labelledby="arrivee-luciole-phrase">
            <p id="arrivee-luciole-phrase" class="arrivee-luciole-phrase">Tu arrives de ${ADRESSES.ancienne}&nbsp;? Ouvre le codex que tu viens d’y mettre à jour.</p>
            <button type="button" class="btn btn-principal arrivee-luciole-bouton" data-action="Codex.actionOuvrir">Ouvrir un codex…</button>
        </section>`;
    }

    /* ------------------------------ Le bandeau ------------------------------ */

    let replie = false;   // mémoire de la page seulement : le bandeau revient déplié à chaque visite

    function appliquerRepli(bandeau) {
        bandeau.classList.toggle('est-replie', replie);
        const bouton = bandeau.querySelector('.bandeau-demenagement-replier');
        if (bouton) {
            bouton.setAttribute('aria-expanded', replie ? 'false' : 'true');
            bouton.textContent = replie ? 'Afficher' : 'Replier';
        }
    }

    function basculerBandeauDemenagement() {
        const bandeau = document.getElementById('bandeau-demenagement');
        if (!bandeau) return;
        replie = !replie;
        appliquerRepli(bandeau);
    }

    function afficherBandeau() {
        const bandeau = document.getElementById('bandeau-demenagement');
        if (!bandeau) return;
        const visible = bandeauVisible(adresseCourante());
        bandeau.classList.toggle('u-hide', !visible);
        if (visible) appliquerRepli(bandeau);
    }

    window.AdresseLuciole = {
        ADRESSES: ADRESSES,
        quelleAdresse: quelleAdresse,
        espaceVide: espaceVide,
        bandeauVisible: bandeauVisible,
        accueilOuvrirEnPremier: accueilOuvrirEnPremier,
        adresseCourante: adresseCourante,
        genererArrivee: genererArrivee,
        afficherBandeau: afficherBandeau
    };
    window.basculerBandeauDemenagement = basculerBandeauDemenagement;

    if (typeof document !== 'undefined' && document && typeof document.addEventListener === 'function') {
        if (document.readyState === 'loading' || window.scriptsEnChargement) document.addEventListener('DOMContentLoaded', afficherBandeau);
        else afficherBandeau();
    }
})();
