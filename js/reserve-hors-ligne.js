/**
 * LA RÉSERVE HORS LIGNE, CÔTÉ PAGE (1.292, 23 déc. 2026)
 *
 * Inscrit le service worker (`sw.js`, écrit par scripts/construire-publication.mjs à partir de
 * scripts/sw-gabarit.js) qui garde les fichiers de l'application : après une ouverture en ligne complète,
 * Luciole rouvre sans réseau. Les données ne bougent pas : le service worker ne garde que le code.
 *
 * OÙ IL S'INSTALLE (supposition S1 de la consigne) : à l'adresse de l'application seulement, et sur
 * `localhost` pour les bancs. Jamais en `file://` (rien à garder : les fichiers sont déjà là), jamais sur un
 * aperçu `*.netlify.app` ni à l'ancienne adresse : une réserve y garderait une version d'essai.
 *
 * QUAND : après le démarrage, au repos. L'inscription ne retarde pas l'écran ; le service worker télécharge
 * ensuite ses fichiers en arrière-plan, la plupart repris du cache du navigateur.
 */
(function () {
    'use strict';

    const HOTE_RESERVE = 'app.luciole.education';   // la même adresse que le compteur de pages (js/mesure-usage.js)
    const HOTES_DE_BANC = ['localhost'];   // les bancs de la réserve ; les autres bancs servent l'arbre du dépôt, sans sw.js, sur 127.0.0.1
    const SERVICE_WORKER = 'sw.js';
    const DELAI_REPONSE_MS = 3000;

    /** La réserve a-t-elle sa place à cette adresse ? */
    function estPermise(lieu) {
        const l = lieu || window.location;
        const hote = String(l.hostname || '').toLowerCase();
        if (l.protocol === 'https:') return hote === HOTE_RESERVE;
        return l.protocol === 'http:' && HOTES_DE_BANC.indexOf(hote) !== -1;
    }

    function estPossible() {
        return 'serviceWorker' in navigator && 'caches' in window && estPermise();
    }

    /** Pose une question à un service worker ; `null` s'il ne répond pas à temps. */
    function demander(worker, message) {
        return new Promise(function (resolve) {
            if (!worker) { resolve(null); return; }
            const canal = new MessageChannel();
            const garde = setTimeout(function () { resolve(null); }, DELAI_REPONSE_MS);
            canal.port1.onmessage = function (evenement) {
                clearTimeout(garde);
                resolve(evenement.data || null);
            };
            try {
                worker.postMessage(message, [canal.port2]);
            } catch (e) {
                clearTimeout(garde);
                resolve(null);
            }
        });
    }

    async function inscription() {
        if (!estPossible()) return null;
        try {
            return (await navigator.serviceWorker.getRegistration()) || null;
        } catch (e) {
            return null;
        }
    }

    /**
     * L'état de la réserve, VÉRIFIÉ par le service worker actif (il compte ses fichiers).
     * @returns {Promise<{complet: boolean, build: (string|undefined), beta: (string|undefined)}|null>}
     *   `null` là où la réserve n'a pas sa place (file://, aperçu, navigateur sans service worker).
     */
    async function etat() {
        if (!estPossible()) return null;
        const inscrit = await inscription();
        const reponse = inscrit && inscrit.active ? await demander(inscrit.active, { type: 'etat' }) : null;
        return reponse ? reponse : { complet: false };
    }

    async function inscrire() {
        if (!estPossible()) return null;
        try {
            // `updateViaCache: 'none'` : `sw.js` ne se lit jamais dans le cache HTTP (netlify.toml le sert aussi `no-cache`).
            return await navigator.serviceWorker.register(SERVICE_WORKER, { updateViaCache: 'none' });
        } catch (e) {
            console.warn('[Réserve] service worker non inscrit :', e && e.message);
            return null;
        }
    }

    function inscrireAuRepos() {
        if (!estPossible()) return;
        const lancer = function () {
            if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(inscrire, { timeout: 10000 });
            else setTimeout(inscrire, 3000);   // Safari n'a pas requestIdleCallback
        };
        if (document.readyState === 'complete') lancer();
        else window.addEventListener('load', lancer, { once: true });
    }

    window.reserveHorsLigne = {
        HOTE_RESERVE: HOTE_RESERVE,
        estPermise: estPermise,
        estPossible: estPossible,
        etat: etat,
        _demander: demander,
        _inscription: inscription,
    };

    inscrireAuRepos();
})();
