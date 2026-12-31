import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// SENTINELLE — CE QUE LE NAVIGATEUR DÉCIDE QUAND LA FEUILLE SE TAIT (30 déc. 2026, retour de Grégoire sur l'iPad).
//
// Quatre défauts du Cadre, invisibles sous Chromium et sous WebKit hors d'iOS :
//   A — Safari d'iOS écrit en bleu système les boutons et les champs de date sans couleur ;
//   B — il impose `content-box` aux champs de date gardant leur apparence native : ils débordent de leur case ;
//   C — « Réinitialiser », posé en absolu, tombait sur le filet du titre depuis la hauteur minimale de 44 px ;
//   D — l'alerte d'information portait encore le bleu d'avant Sous-bois.
// Ce banc lit le texte des feuilles : il ne remplace pas un regard sur l'iPad.

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const STYLES = sansCommentaires(lire('styles.css'));
const SOUS_BOIS = sansCommentaires(lire('css/palette-sous-bois.css'));

/** La teinte (0-360) d'une couleur #rrggbb ou rgba(). */
function teinte(couleur) {
    const v = couleur[0] === '#'
        ? [1, 3, 5].map((i) => parseInt(couleur.slice(i, i + 2), 16))
        : couleur.match(/[\d.]+/g).slice(0, 3).map(Number);
    const [r, g, b] = v;
    const max = Math.max(r, g, b);
    const d = max - Math.min(r, g, b);
    if (!d) return 0;
    const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return (h * 60 + 360) % 360;
}

describe('Ce que le navigateur décide quand la feuille se tait', () => {
    it('A — boutons, champs de date et liens ont une couleur de repli', () => {
        expect(STYLES).toMatch(/:where\(button, input\[type="date"\][^)]*\)\s*\{\s*color: inherit;/);
        expect(STYLES).toMatch(/:where\(a\)\s*\{\s*color: var\(--accent-primaire\);/);
        expect(STYLES).toMatch(/:where\(\.btn\)\s*\{[^}]*color: var\(--texte-principal\);/);
    });

    it('B — sur iOS, les champs de date et d\'heure perdent leur apparence native', () => {
        const i = STYLES.indexOf('@supports (-webkit-touch-callout: none) {');
        expect(i).toBeGreaterThan(-1);
        const regle = STYLES.slice(i, i + 400);
        expect(regle).toMatch(/\[type="date"\], \[type="time"\][^{]*\{\s*-webkit-appearance: none;/);
    });

    it('C — « Réinitialiser » reste dans le flux, sur la rangée du titre', () => {
        const regles = [...STYLES.matchAll(/[^{}]*\.btn-reset-bloc[^{}]*\{([^}]*)\}/g)].map((m) => m[1]);
        expect(regles.length).toBeGreaterThan(0);
        for (const r of regles) expect(r).not.toMatch(/position:\s*absolute/);
        const index = lire('index.html');
        const rangees = [...index.matchAll(/<div class="bloc-section-tete">([\s\S]*?)<\/div>/g)].map((m) => m[1]);
        expect(rangees.length).toBe(2);
        for (const r of rangees) expect(r).toContain('btn-reset-bloc');
        // 1.315.0 : sans ce débord, la page gagne 14 px et le parcours « Mettre ta classe en place » perd une flèche à 1180 × 820.
        expect(regles.join()).toMatch(/margin-block:\s*-7px/);
    });

    it('C bis — éditeur de grilles : nom, type et description partent du même haut (Safari du Mac descendait le menu de 3 px)', () => {
        expect(STYLES).toMatch(/:is\(#nomGrilleTemplate, #typeGrille, #descriptionGrille\) \{\s*vertical-align: top;/);
    });

    it('D — l\'alerte d\'information n\'est pas bleue dans Sous-bois, en sombre ni en clair', () => {
        for (const selecteur of [':root {', 'body.mode-clair {']) {
            const debut = SOUS_BOIS.indexOf('\n' + selecteur);
            const corps = SOUS_BOIS.slice(debut, SOUS_BOIS.indexOf('\n}', debut));
            for (const role of ['fond', 'bordure', 'texte']) {
                const m = new RegExp(`--alerte-${role}-information:\\s*([^;]+);`).exec(corps);
                expect(m, `${selecteur} ${role}`).not.toBeNull();
                const h = teinte(m[1].trim());
                expect(h >= 60 && h <= 160, `${selecteur} ${role} : teinte ${Math.round(h)}`).toBe(true);
            }
        }
    });
});
