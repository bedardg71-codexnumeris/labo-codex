import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// #1183 (20 déc. 2026) — À LA FUSION, LA PALETTE DES TAMPONS EST UN TOUT.
//
// Avant (mesuré le 20 déc. sur main, 1.280.1) : deux rangées, « Les textes de tes tampons » et « Tes tampons
// personnalisés », chacune gardée ou prise en entier ; les réglages d'affichage restaient à l'appareil. Le tampon à
// soi de l'autre codex venait sans son texte ni son dessin si l'on gardait les siens ; les siens se perdaient si l'on
// prenait ceux de l'autre.
//
// CE QUE CE BANC JUGE, par le vrai geste (menu Codex › « Fusionner avec un codex… ») : un codex « de l'autre
// appareil » fabriqué par le vrai `Codex.generer`, à la palette différente (un tampon à soi de chaque côté, un texte
// de tampon fourni retouché des deux côtés, un ordre, des couleurs, une catégorie retirée là-bas). Une seule rangée,
// « Ta palette de tampons » ; ce qui est en base après chacun des deux choix. Noms fictifs.
//
// CE QU'IL NE JUGE PAS : WebKit et l'iPad (verdict du Mac) ; l'ouverture d'un codex (inchangée, supposition S-B1).

const ICI = {
    tamponsPersonnalises: [{ id: 'custom-1183-ici', nom: 'Nuance fictive', categorie: 'cat-1183-a', nomCategorie: 'Repères fictifs' }],
    retroactionsObservations: { 'custom-1183-ici': 'Texte de Nuance.', 'sig-a-reviser': 'Retouché ici.' },
    personnalisationObservations: { 'custom-1183-ici': { imageBase64: 'data:image/svg+xml;base64,PHN2Zy8+' } },
    ordreCategories: ['cat-1183-a', 'observations', 'action', 'signalement', 'revision'],
    couleursCategories: { 'cat-1183-a': '#225577' }
};
const AUTRE = {
    tamponsPersonnalises: [{ id: 'custom-1183-autre', nom: 'Reprise fictive', categorie: 'cat-1183-b', nomCategorie: 'Autre famille fictive' }],
    retroactionsObservations: { 'custom-1183-autre': 'Texte de Reprise.', 'sig-a-reviser': 'Retouché là-bas.' },
    personnalisationObservations: { 'custom-1183-autre': { imageBase64: 'data:image/svg+xml;base64,PHN2ZyAvPg==' } },
    ordreCategories: ['observations', 'action', 'signalement', 'revision', 'cat-1183-b'],
    couleursCategories: { 'cat-1183-b': '#775522' },
    categoriesMasquees: ['revision']
};

/** Démarre l'application et attend que le stockage soit prêt (un événement, pas un délai). */
async function demarrer(page) {
    page.setDefaultTimeout(15000);
    await page.goto(indexHtml); await page.waitForFunction(() => window.demarrageTermine === true);
    await page.waitForFunction(() => typeof window.auDbPret === 'function' && !!window.Codex && !!window.CodexFusionFenetre);
    await page.evaluate(() => new Promise((r) => window.auDbPret(r)));
}

/** L'espace (hors clés internes) : le point de départ commun des deux appareils. */
function lireLEspace(page) {
    return page.evaluate(async () => {
        const etat = {};
        for (const k of await db.keys()) {
            if (k.charAt(0) === '_') continue;
            const v = await db.get(k, null);
            if (v !== null) etat[k] = v;
        }
        return etat;
    });
}

/** Le codex de l'autre appareil, par le vrai `Codex.generer`, dans un contexte à part. */
async function fabriquerLAutreCodex(browser, chemin, depart) {
    const contexte = await browser.newContext();
    const page = await contexte.newPage();
    await demarrer(page);
    const b64 = await page.evaluate(async ({ depart, donnees }) => {
        Object.keys(depart).forEach((k) => db.setSync(k, depart[k]));
        Object.keys(donnees).forEach((k) => db.setSync(k, donnees[k]));
        await db.flush();
        window.SecuriteExportPreview.previewZipEtConfirmer = async () => true;
        const rendu = await Codex.generer({ nom: 'Codex de l\'autre appareil' });
        const o = new Uint8Array(await rendu.blob.arrayBuffer());
        let binaire = '';
        for (let i = 0; i < o.length; i += 0x8000) binaire += String.fromCharCode.apply(null, o.subarray(i, i + 0x8000));
        return btoa(binaire);
    }, { depart, donnees: AUTRE });
    fs.writeFileSync(chemin, Buffer.from(b64, 'base64'));
    await contexte.close();
}

/** L'espace d'ici, un codex actif (le menu ne propose « Fusionner » qu'alors), puis la fenêtre ouverte. */
async function preparerEtOuvrir(page, browser, fichier) {
    await demarrer(page);
    await fabriquerLAutreCodex(browser, fichier, await lireLEspace(page));
    await page.evaluate(async (donnees) => {
        Object.keys(donnees).forEach((k) => db.setSync(k, donnees[k]));
        db.setSync('_codex_etat', { actif: true, nom: 'Codex d\'ici', derniereSauvegarde: new Date().toISOString(), modificationsDepuis: null, manifeste: null, temoinFiable: true });
        await db.flush();
    }, ICI);
    await page.reload(); await page.waitForFunction(() => window.demarrageTermine === true);
    await page.waitForFunction(() => typeof window.auDbPret === 'function' && !!window.Codex && !!window.CodexFusionFenetre);
    await page.evaluate(() => new Promise((r) => window.auDbPret(r)));
    await ouvrirLaFenetre(page, fichier);
}

async function ouvrirLaFenetre(page, fichier) {
    await page.locator('#btn-codex').click();
    const item = page.locator('#codex-menu-fusionner');
    await expect(item, 'témoin : le codex est actif, « Fusionner » est proposé').toBeVisible();
    const [choix] = await Promise.all([page.waitForEvent('filechooser'), item.click()]);
    await choix.setFiles(fichier);
    await expect(page.locator('#fusion-codex-fenetre .fusion2-fenetre')).toBeVisible({ timeout: 30000 });
}

const rangee = (page, titre) => page.locator('#fusion-codex-fenetre .fusion2-rangee', { has: page.locator('.fusion2-rangee-titre', { hasText: titre }) });
const bouton = (r, cote) => r.locator('.fusion2-garder[data-cote="' + cote + '"]');

function lireLaPalette(page) {
    return page.evaluate(async () => {
        const lire = async (k) => db.get(k, null);
        const textes = (await lire('retroactionsObservations')) || {};
        const retouches = (await lire('personnalisationObservations')) || {};
        return {
            definitions: ((await lire('tamponsPersonnalises')) || []).map((t) => t.id).sort(),
            textes: { ici: textes['custom-1183-ici'], autre: textes['custom-1183-autre'], fourni: textes['sig-a-reviser'] },
            dessins: Object.keys(retouches).sort(),
            ordre: await lire('ordreCategories'),
            couleurs: await lire('couleursCategories'),
            masquees: await lire('categoriesMasquees')
        };
    });
}

/** Choisit un côté pour la palette, fusionne, ferme la fin. */
async function fusionnerEnChoisissant(page, cote) {
    const fenetre = page.locator('#fusion-codex-fenetre');
    const palette = rangee(page, 'Ta palette de tampons');
    await bouton(palette, cote).click();
    await expect(fenetre.locator('[data-fusion="fusionner"]')).toBeEnabled();
    await fenetre.locator('[data-fusion="fusionner"]').click();
    await expect(page.getByText('Fusion terminée.', { exact: false })).toBeVisible({ timeout: 30000 });
    const fin = page.locator('#overlay-ui-dialogue');
    const texte = await fin.innerText();
    await fin.getByRole('button', { name: 'Fermer', exact: true }).click();
    await expect(fin).toHaveCount(0);
    return texte;
}

test.describe('#1183 — la palette des tampons, un tout à la fusion', () => {
    test('une seule rangée, « Ta palette de tampons » ; garder la mienne : le tampon de l\'autre codex vient avec son texte et son dessin', async ({ page, browser }) => {
        test.setTimeout(120000);
        const fichier = test.info().outputPath('codex-de-l-autre-appareil.zip');
        await preparerEtOuvrir(page, browser, fichier);
        const fenetre = page.locator('#fusion-codex-fenetre');

        await expect(fenetre.getByText('Différent des deux côtés (1)')).toBeVisible();
        const palette = rangee(page, 'Ta palette de tampons');
        await expect(palette).toHaveCount(1);
        await expect(rangee(page, 'Les textes de tes tampons'), 'les textes n\'ont plus de rangée à eux').toHaveCount(0);
        await expect(fenetre.locator('.fusion2-rangee')).toHaveCount(1);
        await expect(palette.locator('.fusion2-qui')).toHaveText('Les catégories et les tampons montrés, leur ordre, leurs couleurs, leurs raccourcis, leurs textes et leurs dessins : le tout ensemble.');
        await expect(palette.locator('.fusion2-cellule[data-cote="local"] .fusion2-texte')).toHaveText('La palette de cet appareil');
        await expect(palette.locator('.fusion2-cellule[data-cote="externe"] .fusion2-texte')).toHaveText('La palette de l\'autre codex');
        await expect(palette.locator('.fusion2-cellule[data-cote="local"] .fusion2-detail')).toHaveText('Diffère par : les tampons montrés, l\'ordre des catégories, les couleurs, les textes');
        await expect(fenetre.locator('.fusion2-garder[aria-pressed="true"]'), 'rien de choisi d\'office').toHaveCount(0);

        await page.mouse.move(640, 700);
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.screenshot({ path: test.info().outputPath('palette-a-la-fusion-1280.png'), fullPage: false });
        await page.setViewportSize({ width: 820, height: 1180 });
        await page.screenshot({ path: test.info().outputPath('palette-a-la-fusion-820.png'), fullPage: false });
        await page.setViewportSize({ width: 1280, height: 720 });

        await fusionnerEnChoisissant(page, 'local');
        expect(await lireLaPalette(page)).toEqual({
            definitions: ['custom-1183-autre', 'custom-1183-ici'],
            textes: { ici: 'Texte de Nuance.', autre: 'Texte de Reprise.', fourni: 'Retouché ici.' },
            dessins: ['custom-1183-autre', 'custom-1183-ici'],
            ordre: ICI.ordreCategories, couleurs: ICI.couleursCategories, masquees: null
        });
    });

    test('prendre l\'autre : affichage, textes et dessins viennent ensemble ; mon tampon à soi garde son texte et son dessin', async ({ page, browser }) => {
        test.setTimeout(120000);
        const fichier = test.info().outputPath('codex-de-l-autre-appareil.zip');
        await preparerEtOuvrir(page, browser, fichier);

        const fin = await fusionnerEnChoisissant(page, 'externe');
        expect(fin).toContain('Versions de l\'autre codex retenues : ta palette de tampons.');
        expect(await lireLaPalette(page)).toEqual({
            definitions: ['custom-1183-autre', 'custom-1183-ici'],
            textes: { ici: 'Texte de Nuance.', autre: 'Texte de Reprise.', fourni: 'Retouché là-bas.' },
            dessins: ['custom-1183-autre', 'custom-1183-ici'],
            ordre: AUTRE.ordreCategories, couleurs: AUTRE.couleursCategories, masquees: AUTRE.categoriesMasquees
        });
    });
});
