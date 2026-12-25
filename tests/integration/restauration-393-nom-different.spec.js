import { test, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// #393 (24 déc. 2026) — RESTAURER SON PROPRE FICHIER QUAND LE NOM NE S'ÉCRIT PAS PAREIL.
//
// Avant : l'auteur·e du fichier était comparé·e au caractère près. Une majuscule ou un accent de
// différence faisait passer sa propre sauvegarde pour celle d'un collègue, et les données des élèves
// étaient fermées sans recours (« Partage impossible »).
//
//  (1) majuscules, accents, espaces : le fichier est « Fichier personnel », sans question ;
//  (2) un nom encore différent : la fenêtre le NOMME et offre la confirmation ; sans elle, rien des
//      élèves n'entre ;
//  (3) avec elle, les données des élèves entrent ;
//  (4) la case « Enseignants » ajoute les profils du fichier : celui de l'espace reste.
//
// Le fichier est celui du jeu fictif de `tests/fixtures/copies-de-secours-1.172.0/` (auteur·e
// « Camille Tremblay-Fictive »), auquel l'essai (4) ajoute une liste de profils fictifs.

const FIXTURE = path.join(racineProjet, 'tests', 'fixtures', 'copies-de-secours-1.172.0', 'copie-de-secours.json');
const CLE_ELEVES = 'a2031_groupeEtudiants';

async function demarrer(page, infoCours, enseignants) {
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(async () => {
        localStorage.clear();
        await new Promise((res) => { const r = indexedDB.deleteDatabase('LaboCodexDB'); r.onsuccess = r.onerror = r.onblocked = () => res(); setTimeout(res, 1500); });
    });
    await page.reload();
    await attendreApplication(page);
    await page.evaluate(async ({ infoCours, enseignants }) => {
        await db.set('infoCours', infoCours);
        if (enseignants) await db.set('enseignants', enseignants);
    }, { infoCours, enseignants: enseignants || null });
}

async function deposer(page, fichier) {
    await page.evaluate(() => { afficherSection('reglages'); afficherSousSection('reglages-donnees'); });
    const bouton = page.locator('#reglages-donnees [data-action="ouvrirModalImport"]');
    await expect(bouton).toBeVisible();
    await bouton.click();
    await page.setInputFiles('#fichierImport', fichier);
    await page.waitForSelector('#modalPreviewConfigComplete');
}

const lireFenetre = (page) => page.evaluate(() => {
    const m = document.getElementById('modalPreviewConfigComplete');
    return {
        etiquette: m.querySelector('strong + span').textContent.replace(/\s+/g, ' ').trim(),
        confirmation: !!m.querySelector('#confirmMaSauvegarde'),
        texte: m.textContent.replace(/\s+/g, ' ')
    };
});

/** Coche tout ce qui s'offre (et la confirmation, si demandé), importe, et rend l'espace relu. */
async function importer(page, { confirmer }) {
    const dialogues = [];
    page.on('dialog', (d) => {
        dialogues.push(d.message());
        if (d.type() === 'confirm' && /^Recharger la page/.test(d.message())) d.dismiss().catch(() => {});
        else d.accept().catch(() => {});
    });
    await page.evaluate((confirmer) => {
        const m = document.getElementById('modalPreviewConfigComplete');
        const c = m.querySelector('#confirmMaSauvegarde');
        if (confirmer && c && !c.checked) c.click();
        m.querySelectorAll('.import-category-toggle').forEach((cb) => { if (!cb.checked) cb.click(); });
        m.querySelectorAll('input[type="checkbox"][id^="import-"]').forEach((cb) => { if (!cb.checked) cb.click(); });
    }, confirmer);
    await page.click('#modalPreviewConfigComplete [data-action="executerImportSelectif"]');
    // La question « Recharger la page » vient après la dernière écriture de l'import.
    await expect.poll(() => dialogues.some((m) => /^Recharger la page/.test(m)), { timeout: 20000 }).toBe(true);
    return page.evaluate(async (cle) => ({ eleves: await db.get(cle, null), enseignants: await db.get('enseignants', null) }), CLE_ELEVES);
}

test.describe('#393 — restaurer son propre fichier', () => {
    test('(1) le même nom écrit autrement (majuscules, accent, espaces) : « Fichier personnel », sans question', async ({ page }) => {
        test.setTimeout(90000);
        await demarrer(page, { enseignant: 'CAMILLE  Trémblay-Fictive ' });
        await deposer(page, FIXTURE);
        const f = await lireFenetre(page);
        expect(f.etiquette).toBe('Fichier personnel');
        expect(f.confirmation).toBe(false);
        expect(f.texte).toContain('Sauvegarde personnelle détectée');
    });

    test('(2) un nom différent : la fenêtre le nomme et demande ; sans confirmation, rien des élèves n\'entre', async ({ page }) => {
        test.setTimeout(90000);
        await demarrer(page, { prenomEnseignant: 'Camille', nomEnseignant: 'Tremblay' });
        await deposer(page, FIXTURE);
        const f = await lireFenetre(page);
        expect(f.confirmation).toBe(true);
        expect(f.texte).toContain('Ce fichier porte le nom de Camille Tremblay-Fictive. Si c\'est bien ta sauvegarde, confirme-le pour restaurer les données des élèves.');
        expect(f.texte).not.toContain('Partage impossible');
        const apres = await importer(page, { confirmer: false });
        expect(apres.eleves, 'les élèves du fichier ne sont pas entrés').toBeNull();
    });

    test('(3) un nom différent, confirmé : les données des élèves entrent', async ({ page }) => {
        test.setTimeout(90000);
        await demarrer(page, { prenomEnseignant: 'Camille', nomEnseignant: 'Tremblay' });
        await deposer(page, FIXTURE);
        const apres = await importer(page, { confirmer: true });
        const attendus = JSON.parse(fs.readFileSync(FIXTURE, 'utf8'))[CLE_ELEVES].map((e) => e.da);
        expect(attendus.length).toBeGreaterThan(0);
        expect((apres.eleves || []).map((e) => e.da)).toEqual(attendus);
    });

    test('(4) « Enseignants » : le profil de l\'espace reste, celui du fichier s\'ajoute', async ({ page }) => {
        test.setTimeout(90000);
        const duPoste = [
            { id: 'ENS_POSTE', prenom: 'Camille', nom: 'Tremblay-Fictive', courriel: 'camille@exemple.test' },
            { id: 'ENS_COMMUN', prenom: 'Version', nom: 'Du Poste', courriel: 'commun@exemple.test' },
        ];
        const fichier = test.info().outputPath('sauvegarde-avec-profils.json');
        const contenu = JSON.parse(fs.readFileSync(FIXTURE, 'utf8'));
        contenu.enseignants = [
            { id: 'ENS_COMMUN', prenom: 'Version', nom: 'Du Fichier', courriel: 'commun@exemple.test' },
            { id: 'ENS_AUTRE_ID', prenom: 'Camille', nom: 'Tremblay-Fictive', courriel: 'CAMILLE@exemple.test' },
            { id: 'ENS_FICHIER', prenom: 'Lou', nom: 'Inventé', courriel: 'lou@exemple.test' },
        ];
        fs.writeFileSync(fichier, JSON.stringify(contenu));
        await demarrer(page, { enseignant: 'Camille Tremblay-Fictive' }, duPoste);
        await deposer(page, fichier);
        const apres = await importer(page, { confirmer: false });
        expect(apres.enseignants).toEqual(duPoste.concat([{ id: 'ENS_FICHIER', prenom: 'Lou', nom: 'Inventé', courriel: 'lou@exemple.test' }]));
    });
});
