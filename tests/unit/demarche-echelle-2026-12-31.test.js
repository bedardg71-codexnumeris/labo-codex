import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { tranche } from './_helpers/tranche.js';

// « CONSTRUIRE UNE ÉCHELLE » (31 déc. 2026) : les règles pures de js/echelles-par-etapes.js, le repère, la place de la clé.
// L'interface a son banc Playwright (integration/demarche-echelle-2026-12-31.spec.js).

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');

const fenetre = { addEventListener() {} };
const document = { readyState: 'complete', getElementById: () => null };
for (const f of ['js/echelles-par-etapes.js', 'js/demarche-cadre.js', 'js/demarche-echelle.js']) chargerScript(f, { echapperHtml: String, document }, fenetre);
const E = fenetre.EchelleParEtapes;
const { pur, MOTS } = fenetre.DemarcheEchelle;

const n = (code, min, valeurCalcul, reste) => Object.assign({ code, nom: 'Nom ' + code, min, max: '', valeurCalcul }, reste);
const IDME = [n('0', '', 0), n('I', '', 40), n('D', 60, 60), n('M', 75, 75), n('E', 85, 100)];
const plages = (niveaux, standards) => E.poserLesPlages(niveaux, standards).map((x) => [x.code, x.min, x.max]);

it.each([['74,5 %', 74.5], ['0', 0], ['', ''], [null, ''], ['101', null], ['-1', null], ['abc', null], ['12.345', 12.35]])('lire le nombre %j', (t, v) => expect(E.lireNombre(t)).toBe(v));

it('lire des niveaux collés : code et nom, ou un nom seul', () => {
    expect(E.lireLignes('A : Atteint\n\n- P – Partiel\nM- : Presque\nNA\tNon atteint\n4 Avancé\nNon atteint\nEn cours')).toEqual([
        { code: 'A', nom: 'Atteint' }, { code: 'P', nom: 'Partiel' }, { code: 'M-', nom: 'Presque' }, { code: 'NA', nom: 'Non atteint' },
        { code: '4', nom: 'Avancé' }, { code: '', nom: 'Non atteint' }, { code: '', nom: 'En cours' }]);
});

describe('les plages', () => {
    it('le « 0 » hors de la suite, le niveau suivant à 0, la fin déduite : l’échelle de départ de Luciole', () => {
        expect(plages(IDME, false)).toEqual([['0', 0, 0], ['I', 0, 59.99], ['D', 60, 74.99], ['M', 75, 84.99], ['E', 85, 100]]);
    });
    it('« Par standards » : à mi-chemin entre deux valeurs, « 0 » compris', () => {
        expect(plages([0, 25, 50, 75, 100].map((v) => n(String(v / 25), '', v)), true)).toEqual([['0', 0, 12.49], ['1', 12.5, 37.49], ['2', 37.5, 62.49], ['3', 62.5, 87.49], ['4', 87.5, 100]]);
    });
    it('deux niveaux de même valeur : aucune plage à l’envers', () => {
        for (const [, min, max] of plages([n('A', '', 0), n('B', '', 0), n('C', '', 100)], true)) expect(max).toBeGreaterThanOrEqual(min);
    });
    it('un début manquant laisse la fin du précédent vide', () => expect(plages([n('A', 5, 0), n('B', '', 50)], false)).toEqual([['A', 0, ''], ['B', '', 100]]));
});

describe('ce qui manque', () => {
    const e = (change) => Object.assign({ niveaux: IDME, seuilSuffisance: 'd', seuilMaitrise: 'M' }, change);
    const manques = (change, standards = false) => { const x = e(change); x.niveaux = E.poserLesPlages(x.niveaux, standards); return E.manquesDeLEchelle(x, standards); };
    it('rien, quand tout est rempli', () => expect([manques(), manques({}, true)]).toEqual([[], []]));
    it('chaque manque est nommé, et la démarche a son mot', () => {
        const trouves = [
            ...manques({ niveaux: [n('A', '', 0), n('B', '', 50)], seuilSuffisance: '', seuilMaitrise: '' }), ...manques({ niveaux: [n('A', '', 0), n('D', 50, ''), n('M', 40, 90)] }),
            ...manques({ niveaux: [n('D', '', 50), n('M', '', 20)] }, true), ...manques({ seuilSuffisance: 'E' }), E.manqueDuSansDonnee(IDME, ''), E.manqueDuSansDonnee(IDME, 'aucun')];
        expect(new Set(trouves)).toEqual(new Set(Object.keys(MOTS.manques)));
    });
    it('le niveau « sans donnée » vaut 0 % : la règle de la pratique « Par standards »', () => expect([E.manqueDuSansDonnee(IDME, '0'), E.manqueDuSansDonnee(IDME, 'I')]).toEqual(['', 'sansDonneeAZero']));
    it('des niveaux nommés : deux au moins, codes différents sans égard à la casse', () => {
        expect([[n('A', 0, 0)], [n('A', 0, 0), n('a', 0, 0)], [n('A', 0, 0), n('', 0, 0)], IDME].map(E.niveauxNommes)).toEqual([false, false, false, true]);
    });
});

it('le fichier : les formes de l’export et du skill', () => {
    const une = { nom: 'X', niveaux: [{ code: 'A' }] };
    for (const d of [une, { echelles: [une] }, { contenu: { echelles: [une] } }, { contenu: une, metadata: { auteur_original: 'Ada' } }]) expect(E.echellesDuFichier(d)[0]).toMatchObject(une);
    for (const d of [null, 3, [], {}, { grilles: [] }, { echelles: [{ nom: 'vide', niveaux: [] }] }]) expect(E.echellesDuFichier(d)).toEqual([]);
    expect(E.duPlusFaible([n('E', 85, 1), n('I', 0, 1, { max: 84 }), n('0', 0, 0, { max: 0 })]).map((x) => x.code)).toEqual(['0', 'I', 'E']);
});

it('une production où une autre échelle a servi n’est jamais touchée ; la sienne non plus, une fois employée', () => {
    const p = (echelleId) => ({ id: 'P', echelleId });
    const ev = (echelleId, productionId = 'P') => ({ productionId, echelleId });
    expect(E.blocageDe(p(''), 'E', [ev('AUTRE', 'Q')], null)).toBe(null);
    expect(E.blocageDe(p('AUTRE'), 'E', [], null)).toBe(null);
    expect(E.blocageDe(p('AUTRE'), 'E', [ev('AUTRE'), ev('AUTRE')], null)).toEqual({ evaluations: 2, echelleId: 'AUTRE' });
    expect(E.blocageDe(p(''), 'E', [ev('')], null)).toEqual({ evaluations: 1, echelleId: '' });
    expect(E.blocageDe(p('E'), 'E', [ev('E')], null)).toMatchObject({ evaluations: 1 });
    expect(E.blocageDe(p('AUTRE'), 'E', [], { nom: 'K', echelleId: 'AUTRE' })).toEqual({ cartouche: 'K', echelleId: 'AUTRE' });
});

it.each([null, 'x', [], {}, { echelleId: 3, depart: 'collage', brouillon: [] }])('un repère absent ou abîmé (%j) ne donne rien', (v) => {
    expect(pur.nettoyer(v)).toEqual({ version: 1, echelleId: '', depart: '', nom: '', sansDonnee: '', ajouts: {}, brouillon: null });
});

it('la clé : par trimestre, un seul écrivain, hors de l’archive d’un groupe, nommée à la fusion', () => {
    expect(tranche(lire('js/trimestres.js'), 'const CLES_NAMESPACEES = [', '];')).toContain("'echelleEnChantier'");
    expect(tranche(lire('js/reserve.js'), 'var CLES_EXCLUES_ARCHIVE = [', '];')).toContain("'echelleEnChantier'");
    expect(lire('js/codex.js')).toContain('echelleEnChantier: { nom:');
    expect(lire('docs/DATA-OWNERSHIP.md')).toContain('| `<trim>_echelleEnChantier` | NS (31 déc. 2026) | `demarche-echelle.js`');
});
