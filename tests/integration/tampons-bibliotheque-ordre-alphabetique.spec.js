import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { attendreRepos, suivreLesReactions } from './harness/attendre-repos.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// ═══════════════════════════════════════════════════════════════════════════════════════════
// 16 déc. 2026 (Grégoire, capture de l'iPad) — « Je voudrais que les tampons s'affichent en ordre
// alphabétique dans chaque catégorie. » La fenêtre « Bibliothèque de tampons » rangeait chaque catégorie
// dans l'ordre du catalogue (colonne « Dans ta palette ») ou dans l'ordre où les tampons avaient été gardés
// (colonne « Dans ta bibliothèque » : Interprétation, Comparaison, Inférence sur la capture).
//
// Dans le vrai index.html, depuis la démonstration :
//   · dans les deux colonnes, chaque catégorie est en ordre alphabétique français (les accents ne
//     renvoient pas un nom à la fin : « Déduction » avant « Identification », « Écart » avant « Zèle ») ;
//   · l'ordre des catégories reste celui de la palette ;
//   · seule la fenêtre trie : ni la bibliothèque enregistrée (`bibliothequeTampons`) ni l'ordre réglé à la
//     main dans la palette d'Annoter (`ordreAutocollants_*`) ne sont réécrits.
// Noms fictifs. Contexte Playwright neuf à chaque essai.
//
// BREAK-TESTS (16 déc. 2026, chacun rougit puis l'original est remis) :
//   · le `localeCompare` retiré de `_rangerParCategorie` → les deux essais ROUGISSENT ;
//   · `localeCompare(…, 'fr', …)` remplacé par une comparaison de chaînes brute (`<`) → les deux essais
//     ROUGISSENT (« Écart » passe après « Zèle », « abandon » après « Zèle »).
// ═══════════════════════════════════════════════════════════════════════════════════════════

const SEL = '#modalBibliothequeTampons';

async function ouvrirDemo(page) {
    page.on('dialog', async (d) => { await d.accept(); });
    await page.setViewportSize({ width: 1180, height: 820 });
    await suivreLesReactions(page);
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(async () => { await window.activerModeDemo(); });
    await attendreRepos(page);
}

/** Les noms d'une colonne, regroupés sous leur intertitre, dans l'ordre de l'écran. */
const colonne = (page, idListe) => page.evaluate(({ sel, id }) => {
    const groupes = [];
    document.querySelectorAll(sel + ' #' + id + ' > li').forEach((li) => {
        if (li.classList.contains('biblio2-groupe')) { groupes.push({ groupe: li.dataset.groupe, noms: [] }); return; }
        const nom = li.querySelector('.biblio2-rangee-nom');
        if (!nom || !groupes.length) return;
        const copie = nom.cloneNode(true);
        copie.querySelectorAll('.biblio2-chevron').forEach((c) => c.remove());
        groupes[groupes.length - 1].noms.push(copie.textContent.trim());
    });
    return groupes;
}, { sel: SEL, id: idListe });

const trieFr = (noms) => noms.slice().sort((a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base', numeric: true }));

test.describe('Bibliothèque de tampons — ordre alphabétique dans chaque catégorie (16 déc. 2026)', () => {

    test('la palette : chaque catégorie en ordre alphabétique, les catégories dans l\'ordre de la palette', async ({ page }) => {
        await ouvrirDemo(page);
        const avant = await page.evaluate(() => ({
            categories: window.travauxOutils.obtenirOrdreCategories(),
            noms: window.travauxOutils.obtenirNomsCategories()
        }));
        await page.evaluate(() => window.tamponsBibliotheque.afficherBibliothequeTampons());
        await expect(page.locator(SEL)).toBeVisible();

        const groupes = await colonne(page, 'listeTamponsPerso');
        expect(groupes.length).toBeGreaterThan(1);
        // Au moins une catégorie de plusieurs tampons dont le catalogue n'est pas déjà alphabétique : les
        // Opérations (Identification, Relation, Déduction… au catalogue).
        const operations = groupes.find((g) => g.noms.includes('Identification') && g.noms.includes('Déduction'));
        expect(operations, 'la catégorie des Opérations est dans la palette de la démonstration').toBeTruthy();
        expect(operations.noms.indexOf('Déduction')).toBeLessThan(operations.noms.indexOf('Identification'));
        groupes.forEach((g) => expect(g.noms, 'catégorie « ' + g.groupe + ' »').toEqual(trieFr(g.noms)));

        // L'ordre des catégories n'a pas bougé : celui de la palette.
        const attendu = avant.categories.map((c) => avant.noms[c] || c).filter((n) => groupes.some((g) => g.groupe === n));
        expect(groupes.map((g) => g.groupe).filter((n) => attendu.includes(n))).toEqual(attendu);
    });

    test('la bibliothèque : ordre alphabétique français, sans réécrire ce qui est enregistré', async ({ page }) => {
        await ouvrirDemo(page);
        const ecrit = await page.evaluate(() => {
            const cat = window.travauxOutils.obtenirOrdreCategories()[0];
            const tampon = (id, nom, categorie) => ({ id, nom, categorie, custom: true, imageBase64: '' });
            // Gardés dans le désordre, comme sur la capture ; une majuscule accentuée, une minuscule, un homonyme.
            const items = [
                tampon('banc-ordre-1', 'Zèle', cat), tampon('banc-ordre-2', 'Interprétation', cat),
                tampon('banc-ordre-3', 'Comparaison', cat), tampon('banc-ordre-4', 'Écart', cat),
                tampon('banc-ordre-5', 'Inférence', cat), tampon('banc-ordre-6', 'abandon', cat),
                tampon('banc-ordre-7', 'Comparaison', cat),
                tampon('banc-ordre-8', 'Yole', 'banc-categorie-inconnue'), tampon('banc-ordre-9', 'Épi', 'banc-categorie-inconnue')
            ];
            db.setSync('bibliothequeTampons', items); // security-ok: fixture littérale écrite par le banc, aucune source externe
            db.setSync('ordreAutocollants_' + cat, ['banc-ordre-main-2', 'banc-ordre-main-1']); // security-ok: idem
            return { cat, ordreMain: db.getSync('ordreAutocollants_' + cat, null) };
        });
        await page.evaluate(() => window.tamponsBibliotheque.afficherBibliothequeTampons());
        await expect(page.locator(SEL)).toBeVisible();

        const groupes = await colonne(page, 'listeTamponsBibliotheque');
        // ↻ Lot 2 de la 1.280 (17 déc. 2026) : la colonne lit aussi le catalogue. Les imports du banc se rangent PARMI les
        // tampons fournis de leur catégorie, toujours en ordre alphabétique ; la catégorie inconnue vient en dernier.
        const duBanc = ['abandon', 'Comparaison', 'Écart', 'Inférence', 'Interprétation', 'Zèle'];
        const premiere = groupes[0].noms;
        expect(premiere.length, 'les tampons fournis de la catégorie y sont aussi').toBeGreaterThan(7);
        expect(premiere).toEqual(premiere.slice().sort((a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base', numeric: true })));
        expect(premiere.filter((n) => n === 'Comparaison').length, 'les deux homonymes du banc').toBeGreaterThanOrEqual(2);
        for (const n of duBanc) expect(premiere, n).toContain(n);
        expect(groupes[groupes.length - 1].noms).toEqual(['Épi', 'Yole']);
        // À nom égal, l'ordre reçu : le premier « Comparaison » gardé reste le premier.
        const ids = await page.evaluate(() => window.tamponsBibliotheque.preparerDonnees().rangeesBibliotheque.map((r) => r.id));
        expect(ids.indexOf('banc-ordre-3')).toBeLessThan(ids.indexOf('banc-ordre-7'));

        // Rien n'est réécrit : la bibliothèque garde son ordre d'enregistrement, la palette son ordre réglé à la main.
        const apres = await page.evaluate((cat) => ({
            biblio: (db.getSync('bibliothequeTampons', []) || []).map((t) => t.id),
            ordreMain: db.getSync('ordreAutocollants_' + cat, null)
        }), ecrit.cat);
        expect(apres.biblio).toEqual(['banc-ordre-1', 'banc-ordre-2', 'banc-ordre-3', 'banc-ordre-4', 'banc-ordre-5',
            'banc-ordre-6', 'banc-ordre-7', 'banc-ordre-8', 'banc-ordre-9']);
        expect(apres.ordreMain).toEqual(ecrit.ordreMain);
    });
});
