import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

// 26 déc. 2026 (observation de Grégoire sur la 1.298.0) : dans la démo, le Tableau de notation du groupe « Hybride (démo) »
// disait « Ni tes productions ni ta pratique n'ont d'échelle… ». Aucune production du pack ne nommait son échelle
// (`echelleId`), et l'échelle de la pratique n'a pas de niveau saisissable. Chaque production évaluée nomme maintenant
// l'échelle de ses évaluations ; quand elles en portent deux (Artefacts 3 et 5), la majoritaire.
// Les deux échelles du pack donnent la même valeur aux niveaux qu'elles partagent : relier une production à l'une ou à
// l'autre ne déplace aucune note (banc d'intégration notes-demo-inchangees).

const PACK = chargerScript('js/pack-demo-10.js').PACK_DEMARRAGE;
const { valeurNumeriqueDuNiveau } = chargerScript('js/echelles.js');

const evaluees = PACK.productions.filter((p) => PACK.evaluationsSauvegardees.some((e) => e.productionId === p.id));

describe('démo · chaque production évaluée nomme son échelle', () => {
    it('dix productions sont évaluées (le portfolio conteneur ne l\'est pas)', () => {
        expect(evaluees.length).toBe(10);
        expect(PACK.productions.length).toBe(11);
    });

    it('chacune nomme une échelle du pack, dont les niveaux portent une valeur', () => {
        evaluees.forEach((p) => {
            const echelle = PACK.echellesTemplates.find((e) => e.id === p.echelleId);
            expect(echelle, p.titre).toBeTruthy();
            expect(echelle.niveaux.filter((n) => typeof valeurNumeriqueDuNiveau(n) === 'number').length, p.titre).toBeGreaterThan(1);
        });
    });

    it('c\'est l\'échelle de ses évaluations, la majoritaire quand elles en portent deux', () => {
        const melangees = [];
        evaluees.forEach((p) => {
            const compte = {};
            PACK.evaluationsSauvegardees.filter((e) => e.productionId === p.id).forEach((e) => { compte[e.echelleId] = (compte[e.echelleId] || 0) + 1; });
            const tri = Object.entries(compte).sort((a, b) => b[1] - a[1]);
            expect(p.echelleId, p.titre).toBe(tri[0][0]);
            if (tri.length > 1) { expect(tri[0][1], p.titre).toBeGreaterThan(tri[1][1]); melangees.push(p.titre); }
        });
        expect(melangees.sort()).toEqual(['Artefact 3', 'Artefact 5']);
    });

    it('les deux échelles donnent la même valeur aux niveaux qu\'elles partagent', () => {
        const [a, b] = PACK.echellesTemplates;
        const partages = a.niveaux.filter((n) => b.niveaux.some((m) => m.code === n.code));
        expect(partages.map((n) => n.code)).toEqual(['I', 'D', 'M', 'E']);
        partages.forEach((n) => {
            const m = b.niveaux.find((x) => x.code === n.code);
            expect(valeurNumeriqueDuNiveau(m), n.code).toBe(valeurNumeriqueDuNiveau(n));
            expect([m.min, m.max], n.code).toEqual([n.min, n.max]);
        });
    });
});
