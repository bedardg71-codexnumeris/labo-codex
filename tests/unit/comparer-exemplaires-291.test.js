import { describe, it, expect, beforeEach } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

// #291 (1.296 lot A) — COMPARER DEUX EXEMPLAIRES, RÉUNIR DEUX GRILLES IDENTIQUES : le module pur.
// Consigne : plans de travail/CONSIGNE-2026-12-23-reunir-et-partager.md, lot A.
//
// Ce fichier verrouille le JUGEMENT (js/comparer-exemplaires.js) :
//   A — ce qui compte et ce qui ne compte pas dans « identique » ;
//   B — la correspondance des critères par rang ;
//   C — le plan : chaque champ d'une évaluation qui cite un critère est ramené, les productions suivent ;
//   D — les REFUS : grilles différentes, cartouches sans jumelle, citation ailleurs, champ inconnu ;
//   E — ce qui est laissé en le sachant : le journal, l'autre grille, ses cartouches.
// La preuve que les notes ne bougent pas est ailleurs : reunir-grilles-notes-291.test.js (moteur réel) et
// tests/integration/reunir-grilles-291.spec.js (vraie application).
//
// BREAK-TESTS (faits le 23 déc. 2026) :
//   · dans `ramenerEvaluation`, retirer le renommage des clés de `pointsAnalytiques` → C1 rougit (le refus
//     « champ-evaluation » paraît : le relevé voit la clé restée) ;
//   · dans `planifierReunion`, retirer le relevé « 1. hors des deux collections » → D3 rougit ;
//   · dans `estHorsContenu`, retirer la règle des dates → A1 rougit.
// Données fictives.

let C;
beforeEach(() => { C = chargerScript('js/comparer-exemplaires.js').ComparerExemplaires; });

const critere = (id, nom, plus) => Object.assign({ id, nom, type: 'holistique', ponderation: 25, description: 'Description de ' + nom, verrouille: false }, plus || {});
const grille = (id, ids, plus) => Object.assign({
    id, nom: 'Grille témoin', type: 'holistique', dansBibliotheque: true,
    criteres: [critere(ids[0], 'Contenu', { descripteurs: { M: 'Idées justes', E: 'Idées fines' } }),
        critere(ids[1], 'Organisation', { type: 'analytique', objectifs: [{ source: 'carte', carteId: 'carte_1', noeudId: 'n2', texte: 'Structurer' }] }),
        critere(ids[2], 'Langue', { type: 'algorithmique', formule: 'erreurs / mots', categoriesErreurs: [{ code: '1', retroaction: 'Syntaxe' }] })]
}, plus || {});
const A = () => grille('GRILLE_A', ['CR_A1', 'CR_A2', 'CR_A3'], { dateCreation: '2026-08-01T10:00:00.000Z', auteur: 'Autrice Fictive' });
const B = () => grille('GRILLE_B', ['CR_B1', 'CR_B2', 'CR_B3'], {
    dateCreation: '2026-09-12T10:00:00.000Z', dateModification: '2026-09-13T10:00:00.000Z', auteur: 'Auteur Inventé',
    inspireDe: { nom: 'Grille témoin', auteur: 'Autrice Fictive', date: '2026-09-12', sourceId: 'GRILLE_A' }, metadata_cc: { auteur_original: 'Auteur Inventé' }, isDemo: false
});
const evaluation = (id, grilleId, ids, plus) => Object.assign({
    id, etudiantDA: 'T29101', productionId: grilleId === 'GRILLE_A' ? 'PROD_1' : 'PROD_2', grilleId, grilleNom: 'Grille témoin', echelleId: 'ECH', noteFinale: 77, niveauFinal: 'M', verrouillee: true,
    criteres: [{ critereId: ids[0], critereNom: 'Contenu', niveauSelectionne: 'M', ponderation: 25 },
        { critereId: ids[1], critereNom: 'Organisation', niveauSelectionne: 'M', ponderation: 25, pointsObtenus: 18 },
        { critereId: ids[2], critereNom: 'Langue', niveauSelectionne: 'D', ponderation: 25 }],
    pointsAnalytiques: { [ids[1]]: 18 },
    donneesAlgorithmiques: { [ids[2]]: { erreurs: 12, mots: 600, pourcentage: 70, codes: { 1: 4 } } }
}, plus || {});
const donnees = (plus) => Object.assign({
    grillesTemplates: [A(), B()],
    productions: [{ id: 'PROD_1', titre: 'Analyse 1', grilleId: 'GRILLE_A' }, { id: 'PROD_2', titre: 'Analyse 2', grilleId: 'GRILLE_B' }],
    evaluationsSauvegardees: [evaluation('EV1', 'GRILLE_A', ['CR_A1', 'CR_A2', 'CR_A3']), evaluation('EV2', 'GRILLE_A', ['CR_A1', 'CR_A2', 'CR_A3']),
        evaluation('EV3', 'GRILLE_B', ['CR_B1', 'CR_B2', 'CR_B3'])]
}, plus || {});
const plan = (d, a, b) => C.planifierReunion({ a: a || d.grillesTemplates[0], b: b || d.grillesTemplates[1], donnees: d, maintenant: '2026-12-23T12:00:00.000Z' });

describe('A — ce que « identique » veut dire pour deux grilles', () => {
    it('A1 identifiants, dates, auteur, provenance, lieu ne comptent pas', () => {
        expect(C.grillesIdentiques(A(), B())).toBe(true);
        const retiree = B(); retiree.dansBibliotheque = false;
        expect(C.grillesIdentiques(A(), retiree)).toBe(true);
        expect(C.comparerContenus('grilles', A(), B()).nbDifferences).toBe(0);
    });
    it('A2 absent et vide se valent', () => {
        const b = B(); b.description = ''; b.criteres[0].formule = ''; b.criteres[0].objectifs = [];
        expect(C.grillesIdentiques(A(), b)).toBe(true);
    });
    it.each([
        ['le nom', (g) => { g.nom = 'GRILLE TÉMOIN'; }, 'Nom'],
        ['le type de la grille', (g) => { g.type = 'analytique'; }, 'Type'],
        ['la pondération d\'un critère', (g) => { g.criteres[1].ponderation = 30; }, 'Critère 2 › Pondération'],
        ['la pondération en chaîne', (g) => { g.criteres[1].ponderation = '25'; }, 'Critère 2 › Pondération'],
        ['un descripteur', (g) => { g.criteres[0].descripteurs.M = 'Idées exactes'; }, 'Critère 1 › Descripteur › M'],
        ['un sous-critère', (g) => { g.criteres[2].categoriesErreurs[0].retroaction = 'Accord'; }, 'Critère 3 › Sous-critère 1 › Rétroaction'],
        ['un lien à un objectif', (g) => { g.criteres[1].objectifs[0].noeudId = 'n9'; }, 'Critère 2 › Objectif 1 › noeudId'],
        ['un champ inconnu', (g) => { g.criteres[0].champFutur = 'x'; }, 'Critère 1 › champFutur'],
        ['un champ inconnu en tête', (g) => { g.reglageFutur = { a: 1 }; }, 'reglageFutur › a']
    ])('A3 %s diffère : les grilles sont différentes, et la ligne est nommée', (_, changer, libelle) => {
        const b = B(); changer(b);
        expect(C.grillesIdentiques(A(), b)).toBe(false);
        const r = C.comparerContenus('grilles', A(), b);
        expect(r.lignes.filter((l) => l.different).map((l) => l.libelle)).toEqual([libelle]);
    });
    it('A4 l\'ordre des critères compte, et leur nombre', () => {
        const b = B(); b.criteres.reverse();
        expect(C.grillesIdentiques(A(), b)).toBe(false);
        const c = B(); c.criteres.pop();
        expect(C.grillesIdentiques(A(), c)).toBe(false);
    });
    it('A5 les quatre autres familles se comparent (lecture seule), le titre d\'une production en tête', () => {
        const p1 = { id: 'P1', titre: 'Analyse', ponderation: 20, grilleId: 'G', dateCreation: 'x' };
        const p2 = { id: 'P2', titre: 'Analyse', ponderation: 30, grilleId: 'G', idOriginal: 'P1' };
        const r = C.comparerContenus('productions', p1, p2);
        expect(r.lignes.map((l) => [l.libelle, l.a, l.b, l.different])).toEqual([['Titre', 'Analyse', 'Analyse', false], ['Pondération', '20', '30', true], ['Grille', 'G', 'G', false]]);
        const e1 = { id: 'E1', nom: 'IDME', niveaux: [{ code: 'I', valeurCalcul: 40 }, { code: 'D', valeurCalcul: 65 }] };
        const e2 = { id: 'E2', nom: 'IDME', niveaux: [{ code: 'I', valeurCalcul: 40 }] };
        expect(C.comparerContenus('echelles', e1, e2).lignes.filter((l) => l.different).map((l) => l.libelle)).toEqual(['Niveau 2 › Code', 'Niveau 2 › Valeur']);
        expect(C.comparerContenus('pratiques', { id: 'a', nom: 'P', configuration: { sortNonRemis: 'zero' } }, { id: 'b', nom: 'P', configuration: { sortNonRemis: 'hors' } }).nbDifferences).toBe(1);
        expect(C.comparerContenus('cartouches', { id: 'a', nom: 'C', commentaires: { k_M: 'Bien' } }, { id: 'b', nom: 'C', commentaires: { k_M: 'Bien' } }).identiques).toBe(true);
    });
});

describe('B — la correspondance des critères, par rang', () => {
    it('B1 autre → gardée', () => {
        expect(C.tableDesCriteres(A(), B())).toEqual({ CR_B1: 'CR_A1', CR_B2: 'CR_A2', CR_B3: 'CR_A3' });
    });
    it('B2 un critère sans identifiant, ou un identifiant deux fois : pas de table', () => {
        const b = B(); delete b.criteres[1].id;
        expect(C.tableDesCriteres(A(), b)).toBeNull();
        const c = B(); c.criteres[2].id = 'CR_B1';
        expect(C.tableDesCriteres(A(), c)).toBeNull();
    });
    it('B3 on garde celle qui porte le plus d\'évaluations ; à égalité, la plus ancienne', () => {
        const d = donnees();
        expect(plan(d).gardeeId).toBe('GRILLE_A');
        expect(plan(d, d.grillesTemplates[1], d.grillesTemplates[0]).gardeeId).toBe('GRILLE_A');
        d.evaluationsSauvegardees.push(evaluation('EV4', 'GRILLE_B', ['CR_B1', 'CR_B2', 'CR_B3']), evaluation('EV5', 'GRILLE_B', ['CR_B1', 'CR_B2', 'CR_B3']));
        expect(plan(d).gardeeId).toBe('GRILLE_B');
        d.evaluationsSauvegardees.pop();
        expect(plan(d).gardeeId).toBe('GRILLE_A');   // 2 contre 2 : la plus ancienne
    });
});

describe('C — le plan ramène chaque champ', () => {
    it('C1 l\'évaluation de l\'autre grille : grilleId, critereId, les clés des points et des données, le critère de reprise', () => {
        const d = donnees();
        d.evaluationsSauvegardees[2].critereRepriseCiblee = 'CR_B2';
        const avant = JSON.parse(JSON.stringify(d));
        const p = plan(d);
        expect(p.refus).toEqual([]);
        expect(p.possible).toBe(true);
        expect(p.bilan).toEqual({ evaluations: 1, productions: 1 });
        const ev = p.ecritures.evaluationsSauvegardees[2];
        expect(ev.grilleId).toBe('GRILLE_A');
        expect(ev.criteres.map((c) => c.critereId)).toEqual(['CR_A1', 'CR_A2', 'CR_A3']);
        expect(ev.pointsAnalytiques).toEqual({ CR_A2: 18 });
        expect(ev.donneesAlgorithmiques).toEqual({ CR_A3: { erreurs: 12, mots: 600, pourcentage: 70, codes: { 1: 4 } } });
        expect(ev.critereRepriseCiblee).toBe('CR_A2');
        // Rien d'autre n'a bougé dans cette évaluation, et les deux autres sont telles quelles.
        const sans = (e) => { const c = JSON.parse(JSON.stringify(e)); ['grilleId', 'criteres', 'pointsAnalytiques', 'donneesAlgorithmiques', 'critereRepriseCiblee', 'journal'].forEach((k) => delete c[k]); return c; };
        expect(sans(ev)).toEqual(sans(avant.evaluationsSauvegardees[2]));
        expect(ev.criteres.map((c) => [c.niveauSelectionne, c.ponderation, c.critereNom])).toEqual(avant.evaluationsSauvegardees[2].criteres.map((c) => [c.niveauSelectionne, c.ponderation, c.critereNom]));
        expect(p.ecritures.evaluationsSauvegardees.slice(0, 2)).toEqual(avant.evaluationsSauvegardees.slice(0, 2));
        // Le plan n'écrit rien dans ce qu'on lui prête.
        expect(d).toEqual(avant);
    });
    it('C2 les productions de l\'autre grille suivent (SA1), les autres ne bougent pas', () => {
        const p = plan(donnees());
        expect(p.ecritures.productions).toEqual([{ id: 'PROD_1', titre: 'Analyse 1', grilleId: 'GRILLE_A' }, { id: 'PROD_2', titre: 'Analyse 2', grilleId: 'GRILLE_A' }]);
    });
    it('C3 le journal de l\'évaluation dit le geste, avec de quoi le défaire', () => {
        const ev = plan(donnees()).ecritures.evaluationsSauvegardees[2];
        expect(ev.journal).toEqual([{ date: '2026-12-23T12:00:00.000Z', action: 'grille_reunie',
            details: { ancienneGrilleId: 'GRILLE_B', nouvelleGrilleId: 'GRILLE_A', criteres: { CR_B1: 'CR_A1', CR_B2: 'CR_A2', CR_B3: 'CR_A3' } } }]);
    });
    it('C4 un critère que la grille n\'a plus reste tel quel : il ne se retrouvait pas avant, il ne se retrouve pas après', () => {
        const d = donnees();
        d.evaluationsSauvegardees[2].criteres.push({ critereId: 'CR_PARTI', critereNom: 'Ancien critère', niveauSelectionne: 'M' });
        const p = plan(d);
        expect(p.possible).toBe(true);
        expect(p.ecritures.evaluationsSauvegardees[2].criteres[3].critereId).toBe('CR_PARTI');
    });
    it('C5 des critères qui portent déjà le même identifiant (copie retenue du trimestre) : rien à renommer', () => {
        const d = donnees();
        d.grillesTemplates[1] = grille('GRILLE_B', ['CR_A1', 'CR_A2', 'CR_A3']);
        d.evaluationsSauvegardees[2] = evaluation('EV3', 'GRILLE_B', ['CR_A1', 'CR_A2', 'CR_A3']);
        const p = plan(d);
        expect(p.possible).toBe(true);
        expect(p.ecritures.evaluationsSauvegardees[2].criteres.map((c) => c.critereId)).toEqual(['CR_A1', 'CR_A2', 'CR_A3']);
        expect(p.ecritures.evaluationsSauvegardees[2].grilleId).toBe('GRILLE_A');
    });
    it('C6 rien n\'emploie l\'autre grille : possible, sans écriture', () => {
        const d = donnees();
        d.evaluationsSauvegardees.pop(); d.productions.pop();
        const p = plan(d);
        expect(p.possible).toBe(true);
        expect(p.ecritures).toEqual({});
    });
});

describe('D — les refus', () => {
    it('D1 deux grilles différentes', () => {
        const d = donnees(); d.grillesTemplates[1].criteres[0].ponderation = 30;
        const p = plan(d);
        expect(p.possible).toBe(false);
        expect(p.refus.map((r) => r.code)).toEqual(['differentes']);
        expect(p.ecritures).toEqual({});
    });
    it('D2 les cartouches : chaque cartouche de l\'autre grille doit avoir sa jumelle sur la gardée', () => {
        const cartouche = (id, grilleId, ids, texte) => ({ id, grilleId, nom: 'Cartouche A1', criteres: [{ id: ids[0], nom: 'Contenu' }], commentaires: { [ids[0] + '_M']: texte, [ids[0] + '_E']: '' }, dateModification: id });
        // La jumelle existe : accord, et l'évaluation qui citait la cartouche de l'autre grille cite la jumelle.
        const d = donnees({ cartouches_GRILLE_A: [cartouche('CART_A', 'GRILLE_A', ['CR_A1'], 'Bien')], cartouches_GRILLE_B: [cartouche('CART_B', 'GRILLE_B', ['CR_B1'], 'Bien')] });
        d.evaluationsSauvegardees[2].cartoucheId = 'CART_B';
        const p = plan(d);
        expect(p.refus).toEqual([]);
        expect(p.ecritures.evaluationsSauvegardees[2].cartoucheId).toBe('CART_A');
        // Un commentaire diffère : refus.
        const d2 = donnees({ cartouches_GRILLE_A: [cartouche('CART_A', 'GRILLE_A', ['CR_A1'], 'Bien')], cartouches_GRILLE_B: [cartouche('CART_B', 'GRILLE_B', ['CR_B1'], 'Très bien')] });
        expect(plan(d2).refus.map((r) => r.code)).toEqual(['cartouches']);
        // L'autre grille a une cartouche, la gardée aucune : refus.
        const d3 = donnees({ cartouches_GRILLE_B: [cartouche('CART_B', 'GRILLE_B', ['CR_B1'], 'Bien')] });
        expect(plan(d3).refus.map((r) => r.code)).toEqual(['cartouches']);
        // L'autre grille n'en a aucune, la gardée en a : rien ne se perd, accord.
        const d4 = donnees({ cartouches_GRILLE_A: [cartouche('CART_A', 'GRILLE_A', ['CR_A1'], 'Bien')] });
        expect(plan(d4).possible).toBe(true);
    });
    it('D3 l\'autre grille, ou un de ses critères, cité dans une autre clé du trimestre : refus, la clé nommée', () => {
        expect(plan(donnees({ preferencesFutures: { grilleReference: 'GRILLE_B' } })).refus).toEqual([{ code: 'cite-ailleurs', detail: 'preferencesFutures' }]);
        expect(plan(donnees({ observations: [{ cible: { critere: 'CR_B2' } }] })).refus).toEqual([{ code: 'cite-ailleurs', detail: 'observations' }]);
        expect(plan(donnees({ reponses: { CR_B3: true } })).refus).toEqual([{ code: 'cite-ailleurs', detail: 'reponses' }]);
        expect(plan(donnees({ brouillon_GRILLE_B: {} })).refus).toEqual([{ code: 'cite-ailleurs', detail: 'brouillon_GRILLE_B' }]);
        // La grille gardée, elle, peut être citée partout : rien ne change pour elle.
        expect(plan(donnees({ preferencesFutures: { grilleReference: 'GRILLE_A', critere: 'CR_A1' } })).possible).toBe(true);
    });
    it('D4 un champ d\'évaluation que le plan ne connaît pas et qui cite un critère : refus, le champ nommé', () => {
        const d = donnees();
        d.evaluationsSauvegardees[2].champFutur = { parCritere: { CR_B1: 3 } };
        expect(plan(d).refus).toEqual([{ code: 'champ-evaluation', detail: 'champFutur.parCritere.CR_B1 (clé)' }]);
        const d2 = donnees();
        d2.evaluationsSauvegardees[0].critereRepriseCiblee = 'CR_B2';   // une évaluation de la gardée qui cite un critère de l'autre
        expect(plan(d2).refus).toEqual([{ code: 'champ-evaluation', detail: 'critereRepriseCiblee' }]);
        const d3 = donnees();
        d3.productions[0].grillesAcceptees = ['GRILLE_B'];
        expect(plan(d3).refus).toEqual([{ code: 'champ-production', detail: 'grillesAcceptees[0]' }]);
    });
    it('D5 deux clés qui arriveraient au même nom : refus', () => {
        const d = donnees();
        d.evaluationsSauvegardees[2].pointsAnalytiques = { CR_B2: 18, CR_A2: 5 };
        expect(plan(d).refus[0]).toEqual({ code: 'champ-evaluation', detail: 'pointsAnalytiques' });
    });
    it('D6 la même grille deux fois, ou une grille sans identifiant', () => {
        const d = donnees();
        expect(plan(d, d.grillesTemplates[0], d.grillesTemplates[0]).possible).toBe(false);
    });
});

describe('E — ce qui est laissé en le sachant', () => {
    it('E1 le journal d\'une évaluation garde son histoire, même quand elle cite l\'ancien critère', () => {
        const d = donnees();
        d.evaluationsSauvegardees[2].journal = [{ date: '2026-10-01', action: 'codes_idme', details: { criteres: [{ critereId: 'CR_B1', niveau: 'M' }] } }];
        const p = plan(d);
        expect(p.possible).toBe(true);
        expect(p.ecritures.evaluationsSauvegardees[2].journal[0]).toEqual(d.evaluationsSauvegardees[2].journal[0]);
        expect(p.ecritures.evaluationsSauvegardees[2].journal).toHaveLength(2);
    });
    it('E2 l\'autre grille et ses cartouches ne sont dans aucune écriture', () => {
        const p = plan(donnees({ cartouches_GRILLE_B: [] }));
        expect(Object.keys(p.ecritures).sort()).toEqual(['evaluationsSauvegardees', 'productions']);
    });
    it('E3 une provenance qui cite l\'autre grille (dans grillesTemplates) ne bloque rien', () => {
        const d = donnees();
        d.evaluationsSauvegardees.push(evaluation('EV4', 'GRILLE_B', ['CR_B1', 'CR_B2', 'CR_B3']), evaluation('EV5', 'GRILLE_B', ['CR_B1', 'CR_B2', 'CR_B3']));
        const p = plan(d);   // on garde B ; A, l'autre, est citée par `inspireDe.sourceId` de B
        expect(p.gardeeId).toBe('GRILLE_B');
        expect(p.possible).toBe(true);
        expect(p.bilan).toEqual({ evaluations: 2, productions: 1 });
    });
});
