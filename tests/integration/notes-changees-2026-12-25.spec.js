import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');
// Les captures du rapport : seulement quand le dossier est nommé (jamais en CI).
const CAPTURES = process.env.CAPTURES_NOTES_CHANGEES || '';

// Les notes changées par une correction de Luciole (consigne du 25 déc. 2026), DANS LA VRAIE PAGE, sur la démo.
// Le banc en déclare une FICTIVE (`NotesChangees._pourEssai`, qui laisse
// aussi suivre la démo, où vivent les bancs par l'écran). Les notes d'« avant » sont posées dans `indicesCP`, sans
// marque, comme chez les gens ; les notes de « maintenant » sont celles que le VRAI calcul de la démo rend.
// Le banc FAIT LES GESTES : « Plus tard », rechargement, « Garder l'ancienne note », « J'ai vu », rechargement.
// ⚠ Un rechargement oublie la correction fictive (elle ne vit que dans la page) : le banc la redéclare, puis appelle
// `verifier()`, le passage que le démarrage et le changement de groupe appellent eux-mêmes.

const FICTIVE = { version: '9.9.1', phrase: 'la note fictive du banc compte maintenant la dernière production' };

async function espaceDemo(page) {
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(async () => {
        localStorage.clear();
        if (window.db && db.memoryCache) db.memoryCache.clear();
        await new Promise((res) => { const req = indexedDB.deleteDatabase('LaboCodexDB'); req.onsuccess = req.onerror = req.onblocked = () => res(); setTimeout(res, 1500); });
    });
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(async () => {
        await window.activerModeDemo();
        await new Promise((res) => setTimeout(res, 1500));
    });
}

/** Pose deux anciennes notes sans marque : l'une de l'autre côté du seuil de réussite, l'autre à quatre dixièmes. */
async function poserAnciennesNotes(page) {
    return page.evaluate(() => {
        calculerEtStockerIndicesCP();
        const indices = JSON.parse(JSON.stringify(db.getSync(cle('indicesCP'), {})));
        const eleves = obtenirEtudiantsCoursActif().filter((e) => indices[e.da] && indices[e.da].actuel && indices[e.da].actuel.noteConstructible !== false);
        const noms = (e) => [e.prenom, e.nom].filter(Boolean).join(' ');
        const seuil = e => indices[e.da].actuel.P;
        const a = eleves[0], b = eleves.find((e) => e.da !== a.da && Math.abs(seuil(e) - 60) > 1);
        const r = { marqueAvant: 'correction' in indices[a.da].actuel };
        // A change de côté du seuil ; B bouge de quatre dixièmes, du même côté.
        r.a = { da: a.da, nom: noms(a), maintenant: seuil(a), avant: seuil(a) >= 60 ? 58.4 : 61.2, passage: seuil(a) >= 60 ? 'dessus' : 'sous' };
        r.b = { da: b.da, nom: noms(b), maintenant: seuil(b), avant: Math.round((seuil(b) - 0.4) * 10) / 10 };
        indices[a.da].actuel.P = r.a.avant;
        indices[b.da].actuel.P = r.b.avant;
        db.setSync(cle('indicesCP'), indices);
        return r;
    });
}

const declarer = (page) => page.evaluate((c) => { NotesChangees._pourEssai({ corrections: [c], demo: true }); }, FICTIVE);
/** Le passage du démarrage, sans attendre la réponse de la fenêtre (elle ne vient qu'à sa fermeture). */
const verifier = (page) => page.evaluate(() => { NotesChangees.verifier(); });
const fenetre = (page) => page.locator('#overlay-notes-changees');
const fr = (n) => String(n).replace('.', ',');

async function recharger(page) {
    await page.evaluate(() => db.flush());
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await declarer(page);
}

test('des notes ont changé : la liste, « Plus tard », « Garder l\'ancienne note », « J\'ai vu »', async ({ page }) => {
    test.setTimeout(240000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e)));
    await page.setViewportSize({ width: 1180, height: 820 });
    await espaceDemo(page);

    // Une version ordinaire : la fenêtre ne s'ouvre pas, même avec une note en retard.
    const m = await poserAnciennesNotes(page);
    expect(m.marqueAvant).toBe(false);
    await page.evaluate(() => { NotesChangees._pourEssai({ corrections: [], demo: true }); });
    // Le passage complet, attendu jusqu'au bout : il ne finit que si aucune fenêtre ne s'ouvre (sinon il attend sa réponse).
    expect(await page.evaluate(() => NotesChangees.verifier())).toBeNull();
    await expect(fenetre(page)).toHaveCount(0);
    expect(await page.evaluate(() => db.getSync(cle('notesChangees'), null))).toBeNull();

    // La correction fictive est déclarée : le recalcul range l'écart, la fenêtre s'ouvre.
    await declarer(page);
    await verifier(page);
    await expect(fenetre(page)).toBeVisible();
    await expect(fenetre(page).locator('.modal-titre')).toHaveText('Des notes ont changé');
    await expect(fenetre(page).locator('.notes-changees-intro')).toHaveText(
        'Cette version corrige un calcul : ' + FICTIVE.phrase + '. La note du cours a changé pour 2 étudiant·es.');
    const lignes = fenetre(page).locator('tbody tr');
    await expect(lignes).toHaveCount(2);
    // D'abord l'élève qui change de côté du seuil de réussite.
    await expect(lignes.nth(0).locator('th')).toHaveText(m.a.nom);
    await expect(lignes.nth(0).locator('td').nth(0)).toHaveText(fr(m.a.avant));
    await expect(lignes.nth(0).locator('td').nth(1)).toHaveText(
        fr(m.a.maintenant) + ' · ' + (m.a.passage === 'sous' ? 'sous le seuil de réussite' : 'au-dessus du seuil de réussite'));
    await expect(lignes.nth(1).locator('th')).toHaveText(m.b.nom);
    await expect(lignes.nth(1).locator('td').nth(0)).toHaveText(fr(m.b.avant));
    await expect(lignes.nth(1).locator('td').nth(1)).toHaveText(fr(m.b.maintenant));
    await expect(fenetre(page).locator('.notes-changees-reserve')).toHaveText(
        'Une différence peut aussi venir d\'une saisie récente que l\'ancienne note ne comptait pas encore.');
    await expect(fenetre(page).getByRole('button', { name: 'J\'ai vu' })).toBeFocused();
    // Les cibles tactiles tiennent 44 px.
    for (const b of await fenetre(page).locator('button').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);

    // « Plus tard » : rien n'est retenu ; la fenêtre revient à la prochaine ouverture.
    await fenetre(page).getByRole('button', { name: 'Plus tard' }).click();
    await expect(fenetre(page)).toHaveCount(0);
    await recharger(page);
    await verifier(page);
    await expect(fenetre(page)).toBeVisible();
    await expect(fenetre(page).locator('tbody tr')).toHaveCount(2);

    // « Garder l'ancienne note » de A : la Note retenue la reçoit ; la ligne le dit ; B n'est pas touché.
    await fenetre(page).locator('tbody tr').nth(0).getByRole('button').click();
    await expect(fenetre(page).locator('tbody tr').nth(0).locator('.notes-changees-gardee')).toHaveText('Ancienne note gardée');
    await expect(fenetre(page).locator('tbody tr').nth(0).getByRole('button')).toHaveCount(0);
    const retenues = await page.evaluate(() => JSON.parse(JSON.stringify(db.getSync(cle('notesRetenues'), {}))));
    expect(retenues[m.a.da]).toMatchObject({ note: m.a.avant, calculeeAuMoment: m.a.maintenant });
    expect(retenues[m.b.da]).toBeUndefined();

    // « J'ai vu » : elle ne revient plus.
    await fenetre(page).getByRole('button', { name: 'J\'ai vu' }).click();
    await expect(fenetre(page)).toHaveCount(0);
    await recharger(page);
    // Le passage complet, attendu jusqu'au bout : il ne finit que si aucune fenêtre ne s'ouvre (sinon il attend sa réponse).
    expect(await page.evaluate(() => NotesChangees.verifier())).toBeNull();
    await expect(fenetre(page)).toHaveCount(0);

    // Après le rechargement, la note retenue tient : au profil, au tableau de notation et à l'export.
    const apres = await page.evaluate(async (da) => {
        const pause = (ms) => new Promise((res) => setTimeout(res, ms));
        afficherProfilComplet(da);
        await pause(900);
        const profil = ((document.querySelector('.note-retenue') || {}).textContent || '').replace(/\s+/g, ' ');
        const ctx = window._exportResultats.collecterContexteActif();
        const ligne = window._exportResultats.construireLignesSynthese(ctx.etudiants.filter((e) => e.da === da), ctx.contexte, simulerIndices)[0];
        const E = window._exportResultats.ENTETES_SYNTHESE;
        const calculee = window.NoteRetenue.noteCalculee(da);
        return { profil, noteFinale: ligne[E.indexOf('Note finale (arrondie au dixième)')], fixee: ligne[E.indexOf('Note fixée par toi')],
            tableau: window.NoteRetenue.pour(da, calculee), evaluations: (db.getSync(cle('evaluationsSauvegardees'), []) || []).length };
    }, m.a.da);
    expect(apres.profil).toContain(fr(m.a.avant));
    expect(apres.profil).toContain('fixée par toi');
    expect(apres.noteFinale).toBe(m.a.avant);
    expect(apres.fixee).toBe('oui');
    expect(apres.tableau).toMatchObject({ note: m.a.avant, retenue: true, calculAChange: false });
    expect(erreurs).toEqual([]);
});

for (const [largeur, hauteur] of [[1180, 820], [820, 1180]]) {
    for (const theme of ['clair', 'sombre']) {
        test(`la fenêtre tient à ${largeur} px, en ${theme}`, async ({ page }) => {
            test.setTimeout(180000);
            await page.setViewportSize({ width: largeur, height: hauteur });
            await espaceDemo(page);
            await page.evaluate((clair) => { if (typeof definirTheme === 'function') definirTheme(clair); }, theme === 'clair');
            const m = await poserAnciennesNotes(page);
            // Une troisième ligne : l'ancienne note n'était pas constructible (pas de bouton, « — »).
            await page.evaluate((das) => {
                const indices = JSON.parse(JSON.stringify(db.getSync(cle('indicesCP'), {})));
                const c = obtenirEtudiantsCoursActif().find((e) => das.indexOf(e.da) === -1 && indices[e.da] && indices[e.da].actuel.noteConstructible !== false);
                indices[c.da].actuel.P = 0;
                indices[c.da].actuel.noteConstructible = false;
                db.setSync(cle('indicesCP'), indices);
            }, [m.a.da, m.b.da]);
            await declarer(page);
            await verifier(page);
            await expect(fenetre(page)).toBeVisible();
            await expect(fenetre(page).locator('tbody tr')).toHaveCount(3);
            const sansAvant = fenetre(page).locator('tbody tr').filter({ hasText: 'aucune note' });
            await expect(sansAvant).toHaveCount(1);
            await expect(sansAvant.getByRole('button')).toHaveCount(0);
            // Rien ne déborde de la fenêtre, la fenêtre ne déborde pas de l'écran.
            const g = await page.evaluate(() => {
                const modal = document.querySelector('.modal-notes-changees');
                const r = modal.getBoundingClientRect();
                const dehors = Array.from(modal.querySelectorAll('button, th, td, p, h3')).filter((el) => {
                    const b = el.getBoundingClientRect();
                    return b.width > 0 && (b.left < r.left - 1 || b.right > r.right + 1);
                }).map((el) => el.tagName + '.' + el.className + ' ' + Math.round(el.getBoundingClientRect().left) + '-' + Math.round(el.getBoundingClientRect().right));
                return { gauche: r.left, droite: r.right, largeur: window.innerWidth, dehors, defile: modal.scrollWidth > modal.clientWidth + 1 };
            });
            expect(g.gauche).toBeGreaterThanOrEqual(0);
            expect(g.droite).toBeLessThanOrEqual(g.largeur);
            if (CAPTURES) {
                fs.mkdirSync(CAPTURES, { recursive: true });
                await page.screenshot({ path: path.join(CAPTURES, `notes-changees-${largeur}x${hauteur}-${theme}.png`) });
            }
            expect(g.dehors).toEqual([]);
            expect(g.defile).toBe(false);
        });
    }
}
