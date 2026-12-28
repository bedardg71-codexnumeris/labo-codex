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
 *
 * ↻ #1368 (1.305, 27 déc. 2026) : `identifierPattern` de la cumulative, que plus aucun écran ne lisait (#551), est retirée
 * avec `detecterDefis` et `genererCibleIntervention`. La règle tenue ici reste vraie et passe par le CHEMIN VIVANT : la
 * règle du dépistage (`identifierPatternActuel`, lue sur `bornesDepistage`), montée avec la cumulative active et son
 * échelle. Ce que la méthode ajoutait de propre (le type « insuffisant », les indices recopiés) est parti avec elle.
 * BREAK-TEST (27 déc. 2026) : avec les bornes fixes 0.60 et 0.75 remises dans `identifierPatternActuel`, les essais 1 et
 * 3 rougissent.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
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
    /** Le profil pour un P et un nombre de défis donnés : seule la règle de rangement est éprouvée. */
    return (p, nbDefis) => b.win.identifierPatternActuel(p, nbDefis > 0);
}

describe('la cumulative classe selon les seuils de l\'échelle', () => {
    it('1. les deux seuils de l\'échelle (50 et 72) sont les bornes, pas 60, 65, 70, 80 ni 85', () => {
        const profil = cumulative();
        expect(profil(0.49, 0)).toBe('Difficulté persistante');
        expect(profil(0.50, 0)).toBe('Stable');              // au seuil minimal, sans défi (avant : < 60, persistante)
        expect(profil(0.50, 1)).toBe('Difficulté émergente');
        expect(profil(0.71, 1)).toBe('Difficulté émergente'); // avant : 70 à 80 avec défi, « défi spécifique »
        expect(profil(0.72, 1)).toBe('Défi spécifique');
        expect(profil(0.95, 1)).toBe('Défi spécifique');      // avant : ≥ 85, « progression », défi ou non
    });

    it('2. « Progression » n\'existe plus : au-dessus de la maîtrise, sans défi, le profil est « Stable »', () => {
        const profil = cumulative();
        expect(profil(0.95, 0)).toBe('Stable');
        expect(profil(0.55, 0)).toBe('Stable');
    });

    it('3. sans seuil sur l\'échelle : la note de passage seule, et le test « sous la maîtrise » n\'existe pas', () => {
        const profil = cumulative({ sansReperes: true });
        expect(profil(0.59, 0)).toBe('Difficulté persistante');
        expect(profil(0.60, 1)).toBe('Défi spécifique');
        expect(profil(0.60, 0)).toBe('Stable');
    });

    it('4. la cumulative ne porte plus de rangement à elle : ni la méthode, ni les bornes fixes, ni « progression »', () => {
        const code = readFileSync(path.join(RACINE, 'js/pratiques/pratique-sommative.js'), 'utf8')
            .replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
        expect(code).not.toMatch(/identifierPattern\s*\(/);
        expect(code).not.toMatch(/'progression'|difficulte-persistante|engagement/);
    });
});
