import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// 24 déc. 2026 — 1.290, LOT B : RÉUNIR DEUX CODEX DOSSIER PAR DOSSIER, ET NE PAS PERDRE LES DOSSIERS D'UN SERVICE.
//
// Écrit à l'assemblage de la 1.290.0 : le lot n'avait jamais été vu dans un navigateur. Le calcul est tenu par
// tests/unit/dossiers-d-aide-lot-b-reunir-2026-12-23.test.js ; ce banc tient le chemin à l'écran :
//   1. deux appareils partis du même codex corrigent la même séance et ouvrent chacun un dossier : une rangée
//      « Dossier d'aide » dans la fenêtre, et, l'autre version retenue, tout est là après le rechargement ;
//   2. supprimer un service qui a des dossiers est refusé et les compte ; un service déjà sans fiche a sa ligne dans
//      l'espace des services, et « Remettre ce service » lui rend sa fiche au même identifiant, dossiers intacts.
//
// CE QU'IL NE JUGE PAS : l'iPad ; le mode anonymisé. Élèves et séances fictifs. L'orphelin est posé par écriture
// directe (la suppression est maintenant refusée : aucun geste ne le produit plus).

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const DATE = '2026-12-02';

async function demarrer(page) {
    page.setDefaultTimeout(15000);
    await page.goto(indexHtml);
    await attendreApplication(page);
}

/** Le service (par les trois questions), le dossier de Zoé et une séance : le point de départ des deux appareils. */
async function poserLeService(page) {
    await page.locator('#entete-menu-bouton').click();
    await page.locator('#menu-ortho-vue').click();
    await page.locator('#rencontres-dateDebut').fill('2026-08-24');
    await page.locator('#rencontres-dateFin').fill('2026-12-18');
    await page.locator('#rencontres-nomService').fill('Aide en lecture (fictif)');
    await page.locator('#rencontres-eleves').fill('9990001 ; Tremblay-Fictif ; Zoé\n9990002 ; Gagnon-Fictif ; Louis\n9990003 ; Roy-Fictif ; Maya');
    await page.locator('[data-action="creerMonService"]').click();
    await expect(page.locator('body')).toHaveClass(/vue-ortho/);
    await page.waitForFunction(() => (db.getSync('cours', []) || []).some((c) => c.nature === 'service'));
    await expect(page.locator('#ortho-navigation').getByRole('button', { name: 'Dossiers', exact: true })).toBeVisible();
    return page.evaluate(async (date) => {
        const coursId = db.getSync('cours', []).find((c) => c.nature === 'service').id;
        const d = await window.DossiersService.ouvrirDossier(coursId, { da: '9990001', nom: 'Tremblay-Fictif', prenom: 'Zoé' });
        const s = await window.DossiersService.inscrireSeance(coursId, d.dossier.id, { date, description: 'Texte commun (fictif).' });
        await db.flush();
        return { coursId, dossierId: d.dossier.id, seanceId: s.seance.id };
    }, DATE);
}

/** Ce que chaque appareil fait de son côté : la même séance corrigée autrement, un dossier de plus. */
function gestesDUnAppareil(page, ids, texte, eleve) {
    return page.evaluate(async ({ ids, texte, eleve, date }) => {
        const c = await window.DossiersService.corrigerSeance(ids.coursId, ids.dossierId, ids.seanceId, { date, description: texte });
        const o = await window.DossiersService.ouvrirDossier(ids.coursId, eleve);
        await db.flush();
        return [!!c.ok, !!o.ok];
    }, { ids, texte, eleve, date: DATE });
}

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

const lireLesDossiers = (page, coursId) => page.evaluate((id) => {
    const s = window.DossiersService.lireService(id);
    return { noms: s.dossiers.map((d) => d.prenom).sort(), seances: s.dossiers.flatMap((d) => window.DossiersService.seancesDuDossier(d).map((x) => x.seance.description)) };
}, coursId);

test.describe('1.290, lot B — réunir les dossiers d\'aide, ne pas les perdre', () => {
    test('deux appareils : une rangée « Dossier d\'aide », la version de l\'autre retenue, les dossiers des deux côtés là', async ({ page, browser }) => {
        test.setTimeout(150000);
        await demarrer(page);
        const ids = await poserLeService(page);
        const depart = await lireLEspace(page);

        // L'autre appareil : le même départ, ses gestes, son vrai codex.
        const contexte = await browser.newContext();
        const autre = await contexte.newPage();
        await demarrer(autre);
        await autre.evaluate(async (etat) => { Object.keys(etat).forEach((k) => db.setSync(k, etat[k])); await db.flush(); }, depart);
        await autre.reload(); await attendreApplication(autre);
        expect(await gestesDUnAppareil(autre, ids, 'Corrigée sur l\'autre (fictif).', { da: '9990003', nom: 'Roy-Fictif', prenom: 'Maya' })).toEqual([true, true]);
        const b64 = await autre.evaluate(async () => {
            window.SecuriteExportPreview.previewZipEtConfirmer = async () => true;
            const o = new Uint8Array(await (await Codex.generer({ nom: 'Codex de l\'autre appareil' })).blob.arrayBuffer());
            let binaire = '';
            for (let i = 0; i < o.length; i += 0x8000) binaire += String.fromCharCode.apply(null, o.subarray(i, i + 0x8000));
            return btoa(binaire);
        });
        await contexte.close();
        const fichier = test.info().outputPath('codex-de-l-autre-appareil.zip');
        fs.writeFileSync(fichier, Buffer.from(b64, 'base64'));

        // Ici : ses gestes à soi, un codex actif, la fenêtre par le menu.
        expect(await gestesDUnAppareil(page, ids, 'Corrigée ici (fictif).', { da: '9990002', nom: 'Gagnon-Fictif', prenom: 'Louis' })).toEqual([true, true]);
        await page.evaluate(async () => {
            db.setSync('_codex_etat', { actif: true, nom: 'Codex d\'ici', derniereSauvegarde: new Date().toISOString(), modificationsDepuis: null, manifeste: null, temoinFiable: true });
            await db.flush();
        });
        await page.reload(); await attendreApplication(page);
        await page.locator('#btn-codex').click();
        const [choix] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#codex-menu-fusionner').click()]);
        await choix.setFiles(fichier);
        const fenetre = page.locator('#fusion-codex-fenetre');
        await expect(fenetre.locator('.fusion2-fenetre')).toBeVisible({ timeout: 30000 });

        const rangee = fenetre.locator('.fusion2-rangee', { has: page.locator('.fusion2-rangee-titre', { hasText: 'Dossier d\'aide' }) });
        await expect(rangee).toHaveCount(1);
        await expect(rangee.locator('.fusion2-qui')).toHaveText('Zoé Tremblay-Fictif');
        await expect(rangee.locator('.fusion2-cellule[data-cote="externe"] .fusion2-texte')).toHaveText('La version de l\'autre codex');
        await expect(rangee.locator('.fusion2-cellule[data-cote="local"] .fusion2-detail')).toContainText('Diffère par : la séance du 2 déc');
        await expect(fenetre).toContainText('1 dossier d\'aide');
        for (const [l, h] of [[1180, 820], [820, 1180]]) {
            await page.setViewportSize({ width: l, height: h });
            expect(await page.evaluate(() => { const f = document.querySelector('.fusion2-fenetre'); return f.scrollWidth - f.clientWidth; }), 'rien ne déborde à ' + l).toBeLessThanOrEqual(0);
            await page.screenshot({ path: test.info().outputPath('dossier-a-la-fusion-' + l + '.png') });
        }

        await rangee.locator('.fusion2-garder[data-cote="externe"]').click();
        // Toute autre rangée (réglages d'appareil) : ici.
        for (const r of await fenetre.locator('.fusion2-rangee').all()) {
            if (await r.locator('.fusion2-garder[aria-pressed="true"]').count() === 0) await r.locator('.fusion2-garder[data-cote="local"]').click();
        }
        await fenetre.locator('[data-fusion="fusionner"]').click();
        await expect(page.getByText('Fusion terminée.', { exact: false })).toBeVisible({ timeout: 30000 });
        await expect(page.locator('#overlay-ui-dialogue')).toContainText('Versions de l\'autre codex retenues : 1 dossier d\'aide.');

        await page.reload(); await attendreApplication(page);
        expect(await lireLesDossiers(page, ids.coursId)).toEqual({ noms: ['Louis', 'Maya', 'Zoé'], seances: ['Corrigée sur l\'autre (fictif).'] });
    });

    test('un service qui a des dossiers ne se supprime pas ; un service sans fiche se remet, ses dossiers intacts', async ({ page }) => {
        test.setTimeout(90000);
        await demarrer(page);
        const ids = await poserLeService(page);
        const avant = await lireLesDossiers(page, ids.coursId);

        // Le refus, par la porte partagée des deux boutons « Supprimer » (cours.js).
        const refus = page.evaluate((id) => window.supprimerFicheCoursAvecGarde(id), ids.coursId);
        const dialogue = page.locator('#overlay-ui-dialogue');
        await expect(dialogue).toContainText('· dossiers d\'aide : 1');
        await page.screenshot({ path: test.info().outputPath('suppression-refusee.png') });
        await dialogue.getByRole('button').last().click();
        expect(await refus).toBe(false);

        // L'orphelin d'avant la 1.290 : la fiche et ses groupes-cours partis, les dossiers restés.
        await page.evaluate(async (id) => {
            db.setSync('cours', db.getSync('cours', []).filter((c) => c.id !== id));
            for (const k of await db.keys()) {
                if (!/listeCours$|groupesCours$/i.test(k)) continue;
                const v = db.getSync(k, null);
                if (Array.isArray(v)) db.setSync(k, v.filter((g) => g.coursId !== id && g.id !== id));
            }
            await db.flush();
        }, ids.coursId);
        await page.reload(); await attendreApplication(page);
        await page.evaluate(() => window.HoteOrthopedagogie.versVue());   // ↻ 1er janv. 2027 : la ligne est dans l'espace des services
        const ligne = page.locator('#rencontres-services-sans-fiche');
        await expect(ligne).toContainText('1 dossier d’un service supprimé');
        await ligne.scrollIntoViewIfNeeded();
        await page.screenshot({ path: test.info().outputPath('service-supprime.png') });
        await ligne.getByRole('button', { name: 'Remettre ce service' }).click();
        await expect(page.getByText('Service remis', { exact: true })).toBeVisible();
        await expect(ligne).toHaveCount(0);

        const fiche = await page.evaluate((id) => db.getSync('cours', []).filter((c) => c.id === id).map((c) => [c.nomCours, c.nature]), ids.coursId);
        expect(fiche).toEqual([['Service retrouvé', 'service']]);
        expect(await lireLesDossiers(page, ids.coursId)).toEqual(avant);
    });
});
