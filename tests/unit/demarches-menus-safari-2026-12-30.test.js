// Un menu natif ignore `min-height` dans Safari du Mac (22 px au lieu de 46, mesuré le 30 déc. 2026) : seule la classe
// `vs-select` lui donne sa hauteur (css/vue-simple.css). Chromium et le WebKit de Linux ne voient pas l'écart.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const JS = resolve(__dirname, '../../js');

describe('les menus des démarches', () => {
    it('portent tous `vs-select`', () => {
        const menus = readdirSync(JS).filter((f) => /^demarche-.*\.js$/.test(f))
            .flatMap((f) => (readFileSync(resolve(JS, f), 'utf8').match(/<select[^>]*>/g) || []).map((m) => ({ f, m })));
        expect(menus.length).toBeGreaterThan(5);
        expect(menus.filter(({ m }) => !/class="[^"]*\bvs-select\b/.test(m)).map(({ f, m }) => `${f} : ${m}`)).toEqual([]);
    });
});
