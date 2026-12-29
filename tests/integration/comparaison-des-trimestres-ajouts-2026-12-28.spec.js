import { test, expect } from '@playwright/test';
import { attendreApplication } from './harness/attendre-application.js';
import { explorerSeul } from './harness/entree-demo-de-banc.js';
import {
    CLE, HYBRIDE, STANDARDS, entrerDansLaDemo, ouvrirLeTableau, ouvrirLeParcours, attendreLesColonnes, continuer, poser,
    photoDuStockage, clesChangees, gardes, chargerUnFichierFictif
} from './harness/parcours-de-comparaison.js';

// LABO › COMPARAISON, « DES GROUPES » : CE QUE L'ENSEIGNANT·E AJOUTE (28 déc. 2026).
// Consigne : plans de travail/CONSIGNE-2026-12-28-ecran-comparaison-des-trimestres.md (§ 1, point 6 ; § 3, critère 3).
// Décisions de Grégoire : D9 (seuils posés), D10 (paires confirmées), D12 (notes libres), D13 (gardé hors des trimestres).
// Tout se joue dans la démo (données fictives).

async function reglerLaColonne(page, i, cleGroupe) {
    const source = cleGroupe.split('#')[0];
    await page.selectOption('[data-ct-source="' + i + '"]', source);
    await expect(page.locator('[data-ct-groupe="' + i + '"]').first()).toBeVisible({ timeout: 30000 });
    const cases = page.locator('[data-ct-groupe="' + i + '"]');
    const n = await cases.count();
    for (let k = 0; k < n; k++) {
        const c = cases.nth(k);
        if ((await c.getAttribute('value')) === cleGroupe) await c.check(); else await c.uncheck();
    }
    await page.waitForFunction(({ i, cleGroupe }) => {
        const e = window.ComparateurTrimestres._etat();
        return e.colonnes[i].groupes.join() === cleGroupe && e.calculs[i] && e.calculs[i].etat === 'pret';
    }, { i, cleGroupe });
}

const calcul = (page, i) => page.evaluate((i) => window.ComparateurTrimestres._etat().calculs[i], i);

test.describe('Labo › Comparaison, « Des groupes » : les ajouts de l’enseignant·e', () => {
    test.describe.configure({ timeout: 90000 });

    test('critère 3 : sur une échelle sans seuils, les zones sont absentes, puis présentes une fois les seuils posés ; ils reviennent après un rechargement, et aucun trimestre n’est écrit', async ({ page }) => {
        await entrerDansLaDemo(page);
        await ouvrirLeTableau(page);
        await reglerLaColonne(page, 0, STANDARDS);
        const sans = await calcul(page, 0);
        expect(sans.seuils).toBeNull();
        expect(sans.seuilsPoses).toBeNull();
        expect(sans.resume.notes.constructibles).toBeGreaterThan(0);
        // Les zones sont absentes : toute la cohorte est « sans repère ».
        expect(sans.resume.zones.comptes.sansRepere).toBe(sans.resume.notes.constructibles);
        const cellule = page.locator('.comptri-ligne-echelle td').nth(0);
        await expect(cellule).toContainText('Cette échelle ne porte pas de seuils');
        const echelleDuTrimestre = await page.evaluate((id) => JSON.stringify((db.getSync('demo_echellesTemplates', []) || []).filter((e) => e.id === id)), sans.echelleId);

        const avant = await photoDuStockage(page);
        const codes = sans.niveaux.map((n) => n.code);
        expect(codes.length).toBeGreaterThan(2);
        const parMin = await page.evaluate((id) => window.PreparationComparaison.niveauxOrdonnes(db.getSync('demo_echellesTemplates', []).find((e) => e.id === id)), sans.echelleId);
        const suffisance = parMin[1].code;
        const maitrise = parMin[parMin.length - 1].code;
        // Les seuils se posent à l'étape « Seuils » du parcours, que le tableau ouvre (29 déc. 2026).
        await cellule.locator('[data-ct-action="parcours-seuils"]').click();
        await poser(page, 0, suffisance, maitrise);
        await page.click('[data-ct-action="parcours-voir"]');
        await expect(cellule).toContainText('Seuils posés ici. Ajouté après coup, le ');
        await expect(cellule).toContainText('Le trimestre n’est pas modifié.');

        const avec = await calcul(page, 0);
        expect(avec.seuils.suffisance.code).toBe(String(suffisance).toUpperCase());
        expect(avec.seuils.maitrise.code).toBe(String(maitrise).toUpperCase());
        // Les zones sont présentes : plus personne n'est « sans repère », et la cohorte entière est située.
        const z = avec.resume.zones.comptes;
        expect(z.sansRepere).toBe(0);
        expect(z.defi + z.progression + z.force).toBe(avec.resume.notes.constructibles);
        // Les notes, elles, n'ont pas bougé.
        expect(avec.resume.notes).toEqual(sans.resume.notes);

        // Une seule clé de l'appareil a changé : celle des ajouts. L'échelle du trimestre est restée sans seuils.
        expect(clesChangees(avant, await photoDuStockage(page))).toEqual([CLE]);
        expect(await page.evaluate((id) => JSON.stringify((db.getSync('demo_echellesTemplates', []) || []).filter((e) => e.id === id)), sans.echelleId)).toBe(echelleDuTrimestre);
        const pose = (await gardes(page)).seuils['trimestre:demo|' + sans.echelleId];
        expect(pose.suffisance).toBe(String(suffisance).toUpperCase());
        expect(pose.maitrise).toBe(String(maitrise).toUpperCase());
        expect(pose.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);

        // Après un rechargement de la page, les seuils posés reviennent.
        await page.evaluate(() => (window.db.flush ? window.db.flush() : null));
        await page.reload();
        await attendreApplication(page);
        if (!(await page.evaluate(() => document.body.classList.contains('mode-demo')))) {
            await page.click('#entete-menu-bouton');
            await page.click('#menu-demo-explorer');
            await expect(page.locator('body')).toHaveClass(/mode-demo/, { timeout: 30000 });
            await explorerSeul(page);
        }
        expect((await gardes(page)).seuils['trimestre:demo|' + sans.echelleId].maitrise).toBe(String(maitrise).toUpperCase());
        await ouvrirLeTableau(page);
        await reglerLaColonne(page, 0, STANDARDS);
        const revenu = await calcul(page, 0);
        expect(revenu.seuils.maitrise.code).toBe(String(maitrise).toUpperCase());
        expect(revenu.resume.zones.comptes).toEqual(z);
        await expect(page.locator('.comptri-ligne-echelle td').nth(0)).toContainText('Seuils posés ici. Ajouté après coup, le ');

        // « Retirer ces seuils » : la colonne redevient sans repère, et l'ajout quitte la clé.
        await page.click('[data-ct-action="retirer-seuils"][data-ct-col="0"]');
        await expect(page.locator('.comptri-ligne-echelle td').nth(0)).toContainText('Cette échelle ne porte pas de seuils');
        expect((await calcul(page, 0)).resume.zones.comptes.sansRepere).toBe(sans.resume.notes.constructibles);
        expect((await gardes(page)).seuils).toEqual({});
    });

    test('D9 : un seuil de maîtrise plus bas que le seuil minimal de réussite ne peut pas être choisi, et le devenir le retire', async ({ page }) => {
        await entrerDansLaDemo(page);
        await ouvrirLeParcours(page);
        await page.locator('[data-ct-groupe="0"][value="' + HYBRIDE + '"]').uncheck();
        await page.locator('[data-ct-groupe="0"][value="' + STANDARDS + '"]').check();
        await attendreLesColonnes(page);
        await continuer(page);
        const niveaux = (lequel) => page.locator('[data-ct-seuil="' + lequel + '"]');
        const codes = await niveaux('suffisance').evaluateAll((l) => l.map((b) => b.getAttribute('data-ct-code')));
        await poser(page, 0, codes[1], codes[2]);
        await expect(niveaux('maitrise').first()).toBeDisabled();
        expect(Object.values((await gardes(page)).seuils).map((x) => [x.suffisance, x.maitrise])).toEqual([[codes[1], codes[2]]]);
        // La réussite monte au-dessus de la maîtrise : la maîtrise se redemande, et rien d'impossible n'est gardé.
        await niveaux('suffisance').nth(3).click();
        await expect(page.locator('[data-ct-seuil="maitrise"][aria-pressed="true"]')).toHaveCount(0);
        expect((await gardes(page)).seuils).toEqual({});
        await expect(page.locator('[data-ct-action="parcours-continuer"]')).toBeDisabled();
    });

    test('D12 : une note libre sur une ligne « Non couvert par l’application » est gardée par trimestre, datée, et revient', async ({ page }) => {
        await entrerDansLaDemo(page);
        await ouvrirLeTableau(page);
        await reglerLaColonne(page, 0, HYBRIDE);
        const avant = await photoDuStockage(page);
        const champ = page.locator('[data-ct-note="0"]').first();
        await expect(champ).toBeVisible();
        // Le champ ne paraît que sur une ligne « Non couvert ».
        await expect(champ.locator('xpath=ancestor::td')).toContainText('Non couvert');
        const axe = await champ.getAttribute('data-ct-axe');
        await champ.fill('Le choix du sujet était laissé aux élèves.');
        await champ.blur();
        await expect(champ.locator('xpath=ancestor::td').locator('[data-ct-marque-note]')).toContainText('Ajouté après coup, le ');
        expect(clesChangees(avant, await photoDuStockage(page))).toEqual([CLE]);
        const note = (await gardes(page)).notes['trimestre:demo|' + axe];
        expect(note.texte).toBe('Le choix du sujet était laissé aux élèves.');

        // Elle revient quand l'écran est redessiné de zéro.
        await page.evaluate(() => window.ComparateurTrimestres._oublier());
        await page.click('[data-comparaison-mode="pratiques"]');
        await ouvrirLeTableau(page);
        await reglerLaColonne(page, 0, HYBRIDE);
        await expect(page.locator('[data-ct-note="0"][data-ct-axe="' + axe + '"]')).toHaveValue('Le choix du sujet était laissé aux élèves.');

        // Vidée, elle quitte la clé.
        const revenu = page.locator('[data-ct-note="0"][data-ct-axe="' + axe + '"]');
        await revenu.fill('');
        await revenu.blur();
        await expect.poll(async () => Object.keys((await gardes(page)).notes).length).toBe(0);
    });

    test('D13 : l’échelle choisie est gardée pour ces groupes, marquée « ajouté après coup », et revient', async ({ page }) => {
        await entrerDansLaDemo(page);
        await ouvrirLeTableau(page);
        await reglerLaColonne(page, 0, HYBRIDE);
        const c = await calcul(page, 0);
        expect(c.echelles.length).toBeGreaterThan(1);
        const autre = c.echelles.filter((e) => String(e.id) !== String(c.echelleId))[0].id;
        await page.selectOption('[data-ct-echelle="0"]', String(autre));
        await expect(page.locator('.comptri-ligne-echelle td').nth(0)).toContainText('Échelle choisie par toi. Ajouté après coup, le ');
        expect((await gardes(page)).echelles[HYBRIDE].echelleId).toBe(String(autre));

        await page.evaluate(() => window.ComparateurTrimestres._oublier());
        await page.click('[data-comparaison-mode="pratiques"]');
        await ouvrirLeTableau(page);
        await reglerLaColonne(page, 0, HYBRIDE);
        const revenu = await calcul(page, 0);
        expect(String(revenu.echelleId)).toBe(String(autre));
        expect(revenu.echelleChoisiePar).toBe('enseignant');
    });

    test('D10 : deux objets de même nom et d’identifiants différents sont DEMANDÉS à l’étape « Critères », alignés une fois confirmés, et la paire se défait', async ({ page }) => {
        await entrerDansLaDemo(page);
        await ouvrirLeTableau(page);
        const dossier = await chargerUnFichierFictif(page, 'sceau-fictif', 'GC_DEMO', '_bis');
        await page.click('[data-ct-action="ajouter"]');
        await page.selectOption('[data-ct-source="1"]', dossier);
        await attendreLesColonnes(page);
        await page.waitForFunction(() => window.ComparateurTrimestres._etat().calculs[1].etat === 'pret');

        // Au tableau, avant toute confirmation : chacun de son côté.
        const lignesAvant = await page.locator('.comptri-ligne-objet').count();
        await expect(page.locator('.comptri-ligne-objet').first()).toContainText('Sans vis-à-vis');
        const avant = await photoDuStockage(page);
        await page.click('[data-ct-action="parcours-ouvrir"]');
        await continuer(page);
        const laisser = page.locator('[data-ct-action="parcours-laisser"]');
        while (await laisser.count() > 0) await laisser.first().click();
        await continuer(page);
        const cases = page.locator('[data-ct-paire-cochee]');
        const n = await cases.count();
        expect(n).toBeGreaterThan(1);
        for (let k = 1; k < n; k++) await cases.nth(k).uncheck();
        await continuer(page);
        await page.click('[data-ct-action="parcours-voir"]');

        await expect(page.locator('.comptri-ligne-objet')).toHaveCount(lignesAvant - 1);
        const confirmee = page.locator('.comptri-ligne-objet', { hasText: 'Alignement confirmé par toi. Ajouté après coup, le ' });
        await expect(confirmee).toHaveCount(1);
        await expect(confirmee).not.toContainText('Sans vis-à-vis');
        expect(clesChangees(avant, await photoDuStockage(page))).toEqual([CLE]);
        const paires = Object.keys((await gardes(page)).paires);
        expect(paires.length).toBe(1);
        expect(paires[0]).toContain('fichier:sceau-fictif|');
        expect(paires[0]).toContain('trimestre:demo|');

        await confirmee.locator('[data-ct-action="defaire-paire"]').click();
        await expect(page.locator('.comptri-ligne-objet')).toHaveCount(lignesAvant);
        expect((await gardes(page)).paires).toEqual({});
    });
});

/*
 * CONTRE-ÉPREUVES (28 déc. 2026, Chromium du nuage, jouées puis défaites)
 * 1. `_documentDe` rend le document sans les seuils posés : le critère 3 rougit (les seuils ne paraissent pas).
 * 2. `aligner` reçoit des paires vides : D10 rougit (la proposition confirmée ne s'aligne pas).
 * 3. `_echelleGardee` rend toujours null : D13 rougit (l'échelle choisie ne revient pas).
 * 4. `_noteLibreHtml` ne relit pas la note gardée : D12 rougit (la note ne revient pas).
 * 29 déc. (bancs refaits pour le parcours) : 5. la maîtrise devenue impossible reste choisie : D9 rougit. 6. décocher
 * une paire ne compte pas : D10 rougit.
 */
