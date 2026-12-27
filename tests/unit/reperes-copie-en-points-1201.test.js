/**
 * #1201 (1.300, lot B, 24 déc. 2026) — LA GARDE DES REPÈRES LIT LA COPIE, PAS LA FAMILLE DE LA PRATIQUE.
 * `_echelleDeLaPerformance` (js/contexte-qualification.js) décide de quelle échelle viennent les repères de la
 * performance (seuil minimal de réussite, seuil de maîtrise). Avant ce lot, une copie sans échelle désignée était
 * écartée seulement quand la pratique était sommative ou par spécifications. Deux lectures fausses en sortaient :
 *   A. sommative : d'anciennes copies en points (d'avant le 24 sept., #941 S1) portent l'échelle posée d'office,
 *      et lui prenaient ses repères ;
 *   B. standards : une copie en points, sans échelle, recevait la seule échelle de la bibliothèque.
 * Le critère direct : une copie dont la grille est entièrement en points (`grilleEntierementEnPoints`, la règle de
 * l'évaluation) ne dit rien d'une échelle, quelle que soit la pratique.
 *
 * Données fictives ; vrais modules (gabarits-utils.js, contexte-qualification.js, profil-etudiant-calculs.js).
 * Ce banc remplace la mesure « sur les données du pilote » demandée le 30 oct. (supposition SB1).
 *
 *   cd tests && npx vitest run unit/reperes-copie-en-points-1201.test.js
 */
import { describe, it, expect } from 'vitest';
import { monter, storeBase, echelleAReperes, clone } from './_helpers/bac-suivi.js';

const ECHELLE = echelleAReperes({ id: 'E_BANC' });   // I 0-64, D 65-74, M 75-84, E 85-100 ; repères D et M
const G_POINTS = { id: 'G_POINTS', nom: 'Grille en points', criteres: [
    { id: 'c1', nom: 'Contenu', type: 'analytique', ponderation: 60 }, { id: 'c2', nom: 'Langue', type: 'analytique', ponderation: 40 }] };
const G_NIVEAUX = { id: 'G_NIVEAUX', nom: 'Grille à niveaux', criteres: [
    { id: 'c1', nom: 'Structure', type: 'holistique', ponderation: 50 }, { id: 'c2', nom: 'Rigueur', type: 'holistique', ponderation: 50 }] };
const G_MIXTE = { id: 'G_MIXTE', nom: 'Grille mixte', criteres: [
    { id: 'c1', nom: 'Contenu', type: 'analytique', ponderation: 60 }, { id: 'c2', nom: 'Rigueur', type: 'holistique', ponderation: 40 }] };

const C_POINTS = [{ critereId: 'c1', critereNom: 'Contenu', points: 40 }, { critereId: 'c2', critereNom: 'Langue', points: 30 }];
const C_NIVEAUX = [{ critereId: 'c1', critereNom: 'Structure', niveauSelectionne: 'M' }, { critereId: 'c2', critereNom: 'Rigueur', niveauSelectionne: 'D' }];
const C_MIXTE = [{ critereId: 'c1', critereNom: 'Contenu', points: 40 }, { critereId: 'c2', critereNom: 'Rigueur', niveauSelectionne: 'M' }];

function banc({ famille, copies, echelles = [ECHELLE], grilles = [G_POINTS, G_NIVEAUX, G_MIXTE] }) {
    const store = storeBase();
    store.test_echellesTemplates = clone(echelles);
    store.test_grillesTemplates = clone(grilles);
    store.test_evaluationsSauvegardees = copies.map((c, i) => Object.assign(
        { id: 'C' + i, etudiantDA: '2000001', productionId: 'P1', noteFinale: 70, verrouillee: true, coursId: 'GC1', groupe: '01' }, c));
    const avant = clone(store);
    const b = monter(store, {
        modules: ['js/gabarits-utils.js', 'js/contexte-qualification.js', 'js/profil-etudiant-calculs.js'],
        globaux: { designerPratiqueActive: () => ({ etat: 'ok', famille }), obtenirTypePratiqueActive: () => famille }
    });
    const r = b.win.reperesPerformance();
    expect(store, 'la lecture des repères n\'écrit rien').toEqual(avant);
    return { win: b.win, r,
        // Ce que l'écran en tire : l'échelle lue, les deux repères, la borne du filtre « P < … », les zones de 62, 70 et 80 %.
        ecran: { echelle: r.echelle ? r.echelle.id : null, raison: r.raison, suffisance: r.suffisance, maitrise: r.maitrise,
            borneBasse: b.win.borneBassePerformance(r), zones: [62, 70, 80].map((v) => b.win.zonePerformance(v, r)),
            depistage: b.win.bornesDepistage(r) } };
}

const AVEC_REPERES = { echelle: 'E_BANC', raison: null, suffisance: 65, maitrise: 75, borneBasse: 65,
    zones: ['bas', 'signale', 'acquis'], depistage: { bas: 0.65, maitrise: 0.75 } };
const SANS_REPERES = { echelle: null, raison: 'aucune-copie', suffisance: null, maitrise: null, borneBasse: 60,
    zones: ['neutre', 'neutre', 'neutre'], depistage: { bas: 0.6, maitrise: null } };

describe('#1201 — les quatre cas de la consigne', () => {
    it('A. sommative, anciennes copies en points qui portent l\'échelle d\'office : aucun repère (avant ce lot : ceux de l\'échelle)', () => {
        const { ecran } = banc({ famille: 'sommative', copies: [
            { grilleId: 'G_POINTS', echelleId: 'E_BANC', criteres: C_POINTS },
            { grilleId: 'G_POINTS', echelleId: 'E_BANC', criteres: C_POINTS, etudiantDA: '2000002' }] });
        expect(ecran).toEqual(SANS_REPERES);
    });

    it('B. standards, une copie en points sans échelle, une seule échelle à la bibliothèque : aucun repère (avant : ceux de la bibliothèque)', () => {
        const { ecran } = banc({ famille: 'standards', copies: [{ grilleId: 'G_POINTS', criteres: C_POINTS }] });
        expect(ecran).toEqual(SANS_REPERES);
    });

    it('C. ordinaire, sommative en points sans échelle : aucun repère, comme avant', () => {
        const { ecran } = banc({ famille: 'sommative', copies: [{ grilleId: 'G_POINTS', criteres: C_POINTS }] });
        expect(ecran).toEqual(SANS_REPERES);
    });

    it('D. ordinaire, standards à niveaux avec son échelle : les repères de l\'échelle, comme avant', () => {
        const { ecran } = banc({ famille: 'standards', copies: [{ grilleId: 'G_NIVEAUX', echelleId: 'E_BANC', criteres: C_NIVEAUX }] });
        expect(ecran).toEqual(AVEC_REPERES);
    });
});

describe('#1201 — la règle, cas par cas', () => {
    it('la même copie en points se lit pareil dans les quatre familles', () => {
        ['sommative', 'specifications', 'standards', 'denotation'].forEach((famille) => {
            const { ecran } = banc({ famille, copies: [{ grilleId: 'G_POINTS', echelleId: 'E_BANC', criteres: C_POINTS }] });
            expect(ecran, famille).toEqual(SANS_REPERES);
        });
    });

    it('un groupe mêlé : les copies à niveaux apportent leurs repères, les copies en points n\'y changent rien', () => {
        ['sommative', 'standards'].forEach((famille) => {
            const { ecran } = banc({ famille, copies: [
                { grilleId: 'G_NIVEAUX', echelleId: 'E_BANC', criteres: C_NIVEAUX },
                { grilleId: 'G_POINTS', criteres: C_POINTS, etudiantDA: '2000002' }] });
            expect(ecran, famille).toEqual(AVEC_REPERES);
        });
    });

    it('une grille mixte n\'est pas « en points » : sa copie garde son échelle, en sommative aussi', () => {
        const { ecran } = banc({ famille: 'sommative', copies: [{ grilleId: 'G_MIXTE', echelleId: 'E_BANC', criteres: C_MIXTE }] });
        expect(ecran).toEqual(AVEC_REPERES);
    });

    it('grille introuvable (supprimée, ou venue d\'un autre poste) : la copie elle-même dit si elle est en points', () => {
        const enPoints = banc({ famille: 'sommative', copies: [{ grilleId: 'G_PARTIE', echelleId: 'E_BANC', criteres: C_POINTS }] });
        expect(enPoints.ecran).toEqual(SANS_REPERES);
        const aNiveaux = banc({ famille: 'sommative', copies: [{ grilleId: 'G_PARTIE', echelleId: 'E_BANC', criteres: C_NIVEAUX }] });
        expect(aNiveaux.ecran).toEqual(AVEC_REPERES);
    });

    it('une copie sans grille ni critère (tableau de notation) : seule une échelle désignée parle', () => {
        const note = { grilleId: null, criteres: [], sansGrille: true };
        expect(banc({ famille: 'sommative', copies: [note] }).ecran).toEqual(SANS_REPERES);
        expect(banc({ famille: 'standards', copies: [note] }).ecran).toEqual(SANS_REPERES);
        expect(banc({ famille: 'standards', copies: [Object.assign({ echelleId: 'E_BANC', niveauFinal: 'M' }, note, { echelleId: 'E_BANC' })] }).ecran).toEqual(AVEC_REPERES);
    });

    it('une copie à niveaux restée sans échelle désignée se lit dans la seule échelle de la bibliothèque, quelle que soit la pratique', () => {
        // Standards : la lecture de toujours. Sommative : avant ce lot, la famille l'écartait.
        ['standards', 'sommative'].forEach((famille) => {
            expect(banc({ famille, copies: [{ grilleId: 'G_NIVEAUX', criteres: C_NIVEAUX }] }).ecran, famille).toEqual(AVEC_REPERES);
        });
        // Deux échelles à la bibliothèque : on ne devine pas laquelle (`obtenirEchelleResolue`).
        const deux = [ECHELLE, echelleAReperes({ id: 'E_AUTRE', plages: [['I', 0, 49], ['D', 50, 71], ['M', 72, 89], ['E', 90, 100]] })];
        expect(banc({ famille: 'standards', copies: [{ grilleId: 'G_NIVEAUX', criteres: C_NIVEAUX }], echelles: deux }).ecran).toEqual(SANS_REPERES);
    });
});
