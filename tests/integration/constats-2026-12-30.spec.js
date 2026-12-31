import { test, expect } from '@playwright/test';
import path from 'node:path';
import { entrerDansLaDemo } from './harness/parcours-de-comparaison.js';

// LES CONSTATS DANS LA LISTE ET AU PROFIL (30 déc. 2026, #1422 ; dépistage, lot 4).
// Rapport : plans de travail/RAPPORT-2026-12-30-constats.md. Tout se joue dans la démo (données fictives). Les règles sont en
// Vitest (tests/unit/constats-2026-12-30.test.js). CAPTURES_LOT_4=<dossier> : les captures, à 1180 et 820 px, clair et sombre.

const CAPTURES = process.env.CAPTURES_LOT_4 || '';
const lignes = (page) => page.locator('#tbody-suivi-liste tr');
const bouton = (page, nom) => page.locator('#liste-constats').getByRole('button', { name: nom });
const colonne = (page, rang) => lignes(page).locator(`td:nth-child(${rang})`).allTextContents().then((l) => l.map((t) => t.trim()));

async function ouvrirLaListe(page, gc) {
    if ((await page.evaluate(() => (db.getSync('groupeCoursActif', null) || {}).id)) !== gc) await page.selectOption('#selectGroupeCoursHeader', gc);
    await expect.poll(() => page.evaluate(() => (db.getSync('groupeCoursActif', null) || {}).id)).toBe(gc);
    await page.evaluate(() => { window.afficherSection('suivi'); window.afficherSousSection('suivi-liste'); window.afficherListeEtudiantsConsultation(); });
    await expect(lignes(page).first()).toBeVisible();
    // L'arrivée dans « Suivi » redessine la liste deux fois encore, 100 et 150 ms plus tard (navigation.js) : une touche pressée
    // avant y perdait sa place (rouge 1 fois sur 12 sous Chromium). Personne ne tape dans ce délai : on attend que la liste se pose.
    await page.evaluate(() => new Promise((fin) => {
        let repos = setTimeout(fin, 300);
        const guet = new MutationObserver(() => { clearTimeout(repos); repos = setTimeout(() => { guet.disconnect(); fin(); }, 300); });
        guet.observe(document.getElementById('suivi-liste'), { childList: true, subtree: true });
    }));
}

async function photographier(page, nom, cible, haut = 200) {
    if (!CAPTURES) return;
    await page.addStyleTag({ content: '*, *::before { transition: none !important; }' });
    for (const largeur of [1180, 820]) {
        await page.setViewportSize({ width: largeur, height: 1300 });
        for (const clair of [true, false]) {
            await page.evaluate((c) => document.body.classList.toggle('mode-clair', c), clair);
            await page.locator(cible).first().evaluate((e, h) => window.scrollBy(0, e.getBoundingClientRect().top - h), haut);
            await page.screenshot({ path: path.join(CAPTURES, nom + '-' + largeur + '-' + (clair ? 'clair' : 'sombre') + '.png') });
        }
    }
    await page.setViewportSize({ width: 1180, height: 900 });
}

/** Ce qui dépasse : le tableau dans son conteneur, la page dans la fenêtre. */
const debord = (page) => page.evaluate(() => {
    const t = document.getElementById('tableEtudiantsListe');
    return { tableau: Math.max(0, t.scrollWidth - t.clientWidth), page: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth) };
});

test.describe('Les constats', () => {
    test.describe.configure({ timeout: 150000 });

    test('la liste : un filtre à la fois, son tri, l\'en-tête, « Forces », « Réinitialiser » ; la liste et le profil disent la même chose', async ({ page }) => {
        const erreurs = [];
        page.on('pageerror', (e) => erreurs.push(e.message));
        await page.setViewportSize({ width: 1180, height: 900 });
        await entrerDansLaDemo(page);
        await ouvrirLaListe(page, 'GC_DEMO');
        const total = await lignes(page).count();
        await expect(page.getByRole('radio', { name: 'Défis' })).toBeChecked();
        await expect(bouton(page, /^Tout le groupe/)).toHaveAttribute('aria-pressed', 'true');
        expect(await debord(page)).toEqual({ tableau: 0, page: 0 });
        await photographier(page, 'liste-defis', '#liste-constats');

        // Chaque bouton : son compte est le nombre de lignes ; le tri suit le nombre du constat (D3 : le plus bas d'abord).
        const avant = await colonne(page, 2);
        const codes = await page.evaluate(() => [...document.querySelectorAll('#liste-constats button[data-param]')].map((b) => b.dataset.param).filter(Boolean));
        expect(codes).toEqual(['D1', 'D2', 'D3', 'D4', 'D5']);
        let essayes = 0;
        for (const code of codes) {
            const b = page.locator(`#liste-constats button[data-param="${code}"]`);
            const compte = Number(await b.locator('strong').textContent());
            await b.click();
            await expect(page.locator('#liste-constats button[aria-pressed="true"]')).toHaveCount(1);
            await expect(b).toHaveAttribute('aria-pressed', 'true');
            if (!compte) continue;
            essayes++;
            await expect(lignes(page)).toHaveCount(compte);
            const nombres = await page.evaluate((c) => [...document.querySelectorAll('#tbody-suivi-liste tr')].map((tr) =>
                Number(window.Constats.lire(tr.children[1].textContent.trim()).defis.find((x) => x.code === c).nombre.replace(',', '.'))), code);
            expect(nombres, code).toEqual([...nombres].sort((x, y) => (code === 'D3' ? x - y : y - x)));
        }
        expect(essayes).toBeGreaterThan(1);

        // L'en-tête reprend le tri, le filtre reste.
        await bouton(page, /non remis/).click();
        const filtres = await lignes(page).count();
        await page.locator('#tableEtudiantsListe th[data-param="nom"]').click();
        await expect(lignes(page)).toHaveCount(filtres);
        const noms = await colonne(page, 4);
        expect([JSON.stringify([...noms].sort((a, b) => a.localeCompare(b, 'fr'))), JSON.stringify([...noms].sort((a, b) => b.localeCompare(a, 'fr')))]).toContain(JSON.stringify(noms));

        // « Forces » : d'autres boutons, sans filtre ; le côté tient au rechargement de la liste.
        await page.getByRole('radio', { name: 'Forces' }).check();
        await expect(lignes(page)).toHaveCount(total);
        await expect(page.locator('#liste-constats button')).toHaveCount(6);   // les cinq forces (« En hausse », #1425) et « Tout le groupe »
        await expect(page.getByRole('radio', { name: 'Forces' })).toBeFocused();
        await photographier(page, 'liste-forces', '#liste-constats');
        await page.evaluate(() => window.afficherSousSection('suivi-groupe'));
        await ouvrirLaListe(page, 'GC_DEMO');
        await expect(page.getByRole('radio', { name: 'Forces' })).toBeChecked();
        await page.getByRole('radio', { name: 'Défis' }).check();

        // S'ajoute à la recherche ; « Réinitialiser » retire tout.
        await bouton(page, /non remis/).click();
        await page.evaluate(() => window.resetFiltresListe());
        await expect(lignes(page)).toHaveCount(total);
        await expect(bouton(page, /^Tout le groupe/)).toHaveAttribute('aria-pressed', 'true');
        expect(new Set(await colonne(page, 2))).toEqual(new Set(avant));

        // La colonne se retire, et le RàI se lit « 1 » avec son nom entier.
        await page.locator('#liste-colonnes-selecteur input[data-colonne="constats"]').uncheck();
        await expect(page.locator('#tableEtudiantsListe th', { hasText: 'Constats' })).toBeHidden();
        await page.locator('#liste-colonnes-selecteur input[data-colonne="constats"]').check();
        const niveau = lignes(page).getByRole('img', { name: /^Niveau \d$/ }).first();
        await expect(niveau).toHaveText(/^\d$/);

        // La liste et le profil : les mêmes constats, les mêmes nombres.
        const da = await page.evaluate(() => obtenirEtudiantsCoursActif().map((e) => ({ da: e.da, c: window.Constats.lire(e.da) }))
            .filter((x) => x.c.defis.length && x.c.forces.length).sort((a, b) => b.c.defis.length + b.c.forces.length - a.c.defis.length - a.c.forces.length)[0].da);
        const dansLaListe = await lignes(page).filter({ has: page.locator('td:nth-child(2)', { hasText: da }) }).locator('.constats-cellule-un').count();
        await page.evaluate((d) => { window.afficherSousSection('suivi-profil'); window.afficherProfilComplet(d); }, da);
        const carte = page.locator('#contenuProfilEtudiant .constats-carte');
        await expect(carte).toHaveCount(1);
        await expect(carte.locator('h4')).toHaveText(['Défis', 'Forces']);
        await expect(carte.locator('ul').first().locator('li')).toHaveCount(dansLaListe);
        await photographier(page, 'profil', '#contenuProfilEtudiant .constats-carte', 330);
        await page.evaluate(() => window.changerSectionProfil('accompagnement'));
        await expect(carte).toHaveCount(0);
        expect(erreurs).toEqual([]);
    });

    test('au clavier et en mode anonymisé : la touche garde sa place, chaque symbole a son nom, les constats ne nomment personne', async ({ page }) => {
        await entrerDansLaDemo(page);
        await ouvrirLaListe(page, 'GC_DEMO');
        await page.getByRole('radio', { name: 'Défis' }).focus();
        await page.keyboard.press('ArrowRight');
        await expect(page.getByRole('radio', { name: 'Forces' })).toBeChecked();
        await expect(page.getByRole('radio', { name: 'Forces' })).toBeFocused();
        await page.keyboard.press('ArrowLeft');
        await expect(page.getByRole('radio', { name: 'Défis' })).toBeFocused();
        await bouton(page, /non remis/).focus();
        await page.keyboard.press('Enter');
        await expect(bouton(page, /non remis/)).toBeFocused();
        await expect(bouton(page, /non remis/)).toHaveAttribute('aria-pressed', 'true');
        await bouton(page, /^Tout le groupe/).focus();
        await page.keyboard.press('Space');
        await expect(bouton(page, /^Tout le groupe/)).toHaveAttribute('aria-pressed', 'true');
        const symboles = await page.evaluate(() => [...document.querySelectorAll('.constats-cellule-un')].map((s) => [s.getAttribute('role'), s.getAttribute('aria-label'), s.querySelector('svg').getAttribute('aria-hidden'), s.querySelector('svg').getBoundingClientRect().width > 0]));
        expect(symboles.length).toBeGreaterThan(0);
        for (const [role, nom, cache, peint] of symboles) { expect(role).toBe('img'); expect(nom).toMatch(/^[A-ZÀ-Ý].+ : [\d,]+$/); expect(cache).toBe('true'); expect(peint).toBe(true); }

        const vrais = await page.evaluate(() => obtenirEtudiantsCoursActif().flatMap((e) => [e.nom, e.da]));
        await page.evaluate(() => window.basculerModeAnonymisation());
        await page.evaluate(() => window.afficherListeEtudiantsConsultation());
        await expect(page.locator('.constats-cellule-un').first()).toBeVisible();
        const texte = (await page.locator('#liste-constats, .constats-cellule').evaluateAll((l) => l.map((e) => e.outerHTML))).join('');
        expect(vrais.filter((n) => texte.includes(n))).toEqual([]);
    });

    test('« Par standards » : cible par cible, et la carte dans l\'onglet Cibles', async ({ page }) => {
        await page.setViewportSize({ width: 1180, height: 900 });
        await entrerDansLaDemo(page);
        await ouvrirLaListe(page, 'GC_DEMO_STD');
        // Deux niveaux de plus à une cible, plus bas que tous les autres : fictifs.
        const da = await page.evaluate(() => {
            const toutes = JSON.parse(JSON.stringify(db.getSync(cle('inscriptionsCibles'), [])));
            const une = toutes.find((i) => i.type === 'inscription' && i.niveau === '3');
            const ajouts = [['2025-11-28', '3'], ['2025-12-03', '1']].map(([date, niveau], i) =>
                Object.assign({}, une, { id: 'FICTIVE-' + i, date, horodatage: date + 'T15:00:00.000Z', productionId: null, origine: 'conversation', niveau }));
            db.setSync(cle('inscriptionsCibles'), toutes.concat(ajouts)); // security-ok: fixture de test
            window.afficherListeEtudiantsConsultation();
            return une.da;
        });
        await bouton(page, /Dernier résultat plus bas/).click();
        await expect(lignes(page)).toHaveCount(1);
        await expect(lignes(page).first()).toContainText(da);
        await expect(lignes(page).first().getByRole('img', { name: 'Dernier résultat plus bas : 1' })).toBeVisible();
        await bouton(page, /^Tout le groupe/).click();
        expect(await debord(page)).toEqual({ tableau: 0, page: 0 });
        await photographier(page, 'liste-par-standards', '#liste-constats');
        await page.evaluate((d) => { window.afficherSousSection('suivi-profil'); window.afficherProfilComplet(d); }, da);
        const carte = page.locator('#contenuProfilEtudiant .constats-carte');
        await expect(carte).toContainText(/ : dernier niveau 1\. Précédents : 3 et 3\./);
        await photographier(page, 'profil-par-standards', '#contenuProfilEtudiant .constats-carte', 330);
        await page.evaluate(() => window.changerSectionProfil('productions'));
        await expect(carte).toHaveCount(0);
    });

    test('le pire cas : cinq symboles, avec un groupe puis deux ; la colonne « Groupe » suit la liste, sa case garde le dernier mot', async ({ page }) => {
        await page.setViewportSize({ width: 1180, height: 900 });
        await entrerDansLaDemo(page);
        await ouvrirLaListe(page, 'GC_DEMO');
        await page.evaluate(() => {
            const tout = { exclu: false, defis: ['12', '3', '62,5', '4', '11'].map((nombre, i) => ({ code: 'D' + (i + 1), nombre, tri: 1, phrases: ['fictif'] })), forces: [] };
            window.Constats.lire = () => tout;
            window.afficherListeEtudiantsConsultation();
        });
        const groupe = page.locator('#tableEtudiantsListe thead tr').first().locator('th', { hasText: 'Groupe' });
        const caseGroupe = page.locator('#liste-colonnes-selecteur input[data-colonne="groupe"]');
        await expect(groupe).toBeHidden();
        await expect(caseGroupe).not.toBeChecked();
        expect((await debord(page)).page).toBe(0);
        const mesures = { 'un groupe': (await debord(page)).tableau };
        expect(mesures['un groupe']).toBe(0);
        await photographier(page, 'liste-cinq-symboles', '#liste-constats');
        await page.evaluate(() => {
            // Deux groupes d'un même cours réunis : trois personnes viennent d'un autre groupe.
            const lire = window.obtenirEtudiantsCoursActif;
            window.obtenirEtudiantsCoursActif = () => lire().map((e, i) => (i < 3 ? Object.assign({}, e, { groupe: '00009' }) : e));
            window.afficherListeEtudiantsConsultation();
        });
        await expect(groupe).toBeVisible();
        await expect(caseGroupe).toBeChecked();
        mesures['deux groupes'] = (await debord(page)).tableau;
        test.info().annotations.push({ type: 'debord', description: JSON.stringify(mesures) });
        if (CAPTURES) console.log('débord, cinq symboles par ligne (px) :', JSON.stringify(mesures));
        expect((await debord(page)).page).toBe(0);
        await caseGroupe.uncheck();
        await page.evaluate(() => window.afficherListeEtudiantsConsultation());
        await expect(groupe).toBeHidden();
    });
});
