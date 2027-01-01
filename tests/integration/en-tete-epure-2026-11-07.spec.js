import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// « L'en-tête épuré » (7 nov. 2026) — données de la démo. Le jugement visuel est celui de Grégoire,
// sur capture (CAPTURES_EN_TETE=<dossier> pour les produire) ; ici, la géométrie que la consigne
// chiffre, le menu, la liste des sections et l'anonymisation.
// Remplace tests/integration/nouvel-en-tete-2026-11-07.spec.js (le lot qu'il vérifiait est remplacé).

async function ouvrirDemo(page, largeur, erreurs) {
    page.on('dialog', async (d) => { await d.accept(); });
    if (erreurs) page.on('pageerror', (e) => erreurs.push(e.message));
    await page.setViewportSize({ width: largeur, height: 900 });
    await page.goto(indexHtml);
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true && typeof window.activerModeDemo === 'function', null, { timeout: 20000 });
    await page.evaluate(async () => { await window.activerModeDemo(); });
}

const boite = (page, sel) => page.evaluate((s) => {
    const e = document.querySelector(s);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
}, sel);

test('bureau (1440) : bande du haut de 84 px, logo de 68, mots centrés sur la page, Codex · menu à droite', async ({ page }) => {
    const erreurs = [];
    await ouvrirDemo(page, 1440, erreurs);
    await page.evaluate(() => window.afficherSection('suivi'));
    const haut = await boite(page, '.entete');
    const logo = await boite(page, '.entete-logo img');
    const nav = await boite(page, '.navigation-boutons');
    expect(haut.height).toBe(84);
    expect(logo.height).toBe(68);   // le logo Luciole (8 déc. 2026)
    expect(Math.abs((nav.left + nav.right) / 2 - 720)).toBeLessThan(1);
    // Les mots : sans icône, 16 px demi-gras (1.298 : la taille « base » de l'échelle ; 15 px avant), zone de toucher d'au moins 44 px
    const mots = await page.evaluate(() => [...document.querySelectorAll('.navigation-principale .navigation-boutons > *')].map((b) => {
        // Le mot À L'ÉCRAN : la pastille des nouveautés (lot 3) ajoute « (nouveautés disponibles) » pour les lecteurs d'écran.
        const vu = b.cloneNode(true); vu.querySelectorAll('.u-lecteur-ecran').forEach((e) => e.remove());
        const s = getComputedStyle(b); return { mot: vu.textContent.trim(), h: b.getBoundingClientRect().height, taille: s.fontSize, graisse: s.fontWeight, icones: b.querySelectorAll('.nav-icon, img').length };
    }));
    expect(mots.map((m) => m.mot)).toEqual(['Accueil', 'Cadre', 'Conception', 'Animation', 'Évaluation', 'Suivi', 'Labo']);   // « CoP » retiré le 8 déc. 2026 ; « Animation » entrée le 27 déc. 2026
    for (const m of mots) {
        expect(m.h).toBeGreaterThanOrEqual(44);
        expect(m.taille).toBe('16px');
        expect(m.graisse).toBe('600');
        expect(m.icones).toBe(0);
    }
    // L'actif : blanc, souligné de 2 px dans l'orange de l'aide.
    // ↻ 19 nov. 2026 : la couleur d'un onglet a une transition de 0,15 s (styles.css) ; lue aussitôt après
    // `afficherSection`, elle tombait entre le gris des inactifs et le blanc (rouge 5 sur 5 seul, aussi sur
    // 8449f25cc). On attend la couleur finale ; elle reste exigée blanche.
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.querySelector('.navigation-principale button.actif')).color), { timeout: 2000 }).toBe('rgb(255, 255, 255)');
    const actif = await page.evaluate(() => {
        const b = document.querySelector('.navigation-principale button.actif');
        const a = getComputedStyle(b, '::after');
        return { onglet: b.getAttribute('data-onglet'), couleur: getComputedStyle(b).color, trait: a.height, fond: a.backgroundColor };
    });
    expect(actif).toEqual({ onglet: 'suivi', couleur: 'rgb(255, 255, 255)', trait: '2px', fond: 'rgb(169, 212, 111)' });   // le jaune-vert de la luciole (8 déc. 2026)
    // À droite, dans l'ordre : Codex, menu. ↻ 27 déc. 2026 : le bouton du thème a quitté la barre pour le menu (décision de Grégoire).
    const ordre = await page.evaluate(() => [...document.querySelector('.entete-actions').children].map((e) => e.id));
    expect(ordre).toEqual(['codex-controle', '']);
    // ↻ 1er janv. 2027 : le thème a son bouton dans la bande du groupe, à gauche du sélecteur ; l'anonymisation reste à droite.
    expect(await page.evaluate(() => [...document.querySelector('.bande-groupe-centre').children].map((e) => e.id || e.className))).toEqual(['btn-toggle-theme-nav', 'groupe-selecteur', 'btn-toggle-anonymisation-nav']);
    expect(await page.locator('#entete-menu-bouton').getAttribute('aria-label')).toBe('Menu');
    expect(await page.locator('#entete-menu-bouton').getAttribute('aria-expanded')).toBe('false');
    // Navigation secondaire : 48 px, centrée ; bande pâle : 56 px, groupe centré sur la page
    const sous = await boite(page, '#sous-navigation');
    const bande = await boite(page, '.bande-groupe');
    const groupe = await boite(page, '.groupe-selecteur');
    const anon = await boite(page, '#btn-toggle-anonymisation-nav');
    expect(sous.height).toBe(48);
    expect(sous.top).toBe(haut.bottom);
    expect(Math.abs((sous.left + sous.right) / 2 - 720)).toBeLessThan(1);
    expect(bande.height).toBe(56);
    expect(Math.abs((groupe.left + groupe.right) / 2 - 720)).toBeLessThan(1);
    expect(anon.left - groupe.right).toBe(8);
    expect(anon.height).toBe(groupe.height);
    expect(anon.top).toBe(groupe.top);
    // Libellés courts des onglets (Suivi) ; le titre de la page garde le long
    const onglets = await page.locator('#sous-navigation button').allTextContents();
    // ↻ 2 déc. 2026 (orthopédagogie, lot 1 ; autorisation de Grégoire, 9 h 42, pour `js/config.js` ligne 80) : « Rencontres » devient « Orthopédagogie ».
    // ↻ 23 déc. 2026 (#1237) : « Animation » a quitté Suivi pour Labo.
    expect(onglets).toEqual(['Groupe', 'Étudiant·es', 'Présences', 'Profils', 'Interventions', 'Dépistage', 'Cheminement']);   // ↻ 1er janv. 2027 : « Cheminement » vient de Labo ; « Services d’aide » n’y est que sur un service
    expect(await page.locator('#suivi-groupe h2').first().textContent()).toContain('Suivi du groupe');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1440);
    expect(erreurs).toEqual([]);
});

test('Accueil : pas de bande de navigation secondaire ; le slogan et l\'ancien bloc sont partis', async ({ page }) => {
    await ouvrirDemo(page, 1440);
    await page.evaluate(() => window.afficherSection('accueil'));
    expect(await page.locator('#sous-navigation').isVisible()).toBe(false);
    const haut = await boite(page, '.entete');
    const bande = await boite(page, '.bande-groupe');
    expect(bande.top).toBe(haut.bottom);
    expect(await page.locator('.entete-logo img').evaluate((i) => i.currentSrc)).toMatch(/luciole-logo-sur-sombre\.svg$/);
    expect(await page.locator('.entete-bloc').count()).toBe(0);
});

test('iPad vertical (820) : la même disposition, mots à 7 px de marge, sur une ligne, sans toucher le Codex', async ({ page }) => {
    await ouvrirDemo(page, 820);
    // La pastille du Codex visible : c'est elle qui fixe le seuil (780 px)
    await page.evaluate(() => {
        const i = document.getElementById('codex-indicateur');
        i.classList.remove('u-hide'); i.classList.add('codex-indicateur--modifie'); i.textContent = '●';
        window.afficherSection('suivi');
    });
    const g = await page.evaluate(() => {
        const mots = [...document.querySelectorAll('.navigation-principale .navigation-boutons > *')];
        return { tops: [...new Set(mots.map((m) => Math.round(m.getBoundingClientRect().top)))],
            marge: getComputedStyle(mots[0]).paddingLeft,
            nav: document.querySelector('.navigation-boutons').getBoundingClientRect().toJSON(),
            logo: document.querySelector('.entete-logo img').getBoundingClientRect().toJSON(),
            actions: document.querySelector('.entete-actions').getBoundingClientRect().toJSON(),
            haut: document.querySelector('.entete').getBoundingClientRect().height,
            scroll: document.documentElement.scrollWidth };
    });
    expect(g.tops).toHaveLength(1);
    expect(g.marge).toBe('7px');
    expect(g.nav.left).toBeGreaterThanOrEqual(g.logo.right + 16);
    expect(g.nav.right).toBeLessThanOrEqual(g.actions.left - 16 + 0.5);
    expect(g.haut).toBe(84);
    expect(g.scroll).toBe(820);
});

test('iPhone (390) : variante C — 56 px, logo de 44, section active, onglets qui défilent, groupe sans horaire', async ({ page }) => {
    const erreurs = [];
    await ouvrirDemo(page, 390, erreurs);
    await page.evaluate(() => window.afficherSection('suivi'));
    const haut = await boite(page, '.entete');
    expect(haut.height).toBe(56);
    expect((await boite(page, '.entete-logo img')).height).toBe(44);   // le logo Luciole (8 déc. 2026)
    expect(await page.locator('.navigation-principale').isVisible()).toBe(false);
    await expect(page.locator('#entete-section-bouton')).toHaveText('Suivi');
    const bouton = await boite(page, '#entete-section-bouton');
    const sous = await boite(page, '#sous-navigation');
    expect(bouton.top).toBe(haut.bottom);
    expect(bouton.height).toBe(44);
    expect(sous.height).toBe(44);
    expect(sous.left).toBeGreaterThan(bouton.right);
    // Les onglets de Suivi débordent : la rangée défile, avec un fondu à droite
    const defile = await page.evaluate(() => { const n = document.getElementById('sous-navigation'); return { reste: n.scrollWidth - n.clientWidth, fondu: n.getAttribute('data-fondu') }; });
    expect(defile.reste).toBeGreaterThan(0);
    expect(defile.fondu).toBe('droite');
    const bande = await boite(page, '.bande-groupe');
    expect(bande.height).toBe(52);
    expect(await page.locator('#groupe-affichage-secondaire').isVisible()).toBe(false);
    const groupe = await boite(page, '.groupe-selecteur');
    const anon = await boite(page, '#btn-toggle-anonymisation-nav');
    expect(anon.left - groupe.right).toBe(8);
    expect(anon.right).toBeLessThanOrEqual(390 - 16);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    expect(erreurs).toEqual([]);
});

test('iPhone (390) : la liste des sept sections, l\'active marquée ; un choix change de section et ferme la liste', async ({ page }) => {
    await ouvrirDemo(page, 390);
    await page.evaluate(() => window.afficherSection('suivi'));
    await page.locator('#entete-section-bouton').click();
    await expect(page.locator('#entete-sections-liste')).toBeVisible();
    await expect(page.locator('#entete-section-bouton')).toHaveAttribute('aria-expanded', 'true');
    expect(await page.locator('#entete-sections-liste .entete-sections-item').evaluateAll((items) => items.map((i) => {
        const vu = i.cloneNode(true); vu.querySelectorAll('.u-lecteur-ecran').forEach((e) => e.remove()); return vu.textContent.trim();
    })))
        .toEqual(['Accueil', 'Cadre', 'Conception', 'Animation', 'Évaluation', 'Suivi', 'Labo']);   // « CoP » retiré le 8 déc. 2026 ; « Animation » entrée le 27 déc. 2026
    expect(await page.locator('#entete-sections-liste [aria-current="true"]').textContent()).toBe('Suivi');
    await page.locator('#entete-sections-liste [data-param="labo"]').click();
    await expect(page.locator('#entete-sections-liste')).toBeHidden();
    await expect(page.locator('#entete-section-bouton')).toHaveText('Labo');
    expect(await page.evaluate(() => sectionActive)).toBe('labo');
    expect(await page.locator('#sous-navigation button').allTextContents())
        .toEqual(['Comparaison', 'Études', 'Bilan']);   // ↻ 1er janv. 2027 : « Cheminement » est passé dans Suivi   // ↻ 27 déc. 2026 : Animation devenue un onglet principal ; « Suivi longitudinal » nommé « Cheminement »   // ↻ 1.288, lot D : « Observation » partie dans Suivi (« Dépistage »)   // ↻ 23 déc. 2026 (#1237) : Animation à la place de Modélisation, Rythme dans Évaluation
});

test('le menu : ses lignes dans l\'ordre, Réglages en dernier ; Échap, clic extérieur et choix le ferment ; le focus revient au bouton', async ({ page }) => {
    await ouvrirDemo(page, 1180);
    const bouton = page.locator('#entete-menu-bouton');
    const panneau = page.locator('#entete-menu-panneau');
    await bouton.click();
    await expect(panneau).toBeVisible();
    await expect(bouton).toHaveAttribute('aria-expanded', 'true');
    await expect(panneau.locator('#menu-theme-services'), 'en enseignement, le thème n\'est plus une ligne du menu').toBeHidden();   // ↻ 1er janv. 2027
    expect(await panneau.locator('.entete-menu-item:not(.entete-menu-vue) .entete-menu-mot').allTextContents())
        .toEqual(['Parcours assistés', 'Aide dans les pages', 'Explorer la démo', 'Quitter la démo', 'Aide', 'Signaler', 'Soutenir', /* ↻ 1er janv. 2027 : cachée en enseignement, montrée aux espaces de services d'aide */ 'Mode sombre', 'Réglages']);   // ↻ 27 déc. 2026 : le thème, venu de la barre, avant « Réglages » // ↻ lot « Les deux parcours », 8 nov. ; la démo dans le menu, 16 nov. (#1283)
    // Ce banc est en démo : des deux lignes de la démo, seule « Quitter la démo » se voit.
    await expect(panneau.locator('#menu-demo-quitter')).toBeVisible();
    await expect(panneau.locator('#menu-demo-explorer')).toBeHidden();
    // 284 px (30 déc. 2026, était 210), aligné à droite sous le bouton
    const p = await boite(page, '#entete-menu-panneau');
    const b = await boite(page, '#entete-menu-bouton');
    expect(p.width).toBe(284);
    expect(p.right).toBe(b.right);
    expect(p.top).toBeGreaterThan(b.bottom);
    // ↻ Lot « Les deux parcours » (8 nov. 2026) : la
    // ligne des parcours porte le rang du parcours à venir (« 1 sur 10 »).
    await expect(page.locator('#assistance-menu-rang')).toHaveText(/^\d+ sur \d+$/);
    // 30 déc. 2026 : « Aide dans les pages » se règle dans le menu, qui reste ouvert ; l'infobulle suit la même préférence.
    const aide = page.locator('#btn-aide-pages-menu');
    const avant = await page.evaluate(() => obtenirPreference('accompagnementActif'));
    await expect(aide).toHaveAttribute('aria-checked', String(avant));
    await aide.click();
    await expect(panneau).toBeVisible();
    await expect(aide).toHaveAttribute('aria-checked', String(!avant));
    expect(await page.evaluate(() => obtenirPreference('accompagnementActif'))).toBe(!avant);
    await expect(page.locator('#panneau-assistance')).toHaveCount(0);
    await aide.click();
    await expect(aide).toHaveAttribute('aria-checked', String(avant));
    const tient = await aide.evaluate((b) => {
        const mot = b.querySelector('.entete-menu-mot'), inter = b.querySelector('.assistance-interrupteur');
        return { hMot: mot.getBoundingClientRect().height, libre: inter.getBoundingClientRect().left - mot.getBoundingClientRect().right, reste: b.getBoundingClientRect().right - inter.getBoundingClientRect().right, hauteur: b.getBoundingClientRect().height };
    });
    expect(tient.hMot).toBeLessThan(24);
    expect(tient.libre).toBeGreaterThanOrEqual(0);
    expect(tient.reste).toBeGreaterThanOrEqual(11.5);   // aligné sur le rang des parcours, au-dessus
    expect(tient.hauteur).toBeGreaterThanOrEqual(44);
    // La ligne « Parcours assistés » tient : le mot n'est ni coupé ni passé à la ligne, le rang reste dans le panneau
    const ligne = await page.evaluate(() => {
        const b = document.getElementById('btn-assistance-menu');
        const mot = b.querySelector('.entete-menu-mot'), inter = b.querySelector('.entete-menu-rang');
        const r = (e) => e.getBoundingClientRect();
        return { deborde: mot.scrollWidth > mot.clientWidth, hMot: r(mot).height, motDroite: r(mot).right, interGauche: r(inter).left,
            interDroite: r(inter).right, panneauDroite: r(document.getElementById('entete-menu-panneau')).right };
    });
    expect(ligne.deborde).toBe(false);
    expect(ligne.hMot).toBeLessThan(24);
    expect(ligne.motDroite).toBeLessThanOrEqual(ligne.interGauche);
    expect(ligne.interDroite).toBeLessThan(ligne.panneauDroite);
    // Échap : fermé, focus au bouton
    await page.keyboard.press('Escape');
    await expect(panneau).toBeHidden();
    await expect(bouton).toHaveAttribute('aria-expanded', 'false');
    expect(await page.evaluate(() => document.activeElement.id)).toBe('entete-menu-bouton');
    // Clic à l'extérieur
    await bouton.click();
    await page.mouse.click(700, 600);
    await expect(panneau).toBeHidden();
    // Un choix : Assistance ouvre son panneau, le menu se ferme ; fermé par Échap, le focus revient au bouton
    await bouton.click();
    await page.locator('#btn-assistance-menu').click();
    await expect(panneau).toBeHidden();
    await expect(page.locator('#panneau-assistance')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#panneau-assistance')).toHaveCount(0);
    expect(await page.evaluate(() => document.activeElement.id)).toBe('entete-menu-bouton');
    // Un choix : Réglages ouvre sa section
    await bouton.click();
    await panneau.locator('[data-param="reglages"]').click();
    await expect(panneau).toBeHidden();
    expect(await page.evaluate(() => sectionActive)).toBe('reglages');
});

test('anonymisation (820) : collée au sélecteur ; activée, contour et fond orange, icône blanche, aria-pressed', async ({ page }) => {
    await ouvrirDemo(page, 820);
    const anon = page.locator('#btn-toggle-anonymisation-nav');
    await expect(anon).toHaveAttribute('aria-pressed', 'false');
    await anon.click();
    await expect(anon).toHaveAttribute('aria-pressed', 'true');
    // Lu après la transition de 0,15 s
    await expect.poll(() => anon.evaluate((b) => ({ bord: getComputedStyle(b).borderTopColor, icone: getComputedStyle(b.querySelector('.header-icon')).backgroundColor })))
        .toEqual({ bord: 'rgb(169, 188, 203)', icone: 'rgb(255, 255, 255)' });   // l'ardoise du mode anonymisé, partout (choix de Grégoire, 9 déc. 2026)
    expect(await page.evaluate(() => document.body.getAttribute('data-mode'))).toBe('anonymisation');
    await anon.click();
    await expect(anon).toHaveAttribute('aria-pressed', 'false');
});

test('une rangée d\'onglets qui déborde au bureau défile, avec un fondu au bord', async ({ page }) => {
    await ouvrirDemo(page, 820);
    await page.evaluate(() => window.afficherSection('conception'));
    await page.setViewportSize({ width: 560, height: 900 });
    const d = await page.evaluate(() => { const n = document.getElementById('sous-navigation'); return { reste: n.scrollWidth - n.clientWidth, fondu: n.getAttribute('data-fondu') }; });
    expect(d.reste).toBeGreaterThan(0);
    expect(d.fondu).not.toBeNull();
});

// ─── Captures pour Grégoire (CAPTURES_EN_TETE=<dossier>) ─────────────────────────────────────
const CAPTURES = process.env.CAPTURES_EN_TETE;

// Pas de délai fixe (sentinelle des pauses) : les transitions sont coupées le temps des captures,
// et chaque prise attend deux images peintes.
const peint = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

async function poserTheme(page, clair) {
    await page.evaluate((c) => { if (window.estModeClair() !== c) window.basculerTheme(); }, clair);
    await peint(page);
}

test('captures', async ({ page }) => {
    test.skip(!CAPTURES, 'CAPTURES_EN_TETE non défini');
    test.setTimeout(180000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await ouvrirDemo(page, 1440);
    await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });
    // L'infobulle de l'assistance s'ouvre au toucher d'un bouton : l'assistance est coupée pour les captures,
    // sauf celle du menu ouvert, qui montre son interrupteur dans l'état où Grégoire le trouvera.
    // ↻ Lot « Les deux parcours » (8 nov. 2026) : l'état se lit sur la préférence (l'interrupteur est dans le panneau).
    const lireAssistance = () => page.evaluate(() => obtenirPreference('accompagnementActif') !== false);
    const assistanceAuDepart = await lireAssistance();
    const poserAssistance = async (voulu) => {
        const actuel = await lireAssistance();
        if (actuel !== voulu) await page.evaluate(() => window.basculerAssistance());
        await page.evaluate(() => document.querySelectorAll('.notifications-pile > *').forEach((n) => n.remove()));
    };
    const prendre = async (nom, largeur) => {
        await page.mouse.move(largeur / 2, 880);
        await peint(page);
        await page.screenshot({ path: path.join(CAPTURES, nom + '.png'), clip: { x: 0, y: 0, width: largeur, height: 380 } });
    };
    for (const clair of [false, true]) {
        const theme = clair ? 'clair' : 'sombre';
        await poserTheme(page, clair);
        await poserAssistance(false);
        for (const largeur of [1440, 1180, 820, 390]) {
            await page.setViewportSize({ width: largeur, height: 900 });
            for (const ecran of ['accueil', 'suivi']) {
                await page.evaluate((e) => { window.scrollTo(0, 0); window.afficherSection(e); }, ecran);
                await prendre(`${ecran}-${largeur}-${theme}`, largeur);
            }
        }
        // Le menu ouvert à 1180
        await page.setViewportSize({ width: 1180, height: 900 });
        await page.evaluate(() => window.afficherSection('suivi'));
        await poserAssistance(assistanceAuDepart);
        await page.locator('#entete-menu-bouton').click();
        await expect(page.locator('#entete-menu-panneau')).toBeVisible();
        await prendre(`menu-ouvert-1180-${theme}`, 1180);
        await page.keyboard.press('Escape');
        await poserAssistance(false);
        // L'anonymisation activée à 820
        await page.setViewportSize({ width: 820, height: 900 });
        await page.locator('#btn-toggle-anonymisation-nav').click();
        await expect(page.locator('#btn-toggle-anonymisation-nav')).toHaveAttribute('aria-pressed', 'true');
        await prendre(`anonymisation-activee-820-${theme}`, 820);
        await page.locator('#btn-toggle-anonymisation-nav').click();
        await expect(page.locator('#btn-toggle-anonymisation-nav')).toHaveAttribute('aria-pressed', 'false');
        // La liste des sections ouverte à 390
        await page.setViewportSize({ width: 390, height: 900 });
        await page.locator('#entete-section-bouton').click();
        await expect(page.locator('#entete-sections-liste')).toBeVisible();
        await prendre(`sections-ouvertes-390-${theme}`, 390);
        await page.keyboard.press('Escape');
    }
    await poserAssistance(assistanceAuDepart);
});
