import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// #1391 (lot B de janvier, 28 déc. 2026) — L'AVIS DES CRITÈRES VOISINS, dans la vraie page (Suivi › Dépistage).
// Depuis la 1.300 (#1322), un critère d'une évaluation ne répond à la grille de dépistage qu'à l'égalité des noms.
// L'avis, sous « Grille de critères pour le dépistage », nomme les critères des évaluations qui ne font que
// ressembler à un critère de la grille. Le banc ouvre la démo et, EN MÉMOIRE de ce navigateur jetable, renomme deux
// critères de sa grille de dépistage (« Structure » → « Structure du texte », « Français écrit » → « Français ») :
// les évaluations de la démo portent les anciens noms. Il remplace le banc de l'outil de console de #1322, retiré.

async function ouvrirLeDepistageDeLaDemo(page) {
    await page.setViewportSize({ width: 1180, height: 820 });
    await page.goto(indexHtml);
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true && typeof window.activerModeDemo === 'function'
        && window.CriteresVoisinsDepistage, null, { timeout: 60000 });
    await page.evaluate(() => window.activerModeDemo());
    await page.waitForFunction(() => window.trimestreActif === 'demo', null, { timeout: 60000 });
    await page.waitForFunction(() => !!window.obtenirGrilleReferenceDepistage()
        && (window.db.getSync(window.cle('evaluationsSauvegardees'), []) || []).length > 0, null, { timeout: 60000 });
    await page.evaluate(() => window.naviguerVers('suivi', 'depistage'));
    await page.locator('#v2-pref-grille-reference').waitFor({ state: 'visible' });
}

const lire = (page) => page.evaluate(() => {
    const avis = document.getElementById('v2-avis-criteres-voisins');
    return { visible: !!avis && avis.offsetParent !== null, texte: avis ? avis.textContent.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim() : null,
        lignes: avis ? [...avis.querySelectorAll('li')].map((li) => li.textContent.replace(/\u00a0/g, ' ')) : [] };
});

test('la démo telle qu\'elle est livrée : tout correspond, aucun avis', async ({ page }) => {
    test.setTimeout(120000);
    await ouvrirLeDepistageDeLaDemo(page);
    await page.evaluate(() => window.initialiserPreferencesV2());
    const a = await lire(page);
    expect(a.visible).toBe(false);
    expect(a.texte).toBe('');
});

test('deux critères renommés dans la grille : l\'avis les nomme sous le sélecteur, sans rien écrire ni rien recalculer', async ({ page }) => {
    test.setTimeout(120000);
    await ouvrirLeDepistageDeLaDemo(page);
    const r = await page.evaluate(() => {
        const etudiants = window.obtenirEtudiantsCoursActif() || [];
        const lecture = () => JSON.stringify(etudiants.map((s) => { const i = window.calculerIPB(s.da); return [s.da, i ? i.ipb : null, i ? i.critereBloque : null]; }));
        const g = window.obtenirGrilleReferenceDepistage();
        const k = window.cle('grillesTemplates');
        const grilles = window.db.getSync(k, []);
        grilles.find((x) => x.id === g.id).criteres.forEach((c) => {
            if (c.nom === 'Structure') c.nom = 'Structure du texte';
            if (c.nom === 'Français écrit') c.nom = 'Français';
        });
        window.db.setSync(k, grilles);
        if (typeof window.invaliderCacheLecture === 'function') window.invaliderCacheLecture(k);
        const photo = () => JSON.stringify([window.db.getSync(window.cle('evaluationsSauvegardees'), []), window.db.getSync(k, []), window.db.getSync(window.cle('grilleDepistage'), null)]);
        const ipbAvant = lecture();
        const avant = photo();
        window.CriteresVoisinsDepistage.rendre();
        return { inchange: photo() === avant, ipbInchange: lecture() === ipbAvant, eleves: etudiants.length,
            noms: etudiants.map((s) => ((s.prenom || '') + ' ' + (s.nom || '')).trim()).filter(Boolean) };
    });
    const a = await lire(page);
    expect(a.visible).toBe(true);
    expect(a.lignes.map((l) => l.replace(/ \(\d+ évaluations?\)/, ''))).toEqual([
        '« Structure » ressemble à « Structure du texte ».', '« Français écrit » ressemble à « Français ».']);
    a.lignes.forEach((l) => expect(l).toMatch(/\(\d+ évaluations?\)/));
    expect(a.texte).toContain('Le dépistage ne lit pas ces critères');
    expect(a.texte).toContain('« Évalue l’objectif »');
    expect(r.inchange, 'rien n\'est écrit').toBe(true);
    expect(r.ipbInchange, 'l\'avis ne change aucun IPB').toBe(true);
    expect(r.eleves).toBeGreaterThan(0);
    r.noms.forEach((n) => expect(a.texte).not.toContain(n));
    // L'avis est sous le sélecteur, dans la largeur de son bloc.
    const boites = await page.evaluate(() => {
        const b = (el) => { const r = el.getBoundingClientRect(); return { haut: r.top, bas: r.bottom, gauche: r.left, droite: r.right }; };
        const avis = document.getElementById('v2-avis-criteres-voisins');
        return { avis: b(avis), select: b(document.getElementById('v2-pref-grille-reference')), bloc: b(avis.closest('.bloc-option')) };
    });
    expect(boites.avis.haut).toBeGreaterThanOrEqual(boites.select.bas);
    expect(boites.avis.droite).toBeLessThanOrEqual(boites.bloc.droite + 1);
    if (process.env.CAPTURES_1391) {
        for (const [largeur, hauteur] of [[1180, 820], [820, 1180]]) {
            for (const theme of ['clair', 'sombre']) {
                await page.setViewportSize({ width: largeur, height: hauteur });
                await page.evaluate((t) => { document.body.classList.toggle('mode-clair', t === 'clair'); }, theme);
                await page.locator('#v2-avis-criteres-voisins').scrollIntoViewIfNeeded();
                await page.locator('#v2-avis-criteres-voisins').locator('xpath=ancestor::div[contains(@class,"bloc-option")][1]')
                    .screenshot({ path: path.join(process.env.CAPTURES_1391, `avis-${largeur}-${theme}.png`) });
            }
        }
    }
});
