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
//   · ↻ 1er déc. 2026 (Grégoire, 13 h 04, après son essai sur l'iPad) : la bulle REVIENT à chaque entrée tant qu'aucun de
//     ses deux boutons n'est touché. Quitter la démo sans toucher : seconde entrée, elle revient. « Explorer seul·e » ferme
//     la bulle, rien d'autre : troisième entrée, rien ne paraît. Même chose avec « Commencer la visite ». Échap et un
//     rechargement ne sont pas des choix ; qui a vu l'ancienne fenêtre (`aideDemoVue` déjà vraie) ne voit pas la bulle ;
//   · « Commencer la visite » lance « Découvrir » à sa première bulle ; « Quitter le parcours » laisse la démo ouverte
//     (la personne l'avait ouverte), et « Quitter la démo » répond aussitôt (↻ 1er déc. : la suite exacte de Grégoire sur
//     l'iPad à 13 h 42, une seconde entrée après une sortie sans choix ; non reproduit sous Chromium, mesuré ici) ;
//     (↻ 1er déc. : les encarts de la démo sont retirés, l'essai ne les attend plus) ;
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
 * La porte « Explorer » de l'accueil, comme la touche la personne. Rend la position de la page au toucher (la page peut
 * bouger seule à l'entrée : T2 du rapport ; la garde du défilement compte les demandes du moteur, pas la position).
 */
async function toucherExplorer(page) {
    await page.evaluate(() => {
        afficherSection('accueil'); afficherAccueil();
        // L'entrée finit après le passage en démo (la bulle paraît ~300 ms plus tard, mesuré le 1er déc.) : le banc suit
        // la promesse de la fonction que le bouton appelle. Le répartiteur de main.js la relit sur `window` à chaque
        // toucher ; l'enveloppe la rend telle quelle.
        if (!window.__entreeSuivie) {
            const vraie = window.explorerDonneesDemo;
            window.explorerDonneesDemo = function () { window.__entreeDemo = Promise.resolve(vraie.apply(this, arguments)); return window.__entreeDemo; };
            window.__entreeSuivie = true;
        }
        window.__entreeDemo = null;
        // Les défilements que le moteur des parcours demande (window.scrollTo appelé depuis js/parcours-moteur.js) : la
        // bulle d'entrée ne doit en demander aucun (`centre`). La page, elle, peut bouger seule à l'entrée (T2 du rapport :
        // mesuré le 1er déc., 854 → 974 px à 820 × 1180, avec ou sans bulle) : ce n'est pas ce qu'on juge ici.
        if (!window.__defilementsSuivis) {
            const vrai = window.scrollTo.bind(window);
            window.scrollTo = function () {
                if (/parcours-moteur\.js/.test(new Error().stack || '')) window.__defilementsDuMoteur++;
                return vrai.apply(null, arguments);
            };
            window.__defilementsSuivis = true;
        }
        window.__defilementsDuMoteur = 0;
    });
    const porte = page.locator('.accueil-premiers-liens').getByRole('button', { name: 'Explorer la démo' });
    await porte.scrollIntoViewIfNeeded();
    const avant = await page.evaluate(() => window.scrollY);
    await porte.click();
    await page.waitForFunction(() => window.__entreeDemo !== null, null, { timeout: 10000 });
    await page.evaluate(() => window.__entreeDemo);
    await page.waitForFunction(() => window.estEnModeDemo() && window.dbReady === true && window.demarrageTermine === true, null, { timeout: 30000 });
    return avant;
}

const bulle = (page) => page.locator('#parcours-bulle');
/** La bulle est là, écrite : le moteur pose son cadre avant son texte, et WebKit 27.2 laisse le banc passer entre les deux. */
async function attendreLaBulle(page) {
    await expect(bulle(page)).toBeVisible();
    await expect(bulle(page).locator('.parcours-bulle-titre')).toBeVisible();
}
/** La bulle d'entrée est-elle à l'écran (et non une bulle de parcours) ? */
const bulleDEntree = (page) => page.evaluate(() => window.ParcoursMoteur.joue(window.BulleEntreeDemo.definition));
const choixRetenu = (page) => page.evaluate(() => window.obtenirPreference('aideDemoVue'));

/** « Quitter la démo », dans la bande verte, et l'attente de la sortie. */
async function quitterLaDemo(page) {
    await page.locator('#bandeau-demo').getByRole('button', { name: 'Quitter la démo' }).click();
    await page.waitForFunction(() => !window.estEnModeDemo(), null, { timeout: 30000 });
    // La bulle d'entrée part avec la démo au passage suivant de la sonde du moteur (`verifier`, 120 ms).
    await page.waitForFunction(() => !window.ParcoursMoteur.actif(), null, { timeout: 5000 });
}

/** Une entrée de plus par « Explorer », au repos : la bulle d'entrée y est-elle ? */
async function entrerEtRegarder(page) {
    await toucherExplorer(page);
    await attendreRepos(page);
    return bulleDEntree(page);
}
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
    test(`${ecran.nom} (${ecran.largeur} × ${ecran.hauteur}) : la bulle ; quitter sans toucher, elle revient ; « Explorer seul·e », puis plus rien`, async ({ page }) => {
        const erreurs = [];
        await ouvrirEspaceVide(page, ecran, erreurs);

        // Partie B : une personne nouvelle trouve l'aide dans les pages allumée.
        expect(await page.evaluate(() => window.obtenirPreference('accompagnementActif'))).toBe(true);
        await expect(page.locator('body')).toHaveClass(/aide-contextuelle-active/);
        expect(await page.evaluate(() => window.obtenirPreference('aideDemoVue'))).toBe(false);

        await toucherExplorer(page);
        await attendreLaBulle(page);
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

        // Le moteur n'a pas fait défiler la page pour « amener » la bande, fixée au bas de l'écran (il l'aurait fait sans `centre`).
        expect(await page.evaluate(() => window.__defilementsDuMoteur), 'la page a défilé à l\'ouverture de la bulle').toBe(0);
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

        // L'affichage n'est pas un choix : rien n'est retenu.
        expect(await choixRetenu(page), 'la bulle s\'est retenue à son affichage').toBe(false);

        // Quitter la démo sans toucher la bulle : elle part avec la démo, et rien n'est retenu.
        await quitterLaDemo(page);
        await expect(bulle(page)).toHaveCount(0);
        expect(await choixRetenu(page)).toBe(false);
        // Seconde entrée : elle revient.
        expect(await entrerEtRegarder(page), 'seconde entrée sans choix : la bulle ne revient pas').toBe(true);

        // « Explorer seul·e » : la bulle se ferme, rien d'autre ; la démo reste ouverte, aucun parcours ne part. Le choix est retenu.
        await bulle(page).getByRole('button', { name: 'Explorer seul·e' }).click();
        await expect(bulle(page)).toHaveCount(0);
        expect(await page.evaluate(() => ({ demo: window.estEnModeDemo(), parcours: window.ParcoursMoteur.actif(), vue: window.obtenirPreference('aideDemoVue') })))
            .toEqual({ demo: true, parcours: false, vue: true });

        // Troisième entrée : rien ne paraît.
        await quitterLaDemo(page);
        expect(await entrerEtRegarder(page), 'troisième entrée après « Explorer seul·e » : la bulle revient').toBe(false);
        await expect(bulle(page)).toHaveCount(0);
        expect(await fenetreDAide(page)).toEqual({ fenetre: false, voile: false });

        expect(erreurs, 'aucune erreur de page').toEqual([]);
    });
}

for (const ecran of ECRANS.slice(1)) {
    test(`${ecran.nom} : quitter sans toucher, la bulle revient ; « Commencer la visite » lance « Découvrir », « Quitter le parcours » laisse la démo ouverte ; puis plus rien`, async ({ page }) => {
        const erreurs = [];
        await ouvrirEspaceVide(page, ecran, erreurs);
        expect(await entrerEtRegarder(page)).toBe(true);
        await quitterLaDemo(page);
        expect(await entrerEtRegarder(page), 'seconde entrée sans choix : la bulle ne revient pas').toBe(true);
        expect(await choixRetenu(page)).toBe(false);

        await bulle(page).getByRole('button', { name: 'Commencer la visite' }).click();
        expect(await choixRetenu(page), '« Commencer la visite » est un choix : il se retient').toBe(true);
        // « Découvrir », à sa première bulle.
        await page.waitForFunction(() => window.ParcoursMoteur.joue(window.ParcoursDecouvrir.definition), null, { timeout: 30000 });
        expect(await page.evaluate(() => window.ParcoursMoteur.etapeCourante())).toBe(0);
        await expect(bulle(page).locator('.parcours-bulle-titre')).toHaveText(await page.evaluate(() => window.ParcoursDecouvrir.etapes[0].titre));


        // « Quitter le parcours » : la démo, ouverte par la personne, reste ouverte.
        await bulle(page).getByRole('button', { name: 'Quitter le parcours' }).click();
        await expect(bulle(page)).toHaveCount(0);
        await attendreRepos(page);
        expect(await page.evaluate(() => ({ demo: window.estEnModeDemo(), parcours: window.ParcoursMoteur.actif() }))).toEqual({ demo: true, parcours: false });
        await expect(page.locator('#bandeau-demo')).toBeVisible();
        // 13 h 42 (Grégoire, Safari) : « Quitter la démo » ne répondait plus à cet endroit de la suite. Ici, rien ne le couvre :
        // il est l'élément touché à son centre, aussitôt (sans l'attente d'actionnabilité de Playwright, qui la masquerait).
        expect(await page.evaluate(() => {
            const b = [...document.querySelectorAll('#bandeau-demo button')].find((x) => x.textContent.trim() === 'Quitter la démo');
            const r = b.getBoundingClientRect();
            return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === b;
        }), 'quelque chose couvre « Quitter la démo » après « Quitter le parcours »').toBe(true);

        // Troisième entrée : rien ne paraît.
        await quitterLaDemo(page);
        expect(await entrerEtRegarder(page), 'troisième entrée après « Commencer la visite » : la bulle revient').toBe(false);

        expect(erreurs, 'aucune erreur de page').toEqual([]);
    });
}

test('l\'aide dans les pages éteinte : la bulle paraît quand même ; Échap et un rechargement ne sont pas des choix', async ({ page }) => {
    const erreurs = [];
    await ouvrirEspaceVide(page, ECRANS[2], erreurs);
    await page.evaluate(() => window.accompagnement.definirActif(false));
    await expect(page.locator('body')).not.toHaveClass(/aide-contextuelle-active/);
    await toucherExplorer(page);
    await attendreLaBulle(page);
    expect(normal((await lireLaBulle(page)).titre)).toBe(TITRE);
    // Échap ferme la bulle, sans rien retenir.
    await page.keyboard.press('Escape');
    await expect(bulle(page)).toHaveCount(0);
    expect(await page.evaluate(() => window.estEnModeDemo())).toBe(true);
    expect(await choixRetenu(page), 'Échap s\'est retenu comme un choix').toBe(false);
    await quitterLaDemo(page);
    expect(await entrerEtRegarder(page), 'après Échap, la bulle ne revient pas').toBe(true);
    // Un rechargement pendant qu'elle est à l'écran : rien n'est retenu, elle revient à l'entrée suivante.
    await page.reload();
    await attendreApplication(page);
    if (await page.evaluate(() => window.estEnModeDemo())) {
        await page.evaluate(() => window.desactiverModeDemo());
        await page.waitForFunction(() => !window.estEnModeDemo(), null, { timeout: 30000 });
    }
    expect(await choixRetenu(page)).toBe(false);
    expect(await entrerEtRegarder(page), 'après un rechargement, la bulle ne revient pas').toBe(true);
    expect(erreurs, 'aucune erreur de page').toEqual([]);
});

test('qui a vu l\'ancienne fenêtre « Données démo » (aideDemoVue déjà vraie) ne voit pas la bulle ; rien n\'est écrit', async ({ page }) => {
    const erreurs = [];
    await ouvrirEspaceVide(page, ECRANS[1], erreurs);
    await page.evaluate(() => window.definirPreference('aideDemoVue', true));
    const avant = await page.evaluate(() => localStorage.getItem('preferencesUtilisateur'));
    expect(await entrerEtRegarder(page)).toBe(false);
    await expect(bulle(page)).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('preferencesUtilisateur'))).toBe(avant);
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
