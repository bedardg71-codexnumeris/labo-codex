import { test, expect } from '@playwright/test';
import { ouvrirCopie, attendre } from './harness/banc-copie-annotation.js';

// LE NOM DU TAMPON TOUCHÉ, AU BAS DE L'ÉCRAN (1.278, demande de Grégoire du 16 déc. 2026, essai iPad).
// « En mode compact, il faudrait que le nom de tampon soit toujours affiché en bas de la page et non sous la palette,
// sinon il faut défiler la palette. » Mesuré avant : à 1 180 × 820, la palette Tampons descend sous le bas de l'écran
// tant que la page n'est pas défilée, et la ligne collée à son bas sortait de l'écran avec elle.
// Tampons seulement (son choix) : la ligne de Codes reste sous sa grille.
// ↻ Même jour, après son essai de l'aperçu sur l'iPad : la ligne, enfant de la palette, n'y paraissait pas du tout (une
// palette qui défile rogne son enfant fixée sous Safari ; Chromium la montrait). Elle est une enfant de `body`.

test.use({ viewport: { width: 1180, height: 820 } });

async function ouvrirTamponsCompacte(page) {
    await ouvrirCopie(page, null, {});
    await page.evaluate(() => {
        if (!document.getElementById('travaux-palette-tampons')) window.travauxOutils.togglePaletteAutocollants();
        if (!document.getElementById('travaux-palette-erreurs-fr')) window.travauxOutils.togglePaletteErreursFrancais();
    });
    await page.waitForSelector('#travaux-palette-tampons .travaux-autocollant-item');
    await page.evaluate(() => {
        const p = document.getElementById('travaux-palette-tampons');
        if (!p.classList.contains('tampons-compacte')) p.querySelector('.palette-bouton-version').click();
        window.scrollTo(0, 0);
    });
    await attendre(page, 300);
}

/** Où est la ligne, à l'écran : ses bords, ceux de la palette, et si c'est bien elle qu'on voit à sa place. */
const lire = (page) => page.evaluate(() => {
    const p = document.getElementById('travaux-palette-tampons');
    const z = document.getElementById('travaux-tampons-nom-actif');
    const rp = p.getBoundingClientRect(), rz = z.getBoundingClientRect();
    const b = [...document.querySelectorAll('.bandeau-anonymisation, .bandeau-demo')].find((x) => x.offsetHeight > 0);
    return {
        ecran: window.innerHeight, texte: z.textContent, affichee: rz.height > 0,
        haut: Math.round(rz.top), bas: Math.round(rz.bottom), gauche: Math.round(rz.left), droite: Math.round(rz.right),
        palette: { haut: Math.round(rp.top), bas: Math.round(rp.bottom), gauche: Math.round(rp.left), droite: Math.round(rp.right) },
        vue: rz.height > 0 && document.elementFromPoint(rz.left + rz.width / 2, rz.top + rz.height / 2) === z,
        bandeau: b ? Math.round(b.getBoundingClientRect().top) : null
    };
});

test('la page pas défilée, la palette dépasse l’écran : le nom se lit quand même, au bas de l’écran, dans la colonne de la palette', async ({ page }) => {
    await ouvrirTamponsCompacte(page);
    const m = await lire(page);
    // Le cas du terrain : sans lui, ce banc ne juge rien.
    expect(m.palette.bas, 'la palette descend sous le bas de l’écran').toBeGreaterThan(m.ecran);
    expect(m.texte).toBe('Touche un tampon : son nom paraît ici.');
    expect(m.bas).toBeLessThanOrEqual(m.ecran - 8);
    expect(m.bas).toBeGreaterThanOrEqual(m.ecran - 12);
    expect(m.vue).toBe(true);
    expect(m.gauche).toBeGreaterThanOrEqual(m.palette.gauche);
    expect(m.droite).toBeLessThanOrEqual(m.palette.droite);

    // Un tampon touché sans rien défiler : son nom, à la même place.
    const nom = await page.evaluate(() => {
        const ligne = document.getElementById('travaux-tampons-nom-actif').getBoundingClientRect().top;
        const t = [...document.querySelectorAll('#travaux-palette-tampons .travaux-autocollant-item')].find((x) => {
            const r = x.getBoundingClientRect();
            return r.height > 0 && r.bottom <= ligne && x.querySelector('.travaux-autocollant-nom');
        });
        t.click();
        return t.querySelector('.travaux-autocollant-nom').textContent;
    });
    const apres = await lire(page);
    expect(nom.length).toBeGreaterThan(0);
    expect(apres.texte).toBe(nom);
    expect([apres.haut, apres.bas, apres.vue]).toEqual([m.haut, m.bas, true]);
});

test('la page défilée, la palette défilée : la ligne ne bouge pas, et le dernier tampon ne passe pas dessous', async ({ page }) => {
    await ouvrirTamponsCompacte(page);
    const avant = await lire(page);
    await page.evaluate(() => window.scrollTo(0, document.scrollingElement.scrollHeight));
    await attendre(page, 200);
    const page2 = await lire(page);
    expect([page2.haut, page2.bas, page2.vue]).toEqual([avant.haut, avant.bas, true]);

    const dernier = await page.evaluate(() => {
        const p = document.getElementById('travaux-palette-tampons');
        p.scrollTop = p.scrollHeight;
        const ts = [...p.querySelectorAll('.travaux-autocollant-item')].filter((x) => x.offsetHeight > 0);
        return Math.round(ts[ts.length - 1].getBoundingClientRect().bottom);
    });
    const fin = await lire(page);
    expect([fin.haut, fin.bas, fin.vue]).toEqual([avant.haut, avant.bas, true]);
    expect(dernier, 'le dernier tampon reste au-dessus de la ligne').toBeLessThanOrEqual(fin.haut);
});

test('un bandeau au bas de l’écran (anonymisation) : la ligne se pose au-dessus', async ({ page }) => {
    await ouvrirTamponsCompacte(page);
    await page.evaluate(() => document.getElementById('bandeau-mode').classList.remove('u-hide'));
    await attendre(page, 100);
    const m = await lire(page);
    expect(m.bandeau).not.toBeNull();
    expect(m.bas).toBeLessThanOrEqual(m.bandeau);
    expect(m.vue).toBe(true);
});

test('la palette déplacée : la ligne la suit en largeur ; étendue ou repliée : plus de ligne', async ({ page }) => {
    await ouvrirTamponsCompacte(page);
    await page.evaluate(() => {
        const p = document.getElementById('travaux-palette-tampons');
        p.style.right = 'auto';
        p.style.left = '300px';
    });
    const m = await lire(page);
    expect(m.palette.gauche).toBeLessThan(400);
    expect(m.gauche).toBeGreaterThanOrEqual(m.palette.gauche);
    expect(m.droite).toBeLessThanOrEqual(m.palette.droite);
    expect(m.bas).toBeLessThanOrEqual(m.ecran - 8);

    await page.evaluate(() => window.travauxOutils.togglePaletteTamponsReplie());
    expect((await lire(page)).affichee).toBe(false);
    await page.evaluate(() => window.travauxOutils.togglePaletteTamponsReplie());
    expect((await lire(page)).affichee).toBe(true);
    await page.evaluate(() => document.querySelector('#travaux-palette-tampons .palette-bouton-version').click());
    expect((await lire(page)).affichee).toBe(false);
});

test('la ligne est une enfant de `body` (l’iPad rogne une enfant fixée de la palette) ; palette cachée ou fermée, elle part', async ({ page }) => {
    await ouvrirTamponsCompacte(page);
    const etat = () => page.evaluate(() => {
        const z = document.getElementById('travaux-tampons-nom-actif');
        return z ? { parent: z.parentElement.tagName, affichee: z.getBoundingClientRect().height > 0 } : null;
    });
    expect(await etat()).toEqual({ parent: 'BODY', affichee: true });

    // En Évaluer, les palettes d'Annoter sont cachées : la ligne aussi. De retour en Annoter : elle revient.
    await page.evaluate(() => window.travauxUI.basculerMode('evaluer'));
    await page.waitForFunction(() => window.travauxUI.getModeCourant() === 'evaluer');
    await expect.poll(async () => (await etat())?.affichee ?? false).toBe(false);
    await page.evaluate(() => window.travauxUI.basculerMode('annoter'));
    await page.waitForFunction(() => window.travauxUI.getModeCourant() === 'annoter');
    await expect.poll(async () => (await etat())?.affichee ?? false).toBe(true);

    // La palette fermée : plus de ligne dans la page. Rouverte : une seule.
    await page.evaluate(() => window.travauxOutils.togglePaletteAutocollants());
    expect(await etat()).toBeNull();
    await page.evaluate(() => window.travauxOutils.togglePaletteAutocollants());
    await attendre(page, 200);
    expect(await page.evaluate(() => document.querySelectorAll('.tampons-nom-actif').length)).toBe(1);
});
