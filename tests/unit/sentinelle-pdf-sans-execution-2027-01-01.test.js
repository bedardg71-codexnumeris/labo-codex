/**
 * UN PDF OUVERT NE FABRIQUE PAS DE CODE (audit du 1er janv. 2027 ; Grégoire, 11 h 33 : « réparer les pdf avant le début
 * du trimestre »). PDF.js 3.11.174 a une faille connue (CVE-2024-4367, GHSA-wgrm-67xf-hhpq) : un PDF piégé peut faire
 * exécuter du code quand `isEvalSupported` est vrai, sa valeur par défaut. Le remède officiel, sans changer de version,
 * est `isEvalSupported: false`. La CSP d'index.html bloquait déjà ce mécanisme ; ceci est une deuxième barrière.
 *
 * ROUGE ICI ? Un appel à `getDocument` a été ajouté sans `isEvalSupported: false`.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const appels = readdirSync(path.join(RACINE, 'js'), { recursive: true }).filter((f) => f.endsWith('.js')).flatMap((f) =>
    readFileSync(path.join(RACINE, 'js', f), 'utf8').split('\n')
        .map((ligne, i) => ({ ou: `js/${f}:${i + 1}`, ligne })).filter((a) => /\bgetDocument\s*\(/.test(a.ligne)));

describe('PDF.js : aucun PDF ne fabrique de code', () => {
    it('chaque appel à getDocument ferme `isEvalSupported`', () => {
        expect(appels.length).toBeGreaterThan(5);   // le relevé n'est pas vide
        expect(appels.filter((a) => !/isEvalSupported:\s*false/.test(a.ligne)).map((a) => a.ou)).toEqual([]);
    });
    it('la CSP de la page n\'autorise pas `unsafe-eval`', () => {
        const csp = readFileSync(path.join(RACINE, 'index.html'), 'utf8').match(/Content-Security-Policy" content="([^"]+)"/)[1];
        expect(csp).toContain("script-src 'self'");
        expect(csp).not.toContain('unsafe-eval');
    });
});
