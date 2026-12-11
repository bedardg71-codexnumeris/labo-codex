import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineJs = path.resolve(__dirname, '..', '..', 'js');

// Sentinelle #646 (9 déc. 2026) — `evaluationEnCours` : UN SEUL EMPLACEMENT.
//
// `js/config.js` déclarait `let evaluationEnCours = null`. Un `let` de premier niveau d'un script
// classique vit dans la portée de script, pas sur l'objet global : le nom nu et
// `window.evaluationEnCours` étaient deux emplacements (constat du 31 août 2026 ; #674, #699, #919,
// #1034, #1142 et #1064 en sont des suites). La déclaration est maintenant un `var`.
// Le banc du navigateur est `tests/integration/evaluation-646-un-seul-emplacement.spec.js` ;
// cette sentinelle tient la déclaration elle-même, que Vitest lit à chaque poussée.

const sansCommentaires = (code) => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('#646 — evaluationEnCours n\'a qu\'un emplacement', () => {
    it('config.js le déclare par `var` (ni `let` ni `const`)', () => {
        const code = sansCommentaires(readFileSync(path.join(racineJs, 'config.js'), 'utf8'));
        expect(code).toMatch(/^var evaluationEnCours = null;$/m);
        expect(code).not.toMatch(/\b(let|const)\s+evaluationEnCours\b/);
    });

    it('aucun autre fichier de js/ ne redéclare le nom au premier niveau', () => {
        const fautifs = readdirSync(racineJs).filter((nom) => nom.endsWith('.js') && nom !== 'config.js')
            .filter((nom) => /^(let|const|var)\s+evaluationEnCours\b/m.test(sansCommentaires(readFileSync(path.join(racineJs, nom), 'utf8'))));
        expect(fautifs).toEqual([]);
    });

    it('fait de langage, témoin : `var` crée la propriété globale, `let` non', () => {
        const avecVar = vm.createContext({});
        vm.runInContext('var evaluationEnCours = null;', avecVar);
        vm.runInContext('globalThis.evaluationEnCours = { marqueur: 1 };', avecVar);
        expect(vm.runInContext('evaluationEnCours && evaluationEnCours.marqueur', avecVar)).toBe(1);

        const avecLet = vm.createContext({});
        vm.runInContext('let evaluationEnCours = null;', avecLet);
        vm.runInContext('globalThis.evaluationEnCours = { marqueur: 1 };', avecLet);
        expect(vm.runInContext('evaluationEnCours', avecLet)).toBe(null);
    });
});
