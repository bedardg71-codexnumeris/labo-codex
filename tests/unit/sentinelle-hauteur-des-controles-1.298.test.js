import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// SENTINELLE — 1.298, LOT 4 · LA HAUTEUR DES CONTRÔLES (règle 4 de Grégoire, 23 déc. 2026).
//
// 44 px au moins ; 32 px au moins dans les zones denses, dont Grégoire a arrêté la liste le 25 déc. 2026 : barres
// d'outils, tableaux, carte d'alignement, et la bande du haut (sous-onglets, sélecteur de groupe, bandeaux minces).
// Mesuré sur les 40 écrans de la démo (Chromium, 1 180 px) : 537 contrôles sous leur seuil sur 887 avant, 79 après
// (les menus dans un nœud de la carte, les cases sans étiquette d'un tableau, les liens dans une phrase).
//
// Ce que ce banc tient, sans navigateur :
//   A — la variable `--hauteur-controle` vaut 44 px, sa valeur dense 32 px ;
//   B — la règle de base donne cette hauteur aux boutons, menus, champs et zones de texte ;
//   C — chaque zone dense de la liste redéfinit la variable, et la vue simple garde son plancher de 46 px.
//
// Ce qu'il ne voit pas : une classe qui déclare un `min-height` plus petit (elle garde la main : spécificité),
// la hauteur réellement affichée, Safari, le doigt. Le verdict reste la mesure sur la démo, puis l'iPad.
//
// BREAK-TESTS (25 déc. 2026) : `--hauteur-controle: 40px` → A rougit ; `select,` retiré de la règle de base → B
// rougit ; `table,` retiré de la liste des zones denses → C rougit.

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const css = readFileSync(path.join(RACINE, 'styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

describe('1.298 lot 4 — la hauteur des contrôles', () => {
    it('A — 44 px, et 32 px en zone dense', () => {
        expect(css).toMatch(/--hauteur-controle:\s*44px;/);
        expect(css).toMatch(/--hauteur-controle-dense:\s*32px;/);
    });

    it('B — la règle de base couvre boutons, menus, champs et zones de texte', () => {
        const m = css.match(/\n([^{}]*)\{\s*min-height:\s*var\(--hauteur-controle\);\s*\}/);
        expect(m, 'la règle de base').not.toBeNull();
        const selecteurs = m[1].split(',').map((s) => s.trim());
        for (const attendu of ['button', 'select', 'textarea']) expect(selecteurs, attendu).toContain(attendu);
        expect(selecteurs.some((s) => s.startsWith('input:not([type="checkbox"])')), 'les champs, hors cases et radios').toBe(true);
    });

    it('C — les zones denses redéfinissent la variable ; les écrans allégés gardent 46 px', () => {
        const m = css.match(/\n([^{}]*)\{\s*--hauteur-controle:\s*var\(--hauteur-controle-dense\);\s*\}/);
        expect(m, 'la liste des zones denses').not.toBeNull();
        const zones = m[1].split(',').map((s) => s.trim());
        for (const z of ['table', 'header', '.sous-navigation', '.bande-groupe', '.annot-toolbar', '.annot-barre2', '.palette-flottante', '#conception-carte']) {
            expect(zones, z).toContain(z);
        }
        // ↻ 30 déc. 2026 (accueil unique) : la règle suit les écrans allégés ; la vue simple n'existe plus.
        expect(css).toMatch(/\.section-vue-simple\s*\{\s*--hauteur-controle:\s*46px;\s*--hauteur-controle-dense:\s*46px;\s*\}/);
    });
});
