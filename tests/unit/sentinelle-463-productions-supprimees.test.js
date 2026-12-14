/**
 * #463 — UNE PRODUCTION SUPPRIMÉE REVIENT DÉCOCHÉE À L'IMPORT PAR CASES (14 déc. 2026).
 *
 * Décision de Grégoire (10 déc. 2026, 7 h 24) : les productions supprimées reçoivent la marque de suppression du
 * trimestre (`marquerRessourceSupprimee`), comme grilles, échelles et cartouches ; à l'import par cases, elles
 * reviennent décochées. Les pratiques restent sans marque.
 *
 * Mesuré avant ce lot : aucune case d'import n'était cochée d'avance, mais « tout cocher » (import d'un fichier) et
 * « Tout » (Archives › ouvrir) cochaient tout, et aucun chemin d'import ne lisait la marque. « Décochée » veut donc
 * dire ici : la case porte `data-supprimee`, un repère le dit, et cocher toute la catégorie la saute ; la cocher
 * elle-même la fait revenir.
 *
 *   M — les trois suppressions d'une production du trimestre posent la marque, après l'écriture réussie ;
 *   I — import d'un fichier : `toggleCategoryItems` saute une case marquée (import-export.js RÉEL) ;
 *   R — Archives › ouvrir : « Tout » saute une ligne marquée (reserve-ouvrir.js RÉEL) ;
 *   L — les deux listes lisent la marque au rendu.
 *
 * Break-test (14 déc.) : le saut retiré de `toggleCategoryItems` rougit I.a ; celui d'`onCheckTout` rougit R.a ;
 * la marque retirée de `supprimerProduction` rougit sa ligne M (productions.js).
 * Données FICTIVES.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { tranche } from './_helpers/tranche.js';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (rel) => readFileSync(path.join(racine, rel), 'utf8');

function caseACocher(supprimee) {
    return { checked: false, disabled: false, getAttribute: (n) => (n === 'data-supprimee' && supprimee ? '1' : null) };
}

describe('#463 · M — la suppression d\'une production pose la marque du trimestre', () => {
    const CHEMINS = [
        ['js/productions-bibliotheque-ui.js', 'async function supprimerProductionDefinitivement(id)', 'async function supprimerProductionDeBibliothequePartagee'],
        ['js/productions-liste.js', 'async function supprimerProductionActive()', 'annulerFormProduction();'],
        ['js/productions.js', 'async function supprimerProduction(id)', 'notifications.succes(\'Production supprimée\')']
    ];
    it.each(CHEMINS)('M %s', (fichier, debut, fin) => {
        const t = tranche(lire(fichier), debut, fin);
        const iEcriture = t.indexOf('db.modifier(getCleProductions()');
        const iMarque = t.indexOf('window.marquerRessourceSupprimee(');
        expect(iEcriture).toBeGreaterThan(-1);
        expect(iMarque).toBeGreaterThan(iEcriture);   // après l'écriture : une suppression refusée ne marque rien
    });

    it('M.d les pratiques restent sans marque (décision du 10 déc.)', () => {
        const t = tranche(lire('js/pratiques-gestion.js'), 'async function supprimerPratiqueMateriel(', 'async function appliquerPratiqueAuCours(');
        expect(t).not.toContain('marquerRessourceSupprimee');
    });
});

describe('#463 · I — import d\'un fichier : « tout cocher » saute une ressource supprimée ici', () => {
    function monter(cases) {
        const document = { querySelectorAll: () => cases, getElementById: () => null, addEventListener() {}, createElement: () => ({}) };
        return chargerScript('js/import-export.js', { document });
    }

    it('I.a cocher la catégorie laisse la case marquée décochée', () => {
        const cases = [caseACocher(false), caseACocher(true), caseACocher(false)];
        monter(cases).toggleCategoryItems('productions', true);
        expect(cases.map(c => c.checked)).toEqual([true, false, true]);
    });

    it('I.b décocher la catégorie décoche tout, la marquée comprise', () => {
        const cases = [caseACocher(false), caseACocher(true)];
        cases.forEach(c => { c.checked = true; });
        monter(cases).toggleCategoryItems('productions', false);
        expect(cases.map(c => c.checked)).toEqual([false, false]);
    });
});

describe('#463 · R — Archives › ouvrir : « Tout » saute une ressource supprimée ici', () => {
    it('R.a « Tout » coche les autres, pas la marquée ni le doublon', () => {
        const lignes = [
            { attrs: {}, input: caseACocher(false) },
            { attrs: { 'data-supprimee': '1' }, input: caseACocher(false) },
            { attrs: {}, input: Object.assign(caseACocher(false), { disabled: true }) }
        ];
        const labels = lignes.map(l => ({ getAttribute: (n) => l.attrs[n] || null, querySelector: () => l.input }));
        const modal = { querySelectorAll: (sel) => (sel.indexOf('label.reserve-ouvrir-item') === 0 ? labels : []) };
        const document = { getElementById: (id) => (id === 'modalOuvrirVersement' ? modal : null), querySelectorAll: () => [], addEventListener() {} };
        const w = chargerScript('js/reserve-ouvrir.js', { document });
        w.ReserveOuvrir.onCheckTout('productions:1');
        expect(lignes.map(l => l.input.checked)).toEqual([true, false, false]);
    });
});

describe('#463 · L — les deux listes lisent la marque au rendu', () => {
    it('L.a import d\'un fichier : la case porte data-supprimee et le repère', () => {
        const t = tranche(lire('js/import-export.js'), 'const genererLigneRessource = ', '}).join(\'\');');
        expect(t).toContain('window.estRessourceSupprimee(item.id)');
        expect(t).toContain('data-supprimee="1"');
        expect(t).toContain('(supprimée dans ce trimestre)');
    });

    it('L.b Archives › ouvrir : la ligne porte data-supprimee et le repère', () => {
        const src = lire('js/reserve-ouvrir.js');
        const rendu = tranche(src, 'var doublon = !!item._doublon;', 'html += \'</ul>\';');
        expect(rendu).toContain('_marqueSuppression(item, doublon)');
        expect(rendu).toContain('attrsRef += marque.attr');
        expect(rendu).toContain('var infos = marque.infos');
        const marque = tranche(src, 'function _marqueSuppression(', 'function _majCompteur');
        expect(marque).toContain('window.estRessourceSupprimee(item.id)');
        expect(marque).toContain('data-supprimee="1"');
        expect(marque).toContain('supprim&eacute;e dans ce trimestre');
    });
});
