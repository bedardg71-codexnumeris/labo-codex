import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// #1294 (1.296, lot D) — ÉDITEUR DE GRILLES : la rangée des cases de niveau s'arrête où s'arrêtent les champs du
// critère (« Nom du critère », « Description »), avant la colonne des chevrons et de la corbeille. Avant le lot, elle
// dépassait cette colonne de 140 px à toutes les largeurs mesurées. Grille fictive, posée au banc, dans un contexte neuf.

const GRILLE = {
    id: 'GR_BANC_1294', nom: 'Grille fictive des largeurs', type: 'holistique', description: '',
    criteres: [{ id: 'CR_1294_H', nom: 'Appréciation fictive', type: 'holistique', ponderation: 10, description: '', formule: '', niveauSOLO: 'aucun', verrouille: false,
        descripteurs: { parNiveau: { ZZ: 'Un texte fictif gardé d’une autre échelle.' } } }]
};

async function ouvrir(page) {
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true, null, { timeout: 20000 });
    await page.evaluate((g) => {
        db.setSync('trimestres', [{ id: 'a2032', nom: 'Automne 2032', actif: true }]);
        db.setSync('trimestreActif', 'a2032');
        db.setSync('backupNePlusRappeler', 'true');
        db.setSync('a2032_grillesTemplates', [g]);   // security-ok: banc, une grille fictive dans un contexte neuf
        return db.flush();
    }, GRILLE);
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true && !!db.getSync('migration_pratiqueId_to_configurable_id_done', false), null, { timeout: 20000 });
    await page.evaluate(async () => { await assurerEchelleIdmeDeDepart(); await db.flush(); naviguerVers('conception', 'grille-criteres'); await chargerGrillePourModif('GR_BANC_1294'); });
    await expect(page.locator('#listeCriteres .item-liste .grille-attendu-niveaux').first()).toBeVisible();
}

const mesurer = (page) => page.evaluate(() => {
    const carte = document.querySelector('#listeCriteres .item-liste');
    const d = (e) => e.getBoundingClientRect();
    const champs = [...carte.querySelectorAll('.critere-rangee .controle-form')].map(d);
    const cases = [...carte.querySelectorAll('.grille-attendu > .grille-attendu-niveaux .grille-attendu-niveau')].map(d);
    const toutes = [...carte.querySelectorAll('.grille-attendu .grille-attendu-niveau')].map(d);
    return {
        droiteChamps: Math.max(...champs.map((r) => r.right)),
        gaucheOutils: d(carte.querySelector('.bloc-coin-outils')).left,
        droites: toutes.map((r) => r.right),
        rangees: new Set(cases.map((r) => Math.round(r.top))).size,
        nombre: cases.length,
        total: toutes.length,
        plusEtroite: Math.min(...cases.map((r) => r.width)),
        debord: document.documentElement.scrollWidth - document.documentElement.clientWidth
    };
});

for (const [largeur, hauteur] of [[1180, 820], [820, 1180], [1440, 900]]) {
    test(`#1294 · à ${largeur} px, les cases de niveau s’arrêtent à la colonne des champs du critère`, async ({ page }) => {
        await page.setViewportSize({ width: largeur, height: hauteur });
        await ouvrir(page);
        const m = await mesurer(page);
        // Les cinq niveaux de l'échelle de départ, la question de vérification, un texte gardé d'une autre échelle.
        expect(m.nombre).toBe(5);
        expect(m.total).toBeGreaterThanOrEqual(7);
        // Aucune case ne dépasse les champs ; la plus à droite s'y aligne ; aucune n'entre sous les chevrons et la corbeille.
        for (const droite of m.droites) expect(droite, 'droites : ' + m.droites.join(', ')).toBeLessThanOrEqual(m.droiteChamps + 1);
        expect(Math.abs(Math.max(...m.droites) - m.droiteChamps)).toBeLessThanOrEqual(1);
        expect(Math.max(...m.droites)).toBeLessThan(m.gaucheOutils);
        expect(m.plusEtroite).toBeGreaterThanOrEqual(160);
        expect(m.debord).toBeLessThanOrEqual(0);
        // À 1 180 px et plus, les cinq niveaux restent côte à côte.
        if (largeur >= 1180) expect(m.rangees).toBe(1);
    });
}
