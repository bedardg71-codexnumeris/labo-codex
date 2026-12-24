import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// 11 déc. 2026 — SERVICES D'AIDE : LE PARCOURS « OUVRIR TON SERVICE » JOUÉ DANS UN CENTRE D'AIDE
//
// Textes : plans de travail/TEXTES-2026-12-10-services-d-aide.md, P1 à P11 (validés par Grégoire le 11 déc. à 8 h 47).
//
// Le défaut constaté en jouant le parcours : au centre d'aide, ses bulles citaient les mots d'un service adapté
// (« Ajouter un processus », « épisode de service », « Écris le besoin auquel elle répond ») alors que l'écran dit
// « Ajouter un besoin », « Ce trimestre », et que le besoin s'y coche.
//
// Ce banc joue les dix bulles dans un centre d'aide, depuis un espace vide, et tient trois choses :
//   1. chaque bulle dit ses phrases du centre d'aide, mot pour mot ;
//   2. aucune bulle, une fois le service créé, ne dit « processus » ni « épisode » ;
//   3. chaque libellé qu'une bulle demande de cliquer (« Clique sur « … » ») est le nom d'un bouton à l'écran.
// Les bulles d'un service adapté restent tenues par ortho-parcours-ouvrir-ton-service.spec.js.
//
// CE QUE CE BANC NE COUVRE PAS : la place des bulles (tenue par le banc des services adaptés, mêmes étapes), les autres
// tailles d'écran, WebKit (jugé sur le Mac). Élèves, besoin et intervention fictifs.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const net = (s) => String(s || '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const bulle = (page) => page.locator('#parcours-bulle');
const vue = (page) => page.locator('#orthopedagogie-hote');

/** La bulle n, posée sous son titre : son texte, et la preuve que ce qu'elle fait cliquer porte ce nom à l'écran. */
async function bulleN(page, n, titre, { apresService = true } = {}) {
    await expect(bulle(page).locator('.parcours-bulle-rang')).toContainText(`${n} sur 10`);
    await expect(bulle(page).locator('.parcours-bulle-titre')).toHaveText(titre);
    return lireBulle(page, apresService);
}

async function lireBulle(page, apresService = true) {
    // La bulle posée : deux lectures identiques de suite, non vides (elle se récrit quand un formulaire s'ouvre).
    let texte = '', avant = null;
    await expect.poll(async () => {
        texte = net(await bulle(page).innerText());
        const pose = texte !== '' && texte === avant;
        avant = texte;
        return pose;
    }, { intervals: [300], timeout: 10000 }).toBe(true);
    if (apresService) {
        expect(texte, 'une bulle du centre d\'aide ne dit pas « processus »').not.toMatch(/processus/i);
        expect(texte, 'une bulle du centre d\'aide ne dit pas « épisode »').not.toMatch(/épisode/i);
    }
    const aCliquer = [...texte.matchAll(/Clique sur « ([^»]+?) »/g)].map((m) => m[1]);
    const boutons = (await page.locator('button:visible, summary:visible').allInnerTexts()).map(net);
    // Le nom entier d'un bouton ; pour un repli (« 1 trace »), son nom sans le triangle qui le précède.
    for (const libelle of aCliquer) {
        expect(boutons.some((b) => b === libelle || b.endsWith(' ' + libelle)), `« ${libelle} » est le nom d'un bouton à l'écran (${boutons.join(' | ')})`).toBe(true);
    }
    return texte;
}

test.describe('Parcours « Ouvrir ton service » — dans un centre d\'aide, à 1180 × 820', () => {
    test.use({ viewport: { width: 1180, height: 820 } });

    test('les dix bulles disent « besoin » et « trimestre », et ce qu\'elles font cliquer existe à l\'écran', async ({ page }) => {
        await page.clock.setFixedTime(new Date('2026-12-03T10:00:00'));
        await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
        await page.goto(indexHtml);
        await attendreApplication(page);
        await page.locator('#entete-menu-bouton').click();
        await page.locator('#menu-ortho-vue').click();
        await page.locator('input[name="rencontres-typeService"][value="centre-aide"]').check();
        await page.locator('#ortho-offre-parcours').getByRole('button', { name: 'Commencer le parcours' }).click();

        let t = await bulleN(page, 1, 'Ton service', { apresService: false });
        expect(t).toContain('Ouvrir ton service · Nous faisons');
        expect(t).toContain('Tu es à l\'écran qui crée ton service.');
        await bulle(page).getByRole('button', { name: 'Continuer' }).click();

        await bulleN(page, 2, 'Trois choses', { apresService: false });
        await page.locator('#rencontres-dateDebut').fill('2026-08-24');
        await page.locator('#rencontres-dateFin').fill('2026-12-18');
        await page.locator('#rencontres-nomService').fill('Aide en lecture (fictif)');
        await page.locator('#rencontres-eleves').fill('Zoé Tremblay-Fictif\n2612345 ; Inventé ; Yan');
        await expect(bulle(page).locator('.parcours-bulle-ligne--geste:not(.est-faite)')).toHaveText('Clique sur « Créer mon service »');
        await page.locator('[data-action="creerMonService"]').click();

        // P1, P2 : le besoin, et le bouton sous le nom qu'il porte au centre d'aide.
        t = await bulleN(page, 3, 'Un besoin');
        expect(t).toContain('Un besoin est ce que tu suis chez l\'étudiant·e au fil du temps, par exemple « Réviser son texte ».');
        expect(t).toContain('Clique sur « Ajouter un besoin »');
        await vue(page).getByRole('button', { name: 'Ajouter un besoin' }).click();
        // P3
        await expect(bulle(page)).toContainText('Écris le nom du besoin, par exemple');
        t = await lireBulle(page);
        expect(t).toContain('Clique sur « Enregistrer le besoin »');
        await vue(page).locator('#ortho-processus-nom').fill('Dégager l\'idée principale (fictif)');
        await vue(page).getByRole('button', { name: 'Enregistrer le besoin' }).click();

        // P4, P5
        t = await bulleN(page, 4, 'L\'échelle');
        await expect(bulle(page).locator('.parcours-bulle-confirme')).toHaveText('C\'est fait : ton besoin est enregistré.');
        expect(t).toContain('Un niveau dit où en est l\'étudiant·e pour un besoin, du plus bas au plus haut.');
        await bulle(page).getByRole('button', { name: 'Continuer' }).click();

        await bulleN(page, 5, 'Un dossier');
        await vue(page).locator('#ortho-eleves-sans-dossier .ortho-ligne', { hasText: 'Zoé Tremblay-Fictif' }).getByRole('button', { name: 'Ouvrir le dossier' }).click();

        // P6 : le trimestre, pas l'épisode de service.
        t = await bulleN(page, 6, 'Une intervention');
        expect(t).toContain('à la section « Ce trimestre »');
        expect(t).toContain('Ce que tu inscris se range dans le trimestre en cours.');
        await vue(page).getByRole('button', { name: 'Ajouter une intervention' }).click();
        // P7 : le besoin se COCHE ; le geste se fait à la coche, sans rien écrire dans « Précision ».
        const gesteBesoin = bulle(page).locator('.parcours-bulle-ligne', { hasText: 'Coche le besoin auquel elle répond' });
        await expect(gesteBesoin).toBeVisible();
        await expect(bulle(page)).not.toContainText('Écris le besoin auquel elle répond');
        await vue(page).locator('#ortho-intervention-nom').fill('Lecture guidée (fictif)');
        await expect(gesteBesoin).not.toHaveClass(/est-faite/);
        await vue(page).locator('#ortho-form-intervention [data-ortho-besoin]').first().check();
        await expect(gesteBesoin).toHaveClass(/est-faite/);
        await expect(vue(page).locator('#ortho-intervention-besoin')).toHaveValue('');
        await lireBulle(page);
        await vue(page).getByRole('button', { name: 'Ajouter l\'intervention' }).click();

        t = await bulleN(page, 7, 'Une séance');
        expect(t).toContain('Tu es toujours dans la section « Ce trimestre ».');
        // 1.291, lot B (M14 et M18, validés par Grégoire le 23 déc. 2026) : dans un centre d'aide, la bulle dit
        // « étudiant·e », le mot de l'écran, jamais « élève » ; et elle dit qu'une séance se corrige ou se retire (1.290).
        expect(t).toContain('Une séance est un moment de travail avec l\'étudiant·e.');
        expect(t).toContain('Une erreur ? Tu pourras corriger la séance ou la retirer : retirée, elle reste au dossier, barrée. Tu peux la reprendre.');
        expect(t).not.toMatch(/élève/);
        await vue(page).getByRole('button', { name: 'Inscrire une séance' }).click();
        await vue(page).locator('#ortho-seance-intervention').selectOption({ label: 'Lecture guidée (fictif)' });
        await vue(page).locator('#ortho-seance-description').fill('Lecture d\'un extrait (fictif).');
        await lireBulle(page);
        await vue(page).getByRole('button', { name: 'Inscrire la séance' }).click();

        // P8, P9
        t = await bulleN(page, 8, 'Une observation');
        expect(t).toContain('Tu es devant la séance, dans le même trimestre.');
        await vue(page).getByRole('button', { name: 'Inscrire une observation dans cette séance' }).click();
        await expect(bulle(page)).toContainText('Choisis un besoin');
        await vue(page).locator('#ortho-observation-processus').selectOption({ label: 'Dégager l\'idée principale (fictif)' });
        await vue(page).locator('#ortho-observation-niveau').selectOption({ index: 1 });
        await lireBulle(page);
        await vue(page).getByRole('button', { name: 'Inscrire l\'observation' }).click();

        // P10
        t = await bulleN(page, 9, 'Les traces');
        expect(t).toContain('Tu es dans la section « Besoins »');
        expect(t).toContain('Chaque besoin montre le dernier niveau que tu as inscrit.');
        await vue(page).locator('details.ortho-traces > summary').click();

        // P11
        t = await bulleN(page, 10, 'Ton dossier, relu');
        expect(t).toContain('Le trimestre montre ton intervention, sa séance et ton observation.');
        // 1.291, lot B (M17) : où trouver la suite, dans les mots du centre d'aide ; et le lieu dit « l'étudiant·e ».
        expect(t).toContain('Pour la suite : le bilan d\'un·e étudiant·e se prépare depuis son dossier et celui du service a son propre écran. Une visite sans dossier s\'inscrit sous « Rencontres ponctuelles », à l\'onglet des dossiers.');
        expect(t).toContain('Tu es dans le dossier de l\'étudiant·e.');
        expect(t).toContain('d\'ouvrir le dossier d\'un·e étudiant·e');
        expect(t).not.toMatch(/élève|Codes/);
        await bulle(page).getByRole('button', { name: 'Terminer' }).click();
        await expect(bulle(page)).toBeHidden();
    });
});
