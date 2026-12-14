import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 13 déc. 2026 (Grégoire, 1.273.5) : « En attente » disait « Aucun travail reçu n'attend d'évaluation » et
// « Aujourd'hui », « Aucun groupe-cours actif », alors que l'en-tête montrait le groupe. L'accueil se dessine au
// démarrage, avant `db-ready` : une clé de plus de 25 Ki ne vit qu'en IndexedDB et `getSync` rend le défaut.
// L'accueil se redessine donc à `db-ready` (et à chaque réémission), s'il est à l'écran, et au changement de groupe.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const source = readFileSync(path.join(racine, 'js', 'accueil.js'), 'utf8');
const orchestre = readFileSync(path.join(racine, 'js', 'trimestre-v2-orchestre.js'), 'utf8');

function charger(section) {
    const appels = { dessins: 0, options: null, rappel: null };
    const window = {
        auDbPret: (fn, options) => { appels.rappel = fn; appels.options = options; },
    };
    const document = {
        getElementById: (id) => { if (id === 'accueil-contenu') appels.dessins += 1; return null; },
        querySelectorAll: () => [],
        addEventListener: () => {},
    };
    const mots = () => ({ question: '', typeAdaptes: '', parapluie: '' });
    new Function('window', 'document', 'sectionActive', 'obtenirPreference', 'motsNature', 'motNature', source)(window, document, section, () => false, mots, () => '');
    return { window, appels };
}

describe('l’accueil se redessine quand la base est prête', () => {
    it('initialiserAccueil s’abonne à db-ready, sans se limiter à la première fois', () => {
        const { window, appels } = charger('accueil');
        window.initialiserAccueil();
        expect(typeof appels.rappel).toBe('function');
        expect(appels.options).toEqual({ once: false });
    });

    it('à db-ready, l’accueil à l’écran est redessiné', () => {
        const { window, appels } = charger('accueil');
        window.initialiserAccueil();
        appels.rappel();
        expect(appels.dessins).toBe(1);
    });

    it('ailleurs qu’à l’accueil, rien n’est dessiné', () => {
        const { window, appels } = charger('evaluations');
        window.initialiserAccueil();
        appels.rappel();
        expect(appels.dessins).toBe(0);
    });

    it('le changement de groupe-cours redessine l’accueil s’il est à l’écran', () => {
        const corps = (orchestre.match(/function _rafraichirVuesContextDependantes[\s\S]*?\n}\n/) || [''])[0];
        expect(corps).toContain('window.redessinerAccueilSiVisible()');
    });
});
