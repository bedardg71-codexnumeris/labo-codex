import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { explorerSeul } from './harness/entree-demo-de-banc.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// RETOUCHES DE LA 1.262 (1er déc. 2026) — le chemin de la démo, dans la vraie page, par les vrais boutons et le vrai menu.
// Rapport : plans de travail/RAPPORT-2026-12-01-retouches-1.262.md ; banc unitaire : tests/unit/retouches-1262-2026-12-01.test.js.
//   R1 « Hybride (démo) » s'ouvre avec son type et ses deux blocs tels que sa configuration les dit (« 6 meilleures ») ;
//      les deux autres pratiques de la démo aussi ; rien n'y est écrit à l'ouverture. Un type changé dans la fiche suit
//      aussi dans `configuration.type`. Le pack range le type de deux de ses pratiques sous `configuration` seulement :
//      la démo neuve l'éprouve. L'essai « démo déjà entrée » garde cette forme même si le pack reçoit un jour leur `type`
//      (à une release) : c'est celle qui vit chez les gens, et elle n'est jamais réécrite.
//   R2 « Dupliquer pour créer ma pratique » : la copie est ouverte et nommée dans le menu, sans recharger.
//   R3 la case s'appelle « Notes finales ».
// Aucune donnée réelle : la démo seule.

const NOM_HYBRIDE = 'Hybride (démo) (active)';

/** Entre dans la démo par « Explorer » (l'accueil d'un premier lancement), puis Conception › Pratiques. */
async function ouvrirLesPratiquesDeLaDemo(page, { demoDejaEntree = false } = {}) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    page.on('dialog', async (d) => { await d.accept(); });
    await page.goto(indexHtml);
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true, null, { timeout: 30000 });
    await page.locator('.accueil-premiers-liens').getByRole('button', { name: 'Explorer la démo' }).click();
    await page.waitForFunction(() => db.getSync('demo-actif', null) === 'true' && cle('pratiquesConfigurables') === 'demo_pratiquesConfigurables');
    // La démo s'ouvre dans Suivi › Groupe, puis sa bulle d'entrée paraît : on attend l'un et l'autre (sinon l'arrivée dans
    // Groupe, plus tardive, ramène la page hors de la fiche, et l'entrée de la démo réécrit encore ses clés).
    // ↻ 2 déc. 2026 : la fenêtre d'entrée est remplacée par la bulle « Tu es dans la démo » (30 nov.) ; « Explorer seul·e »
    // la ferme, et ce choix est retenu : elle ne revient pas au rechargement.
    await expect(page.getByRole('heading', { name: /Suivi du groupe/ })).toBeVisible({ timeout: 30000 });
    await explorerSeul(page);
    if (demoDejaEntree) {
        // Une démo déjà entrée : ses deux pratiques de départ n'ont leur type que sous `configuration`. La version du pack
        // n'ayant pas changé, la démo n'est pas réécrite au rechargement (c'est voulu) : la fiche doit la lire telle quelle.
        await page.evaluate(() => {
            const l = db.getSync('demo_pratiquesConfigurables', []);
            l.forEach((p) => { if (p.id === 'demo-std-litt' || p.id === 'demo-spe-litt') delete p.type; });
            db.setSync('demo_pratiquesConfigurables', l);
        });
        await page.reload();
        await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true && cle('pratiquesConfigurables') === 'demo_pratiquesConfigurables', null, { timeout: 30000 });
        await expect(page.locator('button[data-onglet="conception"]')).toBeVisible({ timeout: 30000 });
        expect(await page.evaluate(() => db.getSync('demo_pratiquesConfigurables', []).filter((p) => !p.type).map((p) => p.id)))
            .toEqual(['demo-std-litt', 'demo-spe-litt']);
    }
    await page.locator('button[data-onglet="conception"]').click();
    await page.getByRole('button', { name: 'Pratiques', exact: true }).first().click();
    await expect(page.locator('#menuPratiques')).toBeVisible();
    return erreurs;
}

/** Ce que la fiche montre : le menu, le type, les deux blocs. */
const fiche = (page) => page.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const coche = (n) => (q(`input[name="${n}"]:checked`) || {}).value || null;
    return {
        menu: q('#menuPratiques').selectedOptions[0].textContent.trim(),
        type: q('#mat-pratique-type').value,
        selection: q('#mat-bloc-selection-actif').checked, regle: coche('mat-selection-regle'), nombre: q('#mat-selection-nombre').value,
        obligatoires: q('#mat-bloc-obligatoires-actif').checked
    };
});

const HYBRIDE_ATTENDUE = { type: 'standards', selection: true, regle: 'meilleurs', nombre: '6', obligatoires: false };

for (const demoDejaEntree of [false, true]) {
    test(`R1 · ${demoDejaEntree ? 'une démo déjà entrée' : 'la démo neuve'} : les trois pratiques s'ouvrent avec leur type ; rien n'est écrit`, async ({ page }) => {
        test.setTimeout(90000);
        const erreurs = await ouvrirLesPratiquesDeLaDemo(page, { demoDejaEntree });
        const avant = await page.evaluate(() => JSON.stringify(db.getSync('demo_pratiquesConfigurables', [])));

        await page.locator('#menuPratiques').selectOption({ label: NOM_HYBRIDE });
        await expect(page.locator('#mat-titre-pratique')).toHaveText('Hybride (démo)');
        expect(await fiche(page)).toEqual(Object.assign({ menu: NOM_HYBRIDE }, HYBRIDE_ATTENDUE));
        await expect(page.locator('#mat-pratique-type')).toHaveValue('standards');
        expect(await page.locator('#mat-pratique-type option:checked').textContent()).toBe('Une sélection de résultats compte, avec les obligatoires');

        await page.locator('#menuPratiques').selectOption({ label: 'Par spécifications (démo)' });
        await expect(page.locator('#mat-titre-pratique')).toHaveText('Par spécifications (démo)');
        await expect(page.locator('#mat-pratique-type')).toHaveValue('specifications');

        await page.locator('#menuPratiques').selectOption({ label: 'Par standards (démo)' });
        await expect(page.locator('#mat-titre-pratique')).toHaveText('Par standards (démo)');
        await expect(page.locator('#mat-pratique-type')).toHaveValue('cibles');

        expect(await page.evaluate(() => JSON.stringify(db.getSync('demo_pratiquesConfigurables', []))), 'l\'ouverture n\'écrit rien').toBe(avant);
        expect(erreurs).toEqual([]);
    });

    test(`R2 · ${demoDejaEntree ? 'une démo déjà entrée' : 'la démo neuve'} : « Dupliquer pour créer ma pratique » ouvre la copie, nommée dans le menu, avec son type et ses blocs`, async ({ page }) => {
        test.setTimeout(90000);
        const erreurs = await ouvrirLesPratiquesDeLaDemo(page, { demoDejaEntree });
        await page.locator('#menuPratiques').selectOption({ label: NOM_HYBRIDE });
        await expect(page.locator('#mat-titre-pratique')).toHaveText('Hybride (démo)');

        await page.getByRole('button', { name: 'Dupliquer pour créer ma pratique' }).click();
        await expect(page.locator('#mat-titre-pratique')).toHaveText('Hybride (démo) (copie)');
        await expect(page.locator('#menuPratiques option:checked')).toHaveText('Hybride (démo) (copie)');
        expect(await fiche(page)).toEqual(Object.assign({ menu: 'Hybride (démo) (copie)' }, HYBRIDE_ATTENDUE));
        const copie = await page.evaluate(() => db.getSync('demo_pratiquesConfigurables', []).find((p) => p.nom === 'Hybride (démo) (copie)'));
        await expect(page.locator('#menuPratiques')).toHaveValue(copie.id);
        expect(copie.configuration.portfolio).toEqual({ nombreARetenir: 6, minimumCompletion: 7, methodeSelection: 'meilleurs', reglesConformite: { actif: false } });
        expect(erreurs).toEqual([]);
    });
}

test('R1 · une copie de la démo déjà entrée, son type changé dans la fiche : `configuration.type` suit, une seule famille', async ({ page }) => {
    test.setTimeout(90000);
    const erreurs = await ouvrirLesPratiquesDeLaDemo(page, { demoDejaEntree: true });
    await page.locator('#menuPratiques').selectOption({ label: NOM_HYBRIDE });
    await page.getByRole('button', { name: 'Dupliquer pour créer ma pratique' }).click();
    await expect(page.locator('#menuPratiques option:checked')).toHaveText('Hybride (démo) (copie)');
    const lireCopie = () => page.evaluate(() => {
        const p = db.getSync('demo_pratiquesConfigurables', []).find((x) => x.nom === 'Hybride (démo) (copie)');
        return [p.type, p.configuration.type];
    });
    expect(await lireCopie(), 'la copie naît dans la forme de sa source').toEqual([undefined, 'standards']);
    await page.locator('#mat-pratique-type').selectOption('specifications');
    await expect.poll(lireCopie).toEqual(['specifications', 'specifications']);
    expect(erreurs).toEqual([]);
});

test('R3 · la case de la fiche s\'appelle « Notes finales »', async ({ page }) => {
    test.setTimeout(90000);
    await ouvrirLesPratiquesDeLaDemo(page);
    await page.locator('#menuPratiques').selectOption({ label: NOM_HYBRIDE });
    const etiquette = page.locator('label', { has: page.locator('#mat-notes-finales') });
    await expect(etiquette).toHaveText('Notes finales');
    await expect(page.locator('#mat-notes-finales')).toBeChecked();
});

// Textes posés le 2 déc. 2026 (cas 1, accepté par Grégoire ; cas 2, tranché par Cowork) : la copie de « Hybride (démo) »,
// le bloc Obligatoires coché à la main, reste vide. Banc des mots : tests/unit/textes-retouches-1262-2026-12-02.test.js.
test('Cas 1 et 2 · le bloc Obligatoires coché et vide : la fiche le dit, et l\'annonce nomme les 9 productions du cours', async ({ page }) => {
    test.setTimeout(90000);
    const erreurs = await ouvrirLesPratiquesDeLaDemo(page);
    await page.locator('#menuPratiques').selectOption({ label: NOM_HYBRIDE });
    await page.getByRole('button', { name: 'Dupliquer pour créer ma pratique' }).click();
    await expect(page.locator('#menuPratiques option:checked')).toHaveText('Hybride (démo) (copie)');
    await page.locator('#mat-bloc-obligatoires-actif').check();

    const plat = (t) => t.replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
    const annonce = page.locator('.notifications-pile .notification-texte', { hasText: 'productions rangées dans le bloc Sélection' }).last();
    await expect(annonce).toBeVisible();
    expect(plat(await annonce.textContent())).toContain('9 productions rangées dans le bloc Sélection : « Artefact 1 », « Artefact 2 », '
        + '« Artefact 3 », « Artefact 4 », « Artefact 5 », « Artefact 6 », « Artefact 7 », « Artefact 8 » et « Artefact 9 ».');
    expect(await annonce.textContent()).not.toContain('Stratégies de lecture');   // les productions de l'autre cours
    // ↻ 4 déc. 2026 (fermer la notation, point 3 ; MOT PROPOSÉ) : le rangement écrit couvre tout le trimestre, et l'annonce
    // le dit maintenant en une phrase, sans nommer les productions de l'autre cours.
    expect(plat(await annonce.textContent())).toContain('Les 2 productions des autres cours du trimestre sont aussi rangées dans le bloc Sélection de cette pratique.');
    expect(await page.evaluate(() => {
        const p = db.getSync('demo_pratiquesConfigurables', []).find((x) => /\(copie\)$/.test(x.nom));
        return Object.keys(p.configuration.categories.rangement).length;
    })).toBe(11);   // 9 du cours ouvert et 2 de l'autre cours : ce que l'annonce compte est ce qui est écrit

    await expect(page.locator('#mat-selection-etat')).toHaveText(/16,67/);
    expect(plat(await page.locator('#mat-selection-etat').textContent()))
        .toBe('9 productions dans ce bloc. Chaque production retenue vaut 16,67 % de la note, sans compter l\'évaluation terminale.');
    const enClair = await page.evaluate(() => [...document.querySelectorAll('#mat-note-en-clair p')].map((p) => p.textContent));
    expect(enClair.map(plat)).toEqual([
        'Les 6 meilleures des 9 productions du bloc Sélection comptent pour toute la note, tant que le bloc Obligatoires est vide.',
        'Le bloc Obligatoires ne contient encore aucune production. Dès que le bloc Obligatoires contiendra une production, le bloc Obligatoires comptera pour 35 %.',
        'L\'évaluation terminale compte à part, selon sa pondération.'
    ]);
    expect(erreurs).toEqual([]);
});

// ↻ 6 déc. 2026 (Grégoire, 3 h 10) : la phrase du bloc Obligatoires vide nomme le bloc (« Dès que le bloc Obligatoires contiendra une production… »).
