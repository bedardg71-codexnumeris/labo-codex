import { test, expect } from '@playwright/test';
import { indexHtml, HORLOGE } from './harness/classe-de-banc.js';
import { attendreApplication } from './harness/attendre-application.js';

// =======================================================================
// UN ONGLET DU SUIVI SE DESSINE À SON OUVERTURE (1.294, lot B, #470 ; 24 déc. 2026)
// =======================================================================
//
// Mesuré avant le lot (démo, tests/mesures/initialisations-au-demarrage.mjs et un profil du processeur) : au
// démarrage, l'Accueil seul est à l'écran, mais la liste des élèves se dessinait trois fois et le Suivi du groupe
// une fois, cachés ; près de la moitié du calcul du démarrage. js/navigation.js les redessine de toute façon à
// chaque ouverture de leur onglet.
//
// Depuis le lot : js/main.js ne les dessine que s'ils sont à l'écran (`sousSectionALEcran`). Ce que le Suivi du
// groupe PRÉPARE (séances, indices A, C et P, patterns) reste fait au démarrage (`preparerDonneesSuiviGroupe`).
// Ce banc tient : rien de dessiné tant que l'onglet est fermé ; les indices écrits quand même ; le même contenu,
// que l'onglet soit ouvert en premier ou en dernier ; après un `db-ready` réémis (un import), l'onglet à l'écran se
// redessine et l'onglet caché reste comme il était.
// Données FICTIVES (la démo fournie).

const texte = (page, id) => page.evaluate((i) => document.getElementById(i).innerText.replace(/\s+/g, ' ').trim(), id);
const lignes = (page) => page.locator('#tbody-suivi-liste tr').count();
async function ouvrir(page, section, sous) {
    await page.evaluate(([s, ss]) => naviguerVers(s, ss), [section, sous]);
    await expect(page.locator('#' + section + '-' + sous)).toBeVisible();
    // Les dessins de navigation.js partent 100 à 150 ms après l'ouverture : chaque banc attend ce qu'il lit.
}
// L'horodatage du Suivi du groupe : vide dans la page, posé par chaque dessin (`chargerTableauBordApercu`).
const suiviGroupeDessine = (page) => expect(page.locator('#tdb-horodatage')).not.toBeEmpty();

test.beforeEach(async ({ page }) => {
    page.on('dialog', (d) => d.accept().catch(() => {}));
    await page.clock.setFixedTime(HORLOGE);
    await page.setViewportSize({ width: 1180, height: 820 });
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(() => window.activerModeDemo());
    await expect.poll(() => page.evaluate(() => (obtenirDonneesSelonMode('groupeEtudiants') || []).length), { timeout: 30000 }).toBeGreaterThan(5);
    await attendreApplication(page);
    // L'état d'avant le rechargement ne doit rien prêter au banc : les indices sont retirés, le démarrage les refait.
    await page.evaluate(async () => { db.removeSync(cle('indicesAssiduite')); db.removeSync(cle('indicesCP')); await db.flush(); });
    await page.reload();
    await attendreApplication(page);
});

test('au démarrage : ni la liste ni le Suivi du groupe ne sont dessinés, les indices sont écrits', async ({ page }) => {
    await expect(page.locator('#section-accueil')).toBeVisible();
    expect(await lignes(page), 'la liste des élèves, cachée, n’est pas dessinée').toBe(0);
    expect(await page.locator('#suivi-groupe canvas').evaluateAll((l) => l.filter((c) => c.getAttribute('style')).length), 'aucun graphique monté').toBe(0);
    expect(await page.locator('#tdb-horodatage').count()).toBe(1);
    await expect(page.locator('#tdb-horodatage'), 'le Suivi du groupe, caché, n’est pas dessiné').toBeEmpty();
    // Ce que le Suivi du groupe prépare est fait quand même : d'autres écrans le lisent.
    const indices = await page.evaluate(() => ({
        a: Object.keys(obtenirDonneesSelonMode('indicesAssiduite') || {}).length,
        cp: Object.keys(obtenirDonneesSelonMode('indicesCP') || {}).length
    }));
    expect(indices.a, 'indices A écrits au démarrage').toBeGreaterThan(0);
    expect(indices.cp, 'indices C et P écrits au démarrage').toBeGreaterThan(0);
});

test('ouvert en premier ou en dernier, un onglet du Suivi donne le même contenu', async ({ page }) => {
    // ↻ #1422 : à 1180 px, la liste d'un seul groupe tient sans défiler ; à 1000 px, l'avis paraît.
    await page.setViewportSize({ width: 1000, height: 820 });
    const eleves = await page.evaluate(() => obtenirEtudiantsCoursActif().filter((e) => !estEtudiantExclu(e)).length);

    await ouvrir(page, 'suivi', 'liste');
    await expect.poll(() => lignes(page)).toBe(eleves);
    await expect(page.locator('#liste-msg-debordement')).toBeVisible();   // 12 colonnes à 1000 px : l'avis fait partie du contenu
    const listeEnPremier = await texte(page, 'suivi-liste');
    expect(await lignes(page)).toBe(eleves);

    await ouvrir(page, 'evaluations', 'liste');
    await ouvrir(page, 'conception', 'productions');
    await ouvrir(page, 'suivi', 'groupe');
    await suiviGroupeDessine(page);
    // Le dessin fait à la demande, comme le démarrage le faisait avant le lot : le même contenu.
    await page.evaluate(() => chargerTableauBordApercu());
    const groupeEnDernier = await texte(page, 'suivi-groupe');
    expect(groupeEnDernier.length).toBeGreaterThan(500);
    await expect.poll(() => texte(page, 'suivi-groupe'), { message: 'le dessin de l’ouverture et le dessin à la demande' }).toBe(groupeEnDernier);

    // L'autre ordre, après un rechargement.
    await page.reload();
    await attendreApplication(page);
    await ouvrir(page, 'suivi', 'groupe');
    await suiviGroupeDessine(page);
    await expect.poll(() => texte(page, 'suivi-groupe'), { message: 'Suivi du groupe ouvert en premier' }).toBe(groupeEnDernier);
    await ouvrir(page, 'evaluations', 'liste');
    await ouvrir(page, 'suivi', 'liste');
    // (L'avis « Le tableau dépasse l'écran » se pose un instant après le dessin : la comparaison l'attend.)
    await expect.poll(() => texte(page, 'suivi-liste'), { message: 'liste ouverte en dernier' }).toBe(listeEnPremier);
    expect(await lignes(page)).toBe(eleves);
});

test('db-ready réémis (un import) : l’onglet à l’écran se redessine, l’onglet caché reste comme il était', async ({ page }) => {
    const reemettre = async () => {
        await page.evaluate(() => { window.demarrageTermine = false; window.dispatchEvent(new CustomEvent('db-ready', { detail: { banc: true } })); });
        await page.waitForFunction(() => window.demarrageTermine === true);
        await page.evaluate(() => new Promise((fin) => setTimeout(fin, 0)));
    };
    await ouvrir(page, 'suivi', 'liste');
    await expect.poll(() => lignes(page)).toBeGreaterThan(5);
    const marquer = () => page.evaluate(() => document.querySelector('#tbody-suivi-liste tr').setAttribute('data-banc', 'avant'));
    const marque = () => page.locator('#tbody-suivi-liste tr[data-banc="avant"]').count();

    await marquer();
    await reemettre();
    expect(await marque(), 'à l’écran : redessinée').toBe(0);
    expect(await lignes(page)).toBeGreaterThan(5);

    await marquer();
    await page.evaluate(() => afficherSection('accueil'));
    await expect(page.locator('#suivi-liste')).toBeHidden();
    await reemettre();
    expect(await marque(), 'cachée : laissée telle quelle').toBe(1);
    // À sa prochaine ouverture, elle se redessine.
    await ouvrir(page, 'suivi', 'liste');
    await expect.poll(marque).toBe(0);
});
