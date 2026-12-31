import { test, expect } from '@playwright/test';
import path from 'node:path';
import { entrerDansLaDemo, photoDuStockage, clesChangees } from './harness/parcours-de-comparaison.js';

// PROFIL › « FORCES ET DÉFIS » : LE GRAPHIQUE POLAIRE AU-DESSUS DES LISTES (29 déc. 2026).
// Consigne : plans de travail/CONSIGNE-2026-12-29-graphique-polaire-profil.md (§ 5, critères 6 à 11).
// Tout se joue dans la démo (données fictives). Les règles (distances, raisons, choix) sont en Vitest
// (tests/unit/profil-graphique-polaire-2026-12-29.test.js) ; ici, l'application réelle. `poserDouzeCibles` remplace la
// lecture de l'objet suivi quand le cas voulu n'est pas dans la démo.

const CAPTURES = process.env.CAPTURES_PROFIL || '';
const carte = (page) => page.locator('.onglets-developpement .osg');
const bouton = (page, choix) => carte(page).locator('[data-param="' + choix + '"]');

async function choisirLeGroupe(page, gc) {
    await page.selectOption('#selectGroupeCoursHeader', gc);
    await expect.poll(() => page.evaluate(() => (db.getSync('groupeCoursActif', null) || {}).id)).toBe(gc);
}

/** Le groupe « Par standards » de la démo a une échelle sans seuils : on les pose, au troisième et au quatrième de ses cinq niveaux. */
async function poserLesSeuils(page) {
    const lire = () => page.evaluate(() => {
        const objets = obtenirEtudiantsCoursActif().flatMap((e) => window.lireObjetSuivi(e.da, null, { avecPlaces: true }).objets);
        return { echelle: (objets.find((o) => o.retenu) || { retenu: {} }).retenu.echelleId, graphiques: obtenirEtudiantsCoursActif().filter((e) => window.ProfilForcesDefis.html(e.da).includes('class="osg"')).length };
    });
    const { echelle, graphiques } = await lire();
    expect(graphiques, 'sans seuils, aucun graphique').toBe(0);
    await page.evaluate((id) => {
        const toutes = JSON.parse(JSON.stringify(db.getSync(cle('echellesTemplates'), [])));
        const e = toutes.find((x) => x.id === id);
        const ranges = window.ordonnerNiveauxParPlage(e.niveaux);
        e.seuilSuffisance = ranges[2].code; e.seuilMaitrise = ranges[3].code;
        db.setSync(cle('echellesTemplates'), toutes); // security-ok: fixture de test
        // Depuis #1421, la RàI lit les cibles : ces seuils changent les niveaux gardés (`indicesPatternsRaI`), que l'ouverture du
        // Suivi recalcule 150 ms plus tard (navigation.js). On les met à jour ici, pour que la photo du stockage ne juge que le clic.
        window.calculerEtStockerPatternsGroupe();
    }, echelle);
    await expect.poll(async () => (await lire()).graphiques).toBeGreaterThan(0);
}

/** Ouvre, sur « Forces et défis », le premier profil du groupe dont le graphique paraît ; rend son DA (fictif). */
async function ouvrirUnProfil(page) {
    const da = await page.evaluate(() => {
        const objets = (d) => window.lireObjetSuivi(d, null, { avecPlaces: true });
        const e = obtenirEtudiantsCoursActif().find((x) => window.ProfilGraphiquePolaire.html(objets(x.da)) !== '');
        return e ? e.da : null;
    });
    expect(da, 'un profil de la démo a son graphique').not.toBeNull();
    await page.evaluate((d) => {
        window.afficherSection('suivi');
        window.afficherSousSection('suivi-profil');
        window.afficherProfilComplet(d);
        window.changerSectionProfil('performance');
        window.changerOngletDeveloppement('forces-defis', d);
    }, da);
    await expect(carte(page)).toBeVisible({ timeout: 30000 });
    return da;
}

const NOMS = ['La lecture stratégique', 'La lecture analytique', 'Le plan', 'La rédaction', 'La révision', 'La citation et ses sources', 'Le commentaire oral',
    'La discussion en équipe', 'Le vocabulaire littéraire', 'La mise en contexte', 'L’interprétation personnelle', 'Le français écrit'];
const NIVEAUX = ['Aucune démonstration', 'Insuffisant', 'En développement', 'Maîtrisé', 'Étendu'];
const LUS = [[3, 4], [2, 3], [4, 2], [2, 3], [1, 2], [3, 1], [null, 3], [4, 2], [2, 1], [3, 2], [null, 0], [0, 4]];

/** Les douze cibles de l'aperçu approuvé, lues par l'onglet à la place de celles de la démo. */
async function poserDouzeCibles(page) {
    await page.evaluate(({ NOMS, NIVEAUX, LUS }) => {
        const etat = (n) => (n >= 3 ? 'force' : (n >= 2 ? 'progression' : 'defi'));
        window.lireObjetSuivi = () => ({ mode: 'cibles', objets: LUS.map(([n, traces], i) => Object.assign({
            id: 'cible' + i, nom: NOMS[i], etat: n === null ? 'sansRepere' : etat(n), raison: n === null ? 'aucun-niveau' : null,
            retenu: n === null ? null : { code: 'N' + n, nom: NIVEAUX[n], rang: n + 1 }, traces: { copies: 0, observations: traces, conversations: 0 },
            derniere: null, niveauSOLO: null, ponderation: 0, horsDepistage: false
        }, n === null ? {} : { places: { rang: n + 1, reussite: 3, maitrise: 4, dernier: 5 } })) });
    }, { NOMS, NIVEAUX, LUS });
}

/** Par axe : la distance du point au centre, de 0 à 1, mesurée à l'écran (null : pas de point). */
const distances = (page) => page.evaluate(() => {
    const svg = document.querySelector('.osg .gp');
    const milieu = (e) => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width }; };
    const bord = milieu(svg.querySelector('circle.gp-grille'));
    return Array.from({ length: svg.querySelectorAll('path.gp-grille').length }, (_, i) => {
        const p = svg.querySelector('[data-gp-axe="' + i + '"]');
        if (!p) return null;
        const m = milieu(p);
        return Math.hypot(m.x - bord.x, m.y - bord.y) / (bord.w / 2);
    });
});

test.describe('Profil › « Forces et défis » : le graphique polaire', () => {
    test.describe.configure({ timeout: 90000 });

    for (const [gc, mot] of [['GC_DEMO', /Tous/], ['GC_DEMO_STD', /Toutes/]]) {
        test('critères 6, 7 et 9 · ' + gc + ' : les points de la lecture réelle ; listes, stockage et rapport inchangés', async ({ page }) => {
            await entrerDansLaDemo(page);
            await choisirLeGroupe(page, gc);
            if (gc === 'GC_DEMO_STD') await poserLesSeuils(page);
            const da = await ouvrirUnProfil(page);
            await expect(bouton(page, 'tous')).toHaveText(mot);
            const voulues = await page.evaluate((d) => window.lireObjetSuivi(d, null, { avecPlaces: true }).objets.map(window.ProfilGraphiquePolaire.distance), da);
            expect(voulues.filter((v) => v !== null).length).toBeGreaterThanOrEqual(3);
            const lues = await distances(page);
            expect(lues.length).toBe(voulues.length);
            voulues.forEach((v, i) => (v === null ? expect(lues[i]).toBeNull() : expect(Math.abs(lues[i] - v), String(i)).toBeLessThan(0.02)));

            // L'élève a sa couleur (Grégoire, 29 déc., 16 h 09) : ni celle des deux seuils, ni celle du texte ; le trait est plein.
            const couleurs = await carte(page).locator('svg.gp').evaluate((svg) => {
                const trait = getComputedStyle(svg.querySelector('.gp-contour'));
                return { eleve: trait.stroke, tirets: trait.strokeDasharray, point: getComputedStyle(svg.querySelector('.gp-point')).fill,
                    seuil: getComputedStyle(svg.querySelector('.gp-seuil')).stroke, texte: getComputedStyle(svg.querySelector('.gp-nom')).fill };
            });
            expect(couleurs.point).toBe(couleurs.eleve);
            expect(couleurs.tirets).toBe('none');
            expect([couleurs.seuil, couleurs.texte]).not.toContain(couleurs.eleve);

            // Le graphique retiré, l'onglet est celui d'avant ; la lecture sans la demande ne porte aucune place.
            const comparaison = await page.evaluate((d) => {
                const rendre = () => { const e = document.createElement('div'); e.innerHTML = window.ProfilForcesDefis.html(d); return e; };
                const rapport = () => window.genererRapportAPI(d);
                const avec = rendre(), rapportAvec = rapport();
                const dessine = avec.querySelectorAll('.osg').length;
                avec.querySelector('.osg').remove();
                const module = window.ProfilGraphiquePolaire;
                delete window.ProfilGraphiquePolaire;
                const sans = rendre(), rapportSans = rapport();
                window.ProfilGraphiquePolaire = module;
                return { dessine, memesListes: avec.innerHTML === sans.innerHTML, memeRapport: JSON.stringify(rapportAvec) === JSON.stringify(rapportSans), longueur: JSON.stringify(rapportAvec).length,
                    places: window.lireObjetSuivi(d).objets.some((o) => 'places' in o) };
            }, da);
            expect(comparaison).toMatchObject({ dessine: 1, memesListes: true, memeRapport: true, places: false });
            expect(comparaison.longueur).toBeGreaterThan(200);

            const avant = await photoDuStockage(page);
            await bouton(page, 'niveau').click();
            await expect(bouton(page, 'niveau')).toHaveAttribute('aria-pressed', 'true');
            await expect(bouton(page, 'niveau')).toBeFocused();
            expect(clesChangees(avant, await photoDuStockage(page))).toEqual([]);
        });
    }

    test('critère 10 : les trois choix se jouent au clic, les listes montrent toujours tout, et le choix suit d’un profil à l’autre', async ({ page }) => {
        await entrerDansLaDemo(page);
        const da = await ouvrirUnProfil(page);
        await poserDouzeCibles(page);
        await bouton(page, 'tous').click();
        const lignes = page.locator('.os-liste tbody tr, .os-sans-repere tbody tr');
        await page.evaluate((d) => { window.afficherProfilComplet(d); window.changerSectionProfil('performance'); window.changerOngletDeveloppement('forces-defis', d); }, da);
        await expect(lignes).toHaveCount(12);
        for (const [choix, axes, points, phrase] of [['niveau', 10, 10, '10 cibles affichées sur 12. 2 sont cachées par ton choix.'],
            ['traces', 9, 8, '9 cibles affichées sur 12. 3 sont cachées par ton choix.'], ['tous', 12, 10, '']]) {
            await bouton(page, choix).click();
            await expect(bouton(page, choix)).toHaveAttribute('aria-pressed', 'true');
            const lues = await distances(page);
            expect([lues.length, lues.filter((v) => v !== null).length]).toEqual([axes, points]);
            await expect(carte(page).locator('.osg-caches')).toHaveText(phrase);
            await expect(lignes).toHaveCount(12);
        }
        await bouton(page, 'traces').click();
        await page.evaluate((d) => { window.afficherProfilComplet(d); window.changerSectionProfil('performance'); window.changerOngletDeveloppement('forces-defis', d); }, da);
        await expect(bouton(page, 'traces')).toHaveAttribute('aria-pressed', 'true');
    });

    test('critère 8 : en mode anonymisé, l’onglet ne laisse paraître ni nom ni DA', async ({ page }) => {
        await entrerDansLaDemo(page);
        const da = await ouvrirUnProfil(page);
        const e = await page.evaluate((d) => { const x = obtenirEtudiantsCoursActif().find((y) => y.da === d); document.body.setAttribute('data-mode', 'anonymisation'); return { nom: x.nom, prenom: x.prenom }; }, da);
        const contenu = await carte(page).evaluate((s) => s.outerHTML);
        [da, e.nom, e.prenom].forEach((mot) => expect(contenu.includes(mot), mot).toBe(false));
    });

    for (const largeur of [820, 1180]) for (const clair of [true, false]) {
        test('critère 11 · ' + largeur + ' px, ' + (clair ? 'clair' : 'sombre') + ' : douze rayons, rien ne déborde ni ne se chevauche', async ({ page }) => {
            await entrerDansLaDemo(page, largeur);
            await page.evaluate((c) => { definirPreference('modeClair', c); document.body.classList.toggle('mode-clair', c); }, clair);
            await ouvrirUnProfil(page);
            await poserDouzeCibles(page);
            await bouton(page, 'tous').click();
            await expect(carte(page).locator('path.gp-grille')).toHaveCount(12);
            if (CAPTURES) {
                await page.setViewportSize({ width: largeur, height: 1600 });   // la carte entière, au-dessus du bandeau de la démo
                await carte(page).scrollIntoViewIfNeeded();
                await carte(page).screenshot({ path: path.join(CAPTURES, 'profil-' + largeur + '-' + (clair ? 'clair' : 'sombre') + '.png') });
                await page.setViewportSize({ width: largeur, height: 820 });
            }
            const m = await carte(page).evaluate((s) => {
                const dans = s.getBoundingClientRect(), svg = s.querySelector('.gp').getBoundingClientRect();
                const textes = Array.from(s.querySelectorAll('.gp text')).map((t) => ({ mot: t.textContent, r: t.getBoundingClientRect(), taille: parseFloat(getComputedStyle(t).fontSize) * svg.width / s.querySelector('.gp').viewBox.baseVal.width }));
                const chevauche = [];
                // Deux lignes voisines d'une même étiquette se touchent par leur boîte : 4 px de tolérance.
                textes.forEach((a, i) => textes.slice(i + 1).forEach((b) => {
                    if (a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 4 && b.r.top < a.r.bottom - 4) chevauche.push(a.mot + ' / ' + b.mot);
                }));
                return {
                    chevauche,
                    hors: textes.filter((t) => t.r.left < svg.left - 1 || t.r.right > svg.right + 1 || t.r.top < svg.top - 1 || t.r.bottom > svg.bottom + 1).map((t) => t.mot),
                    coupes: textes.filter((t) => t.mot.includes('…')).map((t) => t.mot),
                    plusPetit: Math.min(...textes.map((t) => t.taille)),
                    svgDehors: svg.left < dans.left || svg.right > dans.right,
                    boutons: Math.min(...Array.from(s.querySelectorAll('button')).map((b) => b.getBoundingClientRect().height)),
                    page: document.documentElement.scrollWidth - document.documentElement.clientWidth
                };
            });
            expect(m).toMatchObject({ chevauche: [], hors: [], coupes: [], svgDehors: false });
            expect(m.plusPetit).toBeGreaterThanOrEqual(11);
            expect(m.boutons).toBeGreaterThanOrEqual(44);
            expect(m.page).toBeLessThanOrEqual(0);
        });
    }
});
