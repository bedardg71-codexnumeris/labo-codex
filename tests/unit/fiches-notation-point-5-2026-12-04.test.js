/**
 * LOT (f) « Fiches de la notation, sans calcul », POINT 5 (4 déc. 2026) : plus de « PAN » dans un NOM de pratique affiché.
 *
 * Une pratique fournie porte le nom de la famille que ses réglages lui donnent (« Hybride », « Par spécifications »,
 * « Dénotation »), plus « PAN- » : une reprise ou une sélection rend une pratique hybride, et une hybride n'est pas une
 * pratique alternative. La pratique de la démo attend la release (bloc B). Le changement se fait à la SOURCE : rien n'est réécrit chez les gens, et la copie d'un modèle
 * rangée avant ce jour reste « fournie intacte » par sa paire dans FORMES_ANTERIEURES_DES_MODELES.
 *
 *   cd tests && npx vitest run unit/fiches-notation-point-5-2026-12-04.test.js
 *
 * BREAK-TESTS (joués le 5 déc. 2026, puis remis) :
 *   M1 un nom remis à « PAN-Standards (5 niveaux) » dans pratiques-predefines.js      → A rouge ;
 *   M2 la paire de SPE-simple retirée de FORMES_ANTERIEURES_DES_MODELES                 → C rouge ;
 *   M3 le titre « Les PAN – renouveler la note » remis dans le guide                    → D rouge.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chargerScript } from './_helpers/charger-script.js';

const lire = (f) => readFileSync(resolve(__dirname, '../..', f), 'utf8');
const registre = chargerScript('js/pratiques/pratique-registre.js');
const NOMS_DE_FAMILLE = ['sommative', 'standards', 'specifications', 'denotation', 'cibles'].map((t) => registre.nomDeLaFamille(t));
const PAN_DANS_UN_NOM = /\bPAN\b/;

describe('A · les pratiques offertes (pratiques-predefines.js)', () => {
    const win = chargerScript('js/pratiques/pratiques-predefines.js');
    const offertes = Object.values(win.PRATIQUES_PREDEFINES);
    const parId = Object.fromEntries(offertes.map((p) => [p.id, p]));
    it('aucun nom ne porte « PAN »', () => {
        expect(offertes.length).toBeGreaterThanOrEqual(6);
        expect(offertes.map((p) => p.nom).filter((n) => PAN_DANS_UN_NOM.test(n))).toEqual([]);
    });
    it('chaque nom renommé commence par le nom d\'une famille du registre, selon sa méthode de calcul', () => {
        const attendu = {
            'pan-standards-cinq-niveaux': 'Hybride (5 niveaux)',            // reprises : hybride
            'pan-maitrise-json': 'Hybride (IDME + SRPNF)',                  // N meilleurs artefacts retenus : hybride
            'pan-specifications-notes-fixes': 'Par spécifications (notes fixes)',
            'pan-jugement-global': 'Dénotation (jugement global)'
        };
        for (const id of Object.keys(attendu)) {
            expect(parId[id].nom, id).toBe(attendu[id]);
            expect(NOMS_DE_FAMILLE.some((f) => attendu[id].startsWith(f + ' (')), id).toBe(true);
        }
    });
    it('les identifiants n\'ont pas bougé (ce sont eux que les données enregistrées portent)', () => {
        expect(Object.keys(parId).sort()).toEqual(['pan-jugement-global', 'pan-maitrise-json',
            'pan-specifications-notes-fixes', 'pan-standards-cinq-niveaux', 'sommative-remplacement', 'sommative-traditionnelle']);
    });
});

// B · LA PRATIQUE DE LA DÉMO (`js/pack-demo-10.js`, « PAN – Spécifications (démo) ») N'EST PAS RENOMMÉE DANS CE LOT.
// La sentinelle #825 refuse au pre-push tout changement de ce fichier sans release dans le même push : son URL ne bouge
// qu'avec le build. Une release n'est pas du ressort de ce lot. La ligne à changer à l'assemblage de la release est au
// rapport : « "nom": "Par spécifications (démo)" » (type « specifications », famille « Par spécifications »).
describe('B · la pratique de la démo attend la release (sentinelle #825)', () => {
    it('son type est « specifications » : le nom proposé, « Par spécifications (démo) », est celui de sa famille', () => {
        const pack = lire('js/pack-demo-10.js');
        const i = pack.indexOf('"id": "demo-spe-litt"');
        expect(i).toBeGreaterThan(0);
        expect(pack.slice(i, i + 900)).toContain('"type": "specifications"');
        expect(registre.nomDeLaFamille('specifications')).toBe('Par spécifications');
    });
});

describe('C · les modèles de la bibliothèque (pratiques-bibliotheque.js)', () => {
    const win = chargerScript('js/pratiques-bibliotheque.js');
    const M = win.MODELES_PRATIQUES_PREDEFINIS;
    const copie = (id, extra) => Object.assign(JSON.parse(JSON.stringify(M[id])), extra || {});
    const ANCIENNE = { nom: 'Modèle simple', description: 'Pour débuter avec PAN – Spécifications' };
    it('aucun nom ni description de modèle ne porte « PAN »', () => {
        const textes = Object.values(M).flatMap((m) => [m.nom, m.description]);
        expect(textes.filter((t) => PAN_DANS_UN_NOM.test(t))).toEqual([]);
    });
    it('la copie de « Modèle simple » rangée AVANT ce jour reste fournie intacte (rien n\'est réécrit)', () => {
        expect(win.estModeleFourniIntact(copie('SPE-simple', { ...ANCIENNE, dansBibliotheque: true }))).toBe(true);
    });
    it('la copie à la nouvelle forme aussi ; une description à soi fait une copie modifiée', () => {
        expect(win.estModeleFourniIntact(copie('SPE-simple', { dansBibliotheque: true }))).toBe(true);
        expect(win.estModeleFourniIntact(copie('SPE-simple', { description: 'La mienne' }))).toBe(false);
    });
    it('l\'ancienne paire ne vaut que pour SPE-simple', () => {
        expect(win.estModeleFourniIntact(copie('DEN-base', ANCIENNE))).toBe(false);
    });
});

describe('D · les titres du guide « Modalités » (guides-pedagogiques.js)', () => {
    const guide = lire('js/guides-pedagogiques.js');
    it('le titre du guide et ses intertitres ne portent plus « PAN »', () => {
        const titres = (guide.match(/titre: '[^']*'/g) || []).concat(guide.match(/<h4>[^<]*<\/h4>/g) || []);
        expect(titres.length).toBeGreaterThan(10);
        expect(titres.filter((t) => PAN_DANS_UN_NOM.test(t))).toEqual([]);
    });
    it('les trois titres proposés sont là', () => {
        expect(guide).toContain('titre: \'Modalités d’évaluation (pratiques alternatives et pratique cumulative)\'');
        expect(guide).toContain('<h4>Les pratiques alternatives de notation : renouveler la note</h4>');
        expect(guide).toContain('<h4>Hybride (code STD, aussi appelée Maîtrise)</h4>');
    });
});
