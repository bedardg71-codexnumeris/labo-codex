import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { versLEtape } from './harness/etapes.js';
import { repondreEtCreer } from './harness/questions-de-la-pratique.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// FERMER LA NOTATION, POINT 6 (4 déc. 2026) — LE TÉMOIN « ENREGISTRÉ » NE RECOUVRE PLUS « OUVRIR LE TABLEAU ».
// Rapport : plans de travail/RAPPORT-2026-12-04-fermer-la-notation.md.
// Mesuré avant la correction, à 1180 × 700 (un iPad couché, la hauteur que laisse la barre de Chrome) : l'écran « Ta
// pratique de notation » d'une pratique hybride dépasse la fenêtre ; le bouton d'alors (↻ 30 déc. 2026 : parti, le sélecteur des vues est en haut) se tenait au bas de
// l'écran, à gauche, exactement où le témoin flotte (bouton de y = 609 à 655, témoin de y = 652 à 684, mêmes x).
// Aucune place fixe n'est libre partout (à droite : les boutons « Régler »). Le témoin choisit donc sa place, parmi
// trois du bas de l'écran, et la revoit à chaque image tant qu'il est visible (js/temoin-enregistrement.js).
// Le banc suit le témoin image par image et compare son rectangle à ceux des boutons. Une image de recouvrement isolée
// est tolérée (le guetteur et le témoin se relaient dans la même image) ; trois de suite, non.
// Écrit et éprouvé sous Chromium ; le verdict WebKit se prend sur le Mac. Noms fictifs, espace vide.

const LISTE = '9990001, Albatros, Ada\n9990002;Baobab;Boréal';

async function ouvrir(page) {
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.goto(indexHtml);
    await attendreApplication(page);
}

/** Pose un guetteur : à chaque image où le témoin est visible, son rectangle et ceux des boutons de l'écran « Pratique ». */
async function guetter(page) {
    await page.evaluate(() => {
        window.__vues = [];
        let image = 0;
        const boucle = () => {
            image += 1;
            const t = document.querySelector('.temoin-enregistrement-succes.visible');
            if (t) {
                const r = t.getBoundingClientRect();
                document.querySelectorAll('#simple-pratique-contenu .btn').forEach((b) => {
                    const q = b.getBoundingClientRect();
                    if (q.width === 0) return;
                    window.__vues.push({ image, bouton: b.textContent.trim(), recouvre: !(q.right <= r.left || q.left >= r.right || q.bottom <= r.top || q.top >= r.bottom),
                        temoinGauche: Math.round(r.left), temoinDroite: Math.round(r.right), largeur: innerWidth });
                });
            }
            requestAnimationFrame(boucle);
        };
        boucle();
    });
}

/** Une classe, une pratique hybride, puis un réglage qui enregistre (la reprise) : le témoin paraît, l'écran défilé à tous ses crans. */
async function jouer(page) {
    await versLEtape(page, 'classe');
    await page.fill('#vs-liste', LISTE);
    await page.locator('#simple-classe-contenu [data-action="VueSimple.creerClasse"]').click();
    await expect(page.locator('#simple-classe-contenu .vs-succes')).toBeVisible();
    await versLEtape(page, 'pratique');
    await page.locator('[data-action="VueSimple.choisirFamille"][data-param="hybride"]').click();
    await page.locator('input[name="vs-hybride-selection"][value="meilleurs"]').check();
    await page.fill('#vs-hybride-nombre', '2');
    await guetter(page);
    await repondreEtCreer(page);
    await expect(page.locator('#simple-pratique-contenu .vc-choix', { hasText: 'Vue détaillée' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.__vues.length)).toBeGreaterThan(0);   // le témoin a paru, sans défilement
    // Puis un réglage, la page défilée jusqu'au bas : le message de succès allonge la page sous le doigt.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.locator('#vs-bloc-reprise [data-action="VueSimple.regler"]').click();
    await page.locator('#vs-reprise-offerte').check();
    await page.locator('input[name="vs-reprise-compte"][value="meilleur"]').check();   // ↻ 31 déc. 2026 : rien n'est choisi d'avance
    const avant = await page.evaluate(() => window.__vues.length);
    await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
    await expect(page.locator('#simple-pratique-contenu .vs-succes')).toContainText('Jetons enregistrés.');
    await expect.poll(() => page.evaluate(() => window.__vues.length)).toBeGreaterThan(avant);
    await page.waitForFunction(() => !document.querySelector('.temoin-enregistrement-succes.visible'), null, { timeout: 15000 });
    return page.evaluate(() => window.__vues);
}

/** Les boutons recouverts pendant au moins trois images de suite. */
function recouvertsDurablement(vues) {
    const parBouton = {};
    vues.filter((v) => v.recouvre).forEach((v) => { (parBouton[v.bouton] = parBouton[v.bouton] || []).push(v.image); });
    return Object.keys(parBouton).filter((b) => parBouton[b].some((n, i, t) => t.includes(n + 1) && t.includes(n + 2)));
}

for (const fenetre of [{ width: 1180, height: 700 }, { width: 1180, height: 820 }, { width: 820, height: 1000 }, { width: 760, height: 900 }]) {
    test(`${fenetre.width} × ${fenetre.height} : le témoin « Enregistré » ne recouvre aucun bouton de « Ta pratique de notation »`, async ({ page }) => {
        test.setTimeout(90000);
        await page.setViewportSize(fenetre);
        await ouvrir(page);
        const vues = await jouer(page);
        expect(vues.some((v) => v.bouton === 'Régler')).toBe(true);   // le guetteur a bien vu les boutons de l'écran pendant le témoin
        expect(recouvertsDurablement(vues)).toEqual([]);
    });
}

test('rien sous le témoin : il reste en bas à gauche, sa place de toujours ; un bouton dessous : il passe à droite, puis au centre', async ({ page }) => {
    await page.setViewportSize({ width: 1180, height: 820 });
    await page.goto(indexHtml);   // sous un banc, l'application s'ouvre en vue étendue
    await attendreApplication(page);
    // La page dessous est vidée : ce banc pose lui-même ses boutons. Depuis la 1.304, sans dates de trimestre, l'accueil porte
    // une ligne de plus (« Pose les dates… ») et le bouton « Importer des travaux » descend sous la place de droite.
    await page.evaluate(() => { document.querySelector('.accueil-page').style.visibility = 'hidden'; });
    const lire = () => page.evaluate(async () => {
        window.temoinEnregistrement.enregistre('fermer-la-notation-banc');
        await new Promise((r) => setTimeout(r, 200));
        const t = document.getElementById('temoin-enregistrement');
        const r = t.querySelector('.temoin-enregistrement-succes.visible').getBoundingClientRect();
        return { classes: ['temoin-a-droite', 'temoin-au-centre'].filter((c) => t.classList.contains(c)), gauche: Math.round(r.left), droite: Math.round(document.documentElement.clientWidth - r.right),
            centre: Math.abs(Math.round((r.left + r.right) / 2 - document.documentElement.clientWidth / 2)) <= 8 };
    });
    const poser = (id, style) => page.evaluate(([i, s]) => {
        const b = document.createElement('button'); b.id = i; b.textContent = 'Banc';
        b.style.cssText = 'position:fixed;bottom:0;height:80px;width:300px;z-index:1;' + s; document.body.appendChild(b);
    }, [id, style]);

    const libre = await lire();
    expect(libre.classes).toEqual([]);
    expect(libre.gauche).toBe(16);

    await poser('banc-gauche', 'left:0;');
    const aDroite = await lire();
    expect(aDroite.classes).toEqual(['temoin-a-droite']);
    expect(aDroite.droite).toBeLessThanOrEqual(30);   // 16 px, plus la barre de défilement quand la page en porte une (mesuré : 26)
    expect(aDroite.gauche).toBeGreaterThan(590);

    await poser('banc-droite', 'right:0;');
    const auCentre = await lire();
    expect(auCentre.classes).toEqual(['temoin-au-centre']);
    expect(auCentre.centre).toBe(true);

    // Les trois places prises : le témoin revient à gauche, comme avant la correction.
    await poser('banc-centre', 'left:calc(50% - 150px);');
    expect((await lire()).classes).toEqual([]);

    // Le « Non enregistré » ne prend jamais ces places.
    await page.evaluate(() => { document.getElementById('banc-centre').remove(); window.temoinEnregistrement.enregistre('banc'); });
    await expect.poll(() => page.evaluate(() => document.getElementById('temoin-enregistrement').className)).toContain('temoin-au-centre');
    await page.evaluate(() => window.temoinEnregistrement.nonEnregistre('banc'));
    expect(await page.evaluate(() => document.getElementById('temoin-enregistrement').className)).not.toMatch(/temoin-a-droite|temoin-au-centre/);
});


/* BREAK-TESTS (5 déc. 2026, js/temoin-enregistrement.js ; source restaurée après chacun) :
 *   1. l'appel `suivreLaPlaceDuSucces()` retiré de `enregistre` (le témoin reste à gauche, comme avant)
 *      → rouges : « 1180 × 700 », « 760 × 900 » et l'essai des trois places ; 2 verts (rien n'est dessous à ces tailles).
 *   2. la place choisie une seule fois, au moment où le témoin parle, et non à chaque image
 *      → rouge : « 1180 × 700 » (l'écran se redessine après l'écriture et le bouton vient sous le témoin).
 */
