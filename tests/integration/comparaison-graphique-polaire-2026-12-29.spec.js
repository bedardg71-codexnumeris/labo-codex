import { test, expect } from '@playwright/test';
import {
    HYBRIDE, STANDARDS, entrerDansLaDemo, ouvrirLeParcours, attendreLesColonnes, continuer, lots, poser, etat, photoDuStockage, clesChangees,
    preparerLesEchelles, ouvrirLeTableau, ouvrirLeTableauAvec, poserDesObjets
} from './harness/parcours-de-comparaison.js';

// LABO › COMPARAISON, « DES GROUPES » : LE GRAPHIQUE AU-DESSUS DU TABLEAU (29 déc. 2026).
// Consigne : plans de travail/CONSIGNE-2026-12-29-graphique-polaire-comparaison.md (§ 3, critères 1 à 11).
// Tout se joue dans la démo (données fictives). `poserDesObjets` remplace les comptes au sortir du comptage, quand le cas
// voulu n'est pas dans la démo ; les colonnes, l'alignement et le tableau restent les vrais.

const carte = (page) => page.locator('.comptri-graphique');
const A = [['Structure', 5, 11, 9, 0], ['Rigueur', 3, 16, 6, 0], ['Plausibilité', 1, 14, 10, 0], ['Nuance', 8, 14, 2, 1], ['Français écrit', 17, 3, 5, 0]];
const B = [['Structure', 2, 7, 18, 0], ['Rigueur', 4, 12, 11, 0], ['Plausibilité', 1, 10, 16, 0], ['Nuance', 6, 9, 12, 0], ['Français écrit', 16, 3, 8, 0]];
const NOMS = ['La lecture stratégique', 'La lecture analytique', 'Le plan', 'La rédaction', 'La révision', 'La citation et ses sources', 'Le commentaire oral',
    'La discussion en équipe', 'Le vocabulaire littéraire', 'La mise en contexte', 'L’interprétation personnelle', 'Interdisciplinarité anticonstitutionnelle', 'Le treizième'];
const plusieurs = (n, d) => NOMS.slice(0, n).map((nom, i) => [nom, (i * 3 + d) % 9, 8, 17 - (i * 3 + d) % 9, 0]);

/** Par série et par axe : la distance du point au centre, de 0 à 1, mesurée à l'écran (null : pas de point). */
const distances = (page) => page.evaluate(() => {
    const svg = document.querySelector('.comptri-graphique .gp');
    const milieu = (e) => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width }; };
    const bord = milieu(svg.querySelectorAll('circle.gp-grille')[3]);
    const axes = svg.querySelectorAll('path.gp-grille').length;
    return Array.from(svg.querySelectorAll('[data-gp-serie]')).map((s) => Array.from({ length: axes }, (_, i) => {
        const p = s.querySelector('[data-gp-axe="' + i + '"]');
        if (!p) return null;
        const m = milieu(p);
        return Math.hypot(m.x - bord.x, m.y - bord.y) / (bord.w / 2);
    }));
});
function attendreDistances(lues, voulues) {
    expect(lues.length).toBe(voulues.length);
    voulues.forEach((serie, s) => serie.forEach((v, i) => {
        if (v === null) expect(lues[s][i], s + '/' + i).toBeNull();
        else expect(Math.abs(lues[s][i] - v), s + '/' + i + ' : ' + lues[s][i] + ' au lieu de ' + v).toBeLessThan(0.02);
    }));
}
const part = (o, force) => (force ? o[3] : o[2] + o[3]) / (o[1] + o[2] + o[3]);
const teintes = (page) => page.locator('.comptri-legende li').evaluateAll((l) => l.map((li) => [li.textContent.trim(), li.querySelector('svg').getAttribute('class').match(/gp-serie--(\w+)/)[1]]));

test.describe('Labo › Comparaison, « Des groupes » : le graphique', () => {
    test.describe.configure({ timeout: 90000 });

    test('critères 1 et 8 : la démo telle quelle, chaque point à la part comptée ; les deux mesures ; rien d’autre ne change', async ({ page }) => {
        await entrerDansLaDemo(page);
        await ouvrirLeTableau(page);
        await expect(carte(page)).toHaveCount(1);
        const objets = (await etat(page)).calculs[0].resume.objets;
        const eleves = (await etat(page)).calculs[0].resume.eleves;
        const voulues = (force) => [objets.map((o) => {
            const c = o.comptes, n = c.defi + c.progression + c.force;
            return o.raisons['echelle-sans-reperes'] || n === 0 || n * 2 < eleves ? null : (force ? c.force : c.progression + c.force) / n;
        })];
        expect(voulues(false)[0].filter((v) => v !== null).length).toBeGreaterThanOrEqual(3);
        await expect(carte(page)).toHaveAttribute('data-vue', 'polaire');
        attendreDistances(await distances(page), voulues(false));
        const avant = await photoDuStockage(page);
        const tableau = await page.locator('.comptri-table').innerText();
        await page.click('[data-ct-mesure="force"]');
        await expect(page.locator('[data-ct-mesure="force"]')).toHaveAttribute('aria-pressed', 'true');
        attendreDistances(await distances(page), voulues(true));
        expect(await page.locator('.comptri-table').innerText()).toBe(tableau);
        expect(clesChangees(avant, await photoDuStockage(page))).toEqual([]);
    });

    test('critères 1 et 5 : deux colonnes, cinq critères, leurs parts et leur écart ; un critère sans vis-à-vis est nommé, sans rayon', async ({ page }) => {
        await entrerDansLaDemo(page);
        await poserDesObjets(page, { '': { eleves: 25, objets: A }, _b: { eleves: 27, objets: B.concat([['Créativité', 1, 1, 25, 0]]) } });
        await ouvrirLeTableauAvec(page, ['_b']);
        attendreDistances(await distances(page), [A.map((o) => part(o)), B.map((o) => part(o))]);
        const structure = page.locator('.comptri-nombres tbody tr').first();
        await expect(structure).toContainText(/80\s%25 élèves93\s%27 élèves\+13/);
        await expect(page.locator('.comptri-nombres tbody tr').nth(3)).toContainText('24 élèves sur 25');
        await expect(carte(page)).toContainText("la part se compte sur les élèves situés");
        await expect(page.locator('[data-graphique="seuls"]')).toContainText('« Créativité »');
        await expect(page.locator('.gp')).not.toContainText('Créativité');
        await expect(carte(page)).toContainText('Dans un groupe de 25 élèves, une seule personne vaut environ 4 points de pourcentage.');
        await page.click('[data-ct-mesure="force"]');
        attendreDistances(await distances(page), [A.map((o) => part(o, true)), B.map((o) => part(o, true))]);
    });

    test('critères 2 et 3 : trois axes interrompus, trois raisons ; un vrai 0 % a son point au centre', async ({ page }) => {
        await entrerDansLaDemo(page);
        const objets = [['Personne', 0, 0, 0, 25], ['Trop peu', 2, 5, 3, 15], ['Un seul seuil', 0, 0, 20, 5, { 'echelle-sans-reperes': 5 }],
            ['Zéro', 25, 0, 0, 0], ['Structure', 5, 11, 9, 0], ['Rigueur', 3, 16, 6, 0]];
        await poserDesObjets(page, { '': { eleves: 25, objets }, _b: { eleves: 25, objets: objets.map((o) => [o[0], 5, 10, 10, 0]) } });
        await ouvrirLeTableauAvec(page, ['_b']);
        attendreDistances(await distances(page), [[null, null, null, 0, 0.8, 0.88], [0.8, 0.8, 0.8, 0.8, 0.8, 0.8]]);
        expect(await page.locator('[data-raison-axe]').evaluateAll((l) => l.map((e) => [e.dataset.raisonAxe, e.textContent.replace(/\u00a0/g, ' ')]))).toEqual([
            ['personne', 'Aucun élève situé. Aucun niveau lu'],
            ['trop-peu', 'Moins de la moitié des élèves situés : 10 sur 25'],
            ['sans-seuils', 'L’échelle n’a pas ses deux seuils']
        ]);
        await expect(carte(page).locator('[data-ct-action="parcours-seuils"]')).toHaveCount(1);
        await expect(page.locator('.comptri-nombres tbody tr').nth(3)).toContainText(/0\s%25 élèves/);
    });

    test('critère 2 : une vraie échelle à un seul seuil interrompt l’axe, et « Régler les seuils » ramène à l’étape', async ({ page }) => {
        await entrerDansLaDemo(page);
        await preparerLesEchelles(page, { partielle: true });
        await ouvrirLeTableau(page);
        const attendus = (await etat(page)).calculs[0].resume.objets.filter((o) => o.raisons['echelle-sans-reperes'] > 0).length;
        expect(attendus).toBeGreaterThan(0);
        await expect(page.locator('[data-raison-axe="sans-seuils"]')).toHaveCount(attendus);
        await carte(page).locator('[data-ct-action="parcours-seuils"]').click();
        await expect(page.locator('.comptri-table')).toHaveCount(0);
        expect((await etat(page)).parcours.etape).toBe('seuils');
    });

    test('critère 4 : deux critères communs, puis treize : des barres à la même échelle', async ({ page }) => {
        await entrerDansLaDemo(page);
        for (const n of [2, 13]) {
            const un = plusieurs(n, 0), deux = plusieurs(n, 4);
            await poserDesObjets(page, { '': { eleves: 25, objets: un }, _b: { eleves: 25, objets: deux } });
            if (n === 2) await ouvrirLeTableauAvec(page, ['_b']);
            else await page.click('[data-ct-mesure="reussite"]');   // un nouveau dessin
            await expect(carte(page)).toHaveAttribute('data-vue', 'barres');
            await expect(page.locator('.gp')).toHaveCount(0);
            const longueurs = await page.locator('.comptri-barre').evaluateAll((l) => l.map((b) => (b.querySelector('.comptri-barre-part').getBoundingClientRect().width / b.querySelector('.comptri-barre-piste').getBoundingClientRect().width)));
            const voulues = un.flatMap((o, i) => [part(o), part(deux[i])]);
            expect(longueurs.length).toBe(voulues.length);
            voulues.forEach((v, i) => expect(Math.abs(longueurs[i] - v), String(i)).toBeLessThan(0.01));
        }
    });

    test('critère 6 : une colonne, puis quatre ; retirer la première ne repeint pas les autres', async ({ page }) => {
        await entrerDansLaDemo(page);
        const quatre = { '': { eleves: 25, objets: A }, _b: { eleves: 27, objets: B }, _c: { eleves: 25, objets: A }, _d: { eleves: 27, objets: B } };
        await poserDesObjets(page, quatre);
        await ouvrirLeTableauAvec(page, []);
        await expect(page.locator('.comptri-legende li')).toHaveCount(1);
        await expect(carte(page)).not.toContainText('ne prouve pas l’effet');
        await ouvrirLeTableauAvec(page, ['_b', '_c', '_d']);
        const avant = await teintes(page);
        expect(avant.map((t) => t[1]).sort()).toEqual(['1', '2', '3', '4']);
        await expect(page.locator('[data-graphique="ecart"]')).toHaveCount(0);
        await page.locator('[data-ct-action="retirer"]').first().click();
        expect(await teintes(page)).toEqual(avant.slice(1));
        // La colonne ajoutée ensuite prend la couleur libérée.
        await page.click('[data-ct-action="ajouter"]');
        expect((await etat(page)).colonnes[3].teinte).toBe(Number(avant[0][1]));
    });

    test('critère 7 : une pratique par cibles parle de cibles, un rayon par cible', async ({ page }) => {
        await entrerDansLaDemo(page);
        await ouvrirLeParcours(page);
        await page.locator('[data-ct-groupe="0"][value="' + HYBRIDE + '"]').uncheck();
        await page.locator('[data-ct-groupe="0"][value="' + STANDARDS + '"]').check();
        await attendreLesColonnes(page);
        // Des seuils posés, pour que le graphique ait des points : le premier et le dernier niveau au-dessus du plus bas.
        await continuer(page);
        for (let i = 0; i < await lots(page).count(); i++) {
            const codes = await lots(page).nth(i).locator('[data-ct-seuil="suffisance"]').evaluateAll((l) => l.map((b) => b.dataset.ctCode));
            await poser(page, i, codes[1], codes[codes.length - 1]);
        }
        await page.evaluate(() => window.ComparaisonParcours.allerA(4));
        const objets = (await etat(page)).calculs[0].resume.objets;
        expect(objets.every((o) => o.genre === 'cible')).toBe(true);
        await expect(page.locator('.comptri-nombres thead th').first()).toHaveText('Cible');
        await expect(page.locator('.comptri-nombres tbody tr')).toHaveCount(objets.length);
        await expect(carte(page)).not.toContainText('critère');
    });

    test('critère 9 : un nom de critère hostile s’affiche tel quel', async ({ page }) => {
        const mechant = '<img src=x onerror="window.__frappe=1">';
        await entrerDansLaDemo(page);
        const objets = [[mechant, 5, 10, 10, 0]].concat(A);
        await poserDesObjets(page, { '': { eleves: 25, objets }, _b: { eleves: 27, objets: B.concat([[mechant + '2', 1, 1, 25, 0]]) } });
        await ouvrirLeTableauAvec(page, ['_b']);
        await expect(page.locator('[data-graphique="seuls"]')).toContainText(mechant);
        await expect(carte(page).locator('img')).toHaveCount(0);
        expect(await page.evaluate(() => window.__frappe)).toBeUndefined();
    });

    test('critère 10 : les trois choix de rayons, comptés dans chaque groupe, et ce qui est caché est toujours dit', async ({ page }) => {
        await entrerDansLaDemo(page);
        const su = (avecNiveau, deuxTraces) => [undefined, { avecNiveau, deuxTraces }];
        const objets = (liste) => liste.map((s, i) => [NOMS[i], 5, 10, 10, 0, ...su(...s)]);
        await poserDesObjets(page, {
            '': { eleves: 25, objets: objets([[25, 25], [25, 25], [25, 25], [25, 25], [2, 20]]) },
            _b: { eleves: 24, objets: objets([[24, 24], [12, 24], [12, 12], [11, 24], [2, 24]]) }   // la moitié juste suffit ; onze ne suffisent pas
        }, 'cible');
        await ouvrirLeTableauAvec(page, ['_b']);
        const noms = () => page.locator('.comptri-nombres tbody th').allInnerTexts();
        const lignesDuTableau = await page.locator('.comptri-ligne-objet').count();
        await expect(page.locator('[data-ct-rayons="tous"]')).toHaveText('Toutes');
        expect(await noms()).toEqual(NOMS.slice(0, 5));
        await expect(page.locator('[data-graphique="caches"]')).toHaveCount(0);
        await page.click('[data-ct-rayons="niveau"]');
        expect(await noms()).toEqual(NOMS.slice(0, 3));
        await expect(page.locator('[data-graphique="caches"]')).toHaveText('3 cibles affichées sur 5. 2 sont cachées par ton choix.');
        await expect(page.locator('.gp .gp-contour')).toHaveCount(2);
        await page.click('[data-ct-rayons="traces"]');
        expect(await noms()).toEqual(NOMS.slice(0, 5));   // la cinquième : des traces sans niveau
        expect(await page.locator('.comptri-ligne-objet').count()).toBe(lignesDuTableau);
        // Un choix que rien ne satisfait : dit, sans graphique vide, et réversible.
        await poserDesObjets(page, { '': { eleves: 25, objets: objets([[1, 1], [1, 1], [1, 1]]) }, _b: { eleves: 24, objets: objets([[1, 1], [1, 1], [1, 1]]) } }, 'cible');
        await page.click('[data-ct-rayons="niveau"]');
        await expect(page.locator('[data-graphique="caches"]')).toHaveText('Aucune cible affichée sur 3. 3 sont cachées par ton choix.');
        await expect(page.locator('.gp, .comptri-nombres')).toHaveCount(0);
        await page.click('[data-ct-rayons="tous"]');
        await expect(page.locator('.gp')).toHaveCount(1);
    });

    for (const largeur of [820, 1180]) {
        for (const mode of ['clair', 'sombre']) {
            test('critère 11 : ' + largeur + ' px, mode ' + mode + ' : douze cibles, quatre groupes, ni étiquette coupée ou superposée, ni débordement', async ({ page }) => {
                await entrerDansLaDemo(page, largeur);
                await page.evaluate((m) => { document.body.classList.toggle('mode-clair', m === 'clair'); document.body.classList.toggle('mode-sombre', m === 'sombre'); }, mode);
                await poserDesObjets(page, { '': { eleves: 25, objets: plusieurs(12, 0) }, _b: { eleves: 25, objets: plusieurs(12, 2) }, _c: { eleves: 25, objets: plusieurs(12, 4) }, _d: { eleves: 25, objets: plusieurs(12, 7) } }, 'cible');
                await ouvrirLeTableauAvec(page, ['_b', '_c', '_d']);
                await expect(carte(page)).toHaveAttribute('data-vue', 'polaire');
                const mesurer = () => page.evaluate(() => {
                    const c = document.querySelector('.comptri-graphique');
                    const svg = c.querySelector('.gp');
                    const cadre = svg.getBoundingClientRect();
                    const textes = Array.from(svg.querySelectorAll('text')).map((t) => ({ t: t.textContent, r: t.getBoundingClientRect(), taille: parseFloat(getComputedStyle(t).fontSize) * cadre.width / svg.viewBox.baseVal.width }));
                    const coupes = textes.filter((x) => x.r.left < cadre.left - 0.5 || x.r.right > cadre.right + 0.5 || x.r.top < cadre.top - 0.5 || x.r.bottom > cadre.bottom + 0.5).map((x) => x.t);
                    const superposes = [];
                    textes.forEach((a, i) => textes.slice(i + 1).forEach((b) => {
                        const l = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
                        if (l > 1 && h > 6) superposes.push(a.t + ' / ' + b.t);   // la boîte d'une ligne dépasse un peu ses lettres
                    }));
                    const lum = (s) => { const v = (s.match(/[\d.]+/g) || []).slice(0, 3).map((n) => { n = Number(n) / 255; return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
                    const contraste = (x, y) => { const a = lum(x), b = lum(y); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
                    const fond = getComputedStyle(c).backgroundColor;
                    const couleurs = Array.from(svg.querySelectorAll('.gp-contour')).map((t) => getComputedStyle(t).stroke);
                    return {
                        noms: textes.length, coupes, superposes, petits: textes.filter((x) => x.taille < 12).map((x) => x.t),
                        deborde: document.documentElement.scrollWidth > window.innerWidth + 1 || c.scrollWidth > c.clientWidth + 1,
                        boutons: Array.from(c.querySelectorAll('button')).filter((b) => b.getBoundingClientRect().height < 43.5).length,
                        couleurs: new Set(couleurs).size, pales: couleurs.filter((x) => contraste(x, fond) < 3).length
                    };
                });
                const m = await mesurer();
                expect(m.noms).toBeGreaterThan(20);
                expect(Object.assign(m, { noms: 0 })).toEqual({ noms: 0, coupes: [], superposes: [], petits: [], deborde: false, boutons: 0, couleurs: 4, pales: 0 });
                // Deux groupes : le dessin et les nombres côte à côte quand la largeur le permet.
                await page.locator('[data-ct-action="retirer"]').last().click();
                await page.locator('[data-ct-action="retirer"]').last().click();
                expect(Object.assign(await mesurer(), { noms: 0 })).toEqual({ noms: 0, coupes: [], superposes: [], petits: [], deborde: false, boutons: 0, couleurs: 2, pales: 0 });
            });
        }
    }

    test('critère 11 : au clavier, la mesure change et garde le focus ; le graphique a un résumé', async ({ page }) => {
        await entrerDansLaDemo(page);
        await poserDesObjets(page, { '': { eleves: 25, objets: A } });
        await ouvrirLeTableau(page);
        await page.locator('[data-ct-mesure="force"]').focus();
        await page.keyboard.press('Space');
        await expect(page.locator('[data-ct-mesure="force"]')).toHaveAttribute('aria-pressed', 'true');
        await expect(page.locator('[data-ct-mesure="force"]')).toBeFocused();
        await expect(page.getByRole('img', { name: /Part des élèves en force, 5 critères\./ })).toHaveCount(1);
    });
});
