import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

// CONSIGNES D'UN TRIMESTRE À L'AUTRE (31 déc. 2026) : le texte copié se recolle tel quel, ce que le collage changerait, et la
// copie d'une production sans échéance. L'interface a son banc Playwright (integration/consignes-dans-la-fiche-2026-12-31.spec.js).

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');
const fenetre = { addEventListener() {} };
const document = { readyState: 'complete', getElementById: () => null };
for (const f of ['js/demarche-cadre.js', 'js/productions-par-etapes.js', 'js/demarche-production.js', 'js/consignes-fiche.js']) chargerScript(f, { echapperHtml: String, document }, fenetre);
const { composer, repartir } = fenetre.DemarcheProduction.pur;
const { changements } = fenetre.ConsignesFiche.pur;

describe('copié, puis recollé : les trois champs reviennent identiques', () => {
    it.each([
        ['trois champs', { objectif: 'Établir le propos.', tache: 'Rédiger 500 mots.', detailTache: '- Cite.\n\n- Relis.' }],
        ['des lignes qui ont la forme d’un titre', { objectif: 'Objectif', tache: 'Consignes : lis d’abord.\nTâche', detailTache: '## Détails\nObjectif : revoir\nFin' }],
        ['des espaces voulus', { objectif: 'Lire', tache: 'a  \n    b\n\n\nc', detailTache: '\ttabulé'.trim() }],
        ['un champ vide au milieu', { objectif: 'Lire', tache: '', detailTache: 'Apporte ton livre.' }],
        ['le détail seul', { objectif: '', tache: '', detailTache: 'Apporte ton livre.' }]
    ])('%s', (_, champs) => expect(repartir(composer(champs))).toEqual(champs));
    it('le format du skill, et rien d’autre de la production', () =>
        expect(composer({ objectif: 'A', tache: 'B', detailTache: 'C', dateEcheance: '2026-11-02', ponderation: 15 })).toBe('Objectif\nA\n\nTâche\nB\n\nDétails\nC'));
});

it('ce que le texte changerait : les parties écrites et différentes, jamais une partie absente', () => {
    const fiche = { objectif: 'A', tache: 'B', detailTache: '' };
    expect(changements(fiche, { objectif: ' A ', tache: 'B2', detailTache: '' })).toEqual(['tache']);
    expect(changements(fiche, { objectif: '', tache: '', detailTache: 'C' })).toEqual(['detailTache']);
    expect(changements(fiche, { objectif: 'A', tache: 'B', detailTache: '' })).toEqual([]);
});

describe('une copie repart sans échéance', () => {
    const source = lire('js/productions.js');
    const debut = source.indexOf('function retirerEcheancesDeLaCopie');
    const retirer = new Function(source.slice(debut, source.indexOf('\n}\n', debut) + 2) + '; return retirerEcheancesDeLaCopie;')();
    it('la date part ; chaque groupe reste, décoché', () => {
        const c = { titre: 'X', dateEcheance: '2026-11-02', echeancesParGroupe: { a: { assignee: true, date: '2026-11-02' }, b: { assignee: false, date: null } } };
        retirer(c);
        expect(c).toEqual({ titre: 'X', dateEcheance: null, echeancesParGroupe: { a: { assignee: false, date: null }, b: { assignee: false, date: null } } });
    });
    it('sans dates par groupe, rien ne s’invente', () => { const c = {}; retirer(c); expect(c).toEqual({ dateEcheance: null }); });
    it('les trois chemins « Dupliquer » l’appellent', () => {
        expect(lire('js/productions-liste.js').match(/retirerEcheancesDeLaCopie\(copie\)/g)).toHaveLength(2);
        expect(lire('js/productions-bibliotheque-ui.js').match(/retirerEcheancesDeLaCopie\(copie\)/g)).toHaveLength(1);
    });
});
