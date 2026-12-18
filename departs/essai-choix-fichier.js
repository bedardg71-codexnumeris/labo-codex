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
})();
