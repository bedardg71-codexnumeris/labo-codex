/* MESURE SEULEMENT (19 déc. 2026) — branche `mesure/legende-tampons-ipad`, jamais fusionnée.
 * Rejoue la chaîne de la légende des tampons du PDF de rétroaction (tamponEnDataURL, puis la case de 28 px de
 * renderColonneTampons, puis html2canvas à l'échelle 2 dans un conteneur hors écran de 816 px), avec l'ancienne
 * rasterisation et la nouvelle (PR 172), et mesure la taille du dessin obtenu. Aucune donnée lue ni écrite. */
(function () {
    'use strict';
    var TEINTE = '#3b82f6';
    var ECHELLE = 2;          // SYNTH_RASTER_SCALE
    var LARGEUR_PAGE = 816;   // SYNTH_PAGE_W
    var COTE = 256;           // COTE_ICONE_LEGENDE de la PR 172
    var ANCIEN_DESSIN = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">\n  <title>Identification</title>\n  <circle cx="12" cy="12" r="9"/>\n  <path d="M7.05 12H12M9.75 9.75L12 12L9.75 14.25"/>\n  <circle cx="15.6" cy="12" r="2.1" fill="currentColor" stroke="none"/>\n</svg>';

    function charger(src) {
        return new Promise(function (resolve) {
            var img = new Image();
            img.onload = function () { resolve(img); };
            img.onerror = function () { resolve(null); };
            img.src = src;
        });
    }
    function texteDe(adresse) { return fetch(adresse).then(function (r) { return r.text(); }); }
    function enDonnee(svg) { return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg))); }

    function boiteAlpha(canvas) {
        var d = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
        var x0 = canvas.width, y0 = canvas.height, x1 = -1, y1 = -1;
        for (var y = 0; y < canvas.height; y++) for (var x = 0; x < canvas.width; x++) {
            if (d[(y * canvas.width + x) * 4 + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        }
        return x1 < 0 ? null : { l: x1 - x0 + 1, h: y1 - y0 + 1 };
    }
    function boiteNonBlanche(canvas, gx, gy, gl, gh) {
        var d = canvas.getContext('2d').getImageData(gx, gy, gl, gh).data;
        var x0 = gl, y0 = gh, x1 = -1, y1 = -1;
        for (var y = 0; y < gh; y++) for (var x = 0; x < gl; x++) {
            var i = (y * gl + x) * 4;
            if (d[i] < 235 || d[i + 1] < 235 || d[i + 2] < 235) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        }
        return x1 < 0 ? null : { x: x0, y: y0, l: x1 - x0 + 1, h: y1 - y0 + 1 };
    }

    function ancienne(img) {
        var c = document.createElement('canvas');
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        var ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0);
        ctx.globalCompositeOperation = 'source-in'; ctx.fillStyle = TEINTE; ctx.fillRect(0, 0, c.width, c.height);
        return c;
    }
    function nouvelle(img) {
        var grand = Math.max(img.naturalWidth, img.naturalHeight);
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.naturalWidth * COTE / grand));
        c.height = Math.max(1, Math.round(img.naturalHeight * COTE / grand));
        var ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, c.width, c.height);
        ctx.globalCompositeOperation = 'source-in'; ctx.fillStyle = TEINTE; ctx.fillRect(0, 0, c.width, c.height);
        return c;
    }

    /** La case de la légende, dans un conteneur hors écran comme `ajouterPageSynthese`, puis html2canvas. */
    function rendre(dataUrl) {
        var conteneur = document.createElement('div');
        conteneur.style.cssText = 'position: fixed; left: -10000px; top: 0; width: ' + LARGEUR_PAGE + 'px; pointer-events: none;';
        var cible = document.createElement('div');
        cible.style.cssText = 'width: ' + LARGEUR_PAGE + 'px; height: 60px; background: #ffffff; padding: 10px; box-sizing: border-box;';
        var grille = document.createElement('div');
        grille.style.cssText = 'display: grid; grid-template-columns: 32px 1fr; gap: 6px; align-items: start;';
        var boite = document.createElement('div');
        boite.style.cssText = 'position: relative; width: 28px; height: 28px;';
        var image = document.createElement('img');
        image.alt = ''; image.style.cssText = 'width: 28px; height: 28px; display: block;';
        image.src = dataUrl;
        boite.appendChild(image); grille.appendChild(boite); grille.appendChild(document.createElement('div'));
        cible.appendChild(grille); conteneur.appendChild(cible); document.body.appendChild(conteneur);
        return html2canvas(cible, { scale: ECHELLE, backgroundColor: '#ffffff', useCORS: true, logging: false, width: LARGEUR_PAGE, height: 60 })
            .then(function (canvas) {
                document.body.removeChild(conteneur);
                // La case de 28 px commence à 10 px du bord (le remplissage) ; on lit un peu plus large.
                var b = boiteNonBlanche(canvas, 0, 0, 80 * ECHELLE, 60 * ECHELLE);
                return { canvas: canvas, boite: b };
            }, function (e) { document.body.removeChild(conteneur); return { canvas: null, boite: null, erreur: String(e && e.message || e) }; });
    }

    function agrandi(canvas) {
        var c = document.createElement('canvas');
        c.width = 80 * ECHELLE * 4; c.height = 60 * ECHELLE * 4;
        var ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
        ctx.drawImage(canvas, 0, 0, 80 * ECHELLE, 60 * ECHELLE, 0, 0, c.width, c.height);
        return c;
    }

    async function mesurer() {
        var svgId = await texteDe('autocollants/operations/identification.svg');
        var cas = [
            { nom: 'a. Identification, fichier SVG 24 px', src: 'autocollants/operations/identification.svg' },
            { nom: 'b. Identification, SVG 24 px en donnée', src: enDonnee(svgId) },
            { nom: 'c. Identification, SVG 800 px en donnée', src: enDonnee(svgId.replace('width="24" height="24"', 'width="800px" height="800px"')) },
            { nom: 'd. Transition, fichier SVG 24 px', src: 'autocollants/analyse/transition.svg' },
            { nom: 'e. Ancien dessin à soi (SVG 24 px, trait 2, en donnée)', src: enDonnee(ANCIEN_DESSIN) }
        ];
        // f. Le chemin d'un dessin importé : `imageVersBase64` (travaux-outils.js) en fait une PNG de 256 px, que la
        // légende relit ensuite. Si le dessin y est déjà minuscule, le défaut naît à l'import, pas dans la légende.
        var imgSvg = await charger(enDonnee(svgId));
        if (imgSvg && imgSvg.naturalWidth) {
            var cImport = document.createElement('canvas'); cImport.width = 256; cImport.height = 256;
            cImport.getContext('2d').drawImage(imgSvg, 0, 0, 256, 256);
            cas.push({ nom: 'f. Identification passée par l’import (PNG 256 px)', src: cImport.toDataURL('image/png') });
        }
        var lignes = [];
        var rendus = document.getElementById('rendus');
        for (var i = 0; i < cas.length; i++) {
            var img = await charger(cas[i].src);
            var variantes = [['ancien code', ancienne], ['nouveau code', nouvelle]];
            for (var v = 0; v < variantes.length; v++) {
                var ligne = { cas: cas[i].nom, variante: variantes[v][0] };
                if (!img || !img.naturalWidth) { ligne.erreur = 'image non chargée'; lignes.push(ligne); continue; }
                var c = variantes[v][1](img);
                var a = boiteAlpha(c);
                var r = await rendre(c.toDataURL('image/png'));
                ligne.naturel = img.naturalWidth + ' x ' + img.naturalHeight;
                ligne.canevas = c.width + ' x ' + c.height;
                ligne.dessin = a ? a.l + ' x ' + a.h : 'vide';
                ligne.rendu = r.boite ? r.boite.l + ' x ' + r.boite.h + ' à (' + r.boite.x + ',' + r.boite.y + ')' : (r.erreur || 'rien de dessiné');
                ligne.largeurRendue = r.boite ? r.boite.l : 0;
                lignes.push(ligne);
                if (r.canvas) {
                    var p = document.createElement('p'); p.textContent = cas[i].nom + ' · ' + variantes[v][0];
                    rendus.appendChild(p); rendus.appendChild(agrandi(r.canvas));
                }
            }
        }
        return lignes;
    }

    function afficher(lignes) {
        var attendu = 28 * ECHELLE;   // la case rendue
        var petit = function (l) { return !l.erreur && l.largeurRendue < attendu * 0.5; };
        var table = document.createElement('table');
        var tete = document.createElement('tr');
        ['Cas', 'Code', 'Taille propre', 'Canevas', 'Dessin dans le canevas', 'Dessin rendu (case de ' + attendu + ' px)', 'Lecture'].forEach(function (t) {
            var th = document.createElement('th'); th.textContent = t; tete.appendChild(th);
        });
        table.appendChild(tete);
        lignes.forEach(function (l) {
            var tr = document.createElement('tr');
            [l.cas, l.variante, l.naturel || '', l.canevas || '', l.dessin || '', l.rendu || l.erreur || ''].forEach(function (t) {
                var td = document.createElement('td'); td.textContent = t; tr.appendChild(td);
            });
            var lecture = document.createElement('td');
            lecture.textContent = l.erreur ? l.erreur : (petit(l) ? 'MINUSCULE' : 'pleine taille');
            lecture.className = petit(l) ? 'petit' : 'bien';
            tr.appendChild(lecture); table.appendChild(tr);
        });
        document.getElementById('tableau').appendChild(table);

        var anciens = lignes.filter(function (l) { return l.variante === 'ancien code'; });
        var nouveaux = lignes.filter(function (l) { return l.variante === 'nouveau code'; });
        var verdict;
        if (anciens.some(petit) && !nouveaux.some(petit)) verdict = 'Défaut reproduit avec l’ancien code, corrigé par le nouveau.';
        else if (anciens.some(petit) && nouveaux.some(petit)) verdict = 'Défaut reproduit, et le nouveau code ne le corrige pas.';
        else if (!anciens.some(petit) && nouveaux.some(petit)) verdict = 'Le nouveau code rend un dessin minuscule que l’ancien ne rendait pas.';
        else verdict = 'Défaut non reproduit ici : tous les dessins sortent à pleine taille.';
        document.getElementById('verdict').textContent = verdict;

        var texte = ['Mesure de la légende des tampons, ' + new Date().toISOString(), navigator.userAgent,
            'Écran : ' + screen.width + ' x ' + screen.height + ', rapport de pixels ' + window.devicePixelRatio, 'Verdict : ' + verdict, '']
            .concat(lignes.map(function (l) {
                return [l.cas, l.variante, 'propre ' + (l.naturel || '-'), 'canevas ' + (l.canevas || '-'), 'dessin ' + (l.dessin || '-'), 'rendu ' + (l.rendu || l.erreur || '-')].join(' | ');
            })).join('\n');
        document.getElementById('texte').value = texte;
    }

    document.getElementById('copier').addEventListener('click', function () {
        var zone = document.getElementById('texte');
        var bouton = document.getElementById('copier');
        var fini = function () { bouton.textContent = 'Résultats copiés'; };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(zone.value).then(fini, function () { zone.select(); });
        else { zone.select(); document.execCommand('copy'); fini(); }
    });

    mesurer().then(afficher, function (e) {
        document.getElementById('verdict').textContent = 'La mesure a échoué : ' + (e && e.message || e);
    });
})();
