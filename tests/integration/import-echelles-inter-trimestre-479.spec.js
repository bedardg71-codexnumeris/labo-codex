import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { ecouterDialoguesEtQuestions } from './harness/questions-de-l-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// ============================================================================
// #479 (1.296, lot B) — IMPORTER UNE ÉCHELLE D'UN AUTRE TRIMESTRE.
//
// LE DÉFAUT, reproduit le 23 déc. 2026 sous Chromium sur ce même décor : le menu
// « Importer depuis un autre trimestre » de la bibliothèque des échelles cherchait
// les clés finissant par `_echelles`. Les échelles d'un trimestre vivent sous
// `<trimestre>_echellesTemplates` : aucun trimestre n'était offert. Le magasin des
// échelles reçues, `partage_echelles`, finit ainsi : il sortait comme un trimestre,
// « P artage (1 échelle) ».
//
// LE GESTE, après le lot : le patron des grilles et des pratiques. L'échelle est
// COPIÉE dans le trimestre actif (identifiant neuf, provenance), la source n'est
// jamais écrite, un second import ne crée pas de jumelle, un trimestre clos ne
// reçoit rien.
//
// Données fictives. Le décor sème de VRAIS trimestres (`trimestres`,
// `trimestreActif`) : `cle()` et la garde du trimestre clos lisent ceux-là, pas
// des fonctions remplacées par le banc.
//
// BREAK-TESTS joués le 23 déc. 2026 (rouge constaté, puis remis) :
//   - sur le code d'avant le lot : les essais 1, 2, 3, 4, 5 et 6 rougissent ;
//   - `delete copie.idOriginal` retiré → essai 3 rouge ;
//   - `JSON.parse(JSON.stringify(...))` remplacé par `{ ...echelleSource }` → essai 3 rouge
//     (la copie partage ses niveaux avec la source) ;
//   - garde d'identité retirée (`garde.liste` toujours écrite) → essais 4 et 5 rouges ;
//   - garde du trimestre clos retirée de la liste → essai 6 rouge.
// ============================================================================

const patternsAttendus = [
    /version\.json.*access control/i,
    /Cross origin requests are only supported/i,
    /Not allowed to load local resource.*\.(svg|png)/i,
    /Failed to load resource/i,
    /blocked by CORS policy/i
];
const estErreurAttendue = (msg) => patternsAttendus.some((re) => re.test(msg));

function brancherErreurs(page) {
    const erreurs = [];
    page.on('pageerror', (e) => { const m = `pageerror: ${e.message}`; if (!estErreurAttendue(m)) erreurs.push(m); });
    page.on('console', (msg) => {
        if (msg.type() === 'error') { const m = `console.error: ${msg.text()}`; if (!estErreurAttendue(m)) erreurs.push(m); }
    });
    page.on('dialog', (d) => d.accept());
    return erreurs;
}

// L'échelle source : repères de maîtrise, valeurs, configuration, et les traces d'une vie
// antérieure (`idOriginal`, `metadata_cc`) que la copie ne doit pas emporter.
const ECHELLE_A26 = {
    id: 'ECH_FICTIVE_A26', nom: 'IDME fictive', dansBibliotheque: true,
    idOriginal: 'ECH_ANCETRE_FICTIF',
    metadata_cc: { auteur_original: 'Enseignante fictive', licence: 'CC BY-NC-SA 4.0' },
    seuilSuffisance: 'D', seuilMaitrise: 'M',
    config: { afficherValeurs: true, typeEchelle: 'niveaux' },
    niveaux: [
        { code: 'I', nom: 'Insuffisant', min: 0, max: 59, valeurCalcul: 50, couleur: '#c0392b' },
        { code: 'D', nom: 'En développement', min: 60, max: 74, valeurCalcul: 65, couleur: '#e67e22' },
        { code: 'M', nom: 'Maîtrisé', min: 75, max: 89, valeurCalcul: 80, couleur: '#2980b9' },
        { code: 'E', nom: 'Étendu', min: 90, max: 100, valeurCalcul: 100, couleur: '#27ae60' }
    ]
};
const ECHELLE_A26_BIS = {
    id: 'ECH_FICTIVE_A26_BIS', nom: 'Trois niveaux fictifs', dansBibliotheque: true,
    niveaux: [
        { code: 'A', nom: 'Bas', min: 0, max: 59, valeurCalcul: 40 },
        { code: 'B', nom: 'Moyen', min: 60, max: 79, valeurCalcul: 70 },
        { code: 'C', nom: 'Haut', min: 80, max: 100, valeurCalcul: 90 }
    ]
};

/** Ouvre l'application et sème deux trimestres : h2099 actif, a2098 source. */
async function ouvrir(page, { actifClos = false } = {}) {
    const erreurs = brancherErreurs(page);
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(({ a26, a26bis, actifClos }) => {
        db.setSync('trimestres', [
            { id: 'h2099', nom: 'Hiver 2099', annee: 2099, session: 'H', actif: true, archive: actifClos },
            { id: 'a2098', nom: 'Automne 2098', annee: 2098, session: 'A', actif: false, archive: true },
            { id: 'e2098', nom: 'Été 2098', annee: 2098, session: 'E', actif: false }
        ]);
        db.setSync('trimestreActif', 'h2099');
        db.setSync('h2099_echellesTemplates', [{ id: 'ECH_LOCALE', nom: 'Échelle du trimestre actif', dansBibliotheque: true, niveaux: [{ code: 'X', nom: 'Seul', min: 0, max: 100, valeurCalcul: 100 }] }]);
        db.setSync('a2098_echellesTemplates', [a26, a26bis]);
        db.setSync('e2098_echellesTemplates', []);
        // Le magasin des échelles REÇUES d'une ou d'un collègue : ce n'est pas un trimestre.
        db.setSync('partage_echelles', [{ id: 'ECH_RECUE', nom: 'Échelle reçue fictive', niveaux: [] }]);
        db.setSync('bibliothequeEchelles', []);
        db.setSync('repertoiresBibliotheques', []);
        const rappel = document.getElementById('overlay-backup-reminder');
        if (rappel) rappel.remove();
    }, { a26: ECHELLE_A26, a26bis: ECHELLE_A26_BIS, actifClos });
    expect(await page.evaluate(() => window.cle('echellesTemplates'))).toBe('h2099_echellesTemplates');
    return erreurs;
}

/** Les gestes de l'enseignant·e : ouvrir la fenêtre, déplier le repli, choisir le trimestre, « Voir les échelles ». */
async function ouvrirApercu(page) {
    await page.evaluate(() => window.afficherBibliothequeEchelles());
    await page.click('#modalBibliothequeEchelles details[data-repli="import-trimestre"] > summary');
    await page.selectOption('#selectTrimestreImportEchelles', 'a2098');
    await page.click('#modalBibliothequeEchelles [data-action="afficherEchellesTrimestreModal"]');
}

const optionsDuMenu = (page) => page.evaluate(() => {
    const sel = document.getElementById('selectTrimestreImportEchelles');
    return sel ? Array.from(sel.options).map((o) => ({ valeur: o.value, texte: o.textContent.trim() })) : null;
});

test('#479 · 1 · le trimestre qui a des échelles est offert, le magasin des échelles reçues ne l\'est pas', async ({ page }) => {
    const erreurs = await ouvrir(page);
    const liste = await page.evaluate(() => window.listerTrimestresAvecEchelles());
    // a2098 seul : h2099 est l'actif, e2098 n'a aucune échelle, `partage_echelles` n'est pas un trimestre.
    expect(liste).toEqual([{ id: 'a2098', nom: 'Automne 2098', nombre: 2 }]);

    await page.evaluate(() => window.afficherBibliothequeEchelles());
    const options = await optionsDuMenu(page);
    expect(options.map((o) => o.valeur).filter(Boolean)).toEqual(['a2098']);
    expect(options.map((o) => o.texte).join(' | ')).toContain('Automne 2098 (2 échelles)');
    expect(options.map((o) => o.texte).join(' | ')).not.toMatch(/artage/);
    expect(erreurs).toEqual([]);
});

test('#479 · 2 · le repli d\'import est au pied de « Dans ce trimestre », et « Voir les échelles » montre les deux échelles', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await page.evaluate(() => window.afficherBibliothequeEchelles());

    // Où est le menu : dans la colonne qui porte la liste du trimestre, pas dans celle de la bibliothèque.
    const colonne = await page.evaluate(() => {
        const sel = document.getElementById('selectTrimestreImportEchelles');
        const remonter = (depart, idListe) => {
            for (let n = depart; n && n !== document.body; n = n.parentElement) {
                if (n.querySelector('#' + idListe)) return n;
            }
            return null;
        };
        const hoteTrimestre = remonter(sel, 'listeEchellesDansBibliotheque');
        return {
            avecListeTrimestre: !!hoteTrimestre,
            sansListeBibliotheque: !!hoteTrimestre && !hoteTrimestre.querySelector('#listeEchellesDisponibles')
        };
    });
    expect(colonne).toEqual({ avecListeTrimestre: true, sansListeBibliotheque: true });

    const apercu = await page.evaluate(() => {
        document.getElementById('selectTrimestreImportEchelles').value = 'a2098';
        window.afficherEchellesTrimestreModal();
        const preview = document.getElementById('previewEchellesTrimestre');
        return {
            display: getComputedStyle(preview).display,
            texte: preview.textContent.replace(/\s+/g, ' ').trim(),
            boutons: Array.from(preview.querySelectorAll('[data-action="importerUneEchelleTrimestre"]'))
                .map((b) => b.dataset.param + ' ' + b.dataset.param2)
        };
    });
    expect(apercu.display).not.toBe('none');
    expect(apercu.texte).toContain('IDME fictive');
    expect(apercu.texte).toContain('4 niveaux');
    expect(apercu.texte).toContain('Trois niveaux fictifs');
    expect(apercu.boutons).toEqual(['a2098 ECH_FICTIVE_A26', 'a2098 ECH_FICTIVE_A26_BIS']);
    expect(erreurs).toEqual([]);
});

test('#479 · 3 · l\'échelle importée est une copie : identifiant neuf, provenance, contenu gardé, source intacte', async ({ page }) => {
    const erreurs = await ouvrir(page);
    const sourceAvant = await page.evaluate(() => JSON.stringify(db.getSync('a2098_echellesTemplates')));

    await ouvrirApercu(page);
    await page.click('#previewEchellesTrimestre [data-action="importerUneEchelleTrimestre"][data-param2="ECH_FICTIVE_A26"]');
    await page.waitForFunction(() => (db.getSync('h2099_echellesTemplates', []) || []).length === 2);
    await page.evaluate(() => window.db.flush());

    const etat = await page.evaluate(() => ({
        actif: db.getSync('h2099_echellesTemplates'),
        source: JSON.stringify(db.getSync('a2098_echellesTemplates')),
        bibliotheque: db.getSync('bibliothequeEchelles', []),
        recues: db.getSync('partage_echelles', []).length,
        aujourdhui: new Date().toISOString().slice(0, 10)
    }));
    const copie = etat.actif[1];

    // Identifiant neuf, et la copie ne répond pas à l'identifiant de sa source ni à celui de son ancêtre.
    expect(copie.id).toMatch(/^ECH_/);
    expect(copie.id).not.toBe(ECHELLE_A26.id);
    expect(copie.idOriginal).toBeUndefined();
    expect(copie.metadata_cc).toBeUndefined();
    // Provenance : l'échelle et le trimestre d'où elle vient.
    expect(copie.inspireDe).toEqual({ nom: 'IDME fictive', auteur: 'Enseignante fictive', date: etat.aujourdhui, sourceId: 'ECH_FICTIVE_A26' });
    expect(copie.inspireDeTrimestre).toBe('a2098');
    // Contenu : nom, niveaux et valeurs, repères de maîtrise, configuration.
    expect(copie.nom).toBe('IDME fictive');
    expect(copie.niveaux).toEqual(ECHELLE_A26.niveaux);
    expect(copie.seuilSuffisance).toBe('D');
    expect(copie.seuilMaitrise).toBe('M');
    expect(copie.config).toEqual(ECHELLE_A26.config);
    expect(copie.dansBibliotheque).toBe(true);
    // Ce qui n'a pas bougé : l'échelle déjà là, la source (octet pour octet), la bibliothèque, les échelles reçues.
    expect(etat.actif[0].id).toBe('ECH_LOCALE');
    expect(etat.source).toBe(sourceAvant);
    expect(etat.bibliotheque).toEqual([]);
    expect(etat.recues).toBe(1);

    // Copie en profondeur (#1298) : changer un niveau de la copie ne change pas la source, même en mémoire.
    const partage = await page.evaluate(async () => {
        // Le MÊME objet source avant et après : une relecture du magasin rendrait un objet neuf, et l'essai ne verrait rien.
        const source = db.getSync('a2098_echellesTemplates')[1];
        const res = await window.copierEchelleDepuisTrimestre(source, 'a2098');
        res.echelle.niveaux[0].nom = 'CHANGÉ DANS LA COPIE';
        return { ajoutee: res.ajoutee, nomSource: source.niveaux[0].nom, memeTableau: res.echelle.niveaux === source.niveaux };
    });
    expect(partage).toEqual({ ajoutee: true, nomSource: 'Bas', memeTableau: false });

    // L'échelle importée paraît dans « Dans ce trimestre » de la fenêtre rouverte.
    const rangees = await page.evaluate(() => document.getElementById('listeEchellesDansBibliotheque').textContent);
    expect(rangees).toContain('IDME fictive');
    expect(erreurs).toEqual([]);
});

test('#479 · 4 · un second import de la même échelle ne crée pas de jumelle, et nomme celle qui est là', async ({ page }) => {
    const erreurs = await ouvrir(page);
    const res = await page.evaluate(async () => {
        const source = db.getSync('a2098_echellesTemplates')[0];
        const un = await window.copierEchelleDepuisTrimestre(source, 'a2098');
        // L'enseignant·e renomme sa copie entre les deux imports : c'est ce nom-là qui doit être dit.
        const liste = db.getSync('h2099_echellesTemplates');
        liste.find((e) => e.id === un.echelle.id).nom = 'IDME fictive, retouchée';
        db.setSync('h2099_echellesTemplates', liste);
        const deux = await window.copierEchelleDepuisTrimestre(source, 'a2098');
        return {
            un: un.ajoutee, deux: deux.ajoutee, conflit: deux.conflit && deux.conflit.nom,
            noms: db.getSync('h2099_echellesTemplates').map((e) => e.nom)
        };
    });
    expect(res.un).toBe(true);
    expect(res.deux).toBe(false);
    expect(res.conflit).toBe('IDME fictive, retouchée');
    expect(res.noms).toEqual(['Échelle du trimestre actif', 'IDME fictive, retouchée']);

    // Par le bouton : l'avis nomme l'exemplaire en place, rien n'est écrit.
    await ouvrirApercu(page);
    await page.click('#previewEchellesTrimestre [data-action="importerUneEchelleTrimestre"][data-param2="ECH_FICTIVE_A26"]');
    await expect(page.locator('body')).toContainText('« IDME fictive, retouchée » est déjà dans ce trimestre.');
    expect(await page.evaluate(() => db.getSync('h2099_echellesTemplates').length)).toBe(2);
    expect(erreurs).toEqual([]);
});

test('#479 · 5 · « Tout importer » copie ce qui manque et compte ce qui est déjà là', async ({ page }) => {
    const erreurs = await ouvrir(page);
    await page.evaluate(async () => {
        await window.copierEchelleDepuisTrimestre(db.getSync('a2098_echellesTemplates')[0], 'a2098');
        await window.afficherBibliothequeEchelles();
        document.getElementById('selectTrimestreImportEchelles').value = 'a2098';
    });
    // La question posée (fenêtre de l'application, #678) est acceptée ici.
    const questions = [];
    await ecouterDialoguesEtQuestions(page, (d) => { questions.push(d.message()); return d.accept().catch(() => {}); });
    await page.evaluate(() => { window.importerToutEchellesTrimestreModal(); });
    await expect.poll(() => questions.length).toBe(1);
    expect(questions[0]).toContain('Veux-tu importer les 2 échelle(s) de Automne 2098 dans ce trimestre ?');

    await expect(page.locator('body')).toContainText('1 échelle(s) copiée(s) • 1 déjà dans ce trimestre.');
    const noms = await page.evaluate(() => db.getSync('h2099_echellesTemplates').map((e) => e.nom));
    expect(noms).toEqual(['Échelle du trimestre actif', 'IDME fictive', 'Trois niveaux fictifs']);
    expect(await page.evaluate(() => db.getSync('a2098_echellesTemplates').length)).toBe(2);
    expect(erreurs).toEqual([]);
});

test('#479 · 6 · un trimestre actif clos n\'offre aucune source et ne reçoit rien', async ({ page }) => {
    const erreurs = await ouvrir(page, { actifClos: true });
    expect(await page.evaluate(() => window.estTrimestreArchive())).toBe(true);
    expect(await page.evaluate(() => window.listerTrimestresAvecEchelles())).toEqual([]);

    const avant = await page.evaluate(() => JSON.stringify(db.getSync('h2099_echellesTemplates')));
    // Le geste appelé quand même (bouton resté à l'écran, raccourci) : refusé, rien d'écrit.
    await page.evaluate(() => window.importerUneEchelleTrimestre('a2098', 'ECH_FICTIVE_A26'));
    await expect(page.locator('body')).toContainText('Import impossible : le trimestre actif est clos');
    const direct = await page.evaluate(async () => {
        const res = await window.copierEchelleDepuisTrimestre(db.getSync('a2098_echellesTemplates')[0], 'a2098');
        return { ajoutee: res.ajoutee, conflit: res.conflit };
    });
    expect(direct).toEqual({ ajoutee: false, conflit: null });
    expect(await page.evaluate(() => JSON.stringify(db.getSync('h2099_echellesTemplates')))).toBe(avant);
    expect(erreurs).toEqual([]);
});
