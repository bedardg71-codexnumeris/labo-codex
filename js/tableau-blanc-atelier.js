/* ===============================
   TABLEAU BLANC, lot E2-a (31 déc. 2026) — L'ATELIER : les pièces de base, grouper, dégrouper
   ===============================

   Consigne : CONSIGNE-2026-12-31-lot-E.md, § 4. Module PUR : aucune base, aucun écran.

   L'atelier est le MÊME moteur que le tableau, ouvert sur une surface à part (`signesAtelier`,
   js/tableau-blanc-collections.js). On y pose des PIÈCES (chacune est un signe d'une seule pièce : elle se prend, se
   tourne et s'agrandit comme tout signe), on y écrit à la main ou au clavier avec la barre d'Annoter, puis :
     « Grouper »    ce qui est pris devient UN signe. Y entrent les signes, les traits du stylo et les textes ; le reste
                    (surligneur, formes et tampons de la barre, images) n'est pas touché et reste où il est.
     « Dégrouper »  un signe pris seul redevient ses pièces, chacune un signe.
   Un schéma est un groupe de signes qui porte `bloc: 1` : « Garder comme schéma » le fait de ce qui est pris.

   ⛔ La forme des pièces appartient à js/tableau-blanc-signes.js : ce module les ASSEMBLE, il ne les dessine pas.

   Banc : tests/unit/tableau-blanc-atelier.test.js.
   =============================== */
(function () {
'use strict';

var BLEU = '#cfe0f5';
var NOIR = '#1d1d1f';
var INTERLIGNE = 1.3;          // celui de l'outil Texte du tableau (js/tableau-blanc-contenu.js)
var MILIEU_DU_TEXTE = 0.36;    // la ligne de base d'une pièce de texte, sous son centre (js/tableau-blanc-signes.js)

// Les pièces que l'atelier pose. `sorte` est l'identifiant du bouton ; `piece` le dessin, centré sur l'origine.
// Mots à valider (consigne § 9).
var PIECES = [
    { sorte: 'rect', nom: 'Rectangle', piece: { t: 'rect', w: 120, h: 80, c: BLEU } },
    { sorte: 'ellipse', nom: 'Ovale', piece: { t: 'ellipse', w: 110, h: 80, c: BLEU } },
    { sorte: 'tri', nom: 'Triangle', piece: { t: 'tri', w: 100, h: 90, c: BLEU } },
    // Lot E2-b : les deux pièces qui s'OUVRENT (leur poignée tient à leur sorte).
    { sorte: 'angle', nom: 'Angle', piece: { t: 'angle', v: 60, c: NOIR } },
    { sorte: 'faisceau', nom: 'Faisceau', piece: { t: 'faisceau', o: 20, l: 160, c: NOIR, e: 2 } },
    { sorte: 'ligne', nom: 'Ligne', piece: { t: 'ligne', p: [-70, 0, 70, 0], c: NOIR, e: 2.5 } },
    { sorte: 'fleche', nom: 'Fl\u00e8che', piece: { t: 'ligne', p: [-70, 0, 70, 0], c: NOIR, e: 2.5, fl: 1 } },
    { sorte: 'tirets', nom: 'Ligne tiret\u00e9e', piece: { t: 'ligne', p: [-70, 0, 70, 0], c: NOIR, e: 2.5, ti: 1 } },
    { sorte: 'courbe', nom: 'Ligne courbe', piece: { t: 'ligne', p: [-70, 20, 70, 20, 0, -20], c: NOIR, e: 2.5 } },
    { sorte: 'double', nom: 'Ligne double', piece: { t: 'ligne', p: [-70, 0, 70, 0], c: NOIR, e: 2, mu: 2 } },
    { sorte: 'triple', nom: 'Ligne triple', piece: { t: 'ligne', p: [-70, 0, 70, 0], c: NOIR, e: 2, mu: 3 } }
];

function _copie(o) { return JSON.parse(JSON.stringify(o)); }
function n1(v) { return Math.round(v * 10) / 10; }
function _nombre(v, defaut) { return typeof v === 'number' && isFinite(v) ? v : defaut; }

/**
 * Le signe d'une seule pièce que pose le bouton `sorte`, à l'origine (le moteur le met au centre de ce qui est
 * affiché et lui donne ses ids). Null pour une sorte inconnue.
 */
function pieceNeuve(sorte) {
    var modele = PIECES.filter(function (p) { return p.sorte === sorte; })[0];
    if (!modele) return null;
    return { id: 'p', k: 'signe', nom: modele.nom, x: 0, y: 0, a: 0, s: 1, m: 1, pieces: [Object.assign({ id: 'p.1' }, _copie(modele.piece))] };
}

/* ----- ce qui entre dans un signe ----- */

/** Le signe pris devient un groupe, à sa place ; d'une seule pièce jamais déplacée, il redevient cette pièce. */
function _duSigne(o) {
    var place = { x: _nombre(o.x, 0), y: _nombre(o.y, 0), a: _nombre(o.a, 0), s: _nombre(o.s, 1) || 1, m: o.m === -1 ? -1 : 1 };
    var pieces = o.pieces.filter(function (p) { return !!p && typeof p === 'object'; });
    var seule = pieces.length === 1 && pieces[0].t !== 'groupe' ? pieces[0] : null;
    var neutre = seule && !_nombre(seule.x, 0) && !_nombre(seule.y, 0) && !_nombre(seule.a, 0) && _nombre(seule.s, 1) === 1 && seule.m !== -1;
    // L'accrochage du signe passe à la pièce (lot E2-b) ; la poignée d'un groupe aussi.
    var S = window.TableauBlancSignes;
    // Absent de l'étape montrée, il l'est encore comme pièce (lot E2-c).
    var absent = o.cache ? { cache: 1 } : {};
    if (neutre) return [Object.assign(_copie(seule), { id: o.id, nom: String(o.nom || '') }, place, S.accrocheDe(o, false), absent)];
    return [Object.assign({ id: o.id, t: 'groupe', nom: String(o.nom || '') }, place, S.accrocheDe(o, true), absent, { pieces: _copie(pieces) })];
}

/** Un trait du stylo : ses points, sans la pression (un signe se dessine d'une épaisseur égale). */
function _duTrait(o) {
    var p = [];
    for (var i = 0; i < o.p.length; i += 3) p.push(n1(o.p[i]), n1(o.p[i + 1]));
    return [{ id: o.id, t: 'trait', x: 0, y: 0, p: p, c: String(o.c || NOIR), e: _nombre(o.e, 2) }];
}

/** Un texte de la barre : une pièce par ligne, qui commence au même endroit. */
function _duTexte(o) {
    var z = _nombre(o.fontSize, 14);
    return String(o.text).split('\n').map(function (ligne, i) {
        return { id: i === 0 ? o.id : o.id + '.' + (i + 1), t: 'texte', txt: ligne.slice(0, 300), z: z, g: 0, al: 'g', c: String(o.color || NOIR),
            x: n1(o.x), y: n1(o.y + i * z * INTERLIGNE - z * MILIEU_DU_TEXTE) };
    }).filter(function (p) { return p.txt.trim() !== ''; });
}

/** Les pièces que donne un objet du tableau, à sa place sur le tableau ; une liste vide s'il n'entre pas dans un signe. */
function piecesDe(o) {
    var C = window.TableauBlancContenu;
    if (C.estSigne(o)) return _duSigne(o);
    if (C.estTrait(o) && o.o === 'stylo' && (o.sur === undefined || o.sur === null)) return _duTrait(o);
    if (C.estTexte(o) && (o.sur === undefined || o.sur === null)) return _duTexte(o);
    return [];
}

/** L'objet entre-t-il dans un signe ? */
function entre(o) { return piecesDe(o).length > 0; }

/**
 * « Grouper » : UN signe fait des objets donnés, dans leur ordre. Sa place est le milieu de sa boîte ; son dessin ne
 * bouge pas d'un point sur le tableau.
 * @param {Array} objets - ce qui est pris ; ce qui n'entre pas dans un signe est ignoré
 * @param {{id: string, nom?: string, bloc?: boolean}} options - `bloc` : un schéma
 * @returns {Object|null} null si rien n'y entre
 */
function grouper(objets, options) {
    var S = window.TableauBlancSignes;
    var pieces = [];
    objets.forEach(function (o) { pieces = pieces.concat(piecesDe(o)); });
    if (!pieces.length) return null;
    // Mesuré sur un brouillon, puis rebâti : le lecteur des signes garde la boîte d'une pièce qu'il a déjà mesurée,
    // une pièce déplacée après coup garderait l'ancienne.
    var boite = S.boite({ id: options.id, k: 'signe', x: 0, y: 0, a: 0, s: 1, m: 1, pieces: pieces });
    var cx = n1((boite[0] + boite[2]) / 2), cy = n1((boite[1] + boite[3]) / 2);
    // Ce qui était accroché à un objet resté hors du groupe n'y est plus accroché à rien (lot E2-b).
    var dedans = {};
    pieces.forEach(function (p) { dedans[p.id] = true; });
    var signe = { id: options.id, k: 'signe', nom: String(options.nom || ''), x: cx, y: cy, a: 0, s: 1, m: 1,
        pieces: pieces.map(function (p) {
            var q = Object.assign({}, p, { x: n1(_nombre(p.x, 0) - cx), y: n1(_nombre(p.y, 0) - cy) });
            if (q.acc !== undefined && !dedans[q.acc]) { delete q.acc; delete q.ap; }
            ['ac1', 'ac2'].forEach(function (champ) { if (q[champ] !== undefined && !dedans[q[champ]]) delete q[champ]; });
            if (q.ac1 === undefined && q.ac2 === undefined) delete q.ab;
            return q;
        }) };
    if (options.bloc) signe.bloc = 1;
    return signe;
}

/**
 * « Dégrouper » : les pièces du signe, libérées d'un niveau, chacune un signe à sa place. Un signe d'une seule pièce
 * simple n'a rien à libérer : null.
 * @returns {Array|null}
 */
function degrouper(signe) {
    var S = window.TableauBlancSignes;
    var pieces = signe.pieces.filter(function (p) { return !!p && typeof p === 'object'; });
    if (pieces.length < 2 && !(pieces.length === 1 && pieces[0].t === 'groupe')) return null;
    return S.liberer(signe).map(function (o) {
        delete o.b;
        delete o.bn;
        return o;
    });
}

window.TableauBlancAtelier = {
    PIECES: PIECES,
    pieceNeuve: pieceNeuve,
    piecesDe: piecesDe,
    entre: entre,
    grouper: grouper,
    degrouper: degrouper
};

})();
