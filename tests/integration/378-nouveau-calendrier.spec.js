import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { attendreRepos, suivreLesReactions } from './harness/attendre-repos.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// =======================================================================
// #378 (lot A de la 1.299, 24 déc. 2026) — CE QU'UN NOUVEAU CALENDRIER CHANGE
// =======================================================================
//
// Dans le vrai index.html, sur un groupe neuf vu le mardi et le jeudi, quatre séances saisies : une journée sans
// cours ajoutée par le formulaire de Cadre › Trimestre, sur un jeudi déjà saisi où une production a sa remise.
//   - la liste « Ce que le nouveau calendrier change » paraît sous le formulaire : la remise du jeudi sur un congé,
//     la remise du lundi suivant qui change de semaine, les présences du jeudi conservées ;
//   - rien n'est déplacé : productions et présences sont en base comme avant ;
//   - le taux d'assiduité GARDÉ suit tout de suite (avant le lot, il attendait un rechargement) ;
//   - le lien ouvre la fiche de la production ; au rechargement, seule la remise sur un congé reste ;
//   - la journée retirée, plus rien n'est signalé et le taux revient.
//
// Le banc unitaire (tests/unit/sentinelle-378-nouveau-calendrier.test.js) tient la comparaison en détail.
// DOSSIER_CAPTURES=<dossier> : enregistre la liste, en clair et en sombre.
// ⚠ Il part d'un stockage vidé (origine file:// partagée, workers: 1). Noms fictifs.

const patternsAttendus = [
    /version\.json.*access control/i,
    /Cross origin requests are only supported/i,
    /Not allowed to load local resource.*\.(svg|png)/i,
    /Failed to load resource/i,
    /Fetch API cannot load file:/i,
    /URL scheme "file" is not supported/i
];

function brancherEcouteurs(page) {
    const erreurs = [];
    const estAttendue = (m) => patternsAttendus.some((re) => re.test(m));
    page.on('pageerror', (e) => { const m = `pageerror: ${e.message}`; if (!estAttendue(m)) erreurs.push(m); });
    page.on('console', (msg) => { if (msg.type() === 'error') { const m = `console.error: ${msg.text()}`; if (!estAttendue(m)) erreurs.push(m); } });
    page.on('dialog', (d) => d.accept());   // « Veux-tu vraiment supprimer cette journée sans cours ? »
    return erreurs;
}

const HORLOGE = new Date('2026-09-04T10:00:00');   // un vendredi : quatre séances passées
const DEBUT = '2026-08-24', FIN_COURS = '2026-12-11', FIN_TRIMESTRE = '2026-12-21';
const MAR1 = '2026-08-25', JEU1 = '2026-08-27', MAR2 = '2026-09-01', JEU2 = '2026-09-03', LUNDI = '2026-09-07';

const DOSSIER_CAPTURES = process.env.DOSSIER_CAPTURES || '';
test.use({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: DOSSIER_CAPTURES ? 2 : 1 });

async function viderStockage(page) {
    await page.evaluate(async () => {
        localStorage.clear();
        if (window.db && db.memoryCache) db.memoryCache.clear();
        await new Promise((res) => {
            const req = indexedDB.deleteDatabase('LaboCodexDB');
            req.onsuccess = req.onerror = req.onblocked = () => res();
            setTimeout(res, 1500);
        });
    });
}

/** Un poste neuf : trimestre, cours, trois élèves, horaire du mardi et du jeudi, groupe-cours actif. */
async function configurerGroupeNeuf(page) {
    await page.evaluate(({ DEBUT, FIN_COURS, FIN_TRIMESTRE }) => {
        db.setSync('trimestres', [{ id: 'a2026', nom: 'Automne 2026', annee: 2026, session: 'A', actif: true }]);
        db.setSync('trimestreActif', 'a2026');
        db.setSync(cle('cadreCalendrier'), { dateDebut: DEBUT, finCours: FIN_COURS, finTrimestre: FIN_TRIMESTRE }); // security-ok: fixture de test locale
        db.setSync('cours', [{ id: 'COURS_378', codeCours: '601-101-MQ', nomCours: 'Littérature' }]);
        db.setSync('enseignants', [{ id: 'ENS_378', prenom: 'Prof', nom: 'Fictif' }]); // security-ok: fixture de test locale
        db.setSync(cle('groupeEtudiants'), Array.from({ length: 3 }, (_, i) => ({ // security-ok: fixture de test locale
            da: String(2100000 + i), nom: `Fictif${i + 1}`, prenom: 'Élève', groupe: '00001'
        })));
        db.setSync(cle('horaires'), []); // security-ok: fixture de test locale
        db.setSync(cle('groupesCours'), []); // security-ok: fixture de test locale
        naviguerVers('calendrier', 'trimestre');
    }, { DEBUT, FIN_COURS, FIN_TRIMESTRE });
    await attendreRepos(page);

    await page.evaluate(() => window.nouveauHoraireV2());
    await attendreRepos(page);
    await page.evaluate(() => {
        document.getElementById('v2-hor-groupeAssocie').value = '00001';
        document.getElementById('v2-hor-nom').value = 'Mardi et jeudi';
        document.getElementById('v2-hor-nbSeances').value = '2';
        window.mettreAJourSeancesHoraireV2();
    });
    await attendreRepos(page);
    await page.evaluate(() => {
        [['Mardi', 0], ['Jeudi', 1]].forEach(([jour, i]) => {
            document.getElementById(`v2-hor-seance-${i}-jour`).value = jour;
            document.getElementById(`v2-hor-seance-${i}-debut`).value = '08:00';
            document.getElementById(`v2-hor-seance-${i}-fin`).value = '10:00';
            document.getElementById(`v2-hor-seance-${i}-periodes`).value = '2';
        });
        window.sauvegarderHoraireV2();
    });
    await attendreRepos(page);

    await page.evaluate(() => window.nouveauGroupeCoursV2());
    await attendreRepos(page);
    await page.evaluate(() => {
        const horaireId = db.getSync(cle('horaires'), [])[0]?.id;
        const poser = (id, valeur) => { document.getElementById(id).value = valeur; };
        poser('v2-gc-trimestre', 'a2026'); poser('v2-gc-cours', 'COURS_378'); poser('v2-gc-groupe', '00001');
        poser('v2-gc-horaire', horaireId); poser('v2-gc-enseignant', 'ENS_378');
        window.sauvegarderGroupeCoursV2();
    });
    await attendreRepos(page);
    await page.evaluate(() => window.changerGroupeCoursActifV2(db.getSync(cle('groupesCours'), [])[0].id));
    await attendreRepos(page);
}

/** Quatre séances saisies (le deuxième élève absent le jeudi 3 sept.) et deux productions à remettre. */
async function semerPresencesEtRemises(page) {
    await page.evaluate(({ dates, JEU2, LUNDI }) => {
        const coursId = obtenirCoursActifId();   // la clé que la saisie des présences écrit (saisie-presences.js)
        const presences = [];
        dates.forEach((date) => ['2100000', '2100001', '2100002'].forEach((da) => {
            presences.push({ date, da, periodesPresentes: (da === '2100001' && date === JEU2) ? 0 : 2, notes: '', coursId });
        }));
        db.setSync(cle('presences'), presences); // security-ok: fixture de test locale
        db.setSync(cle('productions'), [ // security-ok: fixture de test locale
            { id: 'PROD_378_A', titre: 'Artefact 1', type: 'sommative', dateEcheance: JEU2 },
            { id: 'PROD_378_B', titre: 'Artefact 2', type: 'sommative', dateEcheance: LUNDI }]);
        genererCalendrierComplet();
        genererSeancesCompletes();
        calculerEtSauvegarderIndicesAssiduite();
        naviguerVers('calendrier', 'trimestre');
    }, { dates: [MAR1, JEU1, MAR2, JEU2], JEU2, LUNDI });
    await attendreRepos(page);
}

const etat = (page) => page.evaluate(() => {
    const zone = document.getElementById('v2-changementsCalendrier');
    const absent = (db.getSync(cle('indicesAssiduite'), {}).sommatif || {})['2100001'] || {};
    return {
        visible: !!zone && !zone.classList.contains('u-hide') && zone.offsetParent !== null,
        titre: zone.querySelector('strong') ? zone.querySelector('strong').textContent : '',
        lignes: [...zone.querySelectorAll('li')].map((li) => li.textContent.replace(/\s+/g, ' ').trim()),
        liens: [...zone.querySelectorAll('button[data-action="ChangementsCalendrier.ouvrirProduction"]')].map((b) => b.dataset.param),
        tauxGarde: absent.periodesPresentes + '/' + absent.periodesOffertes,
        presences: JSON.stringify(db.getSync(cle('presences'), [])),
        productions: JSON.stringify(db.getSync(cle('productions'), []))
    };
});

async function ouvrirPartieTrimestre(page) {
    // La partie « Trimestre » du Cadre : son contenu doit être à l'écran pour le formulaire des journées.
    await page.evaluate(() => {
        const carte = document.getElementById('accordeon-gestion-trimestres');
        if (carte.classList.contains('ferme')) carte.querySelector('.accordeon-header').click();
    });
    await attendreRepos(page);
}

async function capturer(page, nom) {
    if (!DOSSIER_CAPTURES) return;
    await page.addStyleTag({ content: '#notifications-pile { display: none !important; }' });
    // La liste au bas de l'écran, avec le formulaire des journées au-dessus d'elle.
    await page.evaluate(() => document.getElementById('v2-changementsCalendrier').scrollIntoView({ block: 'end' }));
    await attendreRepos(page);
    await page.screenshot({ path: path.join(DOSSIER_CAPTURES, nom) });
}

test('une journée sans cours ajoutée : la liste dit ce qui change, rien n\'est déplacé, le taux gardé suit', async ({ page }) => {
    test.setTimeout(120000);
    const erreurs = brancherEcouteurs(page);
    await page.clock.setFixedTime(HORLOGE);
    await suivreLesReactions(page);
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await viderStockage(page);
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await configurerGroupeNeuf(page);
    await semerPresencesEtRemises(page);
    await ouvrirPartieTrimestre(page);

    // AVANT : rien à signaler, rien à l'écran. L'élève absent le jeudi 3 : 6 périodes sur 8.
    const avant = await etat(page);
    expect(avant.visible).toBe(false);
    expect(avant.tauxGarde).toBe('6/8');

    // LE GESTE : « + Ajouter », le jeudi 3 septembre, « Ajouter ».
    await page.locator('[data-action="afficherFormEvenementV2"]').click();
    await page.locator('#v2-dateEvenement').fill(JEU2);
    await page.locator('#v2-descriptionEvenement').fill('Tempête fictive');
    await page.locator('#v2-btnConfirmerEvenement').click();
    await attendreRepos(page);

    const apres = await etat(page);
    expect(apres.visible, 'la liste paraît après l\'enregistrement').toBe(true);
    expect(apres.titre).toBe('Ce que le nouveau calendrier change');
    expect(apres.lignes).toEqual([
        'Artefact 1, remise du 3 septembre : ce jour est maintenant un congé.',
        'Artefact 2, remise du 7 septembre : passe de la semaine 3 à la semaine 2.',
        'Présences du 3 septembre : ce jour est maintenant un congé. Elles sont conservées.']);
    expect(apres.liens).toEqual(['PROD_378_A', 'PROD_378_B']);
    expect(apres.presences, 'aucune présence touchée').toBe(avant.presences);
    expect(apres.productions, 'aucune remise déplacée').toBe(avant.productions);
    expect(apres.tauxGarde, 'le jeudi sort du numérateur comme du dénominateur, tout de suite').toBe('6/6');
    await capturer(page, 'nouveau-calendrier-liste-clair-1180.png');
    if (DOSSIER_CAPTURES) {
        await page.evaluate(() => document.body.classList.remove('mode-clair'));   // l'apparence seule, sans écrire la préférence
        await capturer(page, 'nouveau-calendrier-liste-sombre-1180.png');
        await page.evaluate(() => document.body.classList.add('mode-clair'));
    }

    // LE LIEN : la fiche de la production, dans la sous-section des productions.
    await page.locator('#v2-changementsCalendrier button[data-param="PROD_378_A"]').click();
    await attendreRepos(page);
    await expect(page.locator('#formulaireProduction')).toBeVisible();
    expect(await page.evaluate(() => document.getElementById('productionTitre').value)).toBe('Artefact 1');

    // PLUS TARD (rechargement) : seule la remise sur un congé reste ; la semaine changée ne se redit pas.
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(() => naviguerVers('calendrier', 'trimestre'));
    await attendreRepos(page);
    await ouvrirPartieTrimestre(page);
    const plusTard = await etat(page);
    expect(plusTard.visible).toBe(true);
    expect(plusTard.titre).toBe('Remises qui tombent sur un congé');
    expect(plusTard.lignes).toEqual(['Artefact 1, remise du 3 septembre : ce jour est un congé.']);
    await capturer(page, 'nouveau-calendrier-plus-tard-clair-1180.png');

    // LA JOURNÉE RETIRÉE : plus rien à signaler ; le jeudi retrouve ses présences, le taux revient.
    await page.locator('#v2-journeesSansCoursContainer [data-action="supprimerEvenementV2"]').click();
    await attendreRepos(page);
    const retour = await etat(page);
    expect(retour.lignes.filter((l) => /congé/.test(l)), 'plus aucune remise sur un congé').toEqual([]);
    expect(retour.tauxGarde).toBe('6/8');
    expect(retour.presences).toBe(avant.presences);

    expect(erreurs, 'erreurs console pendant le parcours').toEqual([]);
});
