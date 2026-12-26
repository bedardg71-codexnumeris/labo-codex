import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// #1322 (14 déc. 2026 ; ↻ 1.300, décision de Grégoire du 24 déc., 8 h 48) — `RapprochementCriteres.verifier()`
// (js/rapprochement-criteres-mesure.js) : ce que le dépistage ne lit plus depuis que deux noms de critère ne se
// répondent plus par leur début. Lecture seule. Le banc ouvre la démo et, EN MÉMOIRE de ce navigateur jetable, renomme
// deux critères de sa grille de dépistage : « Structure » → « Structure du texte », « Français écrit » → « Français ».
// Les copies de la démo portent les anciens noms : chacun ne répondait plus que par le début, et ne répond donc plus.
// ⮕ Le premier essai est la LISTE DE LA DÉMO demandée par la consigne de la 1.300 : sur le pack de démo tel qu'il
// est livré, la règle de l'égalité ne change aucun défi, aucun IPB, aucune cible d'intervention.

async function ouvrirLaDemo(page) {
    await page.goto(indexHtml);
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true && typeof window.activerModeDemo === 'function'
        && window.RapprochementCriteres, null, { timeout: 60000 });
    await page.evaluate(() => window.activerModeDemo());
    await page.waitForFunction(() => window.trimestreActif === 'demo', null, { timeout: 60000 });
    await page.waitForFunction(() => !!window.obtenirGrilleReferenceDepistage()
        && (window.obtenirEtudiantsCoursActif() || []).length > 0
        && (window.db.getSync(window.cle('evaluationsSauvegardees'), []) || []).length > 0, null, { timeout: 60000 });
}

test('la démo telle qu\'elle est livrée : rien n\'y était rapproché par le début, aucun élève ne change', async ({ page }) => {
    test.setTimeout(120000);
    await ouvrirLaDemo(page);
    const r = await page.evaluate(() => window.RapprochementCriteres.verifier());
    expect(r.trimestre).toBe('demo');
    expect(r.rapprochements).toEqual([]);
    expect(r.elevesExamines).toBeGreaterThan(0);
    expect(r.eleves).toEqual([]);
});

test('deux critères renommés : la liste les nomme, les élèves touchés sont rendus par DA, rien n\'est écrit et l\'égalité reste la règle', async ({ page }) => {
    test.setTimeout(120000);
    await ouvrirLaDemo(page);
    const r = await page.evaluate(() => {
        const g = window.obtenirGrilleReferenceDepistage();
        const k = window.cle('grillesTemplates');
        const grilles = window.db.getSync(k, []);
        grilles.find((x) => x.id === g.id).criteres.forEach((c) => {
            if (c.nom === 'Structure') c.nom = 'Structure du texte';
            if (c.nom === 'Français écrit') c.nom = 'Français';
        });
        window.db.setSync(k, grilles);
        const evalsAvant = JSON.stringify(window.db.getSync(window.cle('evaluationsSauvegardees'), []));
        const sortie = window.RapprochementCriteres.verifier();
        const evalsApres = JSON.stringify(window.db.getSync(window.cle('evaluationsSauvegardees'), []));
        const reference = window.trouverCritereDepistage('Structure', window.obtenirGrilleReferenceDepistage());
        const noms = (window.db.getSync(window.cle('groupeEtudiants'), []) || []).map((s) => (s.prenom || '') + ' ' + (s.nom || ''));
        return { sortie, inchangees: evalsAvant === evalsApres, regleRetablie: reference ? reference.nom : null, texte: JSON.stringify(sortie), noms };
    });
    expect(r.sortie.rapprochements.map((x) => x.critereEvalue + ' → ' + x.critereDeLaGrille).sort())
        .toEqual(['Français écrit → Français', 'Structure → Structure du texte']);
    expect(r.sortie.eleves.length).toBeGreaterThan(0);
    r.sortie.eleves.forEach((l) => {
        expect(l.da).toMatch(/^DEMO/);
        Object.values(l.changements).forEach((c) => expect(JSON.stringify(c.avant)).not.toBe(JSON.stringify(c.apres)));
    });
    expect(r.inchangees, 'aucune évaluation réécrite').toBe(true);
    expect(r.regleRetablie, 'avant comme après la mesure, « Structure » ne répond pas à « Structure du texte »').toBeNull();
    r.noms.filter((n) => n.trim()).forEach((n) => expect(r.texte).not.toContain(n.trim()));
});

test('A2025 et H2026 : refusé, rien n\'est mesuré', async ({ page }) => {
    test.setTimeout(120000);
    await ouvrirLaDemo(page);
    const r = await page.evaluate(() => {
        const avant = window.obtenirTrimestreId;
        window.obtenirTrimestreId = () => 'a2025';
        try { return window.RapprochementCriteres.verifier(); } finally { window.obtenirTrimestreId = avant; }
    });
    expect(r).toBeNull();
});
