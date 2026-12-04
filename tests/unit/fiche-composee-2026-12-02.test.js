/**
 * LA FICHE D'UNE PRATIQUE SE COMPOSE SELON LES CHOIX QU'ON Y FAIT (décision de Grégoire, 2 déc. 2026).
 * Inventaire : plans de travail/INVENTAIRE-2026-12-02-composition-de-la-fiche.md ; rapport : RAPPORT-2026-12-02-fiche-composee.md.
 * Ce que la vraie page montre, forme par forme et au toucher : tests/integration/fiche-composee-2026-12-02.spec.js.
 *
 *   A  les cartes communes de chaque forme (fonction pure) : un réglage sans objet est caché, un réglage utile reste ;
 *   B  la chaîne des étapes : « Pondération » part pour une cumulative en points ; « Échelle » lit l'échelle comme le calcul ;
 *   C  l'état des deux blocs posé à l'ouverture : ce que la pratique porte, sinon l'état vierge, jamais un reste ;
 *   D  le lot n'ajoute aucun réglage et ne touche à aucun champ enregistré.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { RACINE, chargerAvecInterne } from './_helpers/bac-suivi.js';
import { tranche } from './_helpers/tranche.js';

const lire = (chemin) => readFileSync(path.join(RACINE, chemin), 'utf8');
const NOMS = ['compositionFicheMat', 'echelleChoisieDeLaPratique', 'etatDeuxBlocsAPoserMat', 'etapesChainePratique'];
const F = (() => {
    const win = { NOMBRE_A_RETENIR_PAR_DEFAUT: 4, FicheDeuxBlocs: { etatDepuisConfiguration: (config) => ({ luParLeModele: config }) } };
    const db = { getSync: (k, d) => (d !== undefined ? d : null), setSync() {} };
    chargerAvecInterne('js/pratiques-gestion.js', { db, cle: (k) => k, echapperHtml: (t) => String(t), BibliothequeUI: { formaterInspireDe: () => '' },
        formaterPourcentage: (v) => v + ' %',
        document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {} } }, win, NOMS);
    return win.__audit['pratiques-gestion.js'];
})();

/* ================================================================ A */
describe('A · les cartes communes que la fiche montre, forme par forme', () => {
    const FORMES = [
        // forme, ce qui est lu, l'échelle, la structure
        ['CP cumulative en points', { typeCanon: 'sommative', enPoints: true }, false, false],
        ['CG cumulative avec une grille', { typeCanon: 'sommative', enPoints: false }, false, true],
        ['HY hybride en niveaux', { typeCanon: 'standards', enPoints: false }, true, true],
        ['HY hybride en points', { typeCanon: 'standards', enPoints: true }, true, true],
        ['SP spécifications', { typeCanon: 'specifications', enPoints: false }, true, true],
        ['DE dénotation', { typeCanon: 'denotation', enPoints: false }, true, true],
        ['ST par standards', { typeCanon: 'cibles', enPoints: false }, false, true],
        ['aucun type choisi', { typeCanon: '', enPoints: false }, true, true]
    ];
    it.each(FORMES)('%s', (_nom, lu, echelle, structure) => {
        expect(F.compositionFicheMat(lu)).toEqual({ echelle, structure });
    });
    it('« En points » resté coché sous une autre famille ne cache rien : il ne décide que pour une cumulative', () => {
        ['standards', 'specifications', 'denotation', 'cibles'].forEach((typeCanon) => {
            expect([typeCanon, F.compositionFicheMat({ typeCanon, enPoints: true }).structure]).toEqual([typeCanon, true]);
        });
    });
});

/* ================================================================ B */
describe('B · la chaîne des étapes suit la forme', () => {
    const ctx = (plus) => Object.assign({ methode: 'moyenne_ponderee', libelleMethode: 'Cumulative', totalPonderation: 40, idActive: null, methodesAvecEchelle: ['conversion_niveaux'] }, plus);
    const ids = (pratique, contexte) => F.etapesChainePratique(pratique, contexte).map((e) => e.id);

    it('B1 cumulative avec une grille : « Pondération » reste ; en points : elle part', () => {
        expect(ids({ id: 'P1' }, ctx())).toEqual(['methode', 'ponderation', 'groupe-cours']);
        expect(ids({ id: 'P1' }, ctx({ enPoints: true }))).toEqual(['methode', 'groupe-cours']);
    });
    it('B2 « En points » ne retire rien à une hybride : son étape « Échelle » reste', () => {
        expect(ids({ id: 'P2' }, ctx({ methode: 'conversion_niveaux', enPoints: true }))).toEqual(['methode', 'echelle', 'groupe-cours']);
    });
    it('B3 l\'échelle intégrée à la pratique est une échelle choisie (la forme de « Hybride (démo) »)', () => {
        const integree = { id: 'P3', echelle: { type: 'niveaux', niveaux: [{ code: 'M' }] }, configuration: { type: 'standards' } };
        expect(F.echelleChoisieDeLaPratique(integree)).toBe(true);
        expect(F.etapesChainePratique(integree, ctx({ methode: 'conversion_niveaux' }))[1]).toMatchObject({ id: 'echelle', reglee: true, info: 'choisie' });
        expect(F.echelleChoisieDeLaPratique({ config: { echelle: { niveaux: [] } } })).toBe(true);   // la forme `.config` (#712)
    });
    it('B4 une référence à une échelle en est une aussi, où que le calcul la lise', () => {
        expect(F.echelleChoisieDeLaPratique({ configuration: { echelleId: 'E1' } })).toBe(true);
        expect(F.echelleChoisieDeLaPratique({ config: { echelleId: 'E1' } })).toBe(true);
        // La marque `introuvable` ne vaut pas résolution, mais son `echelle_id` reste la référence de dernier recours (#590).
        expect(F.echelleChoisieDeLaPratique({ echelle: { introuvable: true, echelle_id: 'E9' } })).toBe(true);
    });
    it('B5 aucune échelle réellement choisie : la pastille le dit encore', () => {
        [{}, null, { configuration: {} }, { configuration: { echelleId: '' } }, { echelle: { introuvable: true } }].forEach((pratique) => {
            expect([JSON.stringify(pratique), F.echelleChoisieDeLaPratique(pratique)]).toEqual([JSON.stringify(pratique), false]);
        });
        expect(F.etapesChainePratique({ id: 'P4', configuration: {} }, ctx({ methode: 'conversion_niveaux' }))[1]).toMatchObject({ reglee: false, info: 'à choisir' });
    });
});

/* ================================================================ C */
describe('C · les deux blocs posés à l\'ouverture : ce que la pratique porte, jamais un reste', () => {
    const VIERGE = { selection: { actif: false, regle: null, nombre: 4, poids: 65 }, obligatoires: { actif: false, repartition: null, nonRemise: null, poids: 35 } };

    it('C1 une pratique hybride se lit par le modèle du calcul, même sans réglage enregistré', () => {
        expect(F.etatDeuxBlocsAPoserMat({}, true)).toEqual({ luParLeModele: {} });
        expect(F.etatDeuxBlocsAPoserMat(undefined, true)).toEqual({ luParLeModele: {} });
    });
    it('C2 une pratique d\'une autre famille qui porte encore une sélection la retrouve', () => {
        const portfolio = { portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 3 } };
        expect(F.etatDeuxBlocsAPoserMat(portfolio, false)).toEqual({ luParLeModele: portfolio });
        const categories = { categories: { actif: true } };
        expect(F.etatDeuxBlocsAPoserMat(categories, false)).toEqual({ luParLeModele: categories });
    });
    it('C3 une pratique qui n\'a jamais réglé de sélection reçoit l\'état vierge de la page : aucun bloc utilisé', () => {
        expect(F.etatDeuxBlocsAPoserMat({ inscription: 'points', echelleId: 'E1' }, false)).toEqual(VIERGE);
        expect(F.etatDeuxBlocsAPoserMat(null, false)).toEqual(VIERGE);
    });
});

/* ================================================================ D */
describe('D · le lot range ce qui existe : aucun réglage ajouté, aucun champ enregistré touché', () => {
    const page = lire('index.html');
    const fiche = tranche(page, 'id="conteneurEditionPratique"', 'id="mat-accordeon-jetons"');

    it('D1 la question de l\'inscription et celle de la reprise portent le style d\'une question, et gardent leurs mots de l\'écran simple', () => {
        // ↻ 4 déc. 2026 : la question de reprise vit sous « Jetons de reprise » ; la même règle de style la suit.
        expect(fiche).toContain('<legend data-vs-mot="inscription.question"></legend>');
        expect(fiche).not.toContain('<legend data-vs-mot="repriseCompte.question"></legend>');
        expect(page.split('<legend data-vs-mot="repriseCompte.question"></legend>').length - 1).toBe(1);
        expect(lire('styles.css')).toMatch(/#mat-carte-inscription \.deux-blocs-groupe > legend,\n#mat-reprise-compte \.deux-blocs-groupe > legend \{[^}]*font-weight: 600[^}]*text-transform: none/);
    });
    it('D2 les cartes que la composition cache existent toujours dans la page, avec leurs champs', () => {
        ['id="mat-carte-echelle"', 'id="mat-echelle-id"', 'id="mat-carte-structure"', 'id="mat-config-sommative"'].forEach((marque) => expect(fiche).toContain(marque));
    });
    it('D3 l\'enregistrement écrit toujours l\'échelle du champ, caché ou non (cacher n\'efface pas)', () => {
        // ↻ 3 déc. 2026 : sauf pour une échelle intégrée à la pratique, dont l'option n'est pas un id (essai E du banc navigateur).
        expect(lire('js/pratiques-gestion.js')).toContain("if (typeCanon !== 'cibles' && echelleDuMenu !== VALEUR_ECHELLE_INTEGREE_MAT) configurations[index].configuration.echelleId = echelleDuMenu;");
    });
});
