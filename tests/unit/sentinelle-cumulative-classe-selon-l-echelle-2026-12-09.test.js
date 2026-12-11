/**
 * SENTINELLE — LA CUMULATIVE CLASSE SELON LES SEUILS DE L'ÉCHELLE (décision de Grégoire, 9 déc. 2026, 17 h 22).
 *
 * `identifierPattern` de js/pratiques/pratique-sommative.js rangeait les élèves sur cinq bornes fixes (60, 65, 70, 80 et
 * 85 % de P) et une mesure d'engagement. Elle suit maintenant le seuil minimal de réussite et le seuil de maîtrise de
 * l'échelle, par la règle du dépistage (`identifierPatternActuel`, lue sur `bornesDepistage`), comme les autres pratiques.
 * Le rangement (quatre profils, « Progression » retiré) est une proposition à valider par Grégoire avant fusion.
 *
 *   cd tests && npx vitest run unit/sentinelle-cumulative-classe-selon-l-echelle-2026-12-09.test.js
 *
 * BREAK-TEST (9 déc. 2026) : sur le fichier du sommet de la 1.270 (3e79f2d5), les quatre essais rougissent.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { tranche } from './_helpers/tranche.js';
import { monter, storeBase, echelleAReperes, clone, RACINE } from './_helpers/bac-suivi.js';

// Des plages volontairement loin de 60, 65, 70, 80 et 85 : rien ne peut passer par hasard.
const PLAGES = [['I', 0, 49], ['D', 50, 71], ['M', 72, 89], ['E', 90, 100]];

function cumulative({ sansReperes = false } = {}) {
    const echelle = echelleAReperes({ id: 'E_ARB', plages: PLAGES });
    if (sansReperes) { delete echelle.seuilSuffisance; delete echelle.seuilMaitrise; }
    const store = storeBase();
    store.test_echellesTemplates = [clone(echelle)];
    store.test_evaluationsSauvegardees = [{ id: 'C0', etudiantDA: '2000001', productionId: 'P1', noteFinale: 70, verrouillee: true, coursId: 'GC1', groupe: '01', echelleId: 'E_ARB' }];
    const b = monter(store, {
        modules: ['js/contexte-qualification.js', 'js/profil-etudiant-calculs.js', 'js/pratiques/pratique-sommative.js'],
        globaux: { designerPratiqueActive: () => ({ etat: 'ok', famille: 'sommative' }), obtenirTypePratiqueActive: () => 'sommative' }
    });
    const pratique = new b.win.PratiqueSommative();
    /** Le profil pour un P et un nombre de défis donnés : seule la règle de rangement est éprouvée. */
    return (p, nbDefis, c = 1) => {
        pratique.calculerPerformance = () => p;
        pratique.calculerCompletion = () => c;
        pratique.detecterDefis = () => ({ type: 'generique', defis: Array.from({ length: nbDefis }, () => ({ type: 'note-faible' })), tendance: {} });
        return pratique.identifierPattern('2000001');
    };
}

describe('la cumulative classe selon les seuils de l\'échelle', () => {
    it('1. les deux seuils de l\'échelle (50 et 72) sont les bornes, pas 60, 65, 70, 80 ni 85', () => {
        const profil = cumulative();
        expect(profil(0.49, 0).type).toBe('difficulte-persistante');
        expect(profil(0.50, 0).type).toBe('stable');              // au seuil minimal, sans défi (avant : < 60, persistante)
        expect(profil(0.50, 1).type).toBe('difficulte-emergente');
        expect(profil(0.71, 1).type).toBe('difficulte-emergente'); // avant : 70 à 80 avec défi, « défi spécifique »
        expect(profil(0.72, 1).type).toBe('defi-specifique');
        expect(profil(0.95, 1).type).toBe('defi-specifique');      // avant : ≥ 85, « progression », défi ou non
    });

    it('2. « Progression » n\'existe plus, et la mesure d\'engagement ne classe plus', () => {
        const profil = cumulative();
        expect(profil(0.95, 0).type).toBe('stable');
        expect(profil(0.55, 0, 0.05).type).toBe('stable');         // C très bas : avant, l'engagement faisait « persistante »
        expect(profil(0.55, 0).indices).toEqual({ C: 1, P: 0.55 });
    });

    it('3. sans seuil sur l\'échelle : la note de passage seule, et le test « sous la maîtrise » n\'existe pas', () => {
        const profil = cumulative({ sansReperes: true });
        expect(profil(0.59, 0).type).toBe('difficulte-persistante');
        expect(profil(0.60, 1).type).toBe('defi-specifique');
        expect(profil(0.60, 0).type).toBe('stable');
    });

    it('4. sans donnée, pas de profil ; et le code ne porte plus les bornes fixes', () => {
        const profil = cumulative();
        expect(profil(null, 0).type).toBe('insuffisant');
        const code = readFileSync(path.join(RACINE, 'js/pratiques/pratique-sommative.js'), 'utf8');
        const corps = tranche(code, '    identifierPattern(da) {', '    genererCibleIntervention(da) {')
            .replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
        expect(corps).toContain('window.identifierPatternActuel(');
        expect(corps).not.toMatch(/0\.(60|65|70|75|80|85|30)\b|engagement|'progression'/);
    });
});
