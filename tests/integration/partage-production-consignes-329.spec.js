import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const racineProjet = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// #329 (1.320) — UNE PRODUCTION PARTAGÉE EMPORTE SES CONSIGNES, SON ÉCHELLE ET SA CARTOUCHE.
//
// Le trajet réel entre DEUX espaces, comme au banc #583 : la vraie chaîne d'export fabrique le fichier signé, un autre
// contexte (stockage vierge) l'importe par la prévisualisation, copie la production dans son trimestre, puis OUVRE SA
// FICHE. Le banc unitaire du même nom tient le format ; celui-ci tient ce que la personne voit.

const attendues = [/version\.json.*access control/i, /Cross origin requests are only supported/i, /Not allowed to load local resource/i, /version\.json.*CORS/i, /net::ERR_FAILED/i];

async function ouvrir(browser, erreurs) {
    const contexte = await browser.newContext();
    const page = await contexte.newPage();
    const noter = (m) => { if (!attendues.some((re) => re.test(m))) erreurs.push(m); };
    page.on('pageerror', (e) => noter(e.message));
    page.on('console', (m) => { if (m.type() === 'error') noter(m.text()); });
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(() => {
        window.db.setSync('trimestres', [{ id: 'a2026', nom: 'Automne 2026', annee: 2026, session: 'A', actif: true }]);
        window.db.setSync('trimestreActif', 'a2026');
    });
    return { contexte, page };
}

test('#329 · la production reçue s’ouvre avec ses blocs, leurs titres, leur ordre, son échelle et sa cartouche', async ({ browser }) => {
    const erreurs = [];

    // 1. L'ÉMETTRICE.
    const a = await ouvrir(browser, erreurs);
    const fichier = await a.page.evaluate(async () => {
        const k = (b) => window.cle(b);
        // security-ok: fixtures littérales du banc, aucune source externe.
        window.db.setSync(k('echellesTemplates'), [{ id: 'E329', nom: 'Échelle fictive', niveaux: [
            { code: 'I', nom: 'Insuffisant', description: '', min: 0, max: 59, valeurCalcul: 40, couleur: '#aa0000' },
            { code: 'M', nom: 'Maîtrisé', description: '', min: 60, max: 100, valeurCalcul: 80, couleur: '#00aa00' }
        ], seuilSuffisance: 'M', seuilMaitrise: 'M' }]);
        window.db.setSync(k('grillesTemplates'), [{ id: 'G329', nom: 'Grille fictive', type: 'holistique', criteres: [{ id: 'c1', nom: 'Structure', ponderation: 100, type: 'holistique', description: '' }] }]);
        window.db.setSync(k('cartouches_G329'), [
            { id: 'C1', nom: 'Première cartouche', grilleId: 'G329', criteres: [], niveaux: [], commentaires: {} },
            { id: 'C2', nom: 'Cartouche choisie', grilleId: 'G329', criteres: [], niveaux: [], commentaires: {} }
        ]);
        const production = { id: 'P329', titre: 'Analyse fictive', grilleId: 'G329', echelleId: 'E329', cartoucheId: 'C2', type: 'analyse', ponderation: 20,
            objectif: 'Dégager le propos', tache: 'Rédiger 500 mots', detailTache: 'Lire l’extrait.',
            champsPersonnalises: [{ id: 'CHP_1', titre: 'Remise du travail', contenu: 'Interligne double' }],
            titresBlocs: { objectif: 'Ce que tu vas apprendre' }, ordreBlocs: ['CHP_1', 'objectif', 'tache', 'detailTache'] };
        window.db.setSync(k('productions'), [production]);
        const paquet = await window.partageFormat.construirePackageSigne(production, { type: 'production', identiteAuteur: 'Collègue fictive' });
        const octets = new Uint8Array(await (await window.partageExport.genererLcz(paquet)).arrayBuffer());
        return btoa(Array.from(octets, (o) => String.fromCharCode(o)).join(''));
    });
    await a.contexte.close();

    // 2. LA DESTINATAIRE : un stockage vierge, la prévisualisation acceptée, puis la copie.
    const b = await ouvrir(browser, erreurs);
    const issue = b.page.evaluate((base64) => window.partageImport.importerFichier(
        new File([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))], 'production-329.luciole')).then((r) => r.statut), fichier);
    await b.page.locator('#modalPartagePreviz [data-decision="importer"]').click();
    expect(await issue).toBe('importe');
    const copie = await b.page.evaluate(() => {
        const partagee = window.db.getSync('partage_productions', [])[0];
        window.partageSection.dupliquerVersMesDocuments('production', partagee.id);
        const production = window.db.getSync(window.cle('productions'), []).slice(-1)[0];
        const echelle = window.db.getSync(window.cle('echellesTemplates'), []).find((e) => e.id === production.echelleId);
        const cartouche = window.db.getSync(window.cle('cartouches_' + production.grilleId), []).find((c) => c.id === production.cartoucheId);
        return { id: production.id, echelle: echelle && echelle.nom, cartouche: cartouche && cartouche.nom };
    });
    expect(copie.echelle).toBe('Échelle fictive');
    expect(copie.cartouche, 'la cartouche choisie, pas la première venue').toBe('Cartouche choisie');

    // 3. Sa fiche, telle que la personne l'ouvre.
    await b.page.evaluate((id) => window.modifierProduction(id), copie.id);
    await expect(b.page.locator('#productionEchelle option:checked')).toHaveText(/Échelle fictive/);
    await expect(b.page.locator('#productionCartouche option:checked')).toHaveText(/Cartouche choisie/);
    const blocs = await b.page.locator('#champsPersonnalisesListe .champ-perso').evaluateAll((l) => l.map((bloc) =>
        Array.from(bloc.querySelectorAll('input[type="text"], textarea'), (c) => c.value)));
    expect(blocs.map((c) => c[0])).toEqual(['Remise du travail', 'Ce que tu vas apprendre', expect.any(String), expect.any(String)]);
    expect(blocs.map((c) => c[1])).toEqual(['Interligne double', 'Dégager le propos', 'Rédiger 500 mots', 'Lire l’extrait.']);
    expect(erreurs).toEqual([]);
    await b.contexte.close();
});
