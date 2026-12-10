/**
 * #1102 — DES NIVEAUX NOMMÉS PAR UN NOMBRE SEUL GARDENT L'ORDRE OÙ L'UTILISATEUR LES A ÉCRITS (décision de Grégoire,
 * 9 déc. 2026, 18 h 14 : « comme tout autre nom de niveau ; aucun tri par valeur »).
 *
 * Mesuré sur la 1.270 (`3e79f2d5`), nuit du 9 au 10 déc. : la SOURCE est déjà tarie. Depuis #1125 (22 oct. 2026), une
 * grille en points range ses niveaux en tranches de barème, une LISTE (`critere.bareme`), et une grille en niveaux les
 * range dans son échelle, une liste aussi, sous des codes (« N », « N2 »…) ; plus aucune clé « 4 », « 3 » dans
 * `descripteurs.parNiveau`. Ce banc VERROUILLE cet ordre (S), et fige ce que le STOCK d'avant #1125 montre (K).
 *
 *   S — la source : « 4 », « 3 », « 2 », « 1 » collés dans cet ordre se lisent et se créent dans cet ordre, en points
 *       comme en niveaux, et survivent à un aller-retour JSON (ce qu'IndexedDB et le partage font).
 *   K — le stock : une grille enregistrée AVANT #1125 porte `parNiveau` { "4": …, "3": … } ; l'ordre écrit y est
 *       perdu dans l'objet même (clés entières, rangées par valeur croissante), et la lecture unique du barème le
 *       montre « 1, 2, 3, 4 », chaque nom lu comme des POINTS (le niveau « 4 » devient une tranche de 4 points,
 *       sans nom ; `bareme.lireCle`). Rien n'est réécrit (décision : pas sans retour à Grégoire) ; l'ordre d'origine n'est
 *       conservé nulle part, il ne pourrait qu'être deviné.
 *
 * Grilles FICTIVES.
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { JSDOM } from 'jsdom';
import { chargerScript } from './_helpers/charger-script.js';

const fenetreDom = new JSDOM('<!doctype html><html><body></body></html>').window;

let D, A, B;
beforeAll(() => {
    const w = chargerScript('js/materiel-lecture.js', { DOMParser: fenetreDom.DOMParser });
    chargerScript('js/materiel-assistant.js', {}, w);
    chargerScript('js/materiel-dissection-lecture.js', { DOMParser: fenetreDom.DOMParser }, w);
    chargerScript('js/bareme.js', {}, w);
    D = w.materielDissectionLecture; A = w.materielAssistant; B = w.bareme;
});

let compteur = 0;
const ctx = () => ({ id: (pre) => pre + (++compteur), maintenant: '2026-12-10T05:00:00.000Z' });
const aller = (x) => JSON.parse(JSON.stringify(x));

/** Les niveaux dans l'ordre DÉCROISSANT de l'enseignant, puis un ordre quelconque (« 2 », « 4 », « 1 », « 3 »). */
function comprise(noms) {
    const lignes = [['Grille fictive', 'titre']].concat(noms.map((n) => [n, 'niveau']), [['Critère A', 'critere'], ['/ 10', 'ponderation']]);
    noms.forEach((n, i) => { lignes.push(['texte ' + n, 'descripteur'], [String(10 - 3 * i) , 'points']); });
    const doc = D.docDepuisPressePapiers({ texte: lignes.map((l) => l[0]).join('\n') });
    return D.comprendre(doc, Object.fromEntries(D.morceaux(doc).ordre.map((id, i) => [id, lignes[i][1]])));
}

const ORDRES = [['4', '3', '2', '1'], ['2', '4', '1', '3']];

describe('#1102 · S — la source garde l’ordre écrit', () => {
    ORDRES.forEach((noms) => {
        it(`S.a en points (${noms.join(', ')}) : les tranches du barème suivent l’ordre écrit, après un aller-retour JSON`, () => {
            const R = comprise(noms);
            expect(R.niveaux).toEqual(noms);
            const g = aller(A.construire(D.creation(R, {}).modele, ctx()).grille);
            expect(g.criteres[0].bareme.map((t) => t.nom)).toEqual(noms);
            expect(B.tranchesDuCritere(g.criteres[0]).map((t) => t.nom)).toEqual(noms);
            expect(g.criteres[0].descripteurs).toBeUndefined();
        });
        it(`S.b en niveaux (${noms.join(', ')}) : l’échelle garde l’ordre écrit, sous des codes qui ne sont pas des nombres`, () => {
            const R = comprise(noms);
            const valeurs = {};
            D.clesNiveaux(R).forEach((k, i) => { valeurs[k] = { min: String(i * 20), max: String(i * 20 + 19), note: String(i * 20 + 10) }; });
            const o = aller(A.construire(D.creation(R, {}, undefined, { compte: 'niveaux', valeurs }).modele, ctx()));
            expect(o.echelle.niveaux.map((n) => n.nom)).toEqual(noms);
            const codes = o.echelle.niveaux.map((n) => n.code);
            codes.forEach((c) => expect(c).not.toMatch(/^\d+$/));
            expect(Object.keys(o.grille.criteres[0].descripteurs.parNiveau)).toEqual(codes);
        });
    });
});

describe('#1102 · K — le stock d’avant #1125, tel qu’il se lit (rien n’est réécrit)', () => {
    it('K.a `parNiveau` écrit « 4, 3, 2, 1 » se relit « 1, 2, 3, 4 », et chaque nom de niveau devient des POINTS sans nom', () => {
        const critere = aller({ id: 'CR_1', type: 'analytique', ponderation: 10,
            descripteurs: { parNiveau: { '4': 'texte 4', '3': 'texte 3', '2': 'texte 2', '1': 'texte 1' } } });
        expect(Object.keys(critere.descripteurs.parNiveau)).toEqual(['1', '2', '3', '4']);
        // `bareme.lireCle` : une clé qui se lit comme des points devient une tranche de ces points, sans nom.
        expect(B.tranchesDuCritere(critere).map((t) => [t.nom, t.pointsMin, t.pointsMax, t.texte])).toEqual([
            ['', 1, 1, 'texte 1'], ['', 2, 2, 'texte 2'], ['', 3, 3, 'texte 3'], ['', 4, 4, 'texte 4']
        ]);
    });
});
