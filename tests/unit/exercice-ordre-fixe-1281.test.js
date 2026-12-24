/**
 * #1281 (1.288) — L'EXERCICE SUR L'EXEMPLE MÈNE DANS UN ORDRE FIXE, sur la première section entière.
 *
 * plans de travail/CONSIGNE-2026-11-14-essai-novice.md, lot 4 f ; consigne du lot C de la 1.288.
 *   O — l'ordre : titre, section, critère, élément observable, niveau de performance, descripteur, points, total ;
 *       une partie à la fois, dans l'ordre de la grille ; la description de la grille et la seconde section n'en sont pas.
 *   G — les étiquettes à griser : celles des pas faits, tant que la section n'est pas finie ; aucune ensuite.
 *   E — une partie mal étiquetée reste à faire ; un type absent de la section est sauté.
 *   M — les mots validés le 14 nov. 2026, mot pour mot.
 *
 * Break-tests (faits le 23 déc. 2026) : la borne `sections === 1` retirée → O.b, O.d, G.a et E.b rouges (la seconde
 * section entre dans l'ordre) ; `liens[id] !== t` remplacé par `!liens[id]` → E.a rouge ; `faits` rendu même la section
 * finie → G.b rouge. Rétablis → 11 verts.
 *
 * Grille FICTIVE : celle de l'application (`exempleDoc`).
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { JSDOM } from 'jsdom';
import { chargerScript } from './_helpers/charger-script.js';

const fenetreDom = new JSDOM('<!doctype html><html><body></body></html>').window;

let D;
beforeAll(() => {
    const w = chargerScript('js/materiel-lecture.js', { DOMParser: fenetreDom.DOMParser });
    chargerScript('js/materiel-assistant.js', {}, w);
    chargerScript('js/materiel-dissection-lecture.js', { DOMParser: fenetreDom.DOMParser }, w);
    D = w.materielDissectionLecture;
});

/** Joue l'exercice en suivant `prochain` ; rend la suite des [type, texte] demandés. */
function jouer(doc, liens) {
    const M = D.morceaux(doc), suivis = [];
    for (let k = 0; k < 200; k++) {
        const ex = D.exercice(doc, liens);
        if (!ex.prochain) break;
        suivis.push([ex.prochain.type, M.texte[ex.prochain.morceau]]);
        liens[ex.prochain.morceau] = ex.prochain.type;
    }
    return suivis;
}

describe('O — l’ordre fixe de l’exercice', () => {
    it('O.a les types se suivent dans l’ordre décidé, chacun fini avant le suivant', () => {
        const suivis = jouer(D.exempleDoc(), {});
        const types = suivis.map((s) => s[0]).filter((t, k, a) => k === 0 || a[k - 1] !== t);
        expect(types).toEqual(['titre', 'section', 'critere', 'souscritere', 'niveau', 'descripteur', 'points', 'total']);
        expect(D.ORDRE_EXERCICE).toEqual(types);
    });

    it('O.b la première section entière, et elle seule : ses deux critères, ni la description ni la section B', () => {
        const suivis = jouer(D.exempleDoc(), {});
        const de = (t) => suivis.filter((s) => s[0] === t).map((s) => s[1]);
        expect(de('titre')).toEqual(['Journal de lecture']);
        expect(de('section')).toEqual(['SECTION A : COMPRÉHENSION']);
        expect(de('critere')).toEqual(['L’étudiant·e résume l’œuvre avec justesse', 'L’étudiant·e relève des procédés d’écriture']);
        expect(de('souscritere')).toHaveLength(4);
        expect(de('niveau')).toEqual(['Insuffisant', 'Partiel', 'Satisfaisant', 'Remarquable']);
        expect(de('descripteur')).toHaveLength(8);
        expect(de('points')).toEqual(['2', '3-4', '5', '3', '4', '5']);
        expect(de('total')).toEqual(['TOTAL : / 30']);
        expect(suivis).toHaveLength(27);
        expect(suivis.some((s) => /SECTION B|notions du cours|Rendre compte/.test(s[1]))).toBe(false);
    });

    it('O.c la section faite : plus de pas, et il reste des parties sans étiquette', () => {
        const doc = D.exempleDoc(), liens = {};
        jouer(doc, liens);
        const ex = D.exercice(doc, liens);
        expect(ex.sectionFaite).toBe(true);
        expect(ex.prochain).toBeNull();
        expect(D.comprendre(doc, liens, {}).sansEtiquette).toBeGreaterThan(0);
    });

    it('O.d `restants` compte ce qui reste du pas, la partie demandée comprise', () => {
        const doc = D.exempleDoc(), liens = {};
        const vus = [];
        for (let k = 0; k < 4; k++) { const p = D.exercice(doc, liens).prochain; vus.push(p.type + ':' + p.restants); liens[p.morceau] = p.type; }
        expect(vus).toEqual(['titre:1', 'section:1', 'critere:2', 'critere:1']);
    });
});

describe('G — les étiquettes grisées', () => {
    it('G.a celles des pas faits, à mesure', () => {
        const doc = D.exempleDoc(), liens = {};
        expect(D.exercice(doc, liens).faits).toEqual([]);
        for (let k = 0; k < 4; k++) { const p = D.exercice(doc, liens).prochain; liens[p.morceau] = p.type; }
        expect(D.exercice(doc, liens).faits).toEqual(['titre', 'section', 'critere']);
    });

    it('G.b la section finie, plus aucune : la seconde section se fait avec les mêmes étiquettes', () => {
        const doc = D.exempleDoc(), liens = {};
        jouer(doc, liens);
        expect(D.exercice(doc, liens).faits).toEqual([]);
    });
});

describe('E — les écarts', () => {
    it('E.a une partie mal étiquetée reste à faire : le pas la redemande', () => {
        const doc = D.exempleDoc(), liens = {};
        const titre = D.exercice(doc, liens).prochain.morceau;
        liens[titre] = 'critere';
        const p = D.exercice(doc, liens).prochain;
        expect([p.type, p.morceau]).toEqual(['titre', titre]);
    });

    it('E.b un type absent de la section est sauté', () => {
        const doc = D.exempleDoc();
        // La même grille, ses éléments observables retirés de la première section.
        [2, 3].forEach((r) => { doc.rows[r][0].lines = doc.rows[r][0].lines.slice(0, 1); });
        const types = jouer(doc, {}).map((s) => s[0]).filter((t, k, a) => k === 0 || a[k - 1] !== t);
        expect(types).toEqual(['titre', 'section', 'critere', 'niveau', 'descripteur', 'points', 'total']);
    });

    it('E.c sans tableau, aucun exercice', () => {
        expect(D.exercice({ mode: 'texte', lines: [] }, {})).toEqual({ pas: [], prochain: null, faits: [], sectionFaite: false });
        expect(D.exercice(null, {}).prochain).toBeNull();
    });
});

describe('M — les mots', () => {
    it('M.a « La première section est faite », mot pour mot ceux du 14 nov. 2026', () => {
        const t = D.TEXTES_EXERCICE.sectionFaite;
        expect(t.titre).toBe('La première section est faite');
        expect(t.note).toBe('L’application ne devine rien : sur ta propre grille, chaque partie recevra son étiquette de ta main.');
        expect(t.continuer).toBe('Continue avec la seconde section, si tu veux t’exercer encore');
        expect(t.suite).toBe('Ou touche « Voir la suite de l’exemple » : elle est déjà préparée');
        expect(D.TEXTES_EXERCICE.boutonSuite).toBe('Voir la suite de l’exemple');
        expect(D.TEXTES_EXERCICE.commentEtiqueter).toBe('Comment étiqueter ?');
    });

    it('M.b la consigne d’un pas nomme l’étiquette et la partie', () => {
        expect(D.TEXTES_EXERCICE.pas('Titre', 'Journal de lecture')).toBe('Prends « Titre », puis touche « Journal de lecture ».');
    });
});
