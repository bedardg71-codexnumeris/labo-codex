import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { tranche } from './_helpers/tranche.js';

// « RECEVOIR LES PRODUCTIONS » (30 déc. 2026, js/demarche-recevoir.js) : les fonctions pures et la place de la clé.
// L'interface a son banc Playwright (integration/demarche-recevoir-2026-12-30.spec.js).

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');
const fenetre = { addEventListener() {} };
const document = { readyState: 'complete', getElementById: () => null };
for (const f of ['js/demarche-cadre.js', 'js/demarche-recevoir.js']) chargerScript(f, { echapperHtml: String, document }, fenetre);
const { nettoyer, copiesDeLaFile, bilan, toutEvalue } = fenetre.DemarcheRecevoir.pur;

it.each([null, 'x', [], { productionId: 4, sansFichier: 'oui' }])('un repère absent ou abîmé (%j) ne donne rien', (v) => {
    expect(nettoyer(v)).toEqual({ version: 1, productionId: '', sansFichier: false });
});

it('« rendues » (1.320) ne s’écrit que vrai, et pour une production', () => {
    expect(nettoyer({ productionId: 'P', rendues: true })).toEqual({ version: 1, productionId: 'P', sansFichier: false, rendues: true });
    expect(nettoyer({ productionId: 'P', rendues: false })).toEqual({ version: 1, productionId: 'P', sansFichier: false });
    expect(nettoyer({ productionId: 'P', rendues: 'oui' })).toEqual({ version: 1, productionId: 'P', sansFichier: false });
    expect(nettoyer({ rendues: true })).toEqual({ version: 1, productionId: '', sansFichier: false });
});

it('les pages d’une production font une copie ; deux fichiers seuls en font deux', () => {
    const copies = copiesDeLaFile([
        { groupeDocumentId: 'a', etudiantDA: '1', etudiantAssocie: {}, productionId: 'P' }, { groupeDocumentId: '', etudiantDA: '' },
        { groupeDocumentId: 'a', etudiantDA: '1', etudiantAssocie: {} }, { etudiantDA: '9' }]);
    expect(copies.map((c) => [c.index, c.da, c.connu, c.productionId, c.fichiers.length])).toEqual([[0, '1', true, 'P', 2], [1, '', false, '', 1], [3, '9', false, '', 1]]);
    expect(copiesDeLaFile(null)).toEqual([]);
});

describe('où en est chacun·e', () => {
    const etudiants = [1, 2, 3, 4].map((da) => ({ da }));
    const fichiers = [{ productionId: 'P', etudiantDA: '1' }, { productionId: 'P', etudiantDA: '2' }, { productionId: 'Q', etudiantDA: '3' }];
    const evaluations = [
        { productionId: 'P', etudiantDA: '1', verrouillee: false }, { productionId: 'P', etudiantDA: '1', verrouillee: true },
        { productionId: 'P', etudiantDA: '2', verrouillee: true, remplaceeParId: 'x' }, { productionId: 'P', etudiantDA: '4', verrouillee: false }];
    const statuts = (o) => bilan({ etudiants, fichiers, evaluations, productionId: 'P', ...o }).map((l) => l.statut);
    it('avec des fichiers', () => expect(statuts({ sansFichier: false })).toEqual(['evaluee', 'recue', 'attendue', 'encours']));
    it('sans fichier, tout le monde est à évaluer', () => expect(statuts({ sansFichier: true })).toEqual(['evaluee', 'recue', 'aFaire', 'encours']));
    it('tout est évalué quand ce qui est reçu l’est, jamais quand rien n’est reçu', () => {
        const de = (...s) => toutEvalue(s.map((statut) => ({ statut })));
        expect([de('evaluee', 'attendue'), de('evaluee', 'recue'), de('evaluee', 'encours'), de('attendue'), de(), de('evaluee', 'aFaire')]).toEqual([true, false, false, false, false, false]);
    });
});

it('la clé : par trimestre, un seul écrivain, hors de l’archive d’un groupe, nommée à la fusion', () => {
    expect(tranche(lire('js/trimestres.js'), 'const CLES_NAMESPACEES = [', '];')).toContain("'receptionEnChantier'");
    expect(tranche(lire('js/reserve.js'), 'var CLES_EXCLUES_ARCHIVE = [', '];')).toContain("'receptionEnChantier'");
    expect(lire('js/codex.js')).toContain('receptionEnChantier: { nom:');
    expect(lire('docs/DATA-OWNERSHIP.md')).toContain('| `<trim>_receptionEnChantier` | NS (30 déc. 2026) | `demarche-recevoir.js`');
});
