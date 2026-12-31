import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// =======================================================================
// « TES OUTILS », À COMPOSER SOI-MÊME — 27 DÉCEMBRE 2026 (visé pour la 1.307)
// =======================================================================
// plans de travail/CONSIGNE-2026-12-27-tes-outils-a-composer.md. Les fonctions pures ont leur banc Vitest
// (unit/accueil-outils-2026-12-27.test.js) ; ce banc juge les gestes dans la page :
//   · au repos : les huit cartes de départ sous le nom de leur onglet, chacune mène à son écran ;
//   · le réglage par la petite icône : retirer, annuler, garder une récente, ajouter depuis la banque, « Terminé » ;
//   · glisser à la souris et au doigt ; `pointercancel` remet l'ordre ; un balayage rapide ne prend aucune carte ;
//   · au clavier : flèches, Suppr, Échap, le focus et l'annonce ;
//   · ce qui est rangé : au rechargement, dans le codex exporté puis rouvert, dans la démo ;
//   · une carte devient récente après cinq secondes affichée.
// Le temps (appui long de 170 et 480 ms, clic muet après un lâcher, cinq secondes d'une récente) est celui de l'horloge
// de Playwright, avancée à la main : aucune pause.
// Le doigt est simulé par des `PointerEvent` de type « touch », que WebKit et Chromium reçoivent pareil. Le défilement
// natif sous le doigt, lui, ne se juge que sur l'iPad (porte de Grégoire).
// Captures : CAPTURES_TES_OUTILS=<dossier>.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const DOSSIER_CAPTURES = process.env.CAPTURES_TES_OUTILS || '';

const DEPART = ['conception-carte', 'calendrier-trimestre', 'conception-pratiques-notation', 'evaluations-importer',
    'evaluations-annoter', 'suivi-groupe', 'suivi-profil', 'evaluations-tableau'];
const NOMS_DE_DEPART = ['Alignement', 'Trimestre', 'Pratiques', 'Préparer', 'Annoter', 'Groupe', 'Profils', 'Tableau de notation'];

async function ouvrirAccueilVide(page, largeur = 1180, { hauteur = 900, clair = false } = {}) {
    page.on('dialog', (d) => d.accept().catch(() => {}));
    await page.setViewportSize({ width: largeur, height: hauteur });
    await page.emulateMedia({ reducedMotion: 'reduce' });   // sans tremblement : une carte qui tremble n'est jamais « stable » pour un clic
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
    await page.clock.install();
    await versLAccueil(page, clair);
}

/** Le temps passe, sans pause : l'horloge de la page avance. */
const passer = (page, ms) => page.clock.fastForward(ms);

const versLAccueil = (page, clair = false) => page.evaluate((c) => {
    document.body.classList.toggle('mode-clair', c);
    window.afficherSection('accueil');
    window.afficherAccueil();
    document.getElementById('auj-to').scrollIntoView({ block: 'center' });
}, clair);

/** Les cases dans l'ordre AFFICHÉ (`order`), une récente précédée d'une étoile. */
const ordre = (page) => page.evaluate(() => [...document.querySelectorAll('#auj-to .auj-to-case')]
    .sort((a, b) => a.style.order - b.style.order)
    .map((n) => (n.classList.contains('auj-to-case--recente') ? '*' : '') + n.dataset.id));
const range = (page) => page.evaluate(() => db.getSync('outilsAccueil', null));
const enReglage = (page) => page.evaluate(() => document.getElementById('auj-to').classList.contains('auj-to--reglage'));
const centre = async (page, selecteur) => {
    const b = await page.locator(selecteur).boundingBox();
    return [b.x + b.width / 2, b.y + b.height / 2];
};

/**
 * Le centre, une fois la page posée : après un défilement, l'en-tête se resserre et tout remonte de 32 px un instant
 * plus tard. Sous WebKit chargé, l'appui tombait à côté de la carte (mesuré à l'assemblage de la 1.307.0, 27 déc. 2026).
 */
const centreStable = async (page, selecteur) => {
    let avant = null, suite = 0;
    await expect.poll(async () => {
        const c = await centre(page, selecteur);
        suite = avant && avant[0] === c[0] && avant[1] === c[1] ? suite + 1 : 0;
        avant = c;
        return suite;
    }, { intervals: [120] }).toBeGreaterThanOrEqual(4);
    return avant;
};

/** Un `PointerEvent` de doigt, envoyé à l'élément sous le point (comme le ferait le navigateur). */
const doigt = (page, type, x, y) => page.evaluate(([t, px, py]) => {
    const cible = document.elementFromPoint(px, py) || document.body;
    cible.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0, clientX: px, clientY: py }));
}, [type, x, y]);

async function glisserAuDoigt(page, de, vers, { appui = 260, pas = 8 } = {}) {
    await doigt(page, 'pointerdown', de[0], de[1]);
    await passer(page, appui);
    for (let i = 1; i <= pas; i++) {
        await doigt(page, 'pointermove', de[0] + (vers[0] - de[0]) * i / pas, de[1] + (vers[1] - de[1]) * i / pas);
    }
}

async function capturer(page, nom) {
    if (!DOSSIER_CAPTURES) return;
    await page.locator('#auj-to').screenshot({ path: path.join(DOSSIER_CAPTURES, nom + '.png') });
}

test('au repos : les huit cartes de départ, sous le nom de leur onglet ; quatre colonnes dès 820 px, deux en dessous', async ({ page }) => {
    await ouvrirAccueilVide(page, 1180);
    const lire = () => page.evaluate(() => {
        const cartes = [...document.querySelectorAll('#auj-to .auj-to-case')];
        const engrenage = document.querySelector('#auj-to [data-to="reglage"]');
        return {
            noms: cartes.map((c) => c.querySelector('.auj-to-nom').textContent.trim()),
            descriptions: cartes.map((c) => c.querySelector('.auj-to-desc').textContent.trim().length > 5),
            boutonsDedans: document.querySelectorAll('#auj-to .auj-to-carte button').length,
            colonnes: new Set(cartes.map((c) => Math.round(c.getBoundingClientRect().left))).size,
            icones: [...new Set(cartes.map((c) => getComputedStyle(c.querySelector('.accueil-icone-mask')).backgroundColor))],
            masques: cartes.every((c) => getComputedStyle(c.querySelector('.accueil-icone-mask')).maskImage.indexOf('data:image/svg+xml') !== -1),
            engrenage: [engrenage.title, engrenage.getAttribute('aria-label'), Math.round(engrenage.getBoundingClientRect().width), Math.round(engrenage.getBoundingClientRect().height)],
            banque: getComputedStyle(document.querySelector('#auj-to .auj-to-banque')).display,
            pastilles: [...document.querySelectorAll('#auj-to .auj-to-pastille')].filter((p) => getComputedStyle(p).display !== 'none').length,
            anciennes: document.querySelectorAll('#section-accueil .auj-outil').length
        };
    });
    const l = await lire();
    expect(await ordre(page)).toEqual(DEPART);
    expect(l.noms).toEqual(NOMS_DE_DEPART);
    expect(l.descriptions.every(Boolean)).toBe(true);
    expect(l.boutonsDedans, 'toute la carte est le bouton').toBe(0);
    expect(l.colonnes).toBe(4);
    expect(l.icones, 'une seule couleur d\'icône').toHaveLength(1);
    expect(l.masques, 'chaque dessin a son masque').toBe(true);
    expect(l.engrenage).toEqual(['Personnaliser', 'Personnaliser', 44, 44]);
    expect(l.banque).toBe('none');
    expect(l.pastilles).toBe(0);
    expect(l.anciennes, 'les huit outils d\'avant sont partis').toBe(0);
    expect(await range(page), 'rien n\'est écrit tant qu\'on ne change rien').toBeNull();
    await capturer(page, 'repos-1180-sombre');
    await page.setViewportSize({ width: 820, height: 1180 });
    expect((await lire()).colonnes).toBe(4);
    await capturer(page, 'repos-820-sombre');
    await page.setViewportSize({ width: 800, height: 1100 });
    expect((await lire()).colonnes).toBe(2);
});

test('chaque carte de départ mène à l\'écran de son onglet ; « Pratiques » n\'ouvre plus l\'assistant', async ({ page }) => {
    test.setTimeout(90000);
    await ouvrirAccueilVide(page, 1180);
    for (const id of DEPART) {
        await versLAccueil(page);
        await page.locator(`#auj-to .auj-to-case[data-id="${id}"] .auj-to-carte`).click();
        await page.waitForFunction((sous) => {
            const el = document.getElementById(sous);
            return el && el.classList.contains('active');
        }, id, { timeout: 5000 });
        expect(await page.evaluate(() => document.getElementById('section-accueil').classList.contains('active')), id).toBe(false);
    }
    await versLAccueil(page);
    await page.locator('#auj-to .auj-to-case[data-id="conception-pratiques-notation"] .auj-to-carte').click();
    await page.waitForFunction(() => document.getElementById('conception-pratiques-notation').classList.contains('active'), null, { timeout: 5000 });
    await passer(page, 1000);
    expect(await page.locator('.modal-overlay.actif').count(), 'un raccourci n\'ouvre aucune fenêtre').toBe(0);
});

test('le réglage : retirer, annuler, garder une récente, ajouter depuis la banque, cartes de départ, « Terminé »', async ({ page }) => {
    await ouvrirAccueilVide(page, 1180);
    await page.evaluate(() => { localStorage.setItem('laboCodex.outilsRecents', JSON.stringify(['suivi-interventions', 'suivi-groupe', 'labo-bilan'])); });
    await versLAccueil(page);
    expect(await ordre(page), 'deux récentes en tête ; « Groupe », déjà choisie, n\'y paraît pas').toEqual(['*suivi-interventions', '*labo-bilan', ...DEPART]);
    await capturer(page, 'repos-recentes-1180-sombre');

    await page.locator('#auj-to [data-to="reglage"]').click();
    expect(await enReglage(page)).toBe(true);
    await expect(page.locator('#auj-to .auj-to-banque')).toBeVisible();
    await expect(page.locator('#auj-to [data-to="reglage"]')).toHaveText('Terminé');
    await expect(page.locator('#auj-to [data-to="annuler"]')).toBeDisabled();
    await capturer(page, 'reglage-1180-sombre');

    // En réglage, toucher une carte ne mène nulle part.
    await page.locator('#auj-to .auj-to-case[data-id="suivi-profil"] .auj-to-carte').click();
    expect(await page.evaluate(() => document.getElementById('section-accueil').classList.contains('active'))).toBe(true);

    await page.locator('#auj-to .auj-to-case[data-cle="c:suivi-groupe"] [data-to="retirer"]').click();
    const sansGroupe = DEPART.filter((id) => id !== 'suivi-groupe');
    expect(await ordre(page), '« Groupe » retirée redevient une récente').toEqual(['*suivi-interventions', '*suivi-groupe', ...sansGroupe]);
    await expect(page.locator('#auj-to .auj-to-avis')).toHaveText('Groupe : raccourci retiré');
    expect((await range(page)).cartes, 'écrit après chaque geste').toEqual(sansGroupe);

    await page.locator('#auj-to [data-to="annuler"]').click();
    expect(await ordre(page)).toEqual(['*suivi-interventions', '*labo-bilan', ...DEPART]);
    expect((await range(page)).cartes).toEqual(DEPART);

    await page.locator('#auj-to .auj-to-case[data-cle="r:suivi-interventions"] [data-to="garder"]').click();
    expect(await ordre(page), 'gardée : à la fin des choisies').toEqual(['*labo-bilan', ...DEPART, 'suivi-interventions']);
    await expect(page.locator('#auj-to .auj-to-avis')).toHaveText('Interventions : raccourci ajouté');

    const puce = page.locator('#auj-to .auj-to-puce[data-id="suivi-saisie"]');
    await expect(puce).toHaveAttribute('aria-disabled', 'false');
    await puce.click();
    await expect(puce).toHaveAttribute('aria-disabled', 'true');
    await expect(puce.locator('.auj-to-puce-etat')).toHaveText('Déjà là');
    await puce.click({ force: true });   // une seconde fois : rien (Playwright tient `aria-disabled` pour un refus de clic)
    expect((await range(page)).cartes).toEqual([...DEPART, 'suivi-interventions', 'suivi-saisie']);

    await page.locator('#auj-to [data-to="depart"]').click();
    expect((await range(page))).toEqual({ version: 1, cartes: DEPART });
    await page.locator('#auj-to [data-to="annuler"]').click();   // « Raccourcis de départ » s'annule aussi
    expect((await range(page)).cartes).toEqual([...DEPART, 'suivi-interventions', 'suivi-saisie']);

    await page.locator('#auj-to [data-to="reglage"]').click();
    expect(await enReglage(page)).toBe(false);
    await expect(page.locator('#auj-to .auj-to-banque')).toBeHidden();
    await expect(page.locator('#auj-to [data-to="reglage"]')).toHaveAttribute('aria-label', 'Personnaliser');

    // Au rechargement, le choix est là.
    await page.reload();
    await attendreApplication(page);
    await versLAccueil(page);
    expect(await ordre(page)).toEqual(['*labo-bilan', ...DEPART, 'suivi-interventions', 'suivi-saisie']);
});

test('tout retirer : la phrase du vide, au repos et en réglage', async ({ page }) => {
    await ouvrirAccueilVide(page, 1180);
    await page.evaluate(() => { db.setSync('outilsAccueil', { version: 1, cartes: ['suivi-saisie'] }); });
    await versLAccueil(page);
    await page.locator('#auj-to [data-to="reglage"]').click();
    await page.locator('#auj-to .auj-to-case[data-id="suivi-saisie"] [data-to="retirer"]').click();
    await expect(page.locator('#auj-to .auj-to-vide')).toHaveText('Aucun raccourci choisi. Ajoutes-en un depuis la liste, plus bas.');
    await page.locator('#auj-to [data-to="reglage"]').click();
    await expect(page.locator('#auj-to .auj-to-vide')).toHaveText('Aucun raccourci choisi. Touche l’icône de réglage pour en ajouter.');
    expect(await range(page)).toEqual({ version: 1, cartes: [] });
});

test('à la souris : glisser une carte d\'un trait ; le clic qui suit ne compte pas ; depuis la banque aussi', async ({ page }) => {
    await ouvrirAccueilVide(page, 1180);
    await page.locator('#auj-to [data-to="reglage"]').click();
    const de = await centre(page, '#auj-to .auj-to-case[data-id="evaluations-annoter"] .auj-to-carte');
    const vers = await centre(page, '#auj-to .auj-to-case[data-id="conception-carte"] .auj-to-carte');
    await page.mouse.move(de[0], de[1]);
    await page.mouse.down();
    await page.mouse.move(de[0] - 20, de[1] - 10, { steps: 3 });
    await expect(page.locator('.auj-to-fantome')).toHaveCount(1);
    // Pendant le glissement, les cartes changent de place par `order`, jamais dans le DOM.
    const domAvant = await page.evaluate(() => [...document.querySelectorAll('#auj-to .auj-to-case')].map((n) => n.dataset.id));
    await page.mouse.move(vers[0], vers[1], { steps: 8 });
    expect(await page.evaluate(() => [...document.querySelectorAll('#auj-to .auj-to-case')].map((n) => n.dataset.id)), 'le DOM ne bouge pas sous le doigt').toEqual(domAvant);
    const attendu = ['evaluations-annoter', ...DEPART.filter((id) => id !== 'evaluations-annoter')];
    expect(await ordre(page)).toEqual(attendu);
    expect(await range(page), 'rien n\'est rangé avant le lâcher').toBeNull();
    await page.mouse.up();
    await expect(page.locator('.auj-to-fantome')).toHaveCount(0);
    expect((await range(page)).cartes).toEqual(attendu);
    expect(await page.evaluate(() => [...document.querySelectorAll('#auj-to .auj-to-case')].map((n) => n.dataset.id)), 'au lâcher, le DOM suit').toEqual(attendu);

    // Depuis la banque : la carte se pose où on la lâche. (Une carte de « Cadre », la grille encore à l'écran.)
    await page.locator('#auj-to .auj-to-puce[data-id="calendrier-vue"]').evaluate((n) => n.scrollIntoView({ block: 'end' }));
    const puce = await centreStable(page, '#auj-to .auj-to-puce[data-id="calendrier-vue"]');
    const cible = await centre(page, '#auj-to .auj-to-case[data-id="calendrier-trimestre"] .auj-to-carte');
    expect(cible[1], 'témoin : la carte visée est à l\'écran').toBeGreaterThan(90);
    await page.mouse.move(puce[0], puce[1]);
    await page.mouse.down();
    await page.mouse.move(puce[0], puce[1] - 12, { steps: 3 });
    await page.mouse.move(cible[0], cible[1], { steps: 10 });
    await page.mouse.up();
    const avecCalendrier = (await range(page)).cartes;
    expect(avecCalendrier).toHaveLength(9);
    expect(avecCalendrier.indexOf('calendrier-vue'), 'posée près de « Trimestre », pas à la fin').toBeLessThan(4);
    await passer(page, 400);   // le clic qui suit un lâcher ne compte pas pendant 350 ms
    await page.locator('#auj-to [data-to="annuler"]').click();
    expect((await range(page)).cartes, '« Annuler » défait le glissement').toEqual(attendu);
});

test('au doigt : appui long, glisser, `pointercancel` remet l\'ordre, un balayage rapide ne prend rien', async ({ page }) => {
    await ouvrirAccueilVide(page, 1180);
    const annoter = '#auj-to .auj-to-case[data-id="evaluations-annoter"] .auj-to-carte';
    const tete = '#auj-to .auj-to-case[data-id="conception-carte"] .auj-to-carte';

    // Un balayage rapide (le doigt part avant l'appui long) : la page défilerait ; aucune carte n'est prise.
    let de = await centre(page, annoter);
    await doigt(page, 'pointerdown', de[0], de[1]);
    for (let i = 1; i <= 5; i++) await doigt(page, 'pointermove', de[0], de[1] - i * 20);
    await passer(page, 600);
    await doigt(page, 'pointerup', de[0], de[1] - 100);
    expect(await enReglage(page)).toBe(false);
    await expect(page.locator('.auj-to-fantome')).toHaveCount(0);

    // Appui long hors réglage (480 ms) : on entre en réglage, la carte est tenue, l'écran ne s'ouvre pas.
    await doigt(page, 'pointerdown', de[0], de[1]);
    await passer(page, 300);
    expect(await enReglage(page), 'pas encore : 480 ms').toBe(false);
    await passer(page, 260);
    expect(await enReglage(page)).toBe(true);
    await expect(page.locator('.auj-to-fantome')).toHaveCount(1);
    await doigt(page, 'pointerup', de[0], de[1]);
    await page.locator(annoter).click();   // le clic qui suit le lâcher
    expect(await page.evaluate(() => document.getElementById('section-accueil').classList.contains('active'))).toBe(true);
    expect(await range(page), 'tenir sans bouger ne change rien').toBeNull();

    // En réglage (170 ms) : glisser en tête, puis le navigateur reprend le geste : l'ordre d'avant revient.
    de = await centre(page, annoter);
    let vers = await centre(page, tete);
    await glisserAuDoigt(page, de, vers);
    expect((await ordre(page))[0]).toBe('evaluations-annoter');
    await doigt(page, 'pointercancel', vers[0], vers[1]);
    expect(await ordre(page)).toEqual(DEPART);
    expect(await range(page)).toBeNull();
    await expect(page.locator('.auj-to-fantome')).toHaveCount(0);

    // Le même geste, mené au bout.
    de = await centre(page, annoter);
    vers = await centre(page, tete);
    await glisserAuDoigt(page, de, vers);
    await doigt(page, 'pointerup', vers[0], vers[1]);
    expect((await range(page)).cartes).toEqual(['evaluations-annoter', ...DEPART.filter((id) => id !== 'evaluations-annoter')]);

    // Une récente ne se glisse pas : en réglage, l'appui ne la prend pas.
    await page.evaluate(() => { localStorage.setItem('laboCodex.outilsRecents', JSON.stringify(['labo-bilan'])); window.afficherAccueil(); });
    expect(await enReglage(page), 'le redessin de l\'accueil ne fait pas sortir du réglage').toBe(true);
    const recente = await centre(page, '#auj-to .auj-to-case--recente .auj-to-carte');
    await doigt(page, 'pointerdown', recente[0], recente[1]);
    await passer(page, 300);
    await expect(page.locator('.auj-to-fantome')).toHaveCount(0);
    await doigt(page, 'pointerup', recente[0], recente[1]);
});

test('au doigt, depuis la banque : la page défile au bord, la carte se pose dans la grille ; le redessin attend le lâcher', async ({ page }) => {
    await ouvrirAccueilVide(page, 1180, { hauteur: 700 });
    await page.locator('#auj-to [data-to="reglage"]').click();
    await page.locator('#auj-to .auj-to-puce[data-id="labo-etudes"]').scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, 200));
    const avant = await page.evaluate(() => window.scrollY);
    const puce = await centreStable(page, '#auj-to .auj-to-puce[data-id="labo-etudes"]');
    await glisserAuDoigt(page, puce, [puce[0], 30]);
    // Tenu au bord du haut : la page remonte, image après image.
    await page.waitForFunction((y) => window.scrollY < y - 100, avant, { timeout: 5000 });

    // L'accueil veut se redessiner pendant que la carte est tenue : il attend.
    await page.evaluate(() => { window.__grille = document.querySelector('#auj-to .auj-to-grille'); window.afficherAccueil(); });
    expect(await page.evaluate(() => window.__grille === document.querySelector('#auj-to .auj-to-grille')), 'la grille tenue n\'est pas remplacée').toBe(true);

    await page.locator('#auj-to .auj-to-grille').evaluate((g) => g.scrollIntoView({ block: 'center' }));
    const cible = await centre(page, '#auj-to .auj-to-case[data-id="suivi-profil"] .auj-to-carte');
    await doigt(page, 'pointermove', cible[0], cible[1]);
    await doigt(page, 'pointerup', cible[0], cible[1]);
    const cartes = (await range(page)).cartes;
    expect(cartes).toContain('labo-etudes');
    expect(cartes).toHaveLength(9);
    expect(await page.evaluate(() => window.__grille === document.querySelector('#auj-to .auj-to-grille')), 'au lâcher, le redessin remis se fait').toBe(false);
    expect(await enReglage(page)).toBe(true);
    await expect(page.locator('#auj-to .auj-to-puce[data-id="labo-etudes"]')).toHaveAttribute('aria-disabled', 'true');
});

test('au clavier : flèches pour déplacer, Suppr pour retirer, Échap pour sortir ; le focus suit, chaque geste est annoncé', async ({ page, browserName }) => {
    await ouvrirAccueilVide(page, 1180);
    await page.locator('#auj-to [data-to="reglage"]').focus();
    await page.keyboard.press('Enter');
    expect(await enReglage(page)).toBe(true);
    const focus = () => page.evaluate(() => {
        const a = document.activeElement;
        const c = a && a.closest('.auj-to-case');
        return c ? c.dataset.id + (a.classList.contains('auj-to-carte') ? '' : ' (pastille)') : (a && a.getAttribute('data-to')) || (a && a.tagName);
    });
    expect(await focus(), 'le focus reste sur le bouton, devenu « Terminé »').toBe('reglage');
    expect(await page.locator('#auj-to .auj-to-avis').getAttribute('role')).toBe('status');

    await page.locator('#auj-to .auj-to-case[data-id="calendrier-trimestre"] .auj-to-carte').focus();
    await page.keyboard.press('ArrowRight');
    expect((await ordre(page)).slice(0, 3)).toEqual(['conception-carte', 'conception-pratiques-notation', 'calendrier-trimestre']);
    expect(await focus(), 'le focus reste sur la carte déplacée').toBe('calendrier-trimestre');
    await expect(page.locator('#auj-to .auj-to-avis')).toHaveText('Trimestre : position 3 sur 8');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    expect((await ordre(page))[0]).toBe('calendrier-trimestre');
    await page.keyboard.press('ArrowLeft');   // au bout : rien
    expect((await ordre(page))[0]).toBe('calendrier-trimestre');
    expect(await focus()).toBe('calendrier-trimestre');

    await page.keyboard.press('Delete');
    expect(await ordre(page)).toEqual(DEPART.filter((id) => id !== 'calendrier-trimestre'));
    await expect(page.locator('#auj-to .auj-to-avis')).toHaveText('Trimestre : raccourci retiré');
    expect(await focus(), 'après un retrait, le focus va à la suivante').toBe('conception-carte');

    // La pastille « − » se prend au clavier. WebKit, comme Safari par défaut, ne tabule entre les boutons
    // qu'avec Option (même geste que bareme-3-evaluer) ; `Delete` sur la carte fait la même chose sans tabuler.
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
    expect(await focus()).toBe('conception-carte (pastille)');

    await page.keyboard.press('Escape');
    expect(await enReglage(page)).toBe(false);
    expect((await range(page)).cartes).toEqual(DEPART.filter((id) => id !== 'calendrier-trimestre'));
});

test('quitter l\'accueil sort du réglage', async ({ page }) => {
    await ouvrirAccueilVide(page, 1180);
    await page.locator('#auj-to [data-to="reglage"]').click();
    expect(await enReglage(page)).toBe(true);
    await page.evaluate(() => window.afficherSection('suivi'));
    await page.waitForFunction(() => !document.getElementById('auj-to').classList.contains('auj-to--reglage'), null, { timeout: 3000 });
    await versLAccueil(page);
    expect(await enReglage(page)).toBe(false);
    await expect(page.locator('#auj-to [data-to="reglage"]')).toHaveAttribute('title', 'Personnaliser');
});

test('une carte devient récente après cinq secondes affichée ; un passage plus court ne compte pas', async ({ page }) => {
    test.setTimeout(60000);
    await ouvrirAccueilVide(page, 1180);
    // Conception s'ouvre sur « Mon matériel » : on n'y reste pas.
    await page.evaluate(() => window.afficherSection('conception'));
    await passer(page, 800);
    await page.evaluate(() => { window.afficherSection('suivi'); });
    await passer(page, 300);
    await page.evaluate(() => { window.afficherSousSection('suivi-saisie'); });
    await passer(page, 5600);
    await versLAccueil(page);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('laboCodex.outilsRecents')))).toEqual(['suivi-saisie']);
    expect(await ordre(page)).toEqual(['*suivi-saisie', ...DEPART]);
    await expect(page.locator('#auj-to .auj-to-case--recente .auj-to-recent')).toHaveText('Récent');
    expect(await range(page), 'les récentes ne touchent pas au codex').toBeNull();
});

test('la démo montre les mêmes cartes, n\'inscrit aucune récente, et les rend intactes à la sortie', async ({ page }) => {
    test.setTimeout(120000);
    await ouvrirAccueilVide(page, 1180);
    const choix = ['suivi-saisie', 'evaluations-annoter', 'animation-tableau-blanc'];   // ↻ 27 déc. 2026 : la page Labo › Animation n'existe plus ; le tableau blanc a son écran
    await page.evaluate((c) => { db.setSync('outilsAccueil', { version: 1, cartes: c }); }, choix);
    await page.evaluate(() => window.activerModeDemo());
    await page.waitForFunction(() => window.estEnModeDemo() && window.dbReady === true && window.demarrageTermine === true, null, { timeout: 30000 });
    await versLAccueil(page);
    expect(await ordre(page)).toEqual(choix);
    await page.evaluate(() => { window.afficherSection('suivi'); });
    await passer(page, 300);
    await page.evaluate(() => { window.afficherSousSection('suivi-profil'); });
    await passer(page, 5600);
    expect(await page.evaluate(() => localStorage.getItem('laboCodex.outilsRecents'))).toBeNull();
    await versLAccueil(page);
    await page.locator('#auj-to [data-to="reglage"]').click();
    await page.locator('#auj-to .auj-to-case[data-id="animation-tableau-blanc"] [data-to="retirer"]').click();
    await page.locator('#auj-to [data-to="reglage"]').click();
    expect((await range(page)).cartes, 'rangées au même endroit').toEqual(choix.slice(0, 2));
    await page.evaluate(() => window.desactiverModeDemo());
    await page.waitForFunction(() => !window.estEnModeDemo(), null, { timeout: 30000 });
    expect((await range(page)).cartes, 'la sortie de la démo ne les touche pas').toEqual(choix.slice(0, 2));
});

test('le choix des cartes voyage dans le codex : exporté, puis rouvert dans un espace neuf', async ({ page, browser }) => {
    test.setTimeout(120000);
    await ouvrirAccueilVide(page, 1180);
    const choix = ['labo-bilan', 'suivi-saisie', 'conception-carte'];
    const b64 = await page.evaluate(async (c) => {
        db.setSync('outilsAccueil', { version: 1, cartes: c });
        localStorage.setItem('laboCodex.outilsRecents', JSON.stringify(['suivi-liste']));
        await db.flush();
        window.SecuriteExportPreview.previewZipEtConfirmer = async () => true;
        const rendu = await Codex.generer({ nom: 'Codex du banc des outils' });
        const o = new Uint8Array(await rendu.blob.arrayBuffer());
        let binaire = '';
        for (let i = 0; i < o.length; i += 0x8000) binaire += String.fromCharCode.apply(null, o.subarray(i, i + 0x8000));
        return btoa(binaire);
    }, choix);

    const contexte = await browser.newContext();
    const autre = await contexte.newPage();
    autre.on('dialog', (d) => d.accept().catch(() => {}));
    await autre.emulateMedia({ reducedMotion: 'reduce' });
    await autre.goto(indexHtml);
    await attendreApplication(autre);
    expect(await range(autre), 'témoin : l\'espace neuf n\'a aucun choix').toBeNull();
    const lu = await autre.evaluate(async (texte) => {
        const octets = Uint8Array.from(atob(texte), (ch) => ch.charCodeAt(0));
        const zip = await JSZip.loadAsync(octets);
        const fichier = Object.keys(zip.files).find((n) => /\.json$/.test(n) && !/manifest/i.test(n));
        const donnees = JSON.parse(await zip.file(fichier).async('string'));
        window.__charge = Codex.charger(new File([octets], 'codex-du-banc-des-outils.zip', { type: 'application/zip' }));
        return { dansLeFichier: donnees.outilsAccueil, recentsDansLeFichier: JSON.stringify(donnees).indexOf('outilsRecents') !== -1 };
    }, b64);
    expect(lu.dansLeFichier, 'le codex porte le choix').toEqual({ version: 1, cartes: choix });
    expect(lu.recentsDansLeFichier, 'les récentes restent sur l\'appareil').toBe(false);
    await autre.waitForFunction(() => { const v = db.getSync('outilsAccueil', null); return !!v && Array.isArray(v.cartes); }, null, { timeout: 30000 });
    expect(await range(autre)).toEqual({ version: 1, cartes: choix });
    await contexte.close();
});

test('captures : clair et sombre, 1180 et 820, au repos et en réglage', async ({ page }) => {
    test.skip(!DOSSIER_CAPTURES, 'CAPTURES_TES_OUTILS=<dossier> pour les produire');
    test.setTimeout(120000);
    for (const [largeur, hauteur] of [[1180, 820], [820, 1180]]) {
        for (const clair of [false, true]) {
            await ouvrirAccueilVide(page, largeur, { hauteur, clair });
            await page.evaluate(() => { localStorage.setItem('laboCodex.outilsRecents', JSON.stringify(['suivi-interventions', 'labo-bilan'])); });
            await versLAccueil(page, clair);
            const suffixe = `${largeur}-${clair ? 'clair' : 'sombre'}`;
            await capturer(page, `repos-${suffixe}`);
            await page.locator('#auj-to [data-to="reglage"]').click();
            await capturer(page, `reglage-${suffixe}`);
        }
    }
});

// 31 déc. 2026 (Grégoire) : « raccourci » et non « carte » ; démarches et raccourcis au même rang, les onglets dessous.
test('la personnalisation : démarches et raccourcis au même rang, les onglets en sous-groupes, sans le mot « carte »', async ({ page }) => {
    await ouvrirAccueilVide(page, 1180);
    await expect(page.locator('#auj-to-titre')).toHaveText('Tes raccourcis');
    await page.locator('#auj-to [data-to="reglage"]').click();
    await expect(page.locator('#auj-to [data-to="depart"]')).toHaveText('Raccourcis de départ');
    const titres = await page.locator('#auj-to .auj-to-banque :is(h3, h4, h5)').evaluateAll((t) => t.map((h) => `${h.tagName} ${h.textContent}`));
    expect(titres).toEqual(['H3 Personnaliser ton accueil', 'H4 Démarches (accomplir une tâche, étape par étape)', 'H4 Raccourcis (ouvrir directement un outil)',
        'H5 Cadre', 'H5 Conception', 'H5 Animation', 'H5 Évaluation', 'H5 Suivi', 'H5 Labo']);
    const taille = (s) => page.locator(`#auj-to .auj-to-banque ${s}`).first().evaluate((h) => parseFloat(getComputedStyle(h).fontSize));
    expect(await taille('h3')).toBeGreaterThan(await taille('h4'));
    expect(await taille('h4')).toBeGreaterThan(await taille('h5'));
    for (const aide of await page.locator('#auj-to .auj-to-banque-aide').allTextContents()) expect(aide).not.toMatch(/cartes?\b/);
});
