import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { attendreRepos, suivreLesReactions } from './harness/attendre-repos.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// #1118 — SOLO ET RàI ÉTEINTS AU DÉPART (1.288, lot A) — DANS LA VRAIE PAGE, PAR LE GESTE.
// Décision de Grégoire du 19 oct. 2026 ; QF1 et les mots des invitations validés le 22 déc. 2026.
// Consigne : plans de travail/CONSIGNE-2026-12-22-premiers-pas.md, lot A.
//
//   1. installation neuve : les deux cases décochées ; une case voisine touchée n'allume rien ;
//   2. installation d'avant la 1.288 (un trimestre réel, clés absentes) : allumées au démarrage, une fois ;
//   3. démo : lues allumées sans rien écrire ; la sortie de la démo rend le défaut éteint ;
//   4. RàI éteint : l'invitation à la place des barres, « Voir le réglage » mène à la case, « Ne plus proposer » ;
//      l'onglet Accompagnement du profil reste, sans la carte RàI ;
//   5. SOLO éteint : l'invitation à la place de la carte SOLO ; le titre de la barre perd « (SOLO) ».
//
// Les règles pures sont dans tests/unit/sentinelle-1118-solo-rai-eteints.test.js.
// CAPTURES_1118=<dossier> écrit les captures pour Grégoire (1180 × 820 et 820 × 1180, clair et sombre).

const CAPTURES = process.env.CAPTURES_1118;
const DRAPEAU = 'migrationPrefs_1118_defauts_eteints';
const INVITATION_RAI = '#conteneur-indicateurs-apprentissage .invitation-outil[data-invitation="rai"]';
const INVITATION_SOLO = '#profil-contenu-dynamique .profil-carte-invitation .invitation-outil[data-invitation="solo"]';

async function ouvrirVierge(page, largeur = 1180, hauteur = 820) {
    page.on('dialog', (d) => d.dismiss());
    await suivreLesReactions(page);
    await page.setViewportSize({ width: largeur, height: hauteur });
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
}

async function entrerDansLaDemo(page) {
    await page.evaluate(async () => { await window.activerModeDemo(); });
    await attendreRepos(page);
}

const prefsEcrites = (page) => page.evaluate(() => JSON.parse(JSON.stringify(db.getSync('preferencesUtilisateur', {}) || {})));
const lue = (page, nom) => page.evaluate((n) => obtenirPreference(n), nom);

/** Le geste : la vraie case de Suivi › Dépistage, son `change` part vers `sauvegarderPreferencesV2`. */
async function cocher(page, id, actif) {
    await page.evaluate(() => naviguerVers('suivi', 'depistage'));
    await attendreRepos(page);
    await page.evaluate(({ id, actif }) => {
        const c = document.getElementById(id);
        c.checked = actif;
        c.dispatchEvent(new Event('change', { bubbles: true }));
    }, { id, actif });
    await attendreRepos(page);
}

async function ouvrirSuiviDuGroupe(page) {
    await page.evaluate(() => { afficherSection('suivi'); afficherSousSection('suivi-groupe'); chargerTableauBordApercu(); });
    await attendreRepos(page);
}

async function ouvrirAccompagnement(page) {
    const da = await page.evaluate(() => obtenirEtudiantsCoursActif().find((e) => !estEtudiantExclu(e)).da);
    await page.evaluate((da) => { tbNavigerVersProfil(da); changerSectionProfil('accompagnement'); }, da);
    await attendreRepos(page);
    return da;
}

test('#1118 · installation neuve : RàI et SOLO éteints, les cases décochées, une case voisine n\'allume rien', async ({ page }) => {
    test.setTimeout(120000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e)));
    await ouvrirVierge(page);

    expect(await lue(page, 'activerRai')).toBe(false);
    expect(await lue(page, 'afficherDescriptionsSOLO')).toBe(false);
    expect(await page.evaluate((d) => db.getSync(d, null), DRAPEAU), 'le drapeau est posé dès le premier démarrage').toBe(true);

    await page.evaluate(() => naviguerVers('suivi', 'depistage'));
    await attendreRepos(page);
    await expect(page.locator('#v2-pref-rai')).not.toBeChecked();
    await expect(page.locator('#v2-pref-solo')).not.toBeChecked();

    // La case voisine : « Indicateurs visuels des seuils ». Tout le panneau s'écrit, sauf RàI et SOLO.
    await cocher(page, 'v2-pref-seuils-visuels', false);
    const ecrites = await prefsEcrites(page);
    expect(ecrites.afficherSeuilsVisuels).toBe(false);
    expect('activerRai' in ecrites, 'RàI ne s\'écrit pas sans geste').toBe(false);
    expect('afficherDescriptionsSOLO' in ecrites, 'SOLO ne s\'écrit pas sans geste').toBe(false);

    // Le geste, lui, écrit ; et il tient après un rechargement.
    await cocher(page, 'v2-pref-rai', true);
    expect((await prefsEcrites(page)).activerRai).toBe(true);
    await page.evaluate(() => db.flush());
    await page.reload();
    await attendreApplication(page);
    expect(await lue(page, 'activerRai')).toBe(true);
    expect(await lue(page, 'afficherDescriptionsSOLO')).toBe(false);
    expect(erreurs).toEqual([]);
});

test('#1118 · installation d\'avant la 1.288 : un trimestre réel et les clés absentes, allumées au démarrage ; un `false` choisi reste', async ({ page }) => {
    test.setTimeout(120000);
    await ouvrirVierge(page);
    // Le stock d'avant : un trimestre réel, SOLO éteint par choix, RàI jamais touché, pas de drapeau.
    await page.evaluate(async (drapeau) => {
        db.setSync('trimestres', [{ id: 'h2027', nom: 'Hiver 2027', dateCreation: '2026-12-01', actif: true }]);
        db.setSync('preferencesUtilisateur', { afficherDescriptionsSOLO: false });
        db.removeSync(drapeau);
        await db.flush();
    }, DRAPEAU);
    await page.reload();
    await attendreApplication(page);

    expect(await prefsEcrites(page)).toMatchObject({ activerRai: true, afficherDescriptionsSOLO: false });
    expect(await page.evaluate((d) => db.getSync(d, null), DRAPEAU)).toBe(true);
    await page.evaluate(() => naviguerVers('suivi', 'depistage'));
    await attendreRepos(page);
    await expect(page.locator('#v2-pref-rai')).toBeChecked();
    await expect(page.locator('#v2-pref-solo')).not.toBeChecked();

    // Une fois seulement : RàI décoché par geste, le démarrage suivant ne le rallume pas.
    await cocher(page, 'v2-pref-rai', false);
    await page.evaluate(() => db.flush());
    await page.reload();
    await attendreApplication(page);
    expect(await lue(page, 'activerRai')).toBe(false);
});

test('#1118 · démo : RàI et SOLO lus allumés sans rien écrire ; la sortie rend le défaut éteint', async ({ page }) => {
    test.setTimeout(180000);
    await ouvrirVierge(page);
    await entrerDansLaDemo(page);

    expect(await lue(page, 'activerRai')).toBe(true);
    expect(await lue(page, 'afficherDescriptionsSOLO')).toBe(true);
    await page.evaluate(() => naviguerVers('suivi', 'depistage'));
    await attendreRepos(page);
    await expect(page.locator('#v2-pref-rai')).toBeChecked();
    await expect(page.locator('#v2-pref-solo')).toBeChecked();

    // Une case voisine touchée dans la démo : les deux cases sont cochées à l'écran, rien ne s'écrit pour elles.
    await cocher(page, 'v2-pref-seuils-visuels', false);
    const ecrites = await prefsEcrites(page);
    expect('activerRai' in ecrites).toBe(false);
    expect('afficherDescriptionsSOLO' in ecrites).toBe(false);

    // Ce que la démo montre : les barres, aucune invitation ; l'Accompagnement avec ses trois cartes.
    await ouvrirSuiviDuGroupe(page);
    await expect(page.locator('#conteneur-indicateurs-apprentissage .barre-rai-container')).toBeVisible();
    await expect(page.locator(INVITATION_RAI)).toHaveCount(0);
    await ouvrirAccompagnement(page);
    await expect(page.locator('#profil-contenu-dynamique [data-tooltip="profil-accomp-rai"]')).toBeVisible();
    await expect(page.locator('#profil-contenu-dynamique [data-tooltip="profil-accomp-solo"]')).toBeVisible();

    await page.evaluate(async () => { await window.desactiverModeDemo(); });
    await attendreRepos(page);
    expect(await lue(page, 'activerRai')).toBe(false);
    expect(await lue(page, 'afficherDescriptionsSOLO')).toBe(false);
});

test('#1118 · RàI éteint : l\'invitation à la place des barres ; l\'onglet Accompagnement reste, sans la carte RàI', async ({ page }) => {
    test.setTimeout(180000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e)));
    await ouvrirVierge(page);
    await entrerDansLaDemo(page);
    await cocher(page, 'v2-pref-rai', false);

    await ouvrirSuiviDuGroupe(page);
    const invitation = page.locator(INVITATION_RAI);
    await expect(invitation).toBeVisible();
    await expect(invitation.locator('.invitation-outil-texte')).toHaveText('Luciole peut repérer les étudiant·es qui auraient besoin d\'aide, d\'après leur note du cours à ce jour et leurs critères en difficulté. Ce dépistage adapte le modèle de la Réponse à l\'intervention (RàI). L\'activer ne change aucune note.');
    await expect(page.locator('#conteneur-indicateurs-apprentissage .barre-rai-container, #conteneur-indicateurs-apprentissage .barre-patterns-container')).toHaveCount(0);
    expect(await invitation.locator('button').allTextContents()).toEqual(['Voir le réglage', 'Ne plus proposer']);

    // Le profil : l'onglet est là, ses cartes aussi, sauf celle de la RàI (QF1).
    await ouvrirAccompagnement(page);
    await expect(page.locator('#suivi-profil button', { hasText: /^Accompagnement$/ })).toBeVisible();
    await expect(page.locator('#profil-contenu-dynamique [data-tooltip="profil-accomp-contexte"]')).toBeVisible();
    await expect(page.locator('#profil-contenu-dynamique [data-tooltip="profil-accomp-solo"]')).toBeVisible();
    await expect(page.locator('#profil-contenu-dynamique [data-tooltip="profil-accomp-rai"]')).toHaveCount(0);
    await expect(page.locator('#profil-contenu-dynamique [data-tooltip="profil-confidentiel"]')).toBeVisible();
    expect(await page.evaluate(() => document.getElementById('profil-contenu-dynamique').innerText)).not.toMatch(/Niveau [123]\b.*(Universel|Préventif|Intensif)/);

    // « Voir le réglage » : une porte vers LA case, jamais un second réglage.
    await ouvrirSuiviDuGroupe(page);
    await invitation.locator('button', { hasText: 'Voir le réglage' }).click();
    await expect(page.locator('#suivi-depistage')).toBeVisible();
    await expect(page.locator('#v2-pref-rai')).toBeInViewport();
    expect(await lue(page, 'activerRai'), 'la porte n\'allume rien').toBe(false);

    // Rallumé par la case : les barres reviennent, l'invitation part.
    await cocher(page, 'v2-pref-rai', true);
    await ouvrirSuiviDuGroupe(page);
    await expect(page.locator('#conteneur-indicateurs-apprentissage .barre-rai-container')).toBeVisible();
    await expect(invitation).toHaveCount(0);

    // « Ne plus proposer » : sa préférence, et l'invitation ne revient pas.
    await cocher(page, 'v2-pref-rai', false);
    await ouvrirSuiviDuGroupe(page);
    await invitation.locator('button', { hasText: 'Ne plus proposer' }).click();
    await expect(invitation).toHaveCount(0);
    expect(await prefsEcrites(page)).toMatchObject({ activerRai: false, invitationRaiMasquee: true });
    await ouvrirSuiviDuGroupe(page);
    await expect(invitation).toHaveCount(0);
    expect(erreurs).toEqual([]);
});

test('#1118 · SOLO éteint : l\'invitation à la place de la carte SOLO ; le titre de la barre perd « (SOLO) »', async ({ page }) => {
    test.setTimeout(180000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e)));
    await ouvrirVierge(page);
    await entrerDansLaDemo(page);

    // Témoin : SOLO allumé, le titre dit « (SOLO) ».
    await ouvrirSuiviDuGroupe(page);
    const titre = page.locator('#conteneur-indicateurs-apprentissage .barre-patterns-container h4.tb-titre-metrique');
    await expect(titre).toHaveText('Structure des apprentissages fondamentaux (SOLO)');
    await expect(titre).toHaveAttribute('data-tooltip', 'tdb-patterns');

    await cocher(page, 'v2-pref-solo', false);
    await ouvrirSuiviDuGroupe(page);
    await expect(titre).toHaveText('Structure des apprentissages fondamentaux');
    await expect(titre).toHaveAttribute('data-tooltip', 'tdb-patterns-sans-solo');

    await ouvrirAccompagnement(page);
    const invitation = page.locator(INVITATION_SOLO);
    await expect(invitation).toBeVisible();
    await expect(invitation.locator('.invitation-outil-texte')).toHaveText('Luciole peut décrire comment l\'étudiant·e relie ses idées dans ses productions, d\'après la taxonomie SOLO. L\'activer ajoute un menu à chaque critère de tes grilles. Les critères créés avant portent « Aucun » : le dépistage ne les surveillera plus tant que tu n\'auras pas choisi leur niveau.');
    expect(await invitation.locator('button').allTextContents()).toEqual(['Voir le réglage', 'Voir mes grilles', 'Ne plus proposer']);
    await expect(page.locator('#profil-contenu-dynamique [data-tooltip="profil-accomp-solo"]')).toHaveCount(0);
    await expect(page.locator('#profil-contenu-dynamique [data-tooltip="profil-accomp-rai"]')).toBeVisible();

    await invitation.locator('button', { hasText: 'Voir mes grilles' }).click();
    await expect(page.locator('#conception-grille-criteres')).toBeVisible();

    await ouvrirAccompagnement(page);
    await invitation.locator('button', { hasText: 'Voir le réglage' }).click();
    await expect(page.locator('#suivi-depistage')).toBeVisible();
    await expect(page.locator('#v2-pref-solo')).toBeInViewport();

    await ouvrirAccompagnement(page);
    await invitation.locator('button', { hasText: 'Ne plus proposer' }).click();
    await expect(page.locator('#profil-contenu-dynamique .profil-carte-invitation')).toHaveCount(0);
    expect(await prefsEcrites(page)).toMatchObject({ afficherDescriptionsSOLO: false, invitationSoloMasquee: true });
    await ouvrirAccompagnement(page);
    await expect(page.locator('#profil-contenu-dynamique .profil-carte-invitation')).toHaveCount(0);
    expect('invitationRaiMasquee' in (await prefsEcrites(page)), 'une préférence par invitation').toBe(false);
    expect(erreurs).toEqual([]);
});

// ─── Captures pour Grégoire (CAPTURES_1118=<dossier>) ─────────────────────────────────────
for (const [largeur, hauteur] of [[1180, 820], [820, 1180]]) {
    for (const clair of [true, false]) {
        test(`captures · ${largeur} × ${hauteur}, ${clair ? 'clair' : 'sombre'}`, async ({ page }) => {
            test.skip(!CAPTURES, 'CAPTURES_1118 non défini');
            test.setTimeout(180000);
            await ouvrirVierge(page, largeur, hauteur);
            await entrerDansLaDemo(page);
            await cocher(page, 'v2-pref-rai', false);
            await cocher(page, 'v2-pref-solo', false);
            await page.evaluate((c) => { document.body.classList.toggle('mode-clair', c); }, clair);
            const suffixe = `${largeur}-${clair ? 'clair' : 'sombre'}`;
            await ouvrirSuiviDuGroupe(page);
            await page.locator(INVITATION_RAI).scrollIntoViewIfNeeded();
            await page.screenshot({ path: path.join(CAPTURES, `invitation-rai-suivi-groupe-${suffixe}.png`) });
            await ouvrirAccompagnement(page);
            await page.locator(INVITATION_SOLO).scrollIntoViewIfNeeded();
            await page.screenshot({ path: path.join(CAPTURES, `invitation-solo-profil-${suffixe}.png`) });
            await cocher(page, 'v2-pref-rai', true);
            await page.evaluate((c) => { document.body.classList.toggle('mode-clair', c); }, clair);
            await ouvrirSuiviDuGroupe(page);
            await page.locator('#conteneur-indicateurs-apprentissage .barre-patterns-container').scrollIntoViewIfNeeded();
            await page.screenshot({ path: path.join(CAPTURES, `barre-sans-solo-${suffixe}.png`) });
        });
    }
}
