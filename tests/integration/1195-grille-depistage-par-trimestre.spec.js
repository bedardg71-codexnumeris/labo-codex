import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// #1195 (1.286, lot B) — LA GRILLE DE DÉPISTAGE EST PROPRE À CHAQUE TRIMESTRE, dans l'application chargée.
// Décision de Grégoire (10 déc. 2026) : un réglage par trimestre ; dans un ancien trimestre sans grille désignée,
// l'écran propose d'en choisir une ; rien n'est réécrit sans geste.
// Rapport : plans de travail/RAPPORT-2026-12-22-lot-B-ce-qui-reste.md.
//
// Le banc pose deux trimestres, une grille dans chacun, et l'ancienne préférence GLOBALE sur la grille de l'automne,
// comme chez quelqu'un qui a réglé son dépistage avant la 1.286. Puis il fait le geste : le sélecteur de
// Labo › Outils d'observation (`#v2-pref-grille-reference`), changé comme le ferait la personne.
// Jeux d'essai littéraux ; aucun nom de personne.

const GA = { id: 'GR_AUTOMNE_1195', nom: 'Banc 1195, grille de l\'automne', type: 'holistique', criteres: [{ id: 'c1', nom: 'Structure', ponderation: 100, type: 'holistique' }] };
const GH = { id: 'GR_HIVER_1195', nom: 'Banc 1195, grille de l\'hiver', type: 'holistique', criteres: [{ id: 'c1', nom: 'Contenu', ponderation: 100, type: 'holistique' }] };
const MESSAGE = 'Aucune grille n\'est choisie pour le dépistage dans ce trimestre. Choisis-en une dans Labo › Outils d\'observation.';

async function monter(page) {
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(({ GA, GH }) => {
        // security-ok : jeux d'essai littéraux d'un test, aucune source externe.
        if (!db.getSync('trimestres', []).some((t) => t.id === 'a2026')) creerTrimestre('A', '2026', true);
        if (!db.getSync('trimestres', []).some((t) => t.id === 'h2027')) creerTrimestre('H', '2027', false);
        db.setSync('a2026_grillesTemplates', [GA]);
        db.setSync('h2027_grillesTemplates', [GH]);
        changerTrimestreActif('a2026');
        definirPreference('grilleReferenceDepistage', GA.id);   // l'ancien réglage, global
    }, { GA, GH });
}

/** Ce que l'application lit et ce qui est enregistré, pour le trimestre actif. */
const etat = (page) => page.evaluate(() => {
    const d = diagnostiquerGrilleReferenceDepistage();
    return {
        trimestre: obtenirTrimestreId(),
        lu: lireGrilleDepistageDuTrimestre(),
        raison: d.raison, message: d.message, grille: d.grille ? d.grille.id : null,
        cles: { a2026: db.getSync('a2026_grilleDepistage', null), h2027: db.getSync('h2027_grilleDepistage', null) },
        ancienne: obtenirPreference('grilleReferenceDepistage')
    };
});

/** Le geste : ouvrir Labo › Outils d'observation, choisir au sélecteur. Rend la valeur montrée avant le geste. */
async function choisirAuSelecteur(page, valeur) {
    return page.evaluate(async (valeur) => {
        window.initialiserPreferencesV2();
        const select = document.getElementById('v2-pref-grille-reference');
        const avant = { valeur: select.value, options: Array.from(select.options).map((o) => o.value) };
        if (valeur !== undefined) {
            select.value = valeur;
            select.dispatchEvent(new Event('change', { bubbles: true }));
            await new Promise((res) => setTimeout(res, 300));
        }
        return avant;
    }, valeur);
}

test('le trimestre où la grille avait été choisie la garde, sans migration ; un autre trimestre n\'a rien de choisi et le dit', async ({ page }) => {
    await monter(page);
    // L'automne : l'ancienne préférence désigne sa grille. Elle sert, et rien n'est écrit.
    let e = await etat(page);
    expect(e).toMatchObject({ trimestre: 'a2026', lu: { id: GA.id, source: 'ancienne' }, raison: null, grille: GA.id, cles: { a2026: null, h2027: null } });

    // L'hiver : la grille de l'ancienne préférence est celle de l'automne. Avant la 1.286, l'écran disait « a été
    // supprimée ». Maintenant : rien n'est choisi ici, et le message mène au réglage.
    await page.evaluate(() => changerTrimestreActif('h2027'));
    e = await etat(page);
    expect(e).toMatchObject({ trimestre: 'h2027', lu: { id: '', source: null, ancienneAilleurs: true }, raison: 'aucune-grille-dans-ce-trimestre', message: MESSAGE, grille: null });
    expect(e.cles).toEqual({ a2026: null, h2027: null });
    // Le lien qui suit le message : un bouton, qui ouvre le réglage par l'action déjà en place.
    const lien = await page.evaluate(() => {
        const hote = document.createElement('div');
        hote.innerHTML = lienChoisirGrilleDepistage(diagnostiquerGrilleReferenceDepistage());   // security-ok : HTML sans donnée d'utilisateur
        const b = hote.querySelector('button');
        return b && { texte: b.textContent, action: b.dataset.action, existe: typeof window[b.dataset.action] };
    });
    expect(lien).toEqual({ texte: 'Choisir une grille', action: 'ouvrirReferenceSoloAccompagnement', existe: 'function' });

    // Le sélecteur de l'hiver ne montre ni la grille de l'automne ni « introuvable » : rien n'y est choisi.
    const avant = await choisirAuSelecteur(page);
    expect(avant).toEqual({ valeur: '', options: ['', GH.id] });

    // Le geste : choisir la grille de l'hiver. Elle s'écrit dans la clé de l'hiver, et nulle part ailleurs.
    await choisirAuSelecteur(page, GH.id);
    e = await etat(page);
    expect(e).toMatchObject({ lu: { id: GH.id, source: 'trimestre' }, raison: null, grille: GH.id, ancienne: GA.id });
    expect(e.cles).toEqual({ a2026: null, h2027: { grilleId: GH.id, nom: GH.nom } });

    // Retour à l'automne : sa grille est toujours la sienne.
    await page.evaluate(() => changerTrimestreActif('a2026'));
    e = await etat(page);
    expect(e).toMatchObject({ trimestre: 'a2026', lu: { id: GA.id, source: 'ancienne' }, grille: GA.id });
});

test('« aucune » choisie exprès s\'enregistre dans le trimestre et ne retombe pas sur l\'ancienne préférence ; une case voisine ne réécrit rien', async ({ page }) => {
    await monter(page);
    // Une case voisine du panneau, changée : tout le panneau se sauvegarde, la grille lue par repli n'est pas recopiée.
    await page.evaluate(async () => {
        window.initialiserPreferencesV2();
        document.getElementById('v2-pref-graphiques').dispatchEvent(new Event('change', { bubbles: true }));
        await new Promise((res) => setTimeout(res, 300));
    });
    expect((await etat(page)).cles).toEqual({ a2026: null, h2027: null });

    // « Sélectionner une grille » choisie à la place de la grille montrée : un geste.
    const avant = await choisirAuSelecteur(page, '');
    expect(avant.valeur).toBe(GA.id);
    const e = await etat(page);
    expect(e).toMatchObject({ lu: { id: '', source: 'trimestre' }, raison: 'aucune-grille-designee', grille: null, ancienne: GA.id });
    expect(e.cles.a2026).toMatchObject({ grilleId: '' });
    // Le sélecteur le montre au retour, et le panneau resauvegardé ne ramène pas l'ancienne.
    expect((await choisirAuSelecteur(page)).valeur).toBe('');
});

test('trimestre clos : choisir la grille de dépistage reste permis (supposition SB1), et ne dit pas « Non enregistré »', async ({ page }) => {
    await monter(page);
    // On clôt l'hiver depuis l'automne (le trimestre actif ne se clôt pas), puis on l'ouvre.
    await page.evaluate(() => { archiverTrimestre('h2027'); changerTrimestreActif('h2027'); });
    expect(await page.evaluate(() => estTrimestreArchive())).toBe(true);
    await choisirAuSelecteur(page, GH.id);
    const e = await etat(page);
    expect(e.cles.h2027).toEqual({ grilleId: GH.id, nom: GH.nom });
    expect(e.grille).toBe(GH.id);
    const temoin = await page.evaluate(() => (document.querySelector('.temoin-enregistrement, #temoin-enregistrement') || {}).textContent || '');
    expect(temoin).not.toMatch(/Non enregistré/);
});

test('une grille qui n\'existe plus nulle part : « a été supprimée », comme avant, et le choix n\'est pas effacé', async ({ page }) => {
    await monter(page);
    await page.evaluate(() => definirPreference('grilleReferenceDepistage', 'GR_DISPARUE_1195'));
    const e = await etat(page);
    expect(e).toMatchObject({ lu: { id: 'GR_DISPARUE_1195', source: 'ancienne' }, raison: 'grille-introuvable', ancienne: 'GR_DISPARUE_1195' });
    expect(e.message).toMatch(/a été supprimée/);
    expect(e.cles).toEqual({ a2026: null, h2027: null });
});

test('démo : rien n\'est écrit, ni dans la démo ni dans le trimestre réel ; la démo résout sa grille à la lecture', async ({ page }) => {
    test.setTimeout(120000);
    await monter(page);
    const r = await page.evaluate(async () => {
        await window.activerModeDemo();
        await new Promise((res) => setTimeout(res, 1500));
        window.initialiserPreferencesV2();
        const select = document.getElementById('v2-pref-grille-reference');
        const grilleLue = diagnostiquerGrilleReferenceDepistage().grille;
        const autre = Array.from(select.options).map((o) => o.value).find((v) => v && v !== select.value);
        if (autre) { select.value = autre; select.dispatchEvent(new Event('change', { bubbles: true })); }
        await new Promise((res) => setTimeout(res, 300));
        return { demo: estEnModeDemo(), grilleLue: !!(grilleLue && grilleLue.isDemo), autre: !!autre,
            cles: (await db.keys()).filter((k) => /grilleDepistage$/.test(k)), ancienne: obtenirPreference('grilleReferenceDepistage') };
    });
    expect(r).toEqual({ demo: true, grilleLue: true, autre: r.autre, cles: [], ancienne: GA.id });
});
