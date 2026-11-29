import { describe, it, expect } from 'vitest';
import { monterLePdf, copie } from './_helpers/pdf-sur-le-vrai-calcul.js';

// DÉCISION 3 DU 29 NOV. 2026 (calcul hybride unique) — LE PDF DE L'ÉLÈVE LIT LE CALCUL UNIQUE.
//
// Avant, `construireNoteProvisoire` et `renderRangeeNote` refaisaient la moyenne de chaque bloc à partir des lignes
// affichées (leurs propres copies, leurs propres obligatoires). Dans quatre cas mesurés le 28 nov., la ligne
// « Note finale = a + b = c » ne s'additionnait pas : la note c était juste, a et b ne l'étaient pas.
// Maintenant la ligne de chaque bloc montre ce que `calculerNoteDeuxBlocs` a additionné (`portfolio.blocs`).
//
// Ce banc monte le PDF sur le VRAI calcul (`_helpers/pdf-sur-le-vrai-calcul.js`) : aucun faux résultat.
// LA NOTE NE BOUGE PAS : les cinq moyennes attendues ci-dessous ont été relevées AVANT le lot (commit 5121b3c44, même
// harnais) et sont recalculées à la main dans les commentaires.
//
// ⚠ Ce banc ne fige PAS les mots de la ligne « selon la pondération » : ils reviennent à Grégoire (décision 3). Il juge
// seulement que cette ligne s'additionne.
//
// Break-tests (29 nov. 2026, source restaurée) :
//   1. rendre au rendu sa propre moyenne (les lignes affichées) → les quatre cas limites rougissent ;
//   2. ne plus compter l'obligatoire absente dans les termes décrits → brouillon, travail en cours, hors pool rougissent.

const art = (id, numero, categorie) => ({ id, titre: id, type: 'artefact-portfolio', numero, categorie });
const PRODUCTIONS = [art('A1', 1, 'selection'), art('A2', 2, 'selection'), art('A3', 3, 'obligatoire'), art('A4', 4, 'obligatoire')];
const CONFIGURATION = {
    type: 'standards', notesFinales: true,
    portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 4, minimumCompletion: 4, reglesConformite: { actif: false } },
    categories: { actif: true, selection: { nombreARetenir: 2, ponderation: 65 }, obligatoires: { ponderation: 35 } }
};
const BASE = [copie('E1', 'A1', 80), copie('E2', 'A2', 70), copie('E3', 'A3', 75)];   // Sélection : (80 + 70) / 2 = 75 → 48,75 points

const CAS = [
    {
        nom: 'témoin, tout est propre',
        productions: PRODUCTIONS, evaluations: [...BASE, copie('E4', 'A4', 75)],
        moyenne: 75,          // 48,75 + (75 + 75) / 2 × 0,35 = 48,75 + 26,25
        obligatoires: '(75 % + 75 %) ÷ 2 = 75 % × 35 % = 26,3 pts',
        finale: 'Note finale = 48,8 pts + 26,3 pts = 75 %'
    },
    {
        nom: 'une obligatoire en brouillon (non comptée, donc 0 en notes finales)',
        productions: PRODUCTIONS, evaluations: [...BASE, copie('E4', 'A4', 75, { verrouillee: false })],
        moyenne: 61.875,      // 48,75 + (75 + 0) / 2 × 0,35 = 48,75 + 13,125
        obligatoires: '(75 % + 0 %) ÷ 2 = 37,5 % × 35 % = 13,1 pts',
        finale: 'Note finale = 48,8 pts + 13,1 pts = 61,9 %'
    },
    {
        nom: 'une obligatoire dont la reprise est en brouillon (l\'originale compte)',
        productions: PRODUCTIONS,
        evaluations: [...BASE, copie('R4', 'A4', 95, { verrouillee: false, repriseDeId: 'E4' }), copie('E4', 'A4', 75, { remplaceeParId: 'R4' })],
        moyenne: 75,          // l'originale (75) compte : 48,75 + 26,25
        obligatoires: '(75 % + 75 %) ÷ 2 = 75 % × 35 % = 26,3 pts',
        finale: 'Note finale = 48,8 pts + 26,3 pts = 75 %'
    },
    {
        nom: 'une obligatoire « travail en cours » (non comptée, donc 0 en notes finales)',
        productions: PRODUCTIONS, evaluations: [...BASE, copie('E4', 'A4', 75, { travailEnCours: true })],
        moyenne: 61.875,
        obligatoires: '(75 % + 0 %) ÷ 2 = 37,5 % × 35 % = 13,1 pts',
        finale: 'Note finale = 48,8 pts + 13,1 pts = 61,9 %'
    },
    {
        nom: 'un examen marqué « obligatoire », hors du pool (il vaut 0 en notes finales, cas ART_OBL_HORS du banc)',
        productions: [...PRODUCTIONS, { id: 'X1', titre: 'X1', type: 'examen', numero: 5, categorie: 'obligatoire', ponderation: 10 }],
        evaluations: [...BASE, copie('E4', 'A4', 75), copie('E5', 'X1', 80)],
        moyenne: 66.25,       // 48,75 + (75 + 75 + 0) / 3 × 0,35 = 48,75 + 17,5
        obligatoires: '(75 % + 75 % + 0 %) ÷ 3 = 50 % × 35 % = 17,5 pts',
        finale: 'Note finale = 48,8 pts + 17,5 pts = 66,3 %'
    }
];

describe('Décision 3 · la ligne de calcul du PDF de l\'élève est celle du calcul unique', () => {
    CAS.forEach(cas => {
        describe(cas.nom, () => {
            const r = monterLePdf({ productions: cas.productions, evaluations: cas.evaluations, configuration: CONFIGURATION });
            it('la note ne bouge pas (la moyenne du pool relevée avant le lot)', () => {
                expect(r.details.portfolio.moyenne).toBeCloseTo(cas.moyenne, 10);
                expect(r.details.noteFinale).toBeCloseTo(cas.moyenne, 10);
            });
            it('les deux contributions additionnées donnent la note, au nombre exact', () => {
                const { selection, obligatoires } = r.note.calcul;
                expect(selection.contribution + obligatoires.contribution).toBeCloseTo(r.details.portfolio.moyenne, 10);
                const somme = (bloc) => bloc.termes.reduce((s, t) => s + t.note * t.poids, 0) / bloc.diviseur;
                expect(somme(selection)).toBeCloseTo(selection.moyenne, 10);
                expect(somme(obligatoires)).toBeCloseTo(obligatoires.moyenne, 10);
            });
            it('la rangée écrit ces nombres : la ligne du bloc Sélection, celle des Obligatoires, la ligne finale', () => {
                expect(r.rangee).toContain('(80 % + 70 %) ÷ 2 = 75 % × 65 % = 48,8 pts');
                expect(r.rangee).toContain(cas.obligatoires);
                expect(r.rangee).toContain(cas.finale);
            });
        });
    });

    it('notes provisoires : une obligatoire sans copie comptée est ignorée, la note est celle de la Sélection et de l\'autre obligatoire', () => {
        // (80 + 70) / 2 = 75 ; Obligatoires : 75 seul. 48,75 + 26,25 = 75.
        const r = monterLePdf({ productions: PRODUCTIONS, evaluations: [...BASE, copie('E4', 'A4', 40, { verrouillee: false })],
            configuration: Object.assign({}, CONFIGURATION, { notesFinales: false }) });
        expect(r.details.portfolio.moyenne).toBeCloseTo(75, 10);
        expect(r.rangee).toContain('(75 %) ÷ 1 = 75 % × 35 % = 26,3 pts');
        expect(r.rangee).toContain('Note provisoire = 48,8 pts + 26,3 pts = 75 %');
    });

    it('« selon la pondération » : la ligne du bloc Obligatoires s\'additionne (ses mots ne sont pas figés ici)', () => {
        // Sans artefact : O1 (pondération 10) 50, O2 (pondération 30) 90 → (50 × 10 + 90 × 30) / 40 = 80.
        const prod = (id, numero, categorie, ponderation) => ({ id, titre: id, type: 'travail', numero, categorie, ponderation });
        const r = monterLePdf({
            productions: [prod('S1', 1, 'selection', 30), prod('S2', 2, 'selection', 30), prod('O1', 3, 'obligatoire', 10), prod('O2', 4, 'obligatoire', 30)],
            evaluations: [copie('E1', 'S1', 80), copie('E2', 'S2', 70), copie('E3', 'O1', 50), copie('E4', 'O2', 90)],
            configuration: Object.assign({}, CONFIGURATION, {
                categories: { actif: true, selection: { nombreARetenir: 2, ponderation: 65 }, obligatoires: { ponderation: 35, repartition: 'ponderation' } }
            })
        });
        const obligatoires = r.note.calcul.obligatoires;
        expect(obligatoires.repartition).toBe('ponderation');
        expect(obligatoires.termes.map(t => [t.note, t.poids])).toEqual([[50, 10], [90, 30]]);
        expect(obligatoires.diviseur).toBe(40);
        expect(obligatoires.moyenne).toBeCloseTo(80, 10);
        expect(r.details.portfolio.moyenne).toBeCloseTo((75 * 65 + 80 * 35) / 100, 10);   // 76,75
        expect(r.note.calcul.selection.contribution + obligatoires.contribution).toBeCloseTo(76.75, 10);
    });
});
