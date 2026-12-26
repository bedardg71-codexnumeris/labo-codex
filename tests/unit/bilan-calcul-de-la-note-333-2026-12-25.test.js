/**
 * #333, SUITE (25 déc. 2026) — LE CALCUL DE LA NOTE AU BILAN D'UNE PAGE.
 *
 * Grégoire, 25 déc. 2026 : « La phrase est là, mais pas le calcul lui-même. » (14 h 32), « Oui pour la note de chaque
 * production » (14 h 33), « Ça convient » sur le modèle : un tableau sous la phrase, une ligne par bloc (note, poids,
 * points), la note de chaque production comptée dessous, la note finale au bas. Cumulative : une ligne par production,
 * avec son poids et ses points. Non remise comptée pour 0 : elle paraît, « non remise ». Écartées de la sélection :
 * absentes. Par standards, spécifications : la phrase seule. Cela remplace « sans détail par production » (15 oct.).
 *
 * Ce banc joue le modèle, puis les neuf cas que le modèle ne montre pas (consigne du 25 déc.), sur les modules RÉELS du
 * calcul (bac du banc #738). La règle qui les tient tous : LE TABLEAU NE PARAÎT QUE SI SON ADDITION REDONNE LA NOTE DU
 * CALCUL, et les poids affichés sont ceux que le calcul a réellement employés.
 *
 *   cd tests && npx vitest run unit/bilan-calcul-de-la-note-333-2026-12-25.test.js
 */
import { describe, it, expect } from 'vitest';
import { monter, pdfDe, morceauxDuPDF, texteDuPDF } from './_helpers/bac-bilan-333.js';
import { DA, ev, marquer, retirer, NON_RECU, PRODUCTIONS_SOM, COPIES_SOM, pratiqueSOM, PRODUCTIONS_SPE, COPIES_SPE, PRATIQUE_SPE,
    productionsSTD, COPIES_STD, pratiqueSTD, CATEGORIES } from './_helpers/banc-non-recu-evaluee-738.js';

const ALICE = { da: DA.ALICE, nom: 'Assidue', prenom: 'Alice', groupe: '01' };
const BOREAL = { da: DA.BOREAL, nom: 'Boréal', prenom: 'Bruno', groupe: '01' };

/** Le bilan d'un·e élève dans un jeu ; `m` pour relire le calcul. */
function bilanDe(jeu, eleve = ALICE, plus) {
    const m = monter(jeu);
    return { m, bilan: m.B.construire(eleve, m.ctx(plus), m.simuler) };
}
/** Les lignes en clair : `[genre, libellé, note, poids, points]`, les nombres au centième (null : case vide). */
const c = (n) => (n === null ? null : Math.round(n * 100 + 1e-6) / 100);   // 16,275 se lit 16,28 malgré le binaire
const lignesDe = (bilan) => bilan.calcul.lignes.map(l => [l.genre, l.libelle, c(l.note), c(l.poids), c(l.points)]);
const blocsDe = (bilan) => lignesDe(bilan).filter(l => l[0] !== 'production');
const sansTerminale = (productions) => productions.filter(p => p.id !== 'T1');
const avecConfig = (pratique, change) => { change(pratique.configuration); return pratique; };
const deuxBlocs = (options) => pratiqueSTD(Object.assign({ hybride: true, notesFinales: true }, options));

/**
 * LA RÈGLE DE TOUS LES CAS : les points des lignes comptées (les blocs, le plafond, la terminale ; les productions
 * d'une cumulative) s'additionnent à la note du calcul, et la dernière ligne est la note affichée, sous son titre.
 */
function attendreAdditionJuste(m, bilan, eleve = ALICE) {
    const lignes = bilan.calcul.lignes;
    const total = lignes[lignes.length - 1];
    expect(total).toEqual({ genre: 'total', libelle: bilan.titreNote, note: null, poids: null, points: bilan.note });
    const cumulative = lignes.every(l => l.genre !== 'bloc');
    const comptees = lignes.filter(l => l.genre === (cumulative ? 'production' : 'bloc') && l.points !== null);
    const somme = comptees.reduce((s, l) => s + l.points, 0);
    expect(Math.abs(somme - bilan.note)).toBeLessThanOrEqual(0.05 + 1e-9);
    const sim = m.simuler(eleve.da, m.ctx().pratiqueId);
    if (sim.details) expect(somme).toBeCloseTo(sim.details.noteFinale, 6);
    // Les poids des lignes comptées font 100 % : aucun poids affiché n'est celui d'un réglage que le calcul n'a pas employé.
    expect(comptees.reduce((s, l) => s + l.poids, 0)).toBeCloseTo(100, 6);
}

describe('#333 · le modèle approuvé le 25 déc. : un tableau par bloc, la note de chaque production comptée', () => {
    it('hybride à deux blocs, sans terminale : 65 % et 35 %, les retenues de la plus haute à la plus basse, la note au bas', () => {
        const { m, bilan } = bilanDe({ pratique: deuxBlocs(), productions: sansTerminale(productionsSTD(CATEGORIES)), evaluations: COPIES_STD });
        expect(bilan.construction).toBe('Ta note combine tes productions retenues et tes productions obligatoires.');   // la phrase reste
        expect(lignesDe(bilan)).toEqual([
            ['bloc', 'Tes productions retenues', 90, 65, 58.5],
            ['production', 'Artefact 4', 92, null, null],
            ['production', 'Artefact 3', 88, null, null],
            ['bloc', 'Tes productions obligatoires', 77.5, 35, 27.13],
            ['production', 'Artefact 5', 75, null, null],
            ['production', 'Artefact 6', 80, null, null],
            ['total', 'Ta note finale', null, null, 85.6]
        ]);
        attendreAdditionJuste(m, bilan);
        expect(bilan.calcul.notes).toEqual([]);
    });

    it('les productions écartées de la sélection sont absentes (Alice : Artefact 1 et Artefact 2, 60 et 70)', () => {
        const { bilan } = bilanDe({ pratique: deuxBlocs(), productions: productionsSTD(CATEGORIES), evaluations: COPIES_STD });
        const libelles = bilan.calcul.lignes.map(l => l.libelle);
        expect(libelles).not.toContain('Artefact 1');
        expect(libelles).not.toContain('Artefact 2');
    });

    it('cumulative : une ligne par production, avec son poids et ses points', () => {
        const { m, bilan } = bilanDe({ pratique: pratiqueSOM(null), productions: PRODUCTIONS_SOM, evaluations: COPIES_SOM });
        expect(lignesDe(bilan)).toEqual([
            ['production', 'Dissertation', 87.5, 40, 35],
            ['production', 'Examen', 90, 60, 54],
            ['total', 'Ta note du cours à ce jour', null, null, 89]
        ]);
        attendreAdditionJuste(m, bilan);
    });

    it('une production non remise comptée pour 0 paraît, « non remise », 0 % : obligatoire de l\'Hybride, et cumulative', () => {
        const hyb = bilanDe({ pratique: deuxBlocs(), productions: productionsSTD(CATEGORIES), evaluations: retirer(COPIES_STD, DA.ALICE, 'A6') });
        expect(lignesDe(hyb.bilan).filter(l => l[1].startsWith('Artefact 6'))).toEqual([['production', 'Artefact 6 (non remise)', 0, null, null]]);
        expect(blocsDe(hyb.bilan)[1]).toEqual(['bloc', 'Tes productions obligatoires', 37.5, 21, 7.88]);
        attendreAdditionJuste(hyb.m, hyb.bilan);
        const som = bilanDe({ pratique: pratiqueSOM('zero'), productions: PRODUCTIONS_SOM, evaluations: marquer(COPIES_SOM, DA.ALICE, 'P1', NON_RECU) });
        expect(lignesDe(som.bilan)[0]).toEqual(['production', 'Dissertation (non remise)', 0, 40, 0]);
        attendreAdditionJuste(som.m, som.bilan);
    });
});

describe('#333 · les neuf cas que le modèle ne montre pas (consigne du 25 déc.)', () => {
    it('cas 1 · des points arrondis dont la somme n\'est pas la note : la phrase de l\'arrondi le dit, et seulement alors', () => {
        // 61 × 25 % = 15,25 → 15,3 ; 63 × 25 % = 15,75 → 15,8 ; 70 × 50 % = 35,0 : 66,1 affichés pour une note de 66.
        const productions = [['P1', 25], ['P2', 25], ['P3', 50]].map(([id, ponderation]) => ({ id, titre: 'Travail ' + id, type: 'travail', ponderation, dateEcheance: '2026-02-01', coursId: 'GC1' }));
        const { m, bilan } = bilanDe({ pratique: pratiqueSOM(null), productions, evaluations: [ev(DA.ALICE, 'P1', 61), ev(DA.ALICE, 'P2', 63), ev(DA.ALICE, 'P3', 70)] });
        expect(bilan.note).toBe(66);
        expect(bilan.calcul.notes).toEqual([m.B.MOTS.arrondi]);
        attendreAdditionJuste(m, bilan);
        expect(texteDuPDF(pdfDe(m, ALICE))).toContain('Les points sont arrondis au dixième');
        // Contre-cas : quand la somme affichée est la note, aucune phrase.
        expect(bilanDe({ pratique: pratiqueSOM(null), productions: PRODUCTIONS_SOM, evaluations: COPIES_SOM }).bilan.calcul.notes).toEqual([]);
    });

    it('cas 1 · une addition qui ne redonne pas la note du calcul : pas de tableau, la phrase seule', () => {
        const m = monter({ pratique: deuxBlocs(), productions: productionsSTD(CATEGORIES), evaluations: COPIES_STD });
        const fausse = (da, id) => { const r = m.simuler(da, id); r.details.portfolio.blocs.selection.moyenne += 3; return r; };
        const bilan = m.B.construire(ALICE, m.ctx(), fausse);
        expect(bilan.calcul).toBeNull();
        expect(bilan.construction).toBe('Ta note combine tes productions retenues, tes productions obligatoires et ta production terminale.');
    });

    it('cas 2 · un seul des deux blocs a des copies : ce bloc porte tout le poids, l\'autre ne paraît pas', () => {
        // Notes provisoires : les obligatoires non remises sont ignorées ; le calcul donne tout au bloc Sélection.
        const evaluations = retirer(retirer(COPIES_STD, DA.ALICE, 'A5'), DA.ALICE, 'A6');
        const { m, bilan } = bilanDe({ pratique: deuxBlocs({ notesFinales: false }), productions: sansTerminale(productionsSTD(CATEGORIES)), evaluations });
        expect(blocsDe(bilan)).toEqual([['bloc', 'Tes productions retenues', 90, 100, 90], ['total', 'Ta note provisoire', null, null, 90]]);
        attendreAdditionJuste(m, bilan);
    });

    it('cas 3 · la terminale à côté des deux blocs : les poids des blocs ramenés au poids du pool (65 et 35 % de 60 %)', () => {
        const { m, bilan } = bilanDe({ pratique: deuxBlocs(), productions: productionsSTD(CATEGORIES), evaluations: COPIES_STD });
        expect(blocsDe(bilan)).toEqual([
            ['bloc', 'Tes productions retenues', 90, 39, 35.1],
            ['bloc', 'Tes productions obligatoires', 77.5, 21, 16.28],
            ['bloc', 'Ta production terminale', 82, 40, 32.8],
            ['total', 'Ta note finale', null, null, 84.2]
        ]);
        attendreAdditionJuste(m, bilan);
    });

    it('cas 3 · une terminale pas encore comptée : les blocs portent toute la note, et une phrase le dit', () => {
        const { m, bilan } = bilanDe({ pratique: deuxBlocs({ notesFinales: false }), productions: productionsSTD(CATEGORIES), evaluations: retirer(COPIES_STD, DA.ALICE, 'T1') });
        expect(blocsDe(bilan).map(l => [l[1], l[3]])).toEqual([['Tes productions retenues', 65], ['Tes productions obligatoires', 35], ['Ta note provisoire', null]]);
        expect(bilan.calcul.notes).toEqual([m.B.MOTS.terminaleAVenir]);
        attendreAdditionJuste(m, bilan);
    });

    it('cas 4 · la note plafonnée faute du minimum de productions : la ligne du plafond porte les points, les blocs n\'en ont plus', () => {
        const plafonnee = (plafond) => avecConfig(pratiqueSTD({ minimumCompletion: 7 }), (cfg) => { cfg.portfolio.reglesConformite = { actif: true, plafonds: [plafond] }; });
        const { m, bilan } = bilanDe({ pratique: plafonnee({ deficit: 1, seuilMax: 70, niveauCode: 'D' }), productions: productionsSTD(), evaluations: COPIES_STD });
        expect(blocsDe(bilan)).toEqual([
            ['bloc', 'Ton portfolio', 86.67, 60, null],
            ['bloc', 'Note plafonnée : il te manque 1 production', 70, 60, 42],
            ['bloc', 'Ta production terminale', 82, 40, 32.8],
            ['total', 'Ta note provisoire', null, null, 74.8]
        ]);
        attendreAdditionJuste(m, bilan);
        // L'échec automatique : le pool vaut 0, et la ligne dit pourquoi.
        const echec = bilanDe({ pratique: plafonnee({ deficit: 1, echec: true }), productions: productionsSTD(), evaluations: COPIES_STD });
        expect(blocsDe(echec.bilan)[1]).toEqual(['bloc', 'Minimum de productions non atteint : il te manque 1 production', 0, 60, 0]);
        attendreAdditionJuste(echec.m, echec.bilan);
        expect(m.B.MOTS.plafond(2, false)).toBe('Note plafonnée : il te manque 2 productions');
    });

    it('cas 5 · un bloc à parts inégales (obligatoires « selon la pondération », sélection en points) : chaque production porte son poids et ses points', () => {
        const prod = (id, titre, ponderation, categorie) => ({ id, titre, type: 'travail', ponderation, categorie, dateEcheance: '2026-02-01', coursId: 'GC1' });
        const productions = [prod('S1', 'Analyse 1', 10, 'selection'), prod('S2', 'Analyse 2', 40, 'selection'), prod('S3', 'Analyse 3', 20, 'selection'),
            prod('O1', 'Dissertation', 10, 'obligatoire'), prod('O2', 'Examen', 30, 'obligatoire')];
        const evaluations = [ev(DA.ALICE, 'S1', 100), ev(DA.ALICE, 'S2', 60), ev(DA.ALICE, 'S3', 50), ev(DA.ALICE, 'O1', 50), ev(DA.ALICE, 'O2', 90)];
        const pratique = avecConfig(deuxBlocs(), (cfg) => { cfg.inscription = 'points'; cfg.categories.obligatoires.repartition = 'ponderation'; });
        const { m, bilan } = bilanDe({ pratique, productions, evaluations });
        expect(lignesDe(bilan)).toEqual([
            ['bloc', 'Tes productions retenues', 68, 65, 44.2],          // (100 × 10 + 60 × 40) ÷ 50
            ['production', 'Analyse 1', 100, 13, 13],                     // 10 points sur 50, de 65 %
            ['production', 'Analyse 2', 60, 52, 31.2],
            ['bloc', 'Tes productions obligatoires', 80, 35, 28],         // (50 × 10 + 90 × 30) ÷ 40
            ['production', 'Dissertation', 50, 8.75, 4.38],
            ['production', 'Examen', 90, 26.25, 23.63],
            ['total', 'Ta note finale', null, null, 72.2]
        ]);
        attendreAdditionJuste(m, bilan);
        // Dans chaque bloc, les points des productions font ceux du bloc.
        const points = (debut, fin) => bilan.calcul.lignes.slice(debut, fin).reduce((s, l) => s + l.points, 0);
        expect(points(1, 3)).toBeCloseTo(44.2, 6);
        expect(points(4, 6)).toBeCloseTo(28, 6);
    });

    it('cas 6 · l\'Hybride à un seul bloc : avec terminale (60 et 40 %), sans terminale (100 %), et quand tout compte', () => {
        const avec = bilanDe({ pratique: pratiqueSTD(), productions: productionsSTD(), evaluations: COPIES_STD });
        expect(blocsDe(avec.bilan)).toEqual([['bloc', 'Ton portfolio', 86.67, 60, 52], ['bloc', 'Ta production terminale', 82, 40, 32.8], ['total', 'Ta note provisoire', null, null, 84.8]]);
        expect(lignesDe(avec.bilan).filter(l => l[0] === 'production').map(l => l[1])).toEqual(['Artefact 4', 'Artefact 3', 'Artefact 6']);
        attendreAdditionJuste(avec.m, avec.bilan);
        const sans = bilanDe({ pratique: pratiqueSTD(), productions: sansTerminale(productionsSTD()), evaluations: COPIES_STD });
        expect(blocsDe(sans.bilan)).toEqual([['bloc', 'Ton portfolio', 86.67, 100, 86.67], ['total', 'Ta note provisoire', null, null, 86.7]]);
        attendreAdditionJuste(sans.m, sans.bilan);
        const tout = bilanDe({ pratique: pratiqueSTD({ methodeSelection: 'tous' }), productions: sansTerminale(productionsSTD()), evaluations: COPIES_STD });
        expect(blocsDe(tout.bilan)[0]).toEqual(['bloc', 'Ton portfolio', 77.5, 100, 77.5]);
        expect(tout.bilan.calcul.lignes.filter(l => l.genre === 'production').length).toBe(6);
        attendreAdditionJuste(tout.m, tout.bilan);
    });

    it('cas 7 · la note retenue (fixée par l\'enseignant·e) : la phrase seule, sans tableau', () => {
        const { m, bilan } = bilanDe({ pratique: deuxBlocs(), productions: productionsSTD(CATEGORIES), evaluations: COPIES_STD }, ALICE, { notesRetenues: { [DA.ALICE]: { note: 61 } } });
        expect(bilan).toMatchObject({ note: 61, construction: m.B.MOTS.fixee, calcul: null });
        expect(texteDuPDF(pdfDe(m, ALICE, m.ctx({ notesRetenues: { [DA.ALICE]: { note: 61 } } })))).not.toContain('Points');
    });

    it('cas 8 · spécifications, « Par standards », dénotation : la phrase seule, sans tableau', () => {
        const spe = bilanDe({ pratique: PRATIQUE_SPE, productions: PRODUCTIONS_SPE, evaluations: COPIES_SPE });
        expect(spe.bilan.construction).toBeTruthy();
        expect(spe.bilan.calcul).toBeNull();
        const m = spe.m;
        const avec = (famille) => m.B.construire(ALICE, m.ctx(), () => ({ P: 80, noteConstructible: true, recit: { famille, resultats: [{ sort: 'compte', label: 'X', note: 80, poids: 100 }], synthese: {} } }));
        for (const famille of ['CIB', 'DEN']) expect(avec(famille)).toMatchObject({ calcul: null });
        expect(avec('CIB').construction).toBe(m.B.MOTS.cibles);
        expect(avec('SOM').calcul).not.toBeNull();   // le même récit, dit par une cumulative, donne bien un tableau
    });

    /** Le plus bas texte écrit hors du pied de page, en mm depuis le haut de la page (le PDF compte du bas, en points). */
    const basDuTexte = (doc) => {
        const hauteur = doc.internal.pageSize.getHeight();
        const ys = [];
        doc.output().replace(/([\d.]+) ([\d.]+) Td\s*\(((?:\\.|[^\\)])*)\)\s*Tj/g, (_, x, y, t) => { if (t !== 'Enseignante Fictive') ys.push(hauteur - Number(y) / (72 / 25.4)); return ''; });
        return Math.max(...ys);
    };
    const cumulativeDe = (n) => {
        const productions = Array.from({ length: n }, (_, i) => ({ id: 'Q' + i, titre: 'Travail ' + (i + 1), type: 'travail', ponderation: 1, dateEcheance: '2026-02-01', coursId: 'GC1' }));
        return { pratique: pratiqueSOM(null), productions, evaluations: productions.map((p, i) => ev(DA.ALICE, p.id, 60 + (i % 30))) };
    };

    it('cas 9 · beaucoup de productions : la page reste unique, le tableau rapetisse sans descendre sous le pied de page', () => {
        const m = monter(cumulativeDe(25));
        const doc = pdfDe(m, ALICE);
        expect(doc.getNumberOfPages()).toBe(1);
        const morceaux = morceauxDuPDF(doc);
        expect(morceaux).toContain('Travail 25');
        expect(morceaux).not.toContain(m.B.MOTS.tropLong);
        expect(basDuTexte(doc)).toBeLessThanOrEqual(doc.internal.pageSize.getHeight() - 20);
        // Témoin : six lignes tiennent à leur taille, bien plus haut.
        expect(basDuTexte(pdfDe(monter(cumulativeDe(6)), ALICE))).toBeLessThan(195);
    });

    it('cas 9 · trop de productions pour être lisibles : elles sont retirées, la note reste, et une phrase le dit', () => {
        const m = monter(cumulativeDe(120));
        const doc = pdfDe(m, ALICE);
        const morceaux = morceauxDuPDF(doc);
        expect(doc.getNumberOfPages()).toBe(1);
        expect(morceaux).toContain(m.B.MOTS.tropLong);
        expect(morceaux.filter(t => t.startsWith('Travail ')).length).toBe(0);
        expect(morceaux).toContain('Ta note du cours à ce jour');
        expect(basDuTexte(doc)).toBeLessThanOrEqual(doc.internal.pageSize.getHeight() - 20);
    });
});

describe('#333 · le tableau dans le PDF', () => {
    it('les trois colonnes, les blocs, la note de chaque production comptée, les points au dixième et la note au bas', () => {
        const m = monter({ pratique: deuxBlocs(), productions: productionsSTD(CATEGORIES), evaluations: COPIES_STD });
        const morceaux = morceauxDuPDF(pdfDe(m, ALICE));
        const debut = morceaux.findIndex(t => t === 'Comment ta note est construite');
        expect(debut).toBeGreaterThan(0);   // le titre du bloc est bien écrit : la suite n'est pas lue depuis la fin
        const apres = morceaux.slice(debut);
        expect(apres).toEqual(['Comment ta note est construite',
            'Ta note combine tes productions retenues, tes productions obligatoires et ta production terminale.',
            'Note', 'Poids', 'Points',
            'Tes productions retenues', '90 %', '39 %', '35,1',
            'Artefact 4', '92 %', 'Artefact 3', '88 %',
            'Tes productions obligatoires', '77,5 %', '21 %', '16,3',
            'Artefact 5', '75 %', 'Artefact 6', '80 %',
            'Ta production terminale', '82 %', '40 %', '32,8',
            'Ta note finale', '84,2 %',
            'Enseignante Fictive']);
    });

    it('un titre de production trop long est coupé : il ne recouvre pas les colonnes', () => {
        const productions = PRODUCTIONS_SOM.map(p => (p.id === 'P1' ? Object.assign({}, p, { titre: 'Dissertation critique sur le roman à l\'étude, version finale remise après la rencontre individuelle de la semaine douze' }) : p));
        const m = monter({ pratique: pratiqueSOM(null), productions, evaluations: COPIES_SOM });
        const coupe = morceauxDuPDF(pdfDe(m, ALICE)).find(t => t.startsWith('Dissertation critique'));
        expect(coupe.endsWith('...')).toBe(true);
        expect(coupe.length).toBeLessThan(90);
    });

    it('l\'autre élève a son propre tableau (Boréal : d\'autres retenues, une autre note)', () => {
        const { m, bilan } = bilanDe({ pratique: deuxBlocs(), productions: productionsSTD(CATEGORIES), evaluations: COPIES_STD }, BOREAL);
        expect(lignesDe(bilan).filter(l => l[0] === 'production').map(l => l[1])).toEqual(['Artefact 1', 'Artefact 3', 'Artefact 5', 'Artefact 6']);
        attendreAdditionJuste(m, bilan, BOREAL);
    });
});
