// =======================================================================
// #1281 (1.288) — ÉTIQUETER UN GESTE À LA FOIS : l'exercice sur l'exemple, la carte « Ta grille, pas à pas »
// =======================================================================
// plans de travail/CONSIGNE-2026-11-14-essai-novice.md, lot 4 f ; consigne du lot C de la 1.288.
//   (1) une seule consigne à la fois : les trois pas généraux se lisent une fois, jusqu'au premier geste, puis se
//       replient derrière « Comment étiqueter ? », qui les rend ;
//   (2) l'exercice mène dans un ordre fixe sur la première section entière, chaque étiquette grisée une fois posée ;
//   (3) puis « La première section est faite », et « Voir la suite de l'exemple » sur la page, qui pose le reste ;
//   (4) sur la grille de la personne : aucun ordre imposé, seulement la règle (1) ;
//   (5) RIEN NE S'ÉCRIT pendant l'exemple.
// Break-tests (faits le 23 déc. 2026, sous Chromium) : la garde de `aideDeLExercice` inversée → les trois essais
// rouges ; `c.replie` ignoré dans `complement` → les trois rouges ; `enregistrer` sans sa garde `etat.exemple` → le
// premier essai rouge (le brouillon s'écrit). Rétablis → 3 verts.
// Grille de l'exemple : celle de l'application, fictive. Aucun nom d'étudiant·e.
import { test, expect } from '@playwright/test';
import { bulle, deuxSondes } from './harness/classe-de-banc.js';
import { boutonExemple, ouvrirLaCarteDeLaPage } from './harness/ouverture-evaluer.js';

const norm = (t) => String(t == null ? '' : t).replace(/[\u00a0\u202f]/g, ' ').replace(/’/g, "'");
const PAS = 'Touche une étiquette dans la légende.';

/** Tout ce que l'application a d'écrit : le stockage local et la base (son cache en mémoire). */
const toutLeStock = (page) => page.evaluate(() => {
    const ls = {}; // 1.307 : les écrans récents de « Tes outils » s'écrivent d'eux-mêmes après cinq secondes d'affichage ; ce n'est pas une écriture du geste
    for (let k = 0; k < localStorage.length; k++) { const c = localStorage.key(k); if (c !== 'laboCodex.outilsRecents') ls[c] = localStorage.getItem(c); }
    const base = {};
    if (window.db && db.memoryCache) db.memoryCache.forEach((v, c) => { base[c] = v; });
    return JSON.stringify([ls, base]);
});

/** Le geste que l'aide demande, fait comme le ferait la personne : l'étiquette prise, puis la partie touchée. */
const faireLeGeste = (page) => page.evaluate(() => {
    const a = window.materielDissection.aide();
    if (!a || a.sorte !== 'ordre') return null;
    const b = document.querySelector('#dissection-palette .dissection-etiquette[data-type="' + a.etiquette + '"]');
    if (b.getAttribute('aria-pressed') !== 'true') b.click();
    const m = document.querySelector('#dissection-contenu .dissection-morceau[data-id="' + a.morceau + '"]');
    m.scrollIntoView({ block: 'center', inline: 'center' });
    const r = m.getBoundingClientRect();
    const o = { bubbles: true, cancelable: true, pointerId: 3, pointerType: 'mouse', isPrimary: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
    m.dispatchEvent(new PointerEvent('pointerdown', o));
    m.dispatchEvent(new PointerEvent('pointerup', o));
    return { type: a.etiquette, phrase: a.phrase, texte: m.textContent };
});

const texteDeLaCarte = async (page) => norm(await bulle(page).innerText());
const geste = async (page) => norm(await bulle(page).locator('.parcours-bulle-geste').textContent());
const grisees = (page) => page.evaluate(() => [...document.querySelectorAll('#dissection-palette .dissection-etiquette-faite')].map((b) => b.getAttribute('data-type')));
const boutonComment = (page) => bulle(page).locator('.parcours-bulle-boutons button', { hasText: 'Comment étiqueter ?' });
const boutonSuite = (page) => page.locator('#dissection-voir-suite');

test('l’exercice sur l’exemple : un ordre fixe, une consigne à la fois, et rien d’écrit', async ({ page }) => {
    test.setTimeout(180000);
    await ouvrirLaCarteDeLaPage(page, 1180, 820);
    const avant = await toutLeStock(page);
    await boutonExemple(page, 'exercice').click();
    await expect(page.locator('#materiel-dissection')).toBeVisible();

    // (1) Au début : les trois pas généraux, et la première consigne. Pas encore de « Comment étiqueter ? ».
    await expect.poll(() => geste(page)).toBe("Prends « Titre », puis touche « Journal de lecture ».");
    expect(await texteDeLaCarte(page)).toContain(PAS);
    await expect(boutonComment(page)).toHaveCount(0);
    await expect(boutonSuite(page)).toBeHidden();
    expect(await grisees(page)).toEqual([]);

    // (2) Le premier geste : les trois pas se replient, la carte ne garde que la consigne du moment.
    const premier = await faireLeGeste(page);
    expect(premier.type).toBe('titre');
    await expect.poll(() => geste(page)).toBe("Prends « Section », puis touche « SECTION A : COMPRÉHENSION ».");
    await expect(boutonComment(page)).toHaveCount(1);
    expect(await texteDeLaCarte(page)).not.toContain(PAS);
    expect(await grisees(page)).toEqual(['titre']);

    // « Comment étiqueter ? » rend les trois pas ; le geste suivant les replie de nouveau.
    await boutonComment(page).click();
    await expect.poll(() => texteDeLaCarte(page)).toContain(PAS);
    expect((await faireLeGeste(page)).type).toBe('section');
    await expect.poll(() => texteDeLaCarte(page)).not.toContain(PAS);
    // Plusieurs parties pour une étiquette : la consigne dit ce qui reste.
    await expect.poll(() => geste(page)).toBe("Prends « Critère », puis touche « L'étudiant·e résume l'œuvre avec… ». Il en reste 2 dans cette section.");

    // La suite de l'ordre, jusqu'au bout de la première section.
    const types = ['titre', 'section'];
    for (let k = 0; k < 60; k++) {
        const g = await faireLeGeste(page);
        if (!g) break;
        if (types[types.length - 1] !== g.type) types.push(g.type);
    }
    expect(types).toEqual(['titre', 'section', 'critere', 'souscritere', 'niveau', 'descripteur', 'points', 'total']);

    // (3) « La première section est faite » : les mots validés, la suite offerte sur la page, plus rien de grisé.
    expect(await page.evaluate(() => window.materielDissection.aide().sorte)).toBe('sectionFaite');
    await expect.poll(() => texteDeLaCarte(page)).toContain('La première section est faite');
    const carte = await texteDeLaCarte(page);
    expect(carte).toContain("L'application ne devine rien : sur ta propre grille, chaque partie recevra son étiquette de ta main.");
    expect(carte).toContain("Continue avec la seconde section, si tu veux t'exercer encore");
    expect(carte).toContain("Ou touche « Voir la suite de l'exemple » : elle est déjà préparée");
    expect(carte).not.toContain("L'exemple est étiqueté");
    await expect(bulle(page).locator('.parcours-bulle-geste')).toHaveCount(0);
    await expect(boutonSuite(page)).toBeVisible();
    await expect(boutonSuite(page)).toHaveText('Voir la suite de l’exemple');
    expect(await grisees(page)).toEqual([]);
    expect(await page.evaluate(() => window.materielDissection.comprise().sansEtiquette)).toBeGreaterThan(0);

    // Une étiquette retirée dans la première section : l'ordre reprend, la suite n'est plus offerte.
    await page.evaluate(() => {
        const e = window.materielDissection.etatCourant();
        const id = Object.keys(e.liens).find((k) => e.liens[k] === 'total');
        if (e.actif !== 'total') window.materielDissection.choisir('total');
        const m = document.querySelector('#dissection-contenu .dissection-morceau[data-id="' + id + '"]');
        m.scrollIntoView({ block: 'center' });
        const r = m.getBoundingClientRect();
        const o = { bubbles: true, cancelable: true, pointerId: 3, pointerType: 'mouse', isPrimary: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
        m.dispatchEvent(new PointerEvent('pointerdown', o));
        m.dispatchEvent(new PointerEvent('pointerup', o));
    });
    await expect(boutonSuite(page)).toBeHidden();
    await expect.poll(() => geste(page)).toBe("Prends « Total », puis touche « TOTAL : / 30 ».");
    expect((await faireLeGeste(page)).type).toBe('total');
    await expect(boutonSuite(page)).toBeVisible();

    // « Voir la suite de l'exemple » : tout est étiqueté, d'après le travail préparé d'avance.
    await boutonSuite(page).click();
    expect(await page.evaluate(() => { const e = window.materielDissection.etatCourant(); return Object.keys(e.liens).length === e.morceaux.ordre.length; })).toBe(true);
    expect(await page.evaluate(() => { const e = window.materielDissection.etatCourant(); const v = window.materielDissectionLecture.exempleLiens(e.doc); return Object.keys(v).filter((k) => e.liens[k] !== v[k]); })).toEqual([]);
    await expect(boutonSuite(page)).toBeHidden();
    await expect.poll(() => geste(page)).toBe("L'exemple est étiqueté : touche « Quitter l'exemple ».");
    expect(await texteDeLaCarte(page)).not.toContain('La première section est faite');

    // (5) Rien ne s'est écrit pendant l'exemple ; « Quitter l'exemple » ramène à l'accueil.
    expect(await toutLeStock(page)).toBe(avant);
    await page.locator('#materiel-dissection [data-action="materielDissection.collerAutre"]').click();
    await expect(page.locator('#materiel-accueil')).toBeVisible();
    expect(await toutLeStock(page)).toBe(avant);
});

test('sur la grille de la personne : aucun ordre imposé, les trois pas se replient au premier geste', async ({ page }) => {
    test.setTimeout(120000);
    await ouvrirLaCarteDeLaPage(page, 1180, 820);
    // La même grille fictive, collée comme la sienne (pas l'exemple).
    await page.evaluate(() => window.materielDissection.ouvrir(window.materielDissectionLecture.exempleDoc()));
    await expect(page.locator('#materiel-dissection')).toBeVisible();
    await expect.poll(() => texteDeLaCarte(page)).toContain(PAS);
    await expect(boutonComment(page)).toHaveCount(0);
    // L'aide suit le premier manque, comme avant : jamais l'ordre de l'exercice.
    expect(await page.evaluate(() => window.materielDissection.aide().sorte)).toBe('nom');
    await expect.poll(() => geste(page)).toBe("Ta grille n'a pas encore de nom : prends « Titre », puis touche son nom dans ta grille.");

    await page.evaluate(() => window.materielDissection.choisir('critere'));
    await expect(boutonComment(page)).toHaveCount(1);
    await expect.poll(() => texteDeLaCarte(page)).not.toContain(PAS);
    expect(await grisees(page)).toEqual([]);
    await expect(boutonSuite(page)).toBeHidden();
    await boutonComment(page).click();
    await expect.poll(() => texteDeLaCarte(page)).toContain(PAS);
    await deuxSondes(page);
    await expect(boutonComment(page)).toHaveCount(1);
    // « Voir la suite de l'exemple » ne pose rien hors de l'exercice.
    await page.evaluate(() => window.materielDissection.voirLaSuite());
    expect(await page.evaluate(() => Object.keys(window.materielDissection.etatCourant().liens).length)).toBe(0);
});

test('une reprise déjà étiquetée ne relit pas les trois pas', async ({ page }) => {
    test.setTimeout(120000);
    await ouvrirLaCarteDeLaPage(page, 1180, 820);
    await page.evaluate(() => {
        const L = window.materielDissectionLecture, doc = L.exempleDoc();
        window.materielDissection.ouvrir(doc, null, { liens: { [doc.rows[0][0].lines[0].id]: 'titre' }, coupes: [], rattachements: {}, nomSaisi: null, compte: 'points', valeurs: {} });
    });
    await expect(page.locator('#materiel-dissection')).toBeVisible();
    await expect(boutonComment(page)).toHaveCount(1);
    expect(await texteDeLaCarte(page)).not.toContain(PAS);
});
