import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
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
// 29 nov. 2026 (soir) — la LISTE des obligatoires lit les mêmes termes que la ligne : un résultat en brouillon n'y paraît
// plus (« pas encore évaluée », « travail en cours »), et la note ne bouge dans aucun cas.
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
        finale: 'Note finale = 48,8 pts + 26,3 pts = 75 %',
        liste: 'A3 (M, 75 %) A4 (M, 75 %)'
    },
    {
        nom: 'une obligatoire en brouillon (non comptée, donc 0 en notes finales)',
        productions: PRODUCTIONS, evaluations: [...BASE, copie('E4', 'A4', 75, { verrouillee: false })],
        moyenne: 61.875,      // 48,75 + (75 + 0) / 2 × 0,35 = 48,75 + 13,125
        obligatoires: '(75 % + 0 %) ÷ 2 = 37,5 % × 35 % = 13,1 pts',
        finale: 'Note finale = 48,8 pts + 13,1 pts = 61,9 %',
        liste: 'A3 (M, 75 %) A4 (pas encore évaluée)'
    },
    {
        nom: 'une obligatoire dont la reprise est en brouillon (l\'originale compte)',
        productions: PRODUCTIONS,
        evaluations: [...BASE, copie('R4', 'A4', 95, { verrouillee: false, repriseDeId: 'E4' }), copie('E4', 'A4', 75, { remplaceeParId: 'R4' })],
        moyenne: 75,          // l'originale (75) compte : 48,75 + 26,25
        obligatoires: '(75 % + 75 %) ÷ 2 = 75 % × 35 % = 26,3 pts',
        finale: 'Note finale = 48,8 pts + 26,3 pts = 75 %',
        liste: 'A3 (M, 75 %) A4 (M, 75 %)'
    },
    {
        nom: 'une obligatoire « travail en cours » (non comptée, donc 0 en notes finales)',
        productions: PRODUCTIONS, evaluations: [...BASE, copie('E4', 'A4', 75, { travailEnCours: true })],
        moyenne: 61.875,
        obligatoires: '(75 % + 0 %) ÷ 2 = 37,5 % × 35 % = 13,1 pts',
        finale: 'Note finale = 48,8 pts + 13,1 pts = 61,9 %',
        liste: 'A3 (M, 75 %) A4 (travail en cours)'
    },
    {
        nom: 'un examen marqué « obligatoire », hors du pool (il vaut 0 en notes finales, cas ART_OBL_HORS du banc)',
        productions: [...PRODUCTIONS, { id: 'X1', titre: 'X1', type: 'examen', numero: 5, categorie: 'obligatoire', ponderation: 10 }],
        evaluations: [...BASE, copie('E4', 'A4', 75), copie('E5', 'X1', 80)],
        moyenne: 66.25,       // 48,75 + (75 + 75 + 0) / 3 × 0,35 = 48,75 + 17,5
        obligatoires: '(75 % + 75 % + 0 %) ÷ 3 = 50 % × 35 % = 17,5 pts',
        finale: 'Note finale = 48,8 pts + 17,5 pts = 66,3 %',
        liste: 'A3 (M, 75 %) A4 (M, 75 %)'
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
            it('LA LISTE NE MONTRE QUE CE QUE LE CALCUL COMPTE (décision de Grégoire, 29 nov. 2026) : les mêmes termes que la ligne', () => {
                expect(r.rangee).toContain('Obligatoires (2 productions) (35 %) : ' + cas.liste + ' (');
                expect(r.rangee, 'un résultat en brouillon a paru dans la liste').not.toContain('95 %');
                expect(r.rangee, 'la production hors du portfolio ne reçoit aucun mot dans le PDF').not.toContain('X1');
            });
        });
    });

    it('une production jamais remise garde « (non remis) », en notes finales comme en notes provisoires ; la note d\'avant', () => {
        // Finales : 48,75 + (75 + 0) / 2 × 0,35 = 61,875. Provisoires : 48,75 + 75 × 0,35 = 75.
        const finales = monterLePdf({ productions: PRODUCTIONS, evaluations: BASE, configuration: CONFIGURATION });
        expect(finales.rangee).toContain('A3 (M, 75 %) A4 (non remis) (75 % + 0 %) ÷ 2');
        expect(finales.details.portfolio.moyenne).toBeCloseTo(61.875, 10);
        const provisoires = monterLePdf({ productions: PRODUCTIONS, evaluations: BASE, configuration: Object.assign({}, CONFIGURATION, { notesFinales: false }) });
        expect(provisoires.rangee).toContain('A3 (M, 75 %) A4 (non remis) (75 %) ÷ 1');
        expect(provisoires.details.portfolio.moyenne).toBeCloseTo(75, 10);
    });

    it('notes provisoires : les mêmes mots (« pas encore évaluée », « travail en cours », l\'originale d\'une reprise en brouillon)', () => {
        const provisoire = Object.assign({}, CONFIGURATION, { notesFinales: false });
        const rangee = (evaluations) => monterLePdf({ productions: PRODUCTIONS, evaluations, configuration: provisoire }).rangee;
        expect(rangee([...BASE, copie('E4', 'A4', 75, { verrouillee: false })])).toContain('A3 (M, 75 %) A4 (pas encore évaluée) (75 %) ÷ 1');
        expect(rangee([...BASE, copie('E4', 'A4', 75, { travailEnCours: true })])).toContain('A3 (M, 75 %) A4 (travail en cours) (75 %) ÷ 1');
        expect(rangee([...BASE, copie('R4', 'A4', 95, { verrouillee: false, repriseDeId: 'E4' }), copie('E4', 'A4', 75, { remplaceeParId: 'R4' })]))
            .toContain('A3 (M, 75 %) A4 (M, 75 %) (75 % + 75 %) ÷ 2');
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

// 29 nov. 2026 (soir) — PRÉVENIR L'ENSEIGNANT·E, PAS L'ÉLÈVE : avant de produire le PDF, l'application nomme les productions
// du bloc Obligatoires que le calcul compte à 0 alors qu'une copie est remise, ou que la production est hors du portfolio.
// La première phrase est posée par Cowork ; les trois textes sont à relire par Grégoire.
describe('Avant le PDF · les notes finales cochées et une obligatoire comptée à 0', () => {
    const zeros = (cas, configuration = CONFIGURATION) => {
        const r = monterLePdf({ productions: cas.productions || PRODUCTIONS, evaluations: cas.evaluations, configuration });
        return r.win.obligatoiresCompteesAZeroSansRaison('2000001');
    };
    const texte = (cas, configuration) => {
        const r = monterLePdf({ productions: cas.productions || PRODUCTIONS, evaluations: cas.evaluations, configuration: configuration || CONFIGURATION });
        return r.win.avertissementAvantLePdf(r.win.obligatoiresCompteesAZeroSansRaison('2000001'));
    };
    const brouillon = { evaluations: [...BASE, copie('E4', 'A4', 75, { verrouillee: false })] };

    it('une copie en brouillon : l\'avertissement la nomme, avec les deux boutons', () => {
        expect(zeros(brouillon)).toEqual({ pasEvaluees: ['A4'], horsDuPortfolio: [] });
        expect(texte(brouillon)).toEqual({
            titre: 'Notes finales cochées',
            message: 'Les notes finales sont cochées, et 1 production du bloc Obligatoires n\'est pas encore évaluée : «\u00a0A4\u00a0». Dans le PDF, cette production comptera pour 0.',
            texteConfirmer: 'Produire le PDF quand même', texteAnnuler: 'Annuler'
        });
    });
    it('« travail en cours » : nommée aussi ; deux productions : le texte s\'accorde', () => {
        expect(zeros({ evaluations: [...BASE, copie('E4', 'A4', 75, { travailEnCours: true })] }).pasEvaluees).toEqual(['A4']);
        const deux = { evaluations: [copie('E1', 'A1', 80), copie('E2', 'A2', 70), copie('E3', 'A3', 75, { verrouillee: false }), copie('E4', 'A4', 75, { travailEnCours: true })] };
        expect(texte(deux).message).toBe('Les notes finales sont cochées, et 2 productions du bloc Obligatoires ne sont pas encore évaluées : «\u00a0A3\u00a0» et «\u00a0A4\u00a0». Dans le PDF, ces productions compteront pour 0.');
    });
    it('AUCUN avertissement : tout est évalué ; la reprise est en brouillon (l\'originale compte) ; la production n\'a jamais été remise', () => {
        expect(texte(CAS[0])).toBeNull();
        expect(texte(CAS[2])).toBeNull();
        expect(texte({ evaluations: BASE })).toBeNull();
    });
    it('AUCUN avertissement en notes provisoires, ni quand le réglage dit « Ignorée »', () => {
        expect(texte(brouillon, Object.assign({}, CONFIGURATION, { notesFinales: false }))).toBeNull();
        const ignoree = Object.assign({}, CONFIGURATION, { categories: { actif: true, selection: { nombreARetenir: 2, ponderation: 65 }, obligatoires: { ponderation: 35, nonRemise: 'ignoree' } } });
        expect(texte(brouillon, ignoree)).toBeNull();
    });
    it('une copie non recevable vaut 0 par la règle : elle n\'est pas nommée', () => {
        expect(texte({ evaluations: [...BASE, copie('E4', 'A4', 75, { statutIntegrite: 'plagiat' })] })).toBeNull();
    });
    it('une production du bloc Obligatoires hors du portfolio : nommée à part, « même évaluée »', () => {
        expect(zeros(CAS[4])).toEqual({ pasEvaluees: [], horsDuPortfolio: ['X1'] });
        expect(texte(CAS[4]).message).toBe('Les notes finales sont cochées, et 1 production du bloc Obligatoires ne fait pas partie du portfolio : «\u00a0X1\u00a0». Dans le PDF, cette production comptera pour 0, même évaluée.');
    });
    it('les deux à la fois : deux phrases', () => {
        const cas = { productions: CAS[4].productions, evaluations: [...BASE, copie('E4', 'A4', 75, { verrouillee: false }), copie('E5', 'X1', 80)] };
        expect(texte(cas).message).toBe('Les notes finales sont cochées, et 1 production du bloc Obligatoires n\'est pas encore évaluée : «\u00a0A4\u00a0». Dans le PDF, cette production comptera pour 0. '
            + 'De plus, 1 production du bloc Obligatoires ne fait pas partie du portfolio : «\u00a0X1\u00a0». Dans le PDF, cette production comptera pour 0, même évaluée.');
    });
    it('les deux exports d\'un·e élève passent par l\'accord, et « Annuler » ne produit rien', () => {
        const source = readFileSync(new URL('../../js/travaux-export-pdf.js', import.meta.url), 'utf8');
        expect(source).toContain('return _apresAccord(copie && copie.etudiantDA, () => _exporterPDFAccepte(fichierId, copie));');
        expect(source).toContain('return _apresAccord(da, () => _exporterDossierCompletAccepte(da, productionId));');
        expect(source).toContain('return accepte.then(ok => (ok ? exporter() : undefined));');
        expect(source).toContain('return avertissement ? uiDialogues.confirmerAction(avertissement) : true;');
    });
});

// 29 nov. 2026 (soir) — « EXPORTER POUR LÉA » SUR UN GROUPE : UNE fenêtre, jamais une par élève. Elle nomme les productions
// et compte les étudiant·es, sans lister les personnes. Texte accepté par Grégoire ; les accords sont marqués.
describe('Avant « Exporter pour Léa » sur un groupe · une seule fenêtre, qui compte les étudiant·es', () => {
    // Le harnais du calcul ne porte qu'un·e élève : la mesure par élève est jugée plus haut. Ici, les MOTS : la vraie fonction de
    // texte (`texteDuGroupe`, en bas de fichier), sur une mesure posée élève par élève.
    const vide = { pasEvaluees: [], horsDuPortfolio: [] };

    it('TEXTE ACCEPTÉ · une production, six étudiant·es', () => {
        expect(texteDuGroupe(Array(6).fill({ pasEvaluees: ['A4'], horsDuPortfolio: [] }).concat([vide, vide]))).toEqual({
            titre: 'Notes finales cochées',
            message: 'Les notes finales sont cochées, et la production «\u00a0A4\u00a0» du bloc Obligatoires n\'est pas encore évaluée pour 6 étudiant·es. Dans leur PDF, cette production comptera pour 0.',
            texteConfirmer: 'Exporter quand même', texteAnnuler: 'Annuler'
        });
    });
    it('ACCORD · un·e seul·e étudiant·e du groupe : « pour 1 étudiant·e », « Dans son PDF »', () => {
        expect(texteDuGroupe([{ pasEvaluees: ['A4'], horsDuPortfolio: [] }, vide, vide]).message)
            .toBe('Les notes finales sont cochées, et la production «\u00a0A4\u00a0» du bloc Obligatoires n\'est pas encore évaluée pour 1 étudiant·e. Dans son PDF, cette production comptera pour 0.');
    });
    it('ACCORD · deux productions, chacune avec son compte', () => {
        expect(texteDuGroupe([{ pasEvaluees: ['A3', 'A4'], horsDuPortfolio: [] }, { pasEvaluees: ['A4'], horsDuPortfolio: [] }, vide]).message)
            .toBe('Les notes finales sont cochées, et 2 productions du bloc Obligatoires ne sont pas encore évaluées : «\u00a0A3\u00a0» pour 1 étudiant·e et «\u00a0A4\u00a0» pour 2 étudiant·es. Dans leur PDF, ces productions compteront pour 0.');
    });
    it('ACCORD · une production hors du portfolio (la tournure de D2), seule puis avec une production pas encore évaluée', () => {
        const hors = { pasEvaluees: [], horsDuPortfolio: ['X1'] };
        expect(texteDuGroupe([hors, hors, hors]).message)
            .toBe('Les notes finales sont cochées, et la production «\u00a0X1\u00a0» du bloc Obligatoires ne fait pas partie du portfolio. Dans le PDF de 3 étudiant·es, cette production comptera pour 0, même évaluée.');
        expect(texteDuGroupe([{ pasEvaluees: ['A4'], horsDuPortfolio: ['X1'] }, hors]).message)
            .toBe('Les notes finales sont cochées, et la production «\u00a0A4\u00a0» du bloc Obligatoires n\'est pas encore évaluée pour 1 étudiant·e. Dans son PDF, cette production comptera pour 0. '
                + 'De plus, la production «\u00a0X1\u00a0» du bloc Obligatoires ne fait pas partie du portfolio. Dans le PDF de 2 étudiant·es, cette production comptera pour 0, même évaluée.');
    });
    it('rien à dire pour personne : aucune fenêtre ; aucun nom ni matricule dans le texte', () => {
        expect(texteDuGroupe([vide, vide])).toBeNull();
        expect(texteDuGroupe(Array(3).fill({ pasEvaluees: ['A4'], horsDuPortfolio: [] })).message).not.toMatch(/\d{7}/);
    });
    it('« Exporter pour Léa » demande UNE fois, avant l\'export : un·e étudiant·e, la fenêtre d\'un PDF ; plusieurs, celle du groupe', () => {
        const source = readFileSync(new URL('../../js/travaux-archivage.js', import.meta.url), 'utf8');
        expect(source).toContain('const accepte = _exportLeaAccepte(selectionnerEvaluationsLea(productionId, da, reprisesSeulement));');
        expect(source).toContain('if (accepte === true) return _lancerExportLeaAccepte(productionId, da, reprisesSeulement);');
        expect(source).toContain('return accepte.then(ok => (ok ? _lancerExportLeaAccepte(productionId, da, reprisesSeulement) : undefined));');
        expect(source).toMatch(/avertissement = das\.length === 1\s*\? window\.avertissementAvantLePdf\(window\.obligatoiresCompteesAZeroSansRaison\(das\[0\]\)\)\s*: window\.avertissementAvantLExportDuGroupe\(das\);/);
        expect((source.match(/uiDialogues\.confirmerAction\(avertissement\)/g) || []).length).toBe(1);
    });
});

/** Le texte de la fenêtre du groupe, pour une mesure donnée élève par élève (le DA d'un·e élève est son rang, fictif). */
function texteDuGroupe(parEleve) {
    const actions = readFileSync(new URL('../../js/profil-etudiant-actions.js', import.meta.url), 'utf8');
    const debut = actions.indexOf('function avertissementAvantLExportDuGroupe(das) {');
    const fin = actions.indexOf('\nwindow.avertissementAvantLExportDuGroupe', debut);
    const fabrique = new Function('obligatoiresCompteesAZeroSansRaison', actions.slice(debut, fin) + '\nreturn avertissementAvantLExportDuGroupe;');
    return fabrique((da) => parEleve[Number(da)])(parEleve.map((_, i) => String(i)));
}

