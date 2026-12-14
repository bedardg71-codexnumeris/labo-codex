/**
 * LA CUMULATIVE, UN CAS DU CALCUL UNIQUE À DEUX BLOCS — second temps (4 déc. 2026).
 *
 * Décision de Grégoire du 28 nov. 2026 ; rapport : `plans de travail/RAPPORT-2026-12-04-cumulative-calcul-unique.md`.
 * L'équivalence des NOTES est prouvée ailleurs (banc `banc-equivalence-cumulative-2026-12-04`, 96 cas ; banc
 * `banc-equivalence-hybride-2026-11-28`, 213 cas). Ce banc-ci éprouve le lot lui-même :
 *   A · le retrait : la cumulative ne somme plus rien elle-même, le verrou ne relit plus les copies ;
 *   B · le cas « cumulative » du calcul unique, sur des nombres calculés à la main ;
 *   C · le vrai moteur : la note, le récit et le verrou lisent ce que le calcul a additionné ;
 *   D · CE QUE LE LOT REND POSSIBLE SANS L'OFFRIR À L'ÉCRAN : mesuré, non promis.
 *
 * Personnes fictives : les DA 2000001 à 2000010 du banc d'équivalence.
 * BREAK-TESTS : journal en fin de fichier.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chargerScript } from './_helpers/charger-script.js';
import { monterLeCas } from './_helpers/banc-equivalence-cumulative-2026-12-04.js';

const lire = (chemin) => readFileSync(resolve(__dirname, '../..', chemin), 'utf8');
/** Le corps d'une méthode ou d'une fonction, de son nom à la prochaine définition de même retrait. */
function corps(source, nom) {
    const debut = source.search(new RegExp('^( {4})?(function )?' + nom + '\\(', 'm'));
    if (debut < 0) throw new Error('introuvable : ' + nom);
    const retrait = source.slice(debut).startsWith('    ') ? '    ' : '';
    const fin = source.indexOf('\n' + retrait + '}\n', debut);
    return source.slice(debut, fin);
}

const registre = chargerScript('js/pratiques/pratique-registre.js', {}, {});
const copie = (productionId, noteFinale, extra) => Object.assign({ id: 'C-' + productionId, etudiantDA: '2000001', productionId, noteFinale, statutIntegrite: 'recevable' }, extra || {});
const production = (id, ponderation, extra) => Object.assign({ id, titre: id, type: 'travail' }, ponderation === undefined ? {} : { ponderation }, extra || {});
const calculer = (modele, copies, productions, estFinale) => registre.calculerNoteDeuxBlocs(modele, { copies, productions, idsPool: [], terminalId: null, estFinale: !!estFinale });

/* ================================================================ A */
describe('A · le retrait : un seul calcul additionne', () => {
    const sommative = lire('js/pratiques/pratique-sommative.js');
    const configurable = lire('js/pratiques/pratique-configurable.js');
    it('A1 la cumulative ne somme et ne divise plus rien elle-même : elle passe par le calcul unique', () => {
        const perf = corps(sommative, 'calculerPerformance');
        expect(perf).toContain('return this.calculerDetailsPerformance(da).indiceP;');
        const details = corps(sommative, 'calculerDetailsPerformance');
        expect(details).toContain('window.calculerNoteDeuxBlocs(window.lireModeleCumulatif(), {');
        expect(details).not.toMatch(/reduce\(|\+=|forEach\(/);          // aucune somme
        expect(details).not.toMatch(/\.ponderation\b/);                 // aucune pondération relue
        expect(sommative).not.toMatch(/_ponderationDe|scoreTotal|ponderationTotale/);
    });
    it('A2 le récit lit les copies et les poids du calcul : il ne refiltre pas les copies et ne relit aucune pondération', () => {
        const recit = corps(sommative, 'decrireCalcul');
        expect(recit).toContain('const { indiceP, termes } = this.calculerDetailsPerformance(da);');
        expect(recit).not.toMatch(/p(r)?\??\.ponderation\b|production\??\.ponderation\b/);
        expect(recit).not.toContain('calculerPerformance(da)');
    });
    it('A3 le verrou regarde les copies que le calcul a comptées : il ne relit ni ne refiltre le stock', () => {
        const verrou = corps(configurable, '_appliquerVerrousSommatifs');
        expect(verrou).toContain('for (const { copie, production, noteVerrou } of termes) {');   // ↻ #738 (14 déc.) : un non-remis écarté y entre avec 0
        expect(verrou).not.toMatch(/obtenirDonneesSelonMode|_lireEvaluations|evaluationEntreDansLaNote|_lireProductions/);
        // ↻ #1176 : la règle de la pratique suit. ↻ #738 (décision du 14 déc., 6 h 01) : les non-remis écartés s'ajoutent aux termes
        // pour le verrou SEUL (la moyenne est déjà faite) ; leur relecture vit dans `_nonRemisEcartesPourLeVerrou`, pas dans le verrou.
        expect(corps(configurable, '_calculerPerformanceSommative')).toContain('return this._appliquerVerrousSommatifs(indiceP * 100, termes.concat(this._nonRemisEcartesPourLeVerrou(inst, da, termes)),');
    });
    it('A4 la règle du poids vit au registre, à un seul endroit, et aucune pratique enregistrée ne peut porter la répartition stricte', () => {
        const source = lire('js/pratiques/pratique-registre.js');
        expect(source.match(/^function poidsStrictDeLaProduction\(/gm)).toHaveLength(1);
        // `lireModeleDeuxBlocs` ne rend jamais la répartition stricte, quoi que la configuration dise.
        const force = registre.lireModeleDeuxBlocs({ portfolio: { utiliser: true, methodeSelection: 'tous' },
            categories: { actif: true, obligatoires: { repartition: 'ponderation-stricte', nonRemise: 'zero' }, selection: { regle: 'meilleurs' } } });
        expect(force.obligatoires.repartition).toBe('egales');
        expect(force.rangement).not.toBe('tout');
    });
});

/* ================================================================ B */
describe('B · le cas « cumulative » du calcul unique', () => {
    const PRODUCTIONS = [production('P1', 20), production('P2', 30), production('F1', 0), production('P3'), production('P4', 'abc'), production('P5', 40)];
    const COPIES = [copie('P1', 80), copie('P2', 60), copie('F1', 50), copie('P3', 90), copie('P4', 70), copie('P-disparue', 40)];
    const modele = registre.lireModeleCumulatif();

    it('B1 le modèle : un bloc Obligatoires seul, tout y va, la non-remise ignorée ; gelé, et le même à chaque lecture', () => {
        expect(modele).toEqual({ rangement: 'tout', cle: 'moyenne_ponderee', selection: null, obligatoires: { repartition: 'ponderation-stricte', nonRemise: 'ignoree', poids: 100 } });
        expect(Object.isFrozen(modele) && Object.isFrozen(modele.obligatoires)).toBe(true);
        expect(registre.lireModeleCumulatif()).toBe(modele);
    });
    it('B2 chaque copie à la pondération de sa production : 0 pour un formatif, 1 quand la pondération manque, est illisible, ou que la production n\'existe plus', () => {
        // À la main : 80×20 + 60×30 + 50×0 + 90×1 + 70×1 + 40×1 = 3600 ; 20 + 30 + 0 + 1 + 1 + 1 = 53 ; 3600 / 53.
        const r = calculer(modele, COPIES, PRODUCTIONS);
        expect(r.blocs.obligatoires.numerateur).toBe(3600);
        expect(r.blocs.obligatoires.denominateur).toBe(53);
        expect(r.moyennePortfolio).toBe(3600 / 53);
        expect(r.blocs.obligatoires.termes.map(t => [t.copie.productionId, t.poids])).toEqual([['P1', 20], ['P2', 30], ['F1', 0], ['P3', 1], ['P4', 1], ['P-disparue', 1]]);
        expect(r.blocs.obligatoires.termes.map(t => t.copie)).toEqual(COPIES);          // les objets mêmes, dans l'ordre reçu
        expect(r.blocs.obligatoires.termes[5].production).toBeUndefined();
        expect(r.blocs.selection).toBeNull();
        expect(r.blocs.obligatoires.repartition).toBe('ponderation-stricte');
        expect([20, 0, '', null, undefined, 'abc', '15'].map(p => registre.poidsStrictDeLaProduction({ ponderation: p }))).toEqual([20, 0, 1, 1, 1, 1, 15]);
        expect(registre.poidsStrictDeLaProduction(undefined)).toBe(1);
    });
    it('B3 sans reprise ni sélection : P5, sans copie, reste hors de la moyenne, notes finales cochées ou non', () => {
        expect(calculer(modele, COPIES, PRODUCTIONS, true).moyennePortfolio).toBe(3600 / 53);
        expect(calculer(modele, COPIES, PRODUCTIONS, true).blocs.obligatoires.absentesComptees).toBe(false);
    });
    it('B4 aucune copie, ou des copies sans poids seulement : pas de note (ni 0 ni NaN)', () => {
        expect(calculer(modele, [], PRODUCTIONS).moyennePortfolio).toBeNull();
        expect(calculer(modele, [copie('F1', 95)], PRODUCTIONS).moyennePortfolio).toBeNull();
    });
    it('B5 TÉMOIN : la répartition stricte ne se replie jamais sur les parts égales, là où « selon la pondération » de l\'hybride s\'y replie', () => {
        // Un formatif (pondération 0) rend « selon la pondération » impossible en hybride : parts égales, (80 + 60 + 50) / 3.
        const productions = [production('P1', 20), production('P2', 30), production('F1', 0)];
        const copies = [copie('P1', 80), copie('P2', 60), copie('F1', 50)];
        const hybride = { rangement: 'pool', cle: 'tous', selection: null, obligatoires: { repartition: 'ponderation', nonRemise: 'ignoree', poids: 100 } };
        const idsPool = ['P1', 'P2', 'F1'];
        const h = registre.calculerNoteDeuxBlocs(hybride, { copies, productions, idsPool, terminalId: null, estFinale: false });
        expect(h.moyennePortfolio).toBe((80 + 60 + 50) / 3);
        expect(h.blocs.obligatoires.repartition).toBe('egales');
        // La cumulative : (80×20 + 60×30) / 50 = 68.
        expect(calculer(modele, copies, productions).moyennePortfolio).toBe(68);
    });
    it('B6 une copie non recevable vaut ce que dit le registre (0), à son poids', () => {
        // (0×20 + 60×30) / 50 = 36.
        const r = calculer(modele, [copie('P1', 80, { statutIntegrite: 'plagiat' }), copie('P2', 60)], [production('P1', 20), production('P2', 30)]);
        expect(r.moyennePortfolio).toBe(36);
    });
});

/* ================================================================ C */
describe('C · le vrai moteur : la note, le récit et le verrou lisent le même calcul', () => {
    it('C1 la note de la pratique est celle du calcul unique sur les termes qu\'elle rend ; le récit nomme les mêmes copies, aux mêmes poids', () => {
        const b = monterLeCas({ corpus: 'BASE', forme: 'points', pratique: 'codee' });
        try {
            const pratique = new b.win.PratiqueSommative();
            let vus = 0;
            ['2000001', '2000003', '2000004', '2000005', '2000009', '2000010'].forEach((da) => {
                const { indiceP, termes } = pratique.calculerDetailsPerformance(da);
                const numerateur = termes.reduce((s, t) => s + b.win.noteRetenueParLeCalcul(t.copie) * t.poids, 0);
                const denominateur = termes.reduce((s, t) => s + t.poids, 0);
                expect(indiceP).toBe(numerateur / denominateur / 100);
                expect(pratique.calculerPerformance(da)).toBe(indiceP);
                const comptes = pratique.decrireCalcul(da).resultats.filter(x => x.sort === 'compte');
                const attendus = termes.filter(t => t.poids > 0);
                expect(comptes.map(x => [x.productionId, x.ponderation]).sort()).toEqual(attendus.map(t => [t.copie.productionId, t.poids]).sort());
                vus += comptes.length;
            });
            expect(vus).toBeGreaterThan(15);   // le témoin n'est pas vide
            // 2000005 : la reprise de P1 compte (83), l'originale de P2 compte (62, sa reprise est un brouillon), la terminale réconciliée (79).
            const t5 = pratique.calculerDetailsPerformance('2000005').termes.map(t => [t.copie.productionId, t.copie.noteFinale, t.poids]);
            expect(t5.filter(x => x[2] > 0)).toEqual([['P1', 83, 10], ['P2', 62, 15], ['T', 79, 40]]);
            // À la main : (83×10 + 62×15 + 79×40) / 65 = 4920 / 65.
            expect(pratique.calculerPerformance('2000005')).toBe(4920 / 65 / 100);
        } finally { b.restaurerHorloge(); }
    });
    it('C2 le verrou plafonne sur la copie que le calcul a comptée : l\'examen à 58 plafonne à 55, l\'examen au seuil (60) ne plafonne pas', () => {
        const b = monterLeCas({ corpus: 'BASE', forme: 'points', pratique: 'verrou-assistant' });
        try {
            const libre = new b.win.PratiqueSommative();
            const sous = b.win.simulerIndices('2000009', b.pratiqueId);
            expect(libre.calculerPerformance('2000009') * 100).toBeGreaterThan(sous.P);   // la moyenne libre dépasse le plafond
            expect(sous.P).toBe(55);
            const auSeuil = b.win.simulerIndices('2000010', b.pratiqueId);
            expect(auSeuil.P).toBe(Math.round(libre.calculerPerformance('2000010') * 1000) / 10);
        } finally { b.restaurerHorloge(); }
    });
});

/* ================================================================ D */
describe('D · ce que le lot rend possible, sans l\'offrir à l\'écran (mesuré, non promis)', () => {
    const PRODUCTIONS = [production('P1', 20), production('P2', 30), production('P3', 50)];
    const COPIES = [copie('P1', 80), copie('P2', 60)];
    it('D1 POSSIBLE dans le calcul : une cumulative où un travail non remis vaut 0 une fois les notes finales cochées (aucune pratique ne le porte)', () => {
        const modele = { rangement: 'tout', cle: 'moyenne_ponderee', selection: null, obligatoires: { repartition: 'ponderation-stricte', nonRemise: 'zero', poids: 100 } };
        // Provisoire : (80×20 + 60×30) / 50 = 68. Finale : P3 (50 points) compte pour 0 → 3400 / 100 = 34.
        expect(calculer(modele, COPIES, PRODUCTIONS, false).moyennePortfolio).toBe(68);
        expect(calculer(modele, COPIES, PRODUCTIONS, true).moyennePortfolio).toBe(34);
        // Et le modèle que la cumulative reçoit, lui, ne le fait pas.
        expect(calculer(registre.lireModeleCumulatif(), COPIES, PRODUCTIONS, true).moyennePortfolio).toBe(68);
    });
    it('D2 PAS ENCORE POSSIBLE : « en points, retenir certains résultats » — le rangement « tout » ne nourrit aucun bloc Sélection', () => {
        const modele = { rangement: 'tout', cle: 'moyenne_ponderee', selection: { regle: 'meilleurs', nombreARetenir: 1, poids: 50 },
            obligatoires: { repartition: 'ponderation-stricte', nonRemise: 'ignoree', poids: 50 } };
        const r = calculer(modele, COPIES, PRODUCTIONS);
        expect(r.blocs.selection.copies).toEqual([]);
        expect(r.blocs.selection.retenues).toEqual([]);
        expect(r.moyennePortfolio).toBe(68);   // la Sélection n'a rien reçu : la note reste celle de la cumulative
    });
    it('D3 MESURE : rangés par catégorie, les deux blocs se combinent, mais la Sélection fait une moyenne SIMPLE : les points n\'y pèsent pas', () => {
        const productions = [production('S1', 10, { categorie: 'selection' }), production('S2', 40, { categorie: 'selection' }), production('S3', 50, { categorie: 'selection' }),
            production('O1', 20, { categorie: 'obligatoire' }), production('O2', 30, { categorie: 'obligatoire' })];
        const copies = [copie('S1', 100), copie('S2', 50), copie('S3', 40), copie('O1', 80), copie('O2', 60)];
        const modele = { rangement: 'categorie', cle: 'hybride', rangementPropre: { S1: 'selection', S2: 'selection', S3: 'selection', O1: 'obligatoire', O2: 'obligatoire' },
            selection: { regle: 'meilleurs', nombreARetenir: 2, poids: 50 },
            obligatoires: { repartition: 'ponderation-stricte', nonRemise: 'ignoree', poids: 50 } };
        const r = registre.calculerNoteDeuxBlocs(modele, { copies, productions, idsPool: [], terminalId: null, estFinale: false });
        expect(r.blocs.selection.retenues.map(e => e.productionId)).toEqual(['S1', 'S2']);
        expect(r.blocs.selection.moyenne).toBe(75);          // (100 + 50) / 2 : S1 (10 points) pèse autant que S2 (40 points)
        expect(r.blocs.obligatoires.moyenne).toBe(68);       // (80×20 + 60×30) / 50
        expect(r.moyennePortfolio).toBe((75 * 50 + 68 * 50) / 100);
    });
});

/*
 * JOURNAL DES BREAK-TESTS (4 déc. 2026). Chaque ligne : la retouche faite au CODE, puis ce qui rougit ; le code est
 * remis après chaque mesure. « éq. » : le banc d'équivalence de la cumulative (109 essais, 96 cas).
 *  1 registre, poids strict : une pondération absente vaut 0 ............. ce banc 2 rouges ; éq. 96 rouges
 *  2 registre, poids strict : une pondération de 0 vaut 1 ................. ce banc 4 rouges ; éq. 96 rouges
 *  3 registre, rangement « tout » : les copies dans l'ordre inverse ....... ce banc 2 rouges ; éq. 84 rouges (l'ordre de la somme)
 *  4 registre : la répartition stricte se replie sur les parts égales ..... ce banc 9 rouges ; éq. 96 rouges
 *  5 registre : la stricte lit le poids de l'hybride (et l'inverse) ....... ce banc 2 rouges ; éq. 96 rouges ; banc hybride VERT
 *      (attendu : « selon la pondération » ne sert en hybride que si chaque pondération est > 0, où les deux poids sont égaux)
 *  6 registre : le modèle cumulatif compte la non-remise (« zero ») ....... ce banc 3 rouges (B3, D1) ; éq. VERT
 *      (attendu : la cumulative appelle le calcul en notes provisoires, la non-remise n'y est jamais lue)
 *  7 cumulative : l'indice par × 0,01 au lieu de ÷ 100 .................... ce banc VERT ; éq. 28 rouges (le dernier bit)
 *  8 cumulative : toutes les copies de l'élève, sans la règle du registre . ce banc 1 rouge (C1) ; éq. 84 rouges
 *  9 cumulative, récit : les copies de poids 0 comptées ................... ce banc 1 rouge (C1) ; éq. 96 rouges
 * 10 configurable : le verrou ne regarde aucune copie ..................... ce banc 1 rouge (C2) ; éq. 22 rouges
 * 11 configurable : le verrou reçoit l'indice au lieu de la note .......... ce banc 2 rouges ; éq. 84 rouges
 * 12 registre : les termes perdent leur poids (1 partout) ................. ce banc 2 rouges ; éq. 96 rouges
 * Les sentinelles A1 à A3 lisent la source : chacune rougit quand on remet la ligne qu'elle interdit (mesuré : A1 avec
 * un `reduce(` dans `calculerDetailsPerformance`, A3 avec `this._lireEvaluations()` dans le verrou).
 */
