import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { tranche } from './_helpers/tranche.js';

// LA GOMME D'ANNOTER (27 décembre 2026, visée 1.307). Remplace la sentinelle #1124, qui verrouillait son retrait.
//
// Histoire : la gomme a été retirée le 20 oct. 2026 (#1124, Grégoire sur l'iPad : « la gomme n'efface pas les traits
// non plus ») ; elle n'effaçait plus que le surligneur depuis le 21 février. Le 27 déc., Grégoire la redemande : « La
// gomme aurait sa place dans la page "annoter" maintenant que le trait au stylo est plus fluide. » Décisions du même
// jour (cadrage `CADRAGE-2026-12-27-gomme-dans-annoter.md`) :
//   - elle enlève le trait ENTIER du Stylo qu'elle touche, et RIEN d'autre : un code effacé par mégarde change le
//     compte des erreurs, donc possiblement la note (12 h 48) ;
//   - un seul bouton « Gomme », dont le menu (second toucher) contient « Effacer la page » (12 h 48) ;
//   - ce qui reprend ou défait un geste passe à gauche de la barre : Position, Sélection, Dupliquer, Supprimer,
//     Gomme | Annuler, Rétablir | Stylo, Surligneur, Texte | Formes, Lignes | Couleur, Épaisseur (13 h 01). La
//     corbeille quitte donc sa place entre Annuler et Rétablir (partie C du 31 oct.) DANS LA BARRE ; la palette
//     détachée garde Annuler, Supprimer, Rétablir en bas (Grégoire, 3 nov. : en haut, ils s'accrochent au passage).
// Les gestes sont jugés dans le navigateur (`annotation-gomme.spec.js`, `deux-barres-annoter.spec.js`). Ici : la règle
// pure, et ce que le code ne doit pas redevenir.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');
const outils = lire('js/travaux-outils.js');
const annotation = lire('js/travaux-annotation.js');

/** Les fonctions pures de la gomme, extraites du module (elles ne lisent que leurs arguments). */
function chargerRegle() {
    const boite = tranche(outils, '    function boiteDesPoints(points) {', '    /* ====', { longueurMin: 200 });
    const regle = tranche(outils, '    function _distancePointSegment(p, a, b) {', '     * Reunit deux boites.', { longueurMin: 1500 });
    const source = boite + regle.slice(0, regle.lastIndexOf('    /**'))
        + '\n({ distanceEntreSegments, estTraitDeStylo, traitToucheParLaGomme });';
    return vm.runInNewContext(source);
}

/** Le corps d'une fonction du module, de sa première ligne à sa fermeture. */
const corps = (source, entete) => tranche(source, entete, '\n    }\n', { longueurMin: 80 });

describe('la gomme d\'Annoter : la règle', () => {
    const { distanceEntreSegments, estTraitDeStylo, traitToucheParLaGomme } = chargerRegle();
    const P = (x, y) => ({ x, y });
    // Une page de 1000 × 1000 px : les fractions se lisent en millièmes.
    const trait = (...pts) => ({ tool: 'stylo', lineWidth: 2, points: pts.map(([x, y]) => ({ x: x / 1000, y: y / 1000 })) });
    const touche = (t, a, b, portee = 13) => traitToucheParLaGomme(t, P(...a), P(...b), 1000, 1000, portee);

    it('distance entre deux segments : croisés, parallèles, bout à bout, réduits à un point', () => {
        expect(distanceEntreSegments(P(0, 0), P(10, 10), P(0, 10), P(10, 0))).toBe(0);
        expect(distanceEntreSegments(P(0, 0), P(10, 0), P(0, 5), P(10, 5))).toBe(5);
        expect(distanceEntreSegments(P(0, 0), P(10, 0), P(13, 4), P(20, 4))).toBe(5);
        expect(distanceEntreSegments(P(3, 4), P(3, 4), P(0, 0), P(0, 0))).toBe(5);
    });

    it('un passage qui traverse le trait le touche, même d\'un seul mouvement très long (geste rapide)', () => {
        const t = trait([200, 100], [200, 160]);
        expect(touche(t, [50, 130], [350, 130])).toBe(true);
        // Les deux bouts du mouvement sont à 150 px du trait : comparer aux points, comme le faisait Sélection, le manquerait.
        expect(Math.min(Math.hypot(50 - 200, 130 - 100), Math.hypot(350 - 200, 130 - 160))).toBeGreaterThan(100);
    });

    it('le rayon : dedans à 12 px, dehors à 14 px ; au premier contact, la gomme n\'est qu\'un point', () => {
        const t = trait([100, 200], [180, 200]);
        expect(touche(t, [140, 212], [140, 212])).toBe(true);
        expect(touche(t, [140, 214], [140, 214])).toBe(false);
        expect(touche(t, [194, 200], [194, 200])).toBe(false);     // au-delà du bout
    });

    it('le point du i (un seul point) compte', () => {
        const point = trait([100, 300]);
        expect(touche(point, [106, 304], [106, 304])).toBe(true);
        expect(touche(point, [80, 290], [120, 310])).toBe(true);   // passage par-dessus
        expect(touche(point, [130, 300], [160, 300])).toBe(false);
    });

    it('seule l\'écriture au Stylo : un ancien trait de surligneur n\'en est pas, un ancien trait de stylo en est', () => {
        expect(estTraitDeStylo({ tool: 'stylo', points: [{ x: 0, y: 0 }] })).toBe(true);
        expect(estTraitDeStylo({ points: [{ x: 0, y: 0 }, { x: 1, y: 1 }] })).toBe(true);      // d'avant : ni `mot`, ni `largeurAuTrace`
        expect(estTraitDeStylo({ tool: 'surligneur', points: [{ x: 0, y: 0 }, { x: 1, y: 1 }] })).toBe(false);
        expect(estTraitDeStylo({ tool: 'stylo', points: [] })).toBe(false);
        expect(estTraitDeStylo(null)).toBe(false);
    });
});

describe('la gomme d\'Annoter : ce que le code tient', () => {
    it('elle ne lit que les traits : ni formes, ni textes, ni tampons, ni codes', () => {
        const passer = corps(annotation, '    function passerLaGomme(a, b) {');
        expect(passer).toContain('outils.estTraitDeStylo(trait)');
        expect(passer).not.toMatch(/shapes|textAnnotations|stickers/);
    });

    it('un passage = une entrée d\'annulation déjà connue, une sauvegarde ; aucun type neuf', () => {
        const terminer = corps(annotation, '    function terminerGomme(interrompu) {');
        expect(terminer.match(/empilerUndo\('suppression-multiple'/g)).toHaveLength(1);
        expect(terminer).toContain('passage.page.strokes = passage.origine;');   // geste interrompu : les traits reviennent
        expect(annotation).not.toMatch(/empilerUndo\('(gomme|effacement)/);
        // Pendant le geste, rien ne s'empile ni ne se sauvegarde.
        for (const nom of ['commencerGomme', 'suivreGomme', 'passerLaGomme']) {
            expect(corps(annotation, '    function ' + nom + '('), nom).not.toMatch(/empilerUndo|planifierSauvegarde|sauvegarderAnnotation/);
        }
    });

    it('aucun trait ne porte l\'outil « gomme » : rien de neuf dans les données', () => {
        expect(annotation).not.toMatch(/tool:\s*'gomme'/);
        expect(outils).toMatch(/gomme: \{\s+id: 'gomme',\s+nom: 'Gomme',/);
        expect(outils).toContain("gomme: 'e',");
    });

    it('la barre : Supprimer et Gomme à la suite de la Sélection, puis Annuler et Rétablir, puis les outils de tracé', () => {
        const barre = corps(outils, '    function genererHTMLBarreAnnotation() {');
        const rangs = ["_boutonOutilBarre('selection')", "'travaux-btn-dupliquer'", "'travaux-btn-supprimer'", '_htmlGommeBarre()',
            "'travaux-btn-undo'", "'travaux-btn-redo'", "_boutonOutilBarre('stylo')", "_boutonOutilBarre('surligneur')", "_boutonOutilBarre('texte')", "_htmlFamilleBarre('formes')", 'travaux-barre2-couleur', 'travaux-btn-detacher-barre']
            .map((m) => barre.indexOf(m));
        expect(rangs.every((r) => r > -1)).toBe(true);
        expect(rangs).toEqual([...rangs].sort((a, b) => a - b));
        // « Effacer la page » n'est plus un bouton de la rangée : il loge dans le menu de la Gomme.
        expect(barre).not.toContain('effacerPage');
        const gomme = corps(outils, '    function _htmlGommeBarre() {');
        expect(gomme).toContain('data-action="travauxAnnotation.effacerPage"');
        expect(gomme).toContain('id="travaux-barre2-pop-gomme"');
    });

    it('l\'icône est de la maison, dans la main des autres ; l\'ancienne ne revient pas', () => {
        const svg = lire('icons/luciole/gomme.svg');
        expect(svg).toContain('viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"');
        expect(svg).toContain('<title>Gomme</title>');
        expect(existsSync(path.join(racine, 'icons', 'icon-eraser.svg'))).toBe(false);
        expect(outils + annotation).not.toMatch(/icon-eraser|effacerTraitAuContact/);
    });
});
