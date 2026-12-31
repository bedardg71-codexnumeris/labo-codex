import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tranche } from './_helpers/tranche.js';

// SENTINELLE — LES DIX INCOHÉRENCES RELEVÉES LE 30 DÉC. 2026 (accord de Grégoire à 11 h 58).
// Ce banc lit le texte des feuilles : il garde les corrections en place, il ne remplace pas un regard sur l'iPad.

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const STYLES = sansCommentaires(lire('styles.css'));
const INDEX = lire('index.html');

/** Le corps de la première règle dont le sélecteur est exactement celui-ci. */
function regle(css, selecteur) {
    const s = selecteur.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const m = new RegExp('(?:^|\\n)\\s*' + s + '\\s*\\{([^}]*)\\}').exec(css);
    expect(m, 'règle absente : ' + selecteur).toBeTruthy();
    return m[1];
}

describe('Les défauts relevés dans les écrans', () => {
    it('1 — Exporter : deux colonnes, jamais quatre', () => {
        const colonnes = [...STYLES.matchAll(/\.travaux-archivage-options\s*\{([^}]*)\}/g)].map((m) => m[1]);
        expect(colonnes.length).toBe(2);
        expect(colonnes[0]).toContain('repeat(2, minmax(0, 1fr))');
        expect(colonnes[1]).toMatch(/grid-template-columns: minmax\(0, 1fr\)/);
    });

    it('2 — Bilan : l\'interrupteur échappe à la hauteur minimale des boutons et garde une zone touchable', () => {
        const js = lire('js/bilan-reflexif-core.js');
        expect(js).toMatch(/\.bilan-toggle\{[^}]*height:22px;min-height:0;/);
        expect(js).toMatch(/\.bilan-toggle::before\{[^}]*inset:-11px/);
    });

    // ↻ 30 déc. 2026 (#1427) : les quatre cartes de Données ont des titres sans précision ; la règle est partie avec elles.
    it('3 — aucun gris écrit en dur dans un titre de carte, et la précision sans emploi est retirée', () => {
        expect(STYLES + INDEX).not.toContain('carte-titre-precision');
        for (const m of INDEX.matchAll(/<h3 class="carte-titre-bleu"[^>]*>([\s\S]*?)<\/h3>/g)) expect(m[1]).not.toContain('--gris-moyen');
    });

    it('4 et 10 — Comparaison : le bouton « Éditer la pratique » et le menu de la source ont leurs règles', () => {
        const r = regle(STYLES, '.comparateur-editer-lien');
        expect(r).toContain('background: none');
        expect(r).toContain('color: var(--accent-primaire)');
        expect(lire('js/comparateur-pratiques.js')).toContain('class="controle-form comparateur-source-select"');
    });

    it('5 — Données : aucun orange écrit en dur sur un bouton ou un titre', () => {
        const zone = tranche(INDEX, 'id="reglages-donnees"', 'id="reglages-a-propos"', { longueurMin: 1000 });
        expect(zone).not.toMatch(/style="[^"]*#(?:ff6f00|e65100)/i);
    });

    it('5 bis — Données : « Maintenance » ne s\'écrit plus en rouge sur un en-tête foncé', () => {
        expect(STYLES).not.toContain('#accordeon-maintenance');
        expect(STYLES).toMatch(/\.accordeon > \.accordeon-header\.zone-danger-header h3,[^{]*\{\s*color: white;/);
    });

    it('6 — Accueil : le nom du jour courant passe à la ligne', () => {
        expect(regle(sansCommentaires(lire('css/accueil-aujourdhui.css')), '.auj-jour--aujourdhui .auj-jour-nom')).toContain('white-space: normal');
    });
});

describe('Les écarts de style', () => {
    it('7 — l\'accent des cases se pose sur body, où les palettes redéfinissent l\'accent', () => {
        expect(STYLES).toMatch(/\nbody\s*\{\s*accent-color: var\(--accent-primaire\);\s*\}/);
    });

    it('8 — les textes d\'introduction sont à la taille des contrôles', () => {
        for (const s of ['.zone-principale-accueil p', '.placeholder-vide', '#registre-longitudinal-conteneur .texte-aide']) {
            expect(regle(STYLES, s)).toContain('font-size: var(--taille-controle)');
        }
        expect(sansCommentaires(lire('css/tableau-notation.css'))).toMatch(/\.tn-intro,[^{]*\{[^}]*font-size: var\(--taille-controle\)/);
    });

    it('9 — les titres d\'Animation sont des titres de carte', () => {
        expect(regle(STYLES, '.outil-carte-titre')).toContain('font-size: var(--taille-titre-carte)');
    });

    it('10 — un champ est à 14 px, et le <style> d\'index.html ne le redit pas', () => {
        expect(regle(STYLES, '.controle-form')).toContain('font-size: var(--taille-controle)');
        expect(regle(INDEX, '.controle-form')).not.toContain('font-size');
        expect(STYLES).toMatch(/:where\(\.controle-form\)\s*\{\s*background-color: var\(--surface-carte\);/);
    });
});
