import { test, expect } from '@playwright/test';
import { ouvrirEspaceVide } from './harness/classe-de-banc.js';

// #1089 (10 déc. 2026, décision de Grégoire du 9 déc., 18 h 51) — LE CRÉDIT D'ICONS8.
// a) Un lien vers icons8.com au bas de l'application, visible sur chaque page (licence d'Icons8 pour un site :
//    « a link to icons8.com on all pages using our content »), en vue étendue comme en vue simple.
// b) Un PDF de copie annotée qui porte un tampon dessiné par Icons8 le mentionne (« Mention Icons8 anywhere in the
//    document ») ; sans tampon d'Icons8, aucune mention.
// Les mots du lien et de la mention attendent Grégoire avant toute fusion : ce banc lit ceux de la branche.

const LIEN = 'Icônes : Icons8';
const MENTION = 'Icônes : Icons8 (icons8.com)';
const SECTIONS = ['accueil', 'cadre', 'conception', 'suivi', 'evaluations', 'labo', 'aide', 'reglages'];

for (const vue of ['étendue', 'simple']) {
    test(`#1089 · le lien d'Icons8 est au bas de chaque page, vue ${vue}`, async ({ page }) => {
        test.setTimeout(120000);
        const erreurs = [];
        page.on('pageerror', (e) => erreurs.push(e.message));
        await ouvrirEspaceVide(page, 1280, { hauteur: 900 });
        await page.evaluate((v) => window.VueSimple.basculer(v), vue === 'simple' ? 'simple' : 'etendue');
        expect(await page.evaluate(() => document.body.classList.contains('vue-simple'))).toBe(vue === 'simple');
        const lien = page.locator('footer.pied-application a');
        await expect(lien).toHaveCount(1);
        await expect(lien).toHaveText(LIEN);
        await expect(lien).toHaveAttribute('href', 'https://icons8.com');
        await expect(lien).toHaveAttribute('rel', /noopener/);
        const sections = vue === 'simple' ? ['accueil'] : SECTIONS;
        for (const s of sections) {
            if (vue !== 'simple') await page.evaluate((id) => window.afficherSection(id), s);
            await lien.scrollIntoViewIfNeeded();
            await expect(lien, `section ${s}`).toBeVisible();
        }
        expect(erreurs).toEqual([]);
    });
}

/** Une page PDF blanche, faite par jsPDF, annotée de `stickers`, rendue par l'export ; rend le texte de sa dernière page. */
async function texteDuPdf(page, autocollantIds) {
    return page.evaluate(async (ids) => {
        const { jsPDF } = window.jspdf;
        const source = new jsPDF({ unit: 'px', format: [612, 792] });
        source.text('Copie fictive', 40, 60);
        const blob = source.output('blob');
        await window.travauxOutils.attendreChargementAutocollants({ stickers: ids.map((id) => ({ autocollantId: id })) });
        // Sous file://, une image d'autocollant dessinée « salit » le canevas pour Chromium (toDataURL refusé) : le banc
        // ne dessine pas les tampons, il juge la mention. `tamponEstIcons8` lit l'image chargée, pas cette fonction.
        window.travauxOutils.getImageAutocollant = () => null;
        const annotation = { pages: [{ stickers: ids.map((id, i) => ({ autocollantId: id, x: 0.1 + i * 0.1, y: 0.2, width: 0.06, height: 0.06 })) }] };
        const porte = window.travauxExportPDF.annotationPorteIcons8(annotation);
        const sortie = await window.travauxExportPDF.rendrePDFAvecAnnotations(blob, annotation, { scale: 1 });
        const pdf = await window.pdfjsLib.getDocument({ data: await sortie.arrayBuffer() }).promise;
        const derniere = await pdf.getPage(pdf.numPages);
        const contenu = await derniere.getTextContent();
        const liens = (await derniere.getAnnotations()).filter((a) => a.url).map((a) => a.url);
        return { porte, texte: contenu.items.map((it) => it.str).join(' '), liens };
    }, autocollantIds);
}

test('#1089 · un PDF annoté d\'un tampon d\'Icons8 le mentionne, un autre non', async ({ page }) => {
    test.setTimeout(120000);
    await ouvrirEspaceVide(page, 1280, { hauteur: 900 });
    await page.waitForFunction(() => window.travauxExportPDF && window.travauxOutils && window.pdfjsLib && window.jspdf, null, { timeout: 30000 });

    // Le catalogue : « Attention » est d'Icons8, « Identification » (opérations) est de Grégoire.
    expect(await page.evaluate(() => [
        window.travauxOutils.tamponEstIcons8('obs-attention'),
        window.travauxOutils.tamponEstIcons8('action-reperage'),
        window.travauxOutils.tamponEstIcons8('inexistant')
    ])).toEqual([true, false, false]);

    const avec = await texteDuPdf(page, ['action-reperage', 'obs-attention']);
    expect(avec.porte).toBe(true);
    expect(avec.texte).toContain(MENTION);
    expect(avec.liens.map((u) => u.replace(/\/$/, ''))).toContain('https://icons8.com');   // pdf.js ajoute la barre finale

    const sans = await texteDuPdf(page, ['action-reperage']);
    expect(sans.porte).toBe(false);
    expect(sans.texte).not.toContain('Icons8');
    expect(sans.liens).toEqual([]);
});
