/**
 * BANC (4 déc. 2026) — FICHES DE LA NOTATION, POINT 3 (#1067) : LA LISTE DES ÉTUDIANT·ES N'ÉCRIT PAS « 0 % » SUR DU VIDE.
 * Rapport : plans de travail/RAPPORT-2026-12-04-fiches-notation.md.
 *
 * Sans pratique, la complétion est INCONNUE : `calculerTousLesIndices` rend `C: null` (lot N1b, 21 sept.). La moyenne C
 * de l'en-tête additionnait ce `null` comme un 0 et disait « moy=0 % ». Elle ne compte plus que des nombres ; sans
 * aucun nombre, « — ». Un 0 stocké avec ses drapeaux (#394) reste un 0 et compte.
 * Le P qui ne lit pas `noteConstructible` hors de « Par standards » n'est PAS changé ici : voir le rapport (la borne du
 * 21 nov. est une décision de Grégoire, gardée par sentinelle-par-standards-lots-3-4, R13b).
 * Montage : le VRAI js/etudiants.js (bac-suivi). Noms fictifs. BREAK-TEST : journal en fin de fichier.
 */
import { describe, it, expect } from 'vitest';
import { monter, storeBase } from './_helpers/bac-suivi.js';

const clone = (x) => JSON.parse(JSON.stringify(x));

function liste(indicesParDa) {
    const b = monter(storeBase(), { modules: ['js/interpretation-config.js', 'js/contexte-qualification.js', 'js/etudiants.js'], globaux: {
        determinerNiveauRaiPedagogique: () => ({ niveau: 1, pattern: 'Stable', label: 'Universel' }),
        calculerCorrelationPearson: () => 0,
        calculerTousLesIndices: (da) => clone(indicesParDa[da] || indicesParDa.defaut),
        calculerEtSauvegarderIndicesAssiduite() {}, calculerEtStockerIndicesCP() {},
        obtenirConfigPratiqueActive: () => ({ portfolio: { minimumCompletion: 0 } }), obtenirInterventionsEtudiant: () => [],
        obtenirTypePratiqueActive: () => 'sommative', obtenirTermeProduction: () => 'production', obtenirCodePratique: () => 'SOM' } });
    b.win.afficherListeEtudiantsConsultation();
    const texte = (html) => html.replace(/<[^>]+>/g, '|').replace(/[ \t\r\n]*\|[ \t\r\n]*/g, '|').replace(/\|+/g, '|').replace(/[ \t\r\n]+/g, ' ').trim();
    const rangees = b.document.getElementById('tbody-suivi-liste').children.map(tr => texte(tr.innerHTML));
    return { rangees, moyC: b.document.getElementById('moy-c').textContent, moyP: b.document.getElementById('moy-p').textContent,
        titreC: b.document.getElementById('moy-c').title };
}

describe('la moyenne C de l\'en-tête', () => {
    it('un groupe-cours sans pratique (complétion inconnue pour tout le monde) : « — », jamais « moy=0 % »', () => {
        const r = liste({ defaut: { A: 90, C: null, P: 0, noteConstructible: false } });
        expect(r.moyC).toBe('—');
        expect(r.moyP).toBe('—');
        expect(r.titreC).toContain('Moyenne C sur 0 actifs');
        // Chaque ligne : A connu, puis deux tirets pour C et P.
        expect(r.rangees.length).toBeGreaterThan(0);
        expect(r.rangees.every(x => /\|90 %\|—\|—\|/.test(x))).toBe(true);
    });
    it('des nombres et une complétion inconnue : la moyenne ne compte que les nombres', () => {
        const r = liste({ '2000001': { A: 90, C: 100, P: 80, noteConstructible: true }, '2000002': { A: 80, C: null, P: 0, noteConstructible: false },
            defaut: { A: 70, C: 50, P: 60, noteConstructible: true } });
        const avecNombre = r.rangees.filter(x => !/\|—\|—\|/.test(x)).length;
        // (100 + 50 × le reste) ÷ le nombre de lignes chiffrées : relu sur le titre, qui nomme le dénominateur.
        expect(r.titreC).toContain(`Moyenne C sur ${avecNombre} actifs`);
        expect(r.moyC).toBe(`moy=${Math.round((100 + 50 * (avecNombre - 1)) / avecNombre)} %`);
    });
    it('un 0 stocké reste un 0 et compte (#394)', () => {
        const r = liste({ '2000001': { A: 90, C: 0, P: 40, noteConstructible: true }, defaut: { A: 70, C: 100, P: 60, noteConstructible: true } });
        const n = r.rangees.length;
        expect(r.moyC).toBe(`moy=${Math.round((100 * (n - 1)) / n)} %`);
        expect(r.rangees.find(x => x.includes('2000001'))).toMatch(/\|0 %\|40 %\|/);
    });
    it('la cellule C d\'une complétion inconnue, à côté d\'un P chiffré : « — », jamais « 0 % »', () => {
        const r = liste({ '2000001': { A: 90, C: null, P: 40, noteConstructible: true }, defaut: { A: 70, C: 100, P: 60, noteConstructible: true } });
        expect(r.rangees.find(x => x.includes('2000001'))).toMatch(/\|90 %\|—\|40 %\|/);
    });
});

/* BREAK-TESTS (5 déc. 2026, js/etudiants.js ; source restaurée après chacun) :
 *   1. `.filter(estUnNombreDeLaListe)` retiré de `valeursC_actifs` (la somme d'avant) → rouges : « sans pratique »
 *      (« moy=0 % ») et « des nombres et une complétion inconnue ».
 *   2. la cellule C sans sa garde (`celluleCompletionDeLaListe` rend toujours le pourcentage) → rouge : « la cellule C d'une complétion inconnue » (« 0 % »).
 */
