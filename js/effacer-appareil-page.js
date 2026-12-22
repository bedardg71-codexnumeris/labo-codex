/**
 * effacer-appareil-page.js — le script de `effacer.html`, la page À PART de « Effacer Luciole de cet appareil »
 * (1.284, 22 déc. 2026).
 *
 * POURQUOI UNE PAGE À PART (mesuré le 22 déc., Chromium) : depuis une page de l'application, `reserve_fsapi`
 * restait bloquée par une connexion ouverte, recharger recréait la base et 56 clés, et la moindre écriture
 * tardive (`db.setSync`) ou un second onglet remettaient des données. Cette page ne charge AUCUN script de
 * l'application : rien n'y réécrit. ⛔ Ne jamais y ajouter un script de l'application, ni un lien automatique
 * vers elle : l'ouvrir recrée une base vide.
 *
 * LA GARDE : la page n'efface que si elle trouve dans `sessionStorage` le jeton à usage unique que pose le clic
 * confirmé de l'étape 2 (js/effacer-appareil.js), et elle le retire AVANT tout. Ouverte par son adresse, un
 * favori, « Précédent » ou un rechargement, elle ne trouve rien et n'efface rien.
 *
 * LA LISTE DES BASES vit ICI, et seulement ici (`BASES_A_EFFACER`). Une version qui ajoute une base IndexedDB
 * sans l'y inscrire rougit `tests/unit/sentinelle-effacer-appareil-2026-12-22.test.js`, qui relève tous les
 * `indexedDB.open(` de js/. Les bases sont supprimées PAR LEUR NOM, jamais par `indexedDB.databases()` : en
 * `file://`, l'origine peut être partagée avec d'autres pages. `databases()` ne sert qu'à vérifier après coup.
 *
 * ⛔ Le succès ne s'affiche JAMAIS sans la vérification (`_cequiReste`).
 */
(function () {
    'use strict';

    // Les quatre bases de Luciole : données et productions reçues (js/db.js) ; clé de signature
    // (js/signature.js) ; lien vers le dossier d'archives (js/reserve.js) ; ancienne base (js/db.js).
    var BASES_A_EFFACER = ['MonitoragePedagogique', 'labo-codex-identite', 'reserve_fsapi', 'MonitorageFichiers'];

    // ⚠ Ces quatre noms sont aussi dans js/effacer-appareil.js : la sentinelle exige qu'ils soient les mêmes.
    var CLE_JETON = 'luciole_effacement_jeton';
    var CLE_AUTRE_ONGLET = 'luciole_effacement_autre_onglet';
    var NOM_CANAL = 'luciole-effacement';
    var CLE_SIGNAL = 'luciole_effacement_signal';

    var DUREE_JETON_MS = 60000;      // un jeton plus vieux n'est pas un clic qui vient d'avoir lieu
    var ATTENTE_ONGLETS_MS = 500;    // le temps, pour les autres onglets, de quitter l'application
    // En `file://` sous WebKit, le canal ne porte pas d'un onglet à l'autre (mesuré le 22 déc., 0 sur 3) : les autres
    // onglets relisent la clé `CLE_SIGNAL`, et un onglet en arrière-plan ne la relit qu'environ une fois par seconde.
    var ATTENTE_ONGLETS_FICHIER_MS = 2500;
    var GARDE_SUPPRESSION_MS = 5000; // par base : au-delà, la suppression est dite bloquée
    var ATTENTE_REPRISE_MS = 1000;

    function _attendre(ms) {
        return new Promise(function (resolve) { setTimeout(resolve, ms); });
    }

    /** Lit une clé de sessionStorage et la retire aussitôt. Rend l'objet, ou null. */
    function _lireEtRetirer(nomCle) {
        var brut = null;
        try {
            brut = sessionStorage.getItem(nomCle);
            sessionStorage.removeItem(nomCle);
        } catch (e) {
            return null;
        }
        if (!brut) return null;
        try {
            var objet = JSON.parse(brut);
            return objet && typeof objet === 'object' ? objet : null;
        } catch (e) {
            return null;
        }
    }

    function _jetonValide(jeton) {
        if (!jeton || typeof jeton.jeton !== 'string' || jeton.jeton.length < 16) return false;
        var age = Date.now() - Number(jeton.quand);
        return age >= 0 && age <= DUREE_JETON_MS;
    }

    function _poserTheme(source) {
        if (!source || typeof source.clair !== 'boolean') return;
        document.documentElement.classList.add(source.clair ? 'theme-clair' : 'theme-sombre');
    }

    function _montrer(etat) {
        ['en-cours', 'efface', 'echec', 'rien', 'autre-onglet'].forEach(function (nom) {
            var section = document.getElementById('etat-' + nom);
            if (section) section.hidden = nom !== etat;
        });
        document.documentElement.setAttribute('data-etat', etat);
        var titre = document.querySelector('#etat-' + etat + ' h1');
        if (titre && typeof titre.focus === 'function') titre.focus();
    }

    function _ouverteCommeFichier() {
        return window.location.protocol === 'file:';
    }

    function _prevenirLesAutresOnglets() {
        if (_ouverteCommeFichier()) {
            // La clé part avec `localStorage.clear()`, à la première passe.
            try { localStorage.setItem(CLE_SIGNAL, String(Date.now())); } catch (e) { /* la vérification dira ce qui reste */ }
        }
        if (typeof BroadcastChannel !== 'function') return;
        try {
            var canal = new BroadcastChannel(NOM_CANAL);
            canal.postMessage({ type: 'effacement-confirme' });
            setTimeout(function () { try { canal.close(); } catch (e) { /* rien à fermer */ } }, ATTENTE_ONGLETS_MS);
        } catch (e) {
            // Canal refusé : on continue sans (la vérification dira ce qui reste).
        }
    }

    function _viderLesStockages() {
        try { localStorage.clear(); } catch (e) { /* jugé par la vérification */ }
        try { sessionStorage.clear(); } catch (e) { /* idem */ }
    }

    /** @returns {Promise<boolean>} true seulement si le navigateur confirme la suppression dans le délai. */
    function _supprimerBase(nom) {
        return new Promise(function (resolve) {
            if (typeof indexedDB === 'undefined' || !indexedDB) { resolve(true); return; }
            var fini = false;
            function repondre(valeur) { if (!fini) { fini = true; resolve(valeur); } }
            var requete;
            try {
                requete = indexedDB.deleteDatabase(nom);
            } catch (e) {
                repondre(false);
                return;
            }
            requete.onsuccess = function () { repondre(true); };
            requete.onerror = function () { repondre(false); };
            // `onblocked` : une connexion est encore ouverte ailleurs. La suppression reste en attente et peut
            // encore aboutir ; c'est le délai de garde qui tranche.
            setTimeout(function () { repondre(false); }, GARDE_SUPPRESSION_MS);
        });
    }

    /** Cache Storage et service worker : aucun aujourd'hui ; gardés pour le futur mode hors ligne. */
    async function _viderCachesEtServiceWorker() {
        try {
            if ('caches' in self) {
                var noms = await caches.keys();
                await Promise.all(noms.map(function (nom) { return caches.delete(nom); }));
            }
        } catch (e) { /* jugé par la vérification */ }
        try {
            if (navigator.serviceWorker && typeof navigator.serviceWorker.getRegistrations === 'function') {
                var inscriptions = await navigator.serviceWorker.getRegistrations();
                await Promise.all(inscriptions.map(function (r) { return r.unregister(); }));
            }
        } catch (e) { /* jugé par la vérification */ }
    }

    /** Les bases de la liste que le navigateur dit encore là (vide si `databases()` n'existe pas). */
    async function _basesEncorePresentes() {
        try {
            if (typeof indexedDB === 'undefined' || !indexedDB || typeof indexedDB.databases !== 'function') return [];
            return (await indexedDB.databases())
                .map(function (b) { return b.name; })
                .filter(function (nom) { return BASES_A_EFFACER.indexOf(nom) !== -1; });
        } catch (e) {
            return [];   // `databases()` refusée : les réponses des suppressions font foi
        }
    }

    function _stockageNonVide(stockage) {
        try { return stockage().length > 0; } catch (e) { return true; }
    }

    /** Cache Storage ou service worker encore là. Refusés (file://) : rien n'a pu y être écrit. */
    async function _cachesOuServiceWorkerRestants() {
        var restes = [];
        try {
            if ('caches' in self && (await caches.keys()).length > 0) restes.push('caches');
        } catch (e) { /* refusé */ }
        try {
            if (navigator.serviceWorker && typeof navigator.serviceWorker.getRegistrations === 'function' &&
                (await navigator.serviceWorker.getRegistrations()).length > 0) restes.push('service worker');
        } catch (e) { /* refusé */ }
        return restes;
    }

    /** Ce qui reste après une passe. Vide = tout est parti. */
    async function _cequiReste(suppressions) {
        var bases = BASES_A_EFFACER.filter(function (nom, i) { return suppressions[i] !== true; });
        (await _basesEncorePresentes()).forEach(function (nom) {
            if (bases.indexOf(nom) === -1) bases.push(nom);
        });
        var restes = bases.map(function (nom) { return 'base ' + nom; });
        if (_stockageNonVide(function () { return localStorage; })) restes.push('localStorage');
        if (_stockageNonVide(function () { return sessionStorage; })) restes.push('sessionStorage');
        return restes.concat(await _cachesOuServiceWorkerRestants());
    }

    async function _unePasse() {
        _viderLesStockages();
        var suppressions = await Promise.all(BASES_A_EFFACER.map(_supprimerBase));
        await _viderCachesEtServiceWorker();
        // Une seconde fois : les suppressions ont attendu la fermeture des autres onglets, dont les dernières
        // écritures (`pagehide`) ont pu remettre des clés entre-temps.
        _viderLesStockages();
        return _cequiReste(suppressions);
    }

    var _enCours = false;
    async function _effacer() {
        if (_enCours) return;
        _enCours = true;
        _montrer('en-cours');
        try {
            _prevenirLesAutresOnglets();
            await _attendre(_ouverteCommeFichier() ? ATTENTE_ONGLETS_FICHIER_MS : ATTENTE_ONGLETS_MS);
            var restes = await _unePasse();
            if (restes.length > 0) {
                await _attendre(ATTENTE_REPRISE_MS);
                restes = await _unePasse();
            }
            if (restes.length > 0) {
                console.warn('[Effacer] Il reste : ' + restes.join(', '));
                _montrer('echec');
            } else {
                _montrer('efface');
            }
        } catch (e) {
            console.error('[Effacer] Effacement interrompu', e);
            _montrer('echec');
        } finally {
            _enCours = false;
        }
    }

    function _demarrer() {
        var jeton = _lireEtRetirer(CLE_JETON);
        var autreOnglet = _lireEtRetirer(CLE_AUTRE_ONGLET);
        var reessayer = document.getElementById('btn-reessayer');
        if (_jetonValide(jeton)) {
            _poserTheme(jeton);
            // « Réessayer » n'existe que dans une page qui a reçu le jeton : rechargée, elle n'efface plus.
            if (reessayer) reessayer.addEventListener('click', _effacer);
            _effacer();
            return;
        }
        if (autreOnglet) {
            // Un onglet de l'application, prévenu par le canal : ce qu'il gardait pour sa session part avec lui.
            _poserTheme(autreOnglet);
            try { sessionStorage.clear(); } catch (e) { /* rien à vider */ }
            _montrer('autre-onglet');
            return;
        }
        _montrer('rien');
    }

    _demarrer();
})();
