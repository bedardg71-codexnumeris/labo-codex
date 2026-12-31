import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { tranche } from './_helpers/tranche.js';

// « PRÉPARER UNE PRODUCTION » (30 déc. 2026, js/demarche-production.js) : les fonctions pures et la place de la clé.
// L'interface a son banc Playwright (integration/demarche-production-2026-12-30.spec.js).

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');
const echapperHtml = (t) => String(t);
const fenetre = { addEventListener() {} };
const document = { readyState: 'complete', getElementById: () => null };
for (const f of ['js/demarche-cadre.js', 'js/productions-par-etapes.js', 'js/demarche-production.js']) chargerScript(f, { echapperHtml, document }, fenetre);
const { pur } = fenetre.DemarcheProduction;
const P = fenetre.ProductionParEtapes;

it.each([null, 'x', [], {}, { productionId: 3, cibles: 'c', depart: 'collage' }])('un repère absent ou abîmé (%j) ne donne rien', (v) => {
    expect(pur.nettoyer(v)).toEqual({ version: 1, productionId: '', nom: '', type: '', ponderation: '', cibles: [], depart: '' });
});

it.each([['15', 15], [' 20 % ', 20], ['100', 100], ['0', 0], ['101', 0], ['7,5', 0], ['-5', 0], ['', 0], [null, 0]])('la pondération %j : %i', (t, n) => expect(pur.lirePonderation(t)).toBe(n));

describe('répartir un texte collé', () => {
    const attendu = { objectif: 'Établir le propos.', tache: 'Rédiger 500 mots.', detailTache: 'Choisis une nouvelle.\n\n- Cite le texte.' };
    it.each([
        ['le format du skill', 'Objectif\nÉtablir le propos.\n\nTâche\nRédiger 500 mots.\n\nDétails\nChoisis une nouvelle.\n\n- Cite le texte.'],
        ['du Markdown', '## Objectif d’apprentissage\nÉtablir le propos.\n## **Description de la tâche :**\nRédiger 500 mots.\n### Consignes\nChoisis une nouvelle.\n\n- Cite le texte.'],
        ['sur la même ligne', '**Objectif :** Établir le propos.\r\nTÂCHE : Rédiger 500 mots.\r\n1. Détail de la tâche : Choisis une nouvelle.\r\n\r\n- Cite le texte.'],
        ['un autre ordre', 'Choisis une nouvelle.\n\n- Cite le texte.\nTache\nRédiger 500 mots.\nObjectif\nÉtablir le propos.']
    ])('%s', (_, texte) => expect(pur.repartir(texte)).toEqual(attendu));
    it('sans titre : tout va dans le détail ; une phrase qui parle d’objectif n’est pas un titre', () => {
        const t = 'Ton objectif est clair.\nObjectifs de la séance de mardi\nTâche difficile : lis bien.';
        expect(pur.repartir(t)).toEqual({ objectif: '', tache: '', detailTache: t });
    });
    it('un accent décomposé se lit', () => expect(pur.repartir('Tâche'.normalize('NFD') + '\nLire').tache).toBe('Lire'));
    it('rien', () => expect(pur.repartir(null)).toEqual({ objectif: '', tache: '', detailTache: '' }));
});

it('ce qui manque', () => expect([{}, { objectif: 'o' }, { tache: 't', objectif: ' ' }, { objectif: 'o', tache: 't' }].map(pur.manqueAux)).toEqual(['deux', 'tache', 'objectif', '']));

it('le nom : vide, pris, ou libre ; le sien reste permis', () => {
    const l = [{ id: 'A', titre: ' Analyse 1 ' }];
    expect(P.refusDuNom(' ', l, null)).toBe('Donne un nom à ta production.');
    expect(P.refusDuNom('Analyse 1', l, null)).toBe('Une autre production porte déjà ce nom.');
    expect([P.refusDuNom('Analyse 1', l, 'A'), P.refusDuNom('Analyse 2', l, null)]).toEqual(['', '']);
});

describe('l’objectif, avec les mots de la carte d’alignement', () => {
    const banque = { comprendre: ['comparer', 'distinguer'], appliquer: ['mettre en œuvre'] };
    it('le verbe en tête donne le niveau', () => {
        expect(pur.verbeEnTete('Comparer deux méthodes', banque)).toEqual({ niveau: 'comprendre', verbe: 'comparer' });
        expect(pur.verbeEnTete('Mettre en œuvre un protocole', banque).niveau).toBe('appliquer');
        expect([pur.verbeEnTete('Comparera', banque), pur.verbeEnTete('Prélever', banque), pur.verbeEnTete(null, banque)]).toEqual([null, null, null]);
    });
    it.each([['', 'Distinguer '], ['Comparer deux méthodes', 'Distinguer deux méthodes'], ['deux méthodes', 'Distinguer deux méthodes'], ['Prélever', 'Distinguer Prélever']])('poser un verbe sur « %s »', (t, r) => expect(pur.avecVerbe(t, 'distinguer', banque)).toBe(r));
    it('un objectif de la carte s’ajoute une seule fois, sans effacer', () => {
        expect(pur.avecObjectif('', 'A')).toBe('A');
        expect(pur.avecObjectif('A', 'B')).toBe('A\nB');
        expect(pur.avecObjectif('A\nB', 'A')).toBe('A\nB');
    });
    it('les objectifs des leçons ; ceux que vérifie le bloc qui désigne la production, et son niveau', () => {
        const contenus = [{ noeuds: [
            { id: 'L1', type: 'lecon', titre: 'Leçon 1', metadata: { objectifs: [{ id: 'o1', texte: 'Comparer  deux\nméthodes' }, { id: 'o2', texte: ' ' }] } },
            { id: 'L2', type: 'lecon', titre: '', metadata: { objectifs: [{ id: 'o3', texte: 'Prélever' }] } },
            { id: 'L3', type: 'lecon', titre: 'Vide', metadata: {} },
            { id: 'E1', type: 'evaluation', metadata: { productionId: 'P1', objectifsServis: ['o3', 'mort'], niveauCognitif: 'appliquer' } },
            { id: 'E2', type: 'evaluation', metadata: { productionId: 'P2', objectifsServis: ['o1'] } }] }, undefined];
        const lecons = [{ titre: 'Leçon 1', textes: ['Comparer deux méthodes'] }, { titre: '', textes: ['Prélever'] }];
        expect(P.objectifsDesCartes(contenus, 'P1')).toEqual({ verifies: ['Prélever'], lecons, niveau: 'appliquer' });
        expect(P.objectifsDesCartes(contenus, 'P9')).toEqual({ verifies: [], lecons, niveau: '' });
    });
    it('la démarche lit la banque de la carte, sans la recopier', () => {
        expect(lire('js/planification-carte.js')).toContain('BANQUE_VERBES: BANQUE_VERBES');
        expect(lire('js/demarche-production.js')).not.toMatch(/paraphraser|schématiser/);
    });
});

describe('l’échéance, dans le modèle de la fiche', () => {
    it('une date posée ne vaut pas transmission ; la case garde la date', () => {
        const un = P.avecEcheance({}, 'G1', { date: '2027-02-12' }, 'G1');
        expect(un).toEqual({ echeancesParGroupe: { G1: { assignee: false, date: '2027-02-12' } }, dateEcheance: '2027-02-12' });
        expect(P.avecEcheance(un, 'G1', { assignee: true }, 'G1').echeancesParGroupe.G1).toEqual({ assignee: true, date: '2027-02-12' });
    });
    it('chaque groupe du cours a son entrée : aucun ne lit la date d’un autre', () => {
        expect(P.avecEcheance({}, 'G2', { assignee: true, date: '2027-02-15' }, 'G1', ['G1', 'G2'])).toEqual({ echeancesParGroupe: { G1: { assignee: false, date: null }, G2: { assignee: true, date: '2027-02-15' } }, dateEcheance: '2027-02-15' });
    });
    it('l’autre groupe ne bouge pas ; une date d’avant les groupes reste transmise', () => {
        const p = { echeancesParGroupe: { G2: { assignee: true, date: '2027-02-15' } } };
        expect(P.avecEcheance(p, 'G1', { date: '2027-02-12' }, 'G2')).toEqual({ echeancesParGroupe: { G2: { assignee: true, date: '2027-02-15' }, G1: { assignee: false, date: '2027-02-12' } }, dateEcheance: '2027-02-15' });
        expect(P.avecEcheance({ dateEcheance: '2027-01-30' }, 'G1', { date: '2027-02-12' }, 'G1').echeancesParGroupe.G1.assignee).toBe(true);
    });
});

it('la clé : par trimestre, un seul écrivain, hors de l’archive d’un groupe, nommée à la fusion', () => {
    expect(tranche(lire('js/trimestres.js'), 'const CLES_NAMESPACEES = [', '];')).toContain("'productionEnChantier'");
    expect(tranche(lire('js/reserve.js'), 'var CLES_EXCLUES_ARCHIVE = [', '];')).toContain("'productionEnChantier'");
    expect(lire('js/codex.js')).toContain('productionEnChantier: { nom:');
    expect(lire('docs/DATA-OWNERSHIP.md')).toContain('| `<trim>_productionEnChantier` | NS (30 déc. 2026) | `demarche-production.js`');
});
