import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// =======================================================================
// ANONYMISATION — l'accueil, « Ce qui ressort cette semaine » (9 déc. 2026)
// =======================================================================
//
// Retour de Grégoire sur la 1.269.0 : le bandeau disait « mode anonymisation », mais la carte
// « Ce qui ressort » de l'accueil gardait le vrai prénom de son élève. L'accueil n'a pas de
// sous-section : `rafraichirContenuSelonMode` (modes.js) ne le redessinait jamais à la bascule.
// Le nom affiché varie avec la date du jour (pack démo) : l'essai compare l'avant et l'après.
//
// 27 déc. 2026 (lot D des cartes de l'accueil) : la troisième carte suit le moment du trimestre, et la démo (automne
// 2025) est désormais « entre deux trimestres » à la date réelle : sa troisième carte ne nomme plus aucun·e élève.
// L'horloge est donc posée au 17 déc. 2025 (de la fin des cours à la remise des notes), où « Notes à regarder avant la
// remise » nomme des élèves. Un nom anonyme peut porter le même prénom qu'un nom de démo (« Castor Jovial » devient
// « Castor Juste ») : l'essai exige qu'aucun prénom RETIRÉ par l'anonymisation ne reste, et qu'il y en ait au moins un.

test('à la bascule en anonymisation, l’accueil est redessiné : plus de vrai nom dans « Ce qui ressort »', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2025-12-17T10:00:00'));
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(() => activerModeDemo());
    await page.waitForFunction(() => document.body.classList.contains('mode-demo') || localStorage.length > 0);
    await page.reload();
    await attendreApplication(page);
    await page.evaluate(() => naviguerVers('accueil'));
    await expect(page.locator('#auj-b3')).toBeAttached();

    const ressort = () => page.evaluate(() => {
        const titre = document.getElementById('auj-b3');
        return titre ? titre.parentElement.textContent.replace(/\s+/g, ' ') : null;
    });
    const nomsAffiches = () => page.evaluate(() => {
        const titre = document.getElementById('auj-b3');
        return titre ? [...titre.parentElement.querySelectorAll('.auj-liste li .auj-ligne-titre')]
            .map((e) => e.textContent.trim().split(/\s+/)[0]).filter(Boolean) : [];
    });

    const avant = await ressort();
    test.skip(!avant || /Rien de particulier|Aucune production non remise/.test(avant), 'aucun élève dans la troisième carte à cette date du pack démo');
    const prenomsReels = [...new Set(await nomsAffiches())];
    expect(prenomsReels.length).toBeGreaterThan(0);

    await page.evaluate(() => changerMode('anonymisation'));
    await expect(page.locator('body')).toHaveAttribute('data-mode', 'anonymisation');

    const apres = await ressort();
    const anonymes = await page.evaluate(() => obtenirEtudiantsCoursActif().map((e) => e.prenom));
    const retires = prenomsReels.filter((p) => !anonymes.includes(p));
    expect(retires.length).toBeGreaterThan(0);
    for (const prenom of retires) expect(apres, `« ${prenom} » encore affiché en anonymisation`).not.toContain(prenom);
});
