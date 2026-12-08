/**
 * BANC (4 déc. 2026) — FERMER LA NOTATION, POINT 4 : TOUT POURCENTAGE QUE LA FICHE AFFICHE EST CELUI QUE LE CALCUL APPLIQUE.
 *
 * Rapport : plans de travail/RAPPORT-2026-12-04-fermer-la-notation.md ; inventaire : INVENTAIRE-2026-12-04-fermer-la-notation.md.
 *
 * La preuve ne recopie pas la formule de la fiche : la part d'une production se MESURE sur le vrai calcul
 * (`calculerNoteDeuxBlocs`), en montant de 10 points la copie d'une seule production et en lisant de combien la note
 * du portfolio bouge. Une production qui vaut 14,29 % de la note fait bouger la note de 1,429 point. Le pourcentage
 * écrit par la fiche (`lignesDEtat`) doit dire ce nombre, à l'arrondi de l'affichage près (deux décimales).
 *
 * Les quatre cas de l'inventaire : le bloc Obligatoires vide (réglé le 2 déc., gardé à l'épreuve), le bloc Sélection
 * vide (cas miroir, faux jusqu'ici : « 35 ÷ n » au lieu de « 100 ÷ n »), deux blocs dont les poids ne totalisent pas
 * 100 (faux jusqu'ici : le calcul divise par leur somme), et les deux blocs à 65 et 35.
 * Données fictives. BREAK-TEST : journal en fin de fichier.
 */
import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

const globaux = { db: { getSync: (k, d) => (d !== undefined ? d : null), setSync() {} }, cle: (k) => k, obtenirDonneesSelonMode: () => [] };
const win = chargerScript('js/pratiques/pratique-registre.js', globaux);
Object.assign(win, chargerScript('js/note-pourcentage.js', {}));
chargerScript('js/pratiques/fiche-deux-blocs.js', globaux, win);
const F = win.FicheDeuxBlocs;
const sansInsecables = (t) => String(t).replace(/ /g, ' ');

const prod = (id, numero, ponderation = 10) => ({ id, titre: 'Travail ' + id, type: 'travail', numero, ponderation });
const config = ({ poidsS = 65, poidsO = 35, nombre = 3, rangement }) => ({
    portfolio: { methodeSelection: 'hybride', nombreARetenir: nombre, minimumCompletion: 7 },
    categories: { actif: true, selection: { nombreARetenir: nombre, ponderation: poidsS, regle: 'meilleurs' }, obligatoires: { ponderation: poidsO, repartition: 'egales', nonRemise: 'zero' }, rangement }
});

/** La note du portfolio pour des notes données (toutes les productions ont une copie). */
function noteDuPortfolio(cfg, productions, notes) {
    const copies = productions.filter(p => notes[p.id] !== undefined).map(p => ({ id: 'E-' + p.id, productionId: p.id, noteFinale: notes[p.id], verrouillee: true }));
    return win.calculerNoteDeuxBlocs(win.lireModeleDeuxBlocs(cfg), { copies, productions, idsPool: productions.map(p => p.id), terminalId: null, estFinale: true }).moyennePortfolio;
}

/**
 * La part MESURÉE d'une production, en pourcentage de la note : ce que 10 points de plus sur sa copie ajoutent à la
 * note, fois 10. Les notes de départ gardent la production parmi les retenues avant et après (les retenues du bloc
 * Sélection partent de 80, les autres de 20 ; « +10 » ne change aucun rang).
 */
function partMesuree(cfg, productions, retenues, idProduction) {
    const notes = {};
    productions.forEach(p => { notes[p.id] = retenues.includes(p.id) ? 80 : 20; });
    const avant = noteDuPortfolio(cfg, productions, notes);
    notes[idProduction] += 10;
    return (noteDuPortfolio(cfg, productions, notes) - avant) * 10;
}

/** Le pourcentage qu'une ligne d'état de la fiche écrit (« … vaut 14,29 % de la note. »), lu comme un nombre. */
function pourcentEcrit(ligne) {
    const m = sansInsecables(ligne).match(/vaut (\d+(?:,\d+)?) % de la note/);
    return m ? Number(m[1].replace(',', '.')) : null;
}

function fiche(cfg, productions) {
    const etat = F.etatDepuisConfiguration(cfg);
    const rangement = F.rangerLesProductions(cfg, productions, null);
    return { etat, rangement, lignes: F.lignesDEtat(etat, rangement, false), phrases: F.phrasesEnClair(etat, rangement, false).map(sansInsecables), parts: F.partsDesBlocs(etat, rangement) };
}

const SEPT = [1, 2, 3, 4, 5, 6, 7].map(n => prod('S' + n, n));
const TROIS = [8, 9, 10].map(n => prod('O' + n, n));
const ranger = (selection, obligatoires) => Object.fromEntries([...selection.map(p => [p.id, 'selection']), ...obligatoires.map(p => [p.id, 'obligatoire'])]);

describe('Point 4 · le pourcentage écrit par la fiche est celui que le calcul applique', () => {
    it('les deux blocs à 65 et 35, remplis : 65 ÷ 3 par retenue, 35 ÷ 3 par obligatoire (inchangé)', () => {
        const productions = SEPT.concat(TROIS);
        const cfg = config({ rangement: ranger(SEPT, TROIS) });
        const f = fiche(cfg, productions);
        // À la main : (65 ÷ 100) ÷ 3 = 21,67 % ; (35 ÷ 100) ÷ 3 = 11,67 %.
        expect(pourcentEcrit(f.lignes.selection)).toBe(21.67);
        expect(pourcentEcrit(f.lignes.obligatoires)).toBe(11.67);
        expect(partMesuree(cfg, productions, ['S1', 'S2', 'S3'], 'S1')).toBeCloseTo(21.67, 2);
        expect(partMesuree(cfg, productions, ['S1', 'S2', 'S3'], 'O8')).toBeCloseTo(11.67, 2);
        expect(f.phrases).toEqual([
            'Les 3 meilleures des 7 productions du bloc Sélection comptent pour 65 %.',
            'Les 3 productions du bloc Obligatoires comptent pour 35 %, à parts égales.'
        ]);
    });

    it('le bloc Obligatoires coché et vide, 7 retenues : 14,29 % (100 ÷ 7), jamais 9,29 % (65 ÷ 7)', () => {
        const cfg = config({ nombre: 7, rangement: ranger(SEPT, []) });
        const f = fiche(cfg, SEPT);
        expect(pourcentEcrit(f.lignes.selection)).toBe(14.29);
        expect(partMesuree(cfg, SEPT, SEPT.map(p => p.id), 'S4')).toBeCloseTo(14.29, 2);
        expect(f.lignes.obligatoires).toBe('Aucune production dans ce bloc.');
    });

    it('CAS MIROIR · le bloc Sélection coché et vide : chaque obligatoire vaut 100 ÷ 3, pas 35 ÷ 3', () => {
        const cfg = config({ rangement: ranger([], TROIS) });
        const f = fiche(cfg, TROIS);
        // À la main : le bloc Sélection n'a aucune copie, le bloc Obligatoires fait toute la note : 100 ÷ 3 = 33,33 %.
        expect(partMesuree(cfg, TROIS, [], 'O9')).toBeCloseTo(33.33, 2);
        expect(pourcentEcrit(f.lignes.obligatoires)).toBe(33.33);
        expect(f.lignes.selection).toBe('Aucune production dans ce bloc.');
        expect(f.parts).toMatchObject({ selection: 65, obligatoires: 100, selectionVide: true, obligatoiresVide: false });
    });

    it('CAS MIROIR · « selon la pondération » : les obligatoires se partagent 100 %, pas 35 %', () => {
        const cfg = config({ rangement: ranger([], TROIS) });
        cfg.categories.obligatoires.repartition = 'ponderation';
        expect(sansInsecables(fiche(cfg, TROIS).lignes.obligatoires))
            .toBe('3 productions dans ce bloc. Les productions du bloc Obligatoires se partagent 100 % de la note selon la pondération de chacune.');
    });

    it('LES POIDS NE TOTALISENT PAS 100 (65 et 20) : la fiche dit 76,47 et 23,53, ce que le calcul applique', () => {
        const productions = SEPT.concat(TROIS);
        const cfg = config({ poidsO: 20, rangement: ranger(SEPT, TROIS) });
        const f = fiche(cfg, productions);
        // À la main : 65 ÷ 85 = 76,47 %, ÷ 3 = 25,49 % ; 20 ÷ 85 = 23,53 %, ÷ 3 = 7,84 %.
        expect(partMesuree(cfg, productions, ['S1', 'S2', 'S3'], 'S2')).toBeCloseTo(25.49, 2);
        expect(partMesuree(cfg, productions, ['S1', 'S2', 'S3'], 'O10')).toBeCloseTo(7.84, 2);
        expect(pourcentEcrit(f.lignes.selection)).toBe(25.49);
        expect(pourcentEcrit(f.lignes.obligatoires)).toBe(7.84);
        expect(f.phrases).toEqual([
            'Les 3 meilleures des 7 productions du bloc Sélection comptent pour 76,47 %.',
            'Les 3 productions du bloc Obligatoires comptent pour 23,53 %, à parts égales.'
        ]);
        // Le total, lui, dit toujours les poids saisis.
        expect(sansInsecables(F.texteDuTotal(f.etat).texte)).toBe('Total : 85 % (il manque 15 %)');
    });

    it('BALAYAGE · poids, nombre retenu et tailles des blocs : chaque pourcentage écrit égale la part mesurée', () => {
        let juges = 0;
        for (const [poidsS, poidsO] of [[65, 35], [50, 50], [80, 20], [65, 20], [70, 50], [100, 100]]) {
            for (const nombre of [1, 2, 4, 6]) {
                for (const nbS of [0, 1, 2, 5]) {
                    for (const nbO of [0, 1, 3]) {
                        if (nbS + nbO === 0) continue;
                        const S = SEPT.slice(0, nbS), O = TROIS.slice(0, nbO);
                        const productions = S.concat(O);
                        const cfg = config({ poidsS, poidsO, nombre, rangement: ranger(S, O) });
                        const f = fiche(cfg, productions);
                        const retenues = S.slice(0, Math.min(nombre, nbS)).map(p => p.id);
                        const cas = `poids ${poidsS}/${poidsO}, ${nombre} retenues, blocs ${nbS}/${nbO}`;
                        if (nbS > 0) { expect(pourcentEcrit(f.lignes.selection), cas).toBeCloseTo(partMesuree(cfg, productions, retenues, S[0].id), 1); juges++; }
                        if (nbO > 0) { expect(pourcentEcrit(f.lignes.obligatoires), cas).toBeCloseTo(partMesuree(cfg, productions, retenues, O[0].id), 1); juges++; }
                    }
                }
            }
        }
        expect(juges).toBe(408);   // 6 × 4 × (9 rangements au bloc Sélection rempli + 8 au bloc Obligatoires rempli) : aucun cas sauté en silence
    });

    it('un seul bloc utilisé : 100, quel que soit le poids que la pratique porte encore', () => {
        const cfg = { portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 4 }, categories: { actif: false, selection: { ponderation: 65 }, obligatoires: { ponderation: 35 } } };
        const f = fiche(cfg, SEPT);
        expect(pourcentEcrit(f.lignes.selection)).toBe(25);
        expect(partMesuree(cfg, SEPT, ['S1', 'S2', 'S3', 'S4'], 'S1')).toBeCloseTo(25, 6);
    });
});

describe('Point 4 · « Ta note, en clair » quand un bloc utilisé est vide', () => {
    it('le bloc Obligatoires vide : les deux phrases acceptées le 2 déc. 2026, mot pour mot (inchangées)', () => {
        expect(fiche(config({ nombre: 6, rangement: ranger(SEPT, []) }), SEPT).phrases).toEqual([
            'Les 6 meilleures des 7 productions du bloc Sélection comptent pour toute la note, tant que le bloc Obligatoires est vide.',
            'Le bloc Obligatoires ne contient encore aucune production. Dès que le bloc Obligatoires contiendra une production, le bloc Obligatoires comptera pour 35 %.'
        ]);
    });

    it('validé par Grégoire le 6 déc. · le bloc Sélection vide : la fiche ne dit plus « Les 3 meilleures des 0 productions… comptent pour 65 % »', () => {
        expect(fiche(config({ rangement: ranger([], TROIS) }), TROIS).phrases).toEqual([
            'Le bloc Sélection ne contient encore aucune production. Dès que le bloc Sélection contiendra une production, le bloc Sélection comptera pour 65 %.',
            'Les 3 productions du bloc Obligatoires comptent pour toute la note, à parts égales, tant que le bloc Sélection est vide.'
        ]);
        expect(fiche(config({ rangement: ranger([], TROIS.slice(0, 1)) }), TROIS.slice(0, 1)).phrases[1])
            .toBe('La production du bloc Obligatoires compte pour toute la note, tant que le bloc Sélection est vide.');
    });

    it('MOT PROPOSÉ · un bloc utilisé seul et vide : une phrase qui ne compte pas « 0 productions »', () => {
        const seulS = { portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 4 } };
        const seulO = { portfolio: { methodeSelection: 'tous', nombreARetenir: 4 } };
        expect(fiche(seulS, []).phrases).toEqual(['Le bloc Sélection ne contient encore aucune production.']);
        expect(fiche(seulO, []).phrases).toEqual(['Le bloc Obligatoires ne contient encore aucune production.']);
    });

    it('aucune phrase, dans aucun des cas du balayage, ne compte « 0 productions » ni ne dit « NaN »', () => {
        for (const nbS of [0, 1, 3]) for (const nbO of [0, 1, 3]) for (const poidsO of [35, 20, 0]) {
            const S = SEPT.slice(0, nbS), O = TROIS.slice(0, nbO);
            const f = fiche(config({ poidsO, rangement: ranger(S, O) }), S.concat(O));
            const tout = f.phrases.concat([f.lignes.selection, f.lignes.obligatoires]).join(' ');
            expect(tout, `blocs ${nbS}/${nbO}, poids O ${poidsO}`).not.toMatch(/\b0 productions|NaN|Infinity/);
        }
    });
});

/* BREAK-TEST (4 déc. 2026, sur js/pratiques/fiche-deux-blocs.js ; source restaurée après chacun) :
 *   1. `partsDesBlocs` rend les poids saisis quand le bloc Sélection est vide (`obligatoires: aVenir.obligatoires`)
 *      → rouges : « CAS MIROIR · le bloc Sélection coché et vide », « CAS MIROIR · selon la pondération », le balayage.
 *   2. `partsDesBlocs` ne divise plus par la somme (`aVenir` = les poids saisis)
 *      → rouges : « LES POIDS NE TOTALISENT PAS 100 », le balayage.
 *   3. `lignesDEtat` revient au code d'avant (poidsObligatoires = le poids saisi dès que les deux blocs sont utilisés)
 *      → rouges : les deux cas miroir, « LES POIDS NE TOTALISENT PAS 100 », le balayage.
 *   4. `_phraseDuBlocVide` retirée de la branche du bloc Sélection (retour à « Les 3 meilleures des 0 productions… »)
 *      → rouges : « MOT PROPOSÉ · le bloc Sélection vide », « un bloc utilisé seul et vide », « aucune phrase… ».
 */

// ↻ 6 déc. 2026 (Grégoire, 3 h 10) : la phrase du bloc Obligatoires vide nomme le bloc (« Dès que le bloc Obligatoires contiendra une production… »).
