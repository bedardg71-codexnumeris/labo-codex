import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// =======================================================================
// 1.293, lot C (23 déc. 2026) — LE CODEX DATA ANONYMISÉ, DANS LE NAVIGATEUR
// =======================================================================
//
// Les règles du moteur sont jugées une à une par tests/unit/codex-data-anonyme.test.js. Ce banc
// juge ce que Node ne dit pas : sur la VRAIE page, avec les vraies règles de l'application
// (`evaluationNonRecevable`, `ProductionDiagnostique`), le hasard du navigateur
// (`crypto.getRandomValues`) et son moteur d'expressions régulières (les frontières de mot du
// module s'écrivent avec `(?<!…)` et `\p{L}`), le fichier sort sans DA ni nom, et le vrai lecteur
// des codex data (`CodexData.verifierIntegrite`) reconnaît son empreinte.
// Rien n'est lu ni écrit dans la base : les lectures sont fictives et passées en argument.

test('le moteur anonymise, scelle, et le lecteur des codex data vérifie l\'empreinte', async ({ page }) => {
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);

    const r = await page.evaluate(async () => {
        const T = 'a2031';
        const eleves = [
            { da: '2031001', prenom: 'Rose', nom: 'Latulipe-Gagnon', groupe: '00001', programme: '300.A0', sa: 'Oui', caf: 'Non' },
            { da: '2031002', prenom: 'Éloïse', nom: 'Tremblay', groupe: '00001', programme: '500.A1', sa: 'Non', caf: 'Oui' }
        ];
        const lectures = [{
            dossier: T + '-601-101-gr1',
            meta: { uuid: 'uuid-nominatif', trimestre: T, cours: '601-101', groupe: '1' },
            donnees: {
                profilEnseignant: { prenom: 'Camille', nom: 'Bergeron', institution: 'Cégep des Érables' },
                [T + '_groupeEtudiants']: eleves,
                [T + '_productions']: [{ id: 'P1', titre: 'Analyse', type: 'sommative' }],
                [T + '_evaluationsSauvegardees']: [
                    { id: 'EVAL_2031002_P1', etudiantDA: '2031002', etudiantNom: 'Éloïse Tremblay', groupe: '00001', productionId: 'P1', noteFinale: 82, criteres: [], retroactionFinale: 'Bonjour Eloise, la rose de Ronsard te va bien. DA 2031002. Vois Camille Bergeron.' },
                    { id: 'EV2', etudiantDA: '2031001', etudiantNom: 'Rose Latulipe-Gagnon', groupe: '00001', productionId: 'P1', noteFinale: 55, niveauFinal: 'I', statutIntegrite: 'plagiat', criteres: [{ critereId: 'C', niveauSelectionne: 'I' }] }
                ],
                [T + '_champInconnu']: 'CLE_INCONNUE_TEMOIN'
            }
        }];
        const A = window.CodexDataAnonyme;
        const un = A.construire(lectures, { pseudonyme: 'Harfang du Nord' });
        const deux = A.construire(lectures, { pseudonyme: 'Harfang du Nord' });
        const doc = await A.sceller(un);
        const json = JSON.stringify(doc, null, 2);
        const relu = await window.CodexData.chargerDepuisFichier(new File([json], 'codex-data.json', { type: 'application/json' }));
        const g = Object.values(doc.groupes)[0];
        const ids = (d) => Object.values(d.groupes)[0][T + '_groupeEtudiants'].map((e) => e.da).sort().join();
        // Contre-épreuve du sceau : un DA remis dans le document refuse le sceau.
        Object.values(deux.document.groupes)[0].ajoutFautif = 'copie_2031001.pdf';
        let refus = null;
        try { await A.sceller(deux); } catch (e) { refus = e.code; }
        return {
            json,
            integrite: (await window.CodexData.verifierIntegrite(relu)).valide,
            anonymise: doc.metadata.anonymise,
            auteur: doc.metadata.auteur,
            nonRecevable: g[T + '_evaluationsSauvegardees'].find((e) => e.id === 'EV2'),
            passages: un.rapport.passages.map((p) => p.motif + ':' + p.mot),
            clesEcartees: un.rapport.clesEcartees.map((c) => c.cle),
            idsDifferents: ids(doc) !== ids(deux.document),
            refus
        };
    });

    ['2031001', '2031002', 'Rose', 'Latulipe', 'Gagnon', 'Éloïse', 'Eloise', 'Tremblay', 'Camille', 'Bergeron', 'Érables', '300.A0', 'uuid-nominatif', 'CLE_INCONNUE_TEMOIN'].forEach((t) => {
        expect(r.json, t).not.toContain(t);
    });
    expect(r.json).toContain('la rose de Ronsard');
    expect(r.integrite).toBe(true);
    expect(r.anonymise).toBe(true);
    expect(r.auteur).toBe('Harfang du Nord');
    expect(r.nonRecevable.non_recevable).toBe('plagiat');
    expect(r.nonRecevable.noteFinale).toBeNull();
    expect(r.nonRecevable.criteres).toEqual([]);
    expect(r.passages).toContain('minuscule:rose');
    expect(r.clesEcartees).toContain('champInconnu');
    expect(r.idsDifferents).toBe(true);
    expect(r.refus).toBe('fuite');
});
