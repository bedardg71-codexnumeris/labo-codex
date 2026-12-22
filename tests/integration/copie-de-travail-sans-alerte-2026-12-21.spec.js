import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { attendreRepos, suivreLesReactions } from './harness/attendre-repos.js';

const indexHtml = 'file://' + path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'index.html');

// 21 déc. 2026 (vécu par Grégoire) — « Utiliser dans ce trimestre » crée une copie de travail, et le bandeau des
// doublons proposait aussitôt d'en supprimer une. Par le vrai bouton, dans les cinq bibliothèques : la paire ne
// déclenche plus le bandeau ; un second exemplaire dans le trimestre le ramène (témoin : le bandeau vit encore).
// Les pratiques passent sans correctif (leur « Utiliser » conserve l'`id`) : elles sont ici pour que cela reste vrai.
//
// BREAK-TEST : `ecarterPairesVoulues` rendue neutre (`return groupes`) → échelles, grilles, cartouches et
// productions ROUGISSENT ; pratiques reste verte, comme attendu.

const GRILLE_4 = 'GRILLE_DEMO_1759264206489';   // « Grille-4 » de la démonstration
const niveaux = [{ nom: 'Insuffisant', code: 'I', min: 0, max: 59.99, valeurCalcul: 50 }, { nom: 'Maîtrisé', code: 'M', min: 60, max: 100, valeurCalcul: 80 }];
const FAMILLES = [
    { nom: 'échelles', sel: '#modalBibliothequeEchelles', ouvrir: 'afficherBibliothequeEchelles', biblio: 'bibliothequeEchelles',
      cle: 'echellesTemplates', item: { nom: 'Banc copie', niveaux } },
    { nom: 'grilles', sel: '#modalBibliothequeGrilles', ouvrir: 'afficherBibliothequeGrilles', biblio: 'bibliothequeGrilles',
      cle: 'grillesTemplates', item: { nom: 'Banc copie', criteres: [{ id: 'CR1', nom: 'Critère fictif', ponderation: 100 }] } },
    { nom: 'cartouches', sel: '#modalBibliothequeCartouches', ouvrir: 'afficherBibliothequeCartouches', biblio: 'bibliothequeCartouches',
      cle: 'cartouches_' + GRILLE_4, item: { nom: 'Banc copie', grilleId: GRILLE_4, grilleNom: 'Grille-4', criteres: [{ id: 'CR1', nom: 'Critère fictif' }],
          niveaux: [{ code: 'M', nom: 'Maîtrisé' }], commentaires: { CR1_M: 'Commentaire fictif.' } } },
    { nom: 'productions', sel: '#modalBibliothequeProductions', ouvrir: 'afficherBibliothequeProductions', biblio: 'bibliothequeProductions',
      cle: 'productions', item: { nom: 'Banc copie', titre: 'Banc copie', type: 'production' } },
    { nom: 'pratiques', sel: '#modalBibliothequePratiques', ouvrir: 'afficherBibliothequePratiques', biblio: 'bibliothequePratiques',
      cle: 'pratiquesConfigurables', item: { nom: 'Banc copie', type: 'sommative', config: {} } }
];

for (const f of FAMILLES) {
    test(`${f.nom} : « Utiliser dans ce trimestre » ne déclenche pas l'alerte de doublon ; un exemplaire de plus, oui`, async ({ page }) => {
        test.setTimeout(90000);
        page.on('dialog', async (d) => { await d.accept(); });
        await page.setViewportSize({ width: 1440, height: 900 });
        await suivreLesReactions(page);
        await page.goto(indexHtml);
        await attendreApplication(page);
        await page.evaluate(async () => { await window.activerModeDemo(); });
        await attendreRepos(page);
        await page.evaluate(async (f) => {
            const biblio = db.getSync(f.biblio, []) || [];
            await db.set(f.biblio, biblio.concat([{ id: 'BANC_ORIGINAL', ...f.item }]));   // security-ok: fixture littérale écrite par le banc, aucune source externe
            await window[f.ouvrir]();
        }, f);

        const fen = page.locator(f.sel);
        const groupe = fen.locator('.biblio-doublon-groupe', { hasText: 'Banc copie' });
        const rangees = (cote) => fen.locator('.biblio2-panneau--' + cote + ' .biblio2-rangee', { hasText: 'Banc copie' });
        const passage = rangees('bibliotheque').locator('.biblio2-passage');
        await expect(passage).toHaveCount(1);
        await passage.dispatchEvent('click');
        await expect(rangees('trimestre')).toHaveCount(1);
        await expect(rangees('bibliotheque')).toHaveCount(1);
        await expect(groupe).toHaveCount(0);

        await page.evaluate(async (f) => {
            const liste = db.getSync(cle(f.cle), []) || [];
            const copie = liste.find(x => (x.nom || x.titre) === 'Banc copie');
            await db.set(cle(f.cle), liste.concat([{ ...copie, id: 'BANC_SECONDE', idOriginal: 'BANC_ORIGINAL' }]));   // security-ok: fixture littérale écrite par le banc, aucune source externe
            await window[f.ouvrir]();
        }, f);
        await expect(groupe).toHaveCount(1);
    });
}
