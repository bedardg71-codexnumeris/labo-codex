import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Sentinelle — le trait du Stylo, net et lissé (23 décembre 2026, visé 1.287).
// Grégoire a retenu au Pencil, sur son iPad, le rendu « Net et lissé » de la page d'essai : pleine finesse de l'écran,
// trait lissé, point sans mouvement (le point du « i ») gardé. Le comportement est jugé dans le navigateur par
// tests/integration/annotation-trait-net-et-lisse.spec.js ; cette sentinelle tient le calcul (fonction pure) et les
// branchements, sous Vitest (le seul banc du hook pre-push).
// Stock assumé : seuls les traits tracés depuis portent `largeurAuTrace` ; les traits posés avant gardent leur dessin
// (segments droits), à l'écran comme à l'export. Aucune donnée n'est réécrite.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');

/** Les fonctions du trait lissé, isolées du module. */
function charger() {
    const source = lire('js/travaux-outils.js');
    const corps = (nom) => {
        const debut = source.indexOf('    function ' + nom + '(');
        expect(debut, nom + ' existe').toBeGreaterThan(-1);
        return source.slice(debut, source.indexOf('\n    }\n', debut) + 7);
    };
    const debutReglages = source.indexOf('    const LISSAGE = {');
    const reglages = source.slice(debutReglages, source.indexOf('};', debutReglages) + 2);
    const OUTILS = { stylo: { sensiblePression: true, facteurPression: 2.0 }, surligneur: {} };
    // eslint-disable-next-line no-new-func
    return new Function('OUTILS', reglages + corps('courbeDePresson') + corps('calculerEpaisseurPression')
        + corps('traitEstLisse') + corps('calculerTraceLisse') + corps('fondrePointsRapproches') + corps('adoucirPoints') + corps('courbeParLesMilieux') + 'return { traitEstLisse, calculerTraceLisse, LISSAGE };')(OUTILS);
}

/** Un trait tremblé : il avance en alternant de 3 px de part et d'autre de sa ligne, sur une page tracée à 800 x 1 100. */
const tremble = () => ({ tool: 'stylo', lineWidth: 2, largeurAuTrace: 800,
    points: Array.from({ length: 41 }, (_, i) => ({ x: 0.2 + i * 0.01, y: 0.5 + (i === 0 || i === 40 ? 0 : (i % 2 ? 3 : -3) / 1100), pressure: 0.5 })) });

describe('trait net et lissé · le calcul', () => {
    it('seuls les traits qui portent la largeur de la page au tracé sont lissés', () => {
        const { traitEstLisse } = charger();
        expect(traitEstLisse({ largeurAuTrace: 800, points: [] })).toBe(true);
        expect(traitEstLisse({ points: [] }), 'un trait posé avant garde son dessin').toBe(false);
        expect(traitEstLisse({ largeurAuTrace: 0 })).toBe(false);
        expect(traitEstLisse(null)).toBe(false);
    });
    it('un point sans mouvement devient un point, de rayon épaisseur × 0,65', () => {
        const { calculerTraceLisse } = charger();
        const t = calculerTraceLisse({ tool: 'stylo', lineWidth: 2, largeurAuTrace: 800, points: [{ x: 0.5, y: 0.25, pressure: 0.5 }] }, 800, 1100);
        expect(t.segments).toEqual([]);
        expect(t.point.x).toBeCloseTo(400, 6);
        expect(t.point.y).toBeCloseTo(275, 6);
        expect(t.point.rayon).toBeCloseTo(2.5 * 0.65, 6); // 2 × (0,5 + 0,5 × 1,5) = 2,5 à pression 0,5
        // Un stylet qui tremble sur place (moins de 0,8 px) : un seul segment minuscule, que ses bouts ronds changent
        // en point (comme dans la page d'essai).
        const sur = calculerTraceLisse({ tool: 'stylo', lineWidth: 2, largeurAuTrace: 800,
            points: [{ x: 0.5, y: 0.25, pressure: 0.5 }, { x: 0.5004, y: 0.25, pressure: 0.5 }, { x: 0.5, y: 0.2503, pressure: 0.5 }] }, 800, 1100);
        expect(sur.point).toBeNull();
        expect(sur.segments.length).toBe(1);
        expect(Math.hypot(sur.segments[0].x2 - sur.segments[0].x1, sur.segments[0].y2 - sur.segments[0].y1)).toBeLessThan(0.8);
    });
    it('le tremblé est adouci, et les deux bouts ne bougent pas', () => {
        const { calculerTraceLisse } = charger();
        const t = calculerTraceLisse(tremble(), 800, 1100);
        expect(t.point).toBeNull();
        expect(t.segments.length).toBeGreaterThan(40);
        const premier = t.segments[0], dernier = t.segments[t.segments.length - 1];
        expect([premier.x1, premier.y1]).toEqual([160, 550]);
        expect(dernier.x2).toBeCloseTo(480, 6);
        expect(dernier.y2).toBeCloseTo(550, 6);
        const ecart = Math.max(...t.segments.map((s) => Math.abs(s.y2 - 550)));
        expect(ecart, 'le trait brut s\'écarte de 3 px ; lissé, de moins de 1').toBeLessThan(1);
        // La courbe est continue : chaque segment part d'où le précédent arrive, et aucun ne dépasse quelques pixels.
        for (let i = 1; i < t.segments.length; i++) {
            expect(t.segments[i].x1).toBe(t.segments[i - 1].x2);
            expect(t.segments[i].y1).toBe(t.segments[i - 1].y2);
        }
        // Pression constante : épaisseur constante, celle du trait modulée par la pression.
        for (const s of t.segments) expect(s.epaisseur).toBeCloseTo(2.5, 6);
    });
    it('le même trait donne la même courbe à toute échelle : écran agrandi, export', () => {
        const { calculerTraceLisse } = charger();
        const bouts = (segs, k) => [segs[0].x1 / k, segs[0].y1 / k, segs[segs.length - 1].x2 / k, segs[segs.length - 1].y2 / k];
        const a = calculerTraceLisse(tremble(), 800, 1100), b = calculerTraceLisse(tremble(), 2400, 3300);
        expect(b.segments.length, 'plus de segments sur une surface plus grande : la courbe reste fine').toBeGreaterThan(a.segments.length);
        bouts(b.segments, 3).forEach((v, i) => expect(v).toBeCloseTo(bouts(a.segments, 1)[i], 6));
        const ecartA = Math.max(...a.segments.map((s) => Math.abs(s.y2 - 550)));
        const ecartB = Math.max(...b.segments.map((s) => Math.abs(s.y2 - 1650))) / 3;
        expect(ecartB, 'le lissage ne dépend pas de l\'échelle du dessin').toBeCloseTo(ecartA, 1);
        // L'épaisseur reste logique : c'est l'appelant qui la met à l'échelle.
        expect(b.segments[5].epaisseur).toBeCloseTo(a.segments[5].epaisseur, 6);
    });
    it('la pression fait varier l\'épaisseur le long du trait, sans saut', () => {
        const { calculerTraceLisse } = charger();
        const t = calculerTraceLisse({ tool: 'stylo', lineWidth: 2, largeurAuTrace: 800,
            points: Array.from({ length: 30 }, (_, i) => ({ x: 0.2 + i * 0.01, y: 0.5, pressure: i < 15 ? 0.2 : 0.9 })) }, 800, 1100);
        const e = t.segments.map((s) => s.epaisseur);
        expect(Math.max(...e)).toBeGreaterThan(Math.min(...e) * 2);
        for (let i = 1; i < e.length; i++) expect(Math.abs(e[i] - e[i - 1]), 'pas de saut d\'épaisseur').toBeLessThan(0.5);
    });
});

describe('trait net et lissé · les branchements', () => {
    const annotation = lire('js/travaux-annotation.js');
    it('l\'écran et l\'export passent par le même dessin', () => {
        expect(annotation).toContain('outils.dessinerTraitLisse(ctx, trait, w, h, ratioResolution)');
        expect(lire('js/travaux-export-pdf.js')).toContain('travauxOutils.dessinerTraitLisse(ctx, trait, w, h, ratioResolution)');
    });
    it('un trait d\'un seul point est gardé, et le trait neuf porte la largeur de la page au tracé', () => {
        expect(annotation).toContain('traitEnCours.points.length > 0');
        expect(annotation).not.toContain('traitEnCours.points.length > 1');
        expect(annotation).toContain('largeurAuTrace: largeurLogique()');
    });
    it('pleine finesse : le module ne mesure plus la page par la mémoire du canevas', () => {
        expect(annotation).toContain('window.devicePixelRatio');
        expect(annotation).toMatch(/PIXELS_MAX_PAR_CANVAS = \d+/);
        // Trois lectures restent, dans les fonctions qui traduisent la mémoire du canevas en largeur de page.
        const lectures = annotation.match(/canvasAnnotation\??\.(width|height)(?! =)/g) || [];
        expect(lectures.length, 'toute mesure passe par largeurLogique() et hauteurLogique()').toBe(4);
    });
});
