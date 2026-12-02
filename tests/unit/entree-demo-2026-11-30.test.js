import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as acorn from 'acorn';
import { tranche } from './_helpers/tranche.js';

// =======================================================================
// LA BULLE D'ENTRÉE DANS LA DÉMO DIT LES TEXTES ACCEPTÉS (30 nov. 2026)
// =======================================================================
// Mandat du 30 nov. 2026, partie A : à la première entrée par « Explorer », la fenêtre « Données démo » ne s'ouvre plus ;
// une bulle du moteur des parcours, « Tu es dans la démo », la remplace (js/accueil.js). Ses textes ont été acceptés par
// Grégoire le 30 nov. à 16 h 43, à poser mot pour mot. Le parcours à l'écran (la bulle, ses boutons, la visite, la
// bande) est jugé au navigateur : tests/integration/entree-demo-2026-11-30.spec.js. Ici, ce qui se lit sans navigateur,
// et que le hook pre-push joue.
//
// Break-test (30 nov. 2026) : « au bas de l'écran » changé en « en bas de l'écran » dans js/accueil.js → ROUGE ; l'appel
// `afficherAide('accueil-donnees-demo')` remis dans explorerDonneesDemo → ROUGE ; rétablis → vert.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');
const ACCUEIL = readFileSync(path.join(racine, 'js/accueil.js'), 'utf8');

const ACCEPTES = [
    'Tu es dans la démo',
    'La démo contient des cours fictifs, déjà remplis, à part de tes vraies données.',
    'Ce que tu fais dans la démo est provisoire : une nouvelle version de la démo le remplace.',
    'Pour sortir de la démo, touche « Quitter la démo » dans la bande verte, au bas de l\'écran. Tes vraies données reviennent telles quelles.',
    'La visite « Découvrir » te montre, en quelques bulles, ce que l\'application fait d\'une classe.',
    'Commencer la visite',
    'Explorer seul·e'
];

function chaines(source) {
    const t = [];
    for (const j of acorn.tokenizer(source, { ecmaVersion: 'latest', sourceType: 'script' })) {
        if (j.type.label === 'string') t.push(j.value);
    }
    return t;
}

describe('La bulle « Tu es dans la démo »', () => {
    it('⭐ ses sept textes, mot pour mot, dans l’ordre (titre, quatre lignes, deux boutons)', () => {
        expect(chaines(tranche(ACCUEIL, 'var BULLE_ENTREE_DEMO = {', '};') + '};')).toEqual(ACCEPTES);
    });

    it('« Explorer » n’ouvre plus la fenêtre « Données démo » : la bulle la remplace', () => {
        const corps = tranche(ACCUEIL, 'async function explorerDonneesDemo()', '/* =====');
        expect(corps).not.toMatch(/afficherAide\(\s*'accueil-donnees-demo'/);
        expect(corps).toContain('montrerBulleEntreeDemo();');
        expect(corps).toContain("obtenirPreference('aideDemoVue') === true");
    });

    it('↻ 1er déc. 2026 (Grégoire, 13 h 04) : `aideDemoVue` ne s’écrit qu’au toucher d’un des deux boutons, jamais à l’affichage', () => {
        // L'entrée ne l'écrit plus : la bulle revient tant qu'aucun bouton n'est touché.
        expect(tranche(ACCUEIL, 'async function explorerDonneesDemo()', '/* =====')).not.toMatch(/definirPreference\(\s*'aideDemoVue'/);
        // Un seul écrivain, `choisir`, et les deux boutons, eux seuls, y passent ; Échap ferme sans choisir.
        expect(ACCUEIL.match(/definirPreference\(\s*'aideDemoVue'/g)).toHaveLength(1);
        expect(tranche(ACCUEIL, 'function choisir()', '\n}')).toMatch(/definirPreference\(\s*'aideDemoVue', true\)/);
        expect(tranche(ACCUEIL, 'function explorerSeulDansLaDemo()', '\n}')).toContain('choisir();');
        expect(tranche(ACCUEIL, 'function commencerLaVisiteDeLaDemo()', '\n}')).toContain('choisir();');
        expect(tranche(ACCUEIL, 'function montrerBulleEntreeDemo()', '\n}')).toContain('surEchap: fermerBulleEntreeDemo');
        expect(tranche(ACCUEIL, 'function fermerBulleEntreeDemo()', '\n}')).not.toContain('definirPreference');
    });

    it('la section Aide ouvre la fiche « Données démo » par son libellé', () => {
        const index = readFileSync(path.join(racine, 'index.html'), 'utf8');
        expect(index).toContain('<button type="button" class="aide-lien-voir-aussi" data-aide="accueil-donnees-demo">Données démo</button>');
    });
});
