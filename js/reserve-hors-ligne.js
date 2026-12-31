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
 *
 * RESTER À JOUR (lot B). Le service worker sert la réserve AVANT le réseau : recharger la page rend donc
 * l'ancienne version tant que la nouvelle attend. Trois conséquences, tenues ici :
 *  - une version neuve ne s'annonce (événement `luciole:version-prete`, lu par js/init-inline.js) que lorsqu'elle
 *    est ENTIÈREMENT en réserve : alors seulement « Recharger » peut la rendre ;
 *  - « Recharger » (`activerPuisRecharger`) active la version en attente, PUIS recharge ;
 *  - quand un autre onglet a activé la version neuve, celui-ci garde sa page et l'annonce : jamais de
 *    rechargement d'office, du travail peut être en cours.
 *
 * LE JOURNAL DES INSTALLATIONS (26 déc. 2026). Le service worker note chaque tentative d'installation d'une
 * version (scripts/sw-gabarit.js). La page lit ce journal et le met en lignes pour le rapport de bug : c'est le
 * seul endroit où une installation lente, interrompue ou refusée se voit.
 */
(function () {
    'use strict';

    const HOTE_RESERVE = 'app.luciole.education';   // la même adresse que le compteur de pages (js/mesure-usage.js)
    const HOTES_DE_BANC = ['localhost'];   // les bancs de la réserve ; les autres bancs servent l'arbre du dépôt, sans sw.js, sur 127.0.0.1
    const SERVICE_WORKER = 'sw.js';
    const DELAI_REPONSE_MS = 3000;
    const PREFIXE_RESERVES = 'luciole-reserve-';   // le même préfixe que dans scripts/sw-gabarit.js
    const RESERVE_JOURNAL = 'luciole-journal-des-installations';   // le même nom que dans scripts/sw-gabarit.js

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

    /** Une entrée de service (`__reserve/…`) d'une réserve ; `null` si elle manque ou ne se lit pas. */
    async function lireEntree(nomReserve, entree) {
        try {
            const adresse = new URL('__reserve/' + entree, window.location.href).href;
            const reponse = await caches.match(adresse, { cacheName: nomReserve });
            return reponse ? await reponse.json() : null;
        } catch (e) {
            return null;
        }
    }

    /**
     * La version neuve entièrement en réserve, LUE par la page (30 déc. 2026) : jamais demandée au service worker.
     * Le service worker compte ses fichiers à la fin de l'installation, puis écrit `complet: true` ; `anciens` ne s'écrit
     * qu'à son activation.
     * @returns {Promise<{beta: string, build: string, activee: boolean}|null>} `null` : rien de plus neuf que la page
     */
    async function versionNeuveEnReserve() {
        const completes = [];
        for (const nom of await caches.keys()) {
            if (!nom.startsWith(PREFIXE_RESERVES)) continue;
            const lu = await lireEntree(nom, 'etat');
            if (lu && lu.complet && lu.build) completes.push({ nom: nom, etat: lu });
        }
        const mienne = completes.find((r) => r.etat.build === window.BUILD_ID);
        // L'ancienne réserve survit à une activation : plus vieille que celle de la page, elle n'est pas neuve.
        const neuve = completes
            .filter((r) => r.etat.build !== window.BUILD_ID && (!mienne || r.etat.debut > mienne.etat.debut))
            .sort((a, b) => b.etat.debut - a.etat.debut)[0];
        if (!neuve) return null;
        return { beta: neuve.etat.beta, build: neuve.etat.build, activee: !!(await lireEntree(neuve.nom, 'anciens')) };
    }

    /**
     * Annonce une version entièrement en réserve qui n'est pas celle de la page : elle attend, ou elle sert déjà
     * (activée par un autre onglet, ou installée pendant une première visite).
     *
     * 30 déc. 2026 : l'iPad de Grégoire avait la 1.313.0 au complet, et rien ne l'annonçait. La page demandait son état au
     * service worker en attente ; sans réponse de lui, elle se taisait. Elle lit maintenant la réserve elle-même.
     */
    async function annoncerSiUneAutreVersionEstPrete(inscrit) {
        if (!inscrit) return;
        let neuve = null;
        try {
            neuve = await versionNeuveEnReserve();
        } catch (e) {
            return;   // réserves illisibles : la prochaine vérification réessaiera
        }
        // Ni activée ni en attente : « Recharger » ne la rendrait pas.
        if (!neuve || (!neuve.activee && !inscrit.waiting)) return;
        window.dispatchEvent(new CustomEvent('luciole:version-prete', {
            detail: { beta: neuve.beta, build: neuve.build, enAttente: !neuve.activee },
        }));
    }

    function surveiller(inscrit) {
        annoncerSiUneAutreVersionEstPrete(inscrit);   // une version attendait déjà à l'ouverture
        inscrit.addEventListener('updatefound', function () {
            const neuf = inscrit.installing;
            if (!neuf) return;
            neuf.addEventListener('statechange', function () {
                relireLeJournal();
                if (neuf.state === 'installed' || neuf.state === 'activated') annoncerSiUneAutreVersionEstPrete(inscrit);
            });
        });
    }

    let journalLu = [];   // la dernière lecture, pour le rapport de bug, qui s'écrit sans attendre

    /** Les tentatives d'installation notées par le service worker, de la plus ancienne à la plus récente. */
    async function journal() {
        if (!estPossible()) return [];
        try {
            const adresse = new URL('__reserve/journal', window.location.href).href;
            const reponse = await caches.match(adresse, { cacheName: RESERVE_JOURNAL });
            const lu = reponse ? await reponse.json() : [];
            return Array.isArray(lu) ? lu.filter(Boolean) : [];
        } catch (e) {
            return [];
        }
    }

    function relireLeJournal() {
        return journal().then(function (lu) { journalLu = lu; return lu; });
    }

    function direDuree(ms) {
        const secondes = Math.max(0, Math.round(ms / 1000));
        if (secondes < 60) return secondes + ' s';
        return Math.floor(secondes / 60) + ' min ' + (secondes % 60) + ' s';
    }

    /**
     * Le journal en lignes, pour le rapport de bug : la tentative la plus récente d'abord. Une tentative restée
     * « en cours » n'a jamais fini : interrompue par le navigateur, sauf la plus récente, qui tourne peut-être encore.
     * @returns {string[]} aucune ligne quand le journal est vide
     */
    function direLeJournal(tentatives, maintenant) {
        const liste = Array.isArray(tentatives) ? tentatives : journalLu;
        const present = typeof maintenant === 'number' ? maintenant : Date.now();
        return liste.map(function (t, rang) {
            const quand = new Date(t.debut).toLocaleString('fr-CA');
            const avancement = (t.ranges || 0) + ' fichiers sur ' + (t.sur || '?');
            let issue;
            if (t.issue === 'complete') {
                issue = 'complète en ' + direDuree(t.fin - t.debut);
            } else if (t.issue === 'echec') {
                issue = 'échec après ' + direDuree(t.fin - t.debut) + ', ' + avancement + ' (' + (t.motif || 'motif inconnu') + ')';
            } else if (rang === liste.length - 1) {
                issue = 'en cours ou interrompue, ' + avancement + ', commencée il y a ' + direDuree(present - t.debut);
            } else {
                issue = 'interrompue, ' + avancement;
            }
            return 'build ' + t.build + ' (' + (t.beta || '?') + '), ' + quand + ' : ' + issue;
        }).reverse();
    }

    let rechargementDemande = false;

    /**
     * « Recharger » : active la version en attente, PUIS recharge. Sans version en attente (ou sans réserve),
     * un rechargement simple.
     */
    async function activerPuisRecharger() {
        const inscrit = await inscription();
        const attente = inscrit && inscrit.waiting;
        if (!attente) {
            window.location.reload();
            return;
        }
        if (rechargementDemande) return;
        rechargementDemande = true;
        const recharger = function () { window.location.reload(); };
        // Le rechargement part quand la version neuve a pris la main ; la garde couvre un service worker muet.
        const garde = setTimeout(recharger, 5000);
        attente.addEventListener('statechange', function () {
            if (attente.state === 'activated') { clearTimeout(garde); recharger(); }
        });
        attente.postMessage({ type: 'activer' });
    }

    /** Demande au navigateur de relire `sw.js`. Une version neuve s'installe en arrière-plan, puis s'annonce. */
    async function verifier() {
        const inscrit = await inscription();
        if (!inscrit) return;
        // Avant `update()`, qui attend le réseau : une version déjà en réserve n'a pas à l'attendre.
        annoncerSiUneAutreVersionEstPrete(inscrit);
        try {
            await inscrit.update();
        } catch (e) {
            // Pas de réseau, ou `sw.js` refusé : la prochaine vérification réessaiera.
        }
        // Une version déjà en attente ne redéclenche pas `updatefound` : sans cette relecture, une annonce manquée
        // l'était pour toute la vie de l'onglet (29 déc. 2026).
        await annoncerSiUneAutreVersionEstPrete(inscrit);
        relireLeJournal();
    }

    async function inscrire() {
        if (!estPossible()) return null;
        // Avant `register()`, qui attend le réseau : une version déjà en réserve n'a pas à l'attendre.
        inscription().then(annoncerSiUneAutreVersionEstPrete);
        try {
            // `updateViaCache: 'none'` : `sw.js` ne se lit jamais dans le cache HTTP (netlify.toml le sert aussi `no-cache`).
            const inscrit = await navigator.serviceWorker.register(SERVICE_WORKER, { updateViaCache: 'none' });
            surveiller(inscrit);
            relireLeJournal();
            return inscrit;
        } catch (e) {
            console.warn('[Réserve] service worker non inscrit :', e && e.message);
            return null;
        }
    }

    if (estPossible()) {
        // Un autre onglet a activé une version neuve : cette page garde la sienne, et le dit.
        navigator.serviceWorker.addEventListener('controllerchange', function () {
            if (rechargementDemande) return;
            inscription().then(annoncerSiUneAutreVersionEstPrete);
        });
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
        verifier: verifier,
        activerPuisRecharger: activerPuisRecharger,
        journal: journal,
        relireLeJournal: relireLeJournal,
        direLeJournal: direLeJournal,
        _demander: demander,
        _inscription: inscription,
    };

    inscrireAuRepos();
})();
