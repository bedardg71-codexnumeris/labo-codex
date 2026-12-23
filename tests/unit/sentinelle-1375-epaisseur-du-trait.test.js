import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Sentinelle — #1375 (23 décembre 2026), un trait posé garde son épaisseur.
// Vécu par Grégoire : un trait de stylo déjà posé changeait d'épaisseur, à l'écran et à l'export, selon l'outil et
// l'épaisseur choisis ensuite. `calculerEpaisseurPression` (js/travaux-outils.js) lisait l'outil actif et l'épaisseur
// active. Elle ne lit plus que ses arguments, et ses trois appelants lui passent l'outil et l'épaisseur DU TRAIT.
// Le comportement est jugé dans le navigateur par tests/integration/annotation-epaisseur-trait-pose-1375.spec.js ;
// cette sentinelle tient la cause, sous Vitest (le seul banc du hook pre-push).
// Stock assumé : les données enregistrées (`lineWidth`, `pressure`) étaient justes, le correctif rétablit donc les
// anciens traits ; restent ceux dont `lineWidth` avait été réécrit par le défaut corrigé dans la 1.278 (PR n° 155).

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');

/** La fonction, isolée du module, avec ce dont elle a besoin. */
function charger() {
    const source = lire('js/travaux-outils.js');
    const corps = (nom) => {
        const debut = source.indexOf('    function ' + nom + '(');
        expect(debut, nom + ' existe').toBeGreaterThan(-1);
        return source.slice(debut, source.indexOf('\n    }\n', debut) + 7);
    };
    const texte = corps('calculerEpaisseurPression');
    const OUTILS = {
        stylo: { sensiblePression: true, facteurPression: 2.0 },
        surligneur: {}
    };
    // eslint-disable-next-line no-new-func
    const fabrique = new Function('OUTILS', corps('courbeDePresson') + texte + 'return calculerEpaisseurPression;');
    return { texte, calculer: fabrique(OUTILS) };
}

describe('#1375 · un trait posé garde son épaisseur', () => {
    it('le calcul ne lit ni l\'outil actif ni l\'épaisseur active', () => {
        expect(charger().texte).not.toMatch(/getOutilActif|outilActif|epaisseurActive/);
    });
    it('un trait de stylo : son épaisseur, modulée par la pression de chaque point', () => {
        const { calculer } = charger();
        expect(calculer(0.5, 'stylo', 4)).toBeCloseTo(5, 10);   // 4 × (0,5 + 0,5 × 1,5)
        expect(calculer(0.5, 'stylo', 2)).toBeCloseTo(2.5, 10);
        expect(calculer(1, 'stylo', 4)).toBeCloseTo(8, 10);
    });
    it('un trait de surligneur, ou un point sans pression : l\'épaisseur du trait, telle quelle', () => {
        const { calculer } = charger();
        expect(calculer(0.5, 'surligneur', 20)).toBe(20);
        expect(calculer(undefined, 'stylo', 4)).toBe(4);
        expect(calculer(0, 'stylo', 4)).toBe(4);
    });
    // Depuis le trait lissé (23 déc. 2026), le trait en cours passe par le même dessin que le redessin : deux appelants
    // directs restent (les anciens traits, à l'écran et à l'export), et le dessin lissé lit lui aussi le trait.
    it('les appelants passent l\'outil et l\'épaisseur du trait', () => {
        const annotation = lire('js/travaux-annotation.js');
        expect(lire('js/travaux-outils.js')).toContain('calculerEpaisseurPression(pression, trait.tool, trait.lineWidth)');
        expect(annotation).toContain('calculerEpaisseurPression(p.pressure, trait.tool, trait.lineWidth)');
        expect(lire('js/travaux-export-pdf.js')).toContain('calculerEpaisseurPression(p.pressure, trait.tool, trait.lineWidth)');
        for (const f of ['js/travaux-annotation.js', 'js/travaux-export-pdf.js']) {
            expect(lire(f), f).not.toMatch(/lineWidth \/ outil\.epaisseurDefaut/);
        }
    });
});
