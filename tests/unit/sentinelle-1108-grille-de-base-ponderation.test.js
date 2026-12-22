import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { tranche } from './_helpers/tranche.js';

// =====================================================================
// #1108 — LA « GRILLE DE BASE » DE L'ASSISTANT PORTE SA PONDÉRATION (22 déc. 2026)
// =====================================================================
// MESURÉ avant de corriger : la note ne lit que `ponderation` (`calculerPortee`). Les quatre critères de
// la grille de base portaient `poids: 25`, que rien ne lit : chaque critère comptait pour 0, et une copie
// évaluée M partout donnait une pondération couverte de 0 (0 %, sans niveau), sans être dite incomplète.
// La mesure est gardée ici, sur la forme d'AVANT, à côté de la forme d'aujourd'hui.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const source = readFileSync(path.join(racine, 'js/wizard-pratique-v2.js'), 'utf8');

/** Les critères de la grille de base, tels que l'assistant les écrit : lus dans la source, puis évalués. */
function criteresDeLaGrilleDeBase() {
    const tableau = tranche(tranche(source, 'function wizardV2CreerGrilleDemo()', 'dateCreation'), '[');
    return new Function('return ' + tableau.trim().replace(/,\s*$/, ''))();
}

let calcul;
beforeAll(() => {
    calcul = chargerScript('js/evaluation-calcul.js', { valeurNumeriqueDuNiveau: () => undefined }, { addEventListener() {}, removeEventListener() {} });
});
const porteeToutM = (criteres) => calcul.calculerPortee(criteres, () => 'M', () => 80);

describe('#1108 — la grille de base de l\'assistant de pratique', () => {
    it('ses quatre critères portent `ponderation: 25`, et plus de `poids`', () => {
        const criteres = criteresDeLaGrilleDeBase();
        expect(criteres.map(c => c.ponderation)).toEqual([25, 25, 25, 25]);
        expect(criteres.some(c => 'poids' in c)).toBe(false);
        expect(criteres.some(c => calcul.ponderationAbsente(c))).toBe(false);
    });

    it('une copie évaluée avec elle compte ses quatre critères : 100 de pondération couverte', () => {
        const portee = porteeToutM(criteresDeLaGrilleDeBase());
        expect(portee.ponderationGrille).toBe(100);
        expect(portee.ponderationCouverte).toBe(100);
        expect(portee.criteresComptes).toHaveLength(4);
        expect(portee.incomplete).toBe(false);
    });

    it('LA MESURE, sur la forme d\'avant (`poids`) : rien ne comptait, et rien ne le disait', () => {
        const avant = criteresDeLaGrilleDeBase().map(({ ponderation, ...reste }) => ({ ...reste, poids: ponderation }));
        const portee = porteeToutM(avant);
        expect(portee.ponderationGrille).toBe(0);
        expect(portee.ponderationCouverte).toBe(0);
        expect(portee.incomplete).toBe(false);          // aucun avertissement : le défaut était muet
        expect(avant.every(c => calcul.ponderationAbsente(c))).toBe(true);   // Grilles de critères dit « sans pondération »
    });
});
