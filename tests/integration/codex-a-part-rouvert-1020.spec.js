import { test, expect } from '@playwright/test';
import { repondreRemplacer } from './harness/question-avant-de-remplacer.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// =======================================================================
// #1020 (22 déc. 2026, 1.286) — ROUVRIR LE CODEX À PART REPREND LE NOM HABITUEL
// =======================================================================
//
// Le défaut (mesuré le 4 oct. 2026) : rouvrir le codex à part écrit avant une suppression laissait à
// l'application le nom « … avant-suppression », et les mises à jour suivantes s'écrivaient sous ce nom.
// La fenêtre d'avant la suppression dit déjà que tout l'espace recule (mots du 15 oct.) : on n'y touche pas.
//
// Le banc fait les vrais gestes : ouvrir un codex par le menu (la poignée de Chrome imitée), écrire le codex à
// part (`Codex.ecrireAPartAvantSuppression`, la fenêtre et son bouton), le rouvrir par le menu, mettre à jour.
// Il lit le manifeste du fichier écrit, l'état de l'application et ce que reçoivent les poignées.
// Ce qui est imité : `showOpenFilePicker` et `showSaveFilePicker` (des poignées en mémoire qui consignent ce
// qu'on leur écrit). Ce qui reste inféré : la permission d'écrire que Chrome demande à une vraie poignée.

const NOM = 'Codex du banc 1020';
const CLE_GROUPE = 'a2031_groupeEtudiants';

// L'activation du toucher expire après environ 5 s (#988) : sur une machine chargée, la préparation du codex
// la dépasse, et « Ton codex est prêt » attend un clic que ce banc ne fait pas. Elle est épinglée « active »,
// comme dans codex-temoin-dit-vrai-lot-f ; cette fenêtre a ses propres bancs.
test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'userActivation', { configurable: true, value: { isActive: true } }));
});

async function demarrer(page) {
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(async () => {
        localStorage.clear();
        sessionStorage.clear();
        if (window.db && db.memoryCache) db.memoryCache.clear();
        await new Promise((res) => {
            const req = indexedDB.deleteDatabase('LaboCodexDB');
            req.onsuccess = req.onerror = req.onblocked = () => res();
            setTimeout(res, 1500);
        });
    });
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate((cleGroupe) => {
        window.__messages = [];
        ['succes', 'erreur', 'warning', 'info'].forEach((sorte) => {
            const origine = window.notifications[sorte];
            window.notifications[sorte] = function (titre, detail) { window.__messages.push({ sorte, titre, detail }); return origine.apply(this, arguments); };
        });
        window.__ecrits = [];          // { fichier, blob, parPoignee } : tout ce qui a été écrit, dans l'ordre
        window.__destinations = [];    // les noms proposés à la fenêtre de destination
        const poigneeQuiConsigne = (nom, fichier, parPoignee) => ({
            kind: 'file', name: nom,
            getFile: async () => fichier,
            createWritable: async () => {
                let recu = null;
                return { write: async (b) => { recu = b; }, abort: async () => {}, close: async () => { window.__ecrits.push({ fichier: nom, blob: recu, parPoignee }); } };
            }
        });
        window.__poigneeDOuverture = (nom, fichier) => poigneeQuiConsigne(nom, fichier, 'ouverture');
        window.showSaveFilePicker = async ({ suggestedName }) => {
            window.__destinations.push(suggestedName);
            return poigneeQuiConsigne(suggestedName, null, 'destination');
        };
        window.SecuriteExportPreview.previewZipEtConfirmer = async () => true;
        db.setSync('trimestres', [{ id: 'a2031', nom: 'Automne 2031 (banc)', session: 'A', annee: 2031, actif: true, archive: false }]);
        db.setSync(cleGroupe, [{ id: 1, da: '9000031', nom: 'Fictif', prenom: 'Alix', groupe: '01' }]);
    }, CLE_GROUPE);
    await page.evaluate(() => db.flush());
}

const fenetre = (page) => page.evaluate(() => {
    const o = document.getElementById('overlay-ui-dialogue');
    if (!o || o.getClientRects().length === 0) return null;
    return { titre: o.querySelector('.modal-titre').textContent, texte: o.querySelector('.modal-section').textContent.trim() };
});
const attendreFenetre = async (page, titre) => {
    await expect.poll(async () => (await fenetre(page))?.titre ?? null, { timeout: 30000 }).toBe(titre);
    return fenetre(page);
};
const cliquerDansFenetre = (page, texte) => page.locator('#overlay-ui-dialogue .modal-actions button', { hasText: texte }).click();

/** Le manifeste du n-ième fichier écrit. */
const manifesteEcrit = (page, i) => page.evaluate(async (i) => {
    const e = window.__ecrits[i];
    const zip = await JSZip.loadAsync(await e.blob.arrayBuffer());
    const m = JSON.parse(await zip.file('codex-manifeste.json').async('string'));
    return { fichier: e.fichier, parPoignee: e.parPoignee, nom: m.nom, nomHabituel: m.nomHabituel };
}, i);

/** Ouvre par le menu (Chrome) le fichier `source` : un Blob de la page, rendu par `fabriquer`. Sans recharger. */
async function ouvrirParLeMenu(page, fabriquer, nomFichier, espaceSansCodex = true) {
    await page.evaluate(async ({ corps, nomFichier }) => {
        const blob = await (new Function('return (' + corps + ')')())();
        const leFichier = new File([blob], nomFichier, { type: 'application/zip' });
        window.showOpenFilePicker = async () => [window.__poigneeDOuverture(nomFichier, leFichier)];
        window.__ouverture = Codex.actionOuvrir();
    }, { corps: fabriquer.toString(), nomFichier });
    if (espaceSansCodex) await repondreRemplacer(page);   // l'espace du banc n'est encore dans aucun codex
    const f = await attendreFenetre(page, 'Recharger la page');
    await cliquerDansFenetre(page, 'Annuler');
    await page.evaluate(() => window.__ouverture);
    return f;
}

test('#1020 · le codex à part porte le nom habituel ; rouvert, l\'application reprend ce nom et ne tient pas son fichier', async ({ page }) => {
    test.setTimeout(180000);
    page.setDefaultTimeout(20000);
    await demarrer(page);

    // 1. Un codex habituel, ouvert par le menu : l'application le tient (Chrome), sous son nom.
    await ouvrirParLeMenu(page, `async () => (await Codex.generer({ nom: ${JSON.stringify(NOM)} })).blob`, 'codex-habituel.zip');
    expect(await page.evaluate(() => Codex.etat().nom)).toBe(NOM);
    expect(await page.evaluate(() => Codex.cheminDeLaProchaineEcriture(false)), 'témoin : le fichier habituel est tenu').toBe('tenu');

    // 2. Le codex à part : la fenêtre (mots du 15 oct., inchangés), puis l'écriture, sans adoption.
    await page.evaluate(() => { window.__aPart = Codex.ecrireAPartAvantSuppression('Supprimer le trimestre « Banc » efface pour de bon ses données.'); });
    const avant = await attendreFenetre(page, 'Avant de supprimer, un codex à part');
    expect(avant.texte).toContain('Le rouvrir ramènerait ce que tu supprimes, mais remettrait aussi le reste de tes données dans leur état d\'aujourd\'hui');
    await cliquerDansFenetre(page, 'Écrire le codex à part');
    expect(await page.evaluate(() => window.__aPart)).toBe(true);
    const aPart = await manifesteEcrit(page, 0);
    expect(aPart.fichier).toMatch(/^codex-Codex-du-banc-1020-avant-suppression-\d{4}-\d{2}-\d{2}-\d{2}h\d{2}\.zip$/);
    expect(aPart).toMatchObject({ parPoignee: 'destination', nom: NOM + ' avant-suppression', nomHabituel: NOM });
    expect(await page.evaluate(() => Codex.etat().nom), 'écrire le codex à part ne change pas le nom du codex').toBe(NOM);

    // 3. La suppression a lieu, puis du travail se fait.
    await page.evaluate(async (cleGroupe) => {
        db.setSync(cleGroupe, (db.getSync(cleGroupe, []) || []).concat([{ id: 2, da: '9000032', nom: 'Inventée', prenom: 'Maude', groupe: '01' }]));
        await db.flush();
    }, CLE_GROUPE);

    // 4. Le codex à part rouvert par le menu : l'avis dans la fenêtre qui reste, le nom habituel repris.
    await page.evaluate(() => { window.__messages.length = 0; });
    const suite = await ouvrirParLeMenu(page, 'async () => window.__ecrits[0].blob', aPart.fichier, false);   // le codex habituel est actif et à jour : aucune question
    expect(suite.texte).toMatch(/^Ton espace est revenu à son état du \d{1,2}(er)? \S+ \d{4}\. Tes prochaines mises à jour s'écriront dans « Codex du banc 1020 » ; le fichier mis à part reste intact\./);
    expect(suite.texte).toContain('Codex chargé depuis « ' + aPart.fichier + ' »');
    expect(await page.evaluate(() => Codex.etat().nom)).toBe(NOM);
    expect((await page.evaluate(() => window.__messages.filter((m) => m.sorte === 'succes').map((m) => m.titre)))).toContain('Codex ouvert : ' + NOM);
    // L'espace a bien reculé (c'est ce que la fenêtre annonce) : l'élève ajoutée après n'y est plus.
    expect((await page.evaluate((c) => db.getSync(c, []), CLE_GROUPE)).map((e) => e.prenom)).toEqual(['Alix']);

    // 5. La mise à jour suivante ne réécrit PAS le fichier mis à part : elle demande où écrire, sous le nom habituel.
    expect(await page.evaluate(() => Codex.cheminDeLaProchaineEcriture(false))).toBe('fenetre');
    const nbAvant = await page.evaluate(() => window.__ecrits.length);
    await page.evaluate(() => Codex.actionEnregistrer());
    await expect.poll(() => page.evaluate(() => window.__ecrits.length), { timeout: 30000 }).toBe(nbAvant + 1);
    const maj = await manifesteEcrit(page, nbAvant);
    expect(maj.parPoignee, 'écrit par la fenêtre de destination, pas par la poignée du fichier mis à part').toBe('destination');
    expect(maj.fichier).toMatch(/^codex-Codex-du-banc-1020-\d{4}-/);
    expect(maj.fichier).not.toContain('avant-suppression');
    expect(maj.nom).toBe(NOM);
    expect(maj.nomHabituel, 'un codex ordinaire ne porte pas le champ').toBeUndefined();
    expect(await page.evaluate(() => window.__ecrits.filter((e) => e.parPoignee === 'ouverture').length), 'aucune poignée d\'ouverture n\'a reçu d\'écriture').toBe(0);
});

test('#1020 · un codex à part écrit avant la 1.286 (sans le champ) : le suffixe exact est retiré du nom', async ({ page }) => {
    test.setTimeout(180000);
    page.setDefaultTimeout(20000);
    await demarrer(page);
    // Le fichier d'avant : le manifeste ne porte que son nom, « … avant-suppression ».
    const suite = await ouvrirParLeMenu(page, `async () => (await Codex.generer({ nom: ${JSON.stringify(NOM + ' avant-suppression')} })).blob`, 'codex-ancien-a-part.zip');
    expect(suite.texte).toContain('Tes prochaines mises à jour s\'écriront dans « ' + NOM + ' » ; le fichier mis à part reste intact.');
    expect(await page.evaluate(() => Codex.etat().nom)).toBe(NOM);
    expect(await page.evaluate(() => Codex.cheminDeLaProchaineEcriture(false)), 'son fichier n\'est pas tenu non plus').toBe('fenetre');
});

test('#1020 · un codex ordinaire s\'ouvre comme avant : son nom, son fichier tenu, aucun avis', async ({ page }) => {
    test.setTimeout(180000);
    page.setDefaultTimeout(20000);
    await demarrer(page);
    const suite = await ouvrirParLeMenu(page, `async () => (await Codex.generer({ nom: ${JSON.stringify(NOM)} })).blob`, 'codex-habituel.zip');
    expect(suite.texte).toMatch(/^Codex chargé depuis « codex-habituel\.zip »/);
    expect(suite.texte).not.toContain('Ton espace est revenu');
    expect(await page.evaluate(() => Codex.etat().nom)).toBe(NOM);
    expect(await page.evaluate(() => Codex.cheminDeLaProchaineEcriture(false))).toBe('tenu');
});
