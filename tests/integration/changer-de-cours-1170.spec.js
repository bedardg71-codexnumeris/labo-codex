import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// #1170 (Grégoire, 8 déc. 2026, 11 h 57) — « CHANGER DE COURS », DANS LA VRAIE PAGE.
// Le banc FAIT LE GESTE : il coche deux élèves dans Cadre › Groupe d'étudiant·es, choisit le cours d'arrivée au
// menu, clique « Changer de cours », lit la question, l'accepte. Une troisième élève, cochée, a une présence :
// elle garde son cours (garde d'arrêt). Le semis (deux cours, les fiches, la présence) n'est pas le geste éprouvé.
// Mots PROPOSÉS (rapport du 8 déc.) ; la phrase « N élèves passent de <A> à <B> » est celle de la décision.

test('#1170 · cocher, choisir le cours, changer de cours ; une élève avec une présence reste', async ({ page }) => {
    test.setTimeout(180000);
    const erreurs = [];
    const dialogues = [];
    page.on('dialog', async (d) => { dialogues.push(d.message()); await d.accept(); });
    page.on('pageerror', (e) => erreurs.push(String(e)));
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(async () => {
        localStorage.clear();
        if (window.db && db.memoryCache) db.memoryCache.clear();
        await new Promise((res) => { const req = indexedDB.deleteDatabase('LaboCodexDB'); req.onsuccess = req.onerror = req.onblocked = () => res(); setTimeout(res, 1500); });
    });
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);

    const m = await page.evaluate(async () => {
        const pause = (ms) => new Promise((res) => setTimeout(res, ms));
        const champ = (id) => document.getElementById(id);
        const stock = () => JSON.parse(JSON.stringify(db.getSync(cle('groupeEtudiants'), []) || []));
        await window.activerModeDemo();
        await pause(1500);
        const actif = JSON.parse(JSON.stringify(db.getSync('infoCours', null)));
        const biblio = db.getSync('cours', []) || [];
        biblio.push({ id: 'COURS-1170-B', codeCours: '601-117', nomCours: 'Cours d’arrivée du banc', isDemo: true });
        db.setSync('cours', biblio);
        const fiche = (da, nom) => ({ da, groupe: '00001', nom, prenom: 'Banc', programme: '', sa: '', coursId: actif.id });
        await db.set(cle('groupeEtudiants'), stock().concat([fiche('1170001', 'Alpha'), fiche('1170002', 'Bravo'), fiche('1170003', 'Charlie')]));
        const presences = db.getSync(cle('presences'), []) || [];
        db.setSync(cle('presences'), presences.concat([{ date: '2026-09-02', da: '1170003', coursId: actif.id, periodesPresentes: 2 }]));
        champ('v2-selectGroupe').value = '';
        db.setSync(cle('groupeSelectionne'), '');
        await chargerListeEtudiantsV2();
        const r = { actif: actif.id, blocVisible: !champ('v2-changementCours').classList.contains('u-hide') };
        r.options = [...champ('v2-coursCibleChangement').options].map(o => o.value);
        for (const da of ['1170001', '1170002', '1170003']) {
            const c = champ('v2-listeEtudiants').querySelector(`.v2-case-etudiant[data-da="${da}"]`);
            if (c) c.click();
        }
        champ('v2-coursCibleChangement').value = 'COURS-1170-B';
        document.querySelector('[data-action="changerDeCoursV2"]').click();
        await pause(1200);
        r.cours = Object.fromEntries(stock().filter(e => e.da.startsWith('1170')).map(e => [e.da, e.coursId]));
        r.nb = stock().filter(e => e.da.startsWith('1170')).length;
        r.codeA = actif.codeCours || '';
        return r;
    });

    expect(erreurs).toEqual([]);
    expect(m.blocVisible).toBe(true);
    expect(m.options).toContain('COURS-1170-B');
    expect(dialogues).toHaveLength(1);
    expect(dialogues[0]).toMatch(/^2 élèves passent de .+ à 601-117 Cours d’arrivée du banc\.\n\n1 élève coché·e garde son cours : des évaluations ou des présences sont déjà inscrites à son nom\.$/);
    expect(m.cours).toEqual({ '1170001': 'COURS-1170-B', '1170002': 'COURS-1170-B', '1170003': m.actif });
    expect(m.nb).toBe(3);
});
