import { test, expect } from '@playwright/test';
import { ouvrirCopie, attendre } from './harness/banc-copie-annotation.js';

// LA LÉGENDE EN HAUT DE LA PALETTE (1.279, demande de Grégoire du 16 déc. 2026, capture de l'iPad).
// « Plutôt que de mettre la légende d'un code ou d'un tampon en bas de la palette, nous allons le mettre en haut de la
// palette, juste en dessous de la barre de titre, au-dessus des codes et des tampons. »
// Remplace, pour Tampons, la ligne fixée au bas de l'écran de la 1.278 (nom-tampon-bas-ecran.spec.js, retiré) et, pour
// Codes, la ligne sous la grille. La ligne est une enfant de la palette, collée sous la barre de titre : pas de
// `position: fixed` dans une palette qui défile (l'iPad la rognait, 16 déc.).

test.use({ viewport: { width: 1180, height: 820 } });

const PALETTES = {
    tampons: { id: 'travaux-palette-tampons', zone: 'travaux-tampons-nom-actif', classe: 'tampons-compacte', tuile: '.travaux-autocollant-item', vide: 'Touche un tampon : son nom paraît ici.' },
    codes: { id: 'travaux-palette-erreurs-fr', zone: 'travaux-errfr-nom-actif', classe: 'codes-compacte', tuile: '.travaux-errfr-item', vide: 'Touche un code : son nom paraît ici.' }
};

async function ouvrirCompactes(page) {
    await ouvrirCopie(page, null, {});
    await page.evaluate(() => {
        if (!document.getElementById('travaux-palette-tampons')) window.travauxOutils.togglePaletteAutocollants();
        if (!document.getElementById('travaux-palette-erreurs-fr')) window.travauxOutils.togglePaletteErreursFrancais();
    });
    await page.waitForSelector('#travaux-palette-tampons .travaux-autocollant-item');
    await page.waitForSelector('#travaux-palette-erreurs-fr .travaux-errfr-item');
    await page.evaluate((ps) => {
        Object.values(ps).forEach((d) => {
            const p = document.getElementById(d.id);
            if (!p.classList.contains(d.classe)) p.querySelector('.palette-bouton-version').click();
        });
        window.scrollTo(0, 0);
    }, PALETTES);
    await attendre(page, 300);
}

/** Où est la légende : sous la barre de titre, au-dessus de la première tuile, et si c'est bien elle qu'on voit là. */
const lire = (page, d) => page.evaluate((d) => {
    const p = document.getElementById(d.id);
    const z = document.getElementById(d.zone);
    const barre = p.querySelector('.palette-flottante-barre').getBoundingClientRect();
    const rz = z.getBoundingClientRect(), rp = p.getBoundingClientRect();
    const tuiles = [...p.querySelectorAll(d.tuile)].filter((t) => t.offsetHeight > 0);
    return {
        parent: z.parentElement.id, combien: document.querySelectorAll('#' + d.zone).length,
        texte: z.textContent, affichee: rz.height > 0,
        ecartBarre: Math.round(rz.top - barre.bottom), haut: Math.round(rz.top - rp.top), bas: Math.round(rz.bottom),
        premiere: tuiles.length ? Math.round(tuiles[0].getBoundingClientRect().top) : null,
        hauteurPalette: Math.round(rp.height), ecran: window.innerHeight,
        dansLaPalette: rz.left >= rp.left && rz.right <= rp.right,
        vue: rz.height > 0 && document.elementFromPoint(rz.left + rz.width / 2, rz.top + rz.height / 2) === z
    };
}, d);

for (const [nom, d] of Object.entries(PALETTES)) {
    test(`${nom} : la légende est juste sous la barre de titre, au-dessus des tuiles, à l’écran sans rien défiler`, async ({ page }) => {
        await ouvrirCompactes(page);
        const m = await lire(page, d);
        expect(m.parent, 'une enfant de la palette').toBe(d.id);
        expect(m.combien).toBe(1);
        expect(m.texte).toBe(d.vide);
        expect(m.ecartBarre, 'collée à la barre de titre').toBe(0);
        expect(m.bas, 'au-dessus de la première tuile').toBeLessThanOrEqual(m.premiere);
        expect(m.bas, 'dans l’écran, la page pas défilée').toBeLessThan(m.ecran);
        expect([m.dansLaPalette, m.vue]).toEqual([true, true]);

        // Une tuile touchée : son nom, à la même place, et la palette ne change pas de hauteur.
        const attendu = await page.evaluate((d) => {
            const t = [...document.getElementById(d.id).querySelectorAll(d.tuile)].filter((x) => x.offsetHeight > 0)[1];
            t.click();
            const n = t.querySelector('.travaux-autocollant-nom');
            return n ? n.textContent : t.querySelector('.travaux-errfr-numero').textContent + '. ' + t.title;
        }, d);
        const apres = await lire(page, d);
        expect(attendu.length).toBeGreaterThan(2);
        expect(apres.texte).toBe(attendu);
        expect([apres.ecartBarre, apres.haut, apres.hauteurPalette, apres.vue]).toEqual([0, m.haut, m.hauteurPalette, true]);
    });

    test(`${nom} : la palette défilée jusqu’en bas, la légende reste sous la barre de titre`, async ({ page }) => {
        await ouvrirCompactes(page);
        const avant = await lire(page, d);
        const defile = await page.evaluate((d) => {
            const p = document.getElementById(d.id);
            p.style.setProperty('height', '120px', 'important');   // assez courte pour défiler, même avec dix codes
            p.scrollTop = p.scrollHeight;
            return p.scrollTop;
        }, d);
        expect(defile, 'sans défilement, ce banc ne juge rien').toBeGreaterThan(40);
        await attendre(page, 100);
        const m = await lire(page, d);
        expect([m.ecartBarre, m.haut, m.vue]).toEqual([0, avant.haut, true]);
        expect(m.premiere, 'les premières tuiles sont passées dessous').toBeLessThan(m.bas);
    });

    test(`${nom} : étendue ou repliée, pas de légende`, async ({ page }) => {
        await ouvrirCompactes(page);
        const replier = nom === 'tampons' ? 'togglePaletteTamponsReplie' : 'togglePaletteErrFrReplie';
        await page.evaluate((f) => window.travauxOutils[f](), replier);
        expect((await lire(page, d)).affichee).toBe(false);
        await page.evaluate((f) => window.travauxOutils[f](), replier);
        expect((await lire(page, d)).affichee).toBe(true);
        await page.evaluate((d) => document.getElementById(d.id).querySelector('.palette-bouton-version').click(), d);
        expect((await lire(page, d)).affichee).toBe(false);
    });
}

test('plus rien au bas de l’écran : aucune ligne hors des palettes ; la palette fermée puis rouverte, une seule légende', async ({ page }) => {
    await ouvrirCompactes(page);
    const horsPalette = () => page.evaluate(() => [...document.querySelectorAll('.tampons-nom-actif, .travaux-errfr-nom-actif, .palette-legende')]
        .filter((z) => !z.closest('.palette-flottante')).length);
    expect(await horsPalette()).toBe(0);
    await page.evaluate(() => window.travauxOutils.togglePaletteAutocollants());
    expect(await page.evaluate(() => document.getElementById('travaux-tampons-nom-actif'))).toBeNull();
    await page.evaluate(() => window.travauxOutils.togglePaletteAutocollants());
    await attendre(page, 200);
    expect(await page.evaluate(() => document.querySelectorAll('.tampons-nom-actif').length)).toBe(1);
    expect(await horsPalette()).toBe(0);
});
