/**
 * #738, LE RESTE (lot A de la 1.293, 23 déc. 2026) — UNE COPIE ÉVALUÉE PUIS REPASSÉE « NON REÇU » NE GARDE PAS SA NOTE
 * DANS LE CALCUL. Décision de Grégoire du 22 déc. 2026 : elle suit ce que la pratique fait d'un travail non remis ;
 * l'évaluation reste gardée et revient si le statut change.
 *
 * L'état se produit à l'écran : une copie évaluée et verrouillée dont on remet le menu de remise à « Non reçu », puis
 * qu'on enregistre, garde ses critères et sa note (banc `non-recu-evaluee-738.spec.js`). Avant le lot, sa note comptait
 * telle quelle en cumulative (règle « zero ») et au pool de l'hybride ; les spécifications la disaient déjà non
 * satisfaisante, et une cumulative « ecarter » l'écartait déjà (14 déc.).
 *
 * Ce que chaque famille fait d'un travail non remis ordinaire, et donc de cette copie :
 *   cumulative « zero » : 0 ; cumulative « ecarter » : hors du calcul ; hybride : la copie manque (au pool, au minimum,
 *   à une obligatoire des notes finales, à la terminale) ; spécifications : aucune copie ; par standards et
 *   dénotation : sans objet (la note ne lit pas les évaluations).
 *
 * LES CONSTANTES « AVANT » viennent du calcul d'avant le lot (branche `lot/1.288-a-solo-rai-eteints-2026-12-23`,
 * 7db7dea), joué une fois le 23 déc. sur ces mêmes jeux d'essai ; elles ne sont pas recalculées. Le fichier de mesure à
 * coller à la console (`scripts/mesure-738-evaluees-puis-non-recu.js`), joué ce jour-là sur ce calcul d'avant,
 * a rendu pour chaque cas le « après » que ce banc exige du calcul d'après : c'est ce qui lui permet de dire, sur la
 * version en ligne, les notes qui bougeraient.
 *
 *   cd tests && npx vitest run unit/non-recu-evaluee-738-2026-12-23.test.js
 */
import { describe, it, expect } from 'vitest';
import { DA, banc, chemins, recitDe, jouerLaMesure, marquer, retirer, ev,
    PRODUCTIONS_SOM, COPIES_SOM, pratiqueSOM, PRODUCTIONS_SPE, COPIES_SPE, PRATIQUE_SPE,
    productionsSTD, COPIES_STD, pratiqueSTD, CATEGORIES } from './_helpers/banc-non-recu-evaluee-738.js';

const examenA100 = (copies) => copies.map(e => (e.etudiantDA === DA.ALICE && e.productionId === 'P2' ? { ...e, noteFinale: 100 } : e));

/** Les cas : la copie d'Alice (ou de Boréal) marquée, la note AVANT (constante du 23 déc.) et la note APRÈS exigée. */
const CAS = [
    { nom: 'cumulative, sans règle écrite (« zero ») : (0 × 40 + 90 × 60) / 100', pratique: pratiqueSOM(null), productions: PRODUCTIONS_SOM, copies: COPIES_SOM, da: DA.ALICE, prod: 'P1', avant: 89, apres: 54 },
    { nom: 'cumulative « ecarter » : déjà hors du calcul, rien ne bouge', pratique: pratiqueSOM('ecarter'), productions: PRODUCTIONS_SOM, copies: COPIES_SOM, da: DA.ALICE, prod: 'P1', avant: 90, apres: 90, remise: 89 },
    { nom: 'cumulative « zero » avec verrou sur la Dissertation : (0 × 40 + 100 × 60) / 100 = 60, plafonnée à 55', pratique: pratiqueSOM(null, true), productions: PRODUCTIONS_SOM, copies: examenA100(COPIES_SOM), da: DA.ALICE, prod: 'P1', avant: 95, apres: 55 },
    { nom: 'hybride, un artefact du pool : les trois meilleures restantes (88, 80, 75) × 60 % + 82 × 40 %', pratique: pratiqueSTD(), productions: productionsSTD(), copies: COPIES_STD, da: DA.ALICE, prod: 'A4', avant: 84.8, apres: 81.4 },
    { nom: 'hybride, la terminale, notes provisoires : le pool seul, (92 + 88 + 80) / 3', pratique: pratiqueSTD(), productions: productionsSTD(), copies: COPIES_STD, da: DA.ALICE, prod: 'T1', avant: 84.8, apres: 86.7 },
    { nom: 'hybride, la terminale, notes finales : elle manque, 0 × 40 %', pratique: pratiqueSTD({ notesFinales: true }), productions: productionsSTD(), copies: COPIES_STD, da: DA.ALICE, prod: 'T1', avant: 84.8, apres: 52 },
    { nom: 'hybride à deux blocs, une obligatoire, notes finales : elle compte 0 comme une non remise', pratique: pratiqueSTD({ hybride: true, notesFinales: true }), productions: productionsSTD(CATEGORIES), copies: COPIES_STD, da: DA.ALICE, prod: 'A5', avant: 84.2, apres: 76.3 },
    { nom: 'spécifications : elle était déjà non satisfaisante, le forfait ne bouge pas', pratique: PRATIQUE_SPE, productions: PRODUCTIONS_SPE, copies: COPIES_SPE, da: DA.ALICE, prod: 'D2', avant: 60, apres: 60, remise: 100 },
    { nom: 'spécifications, la seule copie de l\'élève : plus de note (avant : le palier d\'échec, 50)', pratique: PRATIQUE_SPE, productions: PRODUCTIONS_SPE, copies: COPIES_SPE, da: DA.BOREAL, prod: 'D1', avant: 50, apres: null }
];

describe('#738, le reste · la note du cours, famille par famille, sur tous les chemins', () => {
    for (const cas of CAS) {
        it(cas.nom + ' : ' + cas.avant + ' → ' + cas.apres, () => {
            const b = banc({ pratique: cas.pratique, productions: cas.productions, evaluations: marquer(cas.copies, cas.da, cas.prod) });
            const c = chemins(b, cas.da);
            expect(c.comparateur).toBe(cas.apres);
            if (cas.apres === null) { expect(c.constructible).toBe(false); return; }
            expect(c.P).toBe(cas.apres);
            if (c.profil !== null) expect(Math.round(c.profil * 10) / 10).toBe(cas.apres);
        });
    }

    // L'instance de la famille (`PratiquePANStandards.calculerPerformance`) a son propre lecteur du pool et de la
    // terminale (`_copiesDuPool`, `_noteTerminaleRetenue`) : les chemins ci-dessus passent par le calcul du profil.
    it('hybride : l\'instance de la famille rend la même note que le profil, pour un artefact comme pour la terminale', () => {
        for (const [prod, attendu] of [['A4', 81.4], ['T1', 86.7]]) {
            const b = banc({ pratique: pratiqueSTD(), productions: productionsSTD(), evaluations: marquer(COPIES_STD, DA.ALICE, prod) });
            const p = b.win.obtenirPratiqueParId('standards').calculerPerformance(DA.ALICE);
            expect(Math.round(p * 1000) / 10, prod).toBe(attendu);
        }
    });

    it('le témoin Boréal, qui a tout remis, ne bouge dans aucune famille', () => {
        const attendus = [[pratiqueSOM(null), PRODUCTIONS_SOM, COPIES_SOM, 'P1', 67.4], [pratiqueSTD(), productionsSTD(), COPIES_STD, 'A4', 78.6]];
        for (const [pratique, productions, copies, prod, note] of attendus) {
            const b = banc({ pratique, productions, evaluations: marquer(copies, DA.ALICE, prod) });
            expect(chemins(b, DA.BOREAL).P).toBe(note);
        }
    });
});

describe('#738, le reste · le MÊME sort qu\'un travail non remis ordinaire', () => {
    it('hybride et spécifications : exactement la note de la production sans copie, sur les quatre chemins', () => {
        for (const cas of CAS.filter(c => c.pratique.type !== 'sommative')) {
            const marquee = banc({ pratique: cas.pratique, productions: cas.productions, evaluations: marquer(cas.copies, cas.da, cas.prod) });
            const sansCopie = banc({ pratique: cas.pratique, productions: cas.productions, evaluations: retirer(cas.copies, cas.da, cas.prod) });
            expect(chemins(marquee, cas.da), cas.nom).toEqual(chemins(sansCopie, cas.da));
        }
    });

    it('cumulative « zero » : exactement la note d\'un non-remis inscrit à 0 ; « ecarter » : celle de la production sans copie', () => {
        const zero = banc({ pratique: pratiqueSOM(null), productions: PRODUCTIONS_SOM, evaluations: marquer(COPIES_SOM, DA.ALICE, 'P1') });
        const inscritAZero = banc({ pratique: pratiqueSOM(null), productions: PRODUCTIONS_SOM, evaluations: marquer(COPIES_SOM, DA.ALICE, 'P1', { statutRemise: 'non-remis', noteFinale: 0 }) });
        expect(chemins(zero, DA.ALICE)).toEqual(chemins(inscritAZero, DA.ALICE));
        const ecartee = banc({ pratique: pratiqueSOM('ecarter'), productions: PRODUCTIONS_SOM, evaluations: marquer(COPIES_SOM, DA.ALICE, 'P1') });
        const sansCopie = banc({ pratique: pratiqueSOM('ecarter'), productions: PRODUCTIONS_SOM, evaluations: retirer(COPIES_SOM, DA.ALICE, 'P1') });
        expect(chemins(ecartee, DA.ALICE)).toEqual(chemins(sansCopie, DA.ALICE));
    });

    it('l\'ancienne valeur « non-remis » du menu se lit comme « non-recu »', () => {
        const b = banc({ pratique: pratiqueSTD(), productions: productionsSTD(), evaluations: marquer(COPIES_STD, DA.ALICE, 'A4', { statutRemise: 'non-remis' }) });
        expect(chemins(b, DA.ALICE).P).toBe(81.4);
    });
});

describe('#738, le reste · l\'évaluation reste gardée, et tout revient si le statut change', () => {
    it('rien n\'est écrit dans les évaluations : la copie garde sa note et ses champs', () => {
        const copies = marquer(COPIES_STD, DA.ALICE, 'A4');
        const b = banc({ pratique: pratiqueSTD(), productions: productionsSTD(), evaluations: copies });
        chemins(b, DA.ALICE);
        expect(b.store.test_evaluationsSauvegardees).toEqual(copies);
        expect(b.journal.filter(j => /evaluationsSauvegardees/.test(String(j.k)))).toEqual([]);
    });

    it('le statut remis à « Évalué » : la note de la copie remise revient, dans chaque famille', () => {
        // C'est la note d'AVANT le lot là où la copie comptait telle quelle. Deux familles la traitaient déjà en non
        // remise : la cumulative « ecarter » (remise, elle compte de nouveau : 87,5 × 40 + 90 × 60 = 89) et les
        // spécifications (remise, elle redevient satisfaisante : le forfait du haut).
        for (const cas of CAS) {
            const b = banc({ pratique: cas.pratique, productions: cas.productions, evaluations: cas.copies });
            expect(chemins(b, cas.da).comparateur, cas.nom).toBe(cas.remise ?? cas.avant);
        }
    });

    it('une copie « Non reçu » enregistrée sans critère (portée 0) reste hors de la note, comme avant', () => {
        const b = banc({ pratique: pratiqueSOM(null), productions: PRODUCTIONS_SOM, evaluations: marquer(COPIES_SOM, DA.ALICE, 'P1', { statutRemise: 'non-recu', noteFinale: 0, ponderationCouverte: 0 }) });
        expect(chemins(b, DA.ALICE).P).toBe(90);
    });

    it('une copie non recevable ET « Non reçu » : la règle de la copie non recevable décide d\'abord (cumulative : 0)', () => {
        const b = banc({ pratique: pratiqueSOM('ecarter'), productions: PRODUCTIONS_SOM, evaluations: marquer(COPIES_SOM, DA.ALICE, 'P1', { statutRemise: 'non-recu', statutIntegrite: 'plagiat' }) });
        // « ecarter » le non-remis l'écarte, quel que soit son statut d'intégrité : hors du calcul (comme le 14 déc.).
        expect(chemins(b, DA.ALICE).P).toBe(90);
    });
});

describe('#738, le reste · le récit nomme la copie, sans la note de l\'évaluation gardée', () => {
    const ligne = (recit, label) => recit.resultats.find(r => r.label === label);

    it('cumulative « zero » : comptée, à 0, sans niveau, « non remise · comptée 0 »', () => {
        const b = banc({ pratique: pratiqueSOM(null), productions: PRODUCTIONS_SOM, evaluations: marquer(COPIES_SOM, DA.ALICE, 'P1') });
        const l = ligne(recitDe(b, DA.ALICE), 'Dissertation');
        expect(l).toMatchObject({ sort: 'compte', note: 0, niveau: null });
        expect(l.detail).toMatch(/^non remise · comptée 0 · poids 40/);
    });

    it('cumulative « zero », un non-remis déjà inscrit à 0 : la ligne d\'avant, mot pour mot (banc d\'équivalence du 4 déc.)', () => {
        const b = banc({ pratique: pratiqueSOM(null), productions: PRODUCTIONS_SOM, evaluations: marquer(COPIES_SOM, DA.ALICE, 'P1', { statutRemise: 'non-remis', noteFinale: 0 }) });
        expect(ligne(recitDe(b, DA.ALICE), 'Dissertation').detail).toMatch(/^comptée une fois · poids 40/);
    });

    it('hybride : « non remise · hors du calcul », sans note ni niveau, pour un artefact comme pour la terminale', () => {
        for (const [prod, label] of [['A4', 'Artefact 4'], ['T1', 'Analyse finale']]) {
            const b = banc({ pratique: pratiqueSTD(), productions: productionsSTD(), evaluations: marquer(COPIES_STD, DA.ALICE, prod) });
            const l = ligne(recitDe(b, DA.ALICE), label);
            expect(l, label).toMatchObject({ sort: 'ecarte', note: null, niveau: null, detail: 'non remise · hors du calcul' });
        }
    });

    it('témoin : une copie remise n\'a pas cette ligne', () => {
        const b = banc({ pratique: pratiqueSTD(), productions: productionsSTD(), evaluations: COPIES_STD });
        expect(recitDe(b, DA.ALICE).resultats.filter(r => r.detail === 'non remise · hors du calcul')).toEqual([]);
    });
});

describe('#738, le reste · les deux fonctions du registre', () => {
    const b = banc({ pratique: pratiqueSOM(null), productions: PRODUCTIONS_SOM, evaluations: COPIES_SOM });
    const nonRecu = { statutRemise: 'non-recu', noteFinale: 87.5 };

    it('`copieNonRemiseHorsDuCalcul` : hors du calcul partout, sauf dans une cumulative « zero »', () => {
        expect(b.win.copieNonRemiseHorsDuCalcul(nonRecu, null)).toBe(true);
        expect(b.win.copieNonRemiseHorsDuCalcul(nonRecu, 'ecarter')).toBe(true);
        expect(b.win.copieNonRemiseHorsDuCalcul(nonRecu, 'zero')).toBe(false);
        expect(b.win.copieNonRemiseHorsDuCalcul({ statutRemise: 'non-remis', noteFinale: 50 }, null)).toBe(true);
        expect(b.win.copieNonRemiseHorsDuCalcul({ statutRemise: 'evalue', noteFinale: 50 }, null)).toBe(false);
        expect(b.win.copieNonRemiseHorsDuCalcul(null, null)).toBe(false);
    });

    it('`noteRetenueParLeCalcul` : 0 seulement quand la cumulative nomme « zero » ; sans troisième argument, la note d\'avant', () => {
        expect(b.win.noteRetenueParLeCalcul(nonRecu, 'zero', 'zero')).toBe(0);
        expect(b.win.noteRetenueParLeCalcul(nonRecu, 'zero')).toBe(87.5);
        expect(b.win.noteRetenueParLeCalcul(nonRecu, 'zero', 'ecarter')).toBe(87.5);
        expect(b.win.noteRetenueParLeCalcul({ statutRemise: 'evalue', noteFinale: 70 }, 'zero', 'zero')).toBe(70);
    });
});

describe('#738 · le fichier de mesure à coller à la console', () => {
    it('sur le calcul d\'après le lot, « avant » et « après » sont la même note : sa transformation EST la règle du lot', () => {
        for (const cas of CAS) {
            const b = banc({ pratique: cas.pratique, productions: cas.productions, evaluations: marquer(cas.copies, cas.da, cas.prod) });
            const m = jouerLaMesure(b);
            expect(m.copies.map(c => c.da), cas.nom).toEqual([cas.da]);
            expect(m.eleves[0], cas.nom).toMatchObject({ da: cas.da, avant: cas.apres, apres: cas.apres, bouge: false });
        }
    });

    it('il nomme la copie par sa production et sa note, l\'élève par son DA seulement', () => {
        const b = banc({ pratique: pratiqueSTD(), productions: productionsSTD(), evaluations: marquer(COPIES_STD, DA.ALICE, 'A4') });
        const m = jouerLaMesure(b);
        expect(m.copies).toEqual([{ da: DA.ALICE, production: 'Artefact 4', note: 92, statut: 'non-recu', verrouillee: true, reprise: false }]);
        expect(JSON.stringify(m)).not.toMatch(/Alice|Assidu/);
        expect(m.famille).toBe('standards');
    });

    it('sans copie évaluée puis « Non reçu » : une liste vide ; un non-remis sans critère (portée 0) n\'y est pas', () => {
        const b = banc({ pratique: pratiqueSOM(null), productions: PRODUCTIONS_SOM, evaluations: marquer(COPIES_SOM, DA.ALICE, 'P1', { statutRemise: 'non-recu', noteFinale: 0, ponderationCouverte: 0 }) });
        expect(jouerLaMesure(b)).toMatchObject({ copies: [], eleves: [], bougent: 0 });
    });

    it('il n\'écrit rien, et refuse A2025 et H2026 (décision du 1er sept. 2026)', () => {
        const copies = marquer(COPIES_SOM, DA.ALICE, 'P1');
        const b = banc({ pratique: pratiqueSOM(null), productions: PRODUCTIONS_SOM, evaluations: copies });
        const avant = b.journal.length;
        jouerLaMesure(b);
        expect(b.journal.length).toBe(avant);
        expect(b.store.test_evaluationsSauvegardees).toEqual(copies);
        for (const t of ['a2025', 'H2026']) {
            const m = jouerLaMesure(b, t);
            expect(m.refus, t).toMatch(/n'est pas rouvert/);
            expect(m.copies).toBeUndefined();
        }
    });

    it('la copie d\'après : 0 en cumulative « zero », telle quelle en « ecarter », absente ailleurs avec l\'originale qu\'elle remplaçait', () => {
        const b = banc({ pratique: pratiqueSOM(null), productions: PRODUCTIONS_SOM, evaluations: COPIES_SOM });
        jouerLaMesure(b);
        const { copiesApres } = b.win.__mesure738Outils;
        const originale = ev(DA.ALICE, 'A1', 60, { id: 'O', remplaceeParId: 'R' });
        const reprise = ev(DA.ALICE, 'A1', 85, { id: 'R', repriseDeId: 'O', statutRemise: 'non-recu' });
        const autre = ev(DA.ALICE, 'A2', 70, { id: 'X' });
        const toutes = [originale, reprise, autre];
        expect(copiesApres(toutes, [reprise], 'sommative', 'zero').map(e => [e.id, e.noteFinale])).toEqual([['O', 60], ['R', 0], ['X', 70]]);
        expect(copiesApres(toutes, [reprise], 'sommative', 'ecarter')).toEqual(toutes);
        expect(copiesApres(toutes, [reprise], 'standards', null).map(e => e.id)).toEqual(['X']);
        expect(reprise.noteFinale).toBe(85);   // rien n'est modifié en place
    });
});

/*
 * BREAK-TESTS (23 déc. 2026, source restaurée après chacun) : journal en fin de rapport
 * (`plans de travail/RAPPORT-2026-12-23-resultats-justes-lot-a.md`).
 */
