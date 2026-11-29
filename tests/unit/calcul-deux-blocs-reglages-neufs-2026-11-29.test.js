import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

// CALCUL HYBRIDE UNIQUE, TEMPS 4 (29 nov. 2026) — LES RÉGLAGES QUI PEUVENT PRODUIRE UNE NOTE NEUVE.
//
// Le banc d'équivalence du 28 nov. fige les notes des pratiques d'AVANT le lot. Ce banc-ci juge ce qu'aucune pratique
// d'avant ne porte, et qui ne s'écrit qu'au geste de l'enseignant·e dans la fiche :
//   A · la règle du bloc Sélection quand les deux blocs sont actifs (`categories.selection.regle`) ;
//   B · la répartition du bloc Obligatoires (`categories.obligatoires.repartition`), et sa condition (décision 2 du
//       29 nov. : chaque production du bloc porte une pondération non nulle, jamais avec des artefacts) ;
//   C · ce que vaut une production non remise (`categories.obligatoires.nonRemise`, décision 1 du 29 nov.) ;
//   D · la famille, qui lit le même modèle ;
//   E · une production à pondération 0 : ce que le calcul en fait dans chaque bloc (mesure demandée le 29 nov.).
//
// Toutes les valeurs attendues sont calculées À LA MAIN dans les commentaires ; aucune ne vient du code jugé.
//
// Break-tests (29 nov. 2026, source restaurée après chacun) : voir le rapport du lot, § break-tests.

const win = chargerScript('js/pratiques/pratique-registre.js', {
    db: { getSync: (k, d) => (d !== undefined ? d : null), setSync() {} }, cle: (k) => k, obtenirDonneesSelonMode: () => []
});

// Sans artefact. Quatre productions de la Sélection, deux obligatoires. Les pondérations propres somment à 100.
const prod = (id, numero, categorie, ponderation, type = 'travail') => ({ id, titre: id, type, numero, categorie, ponderation });
const PRODUCTIONS = [
    prod('S1', 1, 'selection', 10), prod('S2', 2, 'selection', 10), prod('S3', 3, 'selection', 20), prod('S4', 4, 'selection', 20),
    prod('O1', 5, 'obligatoire', 10), prod('O2', 6, 'obligatoire', 30)
];
const NOTES = { S1: 90, S2: 60, S3: 70, S4: 80, O1: 50, O2: 90 };
const copies = (sauf = []) => Object.keys(NOTES).filter(id => !sauf.includes(id))
    .map(id => ({ id: 'E-' + id, productionId: id, noteFinale: NOTES[id], verrouillee: true }));

const deuxBlocs = (selection = {}, obligatoires = {}) => ({
    portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 6 },
    categories: {
        actif: true,
        selection: Object.assign({ nombreARetenir: 2, ponderation: 65 }, selection),
        obligatoires: Object.assign({ ponderation: 35 }, obligatoires)
    }
});
const toutes = (obligatoires) => ({ portfolio: { methodeSelection: 'tous', nombreARetenir: 4 }, categories: obligatoires ? { actif: false, obligatoires } : undefined });

function calculer(config, { finale = false, sauf = [], productions = PRODUCTIONS } = {}) {
    return win.calculerNoteDeuxBlocs(win.lireModeleDeuxBlocs(config), {
        copies: copies(sauf), productions, idsPool: productions.map(p => p.id), terminalId: null, estFinale: finale
    });
}
const ids = (r) => r.artefactsRetenus.map(e => e.productionId);

describe('A · la règle du bloc Sélection, les deux blocs actifs', () => {
    // Obligatoires à parts égales : (50 + 90) / 2 = 70.
    it('sans réglage, les N meilleures (la lecture d\'avant le lot)', () => {
        const r = calculer(deuxBlocs());
        expect(ids(r)).toEqual(['S1', 'S4', 'O1', 'O2']);                       // 90, 80
        expect(r.moyennePortfolio).toBeCloseTo((85 * 65 + 70 * 35) / 100, 10);   // 79,75
        expect(win.lireModeleDeuxBlocs(deuxBlocs()).selection.regle).toBe('meilleurs');
    });
    it('« recents » : les N plus récentes de la Sélection, par numéro de production', () => {
        const r = calculer(deuxBlocs({ regle: 'recents' }));
        expect(ids(r)).toEqual(['S4', 'S3', 'O1', 'O2']);                       // numéros 4 et 3 : 80, 70
        expect(r.moyennePortfolio).toBeCloseTo((75 * 65 + 70 * 35) / 100, 10);   // 73,25
    });
    it('« recents-meilleurs » : la meilleure moitié de la Sélection, puis les plus récentes de cette moitié', () => {
        // Moitié de 4 = 2 meilleures : S1 (90), S4 (80). La plus récente des deux : S4.
        const r = calculer(deuxBlocs({ regle: 'recents-meilleurs', nombreARetenir: 1 }));
        expect(ids(r)).toEqual(['S4', 'O1', 'O2']);
        expect(r.moyennePortfolio).toBeCloseTo((80 * 65 + 70 * 35) / 100, 10);   // 76,5
    });
    it('la règle ne touche pas le bloc Obligatoires : ses deux productions comptent toujours', () => {
        ['meilleurs', 'recents', 'recents-meilleurs'].forEach(regle => {
            expect(ids(calculer(deuxBlocs({ regle }))).slice(-2)).toEqual(['O1', 'O2']);
        });
    });
});

describe('B · la répartition du bloc Obligatoires', () => {
    it('« selon la pondération » : moyenne pondérée par la pondération de chaque production', () => {
        // (50 × 10 + 90 × 30) / 40 = 80.
        const r = calculer(deuxBlocs({}, { repartition: 'ponderation' }));
        expect(r.blocs.obligatoires.repartition).toBe('ponderation');
        expect(r.blocs.obligatoires.moyenne).toBeCloseTo(80, 10);
        expect(r.moyennePortfolio).toBeCloseTo((85 * 65 + 80 * 35) / 100, 10);   // 83,25
    });
    it('notes finales, une obligatoire non remise : elle vaut 0 au poids de SA pondération', () => {
        // O1 (pondération 10) non remise : (90 × 30) / 40 = 67,5.
        const r = calculer(deuxBlocs({}, { repartition: 'ponderation' }), { finale: true, sauf: ['O1'] });
        expect(r.blocs.obligatoires.moyenne).toBeCloseTo(67.5, 10);
        expect(r.moyennePortfolio).toBeCloseTo((85 * 65 + 67.5 * 35) / 100, 10);   // 78,875
    });
    it('notes provisoires, la même non-remise est ignorée', () => {
        const r = calculer(deuxBlocs({}, { repartition: 'ponderation' }), { sauf: ['O1'] });
        expect(r.blocs.obligatoires.moyenne).toBeCloseTo(90, 10);
    });
    it('DÉCISION 2 · une production du bloc à pondération nulle : le bloc compte à parts égales', () => {
        const productions = PRODUCTIONS.map(p => (p.id === 'O1' ? Object.assign({}, p, { ponderation: 0 }) : p));
        const r = calculer(deuxBlocs({}, { repartition: 'ponderation' }), { productions });
        expect(r.blocs.obligatoires.repartition).toBe('egales');
        expect(r.blocs.obligatoires.moyenne).toBeCloseTo(70, 10);
        expect(win.repartitionSelonPonderationPossible(productions.filter(p => p.categorie === 'obligatoire'))).toBe(false);
    });
    it('DÉCISION 2 · une pondération absente, ou un artefact dans le bloc : à parts égales aussi, jamais 0 ÷ 0', () => {
        const sansPonderation = PRODUCTIONS.map(p => { const q = Object.assign({}, p); if (p.id === 'O2') delete q.ponderation; return q; });
        expect(calculer(deuxBlocs({}, { repartition: 'ponderation' }), { productions: sansPonderation }).blocs.obligatoires.repartition).toBe('egales');
        const artefacts = PRODUCTIONS.map(p => Object.assign({}, p, { type: 'artefact-portfolio', ponderation: 0 }));
        const r = calculer(deuxBlocs({}, { repartition: 'ponderation' }), { productions: artefacts });
        expect(r.blocs.obligatoires.repartition).toBe('egales');
        expect(Number.isNaN(r.moyennePortfolio)).toBe(false);
        expect(r.moyennePortfolio).toBeCloseTo(79.75, 10);
        // Un artefact qui porterait une pondération (un reste) ne rend pas le réglage possible.
        expect(win.repartitionSelonPonderationPossible([{ type: 'artefact-portfolio', ponderation: 20 }])).toBe(false);
        expect(win.repartitionSelonPonderationPossible([])).toBe(false);
    });
    it('un bloc Obligatoires SEUL, selon la pondération : la moyenne pondérée de tout le pool', () => {
        // (90×10 + 60×10 + 70×20 + 80×20 + 50×10 + 90×30) / 100 = 77.
        const r = calculer(toutes({ repartition: 'ponderation', nonRemise: 'zero' }));
        expect(r.moyennePortfolio).toBeCloseTo(77, 10);
        expect(ids(r)).toEqual(['S1', 'S2', 'S3', 'S4', 'O1', 'O2']);
    });
});

describe('C · DÉCISION 1 · une production non remise, quand tout compte', () => {
    it('une pratique « Toutes » DÉJÀ CRÉÉE (sans réglage) : la non-remise est ignorée, même en notes finales', () => {
        // (90 + 60 + 70 + 80 + 90) / 5 = 78.
        const modele = win.lireModeleDeuxBlocs(toutes());
        expect(modele.obligatoires.nonRemise).toBe('ignoree');
        expect(modele.selection).toBeNull();
        expect(calculer(toutes(), { finale: true, sauf: ['O1'] }).moyennePortfolio).toBeCloseTo(78, 10);
    });
    it('une pratique NEUVE où tout compte (réglage « zero ») : la non-remise vaut 0 une fois les notes finales cochées', () => {
        // (90 + 60 + 70 + 80 + 0 + 90) / 6 = 65.
        const config = toutes({ nonRemise: 'zero' });
        expect(calculer(config, { finale: true, sauf: ['O1'] }).moyennePortfolio).toBeCloseTo(65, 10);
        // En notes provisoires, elle reste ignorée : 78.
        expect(calculer(config, { finale: false, sauf: ['O1'] }).moyennePortfolio).toBeCloseTo(78, 10);
    });
    it('notes finales, réglage « zero », aucune copie : le pool vaut 0 (une note existe) ; « ignoree » : aucune note', () => {
        const tout = Object.keys(NOTES);
        expect(calculer(toutes({ nonRemise: 'zero' }), { finale: true, sauf: tout }).moyennePortfolio).toBe(0);
        expect(calculer(toutes(), { finale: true, sauf: tout }).moyennePortfolio).toBeNull();
    });
    it('les deux blocs : sans réglage, la non-remise vaut 0 (la lecture d\'avant) ; « ignoree » la retire', () => {
        // Sans réglage : (0 + 90) / 2 = 45. Ignorée : 90.
        expect(calculer(deuxBlocs(), { finale: true, sauf: ['O1'] }).blocs.obligatoires.moyenne).toBeCloseTo(45, 10);
        expect(calculer(deuxBlocs({}, { nonRemise: 'ignoree' }), { finale: true, sauf: ['O1'] }).blocs.obligatoires.moyenne).toBeCloseTo(90, 10);
    });
    it('une valeur inconnue du réglage se lit comme l\'absence de réglage', () => {
        expect(win.lireModeleDeuxBlocs(toutes({ nonRemise: 'autre' })).obligatoires.nonRemise).toBe('ignoree');
        expect(win.lireModeleDeuxBlocs(deuxBlocs({}, { nonRemise: 'autre', repartition: 'autre' })).obligatoires)
            .toMatchObject({ nonRemise: 'zero', repartition: 'egales' });
    });
});

describe('D · la famille lit le même modèle', () => {
    const famille = (configuration) => win.familleDeduiteDeLaPratique({ type: 'standards', configuration }).code;
    it('« Toutes », avec ou sans le réglage de la non-remise : cumulative (aucun bloc Sélection)', () => {
        expect(famille(toutes())).toBe('SOM');
        expect(famille(toutes({ nonRemise: 'zero', repartition: 'ponderation' }))).toBe('SOM');
    });
    it('un bloc Sélection actif, seul ou avec les Obligatoires, quelle que soit sa règle : hybride', () => {
        expect(famille({ portfolio: { methodeSelection: 'recents' } })).toBe('STD');
        expect(famille(deuxBlocs({ regle: 'recents-meilleurs' }))).toBe('STD');
    });
});

describe('E · MESURE · une production à pondération 0 (décision en attente depuis le 28 nov., 8 h 59)', () => {
    // Aujourd'hui, la pondération propre n'est lue NULLE PART par ce calcul, sauf sous « selon la pondération ».
    const zero = PRODUCTIONS.map(p => (['S1', 'O1'].includes(p.id) ? Object.assign({}, p, { ponderation: 0 }) : p));
    it('bloc Sélection : elle est retenue comme les autres (S1, pondération 0, est la meilleure : retenue)', () => {
        expect(ids(calculer(deuxBlocs(), { productions: zero }))).toContain('S1');
    });
    it('bloc Obligatoires à parts égales : elle compte comme les autres', () => {
        expect(calculer(deuxBlocs(), { productions: zero }).blocs.obligatoires.moyenne).toBeCloseTo(70, 10);
    });
    it('bloc Obligatoires « selon la pondération » : sa présence fait retomber le bloc à parts égales (décision 2)', () => {
        expect(calculer(deuxBlocs({}, { repartition: 'ponderation' }), { productions: zero }).blocs.obligatoires.repartition).toBe('egales');
    });
});
