import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// SENTINELLE — #1064, reste du point (2) (23 déc. 2026) : le verrou d'une originale remplacée qu'on corrige.
//
// AVANT : ouverte par « Modifier l'évaluation » puis quittée, l'originale restait `verrouillee: false` ; la reprise
// retirée, elle était restaurée en brouillon et sortait de la note (95 au lieu de 68).
// Ce banc tient les deux règles, prélevées telles quelles dans `pratique-registre.js` (aucune copie de logique) :
//   · `evaluationEstBrouillon` — l'originale remplacée qui porte `verrouAReprendre` n'est pas un brouillon ;
//   · `reprendreVerrouOriginale` — au retrait de la reprise, elle reprend son verrou et perd la marque.
// La spec `reprise-retiree-verrou-originale-1064.spec.js` éprouve les trajets et les notes des trois familles.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, 'js', f), 'utf8');
function prelever(source, depuis, jusqua) {
    const i = source.indexOf(depuis);
    const j = source.indexOf(jusqua, i);
    if (i === -1 || j === -1) throw new Error('bornes introuvables : ' + depuis);
    return source.slice(i, j);
}
const registre = lire('pratiques/pratique-registre.js');
const { evaluationEstBrouillon, reprendreVerrouOriginale } = new Function(
    prelever(registre, 'function evaluationEstBrouillon', '/** Tout ce qui décide qu\'une copie compte')
    + '\nreturn { evaluationEstBrouillon, reprendreVerrouOriginale };')();

describe('#1064 · un brouillon, sauf l\'originale remplacée dont le verrou est à reprendre', () => {
    it('non verrouillée : brouillon ; verrouillée ou sans champ (anciennes évaluations) : non', () => {
        expect(evaluationEstBrouillon({ verrouillee: false })).toBe(true);
        expect(evaluationEstBrouillon({ verrouillee: true })).toBe(false);
        expect(evaluationEstBrouillon({})).toBe(false);
        expect(evaluationEstBrouillon(null)).toBe(false);
    });
    it('originale remplacée, ouverte pour correction (la marque) : elle compte comme avant', () => {
        expect(evaluationEstBrouillon({ verrouillee: false, verrouAReprendre: true, remplaceeParId: 'EVR' })).toBe(false);
    });
    it('originale remplacée sans la marque (elle n\'était pas verrouillée) : brouillon', () => {
        expect(evaluationEstBrouillon({ verrouillee: false, remplaceeParId: 'EVR' })).toBe(true);
    });
    it('la marque sans remplacement ne fait pas compter un brouillon', () => {
        expect(evaluationEstBrouillon({ verrouillee: false, verrouAReprendre: true })).toBe(true);
    });
});

describe('#1064 · au retrait de la reprise, l\'originale reprend son verrou', () => {
    it('avec la marque : verrouillée, la marque part', () => {
        const originale = { id: 'EVO', verrouillee: false, verrouAReprendre: true, remplaceeParId: 'EVR' };
        expect(reprendreVerrouOriginale(originale)).toBe(true);
        expect(originale).toEqual({ id: 'EVO', verrouillee: true, remplaceeParId: 'EVR' });
    });
    it('sans la marque : rien ne bouge (un brouillon reste un brouillon)', () => {
        const originale = { id: 'EVO', verrouillee: false, remplaceeParId: 'EVR' };
        expect(reprendreVerrouOriginale(originale)).toBe(false);
        expect(originale.verrouillee).toBe(false);
    });
});

describe('#1064 · les trois règles du registre lisent le brouillon par la même fonction', () => {
    it('plus aucune lecture directe de `verrouillee === false` dans les trois portes', () => {
        expect(prelever(registre, 'function resultatBinaireCompte', 'return evaluation.ponderationCouverte')).toMatch(/evaluationEstBrouillon\(evaluation\)/);
        expect(prelever(registre, 'function _copieCompteParElleMeme', 'function originaleEstRemplacee')).not.toMatch(/verrouillee === false/);
        expect(prelever(registre, 'function evaluationCorrigeLaReception', 'function compterEvaluationsEcarteesDeLaNote')).not.toMatch(/verrouillee === false/);
    });
    it('les trois retraits d\'une reprise rendent le verrou', () => {
        expect(lire('liste-evaluations.js')).toMatch(/window\.reprendreVerrouOriginale\(originale\);/);
        // Les deux branches de `retirerJetonReprise` (appelée sur la reprise, ou sur l'originale elle-même).
        expect(lire('evaluation-jetons.js').match(/^ +_reprendreVerrouOriginale\(\w+\);/gm).length).toBe(2);
    });
});
