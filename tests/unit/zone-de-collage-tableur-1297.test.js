/**
 * #1297 (décision de Grégoire du 8 déc. 2026, 11 h 50) — l'exemple de la zone de collage de
 * Cadre › Groupe d'étudiant·es dit « Copiée de ton tableur... », plus de nom de produit.
 *
 *   cd tests && npx vitest run unit/zone-de-collage-tableur-1297.test.js
 *
 * Break-test (8 déc. 2026) : avec l'ancien « Depuis Excel ou Omnivox... », l'essai est rouge.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { RACINE } from './_helpers/bac-suivi.js';

const html = readFileSync(path.join(RACINE, 'index.html'), 'utf8');

describe('#1297 · la zone de collage dit « tableur »', () => {
    it('le placeholder de #v2-donneesCollees, mot pour mot', () => {
        const m = html.match(/<textarea id="v2-donneesCollees"[^>]*>/);
        expect(m).not.toBeNull();
        expect(m[0]).toContain('placeholder="Copiée de ton tableur..."');
        expect(m[0]).not.toMatch(/Excel|Omnivox/);
    });
});
