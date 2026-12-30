import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { tranche } from './_helpers/tranche.js';

// « CONSTRUIRE UNE CARTOUCHE » (30 déc. 2026, js/demarche-cartouche.js) : les fonctions pures, le compte de la fiche sans les
// critères algorithmiques, la place de la clé. L'interface a son banc Playwright (integration/demarche-cartouche-2026-12-30.spec.js).

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');
const echapperHtml = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const fenetre = { addEventListener() {} };
const document = { readyState: 'complete', getElementById: () => null };
for (const f of ['js/cartouche-correspondance.js', 'js/demarche-cadre.js', 'js/demarche-cartouche.js']) chargerScript(f, { echapperHtml, document }, fenetre);
const { pur, MOTS } = fenetre.DemarcheCartouche;

const NIV = [{ code: 'I' }, { code: 'M' }];
const crit = (id, nom, type) => ({ id, nom, type });

it.each([null, 'x', [], {}, { cartoucheId: 3, depart: 'collage' }])('un repère absent ou abîmé (%j) ne donne rien', (v) => {
    expect(pur.nettoyer(v)).toEqual({ version: 1, productionId: '', cartoucheId: '', nom: '', echelleId: '', depart: '' });
});

it('les critères : ceux qui s’écrivent, les algorithmiques, jamais un critère sans nom', () => {
    const r = pur.criteresDe({ criteres: [crit('A', 'Idées', 'holistique'), crit('B', 'Langue', 'algorithmique'), crit('C', ' '), null, crit('D', 'Plan')] });
    expect([r.aEcrire.map((c) => c.id), r.algorithmiques.map((c) => c.id)]).toEqual([['A', 'D'], ['B']]);
    expect(pur.criteresDe(null)).toEqual({ aEcrire: [], algorithmiques: [] });
});

it('la phrase de Grégoire (12 h 36), pour un critère ou plusieurs', () => {
    expect(MOTS.algorithmique(['Langue'])).toBe('Langue : son commentaire s’écrit à partir du comptage effectué.');
    expect(MOTS.algorithmique(['Langue', 'Mots'])).toBe('Langue, Mots : leurs commentaires s’écrivent à partir du comptage effectué.');
});

describe('reprendre une cartouche', () => {
    const source = { criteres: [crit('X', 'Idées'), crit('Y', 'Autre')], commentaires: { X_I: 'un', X_Z: 'niveau absent', X_M: '  ', Y_I: 'perdu', orphelin_I: 'o' } };
    it('par nom, dans une autre grille : seulement les cases d’ici', () => expect(pur.repriseDe(source, [crit('A', 'Idées')], NIV)).toEqual({ A_I: 'un' }));
    it('deux critères qui se confondent : rien', () => expect(pur.repriseDe({ criteres: [crit('X', 'Idées'), crit('Y', 'Idées')], commentaires: { X_I: 'a', Y_I: 'b' } }, [crit('A', 'Idées')], NIV)).toEqual({}));
});

it('un nom libre', () => expect([pur.nomLibre('C', []), pur.nomLibre('C', ['C', 'C (2)'])]).toEqual(['C', 'C (3)']));

describe('la fiche : les cases d’un critère algorithmique ne comptent pas', () => {
    const muet = new Proxy({}, { get: () => () => {} });
    const C = chargerScript('js/cartouches.js', { db: { getSync: (k, d) => d }, cle: (k) => k, document, echapperHtml, notifications: muet, BibliothequeUI: { repertoires: { rendre() {} } } });
    const grille = (...types) => [{ id: 'G', criteres: types.map((t, i) => crit('C' + i, 'N' + i, t)) }];
    const echelles = [{ id: 'E', niveaux: NIV }];
    const etape = (commentaires, types, echelleId = 'E') => C.etapesChaineCartouche({ id: 'K', grilleId: 'G', echelleId, criteres: types.map((_, i) => crit('C' + i, 'N' + i)), commentaires }, grille(...types), echelles, [])[2];
    it('complète sans eux ; les remplir ne change rien', () => {
        expect(etape({ C0_I: 'a', C0_M: 'b' }, ['holistique', 'algorithmique'])).toMatchObject({ reglee: true, info: '2 sur 2' });
        expect(etape({ C0_I: 'a', C1_I: 'x' }, ['holistique', 'algorithmique'])).toMatchObject({ reglee: false, info: '1 sur 2' });
    });
    it('rien que des algorithmiques : rien à écrire, l’étape est réglée ; sans échelle, elle ne l’est pas', () => {
        expect(etape({}, ['algorithmique'])).toMatchObject({ reglee: true, info: 'aucune case' });
        expect(etape({}, ['algorithmique'], '')).toMatchObject({ reglee: false });
    });
});

it('la clé : par trimestre, un seul écrivain, hors de l’archive d’un groupe, nommée à la fusion', () => {
    expect(tranche(lire('js/trimestres.js'), 'const CLES_NAMESPACEES = [', '];')).toContain("'cartoucheEnChantier'");
    expect(tranche(lire('js/reserve.js'), 'var CLES_EXCLUES_ARCHIVE = [', '];')).toContain("'cartoucheEnChantier'");
    expect(lire('js/codex.js')).toContain('cartoucheEnChantier: { nom:');
    expect(lire('docs/DATA-OWNERSHIP.md')).toContain('| `<trim>_cartoucheEnChantier` | NS (30 déc. 2026) | `demarche-cartouche.js`');
});
