// =======================================================================
// L'ENTRÉE DANS LA DÉMO EN UNE BULLE — 30 NOVEMBRE 2026
// =======================================================================
// Mandat du 30 nov. 2026 (Cowork), partie A ; audit des fenêtres d'aide (plans de travail/AUDIT-2026-11-30-fenetres-aide.md,
// constats C01 à C03). À la première entrée par « Explorer », la fenêtre « Données démo » s'ouvrait par-dessus l'écran (40 %
// de l'iPad en portrait). À sa place : UNE bulle du moteur des parcours, « Tu es dans la démo », textes acceptés par Grégoire
// le 30 nov. à 16 h 43, posés mot pour mot (js/accueil.js), ancrée à la bande verte, sans voile.
//
// Ce banc part d'un espace vide, aux dimensions d'un écran d'ordinateur (1440 × 900) et de l'iPad Air (820 × 1180 en
// portrait, 1180 × 820 couché) :
//   · premier chargement : l'aide dans les pages est allumée (partie B du même mandat, jugée aussi par Vitest) ;
//   · première entrée par « Explorer » : la bulle paraît, mot pour mot, dans l'écran, sans couvrir la bande qu'elle
//     désigne, une flèche vers elle ; la fenêtre « Données démo » ne s'ouvre pas ; la bande est au bas de l'écran ;
//   · « Explorer seul·e » ferme la bulle, rien d'autre ; seconde entrée : rien ne paraît ;
//   · « Commencer la visite » lance « Découvrir » à sa première bulle ; l'encart « Groupe » se tait pendant le parcours ;
//     « Quitter le parcours » laisse la démo ouverte (la personne l'avait ouverte) et l'encart revient ;
//   · l'aide dans les pages éteinte, la bulle paraît quand même ; quand « Découvrir » ouvre la démo, elle ne paraît pas ;
//   · la fiche « Données démo » s'ouvre encore, depuis la section Aide.
// Chromium ici ; le verdict WebKit se prend sur le Mac.
//
// Break-tests (30 nov. 2026) : voir le rapport du lot (plans de travail/RAPPORT-2026-11-30-entree-demo-et-deux-defauts.md).

import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { attendreRepos, suivreLesReactions } from './harness/attendre-repos.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

test.setTimeout(150000);

const ECRANS = [
    { nom: 'ordinateur', largeur: 1440, hauteur: 900 },
    { nom: 'iPad Air en portrait', largeur: 820, hauteur: 1180 },
    { nom: 'iPad Air couché', largeur: 1180, hauteur: 820 }
];

// Le texte accepté par Grégoire le 30 nov. 2026, 16 h 43 (le mandat, A2), tel qu'il se lit à l'écran.
const TITRE = 'Tu es dans la démo';
const LIGNES = [
    'La démo contient des cours fictifs, déjà remplis, à part de tes vraies données.',
    'Ce que tu fais dans la démo est provisoire : une nouvelle version de la démo le remplace.',
    'Pour sortir de la démo, touche « Quitter la démo » dans la bande verte, au bas de l\'écran. Tes vraies données reviennent telles quelles.',
    'La visite « Découvrir » te montre, en quelques bulles, ce que l\'application fait d\'une classe.'
];
const BOUTONS = ['Commencer la visite', 'Explorer seul·e'];

async function ouvrirEspaceVide(page, { largeur, hauteur }, erreurs) {
    page.on('dialog', (d) => d.accept().catch(() => {}));
    page.on('pageerror', (e) => erreurs.push(e.message));
    await page.setViewportSize({ width: largeur, height: hauteur });
    await suivreLesReactions(page);
    await page.goto(indexHtml);
    await attendreApplication(page);
}

/**
 * La porte « Explorer » de l'accueil, comme la touche la personne. Rend la position de la page au toucher : la démo s'ouvre
 * sans la changer (mesuré le 30 nov. 2026, avec ou sans bulle ; voir le rapport du lot).
 */
async function toucherExplorer(page) {
    await page.evaluate(() => { afficherSection('accueil'); afficherAccueil(); });
    const porte = page.getByRole('button', { name: 'Explorer', exact: true });
    await porte.scrollIntoViewIfNeeded();
    const avant = await page.evaluate(() => window.scrollY);
    await porte.click();
    await page.waitForFunction(() => window.estEnModeDemo() && window.dbReady === true, null, { timeout: 30000 });
    return avant;
}

const bulle = (page) => page.locator('#parcours-bulle');
const normal = (s) => s.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();

/** Ce que la bulle montre : titre, lignes, boutons, et ce qu'elle n'a pas (compteur, lien de sortie). */
const lireLaBulle = (page) => page.evaluate(() => {
    const b = document.getElementById('parcours-bulle');
    const vus = (sel) => [...b.querySelectorAll(sel)].filter((e) => e.getClientRects().length > 0);
    return {
        titre: b.querySelector('.parcours-bulle-titre').textContent,
        lignes: vus('.parcours-bulle-ligne-texte').map((e) => e.textContent),
        boutons: vus('.parcours-bulle-boutons button').map((e) => e.textContent),
        rang: vus('.parcours-bulle-rang').length,
        sortie: vus('.parcours-bulle-sortie').length,
        entree: vus('.parcours-bulle-identite, .parcours-bulle-aide').length
    };
});

/** La géométrie : la bulle, la bande, l'écran, la flèche. */
const geometrie = (page) => page.evaluate(() => {
    const r = (el) => { const x = el.getBoundingClientRect(); return { left: x.left, top: x.top, right: x.right, bottom: x.bottom }; };
    const b = r(document.getElementById('parcours-bulle'));
    const bande = r(document.getElementById('bandeau-demo'));
    const l = Math.min(b.right, bande.right) - Math.max(b.left, bande.left);
    const h = Math.min(b.bottom, bande.bottom) - Math.max(b.top, bande.top);
    return {
        bulle: b, bande, largeur: document.documentElement.clientWidth, hauteur: innerHeight,
        recouvrement: l > 0 && h > 0 ? l * h : 0,
        fleches: document.querySelectorAll('#parcours-fleches path').length
    };
});

/** La fenêtre d'aide ouverte (la fiche « Données démo » ou une autre), et son voile. */
const fenetreDAide = (page) => page.evaluate(() => ({
    fenetre: !!document.querySelector('.aide-contextuelle-modal.active'),
    voile: [...document.querySelectorAll('.aide-contextuelle-overlay')].some((v) => v.getClientRects().length > 0 && getComputedStyle(v).display !== 'none' && getComputedStyle(v).visibility !== 'hidden' && v.classList.contains('active'))
}));

for (const ecran of ECRANS) {
    test(`${ecran.nom} (${ecran.largeur} × ${ecran.hauteur}) : première entrée, la bulle ; « Explorer seul·e » la ferme ; seconde entrée, rien`, async ({ page }) => {
        const erreurs = [];
        await ouvrirEspaceVide(page, ecran, erreurs);

        // Partie B : une personne nouvelle trouve l'aide dans les pages allumée.
        expect(await page.evaluate(() => window.obtenirPreference('accompagnementActif'))).toBe(true);
        await expect(page.locator('body')).toHaveClass(/aide-contextuelle-active/);
        expect(await page.evaluate(() => window.obtenirPreference('aideDemoVue'))).toBe(false);

        const position = await toucherExplorer(page);
        await expect(bulle(page)).toBeVisible();
        await expect(page.locator('#bandeau-demo')).toBeVisible();

        // Mot pour mot, et rien d'autre : ni « n sur N », ni lien de sortie, ni entrée de parcours.
        const lu = await lireLaBulle(page);
        expect(normal(lu.titre)).toBe(TITRE);
        expect(lu.lignes.map(normal)).toEqual(LIGNES);
        expect(lu.boutons.map(normal)).toEqual(BOUTONS);
        expect({ rang: lu.rang, sortie: lu.sortie, entree: lu.entree }).toEqual({ rang: 0, sortie: 0, entree: 0 });
        expect(await page.evaluate(() => window.ParcoursMoteur.joue(window.BulleEntreeDemo.definition))).toBe(true);

        // La fenêtre « Données démo » ne s'ouvre plus, et aucun voile ne couvre l'écran.
        await attendreRepos(page);
        expect(await fenetreDAide(page)).toEqual({ fenetre: false, voile: false });

        // La page n'a pas défilé pour « amener » la bande, fixée au bas de l'écran (le moteur l'aurait fait sans `centre`).
        expect(await page.evaluate(() => window.scrollY), 'la page a défilé à l\'ouverture de la bulle').toBe(position);
        // Dans l'écran, sans couvrir la bande qu'elle désigne ; une flèche vers elle ; la bande au bas de l'écran.
        const g = await geometrie(page);
        expect(g.bulle.left, 'la bulle déborde à gauche').toBeGreaterThanOrEqual(0);
        expect(g.bulle.top, 'la bulle déborde en haut').toBeGreaterThanOrEqual(0);
        expect(g.bulle.right, 'la bulle déborde à droite').toBeLessThanOrEqual(g.largeur);
        expect(g.bulle.bottom, 'la bulle déborde en bas').toBeLessThanOrEqual(g.hauteur);
        expect(g.recouvrement, 'la bulle couvre la bande verte').toBe(0);
        expect(g.fleches, 'aucune flèche vers la bande').toBeGreaterThan(0);
        expect(Math.round(g.bande.bottom), 'la bande verte n\'est pas au bas de l\'écran').toBe(g.hauteur);
        expect(g.bande.top, 'la bande verte n\'est pas au bas de l\'écran').toBeGreaterThan(g.hauteur * 0.85);

        // Rien de bloqué derrière : « Quitter la démo », dans la bande, est le premier élément sous son centre.
        const quitter = page.locator('#bandeau-demo').getByRole('button', { name: 'Quitter la démo' });
        const c = await quitter.boundingBox();
        expect(await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('#bandeau-demo'), [c.x + c.width / 2, c.y + c.height / 2])).toBe(true);
        // Les boutons se touchent du doigt.
        for (const nom of BOUTONS) {
            const box = await bulle(page).getByRole('button', { name: nom }).boundingBox();
            expect(box.height, `« ${nom} » trop petit pour le doigt`).toBeGreaterThanOrEqual(40);
        }

        // « Explorer seul·e » : la bulle se ferme, rien d'autre ; la démo reste ouverte, aucun parcours ne part.
        await bulle(page).getByRole('button', { name: 'Explorer seul·e' }).click();
        await expect(bulle(page)).toHaveCount(0);
        expect(await page.evaluate(() => ({ demo: window.estEnModeDemo(), parcours: window.ParcoursMoteur.actif(), vue: window.obtenirPreference('aideDemoVue') })))
            .toEqual({ demo: true, parcours: false, vue: true });

        // Seconde entrée : rien ne paraît.
        await quitter.click();
        await page.waitForFunction(() => !window.estEnModeDemo(), null, { timeout: 30000 });
        await toucherExplorer(page);
        await attendreRepos(page);
        await expect(bulle(page)).toHaveCount(0);
        expect(await fenetreDAide(page)).toEqual({ fenetre: false, voile: false });

        expect(erreurs, 'aucune erreur de page').toEqual([]);
    });
}

for (const ecran of ECRANS.slice(1)) {
    test(`${ecran.nom} : « Commencer la visite » lance « Découvrir » ; « Quitter le parcours » laisse la démo ouverte`, async ({ page }) => {
        const erreurs = [];
        await ouvrirEspaceVide(page, ecran, erreurs);
        await toucherExplorer(page);
        await expect(bulle(page)).toBeVisible();

        await bulle(page).getByRole('button', { name: 'Commencer la visite' }).click();
        // « Découvrir », à sa première bulle.
        await page.waitForFunction(() => window.ParcoursMoteur.joue(window.ParcoursDecouvrir.definition), null, { timeout: 30000 });
        expect(await page.evaluate(() => window.ParcoursMoteur.etapeCourante())).toBe(0);
        await expect(bulle(page).locator('.parcours-bulle-titre')).toHaveText(await page.evaluate(() => window.ParcoursDecouvrir.etapes[0].titre));

        // A5 : l'encart « Groupe », qui redit la bulle 1, se tait tant que le parcours joue.
        await expect(page.locator('#suivi-groupe')).toBeVisible();
        await expect(page.locator('#guidage-demo-encart[data-sous-section="suivi-groupe"]')).toHaveCount(1);
        await expect(page.locator('#guidage-demo-encart')).toBeHidden();

        // « Quitter le parcours » : la démo, ouverte par la personne, reste ouverte.
        await bulle(page).getByRole('button', { name: 'Quitter le parcours' }).click();
        await expect(bulle(page)).toHaveCount(0);
        await attendreRepos(page);
        expect(await page.evaluate(() => ({ demo: window.estEnModeDemo(), parcours: window.ParcoursMoteur.actif() }))).toEqual({ demo: true, parcours: false });
        await expect(page.locator('#bandeau-demo')).toBeVisible();
        // L'encart revient avec la fin du parcours.
        await expect(page.locator('#guidage-demo-encart')).toBeVisible();

        expect(erreurs, 'aucune erreur de page').toEqual([]);
    });
}

test('l\'aide dans les pages éteinte : la bulle d\'entrée paraît quand même ; Échap la ferme', async ({ page }) => {
    const erreurs = [];
    await ouvrirEspaceVide(page, ECRANS[2], erreurs);
    await page.evaluate(() => window.accompagnement.definirActif(false));
    await expect(page.locator('body')).not.toHaveClass(/aide-contextuelle-active/);
    await toucherExplorer(page);
    await expect(bulle(page)).toBeVisible();
    expect(normal((await lireLaBulle(page)).titre)).toBe(TITRE);
    await page.keyboard.press('Escape');
    await expect(bulle(page)).toHaveCount(0);
    expect(await page.evaluate(() => window.estEnModeDemo())).toBe(true);
    expect(erreurs, 'aucune erreur de page').toEqual([]);
});

test('quand « Découvrir » ouvre la démo, la bulle d\'entrée ne paraît pas (et reste à venir)', async ({ page }) => {
    const erreurs = [];
    await ouvrirEspaceVide(page, ECRANS[2], erreurs);
    expect(await page.evaluate(() => window.Assistance.lancerParcours('decouvrir'))).toBe(true);
    await page.waitForFunction(() => window.estEnModeDemo() && window.ParcoursMoteur.joue(window.ParcoursDecouvrir.definition), null, { timeout: 30000 });
    await attendreRepos(page);
    expect(await page.evaluate(() => window.ParcoursMoteur.joue(window.BulleEntreeDemo.definition))).toBe(false);
    expect(normal(await bulle(page).locator('.parcours-bulle-titre').textContent())).not.toBe(TITRE);
    expect(await page.evaluate(() => window.obtenirPreference('aideDemoVue'))).toBe(false);
    // Ouverte par le parcours, la démo se referme avec lui.
    await bulle(page).getByRole('button', { name: 'Quitter le parcours' }).click();
    await page.waitForFunction(() => !window.estEnModeDemo(), null, { timeout: 30000 });
    expect(erreurs, 'aucune erreur de page').toEqual([]);
});

test('la fiche « Données démo » s\'ouvre depuis la section Aide, sans ses blocs retirés', async ({ page }) => {
    const erreurs = [];
    await ouvrirEspaceVide(page, ECRANS[1], erreurs);
    // L'aide dans les pages éteinte : le lien de la section Aide n'en dépend pas.
    await page.evaluate(() => window.accompagnement.definirActif(false));
    const lien = page.locator('button.aide-lien-voir-aussi[data-aide="accueil-donnees-demo"]');
    await page.evaluate(() => {
        const sous = document.querySelector('button[data-aide="accueil-donnees-demo"]').closest('.sous-section');
        afficherSection('aide');
        afficherSousSection(sous.id);
        const carte = document.getElementById('accordeon-aide-prise-en-main');
        if (carte.classList.contains('ferme')) carte.querySelector('.accordeon-header').click();
    });
    await expect(lien).toBeVisible();
    await expect(lien).toHaveText('Données démo');
    await lien.click();
    const fiche = page.locator('.aide-contextuelle-modal.active');
    await expect(fiche).toBeVisible();
    await expect(fiche).toContainText('Données démo');
    await expect(fiche).toContainText('Ce que tu fais dans la démo est provisoire');
    await expect(fiche).not.toContainText('Le parcours en trois temps');
    await expect(fiche).not.toContainText('cours fictif');
    expect(erreurs, 'aucune erreur de page').toEqual([]);
});
