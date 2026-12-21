import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racine, 'index.html');

// 21 déc. 2026 — « PRÉPARER TA PRATIQUE AVEC UNE IA », dans l'application réelle (consigne « bouton du skill de
// pratique »). L'unitaire (sentinelle-skill-pratique-notation) juge le texte, le zip et la copie un à un ; ici,
// l'écran : la zone est dans l'accueil de Conception › Pratiques, le vrai bouton télécharge un .zip qui contient
// le dossier du skill et son SKILL.md, l'autre met le même texte au presse-papier, chacun dit son mot, la zone part
// avec l'accueil quand une pratique s'ouvre, et rien n'est écrit dans le stockage. La référence est la copie de
// tests/fixtures/skills/ (voir l'unitaire pour la raison).
const reference = readFileSync(path.join(racine, 'tests', 'fixtures', 'skills', 'accompagner-pratique-de-notation-v2.md'));

async function ouvrirPratiques(page) {
    await page.goto(indexHtml);
    await page.waitForFunction(() => window.dbReady === true && window.SkillPratiqueNotation
        && typeof window.afficherSection === 'function', null, { timeout: 20000 });
    await page.evaluate(() => {
        window.afficherSection('conception');
        window.afficherSousSection('conception-pratiques-notation');
    });
    await expect(page.locator('#accueilSkillPratique')).toBeVisible();
}

const dernierMot = (page) => page.locator('.notification-succes').last();

test.describe('Skill de pratique · la zone de l\'accueil de Conception › Pratiques', () => {
    test('la zone est dans l\'accueil, avec ses mots, et ses deux boutons se touchent (1180 × 820 et 820 × 1180)', async ({ page }) => {
        await ouvrirPratiques(page);
        const zone = page.locator('#accueilPratiques #accueilSkillPratique');
        await expect(zone.locator('h3')).toHaveText('Préparer ta pratique avec une IA');
        await expect(zone.locator('p')).toHaveText('Ce guide t\'accompagne avec l\'IA de ton choix : une question à la fois, elle t\'aide à fixer tes cibles, tes critères et ta famille de pratiques. Il ne contient aucune de tes données. L\'assistant de pratique prend ensuite le relais pour les réglages.');
        await expect(zone.locator('button')).toHaveText(['Pour Claude (.zip)', 'Pour une autre IA (copier le texte)']);

        for (const taille of [{ width: 1180, height: 820 }, { width: 820, height: 1180 }]) {
            await page.setViewportSize(taille);
            const m = await page.evaluate(() => {
                const boutons = [...document.querySelectorAll('#accueilSkillPratique button')];
                boutons[0].scrollIntoView({ block: 'center' });
                return {
                    deborde: document.documentElement.scrollWidth > window.innerWidth,
                    boutons: boutons.map((b) => { const r = b.getBoundingClientRect(); return { h: r.height, gauche: r.left, droite: r.right }; }),
                    vw: window.innerWidth
                };
            });
            expect(m.deborde, taille.width + ' : la page ne déborde pas en largeur').toBe(false);
            for (const b of m.boutons) {
                expect(b.h, taille.width + ' : cible tactile de 44 px').toBeGreaterThanOrEqual(44);
                expect(b.gauche).toBeGreaterThanOrEqual(0);
                expect(b.droite).toBeLessThanOrEqual(m.vw);
            }
        }
    });

    test('« Pour Claude (.zip) » télécharge le dossier du skill avec son SKILL.md, égal à la référence', async ({ page }) => {
        await ouvrirPratiques(page);
        const [telechargement] = await Promise.all([
            page.waitForEvent('download'),
            page.locator('#accueilSkillPratique button', { hasText: 'Pour Claude (.zip)' }).click()
        ]);
        expect(telechargement.suggestedFilename()).toBe('accompagner-pratique-de-notation.zip');
        const zip = await JSZip.loadAsync(readFileSync(await telechargement.path()));
        const fichiers = Object.values(zip.files).filter((f) => !f.dir).map((f) => f.name);
        expect(fichiers).toEqual(['accompagner-pratique-de-notation/SKILL.md']);
        const contenu = await zip.file('accompagner-pratique-de-notation/SKILL.md').async('nodebuffer');
        expect(contenu.equals(reference)).toBe(true);
        await expect(dernierMot(page)).toContainText('Fichier téléchargé : importe-le dans tes skills de Claude.');
    });

    test('« Pour une autre IA (copier le texte) » met le même texte au presse-papier', async ({ page, context, browserName }) => {
        test.skip(browserName !== 'chromium', 'Lire le presse-papier demande une permission que seul Chromium accorde au banc ; le geste est jugé sur WebKit par l\'unitaire (repli compris).');
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await ouvrirPratiques(page);
        await page.locator('#accueilSkillPratique button', { hasText: 'Pour une autre IA (copier le texte)' }).click();
        await expect(dernierMot(page)).toContainText('Texte copié : colle-le au début d\'une conversation avec ton IA.');
        const colle = await page.evaluate(() => navigator.clipboard.readText());
        expect(Buffer.from(colle, 'utf8').equals(reference)).toBe(true);
    });

    test('les deux gestes n\'écrivent rien dans le stockage', async ({ page, context, browserName }) => {
        await ouvrirPratiques(page);
        if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        const photo = () => page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
        // L'ouverture de l'application écrit encore un moment (migrations, démo) : on attend que le stockage se taise,
        // sans quoi une écriture de l'ouverture serait prise pour une écriture du geste.
        let avant = await photo();
        let calmes = 0;   // lectures de suite, à 700 ms d'écart, sans aucun changement
        await expect.poll(async () => {
            const maintenant = await photo();
            calmes = maintenant === avant ? calmes + 1 : 0;
            avant = maintenant;
            return calmes;
        }, { intervals: [700], timeout: 30000 }).toBeGreaterThanOrEqual(3);
        await Promise.all([
            page.waitForEvent('download'),
            page.locator('#accueilSkillPratique button', { hasText: 'Pour Claude (.zip)' }).click()
        ]);
        await page.locator('#accueilSkillPratique button', { hasText: 'Pour une autre IA (copier le texte)' }).click();
        await expect(page.locator('.notification-succes')).not.toHaveCount(0);
        expect(await photo()).toBe(avant);
    });

    test('la zone part avec l\'accueil quand une pratique s\'ouvre', async ({ page }) => {
        await ouvrirPratiques(page);
        await page.evaluate(async () => {
            // security-ok: fixture littérale du banc, aucune source externe. Pratique fictive.
            const cle = window.cle('pratiquesConfigurables');
            const liste = window.db.getSync(cle, []) || [];
            window.db.setSync(cle, liste.concat([{ id: 'p-temoin-skill', nom: 'Pratique témoin', type: 'standards', variante: 'n-meilleurs',
                pratiques: ['STD'], dansBibliotheque: true, auteur: 'Prénom Fictif', description: '', dateCreation: '2026-10-01T12:00:00.000Z',
                configuration: { approcheEvaluation: 'par-artefacts', echelleId: null, grilleId: null, portfolio: { nombreARetenir: 5, methodeSelection: 'meilleurs', minimumCompletion: 4 } },
                calcul_note: { methode: 'conversion_niveaux' } }]));
        });
        // L'initialisation de la page (asynchrone) remet l'accueil une fois le menu dessiné : on ouvre la pratique après,
        // comme le ferait un toucher.
        await expect(page.locator('#selectionPratiques')).not.toBeEmpty();
        await page.evaluate(() => window.chargerPratiquePourModif('p-temoin-skill'));
        await expect(page.locator('#conteneurEditionPratique')).toBeVisible();
        await expect(page.locator('#accueilPratiques')).toBeHidden();
        await expect(page.locator('#accueilSkillPratique')).toBeHidden();
    });
});

// 21 déc. 2026, 15 h 27 (Grégoire) : la même zone dans la vue simple, sous les trois familles de l'écran « Pratique de
// notation ». Une application vide, sans le drapeau des bancs, s'ouvre en vue simple (comme chez un utilisateur).
test.describe('Skill de pratique · la zone sous les trois familles de la vue simple', () => {
    test('la zone suit les trois cartes, dit les mêmes mots, et son bouton télécharge le même .zip', async ({ page }) => {
        await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
        await page.setViewportSize({ width: 1180, height: 820 });
        await page.goto(indexHtml);
        await page.waitForFunction(() => window.dbReady === true && window.SkillPratiqueNotation && window.VueSimple, null, { timeout: 20000 });
        await page.locator('#simple-accueil-contenu [data-param="classe"]').click();
        await page.fill('#vs-liste', '9990001, Albatros, Ada\n9990002;Baobab;Boréal');
        await page.locator('#simple-classe-contenu [data-action="VueSimple.creerClasse"]').click();
        await expect(page.locator('#simple-classe-contenu .vs-succes')).toBeVisible();
        await page.locator('.navigation-vue-simple [data-onglet="simple-pratique"]').click();

        const ecran = page.locator('#simple-pratique-contenu');
        await expect(ecran.locator('.vs-titre')).toHaveText('Comment veux-tu construire la note de ton cours ?');
        const zone = ecran.locator('.accueil-skill-ia');
        await expect(zone.locator('h3')).toHaveText('Préparer ta pratique avec une IA');
        await expect(zone.locator('button')).toHaveText(['Pour Claude (.zip)', 'Pour une autre IA (copier le texte)']);
        const m = await page.evaluate(() => {
            const bas = (s) => document.querySelector('#simple-pratique-contenu ' + s).getBoundingClientRect();
            return { cartes: bas('.vs-etapes--trois').bottom, zone: bas('.accueil-skill-ia').top,
                boutons: [...document.querySelectorAll('#simple-pratique-contenu .accueil-skill-ia button')].map((b) => b.getBoundingClientRect().height),
                deborde: document.documentElement.scrollWidth > window.innerWidth };
        });
        expect(m.zone, 'la zone vient après les trois cartes').toBeGreaterThan(m.cartes);
        expect(m.deborde).toBe(false);
        for (const h of m.boutons) expect(h).toBeGreaterThanOrEqual(44);

        const [telechargement] = await Promise.all([
            page.waitForEvent('download'),
            zone.locator('button', { hasText: 'Pour Claude (.zip)' }).click()
        ]);
        expect(telechargement.suggestedFilename()).toBe('accompagner-pratique-de-notation.zip');
        const zip = await JSZip.loadAsync(readFileSync(await telechargement.path()));
        expect((await zip.file('accompagner-pratique-de-notation/SKILL.md').async('nodebuffer')).equals(reference)).toBe(true);
    });
});
