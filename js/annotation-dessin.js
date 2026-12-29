/* ===============================
   LE DESSIN DES ANNOTATIONS, UNE SEULE FOIS (tableau blanc, lot B2, 28 déc. 2026)

   Lignes, flèches, vague, pointillé, surligneur droit, symboles, codes, texte et tampon en mots : ce que dessinent
   Annoter (js/travaux-annotation.js) ET le tableau blanc (js/tableau-blanc-moteur.js). Sorti d'Annoter tel quel :
   un déplacement de code, même image avant et après. Les formes fermées restent dans js/annotation-formes.js.

   PUR : aucune base, aucun écran, sauf le contexte de dessin reçu (et un canevas de travail pour teinter un tampon). Tout ce qui dépend de la page est un argument :
   - `w`, `h` : ce par quoi les coordonnées de la forme se multiplient (la page d'Annoter ; 1 et 1 pour le tableau,
     dont les objets sont déjà en unités du tableau) ;
   - `ratio` : ce par quoi l'épaisseur se multiplie (la résolution de la page ; 1 pour le tableau) ;
   - `reperes` : ce que la barre d'outils sait d'un type (`reperesDe`).

   ⚠ L'export PDF (js/travaux-export-pdf.js) garde SON dessin des formes, écrit en miroir avant ce module : il n'est
   pas touché ici.

   Banc : tests/unit/annotation-dessin.test.js.
   =============================== */
(function() {
    'use strict';

    /**
     * Normalise la propriete pointes d'une forme fleche/ligne
     * Retrocompatibilite : ligne → 'aucune', fleche sans pointes → 'fin', double:true → 'double'
     */
    function normaliserPointes(forme) {
        if (forme.pointes) return forme.pointes;
        if (forme.double) return 'double';
        if (forme.type === 'ligne' || forme.type === 'ondule') return 'aucune';
        return 'fin';
    }

    /**
     * Ce que le dessin demande à la barre d'outils, lu une fois par appelant.
     * @param {Object} outils - `window.travauxOutils`
     * @param {Object} [codes] - `window.codesAnnotation`
     * @returns {{estFermee: function(string): boolean, connu: function(string): boolean, icone: function(string): (string|undefined), numero: function(string): string}}
     */
    function reperesDe(outils, codes) {
        return {
            estFermee: function(type) { return outils.estFormeFermee(type); },
            connu: function(type) { return !!outils.OUTILS[type]; },
            icone: function(type) { return outils.OUTILS[type].icone; },
            // Lot 2 (3 sept. 2026) — le numéro vient de la liste de la grille de la
            // copie ouverte (`codesAnnotation`) : le code du sous-critère sous une
            // grille activée, la position dans l'ordre personnalisé en repli (hier).
            // Un code que la liste ne connaît pas garde son numéro : jamais effacé.
            numero: function(type) {
                if (codes && outils.grilleCourante) return codes.code(outils.grilleCourante(), type).numero;
                return type.replace('errfr_', '');
            }
        };
    }

    /**
     * Dessine une pointe de fleche (triangle plein)
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} tipX - X de la pointe
     * @param {number} tipY - Y de la pointe
     * @param {number} angle - Angle de la direction (radians)
     * @param {number} headLen - Longueur de la pointe
     * @param {number} headAngle - Demi-ouverture du triangle
     */
    function pointeFleche(ctx, tipX, tipY, angle, headLen, headAngle) {
        const ax = tipX - headLen * Math.cos(angle - headAngle);
        const ay = tipY - headLen * Math.sin(angle - headAngle);
        const bx = tipX - headLen * Math.cos(angle + headAngle);
        const by = tipY - headLen * Math.sin(angle + headAngle);

        ctx.fillStyle = ctx.strokeStyle;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.closePath();
        ctx.fill();
    }

    /**
     * Dessine une fleche (droite ou courbe, simple ou double)
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} x1 - Debut X pixel
     * @param {number} y1 - Debut Y pixel
     * @param {number} x2 - Fin X pixel
     * @param {number} y2 - Fin Y pixel
     * @param {Object} [forme] - Donnees de la forme (cx, cy, double)
     * @param {number} w - ce par quoi `cx` se multiplie
     * @param {number} h - ce par quoi `cy` se multiplie
     */
    function fleche(ctx, x1, y1, x2, y2, forme, w, h) {
        const headLen = Math.max(12, ctx.lineWidth * 5);
        const headAngle = Math.PI / 8;
        w = w || 1;
        h = h || 1;
        const pointes = normaliserPointes(forme || {});
        const pointeDebut = pointes === 'debut' || pointes === 'double';
        const pointeFin = pointes === 'fin' || pointes === 'double';
        const aCourbe = forme && forme.cx != null && forme.cy != null;

        if (aCourbe) {
            // Point de controle en pixels
            const cpx = forme.cx * w;
            const cpy = forme.cy * h;

            // Tangentes aux extremites d'une courbe quadratique B(t) = (1-t)²P0 + 2(1-t)tC + t²P1
            // B'(0) = 2(C - P0), B'(1) = 2(P1 - C)
            const angleEnd = Math.atan2(y2 - cpy, x2 - cpx);
            const angleStartOut = Math.atan2(cpy - y1, cpx - x1); // tangente sortante au start

            // Raccourcir la tige aux extremites pour les pointes
            let endX = x2, endY = y2;
            if (pointeFin) {
                endX = x2 - headLen * Math.cos(angleEnd);
                endY = y2 - headLen * Math.sin(angleEnd);
            }

            let startX = x1, startY = y1;
            if (pointeDebut) {
                startX = x1 + headLen * Math.cos(angleStartOut);
                startY = y1 + headLen * Math.sin(angleStartOut);
            }

            // Tige courbe (quadraticCurveTo)
            ctx.beginPath();
            ctx.moveTo(startX, startY);
            ctx.quadraticCurveTo(cpx, cpy, endX, endY);
            ctx.stroke();

            // Pointe a la fin
            if (pointeFin) {
                pointeFleche(ctx, x2, y2, angleEnd, headLen, headAngle);
            }

            // Pointe au debut
            if (pointeDebut) {
                pointeFleche(ctx, x1, y1, angleStartOut + Math.PI, headLen, headAngle);
            }
        } else {
            // Fleche droite
            const angle = Math.atan2(y2 - y1, x2 - x1);

            let startX = x1, startY = y1;
            if (pointeDebut) {
                startX = x1 + headLen * Math.cos(angle);
                startY = y1 + headLen * Math.sin(angle);
            }

            // Base de la pointe end (ou la tige s'arrete)
            let endX = x2, endY = y2;
            if (pointeFin) {
                endX = x2 - headLen * Math.cos(angle);
                endY = y2 - headLen * Math.sin(angle);
            }

            // Tige
            ctx.beginPath();
            ctx.moveTo(startX, startY);
            ctx.lineTo(endX, endY);
            ctx.stroke();

            // Pointe end
            if (pointeFin) {
                pointeFleche(ctx, x2, y2, angle, headLen, headAngle);
            }

            // Pointe start
            if (pointeDebut) {
                pointeFleche(ctx, x1, y1, angle + Math.PI, headLen, headAngle);
            }
        }
    }

    /**
     * Dessine un symbole Unicode generique (crochet, croix, interrogation, custom)
     */
    function symbole(ctx, x1, y1, x2, y2, color, icone) {
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        const size = Math.min(Math.abs(x2 - x1), Math.abs(y2 - y1));

        ctx.fillStyle = color || '#888888';
        ctx.font = 'bold ' + size + 'px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(icone || '?', mx, my);
    }

    /**
     * Dessine un cercle numerote pour les erreurs de français
     * @param {string} numero - ce que le cercle porte (`reperes.numero(type)`)
     */
    function code(ctx, x1, y1, x2, y2, color, numero) {
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        const rayon = Math.min(Math.abs(x2 - x1), Math.abs(y2 - y1)) / 2;

        // Cercle rempli
        ctx.fillStyle = color || '#888888';
        ctx.beginPath();
        ctx.arc(mx, my, rayon, 0, Math.PI * 2);
        ctx.fill();

        // Numero blanc au centre
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold ' + Math.round(rayon * 1.2) + 'px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(numero, mx, my);
    }

    /** La vague d'une ligne ondulée, pointes comprises. */
    function ondule(ctx, x1, y1, x2, y2, forme, ratio) {
        const amplitude = (forme.amplitude || 6) * ratio;
        const wavelength = (forme.wavelength || 30) * ratio;
        const dx = x2 - x1;
        const dy = y2 - y1;
        const lineLen = Math.sqrt(dx * dx + dy * dy);
        if (lineLen < 1) return;
        const headLen = Math.max(12, ctx.lineWidth * 5);
        const headAngle = Math.PI / 8;
        const pointes = normaliserPointes(forme);
        const pointeDebut = pointes === 'debut' || pointes === 'double';
        const pointeFin = pointes === 'fin' || pointes === 'double';
        // Vecteurs unitaires : tangent (along) et normal (perpendicular)
        const tx = dx / lineLen;
        const ty = dy / lineLen;
        const nx = -ty;
        const ny = tx;
        // Raccourcir la vague aux extremites pour laisser place aux pointes
        const startDist = pointeDebut ? headLen : 0;
        const endDist = pointeFin ? lineLen - headLen : lineLen;
        ctx.beginPath();
        ctx.moveTo(x1 + tx * startDist, y1 + ty * startDist);
        const steps = Math.max(Math.ceil(lineLen), 1);
        for (let i = 1; i <= steps; i++) {
            const t = i / steps;
            const dist = t * lineLen;
            if (dist < startDist || dist > endDist) continue;
            const phase = (dist / wavelength) * Math.PI * 2;
            const offset = Math.sin(phase) * amplitude;
            ctx.lineTo(
                x1 + tx * dist + nx * offset,
                y1 + ty * dist + ny * offset
            );
        }
        ctx.stroke();
        // Pointes
        const angle = Math.atan2(dy, dx);
        if (pointeFin) {
            pointeFleche(ctx, x2, y2, angle, headLen, headAngle);
        }
        if (pointeDebut) {
            pointeFleche(ctx, x1, y1, angle + Math.PI, headLen, headAngle);
        }
    }

    /** Un symbole ou un code, selon le type : ce que la barre pose d'un toucher. */
    function marque(ctx, x1, y1, x2, y2, forme, reperes) {
        switch (forme.type) {
            case 'crochet':
            case 'croix':
            case 'interrogation':
                symbole(ctx, x1, y1, x2, y2, forme.color, forme.icone || reperes.icone(forme.type));
                break;

            default:
                // Erreurs de français (errfr_1 a errfr_10)
                if (forme.type.startsWith('errfr_')) {
                    code(ctx, x1, y1, x2, y2, forme.color, reperes.numero(forme.type));
                } else if (forme.type.startsWith('sym-') && reperes.connu(forme.type)) {
                    // Symboles Unicode personnalises
                    symbole(ctx, x1, y1, x2, y2, forme.color, forme.icone || reperes.icone(forme.type));
                }
                break;
        }
    }

    /**
     * Dessine une forme
     * @param {CanvasRenderingContext2D} ctx
     * @param {Object} forme - Donnees de la forme
     * @param {number} w
     * @param {number} h
     * @param {number} ratio - ce par quoi l'épaisseur se multiplie
     * @param {Object} reperes - `reperesDe(travauxOutils, codesAnnotation)`
     */
    function forme(ctx, forme, w, h, ratio, reperes) {
        ctx.save();
        ctx.strokeStyle = forme.color;
        ctx.lineWidth = (forme.lineWidth || 2) * ratio;
        ctx.lineCap = 'round';

        const x1 = forme.x1 * w, y1 = forme.y1 * h;
        const x2 = forme.x2 * w, y2 = forme.y2 * h;

        if (reperes.estFermee(forme.type)) {
            window.annotationFormes.tracerFormeFermee(ctx, forme, w, h, ratio);
            ctx.restore();
            return;
        }

        switch (forme.type) {
            case 'ondule':
                ondule(ctx, x1, y1, x2, y2, forme, ratio);
                break;

            case 'pointille': {
                var ep = (forme.lineWidth || 2) * ratio;
                var dash = ep * 3;
                var gap = ep * 2;
                ctx.setLineDash([dash, gap]);
                fleche(ctx, x1, y1, x2, y2, forme, w, h);
                ctx.setLineDash([]);
                break;
            }

            case 'surligneur':
                ctx.lineCap = 'butt';
                ctx.globalAlpha = forme.opacity || 0.5;
                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
                ctx.stroke();
                break;

            case 'ligne': // fallthrough — rendu via fleche avec pointes='aucune'
            case 'fleche':
                fleche(ctx, x1, y1, x2, y2, forme, w, h);
                break;

            default:
                marque(ctx, x1, y1, x2, y2, forme, reperes);
                break;
        }

        ctx.restore();
    }

    /**
     * Découpe une ligne de texte en sous-lignes tenant dans maxWidthPx.
     */
    function couperLigne(ctx, ligne, maxWidthPx) {
        if (!ligne) return [''];
        const mots = ligne.split(' ');
        const result = [];
        let courante = '';
        for (const mot of mots) {
            const test = courante ? courante + ' ' + mot : mot;
            if (ctx.measureText(test).width > maxWidthPx && courante) {
                result.push(courante);
                courante = mot;
            } else {
                courante = test;
            }
        }
        if (courante) result.push(courante);
        return result.length ? result : [''];
    }

    /**
     * Dessine un texte, coupé à sa largeur s'il en a une.
     * @param {number} scale - ce par quoi la taille des lettres se multiplie
     */
    function texte(ctx, texte, w, h, scale) {
        const fontSize = (texte.fontSize || 14) * scale;

        ctx.save();
        ctx.font = `${fontSize}px sans-serif`;
        ctx.fillStyle = texte.color || '#FF0000';

        const interligne = fontSize * 1.3;
        const xPx = texte.x * w;
        const yPx = texte.y * h;

        // Word-wrap si une largeur est définie
        const maxWidthPx = texte.width ? texte.width * w : 0;
        const lignesBrutes = (texte.text || '').split('\n');
        let lignesFinales;

        if (maxWidthPx > 0) {
            lignesFinales = [];
            for (const ligne of lignesBrutes) {
                lignesFinales.push(...couperLigne(ctx, ligne, maxWidthPx));
            }
        } else {
            lignesFinales = lignesBrutes;
        }

        for (let i = 0; i < lignesFinales.length; i++) {
            ctx.fillText(lignesFinales[i], xPx, yPx + i * interligne);
        }

        ctx.restore();
    }

    /**
     * #240 — Dessine un tampon JETON texte (ROUGE MAJUSCULE).
     * La couleur rouge est imposée (rouge sémantique du jeton) et reste lisible dans les
     * deux modes ; l'export PDF rend ce canvas tel quel → le jeton apparaît clairement.
     * @param {Object} sticker - Données du sticker (texteTampon, x, y, width, height)
     */
    function tamponTexte(ctx, sticker, w, h, scale) {
        const fontSize = 22 * scale;

        const sx = sticker.x * w;
        const sy = sticker.y * h;

        ctx.save();
        ctx.font = 'bold ' + fontSize + 'px sans-serif';
        ctx.fillStyle = '#d32f2f'; // rouge jeton
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        // Léger contour blanc pour rester lisible sur fonds variés (texte foncé du travail).
        ctx.lineWidth = Math.max(1, fontSize * 0.08);
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineJoin = 'round';
        ctx.strokeText(sticker.texteTampon, sx, sy);
        ctx.fillText(sticker.texteTampon, sx, sy);
        ctx.restore();
    }

    /**
     * Dessine l'image d'un tampon : teintée de la couleur de sa catégorie, ou inversée en mode sombre, ou telle quelle.
     * @param {HTMLImageElement} img - chargée
     * @param {{teinte: (string|null), gardeCouleurs: boolean, sombre: boolean, finesse: number}} options
     */
    function tamponImage(ctx, img, sx, sy, sw, sh, options) {
        var tint = options.teinte;
        if (tint) {
            // Canvas temporaire pour coloriser l'image noire
            var tmpCanvas = document.createElement('canvas');
            tmpCanvas.width = Math.round(sw * options.finesse) || 1;
            tmpCanvas.height = Math.round(sh * options.finesse) || 1;
            var tmpCtx = tmpCanvas.getContext('2d');

            // 1. Dessiner l'image (noir + alpha)
            if (options.sombre) tmpCtx.filter = 'invert(1)';
            tmpCtx.drawImage(img, 0, 0, tmpCanvas.width, tmpCanvas.height);
            tmpCtx.filter = 'none';

            // 2. Remplacer la couleur des pixels par la teinte, en gardant l'alpha
            tmpCtx.globalCompositeOperation = 'source-in';
            tmpCtx.fillStyle = tint;
            tmpCtx.fillRect(0, 0, tmpCanvas.width, tmpCanvas.height);

            ctx.drawImage(tmpCanvas, sx, sy, sw, sh);
        } else if (options.sombre && !options.gardeCouleurs) {
            ctx.save();
            ctx.filter = 'invert(1)';
            ctx.drawImage(img, sx, sy, sw, sh);
            ctx.restore();
        } else {
            ctx.drawImage(img, sx, sy, sw, sh);
        }
    }

    /* ----- les coins de la zone de saisie du Texte (Annoter et tableau blanc) ----- */

    var LARGEUR_TEXTE_MIN = 40;   // px d'écran : le bloc de texte le plus étroit

    /**
     * Les quatre coins d'une zone de saisie ouverte : en tirer un règle la largeur du bloc, jamais la taille des lettres,
     * et le bord opposé ne bouge pas. L'appui annulé laisse le curseur et le clavier en place.
     * @param {HTMLElement} zone - la zone de saisie ; les coins se posent dans son parent, à côté d'elle
     * @param {{prendre: Function, tirer: Function}} gestes - `prendre()` au début ; `tirer(decalage, largeur)` en px
     *   d'écran : de combien le bord gauche a bougé depuis `prendre`, et la largeur voulue
     * @returns {{placer: Function, retirer: Function, contient: Function}}
     */
    function coinsDeTexte(zone, gestes) {
        var coins = [[false, false], [true, false], [true, true], [false, true]].map(function (place) {
            var aDroite = place[0], enBas = place[1];
            var p = document.createElement('div');
            var depart = null;
            p.className = 'tableau-coin-texte ' + (aDroite ? 'a-droite' : 'a-gauche') + (enBas ? ' en-bas' : ' en-haut');
            p.setAttribute('aria-hidden', 'true');
            p.addEventListener('pointerdown', function (e) {
                e.stopPropagation();
                e.preventDefault();
                if (depart || e.button > 0) return;
                depart = { id: e.pointerId, x: e.clientX, largeur: zone.clientWidth };
                gestes.prendre();
                try { p.setPointerCapture(e.pointerId); } catch (x) { /* pointeur déjà levé */ }
            });
            p.addEventListener('pointermove', function (e) {
                if (!depart || e.pointerId !== depart.id) return;
                e.stopPropagation();
                var dx = e.clientX - depart.x;
                var largeur = Math.max(LARGEUR_TEXTE_MIN, depart.largeur + (aDroite ? dx : -dx));
                gestes.tirer(aDroite ? 0 : depart.largeur - largeur, largeur);
            });
            ['pointerup', 'pointercancel'].forEach(function (type) {
                p.addEventListener(type, function (e) { if (depart && e.pointerId === depart.id) depart = null; });
            });
            zone.parentNode.appendChild(p);
            return { el: p, aDroite: aDroite, enBas: enBas };
        });
        return {
            placer: function () {
                coins.forEach(function (c) {
                    c.el.style.left = (zone.offsetLeft + (c.aDroite ? zone.offsetWidth : 0)) + 'px';
                    c.el.style.top = (zone.offsetTop + (c.enBas ? zone.offsetHeight : 0)) + 'px';
                });
            },
            retirer: function () { coins.forEach(function (c) { c.el.remove(); }); },
            contient: function (el) { return coins.some(function (c) { return c.el === el; }); }
        };
    }

    window.annotationDessin = {
        LARGEUR_TEXTE_MIN: LARGEUR_TEXTE_MIN,
        coinsDeTexte: coinsDeTexte,
        normaliserPointes: normaliserPointes,
        reperesDe: reperesDe,
        pointeFleche: pointeFleche,
        fleche: fleche,
        forme: forme,
        couperLigne: couperLigne,
        texte: texte,
        tamponTexte: tamponTexte,
        tamponImage: tamponImage
    };
})();
