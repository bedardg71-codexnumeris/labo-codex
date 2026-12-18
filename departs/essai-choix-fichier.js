/* ESSAI DU 18 DÉC. 2026 — à retirer avant toute fusion.
   Page d'observation : sur iPad, le sélecteur de fichiers remet-il à la page une COPIE du
   fichier choisi, comptée dans « Documents et données » du navigateur ? La page ne range
   rien (ni IndexedDB, ni localStorage) : tout ce que le navigateur écrit vient de lui. */
(function() {
    'use strict';

    var fichier = null;
    var journal = document.getElementById('journal');
    var choix = document.getElementById('choix');

    function heure() {
        return new Date().toLocaleTimeString('fr-CA', { hour12: false });
    }

    function taille(octets) {
        return (octets / 1e6).toFixed(1).replace('.', ',') + ' Mo';
    }

    function noter(ligne) {
        var texte = heure() + ' · ' + ligne;
        journal.textContent = (journal.textContent === 'Aucun fichier choisi.' ? '' : journal.textContent + '\n') + texte;
    }

    choix.addEventListener('change', function() {
        fichier = choix.files && choix.files[0] ? choix.files[0] : null;
        if (!fichier) { noter('Aucun fichier reçu.'); return; }
        noter('Fichier reçu : ' + taille(fichier.size) + ' (' + fichier.size + ' octets). Rien n\'a été lu ni rangé.');
    });

    document.getElementById('lire-debut').addEventListener('click', function() {
        if (!fichier) { noter('Choisis d\'abord un fichier.'); return; }
        fichier.slice(0, 16).arrayBuffer().then(function(tampon) {
            noter('16 premiers octets lus (' + tampon.byteLength + ' reçus) : le fichier est encore lisible.');
        }, function(e) {
            noter('Lecture refusée : ' + (e && e.name || 'erreur') + '.');
        });
    });

    document.getElementById('lire-tout').addEventListener('click', function() {
        if (!fichier) { noter('Choisis d\'abord un fichier.'); return; }
        noter('Lecture entière commencée…');
        var lecteur = new FileReader();
        lecteur.onload = function() {
            noter('Fichier lu en entier en mémoire : ' + taille(lecteur.result.byteLength) + ', puis relâché.');
            lecteur = null;
        };
        lecteur.onerror = function() { noter('Lecture entière refusée.'); };
        lecteur.readAsArrayBuffer(fichier);
    });

    document.getElementById('lacher').addEventListener('click', function() {
        fichier = null;
        choix.value = '';
        noter('Fichier lâché : la page ne le tient plus.');
    });

    /* Vider l'adresse de l'intérieur : sur iPad, la ligne « netlify.app » de Réglages ne rend
       pas l'espace d'un aperçu (mesuré deux fois le 18 déc.). Seule cette origine est touchée. */
    var BASES_CONNUES = ['MonitoragePedagogique', 'labo-codex-identite'];

    function supprimerBase(nom) {
        return new Promise(function(resoudre) {
            var demande = indexedDB.deleteDatabase(nom);
            demande.onsuccess = function() { resoudre(nom + ' : effacée'); };
            demande.onerror = function() { resoudre(nom + ' : refusée'); };
            demande.onblocked = function() { noter(nom + ' : retenue par un autre onglet, ferme-le.'); };
        });
    }

    function nomsDesBases() {
        if (!indexedDB.databases) return Promise.resolve(BASES_CONNUES);
        return indexedDB.databases().then(function(liste) {
            var noms = liste.map(function(b) { return b.name; }).filter(Boolean);
            BASES_CONNUES.forEach(function(n) { if (noms.indexOf(n) === -1) noms.push(n); });
            return noms;
        }, function() { return BASES_CONNUES; });
    }

    function viderLesCaches() {
        if (!window.caches) return Promise.resolve(0);
        return caches.keys().then(function(cles) {
            return Promise.all(cles.map(function(c) { return caches.delete(c); })).then(function() { return cles.length; });
        }, function() { return 0; });
    }

    document.getElementById('vider').addEventListener('click', function() {
        noter('Vidage de ' + location.host + ' commencé…');
        nomsDesBases().then(function(noms) {
            return Promise.all(noms.map(supprimerBase));
        }).then(function(bilans) {
            bilans.forEach(noter);
            try { localStorage.clear(); sessionStorage.clear(); } catch (e) { noter('Stockage local : refusé.'); }
            return viderLesCaches();
        }).then(function(nbCaches) {
            noter('Stockage local vidé, ' + nbCaches + ' cache(s) effacé(s). Terminé : ferme cet onglet, puis relis Réglages.');
        }, function(e) {
            noter('Vidage interrompu : ' + (e && e.name || 'erreur') + '.');
        });
    });
})();
