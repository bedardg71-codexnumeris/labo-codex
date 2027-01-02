import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { versLEtape } from './harness/etapes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// UNE PRATIQUE RESTÉE EN MÉTHODE DU JUGEMENT SOUS UN AUTRE TYPE (4 déc. 2026).
// Passée par « Dénotation » dans la fiche puis rendue à un autre type, elle gardait `calcul_note: { methode:
// 'jugement_global' }` : sa note se calculait comme un jugement (aucune note, ou celle d'un ancien jugement). La source est
// corrigée (banc unitaire : tests/unit/sentinelle-pratique-restee-en-denotation-2026-12-04.test.js) ; ICI, le stock :
//   la fiche le DIT en tête quand elle ouvre une pratique dans cet état ; elle n'écrit rien tant que la personne n'agit
//   pas ; « Réparer cette pratique » la répare, et l'avertissement part.
// Un espace neuf, né en vue simple (deux étudiant·es fictif·ves), jamais la démo.
//
// BREAK-TESTS (4 déc. 2026, arbre restauré ensuite) : l'appel de `poserAvertissementMethodeResteeMat` retiré de
// l'ouverture → « l'avertissement paraît » rouge ; retiré de l'enregistrement → « il part une fois réparée » rouge ; un
// `sauvegarderConfigPratiqueMat()` ajouté à l'ouverture → rouge dès l'avertissement (la pratique se répare seule, il ne paraît plus).

const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i, /net::ERR_FAILED/i,
    /Origin null is not allowed by Access-Control-Allow-Origin/i];
const LISTE = '9990001, Albatros, Ada\n9990002;Baobab;Boréal';
const AVERTISSEMENT = '#mat-avertissement-methode-restee';

const RESTEE = { id: 'p-restee', nom: 'Passée par la dénotation', type: 'sommative', pratiques: ['SOM'], dansBibliotheque: true,
    calcul_note: { methode: 'jugement_global' }, configuration: { objectifs: [{ id: 'c1', nom: 'Lire un texte' }], suggestion: { methode: 'mode' } } };
const SAINE = { id: 'p-saine', nom: 'Cumulative saine', type: 'sommative', pratiques: ['SOM'], dansBibliotheque: true, configuration: {} };
const DENOTATION = { id: 'p-den', nom: 'Dénotation voulue', type: 'denotation', pratiques: ['PAN'], dansBibliotheque: true,
    calcul_note: { methode: 'jugement_global' }, configuration: { type: 'denotation', modeDEN: 'eliminee', objectifs: [{ id: 'c1', nom: 'Lire un texte' }], suggestion: { methode: 'mode' } } };

async function espaceNeuf(page) {
    const erreurs = [];
    const garder = (m) => { if (!patternsAttendus.some((re) => re.test(m))) erreurs.push(m); };
    page.on('console', (m) => { if (m.type() === 'error') garder(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => garder(`pageerror: ${e.message}`));
    page.on('dialog', async (d) => { await d.accept(); });
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.goto(indexHtml);
    await attendreApplication(page);
    await versLEtape(page, 'classe');
    await page.fill('#vs-liste', LISTE);
    await page.locator('[data-action="VueSimple.creerClasse"]').click();
    await expect(page.locator('#simple-classe-contenu .vs-succes')).toBeVisible();
    // ↻ 30 déc. 2026 : une personne nouvelle arrive par l'onglet dans la vue concise ; ce banc juge la vue détaillée, choisie d'avance.
    await page.evaluate(() => window.VuesEcrans.choisir('conception-pratiques-notation', 'detaillee'));
    await page.locator('button[data-onglet="conception"]').click();
    await page.getByRole('button', { name: 'Pratiques', exact: true }).first().click();
    // ↻ #1350 (24 déc. 2026) : l'arrivée dans la page (`initialiserModulePratiquesMateriel`, lancée 100 ms après le
    // toucher par js/navigation.js) remet l'accueil. Le banc ouvrait sa pratique sans l'attendre : sur une machine
    // occupée, l'arrivée passait APRÈS l'ouverture et refermait la fiche (14 rouges sur 15 sous charge, WebKit du
    // nuage ; l'écran à l'échec : l'accueil, la fiche cachée). Le menu des pratiques dessiné dit que l'arrivée est passée.
    await expect(page.locator('#selectionPratiques > *').first()).toBeAttached();
    return erreurs;
}
const enBase = (page) => page.evaluate(() => JSON.stringify(db.getSync(cle('pratiquesConfigurables'), [])));
const ouvrir = async (page, pratique) => {
    await page.evaluate((id) => window.chargerPratiquePourModif(id), pratique.id);
    await expect(page.locator('#mat-titre-pratique')).toHaveText(pratique.nom);
};

test('une pratique restée en méthode du jugement : la fiche le dit, n\'écrit rien, et le geste de la personne la répare', async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: 820, height: 1180 });
    const erreurs = await espaceNeuf(page);
    await page.evaluate(async (pratiques) => {
        db.setSync(cle('pratiquesConfigurables'), (db.getSync(cle('pratiquesConfigurables'), []) || []).concat(pratiques));   // security-ok: pratiques fictives forgées par le banc
        await window.afficherListePratiquesMateriel();
    }, [RESTEE, SAINE, DENOTATION]);
    const avant = await enBase(page);

    // L'avertissement paraît en tête de la fiche, avant ses cartes ; une pratique saine et une dénotation voulue n'en ont pas.
    await ouvrir(page, RESTEE);
    await expect(page.locator(AVERTISSEMENT)).toBeVisible();
    await expect(page.locator(AVERTISSEMENT)).toContainText('Cette pratique calcule encore comme une dénotation.');
    await expect(page.locator(AVERTISSEMENT)).toContainText('Depuis, sa note attend ton jugement au lieu de se calculer');
    await expect(page.locator(AVERTISSEMENT)).toContainText('la note se calculera selon le type affiché. Aucune évaluation n’est modifiée.');
    await expect(page.locator(`${AVERTISSEMENT} [data-action="reparerMethodeResteeMat"]`)).toHaveText('Réparer cette pratique');
    expect(await page.evaluate((s) => document.querySelector('#conteneurEditionPratique').firstElementChild === document.querySelector(s), AVERTISSEMENT)).toBe(true);
    await ouvrir(page, SAINE);
    await expect(page.locator(AVERTISSEMENT)).toBeHidden();
    await ouvrir(page, DENOTATION);
    await expect(page.locator(AVERTISSEMENT)).toBeHidden();
    await ouvrir(page, RESTEE);
    await expect(page.locator(AVERTISSEMENT)).toBeVisible();

    // Rien n'est écrit tant que la personne n'agit pas : trois ouvertures, la base est celle d'avant, octet pour octet.
    expect(await enBase(page)).toBe(avant);
    expect(await page.evaluate((p) => window.methodeDeCalculDeLaPratique(p), RESTEE)).toBe('jugement_global');

    // Le geste : la méthode restée part, la méthode redevient celle du type, l'avertissement part.
    await page.locator(`${AVERTISSEMENT} [data-action="reparerMethodeResteeMat"]`).click();
    await page.waitForFunction(() => !db.getSync(cle('pratiquesConfigurables'), []).find((p) => p.id === 'p-restee').calcul_note);
    await expect(page.locator(AVERTISSEMENT)).toBeHidden();
    const apres = JSON.parse(await enBase(page));
    const reparee = apres.find((p) => p.id === 'p-restee');
    expect(reparee.type).toBe('sommative');
    expect(await page.evaluate((p) => window.methodeDeCalculDeLaPratique(p), reparee)).toBe('moyenne_ponderee');
    expect(await page.evaluate((p) => window.pratiqueResteeEnMethodeDuJugement(p), reparee)).toBe(false);
    // Les autres pratiques ne sont pas touchées, et ce que la pratique portait d'autre reste (ses cibles d'avant).
    expect(apres.find((p) => p.id === 'p-saine')).toEqual(JSON.parse(avant).find((p) => p.id === 'p-saine'));
    expect(apres.find((p) => p.id === 'p-den')).toEqual(JSON.parse(avant).find((p) => p.id === 'p-den'));
    expect(reparee.configuration.objectifs).toEqual(RESTEE.configuration.objectifs);
    // Rouverte, elle ne dit plus rien.
    await ouvrir(page, SAINE);
    await ouvrir(page, reparee);
    await expect(page.locator(AVERTISSEMENT)).toBeHidden();
    expect(erreurs).toEqual([]);
});

// #1350 (24 déc. 2026), LE DÉFAUT QUE LE BANC INSTABLE CACHAIT. L'arrivée dans la page attendait sa liste AVANT de
// remettre l'accueil : une pratique ouverte pendant cette attente voyait sa fiche se refermer. Le lien « Réglages de la
// pratique » du profil ouvre la sienne 50 ms après l'arrivée : il suffisait que la liste prenne plus de 50 ms.
// BREAK-TEST (24 déc. 2026, arbre restauré ensuite) : l'accueil remis APRÈS la liste, comme avant → rouge (« hidden »).
test('une pratique ouverte pendant que la page des pratiques arrive reste ouverte, et le menu la montre', async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: 1180, height: 820 });
    const erreurs = await espaceNeuf(page);
    await page.evaluate(async (pratiques) => {
        db.setSync(cle('pratiquesConfigurables'), (db.getSync(cle('pratiquesConfigurables'), []) || []).concat(pratiques));   // security-ok: pratiques fictives forgées par le banc
        // L'arrivée part, et la pratique s'ouvre aussitôt, sans attendre que l'arrivée ait fini.
        const arrivee = window.initialiserModulePratiquesMateriel();
        await window.chargerPratiquePourModif('p-saine');
        await arrivee;
    }, [SAINE]);
    await expect(page.locator('#mat-titre-pratique')).toHaveText(SAINE.nom);
    await expect(page.locator('#conteneurEditionPratique')).toBeVisible();
    await expect(page.locator('#accueilPratiques')).toBeHidden();
    expect(await page.evaluate(() => document.getElementById('menuPratiques').dataset.ouvert), 'le menu montre la pratique ouverte').toBe('p-saine');
    expect(erreurs).toEqual([]);
});

// 2 janv. 2027 (signalé par Grégoire, 12 h 51) : la pratique ouverte ne restait pas quand on passait d'un onglet de la
// Conception à l'autre, alors qu'une production, une grille et une échelle restent. L'arrivée dans la page refermait la fiche.
// BREAK-TEST (2 janv. 2027) : joué d'abord sur le code d'avant → rouge (le menu revenait à « Aucune pratique ouverte »).
test('la pratique ouverte reste ouverte quand on passe à un autre onglet et qu\'on revient ; fermée ou retirée, elle ne revient pas', async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: 1180, height: 820 });
    const erreurs = await espaceNeuf(page);
    await page.evaluate((pratiques) => {
        db.setSync(cle('pratiquesConfigurables'), (db.getSync(cle('pratiquesConfigurables'), []) || []).concat(pratiques));   // security-ok: pratiques fictives forgées par le banc
    }, [SAINE]);
    // L'aller-retour par les onglets ; l'arrivée dans la page part 100 ms après le clic (navigation.js).
    const arriver = async () => {
        await page.evaluate(() => {
            const vraie = window.initialiserModulePratiquesMateriel;
            window.__arrivee = false;
            window.initialiserModulePratiquesMateriel = async function () {
                window.initialiserModulePratiquesMateriel = vraie;
                await vraie(); window.__arrivee = true;
            };
            naviguerVers('conception', 'pratiques-notation');
        });
        await page.waitForFunction(() => window.__arrivee === true);
    };
    const partir = async () => {
        await page.evaluate(() => naviguerVers('conception', 'grille-criteres'));
        await expect(page.locator('#conception-grille-criteres')).toBeVisible();
    };
    await arriver();
    await page.locator('#menuPratiques').selectOption('p-saine');
    await expect(page.locator('#conteneurEditionPratique')).toBeVisible();

    await partir();
    await arriver();
    await expect(page.locator('#menuPratiques')).toHaveValue('p-saine');
    await expect(page.locator('#conteneurEditionPratique')).toBeVisible();
    await expect(page.locator('#accueilPratiques')).toBeHidden();
    await expect(page.locator('#mat-titre-pratique')).toHaveText(SAINE.nom);

    // Fermée par son bouton : elle ne revient pas.
    await page.evaluate(() => fermerFichePratique());
    await partir();
    await arriver();
    await expect(page.locator('#conteneurEditionPratique')).toBeHidden();
    await expect(page.locator('#accueilPratiques')).toBeVisible();

    // Ouverte, puis sortie de la sélection pendant qu'on est ailleurs : l'accueil, pas une fiche que le menu ne nomme plus.
    await page.locator('#menuPratiques').selectOption('p-saine');
    await expect(page.locator('#conteneurEditionPratique')).toBeVisible();
    await partir();
    await page.evaluate(() => {
        const l = db.getSync(cle('pratiquesConfigurables'), []);
        l.find(p => p.id === 'p-saine').dansBibliotheque = false;
        db.setSync(cle('pratiquesConfigurables'), l);   // security-ok: pratique fictive forgée par le banc
    });
    await arriver();
    await expect(page.locator('#conteneurEditionPratique')).toBeHidden();
    await expect(page.locator('#accueilPratiques')).toBeVisible();
    expect(erreurs).toEqual([]);
});
