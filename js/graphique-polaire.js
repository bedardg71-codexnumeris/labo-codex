/* ============================================================
   GRAPHIQUE POLAIRE (29 déc. 2026)
   ------------------------------------------------------------
   Consigne : plans de travail/CONSIGNE-2026-12-29-graphique-polaire-comparaison.md (§ 2)

   CE QUE C'EST. Des axes et des séries en entrée, une chaîne SVG échappée en sortie. PUR : ni stockage, ni DOM, ni
   écouteur. Il ne sait pas ce qu'il montre (des groupes dans Labo › Comparaison, un·e élève dans son profil) : l'appelant
   donne des DISTANCES, de 0 (le centre) à 1 (le bord), et dit à côté, en toutes lettres, ce qu'elles valent.

   LES RÈGLES
     1. UNE VALEUR ABSENTE (null, ou autre chose qu'un nombre) interrompt le contour : aucun point sur cet axe et aucun
        trait vers ses deux voisins. Jamais zéro. Un vrai 0 a son point, au centre.
     2. Aucune surface remplie : deux contours se croisent sans se cacher.
     3. Une série se reconnaît à trois signes : sa couleur, la forme de son point et son trait. Ils viennent de sa
        `teinte`, pas de son rang : retirer une série ne repeint pas les autres.
     4. À valeurs égales, les points s'emboîtent : le premier dessiné est le plus grand.
     5. Un nom d'axe tient sur deux lignes, puis se coupe. L'appelant le donne en entier ailleurs.
     6. Moins de trois axes ne font pas une forme : `dessiner` rend une chaîne vide.

   API (window.GraphiquePolaire)
     dessiner({ axes: [{ nom, sous? }], series: [{ teinte, valeurs: [nombre|null] }], cercles?, resume }) → chaîne SVG
        `teinte`  : 1 à 4, ou 'seule' (une seule série : le bleu de la teinte 1, en trait plein)
        `cercles` : [{ distance, nom?, trace? }] ; `trace` : 'grille' (défaut), 'seuil' ou 'seuil-tirets' ;
                    `nom` s'écrit sur le cercle, entre les deux premiers axes
        `resume`  : l'`aria-label` du graphique
     signe(teinte) · signeDeCercle(trace)   → le petit dessin d'une légende
     MIN_AXES
   Couleurs et textes : `.gp-*` et `--serie-1` à `--serie-4`, dans styles.css.
   ============================================================ */

(function() {
'use strict';

var MIN_AXES = 3;
var RAYON = 150;
var ECART_DU_NOM = 16;       // entre le bord du cercle et le nom d'un axe
var HAUTEUR_DE_LIGNE = 18;
var LARGEUR_D_UN_SIGNE = 10.2; // large : le nom le plus long doit tenir dans le dessin
var SIGNES_PAR_LIGNE = 17;   // au-delà, la ligne se coupe
var SIGNES_SANS_PARTAGE = 14;

// La forme du point et le trait de chaque teinte (règle 3).
var TEINTES = {
    '1': { forme: 'rond', tirets: '7 4' },
    '2': { forme: 'carre', tirets: '' },
    '3': { forme: 'triangle', tirets: '2 4' },
    '4': { forme: 'losange', tirets: '12 4 2 4' },
    'seule': { forme: 'rond', tirets: '' }
};
// Le demi-côté des points, du premier dessiné au dernier (règle 4).
var TAILLES = { 1: [7], 2: [8.5, 5.5], 3: [9.5, 7, 4.5], 4: [10.5, 8, 6, 4] };

function _esc(s) { return window.echapperHtml(String(s === undefined || s === null ? '' : s)); }
function _liste(v) { return Array.isArray(v) ? v : []; }
function _n(v) { return String(Math.round(v * 10) / 10); }

function _distance(v) {
    if (typeof v !== 'number' || !isFinite(v)) return null;
    return Math.min(1, Math.max(0, v));
}

function _teinte(t) { return TEINTES[t] ? String(t) : '1'; }

/** Le point de l'axe `i` (sur `n`, le premier en haut, dans le sens des aiguilles) à la distance `r` du centre, en pixels. */
function _point(centre, i, n, r) {
    var angle = -Math.PI / 2 + i * 2 * Math.PI / n;
    return { x: centre.x + r * Math.cos(angle), y: centre.y + r * Math.sin(angle), cos: Math.cos(angle), sin: Math.sin(angle) };
}

/* ------------------------------------------------------------------ Les noms des axes (règle 5) */

function _couper(texte) {
    return texte.length <= SIGNES_PAR_LIGNE ? texte : texte.substring(0, SIGNES_PAR_LIGNE - 1).trim() + '…';
}

/** Un texte court tient sur une ligne ; sinon il se partage en deux, au mot qui rend la plus longue ligne la plus courte. */
function _enLignes(texte) {
    var mots = String(texte === undefined || texte === null ? '' : texte).trim().split(/\s+/).filter(Boolean);
    if (mots.length === 0) return [];
    var meilleur = [mots.join(' ')];
    if (meilleur[0].length < SIGNES_SANS_PARTAGE) return meilleur;
    for (var i = 1; i < mots.length; i++) {
        var essai = [mots.slice(0, i).join(' '), mots.slice(i).join(' ')];
        if (_laPlusLongue(essai) < _laPlusLongue(meilleur)) meilleur = essai;
    }
    return meilleur.map(_couper);
}

function _laPlusLongue(lignes) { return Math.max.apply(null, lignes.map(function(l) { return l.length; })); }

function _etiquette(axe) {
    var nom = _enLignes(axe && axe.nom);
    var sous = _enLignes(axe && axe.sous);
    return { nom: nom, sous: sous, hauteur: (nom.length + sous.length) * HAUTEUR_DE_LIGNE };
}

/** Une étiquette monte au-dessus du cercle, descend au-dessous et se centre sur les côtés : elle ne touche jamais son axe. */
function _etiquetteSvg(etiquette, p) {
    var haut = p.y - etiquette.hauteur / 2 + (etiquette.hauteur / 2) * p.sin;
    var ancre = Math.abs(p.cos) < 0.05 ? 'middle' : (p.cos > 0 ? 'start' : 'end');
    return etiquette.nom.concat(etiquette.sous).map(function(ligne, k) {
        var classe = k < etiquette.nom.length ? 'gp-nom' : 'gp-sous';
        return '<text class="' + classe + '" x="' + _n(p.x) + '" y="' + _n(haut + (k + 0.76) * HAUTEUR_DE_LIGNE) + '" text-anchor="' + ancre + '">' + _esc(ligne) + '</text>';
    }).join('');
}

/** La demi-largeur du dessin : le cercle, et l'étiquette qui va le plus loin de côté. */
function _demiLargeur(etiquettes, n) {
    return Math.max.apply(null, etiquettes.map(function(e, i) {
        var p = _point({ x: 0, y: 0 }, i, n, RAYON + ECART_DU_NOM);
        var texte = _laPlusLongue(e.nom.concat(e.sous, '')) * LARGEUR_D_UN_SIGNE;
        return Math.max(RAYON + ECART_DU_NOM, Math.abs(p.x) + (Math.abs(p.cos) < 0.05 ? texte / 2 : texte));
    }));
}

/* ------------------------------------------------------------------ Les cercles, les contours, les points */

function _classeDuCercle(trace) {
    if (trace === 'seuil') return 'gp-seuil';
    return trace === 'seuil-tirets' ? 'gp-seuil gp-seuil--tirets' : 'gp-grille';
}

function _cerclesSvg(cercles, centre) {
    return cercles.map(function(c) {
        return '<circle class="' + _classeDuCercle(c.trace) + '" cx="' + _n(centre.x) + '" cy="' + _n(centre.y) + '" r="' + _n((_distance(c.distance) || 0) * RAYON) + '"/>';
    }).join('');
}

function _nomsDesCercles(cercles, centre, n) {
    return cercles.filter(function(c) { return c.nom; }).map(function(c) {
        var p = _point(centre, 0.5, n, (_distance(c.distance) || 0) * RAYON);
        return '<text class="gp-echelle" x="' + _n(p.x) + '" y="' + _n(p.y + 4) + '" text-anchor="middle">' + _esc(c.nom) + '</text>';
    }).join('');
}

function _forme(forme, x, y, t) {
    if (forme === 'carre') return '<path class="gp-point" d="M' + _n(x - t) + ' ' + _n(y - t) + 'h' + _n(2 * t) + 'v' + _n(2 * t) + 'h' + _n(-2 * t) + 'z"/>';
    if (forme === 'triangle') return '<path class="gp-point" d="M' + _n(x) + ' ' + _n(y - t * 1.25) + 'L' + _n(x + t * 1.2) + ' ' + _n(y + t * 0.85) + 'H' + _n(x - t * 1.2) + 'z"/>';
    if (forme === 'losange') return '<path class="gp-point" d="M' + _n(x) + ' ' + _n(y - t * 1.35) + 'L' + _n(x + t * 1.35) + ' ' + _n(y) + 'L' + _n(x) + ' ' + _n(y + t * 1.35) + 'L' + _n(x - t * 1.35) + ' ' + _n(y) + 'z"/>';
    return '<circle class="gp-point" cx="' + _n(x) + '" cy="' + _n(y) + '" r="' + _n(t) + '"/>';
}

function _trait(teinte, d) {
    var tirets = TEINTES[teinte].tirets;
    return '<path class="gp-contour"' + (tirets ? ' stroke-dasharray="' + tirets + '"' : '') + ' d="' + d + '"/>';
}

/** Règle 1 : un trait n'existe qu'entre deux axes voisins qui portent chacun une valeur. */
function _contour(points) {
    return points.map(function(p, i) {
        var suivant = points[(i + 1) % points.length];
        return p && suivant ? 'M' + _n(p.x) + ' ' + _n(p.y) + 'L' + _n(suivant.x) + ' ' + _n(suivant.y) : '';
    }).join('');
}

function _serieSvg(serie, rang, combien, centre, n) {
    var teinte = _teinte(serie.teinte);
    var tailles = TAILLES[combien] || TAILLES[4];
    var taille = tailles[Math.min(rang, tailles.length - 1)];
    var points = [];
    for (var i = 0; i < n; i++) {
        var v = _distance(_liste(serie.valeurs)[i]);
        points.push(v === null ? null : _point(centre, i, n, v * RAYON));
    }
    var trait = _contour(points);
    return {
        traits: '<g class="gp-serie gp-serie--' + teinte + '">' + (trait ? _trait(teinte, trait) : '') + '</g>',
        points: '<g class="gp-serie gp-serie--' + teinte + '" data-gp-serie="' + rang + '">' + points.map(function(p, i) {
            return p ? '<g data-gp-axe="' + i + '">' + _forme(TEINTES[teinte].forme, p.x, p.y, taille) + '</g>' : '';
        }).join('') + '</g>'
    };
}

function dessiner(options) {
    var o = options || {};
    var axes = _liste(o.axes);
    var n = axes.length;
    if (n < MIN_AXES) return '';
    var etiquettes = axes.map(_etiquette);
    var marge = ECART_DU_NOM + Math.max.apply(null, etiquettes.map(function(e) { return e.hauteur; })) + 4;
    var hauteur = 2 * (RAYON + marge);
    var centre = { x: _demiLargeur(etiquettes, n), y: hauteur / 2 };
    var cercles = _liste(o.cercles);
    var rayons = axes.map(function(a, i) {
        var bord = _point(centre, i, n, RAYON);
        return '<path class="gp-grille" d="M' + _n(centre.x) + ' ' + _n(centre.y) + 'L' + _n(bord.x) + ' ' + _n(bord.y) + '"/>';
    }).join('');
    var noms = etiquettes.map(function(e, i) { return _etiquetteSvg(e, _point(centre, i, n, RAYON + ECART_DU_NOM)); }).join('');
    var series = _liste(o.series).map(function(s, k, toutes) { return _serieSvg(s, k, toutes.length, centre, n); });
    return '<svg class="gp" viewBox="0 0 ' + _n(2 * centre.x) + ' ' + _n(hauteur) + '" role="img" aria-label="' + _esc(o.resume) + '">'
        + _cerclesSvg(cercles, centre) + rayons
        + series.map(function(s) { return s.traits; }).join('')
        + _nomsDesCercles(cercles, centre, n) + noms
        + series.map(function(s) { return s.points; }).join('')
        + '</svg>';
}

/* ------------------------------------------------------------------ La légende */

function signe(teinte) {
    var t = _teinte(teinte);
    return '<svg class="gp-signe gp-serie--' + t + '" viewBox="0 0 36 16" aria-hidden="true" focusable="false">'
        + _trait(t, 'M0 8H36') + _forme(TEINTES[t].forme, 18, 8, 5.5) + '</svg>';
}

function signeDeCercle(trace) {
    return '<svg class="gp-signe" viewBox="0 0 36 16" aria-hidden="true" focusable="false"><path class="' + _classeDuCercle(trace) + '" d="M0 8H36"/></svg>';
}

window.GraphiquePolaire = { dessiner: dessiner, signe: signe, signeDeCercle: signeDeCercle, MIN_AXES: MIN_AXES };

})();
