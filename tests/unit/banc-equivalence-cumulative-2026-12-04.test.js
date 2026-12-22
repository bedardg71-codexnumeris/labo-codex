/**
 * BANC D'ÉQUIVALENCE DE LA CUMULATIVE — temps 1 du lot « la cumulative dans le calcul unique » (4 déc. 2026).
 * Mandat du 4 déc. 2026 ; rapport : plans de travail/RAPPORT-2026-12-04-cumulative-calcul-unique.md.
 * Modèle : banc-equivalence-calcul-hybride-2026-11-28.test.js (le premier temps, en ligne depuis la 1.262.0).
 *
 * Il fige, avec le calcul d'AVANT le lot (origin/main `d6bdb485d`), la note d'une pratique de type « sommative » pour
 * 96 cas × 10 élèves fictifs : résultats en points et en niveaux convertis ; pondérations inégales, égales, nulles (le
 * formatif), absentes ou mal écrites, une diagnostique ; terminale présente, absente, non recevable ; non remis (sans
 * copie, « non remis » à 0, « non reçu » sans note) et non recevable, notes provisoires et finales ; les verrous (dont
 * le double verrou, le plafond absent, les verrous qui ne mordent pas) ; une cumulative qui porte des jetons de
 * reprise (que la règle des familles dit hybride) ou de délai ; des productions écartées ; les restes d'une ancienne
 * configuration (sélection, deux blocs) ; un cours à artefacts ; des égalités de notes et de dates ; une reprise qui
 * remplace, une reprise en brouillon, un doublon réconcilié, une copie dont la production n'existe plus.
 * Quatre formes de pratique : la cumulative codée (pointeur « sommative »), la configurable, le clone du gabarit,
 * la forme d'import `.config`.
 *
 * ⚠ LES VALEURS ATTENDUES SONT DES CONSTANTES (tests/fixtures/equivalence-cumulative-2026-12-04/constantes.json),
 * écrites une fois et jamais recalculées par le code jugé. La comparaison est STRICTE : la signature entière,
 * sérialisée, doit être identique (la note au dernier chiffre à chaque point où elle se lit, les productions comptées
 * dans leur ordre, le récit, la clé de méthode). Aucune tolérance. Si un cas rougit, c'est une note qui change : on ne
 * retouche pas la constante, on s'arrête.
 *
 * Le banc devient la sentinelle de la cumulative dans le calcul unique : il reste, avec ses constantes.
 *
 * BREAK-TESTS (4 déc. 2026, sur le calcul d'avant, source restaurée après chacun) : journal en fin de fichier.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { matrice, signaturesDuCas, CHAMPS_COMPACTS, ELEVES } from './_helpers/banc-equivalence-cumulative-2026-12-04.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONSTANTES = JSON.parse(readFileSync(
    path.resolve(__dirname, '..', 'fixtures', 'equivalence-cumulative-2026-12-04', 'constantes.json'), 'utf8'));
const CAS = matrice();
const DAS = Object.keys(ELEVES);

describe('Banc d\'équivalence de la cumulative · la matrice est entière', () => {
    it('les champs de la signature sont ceux des constantes', () => {
        expect(CHAMPS_COMPACTS).toEqual(CONSTANTES.champs);
    });

    it('chaque cas de la matrice a ses constantes, et aucune constante n\'est sans cas (96 cas, 10 élèves)', () => {
        const noms = CAS.map(c => c.nom);
        expect(new Set(noms).size).toBe(noms.length);
        expect(noms.slice().sort()).toEqual(Object.keys(CONSTANTES.cas).sort());
        expect(noms.length).toBe(96);
        Object.values(CONSTANTES.cas).forEach(c => expect(Object.keys(c.eleves)).toEqual(DAS));
    });
});

describe('Banc d\'équivalence de la cumulative · chaque cas rend ses constantes, au chiffre près', () => {
    for (const cas of CAS) {
        it(cas.nom, () => {
            const obtenu = signaturesDuCas(cas);
            const attendu = CONSTANTES.cas[cas.nom];
            // Sérialisées : l'égalité de deux chaînes JSON est celle des nombres au dernier bit (aucune tolérance).
            expect(JSON.stringify(obtenu.pratique), 'la pratique').toBe(JSON.stringify(attendu.pratique));
            for (const da of DAS) {
                expect(JSON.stringify(obtenu.eleves[da]), 'élève ' + da).toBe(JSON.stringify(attendu.eleves[da]));
            }
        });
    }
});

/*
 * Ce que les constantes disent, en clair. Ces essais lisent les CONSTANTES, pas le code : ils nomment les faits que le
 * calcul unique devra garder pour la cumulative.
 */
const champ = (nom, da, c) => CONSTANTES.cas[nom].eleves[da][CHAMPS_COMPACTS.indexOf(c)];
const p = (nom, da) => champ(nom, da, 'p');
const tousLesP = (nom) => DAS.map(da => p(nom, da));

describe('Banc d\'équivalence de la cumulative · ce que les constantes établissent', () => {
    it('la moyenne pondérée : (72 × 10 + 85 × 15 + 64 × 20 + 90 × 15 + 88 × 40) / 100 = 81,45, en points comme en niveaux', () => {
        for (const forme of ['points', 'niveaux']) {
            expect(p('BASE · ' + forme + ' · codee', '2000001')).toBe(0.8145);
            expect(champ('BASE · ' + forme + ' · codee', '2000001', 'recitNote')).toBe(81.45);
            expect(champ('BASE · ' + forme + ' · codee', '2000001', 'comptees')).toEqual(['P1', 'P2', 'P3', 'P4', 'T']);
        }
    });

    it('le formatif (pondération 0) et la diagnostique restent hors de la note ; seuls, ils ne font pas de note', () => {
        expect(champ('BASE · points · configurable', '2000001', 'recit')).toContain('F1|e|55||||pts|2026-10-14|pondération 0 · non comptée');
        expect(champ('BASE · points · configurable', '2000001', 'recit').join(' ')).not.toContain('D1');
        expect(p('BASE · points · configurable', '2000008')).toBe(null);
        expect(champ('BASE · points · configurable', '2000008', 'export')).toEqual(['', 'non constructible', 0]);
    });

    it('une production sans copie sort de la moyenne, notes finales cochées ou non : la même note pour les dix élèves', () => {
        for (const corpus of ['BASE', 'SANS_T', 'EGALES', 'VIDES', 'ARTEFACTS', 'TOUT_ZERO']) for (const forme of ['points', 'niveaux']) {
            expect(tousLesP(corpus + ' · ' + forme + ' · finales')).toEqual(tousLesP(corpus + ' · ' + forme + ' · configurable'));
        }
        // Seul le statut de l'export change.
        expect(champ('BASE · points · configurable', '2000001', 'export')[1]).toBe('provisoire');
        expect(champ('BASE · points · finales', '2000001', 'export')[1]).toBe('final');
    });

    it('un « non remis » enregistré à 0 compte 0 ; une copie non recevable vaut 0, la terminale aussi', () => {
        // 2000003 : (75 × 20 + 0 × 15 + 70 × 40) / 75 = 57,33.
        expect(p('BASE · points · configurable', '2000003')).toBe(0.5733333333333334);
        // 2000004 : (0 × 10 + 77 × 15 + 69 × 20 + 0 × 15 + 0 × 40) / 100 = 25,35.
        expect(p('BASE · points · configurable', '2000004')).toBe(0.2535);
    });

    it('une reprise qui compte remplace l\'originale ; une reprise en brouillon laisse compter l\'originale', () => {
        expect(champ('BASE · points · configurable', '2000005', 'comptees')).toEqual(['P1', 'P2', 'T']);
        const recit = champ('BASE · points · configurable', '2000005', 'recit').join('\n');
        expect(recit).toContain('P1|c|83|');
        expect(recit).toContain('P2|c|62|');
        expect(recit).toContain('P1|r|50|');
    });

    it('les quatre formes de pratique rendent la même note', () => {
        for (const forme of ['points', 'niveaux']) for (const autre of ['configurable', 'gabarit', 'forme-config']) {
            expect(tousLesP('BASE · ' + forme + ' · ' + autre)).toEqual(tousLesP('BASE · ' + forme + ' · codee'));
        }
    });

    it('le double verrou : l\'examen sous 60 plafonne à 55, la terminale sous 50 à 45 ; au seuil, le verrou « < » ne mord pas', () => {
        expect(p('BASE · points · verrou-double', '2000009')).toBe(0.55);    // examen à 58
        expect(p('BASE · points · verrou-double', '2000010')).toBe(0.45);    // examen à 60, terminale à 45
        expect(champ('BASE · points · verrou-double', '2000010', 'plafond')).toEqual({ moyenneOriginale: 67.5 });
        expect(p('BASE · points · verrou-assistant', '2000010')).toBe(0.675);
        expect(p('BASE · points · verrou-gabarit', '2000010')).toBe(0.5);    // « <= 60 » mord au seuil
        expect(tousLesP('BASE · points · verrou-inerte')).toEqual(tousLesP('BASE · points · configurable'));
    });

    it('des jetons de reprise rendent la pratique hybride À L\'ÉCRAN ; son calcul reste celui de la cumulative', () => {
        expect(CONSTANTES.cas['BASE · points · jetons-reprise'].pratique.famille).toEqual(['sommative', 'standards', 'HYB', 'reprise']);
        expect(CONSTANTES.cas['BASE · points · jetons-delai'].pratique.famille).toEqual(['sommative', 'sommative', 'CUM', 'tout-compte']);
        expect(CONSTANTES.cas['BASE · points · jetons-reprise'].pratique.code).toBe('SOM');
        for (const variante of ['jetons-reprise', 'jetons-plat', 'jetons-delai', 'jetons-refuses']) {
            expect(tousLesP('BASE · points · ' + variante)).toEqual(tousLesP('BASE · points · configurable'));
        }
    });

    it('des productions écartées et les restes d\'une sélection ne changent rien à une cumulative', () => {
        for (const variante of ['exclues', 'restes']) {
            expect(tousLesP('BASE · niveaux · ' + variante)).toEqual(tousLesP('BASE · niveaux · configurable'));
        }
        expect(CONSTANTES.cas['BASE · points · restes'].pratique.famille).toEqual(['sommative', 'sommative', 'CUM', 'tout-compte']);
    });

    it('une pondération absente ou mal écrite pèse 1 ; toutes à 0, la note ne se construit pas', () => {
        // VIDES, 2000001 : P3 à « 25 », les quatre autres à 1 : (72 + 85 + 64 × 25 + 90 + 88) / 29.
        expect(p('VIDES · points · codee', '2000001')).toBe(0.6672413793103448);
        expect(p('TOUT_ZERO · points · codee', '2000001')).toBe(null);
        // Une copie dont la production n'existe plus pèse 1 : seule, elle fait la note.
        expect(p('TOUT_ZERO · points · codee', '2000009')).toBe(0.66);
    });

    it('la clé de méthode d\'une cumulative de bibliothèque est « moyenne_ponderee » ; le profil détaillé ne la calcule pas', () => {
        expect(CONSTANTES.cas['BASE · points · configurable'].pratique.methodeCle).toBe('moyenne_ponderee');
        expect(CONSTANTES.cas['BASE · points · gabarit'].pratique.methodeCle).toBe('moyenne_ponderee');
        for (const nom of Object.keys(CONSTANTES.cas)) for (const da of DAS) expect(champ(nom, da, 'profil')).toBe(null);
    });
});

/*
 * JOURNAL DES BREAK-TESTS — 4 déc. 2026, sur le calcul d'avant le lot (origin/main `d6bdb485d`), une mutation à la
 * fois, source restaurée après chacune. Le nombre est celui des essais rouges sur 109.
 *
 * | Mutation                                                              | Rouges |
 * |-----------------------------------------------------------------------|--------|
 * | Chaque copie au poids de 1 (la pondération ignorée)                   | 96     |
 * | Une pondération de 0 lue comme absente (pèse 1)                       | 96     |
 * | Une pondération absente pèse 0                                        | 96     |
 * | Une copie « non remis » sort de la moyenne                            | 84     |
 * | Une production non recevable garde sa note                                 | 84     |
 * | La même moyenne sous une autre forme (chaque terme divisé)            | 84     |
 * | La note du récit sans passer par l'indice (pas de × 100)              | 54     |
 * | Le récit dans l'ordre de stockage (plus par date)                     | 84     |
 * | La diagnostique entre dans la note                                    | 96     |
 * | Verrou : « < » lu « <= »                                              | 6      |
 * | Verrou : le titre comparé sans normaliser                             | 2      |
 * | Verrou : seul le premier s'applique                                   | 10     |
 * | Le plafond du verrou absent du récit                                  | 22     |
 *
 * ⚠ Deux contraintes pour le calcul unique, que ces rouges établissent : l'ORDRE DES OPÉRATIONS (la somme des notes
 * pondérées, puis une seule division) et le passage de la note par l'indice (÷ 100, puis × 100 dans le récit) : une
 * forme algébriquement égale change le dernier chiffre.
 */
