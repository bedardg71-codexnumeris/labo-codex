import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { versLEtape, versLAccueil } from './harness/etapes.js';
import { explorerSeul } from './harness/entree-demo-de-banc.js';

// =======================================================================
// L'ACCUEIL UNIQUE — 30 DÉCEMBRE 2026 (lot C)
// =======================================================================
// plans de travail/CADRAGE-2026-12-29-accueil-unique.md. Ce que vivent les personnes, le drapeau des bancs éteint :
//   · à la première ouverture, l'accueil avec la démarche ouverte et deux outils ;
//   · qui vivait dans la vue simple retrouve ses cartes en démarche, au même avancement, ses données intactes ;
//   · qui vivait dans la vue étendue garde son accueil, et rien n'y est écrit ;
//   · un choix rangé, même vide, n'est jamais repris ;
//   · un codex d'avant, ouvert sur un appareil neuf, donne l'accueil de la personne à qui il est ;
//   · la démonstration garde le sien.
// Noms fictifs. Captures : CAPTURES_ACCUEIL=<dossier>.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const LISTE = '9990001, Albatros, Ada\n9990002, Baobab, Boréal';
const DEMARCHE = { version: 1, cartes: ['construire-une-note'] };
const DEUX_OUTILS = ['evaluations-annoter', 'suivi-saisie'];

async function ouvrir(page, largeur = 1180) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    page.on('dialog', (d) => d.accept().catch(() => {}));
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.setViewportSize({ width: largeur, height: 900 });
    await page.goto(indexHtml);
    await attendreApplication(page);
    return erreurs;
}
const recharger = async (page) => { await page.evaluate(() => window.db.flush()); await page.reload(); await attendreApplication(page); await expect(page.locator('#section-accueil')).toBeVisible(); };
const range = (page) => page.evaluate(() => ({ demarches: window.db.getSync('demarchesAccueil', null), outils: window.db.getSync('outilsAccueil', null) }));
const cartes = (page) => page.locator('#auj-to .auj-to-case:not(.auj-to-case--recente)');

/** Une classe et une pratique, par les étapes. */
async function classeEtPratique(page) {
    await versLEtape(page, 'classe');
    await page.fill('#vs-liste', LISTE);
    await page.locator('[data-action="VueSimple.creerClasse"]').click();
    await expect(page.locator('#simple-classe-contenu .vs-succes')).toBeVisible();
    await versLEtape(page, 'pratique');
    await page.locator('[data-action="VueSimple.choisirFamille"][data-param="cumulative"]').click();
    await expect(page.locator('#vs-bloc-regle')).toBeVisible();
    // Au chargement, cours.js donne une pratique par défaut au cours neuf (déjà avant ce lot) : que ce soit fait avant de mesurer.
    await recharger(page);
}

/** L'appareil tel qu'une version d'avant l'a laissé : les mêmes données, sans démarche ni choix d'outils, et sa vue. */
async function revenirAvant(page, { choix = null, marque = null } = {}) {
    await page.evaluate(async ([c, m]) => {
        for (const cle of ['demarchesAccueil', 'outilsAccueil', 'vueDuFichier']) await window.db.removeSync(cle);
        if (m) window.db.setSync('vueDuFichier', m);
        if (c) window.localStorage.setItem('laboCodex.vue', c); else window.localStorage.removeItem('laboCodex.vue');
        await window.db.flush();
    }, [choix, marque]);
}

/** Les données de la personne : tout ce que porte son trimestre, ses cours et son groupe. */
const sesDonnees = (page) => page.evaluate(async () => {
    await window.db.flush();
    const t = window.db.getSync('trimestres', []).find((x) => x.id !== 'demo').id;
    const lu = {};
    for (const c of ['trimestres', 'cours', 'groupeCoursActif', ...['groupesCours', 'groupeEtudiants', 'pratiquesConfigurables', 'productions', 'evaluationsSauvegardees'].map((k) => t + '_' + k)]) lu[c] = JSON.stringify(window.db.getSync(c, null));
    return lu;
});

for (const largeur of [1180, 820, 390]) {
    test(`première ouverture, ${largeur} px : la démarche en place et ouverte, deux outils, rien ne déborde`, async ({ page }) => {
        const erreurs = await ouvrir(page, largeur);
        await expect(page.locator('#aud-titre')).toHaveText('Tes démarches (étape par étape)');
        await expect(page.locator('#aud .aud-etape')).toHaveCount(4);
        await expect(page.locator('#aud .btn-principal')).toHaveText(['Coller ma liste']);
        await expect(cartes(page)).toHaveCount(2);
        await expect(page.locator('.navigation-principale')).toHaveCount(1);
        expect(await range(page)).toEqual({ demarches: DEMARCHE, outils: { version: 1, cartes: DEUX_OUTILS } });
        expect(await page.evaluate(() => [window.localStorage.getItem('laboCodex.vue'), window.db.getSync('vueDuFichier', null)])).toEqual([null, null]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
        if (process.env.CAPTURES_ACCUEIL) await page.screenshot({ path: path.join(process.env.CAPTURES_ACCUEIL, `premiere-ouverture-${largeur}.png`), fullPage: true });
        expect(erreurs).toEqual([]);
    });
}

test('retirée, la démarche reste retirée au rechargement ; les outils aussi gardent le choix', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await page.evaluate(() => window.AccueilDemarches.basculer('construire-une-note'));
    await expect(page.locator('#aud')).toHaveCount(0);
    await recharger(page);
    await expect(page.locator('#aud')).toHaveCount(0);
    await expect(cartes(page)).toHaveCount(2);
    expect((await range(page)).demarches).toEqual({ version: 1, cartes: [] });
    expect(erreurs).toEqual([]);
});

test('le passage : qui vivait dans la vue simple retrouve sa démarche au même avancement ; ses données n\'ont pas bougé', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await classeEtPratique(page);
    await revenirAvant(page, { choix: 'simple' });
    const avant = await sesDonnees(page);
    await recharger(page);
    await expect(page.locator('#aud .aud-etape--faite')).toHaveCount(2);
    await expect(page.locator('#aud .aud-etape-etat')).toHaveText(['2 étudiant·es', 'Cumulative']);
    await expect(page.locator('#aud .btn-principal')).toHaveText(['Ouvrir le tableau']);
    await expect(cartes(page)).toHaveCount(2);
    expect(await sesDonnees(page)).toEqual(avant);
    if (process.env.CAPTURES_ACCUEIL) await page.screenshot({ path: path.join(process.env.CAPTURES_ACCUEIL, 'passage-vue-simple.png'), fullPage: true });
    expect(erreurs).toEqual([]);
});

for (const [qui, etat] of [['qui avait choisi la vue étendue', { choix: 'etendue' }], ['qui a des données sans avoir jamais choisi de vue', {}]]) {
    test(`${qui} garde son accueil, et rien n'y est écrit`, async ({ page }) => {
        const erreurs = await ouvrir(page);
        await classeEtPratique(page);
        await revenirAvant(page, etat);
        const avant = await sesDonnees(page);
        await recharger(page);
        await expect(cartes(page)).toHaveCount(8);
        await expect(page.locator('#aud')).toHaveCount(0);
        expect(await range(page)).toEqual({ demarches: null, outils: null });
        expect(await sesDonnees(page)).toEqual(avant);
        expect(erreurs).toEqual([]);
    });
}

/* UN CODEX, SUR UN APPAREIL NEUF. L'appareil s'est déjà ouvert une fois : sa première ouverture y a rangé la démarche. */
const CODEX = [
    ['un codex d\'avant, enregistré depuis la vue simple', { marque: 'simple' }, 1, 2],
    ['un codex d\'avant, enregistré depuis la vue étendue', { marque: 'etendue' }, 0, 8],
    ['un codex d\'avant la vue simple, sans marque', {}, 0, 8],
    ['un codex d\'aujourd\'hui, démarche retirée', { retiree: true }, 0, 2]
];
for (const [quoi, etat, demarches, outils] of CODEX) {
    test(`${quoi}, ouvert sur un appareil neuf : l'accueil de la personne à qui il est`, async ({ page, browser }) => {
        test.setTimeout(90000);
        await ouvrir(page);
        await classeEtPratique(page);
        if (etat.retiree) await page.evaluate(() => window.AccueilDemarches.basculer('construire-une-note'));
        else await revenirAvant(page, etat);
        const donnees = await sesDonnees(page);
        const fichier = await page.evaluate(async () => {
            await window.db.flush();
            window.SecuriteExportPreview.previewZipEtConfirmer = async () => true;
            const octets = new Uint8Array(await (await window.Codex.generer({})).blob.arrayBuffer());
            let s = '';
            for (let i = 0; i < octets.length; i += 8192) s += String.fromCharCode.apply(null, octets.subarray(i, i + 8192));
            return btoa(s);
        });

        const neuf = await (await browser.newContext()).newPage();
        const erreurs = await ouvrir(neuf);
        await expect(neuf.locator('#aud')).toBeVisible();
        await neuf.evaluate(async (b64) => {
            const octets = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
            await window.Codex.charger(new File([octets], 'codex-fictif.zip', { type: 'application/zip' }));
            await window.db.flush();
        }, fichier);
        const juger = async () => {
            await expect(neuf.locator('#aud')).toHaveCount(demarches);
            await expect(cartes(neuf)).toHaveCount(outils);
            if (demarches) await expect(neuf.locator('#aud .aud-etape-etat')).toHaveText(['2 étudiant·es', 'Cumulative']);
        };
        await versLAccueil(neuf);
        await juger();
        await recharger(neuf);
        await juger();
        const la = await sesDonnees(neuf);
        for (const c of Object.keys(donnees).filter((k) => /groupeEtudiants|groupesCours|pratiquesConfigurables/.test(k))) expect(la[c], c).toBe(donnees[c]);
        expect(erreurs).toEqual([]);
        await neuf.context().close();
    });
}

test('la démonstration garde son accueil ; au retour, celui de la personne', async ({ page }) => {
    test.setTimeout(120000);
    const erreurs = await ouvrir(page);
    await page.locator('#entete-menu-bouton').click();
    await page.locator('#menu-demo-explorer').click();
    await expect(page.locator('body')).toHaveClass(/mode-demo/, { timeout: 30000 });
    await explorerSeul(page);
    await versLAccueil(page);
    await expect(cartes(page)).toHaveCount(8);
    await expect(page.locator('#aud')).toHaveCount(0);
    // Ce qu'on y change vaut pour la visite.
    await page.evaluate(() => window.AccueilDemarches.basculer('construire-une-note'));
    await expect(page.locator('#aud')).toHaveCount(1);
    expect(await range(page)).toEqual({ demarches: DEMARCHE, outils: { version: 1, cartes: DEUX_OUTILS } });
    await page.locator('#entete-menu-bouton').click();
    await page.locator('#menu-demo-quitter').click();
    await expect(page.locator('body')).not.toHaveClass(/mode-demo/, { timeout: 30000 });
    await versLAccueil(page);
    await expect(page.locator('#aud .aud-etape--faite')).toHaveCount(0);
    await expect(page.locator('#aud .aud-etape')).toHaveCount(4);
    await expect(cartes(page)).toHaveCount(2);
    expect(erreurs).toEqual([]);
});
