import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// SENTINELLE (1.294, lot B, #470 ; 24 déc. 2026) : UN ONGLET CACHÉ DU SUIVI NE SE DESSINE PAS.
//
// Le démarrage (js/main.js) et les bascules de groupe et de cours (js/trimestre-v2-orchestre.js, js/contexte.js)
// dessinaient la liste des élèves et le Suivi du groupe même cachés ; js/navigation.js les redessine à chaque
// ouverture. Ils ne se dessinent plus que s'ils sont à l'écran (`sousSectionALEcran`), et ce que le Suivi du groupe
// prépare (séances, indices, patterns) reste fait : `preparerDonneesSuiviGroupe`.
// Le comportement est jugé par tests/integration/onglets-du-suivi-a-leur-ouverture-470.spec.js ; cette sentinelle
// garde la forme, pour qu'un appel nu ne revienne pas à l'un de ces trois endroits.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const code = (f) => readFileSync(path.join(racine, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('#470 : le Suivi ne se dessine que s\'il est à l\'écran', () => {
    const tb = code('js/tableau-bord-apercu.js');

    it('la règle est écrite une fois, dans js/tableau-bord-apercu.js', () => {
        const debut = tb.indexOf('function sousSectionALEcran(idSousSection) {');
        expect(debut).toBeGreaterThan(-1);
        expect(tb.slice(debut, tb.indexOf('\n}', debut))).toContain('getClientRects().length > 0');
        expect(tb).toMatch(/function dessinerSiALEcran\(idSousSection, dessin\) \{\s*if \(sousSectionALEcran\(idSousSection\)\) dessin\(\);\s*\}/);
        expect(tb).toMatch(/function actualiserSuiviGroupe\(\) \{\s*if \(sousSectionALEcran\('suivi-groupe'\)\) chargerTableauBordApercu\(\);\s*else preparerDonneesSuiviGroupe\(\);\s*\}/);
    });

    it('js/main.js : au démarrage, aucun dessin nu de la liste ni du Suivi du groupe', () => {
        const main = code('js/main.js');
        expect(main).not.toMatch(/\b(initialiserModuleListeEtudiants|chargerListeEtudiants|rechargerListeEtudiants|afficherListeEtudiantsConsultation|chargerTableauBordApercu)\(\)/);
        expect(main).toMatch(/window\.dessinerSiALEcran\('suivi-liste', initialiserModuleListeEtudiants\);/);
        expect(main).toMatch(/window\.dessinerSiALEcran\('suivi-liste', chargerListeEtudiants\);/);
        expect(main.match(/window\.actualiserSuiviGroupe\(\);/g) || []).toHaveLength(1);
    });

    it('les bascules de groupe et de cours suivent la même règle', () => {
        const orchestre = code('js/trimestre-v2-orchestre.js');
        expect(orchestre).not.toMatch(/\b(afficherListeEtudiantsConsultation|chargerTableauBordApercu)\(\)/);
        expect(orchestre).toMatch(/window\.dessinerSiALEcran\('suivi-liste', afficherListeEtudiantsConsultation\);/);
        expect(orchestre).toMatch(/window\.actualiserSuiviGroupe\(\);/);
        const contexte = code('js/contexte.js');
        expect(contexte).not.toMatch(/\bchargerTableauBordApercu\(\)/);
        expect(contexte).toMatch(/window\.actualiserSuiviGroupe\(\);/);
    });

    it('preparerDonneesSuiviGroupe ne dessine rien, et chargerTableauBordApercu commence par elle', () => {
        const debut = tb.indexOf('function preparerDonneesSuiviGroupe() {');
        const fin = tb.indexOf('function sousSectionALEcran(');
        expect(debut).toBeGreaterThan(-1);
        expect(fin).toBeGreaterThan(debut);
        const corps = tb.slice(debut, fin);
        expect(corps).toMatch(/genererSeancesCompletes\(null\)/);
        expect(corps).toMatch(/calculerEtSauvegarderIndicesAssiduite\(\)/);
        expect(corps).toMatch(/calculerEtStockerPatternsGroupe\(\)/);
        expect(corps).not.toMatch(/innerHTML|getElementById|querySelector|afficher[A-Z]/);
        expect(tb).toMatch(/function chargerTableauBordApercu\(\) \{\s*preparerDonneesSuiviGroupe\(\);/);
    });
});
