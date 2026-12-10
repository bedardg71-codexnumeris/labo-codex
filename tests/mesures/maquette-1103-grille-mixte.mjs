// #1103 (Grégoire, 9 déc. 2026, 18 h 15 : « voir avant de trancher ») — MAQUETTE, aucun code de l'app touché.
// La même grille MIXTE (deux critères analytiques en points, deux holistiques), dans Conception › Grilles de critères :
//   1103-aujourdhui.png — telle que la 1.271 la montre : des %, un total en % ;
//   1103-en-points.png  — en points : la règle « grille entièrement en points » (`grilleEntierementEnPoints`,
//                          gabarits-utils.js) forcée à vrai DANS LA PAGE SEULEMENT ; chaque holistique reçoit sa
//                          pondération comme valeur en points.
// Lancer depuis tests/ : node mesures/maquette-1103-grille-mixte.mjs <dossier des captures>. Grille FICTIVE.
import { chromium } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ici = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.resolve(ici, '..', '..', 'index.html');
const sortie = process.argv[2] || '.';

const GRILLE = {
    id: 'GRILLE_maquette_1103', nom: 'Analyse littéraire (grille mixte fictive)', type: 'analytique',
    criteres: [
        { id: 'CR_a1', nom: 'Compréhension du texte', type: 'analytique', ponderation: 10, niveauSOLO: 'aucun',
            bareme: [{ id: 'TR_1', nom: 'Juste', pointsMin: 8, pointsMax: 10, texte: '' }, { id: 'TR_2', nom: 'Partielle', pointsMin: 0, pointsMax: 7, texte: '' }] },
        { id: 'CR_a2', nom: 'Repérage des procédés', type: 'analytique', ponderation: 10, niveauSOLO: 'aucun' },
        { id: 'CR_h1', nom: 'Interprétation', type: 'holistique', ponderation: 15, niveauSOLO: 'aucun' },
        { id: 'CR_h2', nom: 'Qualité de la langue', type: 'holistique', ponderation: 15, niveauSOLO: 'aucun' }
    ]
};

const navigateur = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const page = await navigateur.newPage({ viewport: { width: 1180, height: 1100 } });
const erreurs = [];
page.on('pageerror', (e) => erreurs.push(e.message));
await page.goto(indexHtml);
await page.waitForFunction(() => window.dbReady === true, null, { timeout: 20000 });
await page.evaluate((g) => {
    db.setSync('trimestres', [{ id: 'a2032', nom: 'Automne 2032', actif: true }]);
    db.setSync('trimestreActif', 'a2032');
    db.setSync('backupNePlusRappeler', 'true');
    db.setSync('a2032_grillesTemplates', [g]);
}, GRILLE);
await page.reload();
await page.waitForFunction(() => window.dbReady === true, null, { timeout: 20000 });
await page.waitForFunction(() => !!db.getSync('migration_pratiqueId_to_configurable_id_done', false), null, { timeout: 20000 });

async function capturer(suffixe) {
    // L'éditeur de la grille, tel que « Charger » l'ouvre dans Grilles de critères : ses critères et le total dessous.
    await page.evaluate(async (id) => {
        window.afficherSection('conception');
        window.afficherSousSection('conception-grille-criteres');
        await window.chargerGrilleEnEdition(id);
        // ⚠ Trouvaille : chargée, une grille existante laisse « 0 % » sous ses critères (le total ne suit que les critères
        // en création, `tempCriteres`). Pour la maquette seulement, le total est refait sur les critères de la grille.
        const g = (db.getSync(cle('grillesTemplates'), []) || []).find((x) => x.id === id);
        window.tempCriteres = g.criteres;
        window.mettreAJourTotalTemp();
        window.tempCriteres = [];
    }, GRILLE.id);
    await page.waitForTimeout(600);
    await page.locator('#conception-grille-criteres').screenshot({ path: path.join(sortie, '1103-' + suffixe + '.png'), animations: 'disabled' });
}

await capturer('aujourdhui');
await page.evaluate(() => { window.grilleEntierementEnPoints = () => true; });   // la maquette : en points
await capturer('en-points');
await navigateur.close();
if (erreurs.length) { console.error(erreurs.join('\n')); process.exitCode = 1; }
