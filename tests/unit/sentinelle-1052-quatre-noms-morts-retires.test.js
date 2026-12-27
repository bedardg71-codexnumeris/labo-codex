/**
 * #1052 (accord de Grégoire du 8 déc. 2026, 11 h 51) — les fonctions mortes de `grilles.js` inscrites au
 * registre des noms protégés sont retirées, avec leurs lignes de `noms_stables.json`. Rien ne change à l'écran.
 *
 * La fiche en nommait cinq. Mesuré sur `main` (bf22d44) le 8 déc. : `basculerVerrouillageCritere` était déjà
 * parti, fonction et ligne du registre, avec l'autorisation du 28 oct. (14 h 42) ; il en restait quatre.
 * Preuve d'absence d'appelant avant retrait : `git grep -w <nom>` sur tout le dépôt ne rendait que la
 * définition, l'export `window.`, les commentaires et la ligne du registre ; aucun `data-action`, aucun
 * gabarit, aucun test qui l'appelle.
 *
 *   cd tests && npx vitest run unit/sentinelle-1052-quatre-noms-morts-retires.test.js
 *
 * Break-test (8 déc. 2026) : remettre `window.enregistrerCommeGrille = …` dans grilles.js, ou la ligne de
 * `sauvegarderCritere` dans noms_stables.json, rend l'essai rouge.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { RACINE } from './_helpers/bac-suivi.js';

const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');
const sansCommentaires = (code) => code.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
const MORTS = ['sauvegarderCritere', 'sauvegarderEtFermer', 'annulerAjoutCritere', 'basculerVerrouillageCritere', 'enregistrerCommeGrille'];

describe('#1052 · les noms morts de grilles.js sont partis', () => {
    const grilles = sansCommentaires(lire('js/grilles.js'));
    const registre = JSON.parse(lire('noms_stables.json'));
    const nomsDuRegistre = Object.values(registre.identifiants).flatMap((f) => (f && f.noms) ? f.noms.map((n) => n.nom) : []);
    const html = lire('index.html');

    for (const nom of MORTS) {
        it(`${nom} : ni défini, ni exporté, ni inscrit, ni branché`, () => {
            expect(grilles).not.toMatch(new RegExp(`\\b${nom}\\b`));
            expect(nomsDuRegistre).not.toContain(nom);
            expect(html).not.toMatch(new RegExp(`data-(action|on-change)="${nom}"`));
        });
    }

    it('le registre garde les noms vivants de grilles.js', () => {
        expect(nomsDuRegistre.length).toBeGreaterThan(10);
        // ↻ 1.306 (#628) : `modifierCritere` et `calculerTotalPonderationCriteres`, que plus rien n'atteignait,
        // sont sortis du registre à leur tour (accord de Grégoire, 27 déc. 2026).
        expect(nomsDuRegistre).toContain('sauvegarderGrilleTemplate');
        expect(nomsDuRegistre).toContain('getTypeCritereLabel');
    });
});
