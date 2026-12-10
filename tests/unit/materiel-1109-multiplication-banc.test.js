/**
 * #1109 — LE BANC D'ABORD (décision de Grégoire, 9 déc. 2026, 18 h 14) : une partie collée « 23 points × 2 = / 46 »
 * devient une partie dont la pondération vaut 46 ; ses niveaux gardent leurs points sur 23 ; aucun multiplicateur
 * neuf. « La session vérifie d'abord, au banc, que la note obtenue est la même qu'avec le calcul « × 2 » de la
 * grille d'origine ; si elle diffère, retour à Grégoire avant de coder. »
 *
 * Ce banc MESURE, il ne corrige rien. Il fige ce que fait la 1.270 (`3e79f2d5`) :
 *   L — la LECTURE : étiquetée « Pondération », la ligne « 23 points X 2 = / 46 » donne déjà 46 (le dernier nombre).
 *   E — l'ÉQUIVALENCE : la grille créée (pondération 46, tranches sur 23) rend-elle la note de la grille d'origine ?
 *       Non : à l'évaluation, toucher une tranche pose ses points (sur 23) dans un champ « sur 46 » ; le critère
 *       compte pour points / 46, la moitié du calcul « × 2 ». Les points doublés, tapés à la main, sortent du barème.
 *
 * Grille et nombres FICTIFS.
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { JSDOM } from 'jsdom';
import { chargerScript } from './_helpers/charger-script.js';

const fenetreDom = new JSDOM('<!doctype html><html><body></body></html>').window;

let D, A, B, W;
beforeAll(() => {
    W = chargerScript('js/materiel-lecture.js', { DOMParser: fenetreDom.DOMParser });
    chargerScript('js/materiel-assistant.js', {}, W);
    chargerScript('js/materiel-dissection-lecture.js', { DOMParser: fenetreDom.DOMParser }, W);
    chargerScript('js/note-pourcentage.js', {}, W);
    chargerScript('js/bareme.js', {}, W);
    W.addEventListener = () => {}; W.removeEventListener = () => {};
    chargerScript('js/evaluation-calcul.js', { valeurNumeriqueDuNiveau: () => 0 }, W);
    D = W.materielDissectionLecture; A = W.materielAssistant; B = W.bareme;
});

let compteur = 0;
const ctx = () => ({ id: (pre) => pre + (++compteur), maintenant: '2026-12-10T05:00:00.000Z' });

/** La grille de la collègue, fictive : une première partie sur 54, une seconde sur 23 qui se multiplie par deux. */
const LIGNES = [
    ['Dissertation (grille fictive)', 'titre'],
    ['Excellent', 'niveau'], ['Bien', 'niveau'], ['Passable', 'niveau'], ['Insuffisant', 'niveau'],
    ['Compréhension', 'critere'], ['/ 54', 'ponderation'],
    ['Comprend finement', 'descripteur'], ['48-54', 'points'],
    ['Comprend l’essentiel', 'descripteur'], ['38-47', 'points'],
    ['Comprend en partie', 'descripteur'], ['27-37', 'points'],
    ['Ne comprend pas', 'descripteur'], ['0-26', 'points'],
    ['Rédaction', 'critere'], ['23 points X 2 = / 46', 'ponderation'],
    ['Rédige avec aisance', 'descripteur'], ['21-23', 'points'],
    ['Rédige clairement', 'descripteur'], ['16-20', 'points'],
    ['Rédige avec maladresse', 'descripteur'], ['11-15', 'points'],
    ['Rédige avec peine', 'descripteur'], ['0-10', 'points'],
    ['Total : / 100', 'total']
];

function grilleCreee() {
    const doc = D.docDepuisPressePapiers({ texte: LIGNES.map((l) => l[0]).join('\n') });
    const liens = Object.fromEntries(D.morceaux(doc).ordre.map((id, i) => [id, LIGNES[i][1]]));
    const R = D.comprendre(doc, liens);
    const c = D.creation(R, {});
    return { R, creation: c, grille: A.construire(c.modele, ctx()).grille };
}

/** La note d'une copie, par le moteur (`porteeDepuisEvaluation`) : la moyenne des pourcentages pondérés. */
function noteDe(grille, points) {
    const ev = { pointsAnalytiques: {}, criteres: [] };
    grille.criteres.forEach((c, i) => { ev.pointsAnalytiques[c.id] = points[i]; });
    const p = W.porteeDepuisEvaluation(ev, grille, []);
    const somme = p.criteresComptes.reduce((s, x) => s + x.valeur * Number(x.critere.ponderation), 0);
    return somme / p.ponderationCouverte;
}

describe('#1109 · L — ce que la dissection lit aujourd’hui', () => {
    it('L.a « 23 points X 2 = / 46 » étiquetée « Pondération » donne 46, le dernier nombre écrit', () => {
        const { R, creation, grille } = grilleCreee();
        expect(R.criteres.map((c) => c.pond)).toEqual([54, 46]);
        expect(creation.raisons).toEqual([]);
        expect(D.bilan(R).totalOk).toBe(true);           // 54 + 46 = 100 : la pastille du total est verte
        expect(grille.criteres.map((c) => c.ponderation)).toEqual([54, 46]);
    });
    it('L.b les tranches de « Rédaction » gardent leurs points sur 23', () => {
        const r = grilleCreee().grille.criteres[1];
        expect(r.bareme.map((t) => [t.nom, t.pointsMin, t.pointsMax])).toEqual([
            ['Excellent', 21, 23], ['Bien', 16, 20], ['Passable', 11, 15], ['Insuffisant', 0, 10]
        ]);
    });
});

describe('#1109 · E — la note de la grille créée face au calcul « × 2 » de la grille d’origine', () => {
    // La copie : 45 / 54 en compréhension ; « Bien », 18 / 23 en rédaction.
    const ORIGINE = (45 + 18 * 2) / 100 * 100;   // 81 %

    it('E.a toucher la tranche « Bien » offre 16 à 20 : ce sont les points posés, sur 23', () => {
        const r = grilleCreee().grille.criteres[1];
        expect(B.valeursOffertes(r.bareme[1])).toEqual([16, 17, 18, 19, 20]);
    });
    it('E.b avec 18 posé par la tranche, le moteur compte 18 / 46 : la note DIFFÈRE (63 % au lieu de 81 %)', () => {
        const g = grilleCreee().grille;
        expect(W._pourcentageDesPoints(g.criteres[1], 18)).toBeCloseTo(18 / 46 * 100, 9);
        const note = noteDe(g, [45, 18]);
        expect(note).toBeCloseTo(63, 9);
        expect(Math.abs(note - ORIGINE)).toBeGreaterThan(1);
    });
    it('E.c les points doublés (36), tapés à la main, rendent bien 81 %, mais sortent du barème (aucune tranche, aucun texte)', () => {
        const g = grilleCreee().grille;
        expect(noteDe(g, [45, 36])).toBeCloseTo(ORIGINE, 9);
        const lu = B.lectureDesPoints(B.tranchesDuCritere(g.criteres[1]), 36);
        expect(lu.horsBareme).toBe(true);
        expect(B.texteAtteint(g.criteres[1], 36)).toBe('');
    });
});
