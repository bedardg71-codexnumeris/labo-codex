/**
 * SENTINELLE #1128 — LES ANCIENS CHEMINS VERS LE PDF, MORTS DEPUIS #496, SONT RETIRÉS.
 *
 * Mesuré le 8 déc. 2026 sur `main` (`bf22d44fa`) par `git grep -w` sur `js/`, `index.html`,
 * `tests/`, `scripts/`, `departs.html` et `design-system.html` (chaque nom, y compris dans les
 * gabarits de chaînes et les `data-action`) : aucun appelant hors de sa propre chaîne morte.
 *   · la modale `exportPDF-*` (aucun élément dans index.html) : ouvrirModalExportPDF,
 *     ouvrirModalExportPDFDepuisCartouche, fermerModalExportPDF, chargerOptionsExportPDF,
 *     mettreAJourApercuPDF, exporterPDFCombine ;
 *   · les deux entrées sans appelant : afficherFormulairePDFDepuisEchelle,
 *     afficherFormulairePDFDepuisCartouche ;
 *   · l'ouverture du formulaire caché `#formulairePreparationPDF` (jamais appelée) :
 *     afficherFormulairePreparationPDF et chargerOptionsPreparationPDF ;
 *   · les exports de grille sans chemin depuis l'écran : exporterGrilleSelectionneeEnPDF,
 *     exporterGrillePDF, exporterToutesGrillesPDF, exporterReferentielCompletPDF (et leurs
 *     entrées de `window.ExportPDF`, que rien ne lit).
 *
 * GARDÉS, et pourquoi (rapport du lot) : le HTML du formulaire caché reste dans index.html (la
 * consigne du lot ne touche index.html que par ses jetons), donc ses deux `data-action`
 * (`mettreAJourOptionsPreparationPDF`, `ouvrirApercuPDF`) restent branchés ;
 * `fermerFormulairePreparationPDF` est appelée par le chemin VIVANT (`exporterPDFDepuisApercu`) ;
 * `genererApercuGrille` a un appelant (`afficherApercuGrilleSelectionnee`, appelée par grilles.js).
 *
 * SUITE DU 10 DÉC. 2026 (session de nuit, lot L3, sur `3e79f2d5`) : le reste mesuré par la fiche est retiré.
 *   · le formulaire caché `#formulairePreparationPDF` d'index.html (jamais ouvert) et ses deux fonctions
 *     branchées, mettreAJourOptionsPreparationPDF et ouvrirApercuPDF ;
 *   · les cinq fonctions d'aperçu de l'interface : afficherApercuGrilleSelectionnee (seule appelée, par
 *     grilles.js, sans effet : `#zoneApercuGrille` n'existe pas), afficherApercuEchelleSelectionnee,
 *     afficherApercuProductionsListe, afficherApercuCartoucheSelectionnee, cacherTousLesApercusPDF ;
 *   · les générateurs qui ne servaient qu'à elles : genererApercuGrille, genererApercuProductions,
 *     genererApercuCartouche (et leurs entrées de `window.ExportPDF`). `genererApercuEchelle` reste :
 *     `ExportPDF.apercuEchelle` est lu par niveau-sans-seuils.spec.js.
 *   `fermerFormulairePreparationPDF` reste (D) : elle rend l'accueil des grilles après l'export vivant.
 *   Ces noms-là sont gardés dans les commentaires de retrait : le banc E cherche une définition, un appel,
 *   une pose sur `window` ou une chaîne (`data-action`), pas le mot nu.
 *
 * BREAK-TEST (fait le 8 déc. 2026) : remettre `window.exporterPDFCombine = …` → A rouge ;
 * retirer `window.ouvrirApercuPDFPour` → B rouge.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tranche } from './_helpers/tranche.js';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = readFileSync(path.join(racine, 'js', 'export-pdf.js'), 'utf8');
const INDEX = readFileSync(path.join(racine, 'index.html'), 'utf8');
// Tout js/, sous-dossiers compris (js/pratiques/…), relecture croisée du 8 déc.
const JS = readdirSync(path.join(racine, 'js'), { recursive: true }).filter((f) => String(f).endsWith('.js'))
    .map((f) => readFileSync(path.join(racine, 'js', String(f)), 'utf8')).join('\n');

const RETIRES = [
    'ouvrirModalExportPDF', 'ouvrirModalExportPDFDepuisCartouche', 'fermerModalExportPDF',
    'chargerOptionsExportPDF', 'mettreAJourApercuPDF', 'exporterPDFCombine',
    'afficherFormulairePDFDepuisEchelle', 'afficherFormulairePDFDepuisCartouche',
    'afficherFormulairePreparationPDF', 'chargerOptionsPreparationPDF',
    'exporterGrilleSelectionneeEnPDF', 'exporterGrillePDF', 'exporterToutesGrillesPDF',
    'exporterReferentielCompletPDF',
];
const mot = (n) => new RegExp('\\b' + n + '\\b');

describe('#1128 · les anciens chemins vers le PDF ne reviennent pas', () => {
    it('A — aucun nom retiré n\'est défini, posé ni appelé dans js/ ou index.html', () => {
        const revenus = RETIRES.filter((n) => mot(n).test(JS) || mot(n).test(INDEX));
        expect(revenus).toEqual([]);
    });

    it('B — le chemin vivant reste posé : la fiche de production et l\'aperçu', () => {
        for (const n of ['afficherFormulairePDFDepuisProduction', 'ouvrirApercuPDFPour',
            'afficherFormulairePDFInline', 'ouvrirApercuPDFDepuisInline', 'exporterPDFDepuisApercu',
            'rafraichirApercuPDF', 'fermerModalApercuPDF',
            'exporterEchelleOuverteEnPDF']) {   // 10 déc. : le bouton de la fiche d'une échelle (Grégoire : « On redonne »)
            expect(SRC, n).toMatch(new RegExp('window\\.' + n + '\\s*=\\s*' + n + ';'));
        }
    });

    it('C — le formulaire caché est retiré d\'index.html (10 déc. 2026), et rien ne le cherche', () => {
        expect(INDEX).not.toMatch(/id="formulairePreparationPDF"/);
        expect(INDEX).not.toMatch(/id="prepPDF-/);
        expect(INDEX).not.toMatch(/id="zoneApercuEchelle"|class="zone-apercu-pdf/);
        expect(JS).not.toMatch(/getElementById\('(?:formulairePreparationPDF|prepPDF-[\w-]+)'\)/);
    });

    it('E — le reste retiré le 10 déc. n\'est ni défini, ni appelé, ni posé, ni nommé en data-action', () => {
        const SUITE = [
            'mettreAJourOptionsPreparationPDF', 'ouvrirApercuPDF',
            'afficherApercuGrilleSelectionnee', 'afficherApercuEchelleSelectionnee', 'afficherApercuProductionsListe',
            'afficherApercuCartoucheSelectionnee', 'cacherTousLesApercusPDF',
            'genererApercuGrille', 'genererApercuProductions', 'genererApercuCartouche',
            'exporterEchelleSelectionneeEnPDF',   // 10 déc., reprise : avec la zone `#zoneApercuEchelle`, jamais montrée
        ];
        const vivant = (n, src) => new RegExp('\\b' + n + '\\s*\\(|window\\.' + n + '\\b|[\'"]' + n + '[\'"]|:\\s*' + n + '\\b').test(src);
        expect(SUITE.filter((n) => vivant(n, JS) || vivant(n, INDEX))).toEqual([]);
        expect(SRC).toMatch(/apercuEchelle:\s*genererApercuEchelle/);
    });

    it('D — la fermeture du formulaire reste appelée par l\'export vivant', () => {
        const corps = tranche(SRC, 'async function exporterPDFDepuisApercu', '\n}\n');
        expect(corps).toMatch(/fermerFormulairePreparationPDF\(\)/);
    });
});
