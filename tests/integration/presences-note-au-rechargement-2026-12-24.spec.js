import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { attendreRepos, suivreLesReactions } from './harness/attendre-repos.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// LA NOTE DE PRÉSENCE TAPÉE JUSTE AVANT UN RECHARGEMENT (24 déc. 2026)
//
// Mesuré sur le code de la 1.290, sous Chromium, dans la démo : la note tapée, puis la page rechargée dans la seconde
// et demie, était perdue 9 fois sur 12. L'écriture part au `pagehide`, mais au-delà du seuil de db.js elle ne va
// qu'en IndexedDB, de façon asynchrone, et la page meurt avant la fin. js/saisie-presences.js pose donc une copie de
// secours dans `localStorage` et la reprend à l'ouverture suivante.
//
// Le hasard de la perte est remplacé ici par sa cause : l'écriture IndexedDB des présences est retenue pour toujours.
// Break-test (24 déc.) : avec les écouteurs d'avant (`viderEnregistrementPresences` seul), les essais 1 et 2 rougissent.

const CLE_SECOURS = 'presencesSecoursFermeture';

async function ouvrirSaisieDemo(page) {
    await suivreLesReactions(page);
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(async () => {
        localStorage.clear();
        if (window.db && db.memoryCache) db.memoryCache.clear();
        await new Promise((res) => {
            const req = indexedDB.deleteDatabase('LaboCodexDB');
            req.onsuccess = req.onerror = req.onblocked = () => res();
            setTimeout(res, 1500);
        });
    });
    await page.reload();
    await attendreApplication(page);
    await page.evaluate(() => activerModeDemo());
    await attendreRepos(page);
    await page.evaluate(() => naviguerVers('suivi', 'saisie'));
    await expect(page.locator('#tbody-saisie-presences input[id^="notes_"]').first()).toBeAttached({ timeout: 8000 });
    // #1212 : le tableau est refait une dernière fois à la fin de l'animation d'apparition.
    await page.evaluate(async () => {
        const section = document.getElementById('suivi-saisie');
        await Promise.allSettled(section.getAnimations().map((a) => a.finished));
        await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(res, 0))));
    });
    await page.evaluate(() => db.flush());
    const date = await page.evaluate(() => document.getElementById('date-cours').value);
    const da = await page.evaluate(() => document.querySelector('#tbody-saisie-presences input[id^="notes_"]').id.slice(6));
    return { date, da };
}

/** Retient pour toujours l'écriture IndexedDB des présences : ce que fait la page qui meurt trop tôt. */
const retenirLEcritureDesPresences = (page) => page.evaluate(() => {
    const ecrire = db._ecrireIDB.bind(db);
    db._ecrireIDB = (cleStockage, valeur) => (/presences$/.test(cleStockage) ? new Promise(() => {}) : ecrire(cleStockage, valeur));
});
const noteEnBase = (page, date, da) => page.evaluate(({ d, a }) => ((db.getSync(cle('presences'), []) || [])
    .find((p) => p.date === d && p.da === a) || {}).notes ?? null, { d: date, a: da });
const copieDeSecours = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), CLE_SECOURS);

test('la note tapée puis la page rechargée, l’écriture en base n’ayant pas abouti : la note est là au retour', async ({ page }) => {
    test.setTimeout(90000);
    const { date, da } = await ouvrirSaisieDemo(page);
    expect(await page.evaluate(() => JSON.stringify(db.getSync(cle('presences'), [])).length), 'les présences de la démo dépassent le seuil IndexedDB').toBeGreaterThan(25 * 1024);
    await retenirLEcritureDesPresences(page);
    await page.locator(`#notes_${da}`).fill('parti à la pause');
    await page.reload();
    await attendreApplication(page);
    expect(await noteEnBase(page, date, da)).toBe('parti à la pause');
    expect(await copieDeSecours(page), 'la copie est retirée une fois reprise').toBeNull();
    // Elle tient un rechargement de plus : la reprise l'a écrite en base pour de bon.
    await page.evaluate(() => db.flush());
    await page.reload();
    await attendreApplication(page);
    expect(await noteEnBase(page, date, da)).toBe('parti à la pause');
});

test('jamais par-dessus une valeur plus récente : la base a changé depuis la copie, elle est laissée telle quelle', async ({ page }) => {
    test.setTimeout(90000);
    const { date, da } = await ouvrirSaisieDemo(page);
    await retenirLEcritureDesPresences(page);
    await page.locator(`#notes_${da}`).fill('note de la copie');
    // La page se cache : la copie est posée. Puis la base reçoit autre chose (un autre onglet, un codex ouvert).
    await page.evaluate(() => {
        Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
        document.dispatchEvent(new Event('visibilitychange'));
    });
    const copie = await copieDeSecours(page);
    expect(copie.paires.map((p) => p.apres.notes)).toEqual(['note de la copie']);
    expect(copie.paires[0].avant.notes, 'la fiche remplacée voyage avec la copie').toBe('');
    await page.evaluate(async ({ d, a }) => {
        delete db._ecrireIDB;   // l'écriture IndexedDB redevient celle de la classe
        const presences = db.getSync(cle('presences'), []).map((p) => (p.date === d && p.da === a ? { ...p, notes: 'note plus récente' } : p));
        await db.set(cle('presences'), presences);
    }, { d: date, a: da });
    await page.reload();
    await attendreApplication(page);
    expect(await noteEnBase(page, date, da)).toBe('note plus récente');
    expect(await copieDeSecours(page)).toBeNull();

    // La règle, sur la fonction pure : reçue, remise, laissée.
    const cas = await page.evaluate(() => {
        const f = (notes) => ({ date: '2026-01-20', da: 'DEMO001', periodesPresentes: 2, notes, coursId: 'c' });
        const paire = [{ avant: f(''), apres: f('neuve') }];
        return {
            recue: fusionnerSecoursPresences([f('neuve')], paire).remises,
            remise: fusionnerSecoursPresences([f('')], paire).presences[0].notes,
            laissee: fusionnerSecoursPresences([f('autre')], paire).presences[0].notes,
            sansFiche: fusionnerSecoursPresences([], [{ avant: null, apres: f('neuve') }]).presences.length,
            autreCours: fusionnerSecoursPresences([{ ...f(''), coursId: 'd' }], paire).remises,
        };
    });
    expect(cas).toEqual({ recue: 0, remise: 'neuve', laissee: 'autre', sansFiche: 1, autreCours: 0 });
});

test('la page se cache puis revient : la base confirme, le double de fermeture est retiré', async ({ page }) => {
    test.setTimeout(90000);
    const { date, da } = await ouvrirSaisieDemo(page);
    await page.locator(`#notes_${da}`).fill('revenue après la pause');
    await page.evaluate(() => {
        Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
        document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(await noteEnBase(page, date, da)).toBe('revenue après la pause');
    await expect.poll(() => copieDeSecours(page), { timeout: 5000 }).toBeNull();
    // Une copie illisible ne bloque pas l'ouverture : elle est retirée.
    await page.evaluate((k) => localStorage.setItem(k, '{pas du json'), CLE_SECOURS);
    await page.reload();
    await attendreApplication(page);
    expect(await page.evaluate((k) => localStorage.getItem(k), CLE_SECOURS)).toBeNull();
    expect(await noteEnBase(page, date, da)).toBe('revenue après la pause');
});
