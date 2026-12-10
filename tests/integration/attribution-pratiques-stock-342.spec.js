import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// #342 (10 déc. 2026) — LE STOCK : `AttributionPratiques.verifier()` (js/attribution-pratiques-stock.js).
// La prévention du 19 juin tarit la source ; les pratiques déjà stampées au nom d'un·e collègue restent
// (cas connu : « PAN-Littérature A25 », affichée « par Bruno V. »). La mesure les liste sans rien écrire ;
// la réparation, sur un paramètre explicite et un codex à jour, ne réécrit que le nom faux.
//
// LE FAUX ESPACE. Utilisatrice active « Camille Tremblay » ; un collègue « Alex Martin » est aussi
// dans la liste des enseignants (c'est lui que l'ancien repli `enseignantsReels[0]` aurait gravé).
//   bibliothèque
//     ICI-FAUX     d'ici, metadata_cc « Alex Martin »                 → proposée : Camille Tremblay
//     ICI-BON      d'ici, metadata_cc « camille  tremblay » (casse)    → pas listée
//     RECUE-BONNE  reçue d'Alex, metadata_cc « Alex Martin »           → pas listée
//     RECUE-FAUSSE reçue d'Alex, metadata_cc « Camille Tremblay »      → proposée : Alex Martin
//     ABSENTE      d'ici, metadata_cc « Inconnu »                      → comptée sans auteur, pas listée
//     DEMO         démo, « Alex Martin »                               → pas examinée
//   trimestre actif
//     TRI-FAUX     d'ici, `auteur` racine « Alex Martin », sans metadata_cc → proposée : Camille Tremblay
// Noms fictifs.

const T = 't342s';
const BIB = [
    { id: 'ICI-FAUX', nom: 'Pratique de littérature', metadata_cc: { auteur_original: 'Alex Martin', licence: 'CC BY-NC-SA 4.0' } },
    { id: 'ICI-BON', nom: 'Pratique d\'essai', metadata_cc: { auteur_original: 'camille  tremblay' } },
    { id: 'RECUE-BONNE', nom: 'Pratique reçue', auteurOriginal: 'Alex Martin', dateImport: '2026-10-01T00:00:00Z', metadata_cc: { auteur_original: 'Alex Martin' } },
    { id: 'RECUE-FAUSSE', nom: 'Pratique reçue mal signée', auteurOriginal: 'Alex Martin', dateImport: '2026-10-01T00:00:00Z', metadata_cc: { auteur_original: 'Camille Tremblay' } },
    { id: 'ABSENTE', nom: 'Pratique sans auteur', metadata_cc: { auteur_original: 'Inconnu' } },
    { id: 'DEMO', nom: 'Pratique de démo', estDemo: true, metadata_cc: { auteur_original: 'Alex Martin' } }
];
const TRI = [{ id: 'TRI-FAUX', nom: 'Pratique du trimestre', auteur: 'Alex Martin' }];

async function monter(page, { actif = true } = {}) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(`pageerror: ${e.message}`));
    await page.goto(indexHtml);
    await page.waitForFunction(() => typeof window.db !== 'undefined' && window.db.ready && window.AttributionPratiques
        && typeof window.obtenirIdentiteCCUtilisateur === 'function', null, { timeout: 30000 });
    await page.evaluate(({ T, BIB, TRI, actif }) => {
        // security-ok: fixtures littérales du banc, aucune source externe.
        window.trimestreActif = T;
        window.db.setSync('trimestreActif', T);
        window.db.setSync('trimestres', [{ id: T, nom: 'Trimestre témoin', annee: 2026, session: 'A', actif: true }]);
        window.db.setSync('enseignants', [
            { id: 'ens-alex', prenom: 'Alex', nom: 'Martin', actif: false },
            { id: 'ens-camille', prenom: 'Camille', nom: 'Tremblay', actif: actif }
        ]);
        const sel = document.getElementById('v2-selectEnseignant');
        if (sel) sel.value = '';
        window.db.setSync('bibliothequePratiques', BIB);
        window.db.setSync(T + '_pratiquesConfigurables', TRI);
    }, { T, BIB, TRI, actif });
    return erreurs;
}

const lire = (page) => page.evaluate((T) => ({
    bib: window.db.getSync('bibliothequePratiques', []),
    tri: window.db.getSync(T + '_pratiquesConfigurables', [])
}), T);

test('#342 stock · la mesure rend les auteurs faux avec leur proposition, et n\'écrit rien', async ({ page }) => {
    const erreurs = await monter(page);
    const avant = await lire(page);
    const r = await page.evaluate(() => window.AttributionPratiques.verifier());
    expect(r.auteurActif).toBe('Camille Tremblay');
    expect(r.examinees).toBe(6);   // DEMO écartée
    expect(r.auteurAbsent).toBe(1);
    const props = Object.fromEntries(r.proposees.map((l) => [l.id, [l.lieu, l.affiche, l.proposition]]));
    expect(props).toEqual({
        'ICI-FAUX': ['bibliotheque', 'Alex Martin', 'Camille Tremblay'],
        'RECUE-FAUSSE': ['bibliotheque', 'Camille Tremblay', 'Alex Martin'],
        'TRI-FAUX': ['trimestre', 'Alex Martin', 'Camille Tremblay']
    });
    expect(r.sansProposition).toEqual([]);
    expect(r.ecrites).toBeUndefined();
    expect(await lire(page)).toEqual(avant);
    expect(erreurs).toEqual([]);
});

test('#342 stock · sans utilisatrice désignée, les pratiques d\'ici sont listées SANS proposition', async ({ page }) => {
    await monter(page, { actif: false });
    const r = await page.evaluate(() => window.AttributionPratiques.verifier());
    expect(r.auteurActif).toBe('Inconnu');
    expect(r.proposees.map((l) => l.id)).toEqual(['RECUE-FAUSSE']);
    expect(r.sansProposition.map((l) => l.id).sort()).toEqual(['ICI-BON', 'ICI-FAUX', 'TRI-FAUX']);
});

test('#342 stock · la réparation est refusée sans codex à jour, et n\'écrit rien', async ({ page }) => {
    await monter(page);
    const avant = await lire(page);
    const r = await page.evaluate(() => {
        window.Codex.estAJour = () => false;
        return window.AttributionPratiques.verifier({ reparer: true });
    });
    expect(r).toBeNull();
    expect(await lire(page)).toEqual(avant);
});

test('#342 stock · la réparation ne réécrit que le nom faux des pratiques proposées', async ({ page }) => {
    await monter(page);
    const avant = await lire(page);
    const r = await page.evaluate(() => {
        window.Codex.estAJour = () => true;
        return window.AttributionPratiques.verifier({ reparer: true });
    });
    expect(r.ecrites.map((e) => [e.id, e.avant, e.apres])).toEqual([
        ['ICI-FAUX', 'Alex Martin', 'Camille Tremblay'],
        ['RECUE-FAUSSE', 'Camille Tremblay', 'Alex Martin'],
        ['TRI-FAUX', 'Alex Martin', 'Camille Tremblay']
    ]);
    const apres = await lire(page);
    // Ce qui devait changer, et rien d'autre.
    const attendu = JSON.parse(JSON.stringify(avant));
    attendu.bib[0].metadata_cc.auteur_original = 'Camille Tremblay';
    attendu.bib[3].metadata_cc.auteur_original = 'Alex Martin';
    attendu.tri[0].auteur = 'Camille Tremblay';
    expect(apres.bib).toEqual(attendu.bib);
    expect(apres.tri.map((p) => ({ id: p.id, nom: p.nom, auteur: p.auteur }))).toEqual(attendu.tri);
    // Relancée, la mesure ne trouve plus rien.
    const r2 = await page.evaluate(() => window.AttributionPratiques.verifier());
    expect(r2.proposees).toEqual([]);
});
