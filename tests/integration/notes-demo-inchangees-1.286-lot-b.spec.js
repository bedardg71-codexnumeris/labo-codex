import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');
const REFERENCE = path.join(__dirname, '..', 'fixtures', 'notes-demo-1.286', 'avant-lot-b.json');

// 1.286, LOT B « CE QUI RESTE D'UN TRIMESTRE » (#1195, #1160, #1292, #1187, #1088) — AUCUNE NOTE NE CHANGE.
// Consigne : plans de travail/CONSIGNE-2026-12-22-fin-de-trimestre.md, « Pour les deux lots ».
//
// Le lot touche la grille de dépistage (lue par la pratique « Par standards »), deux bibliothèques, un cadenas et des
// phrases. Aucun de ces changements ne doit déplacer une note. La référence (`avant-lot-b.json`) a été relevée AVANT le
// lot, sur la branche d'assemblage 1.285.0 (31d5bd904), par ce même essai lancé avec MAJ_REFERENCE=1 : pour chaque
// groupe-cours d'enseignement de la démo et chaque élève, le détail entier de la note finale
// (`calculerDetailsNoteFinale`) et les indices C et P. L'essai le relève de nouveau et compare, mot pour mot.
// L'assiduité (A) n'y est pas : elle ne dépend pas de ce lot.
// Référence relevée de nouveau le 25 déc. 2026, à l'assemblage de la 1.294.0 : AUCUNE note, aucun indice n'y change. Deux
// écarts, seuls : le champ `portfolio.avecArtefacts` s'ajoute au détail (demande 247), et le niveau de la production à
// 74,7 % de DEMO010 passe de M à D (demande 253, le niveau s'accorde au dixième, validé par Grégoire).
// Relevée encore le 25 déc. 2026, à l'assemblage de la 1.298.0 : AUCUNE valeur n'y change. Deux champs s'ajoutent, lus par le
// calcul du bilan d'une page (demande 305) : `productionId` sur les termes du bloc Sélection et `titresDesProductions`.
// Relevée encore le 30 déc. 2026 (dépistage, #1425) : AUCUNE note, aucun P ne change. Dans GC_DEMO_STD, l'indice C de neuf élèves passe
// de 0 à 100 : en « Par standards », une production dont un niveau de cible est tiré compte comme remise (#1420, règle acceptée par Grégoire le 29 déc.).
// Élèves fictifs de la démo ; aucun nom dans la référence (des DA du pack, des nombres).

async function relever(page) {
    await page.goto(indexHtml);
    await attendreApplication(page);
    return page.evaluate(async () => {
        const pause = (ms) => new Promise((res) => setTimeout(res, ms));
        await window.activerModeDemo();
        await pause(1500);
        const cours = db.getSync('cours', []) || [];
        const estService = (gc) => (cours.find((c) => c.id === gc.coursId) || {}).nature === 'service';
        const releve = {};
        for (const gc of (db.getSync(cle('groupesCours'), []) || []).filter((g) => !estService(g))) {
            await window.changerGroupeCoursActifV2(gc.id);
            await pause(800);
            const parEleve = {};
            for (const e of (obtenirEtudiantsCoursActif() || [])) {
                const indices = calculerTousLesIndices(e.da) || {};
                parEleve[e.da] = { details: calculerDetailsNoteFinale(e.da), C: indices.C, P: indices.P };
            }
            releve[gc.id] = { pratiqueId: gc.pratiqueId, eleves: parEleve };
        }
        return JSON.parse(JSON.stringify(releve));
    });
}

test('les notes de la démo sont celles d\'avant le lot B, élève par élève, dans chaque groupe-cours', async ({ page }) => {
    test.setTimeout(180000);
    const releve = await relever(page);
    if (process.env.MAJ_REFERENCE === '1') {
        fs.writeFileSync(process.env.MAJ_REFERENCE_VERS || REFERENCE, JSON.stringify(releve, null, 1) + '\n');
        return;
    }
    const reference = JSON.parse(fs.readFileSync(REFERENCE, 'utf8'));
    // La référence porte bien des notes : sans cela, deux relevés vides seraient « égaux ».
    const groupes = Object.keys(reference);
    expect(groupes.length).toBeGreaterThanOrEqual(2);
    for (const g of groupes) {
        const eleves = Object.values(reference[g].eleves);
        expect(eleves.length, `élèves de ${g}`).toBeGreaterThan(0);
        expect(eleves.some((e) => typeof e.P === 'number'), `indice P dans ${g}`).toBe(true);
    }
    // « Par standards » (GC_DEMO_STD) n'a pas de note chiffrée : son détail est nul, avant comme après ; l'autre en a.
    expect(Object.values(reference.GC_DEMO.eleves).every((e) => typeof e.details.noteFinale === 'number')).toBe(true);
    expect(Object.keys(releve)).toEqual(groupes);
    for (const g of groupes) expect(releve[g], `groupe-cours ${g}`).toEqual(reference[g]);
});
