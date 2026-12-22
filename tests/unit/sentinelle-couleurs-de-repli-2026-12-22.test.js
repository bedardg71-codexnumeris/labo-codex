import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// SENTINELLE — 22 DÉC. 2026 · UNE COULEUR DE REPLI DEVANT CHAQUE `color-mix()` (machines modestes, piste C).
//
// Mesuré le 20 déc. : 315 déclarations des feuilles chargées emploient `color-mix()`, une seule avait une valeur de
// repli. Sous Chrome/Edge 111, Safari 16.2 et Firefox 113, un navigateur ignore la déclaration entière : le fond
// ou la bordure disparaît. Décision de Grégoire (20 déc.) : des couleurs de repli, pour un écran lisible (pas
// identique) pendant que Luciole dit avec calme que le navigateur est trop ancien.
//
// L'invariant : dans chaque feuille que charge index.html, toute déclaration qui contient `color-mix(` est précédée,
// dans le même bloc, d'une déclaration de la MÊME propriété sans `color-mix(`. Un navigateur ancien garde la
// première ; un navigateur à jour prend la seconde, comme avant.
//
// Les familles de repli retenues sont au rapport (plans de travail/RAPPORT-2026-12-22-machines-modestes.md) :
// fond teinté → transparent (le fond voisin) ; bordure d'accent → var(--bordure-claire) ou var(--bordure-moyenne) ;
// anneau, contour de focus, couleur qui porte un sens → la couleur pleine.
//
// BREAK-TEST (22 déc. 2026) : un repli retiré dans styles.css (`.hover-elevation-bleu`) → ROUGE, la ligne est nommée.

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const html = readFileSync(path.join(RACINE, 'index.html'), 'utf8');
const feuilles = [...html.matchAll(/<link rel="stylesheet" href="([^"?]+)/g)].map((m) => m[1]);

/** Les déclarations `color-mix(` sans repli d'une feuille : « fichier:ligne propriété ». */
export function sansRepli(source, nom) {
    // Les commentaires deviennent des espaces, sauts de ligne gardés : les numéros de ligne restent justes.
    const css = source.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
    const fautives = [];
    const re = /([\w-]+)\s*:\s*([^;{}]*color-mix\([^;{}]*)/g;
    let m;
    while ((m = re.exec(css))) {
        const debut = Math.max(css.lastIndexOf('{', m.index), css.lastIndexOf('}', m.index));
        const avant = css.slice(debut + 1, m.index).split(';');
        const repli = avant.some((d) => d.includes(':') && d.split(':')[0].trim() === m[1] && !d.includes('color-mix('));
        if (!repli) fautives.push(`${nom}:${css.slice(0, m.index).split('\n').length} ${m[1]}`);
    }
    return fautives;
}

describe('Couleurs de repli (machines modestes, piste C)', () => {
    it('index.html charge bien ses feuilles', () => {
        expect(feuilles).toContain('styles.css');
        expect(feuilles.length).toBeGreaterThanOrEqual(10);
    });

    it('le lecteur voit une déclaration sans repli, et se tait quand le repli est là', () => {
        expect(sansRepli('.a { color: red; background: color-mix(in srgb, red 10%, transparent); }', 'x')).toEqual(['x:1 background']);
        expect(sansRepli('.a { background: transparent;\n background: color-mix(in srgb, red 10%, transparent); }', 'x')).toEqual([]);
        // Le repli d'un autre bloc ne compte pas, ni celui d'une autre propriété.
        expect(sansRepli('.a { background: red; }\n.b { border-color: blue; background: color-mix(in srgb, red 10%, transparent); }', 'x')).toEqual(['x:2 background']);
    });

    it('chaque déclaration color-mix() d’une feuille chargée a sa couleur de repli', () => {
        const fautives = feuilles.flatMap((f) => sansRepli(readFileSync(path.join(RACINE, f), 'utf8'), f));
        expect(fautives, 'ajouter devant la déclaration la même propriété avec une couleur simple').toEqual([]);
    });
});
