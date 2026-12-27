import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ouvrirEspaceVide, mettreLaClasseEnPlace } from './harness/classe-de-banc.js';

// Captures : CAPTURES_PARCOURS=1 les écrit dans « plans de travail/captures-2026-12-01-exports/ ».
const DOSSIER = process.env.CAPTURES_PARCOURS
    ? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'plans de travail', 'captures-2026-12-01-exports')
    : '';

// =======================================================================
// CORRECTIF DU 1er DÉC. 2026, À L'ÉCRAN : A (#1337) ET D (#1340)
// =======================================================================
//
//  · A — vécu par Grégoire sur l'iPad : le PDF d'une seule rétroaction, ouvert dans son onglet, s'enregistrait sous
//    « Unknown ». L'onglet reste l'aperçu ; au retour, la carte « Export Léa » dit que le PDF est ouvert dans un autre
//    onglet et offre « Télécharger le PDF » : le fichier porte le nom du ZIP (Nom_DA_<production>_Evalue.pdf). Le
//    message s'en va au prochain export et à la sortie de la section. Textes acceptés par Grégoire, mot pour mot.
//  · D — dans le PDF de synthèse, « Rétroaction par critère » : un commentaire qui porte une chaîne de 150 caractères
//    sans espace débordait à droite. La colonne coupe maintenant la chaîne ; la palette « Rétroaction » d'Évaluer aussi.
// La logique de A, B et C est tenue par tests/unit/exports-2026-12-01.test.js. Données manifestement fictives
// (règle 6) : la classe du banc (classe-de-banc.js). Chromium seulement ici : le verdict WebKit se prend sur le Mac.

const MESSAGE = 'Le PDF de la rétroaction est ouvert dans un autre onglet. Quand tu as vérifié ce PDF, télécharge-le ici : '
    + 'le fichier téléchargé porte le nom et le DA de l\'étudiant·e, comme Léa l\'attend.';
const MESSAGE_ANONYME = 'Le PDF de la rétroaction est ouvert dans un autre onglet. Quand tu as vérifié ce PDF, télécharge-le ici.';

async function ouvrirLExportLea(page) {
    await ouvrirEspaceVide(page, 1180);
    await mettreLaClasseEnPlace(page);
    await page.evaluate(() => {
        const gc = db.getSync('groupeCoursActif', null);
        db.setSync(cle('productions'), [{ id: 'PROD_journal3', titre: 'Journal 3', type: 'travail', ponderation: 50, coursId: gc && gc.coursId, dansBibliotheque: true }]); // security-ok: fixture
        // Une seule évaluation verrouillée, sans copie : la synthèse seule, un seul PDF.
        db.setSync(cle('evaluationsSauvegardees'), [{ id: 'EVAL_banc_1', etudiantDA: '2390003', productionId: 'PROD_journal3', groupeCoursId: gc && gc.id, verrouillee: true, criteres: [] }]); // security-ok: fixture
        if (window.backupReminder) window.backupReminder.reporterApresMiseAJourDuCodex();
        // La synthèse du banc : un PDF fictif, prêt tout de suite.
        travauxExportPDF.genererDocSyntheseSeule = async () => {
            const doc = new window.jspdf.jsPDF();
            doc.text('Synthese fictive', 20, 20);
            return { doc, synthese: { ajoutee: true } };
        };
        afficherSection('evaluations');
        afficherSousSection('evaluations-exporter');
    });
    await page.waitForFunction(() => !!document.getElementById('travaux-archivage-lea-production'));
    await page.selectOption('#travaux-archivage-lea-production', 'PROD_journal3');
}

async function exporterUnSeulPdf(page) {
    const ongletAttendu = page.waitForEvent('popup');
    await page.click('[data-action="travauxUI.lancerExportLea"]');
    const onglet = await ongletAttendu;
    await expect.poll(() => onglet.url()).toMatch(/^blob:/);
    return onglet;
}

test('A — après l\'export d\'un seul PDF, la carte « Export Léa » offre de le télécharger sous son nom ; le message s\'en va au prochain export', async ({ page }) => {
    test.setTimeout(240000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await ouvrirLExportLea(page);

    const bloc = page.locator('#travaux-lea-pdf-dans-onglet');
    const bouton = page.locator('[data-action="travauxUI.telechargerPdfDeLOnglet"]');
    await expect(bloc).toBeHidden();                          // rien avant l'export

    // 1. L'export : l'onglet reçoit le PDF, la carte le dit et offre le bouton.
    const onglet = await exporterUnSeulPdf(page);
    await expect(bloc).toBeVisible();
    await expect(page.locator('#travaux-lea-pdf-dans-onglet-texte')).toHaveText(MESSAGE);
    await expect(bouton).toHaveText('Télécharger le PDF');
    await expect(page.locator('#travaux-lea-un-seul-pdf')).toHaveText('Un seul PDF : il s\'ouvrira dans un nouvel onglet.');   // inchangée
    if (DOSSIER) {
        await page.bringToFront();
        await bloc.scrollIntoViewIfNeeded();
        await page.screenshot({ path: path.join(DOSSIER, 'A-carte-export-lea-1180.png') });
    }

    // 2. L'onglet fermé, le bouton télécharge le même PDF sous le nom du ZIP.
    await onglet.close();
    const telechargement = page.waitForEvent('download');
    await bouton.click();
    const fichier = await telechargement;
    expect(fichier.suggestedFilename()).toBe('Cormoran_2390003_Journal-3_Evalue.pdf');
    const octets = await (await import('node:fs/promises')).readFile(await fichier.path());
    expect(octets.subarray(0, 5).toString()).toBe('%PDF-');
    await expect(bloc).toBeVisible();                         // il reste jusqu'au prochain export

    // 3. La carte redessinée (un retour dans la section) garde l'offre.
    await page.evaluate(() => travauxUI.afficherArchivage());
    await expect(bloc).toBeVisible();
    await page.selectOption('#travaux-archivage-lea-production', 'PROD_journal3');

    // 4. En anonymisation, le fichier ne porte ni nom ni DA : le message s'arrête après « télécharge-le ici. »
    await page.evaluate(() => {
        const vrai = travauxArchivage.pdfDansLOnglet.courant;
        travauxArchivage.pdfDansLOnglet.courant = () => Object.assign({}, vrai(), { anonyme: true });
        window.dispatchEvent(new CustomEvent('travaux-pdf-dans-onglet'));
        travauxArchivage.pdfDansLOnglet.courant = vrai;
    });
    await expect(page.locator('#travaux-lea-pdf-dans-onglet-texte')).toHaveText(MESSAGE_ANONYME);

    // 5. Le prochain export : le message s'en va dès qu'il part, puis revient pour le PDF neuf.
    await page.evaluate(() => {
        window.__liberer = null;
        const pret = travauxExportPDF.genererDocSyntheseSeule;
        travauxExportPDF.genererDocSyntheseSeule = () => new Promise((fin) => { window.__liberer = () => pret().then(fin); });
    });
    const second = page.waitForEvent('popup');
    await page.click('[data-action="travauxUI.lancerExportLea"]');
    const onglet2 = await second;
    await expect(bloc).toBeHidden();
    await page.evaluate(() => window.__liberer());
    await expect.poll(() => onglet2.url()).toMatch(/^blob:/);
    await expect(bloc).toBeVisible();
    await expect(page.locator('#travaux-lea-pdf-dans-onglet-texte')).toHaveText(MESSAGE);

    // 6. La sortie de la section : le message n'y est plus au retour.
    await page.evaluate(() => afficherSousSection('evaluations-liste'));
    await page.evaluate(() => afficherSousSection('evaluations-exporter'));
    await page.waitForFunction(() => !!document.getElementById('travaux-lea-pdf-dans-onglet'));
    await expect(bloc).toBeHidden();
    await onglet2.close();

    expect(erreurs).toEqual([]);
});

test('D — « Rétroaction par critère » du PDF de synthèse : une chaîne de 150 caractères sans espace est coupée dans sa colonne', async ({ page }) => {
    test.setTimeout(240000);
    await ouvrirEspaceVide(page, 1180);
    await mettreLaClasseEnPlace(page);
    const mesure = await page.evaluate(() => {
        const longue = '═'.repeat(150);
        const feedback = {
            scale: [{ code: 'I', label: 'Insuffisant', color: '#c0392b' }, { code: 'M', label: 'Maîtrisé', color: '#27ae60' }],
            criteria: [
                { key: 'c1', name: 'Structure', code: 'M', weight: 50, comment: 'Le plan est clair et les transitions portent le raisonnement.' },
                { key: 'c2', name: 'Rigueur', code: 'I', weight: 50, comment: 'Chaque affirmation reste à appuyer. ' + longue + ' FIN FICTIVE ' + longue }
            ]
        };
        const html = syntheseRetroactionRendu.rendreSyntheseHTML(feedback);
        const conteneur = document.createElement('div');
        conteneur.id = 'banc-synthese-d';
        conteneur.style.cssText = 'position: absolute; left: 0; top: 0; z-index: 99999;';
        conteneur.innerHTML = html;                            // security-ok: fixture du banc, rendu échappé par le module
        document.body.appendChild(conteneur);
        const pagePdf = conteneur.firstElementChild;
        const titre = [...pagePdf.querySelectorAll('section')].find((s) => s.textContent.includes('Rétroaction par critère'));
        const cadre = titre.querySelector('div[style*="overflow: hidden"]');
        const droiteCadre = cadre.getBoundingClientRect().right;
        // #668, lot 6 : chaque critère est un bloc (la rangée, puis l'encadré s'il y en a un) ; on mesure la rangée.
        const lignes = [...cadre.children].map((bloc) => bloc.firstElementChild);
        return {
            largeurPage: pagePdf.getBoundingClientRect().width,
            defilementPage: pagePdf.scrollWidth,
            lignes: lignes.map((l) => {
                const commentaire = l.lastElementChild;
                return {
                    deborde: commentaire.getBoundingClientRect().right > droiteCadre + 0.5 || commentaire.scrollWidth > commentaire.clientWidth + 1,
                    hauteur: Math.round(commentaire.getBoundingClientRect().height),
                    largeurNom: Math.round(l.firstElementChild.getBoundingClientRect().width)
                };
            })
        };
    });
    if (DOSSIER) await page.locator('#banc-synthese-d').screenshot({ path: path.join(DOSSIER, 'D-synthese-chaine-longue.png') });
    expect(mesure.defilementPage, 'la page du PDF ne s\'élargit pas').toBeLessThanOrEqual(Math.ceil(mesure.largeurPage));
    expect(mesure.lignes.map((l) => l.deborde)).toEqual([false, false]);
    expect(mesure.lignes[1].hauteur, 'la chaîne est coupée sur plusieurs lignes').toBeGreaterThan(mesure.lignes[0].hauteur * 3);
    expect(mesure.lignes.map((l) => l.largeurNom), 'la colonne du nom garde sa largeur').toEqual([130, 130]);

    // La palette « Rétroaction » d'Évaluer (ses vues « Spécifique » et « Bilan », `.retro-vue-contenu`) : même défaut, même remède.
    const palette = await page.evaluate(() => {
        const hote = document.createElement('div');
        hote.style.cssText = 'position: absolute; left: 0; top: 0; width: 320px;';
        const vue = document.createElement('div');
        vue.className = 'retro-vue-contenu eval-retro-contenu';
        vue.textContent = 'Commentaire fictif ' + '═'.repeat(150);
        hote.appendChild(vue);
        document.body.appendChild(hote);
        const r = { largeur: vue.clientWidth, defilement: vue.scrollWidth };
        hote.remove();
        return r;
    });
    expect(palette.defilement, 'la vue de la palette ne déborde pas').toBeLessThanOrEqual(palette.largeur);
});
