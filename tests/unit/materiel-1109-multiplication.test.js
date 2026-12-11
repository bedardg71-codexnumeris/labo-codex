/**
 * #1109 — LE BANC D'ABORD (décision de Grégoire, 9 déc. 2026, 18 h 14) : une partie collée « 23 points × 2 = / 46 »
 * devient une partie dont la pondération vaut 46 ; ses niveaux gardent leurs points sur 23 ; aucun multiplicateur
 * neuf. « La session vérifie d'abord, au banc, que la note obtenue est la même qu'avec le calcul « × 2 » de la
 * grille d'origine ; si elle diffère, retour à Grégoire avant de coder. »
 *
 * Mesuré la nuit du 9 au 10 déc. sur la 1.270 (`3e79f2d5`) : pondération 46 et tranches sur 23, la note DIFFÉRAIT (toucher
 * la tranche « Bien » posait 18 dans un champ « sur 46 » : 63 % au lieu de 81 %). Décision de Grégoire (10 déc., 7 h 32) :
 * « les tranches de points de la partie sont doublées aussi (ex. 18-23 → 36-46), pour que la note égale celle du « × 2 »
 * de la grille d'origine. Vérifier au banc l'égalité avant fusion. » Ce banc la vérifie :
 *   L — la LECTURE : « 23 points X 2 = / 46 » donne la pondération 46 et le facteur 2 ; « X 2 = / 46 » après « / 23 » aussi ;
 *       une multiplication qui ne tombe pas juste (« 23 X 2 = / 40 ») ne se lit pas comme telle.
 *   E — l'ÉQUIVALENCE : la grille créée (pondération 46, tranches doublées) rend la note du calcul « × 2 », tranche par
 *       tranche ; sans niveaux, les réponses aussi.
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

function comprendreLignes(lignes) {
    const doc = D.docDepuisPressePapiers({ texte: lignes.map((l) => l[0]).join('\n') });
    return D.comprendre(doc, Object.fromEntries(D.morceaux(doc).ordre.map((id, i) => [id, lignes[i][1]])));
}

function grilleCreee() {
    const R = comprendreLignes(LIGNES);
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

describe('#1109 · L — ce que la dissection lit', () => {
    it('L.a « 23 points X 2 = / 46 » : pondération 46, facteur 2 ; la pastille du total est verte', () => {
        const { R, creation, grille } = grilleCreee();
        expect(R.criteres.map((c) => [c.pond, c.facteur ?? null])).toEqual([[54, null], [46, 2]]);
        expect(creation.raisons).toEqual([]);
        expect(D.bilan(R).totalOk).toBe(true);
        expect(grille.criteres.map((c) => c.ponderation)).toEqual([54, 46]);
        expect(grille.criteres[1].facteur).toBeUndefined();   // aucun multiplicateur dans la grille
    });
    it('L.b les tranches de « Rédaction » sont doublées ; celles de « Compréhension » ne bougent pas', () => {
        const g = grilleCreee().grille;
        expect(g.criteres[1].bareme.map((t) => [t.nom, t.pointsMin, t.pointsMax])).toEqual([
            ['Excellent', 42, 46], ['Bien', 32, 40], ['Passable', 22, 30], ['Insuffisant', 0, 20]
        ]);
        expect(g.criteres[0].bareme.map((t) => t.pointsMax)).toEqual([54, 47, 37, 26]);
    });
    it('L.c « X 2 = / 46 » posée après « / 23 » sur le même critère : même lecture', () => {
        const lignes = LIGNES.map((l) => (l[0] === '23 points X 2 = / 46' ? ['/ 23', 'ponderation'] : l));
        lignes.splice(lignes.findIndex((l) => l[0] === '/ 23') + 1, 0, ['X 2 = / 46', 'ponderation']);
        const R = comprendreLignes(lignes);
        expect(R.criteres[1].pond).toBe(46);
        expect(R.criteres[1].facteur).toBe(2);
        expect(R.sansPlace).toEqual([]);
    });
    it('L.d une multiplication fausse (« 23 X 2 = / 40 ») ne multiplie rien : le dernier nombre, comme avant', () => {
        expect(D.multiplication('23 points X 2 = / 40')).toBeNull();
        expect(D.multiplication('23 points × 2 = / 46')).toEqual({ base: 23, facteur: 2, ponderation: 46 });
        expect(D.multiplication('/ 46')).toBeNull();
    });
});

describe('#1109 · E — la note de la grille créée égale celle du calcul « × 2 »', () => {
    // La copie : 45 / 54 en compréhension ; « Bien », 18 / 23 en rédaction, soit 36 / 46 après le « × 2 ».
    const ORIGINE = (45 + 18 * 2) / 100 * 100;   // 81 %

    it('E.a toucher la tranche « Bien » offre les points doublés', () => {
        const r = grilleCreee().grille.criteres[1];
        expect(B.valeursOffertes(r.bareme[1])).toEqual([32, 33, 34, 35, 36, 37, 38, 39, 40]);
    });
    it('E.b chaque niveau de la grille d’origine rend, par sa tranche, la note du « × 2 »', () => {
        const g = grilleCreee().grille;
        [[21, 0], [18, 1], [12, 2], [5, 3]].forEach(([sur23, tranche]) => {
            const pose = sur23 * 2;
            // La tranche que ces points désignent est celle du niveau (au-delà de dix valeurs, l'écran offre les bornes et
            // l'enseignant·e tape les points : `bareme.valeursOffertes`, inchangé).
            expect(B.lectureDesPoints(B.tranchesDuCritere(g.criteres[1]), pose).tranche.nom).toBe(g.criteres[1].bareme[tranche].nom);
            expect(noteDe(g, [45, pose])).toBeCloseTo((45 + sur23 * 2), 9);
        });
        expect(noteDe(g, [45, 36])).toBeCloseTo(ORIGINE, 9);
    });
    it('E.c sans niveaux : les réponses portent leurs points doublés, et la note est la même', () => {
        const lignes = [['Grille fictive', 'titre'], ['Rédaction', 'critere'], ['23 points X 2 = / 46', 'ponderation'],
            ['Rédige avec aisance', 'descripteur'], ['20-23', 'points'], ['Rédige avec peine', 'descripteur'], ['0-19', 'points']];
        const R = comprendreLignes(lignes);
        const g = A.construire(D.creation(R, {}).modele, ctx()).grille;
        expect(B.tranchesDuCritere(g.criteres[0]).map((t) => [t.pointsMin, t.pointsMax])).toEqual([[40, 46], [0, 38]]);
        expect(noteDe(g, [36])).toBeCloseTo(18 * 2 / 46 * 100, 9);
    });
});
