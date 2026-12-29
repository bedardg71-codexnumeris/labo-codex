// Tableau blanc, lot D-a (29 déc. 2026) — ce que l'exportation calcule sans rien dessiner : la page et son sens, les
// minutes des marqueurs, la place des blocs, le nom du fichier (js/tableau-blanc-export.js).
// Les fichiers eux-mêmes, relus : tests/integration/tableau-blanc-export.spec.js.

import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

const win = {};
['tableau-blanc-contenu', 'tableau-blanc-video', 'tableau-blanc-export'].forEach((m) => chargerScript('js/' + m + '.js', {}, win));
const X = win.TableauBlancExport;
const BORNE_SAFARI = 16777216;

/** L'étendue, en px dans la fenêtre du cadre. */
const vuDansLeCadre = (e, c) => [(e[0] - c.vue.x) * c.vue.z, (e[1] - c.vue.y) * c.vue.z, (e[2] - c.vue.x) * c.vue.z, (e[3] - c.vue.y) * c.vue.z];

describe('le tableau entier', () => {
    const cas = { large: [0, 0, 3000, 1000], haut: [-500, -2000, 0, 4000], petit: [10, 10, 60, 40], immense: [-40000, -3000, 60000, 90000], ruban: [0, 0, 50000, 10] };
    for (const [nom, e] of Object.entries(cas)) {
        for (const format of ['pdf', 'image']) {
            it(nom + ', en ' + format + ' : tout y est, au centre, sous la borne de Safari', () => {
                const c = X.cadrerToutLeTableau(e, format);
                const [x1, y1, x2, y2] = vuDansLeCadre(e, c);
                expect(Math.min(x1, y1)).toBeGreaterThan(0);
                expect(x2).toBeLessThan(c.largeur);
                expect(y2).toBeLessThan(c.hauteur);
                expect(x1 + x2).toBeCloseTo(c.largeur, 3);
                expect(y1 + y2).toBeCloseTo(c.hauteur, 3);
                expect(c.largeur * c.ratio * c.hauteur * c.ratio).toBeLessThan(BORNE_SAFARI * 0.6);
                expect(Math.max(c.largeur, c.hauteur) * c.ratio).toBeLessThanOrEqual(8002);
            });
        }
    }

    it('le PDF : une page lettre, dans le sens du tableau ; un petit tableau agrandi deux fois au plus', () => {
        expect(X.cadrerToutLeTableau(cas.large, 'pdf').page).toEqual({ largeur: 792, hauteur: 612 });
        expect(X.cadrerToutLeTableau(cas.haut, 'pdf').page).toEqual({ largeur: 612, hauteur: 792 });
        expect(X.cadrerToutLeTableau(cas.petit, 'pdf').vue.z).toBe(2);
        expect(X.cadrerToutLeTableau(cas.petit, 'image').vue.z).toBe(1);
    });

    it('l\'écran : la même vue ; en PDF, l\'image tient dans la page sans être déformée', () => {
        const f = { x: -30, y: 12, z: 0.7, largeur: 1100, hauteur: 600 };
        const c = X.cadrerLEcran(f, 'pdf');
        expect(c.vue).toEqual({ x: -30, y: 12, z: 0.7 });
        expect(c.page.largeur).toBe(792);
        expect(c.image.l / c.image.h).toBeCloseTo(1100 / 600, 6);
        expect(c.image.x).toBeGreaterThanOrEqual(36);
        expect(c.image.y + c.image.h).toBeLessThanOrEqual(612 - 36 + 1e-6);
        expect(X.cadrerLEcran(f, 'image').page).toBeNull();
    });
});

describe('la planche', () => {
    it('la minute de chaque marqueur ; plus fine quand deux voisins se diraient pareil', () => {
        expect(X.minutesDesMarqueurs([0, 65, 3725.4])).toEqual(['0:00', '1:05', '1:02:05']);
        expect(X.minutesDesMarqueurs([5.5, 5.7, 9])).toEqual(['0:05,5', '0:05,7', '0:09']);
        expect(X.minutesDesMarqueurs([5.51, 5.57])).toEqual(['0:05,51', '0:05,57']);
        expect(X.minutesDesMarqueurs([65.02, 65.9])).toEqual(['1:05,0', '1:05,9']);
    });

    it('deux blocs par page, entiers, sans se toucher', () => {
        const b = X.mettreEnPages(5);
        expect(b.map((x) => x.page)).toEqual([0, 0, 1, 1, 2]);
        expect([1, 2, 3, 40].map(X.pagesDeLaPlanche)).toEqual([1, 1, 2, 20]);
        expect(b[0].boite.y + b[0].boite.h).toBeLessThan(b[1].titreY - 10);
        expect(b[1].boite.y + b[1].boite.h).toBeLessThanOrEqual(792 - 36 + 1e-6);
        expect(b[0].boite.x + b[0].boite.l).toBe(612 - 36);
        expect(b[2]).toEqual({ ...b[0], page: 1 });
    });
});

describe('le nom du fichier', () => {
    const jour = new Date(2026, 11, 9);
    it('le nom du tableau et la date ; aucun caractère qu\'un système refuse', () => {
        expect(X.nomDeFichier('L\'été à Québec', '', jour, 'pdf')).toBe('L\'été à Québec - 2026-12-09.pdf');
        expect(X.nomDeFichier('Acte 1 / scène 2 : « où ? »', 'planche des marqueurs', jour, 'pdf')).toBe('Acte 1 scène 2 « où » - planche des marqueurs - 2026-12-09.pdf');
        expect(X.nomDeFichier('..\\..\\x\n\u0000<b>', '', jour, 'jpg')).toBe('x b - 2026-12-09.jpg');
    });
    it('un nom vide ou trop long', () => {
        expect(X.nomDeFichier(' ... ', '', jour, 'jpg')).toBe('Tableau - 2026-12-09.jpg');
        expect(X.nomDeFichier('é'.repeat(300), '', jour, 'pdf')).toBe('é'.repeat(80) + ' - 2026-12-09.pdf');
    });
});
