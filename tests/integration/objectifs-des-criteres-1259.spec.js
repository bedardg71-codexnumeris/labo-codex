import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { ouvrirEspaceVide, enDemo } from './harness/deux-temps-de-banc.js';
import { ecouterDialoguesEtQuestions } from './harness/questions-de-l-application.js';

// =======================================================================
// #1259, LOT A (1.287) : LE LIEN D'UN CRITÈRE À UN OBJECTIF, DANS L'APPLICATION RÉELLE
// =======================================================================
// Consigne : /plan-1.287/CONSIGNE-2026-12-22-reperer-et-accompagner.md, lot A. Le banc des règles est en Vitest
// (`tests/unit/sentinelle-1259-objectifs-des-criteres.test.js`) ; celui-ci joue la démo, où « Rigueur » et
// « Plausibilité » sont reliés au même objectif de la carte, et deux chemins du lien : la duplication d'une grille
// (#1298) et un codex d'avant, sans aucun lien.
// Jugé sous Chromium dans le conteneur (playwright.chromium.config.js) ; Safari reste dû au Mac.

const OBJECTIF = 'Mettre en œuvre une posture analytique';
const CLE = 'OBJ:carte:carte_1:planif-noeud_2';

test.describe('#1259 lot A · le lien critère-objectif', () => {
    test.beforeEach(async ({ page }) => {
        await ouvrirEspaceVide(page);
        await page.evaluate(async () => { await window.activerModeDemo(); });
        await expect.poll(() => enDemo(page)).toBe(true);
    });

    test('A · démo : deux critères de noms différents sont suivis sous un seul objectif, sans toucher aux notes', async ({ page }) => {
        const lu = await page.evaluate(async (CLE_OBJ) => {
            const grilles = await db.get(cle('grillesTemplates')) || [];
            const relies = grilles.flatMap((g) => (g.criteres || []).filter((c) => (c.objectifs || []).length).map((c) => c.nom));
            const da = 'DEMO019';
            const suivies = window.lireMoyennesSuivies(da);
            const parNom = window.lireMoyennesSuivies(da, { parNom: true });
            const barres = window.obtenirCriteresAvecValeurs(da);
            return {
                relies: [...new Set(relies)].sort(), nombre: relies.length,
                objectif: suivies.objectifs.get(CLE_OBJ) || null, remplaces: [...suivies.remplaces].sort(),
                parNom: Object.keys(parNom.moyennes || parNom).sort(),
                barres: barres.map((b) => [b.nom, b.cleNormalisee])
            };
        }, CLE);
        expect(lu.relies).toEqual(['Plausibilité', 'Rigueur']);
        expect(lu.nombre).toBe(6);
        expect(lu.objectif).not.toBeNull();
        expect(lu.remplaces).toEqual(['plausibilite', 'rigueur']);
        expect(lu.barres).toContainEqual([OBJECTIF, CLE]);
        expect(lu.barres.map((b) => b[0])).not.toContain('Rigueur');
        expect(lu.barres.map((b) => b[0])).not.toContain('Plausibilité');
    });

    test('B · sans aucun lien (codex d\'avant), le suivi se lit par nom comme avant', async ({ page }) => {
        const lu = await page.evaluate(async () => {
            await db.modifier(cle('grillesTemplates'), (l) => { (l || []).forEach((g) => (g.criteres || []).forEach((c) => { delete c.objectifs; })); return l; }, []);
            const barres = window.obtenirCriteresAvecValeurs('DEMO019');
            return { correspondance: window.correspondanceObjectifsDesCriteres(), noms: barres.map((b) => b.nom).sort(), objectifs: barres.filter((b) => b.objectif).length };
        });
        expect(lu.correspondance).toBeNull();
        expect(lu.objectifs).toBe(0);
        expect(lu.noms).toEqual(expect.arrayContaining(['Plausibilité', 'Rigueur']));
    });

    test('C · dupliquer une grille garde le lien de chaque critère, dans une copie qui ne partage rien avec la source (#1298)', async ({ page }) => {
        const lu = await page.evaluate(async () => {
            const avant = await db.get(cle('grillesTemplates')) || [];
            const source = avant.find((g) => (g.criteres || []).some((c) => (c.objectifs || []).length));
            // 1.305, lot E (27 déc. 2026) : par la porte vivante, « Dupliquer » de la liste. L'ancienne `dupliquerGrille`,
            // que rien n'appelait, était la seule à donner des identifiants neufs aux critères ; la porte vivante garde
            // ceux de la source (le suivi rapproche par le nom), et c'est ce que l'essai constate désormais.
            await window.dupliquerGrilleDepuisSidebar(source.id);
            const apres = await db.get(cle('grillesTemplates')) || [];
            const copie = apres.find((g) => !avant.some((a) => a.id === g.id));
            const liens = (g) => (g.criteres || []).filter((c) => (c.objectifs || []).length).map((c) => [c.nom, c.objectifs]);
            return {
                copie: !!copie, source: liens(source), double: copie ? liens(copie) : [],
                idsCommuns: copie ? copie.criteres.filter((c) => source.criteres.some((s) => s.id === c.id)).length : -1,
                memeObjet: copie ? copie.criteres.some((c, i) => c.objectifs && c.objectifs === source.criteres[i].objectifs) : null
            };
        });
        expect(lu.copie).toBe(true);
        expect(lu.double).toEqual(lu.source);
        expect(lu.double.length).toBe(2);
        expect(lu.idsCommuns).toBeGreaterThan(0);
        expect(lu.memeObjet).toBe(false);
    });

    test('D · le lien vers un élément du devis survit à une correction du texte, sur la feuille puis par un devis recollé', async ({ page }) => {
        await ecouterDialoguesEtQuestions(page, (d) => d.accept());
        const texte = readFileSync(new URL('../fixtures/devis/4EF0.txt', import.meta.url), 'utf8');
        const bon = 'Reconnaître le propos du texte';
        expect(texte).toContain(bon);
        const coller = async (t) => {
            await page.evaluate(() => { window.afficherSection('conception'); window.afficherSousSection('conception-materiel'); });
            await page.locator('[data-action="materielDevis.ouvrir"]').click();
            await page.locator('#devis-zone-collage').fill(t);
            await page.locator('[data-action="materielDevis.lire"]').click();
            await expect(page.locator('#devis-numero')).toHaveValue('4EF0');
            await page.locator('[data-action="materielDevis.accepter"]').click();
        };
        const confirme = page.locator('#materiel-devis .materiel-confirmation');
        const suivi = () => page.evaluate(async () => {
            const g = (await db.get(cle('grillesTemplates'))).find((x) => x.criteres.some((c) => (c.objectifs || []).some((l) => l.source === 'devis')));
            const corr = window.correspondanceObjectifsDesCriteres(), c = g.criteres.find((x) => (x.objectifs || []).some((l) => l.source === 'devis'));
            return { cles: corr.suivisDuCritere(c).map((s) => [s.cle, s.objectif && s.objectif.etiquette]), rompus: corr.liensRompus(c).length };
        });

        // Un devis collé avec une coquille ; un critère est relié à son premier élément.
        await coller(texte.replace(bon, 'Reconnaître le propo du texte'));
        await expect(confirme).toBeVisible();
        await page.evaluate(async () => {
            const el = window.materielDevis.reserveCourante()[0].elements[0];
            await db.modifier(cle('grillesTemplates'), (l) => { l[0].criteres[0].objectifs = [{ source: 'devis', codeDevis: '4EF0', elementId: el.id, texte: el.texte }]; return l; }, []);
        });
        const avant = await suivi();
        expect(avant.rompus).toBe(0);
        expect(avant.cles[0][1]).toContain('propo du texte');

        // Recollé corrigé, puis remplacé : la même clé, le texte neuf.
        await page.locator('#materiel-devis [data-action="materielDevis.fermer"]').click();
        await coller(texte);
        await page.locator('[data-action="materielDevis.remplacer"]').click();
        await expect(confirme).toBeVisible();
        const recolle = await suivi();
        expect(recolle.rompus).toBe(0);
        expect(recolle.cles[0][0]).toBe(avant.cles[0][0]);
        expect(recolle.cles[0][1]).toContain(bon);

        // Réécrit sur la feuille : la même clé encore.
        await page.locator('#materiel-devis [data-action="materielDevis.fermer"]').click();
        await page.locator('[data-action="materielDevis.rouvrir"]').click();
        await page.locator('#devis-element-0 .devis-champ-element').fill('Dégager le sens général du texte');
        await page.locator('[data-action="materielDevis.accepter"]').click();
        await page.locator('[data-action="materielDevis.remplacer"]').click();
        await expect(confirme).toBeVisible();
        expect(await suivi()).toEqual({ cles: [[avant.cles[0][0], 'Dégager le sens général du texte']], rompus: 0 });
    });
});
