import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

// « PLANIFIER UN COURS » (31 déc. 2026) : les règles pures de js/carte-par-etapes.js, le repère, la place de la clé.
// Les écritures et l'interface ont leur banc Playwright (integration/planifier-un-cours-2026-12-31.spec.js).

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');
const fenetre = { addEventListener() {} };
for (const f of ['js/carte-par-etapes.js', 'js/demarche-cadre.js', 'js/demarche-carte.js']) chargerScript(f, { echapperHtml: String, document: { readyState: 'complete', getElementById: () => null } }, fenetre);
const C = fenetre.CarteParEtapes;
const { pur } = fenetre.DemarcheCarte;

const TYPES = ['lecon', 'activite', 'evaluation', 'factuelle', 'idee-maitresse'];
const b = (id, type, reste) => Object.assign({ id, type, titre: id, description: '', parent: null, enfants: [], metadata: {} }, reste);
const lecon = (id, semaine, objectifs = [], reste) => b(id, 'lecon', Object.assign({ metadata: { semaine, rangSeance: 1, objectifs: objectifs.map((o) => ({ id: o, texte: 'Objectif ' + o })) } }, reste));
const dans = (id, type, parent, objectifsServis, reste) => b(id, type, Object.assign({ parent, metadata: { objectifsServis } }, reste));

describe('relire', () => {
    const carte = { noeuds: [
        lecon('L2', 2, ['o3']), lecon('L1', 1, ['o1', 'o2']), lecon('L3', undefined), dans('A1', 'activite', 'L1', ['o1']), dans('A2', 'activite', 'L1', ['o3']),
        dans('E1', 'evaluation', 'L2', ['o1']), dans('E0', 'evaluation', null, []), dans('A1b', 'activite', 'L2', ['o3'], { cloneSourceId: 'A1' })
    ], liens: [] };
    it('les leçons dans l’ordre des semaines, celle sans semaine à la fin ; vide = « à détailler »', () => {
        const lue = C.lireLaCarte(carte);
        expect(lue.lecons.map((l) => [l.id, l.semaine, l.vide])).toEqual([['L1', 1, false], ['L2', 2, false], ['L3', null, true]]);
        expect([lue.lecons[1].evaluations.length, lue.ailleurs.length]).toEqual([1, 1]);
    });
    it('un objectif est servi par une activité de SA leçon, vérifié par n’importe quelle évaluation', () => {
        expect(C.pointsOuverts(C.lireLaCarte(carte)).map((p) => [p.quoi, p.texte])).toEqual([['activite', 'Objectif o2'], ['evaluation', 'Objectif o2'], ['evaluation', 'Objectif o3']]);
    });
    it('une copie liée, reliée à une évaluation, vérifie aussi', () => {
        const reliee = { ...carte, liens: [{ id: 'l', source: 'A1', cible: 'E0' }] };
        expect(C.pointsOuverts(C.lireLaCarte(reliee)).map((p) => p.texte)).toEqual(['Objectif o2', 'Objectif o2']);
    });
    it('l’empreinte : déplacer un bloc ne change rien, un titre ou un objectif oui', () => {
        const e = (change) => { const c = JSON.parse(JSON.stringify(carte)); change(c.noeuds); return C.empreinte(C.lireLaCarte(c)); };
        const depart = e(() => {});
        expect(e((n) => { n[0].x = 900; n[3].y = 4; })).toBe(depart);
        expect([e((n) => { n[0].titre = 'Autre'; }), e((n) => { n[1].metadata.semaine = 5; }), e((n) => { n[3].metadata.objectifsServis = []; })]).not.toContain(depart);
    });
    it('un cycle de parents et une carte absente ne bloquent pas', () => {
        expect(C.lireLaCarte({ noeuds: [dans('E', 'evaluation', 'F', []), dans('F', 'evaluation', 'E', [])] }).ailleurs).toHaveLength(2);
        expect(C.lireLaCarte(null)).toEqual({ lecons: [], ailleurs: [] });
    });
});

describe('le fichier', () => {
    const noeuds = [lecon('L1', 1), dans('A1', 'activite', 'L1', [], { enfants: ['fantome'] }), b('X', 'inconnu'), b('L1', 'lecon'), dans('A2', 'activite', 'X', [])];
    const liens = [{ id: '1', source: 'L1', cible: 'A2' }, { id: '2', source: 'L1', cible: 'X' }];
    it('la forme du skill et celle de « Exporter » ; un type inconnu et un doublon écartés, les liens rompus avec eux', () => {
        const a = C.carteDuFichier({ nom: 'Carte A', noeuds, liens, memos: [{ texte: 'non' }] }, TYPES);
        expect([a.nom, a.ecartes, a.donnees.noeuds.map((n) => [n.id, n.parent, n.enfants]), a.donnees.liens.length, 'memos' in a.donnees])
            .toEqual(['Carte A', 2, [['L1', null, ['A1']], ['A1', 'L1', []], ['A2', null, []]], 1, false]);
        expect(C.carteDuFichier({ metadata_cc: { nom: 'Carte B' }, donnees: { noeuds, liens } }, TYPES).nom).toBe('Carte B');
    });
    it.each([[null], [[]], ['texte'], [{}], [{ noeuds: 'x' }], [{ noeuds: [b('X', 'inconnu')] }], [{ niveaux: [] }]])('refusé : %j', (d) => expect(C.carteDuFichier(d, TYPES)).toBe(null));
    it('l’exemple du skill passe en entier', () => {
        const skill = [b('planif-v1_lecon_1', 'lecon', { metadata: { semaine: 1, rangSeance: 1 } })];
        expect(C.carteDuFichier({ nom: 'x', compteur: 0, noeuds: skill, liens: [] }, TYPES)).toMatchObject({ ecartes: 0 });
    });
});

describe('placer une leçon', () => {
    it.each([['3', 3], [' 12 ', 12], ['', ''], ['0', null], ['53', null], ['2,5', null], ['a', null]])('la semaine %j', (t, v) => expect(C.lireSemaine(t)).toBe(v));
    it('la première séance libre de la semaine ; sans semaine, plus de séance', () => {
        const c = { compteur: 1, noeuds: [lecon('L1', 2)] };
        C.ajouterLecon(c, { id: 'planif-noeud_1', titre: 'Deux', semaine: 2 });
        C.ajouterLecon(c, { id: 'L1', titre: 'Trois', semaine: 3 });
        expect(c.noeuds.slice(1).map((n) => [n.id, n.metadata.semaine, n.metadata.rangSeance])).toEqual([['planif-noeud_1', 2, 2], ['planif-noeud_3', 3, 1]]);
        C.placer(c, c.noeuds[1], '');
        expect(c.noeuds[1].metadata).toEqual({});
    });
});

it('ce que la nouvelle carte n’a pas : mémos, productions, notes des leçons absentes, critères', () => {
    const ancienne = { criteres: 2, seances: { 'carte_1::L1': { notes: 'suit' }, 'carte_1::L9': { notes: 'reste' }, 'carte_1::L8': { notes: '', activites: {} } },
        contenu: { memos: [{ texte: 'a' }, { texte: 'b' }, { texte: ' ' }], noeuds: [b('E1', 'evaluation', { metadata: { productionId: 'P1' } }), b('E2', 'evaluation', { metadata: { productionId: 'P2' } })] } };
    const neuve = { memos: [{ texte: 'a' }], noeuds: [lecon('L1', 1), b('E9', 'evaluation', { metadata: { productionId: 'P2' } })] };
    expect(C.ceQuiManque(ancienne, neuve)).toEqual({ memos: 1, productions: ['P1'], seances: 1, criteres: 2 });
});

it('le repère : une valeur abîmée ne casse rien', () => {
    const vide = { carteId: '', depart: '', relue: '', attente: [], retour: [] };
    for (const v of [null, 'x', [], { carteId: 3, depart: 'ailleurs', attente: [null, {}], retour: {} }]) expect(pur.nettoyer(v)).toEqual(vide);
});

it('la clé est rangée par trimestre, nommée dans le codex, hors de l’archive d’un groupe', () => {
    for (const f of ['js/trimestres.js', 'js/reserve.js', 'js/codex.js', 'docs/DATA-OWNERSHIP.md']) expect(lire(f), f).toContain('carteEnChantier');
});
