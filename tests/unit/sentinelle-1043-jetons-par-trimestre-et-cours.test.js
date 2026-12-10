/**
 * Sentinelle #1043 — LES JETONS ET LES JUGEMENTS DE DÉNOTATION NE PASSENT NI D'UN TRIMESTRE À L'AUTRE NI D'UN COURS À
 * L'AUTRE (règle de Grégoire, 9 déc. 2026, 18 h 10 : « Les jetons ne sont pas transmissibles d'un trimestre à l'autre
 * ou d'un cours à l'autre. »). Rapport : `plans de travail/RAPPORT-2026-12-10-jetons-par-trimestre-et-cours.md`.
 *
 * Le banc monte le VRAI `js/trimestres.js` (le vrai `cle()`, les trois vraies boucles du démarrage), le VRAI
 * `js/evaluation-jetons.js` et le VRAI `js/pratiques/denotation-jugements.js` sur un même magasin.
 *
 *   A. Les trois boucles du démarrage n'effacent ni ne déplacent les deux anciennes clés (décision du 15 oct.).
 *   B. Deux trimestres ne partagent plus rien. C. Deux cours du même trimestre non plus.
 *   D. L'ancienne clé reste lisible (repli, lecture seule) et intacte ; la note par dénotation ne bouge pas.
 *
 * AVANT LE CODE (mesuré le 10 déc. 2026 sur `3e79f2d5`) : B, C et A rougissent.
 */
import { describe, it, expect, vi } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

const clone = (o) => JSON.parse(JSON.stringify(o));
const DA = '9990001';
const AUTRE = '9990002';
const TRIMESTRES = [{ id: 'a2026', session: 'A', annee: '2026', actif: true }, { id: 'h2027', session: 'H', annee: '2027', actif: false }];
const PRATIQUE = { id: 'PR', type: 'sommative', jetons: { actif: true, nombreDelai: 2, nombreReprise: 2, delaiDuree: 2 } };
const SAISIE = { ciblesAtteintes: { c1: true }, noteFinale: 78, justification: 'banc', date: '2026-12-01' };

function dbDepuisStore(store, ecrites) {
    return {
        getSync: (c, d) => (c in store ? clone(store[c]) : (d !== undefined ? d : null)),
        setSync: (c, v) => { ecrites.push(c); store[c] = clone(v); },
        removeSync: (c) => { ecrites.push('RETRAIT:' + c); delete store[c]; },
        keysSync: () => Object.keys(store),
        get: async (c) => (c in store ? clone(store[c]) : null),
        set: async (c, v) => { ecrites.push(c); store[c] = clone(v); }
    };
}

/** Le banc : un magasin, les trois vrais modules. `aller(trimestre, cours)` change de contexte comme le fait l'application. */
function monter(depart = {}) {
    const store = Object.assign({
        trimestres: clone(TRIMESTRES),
        migration_residus_cles_nues_done: true,
        a2026_pratiquesConfigurables: [clone(PRATIQUE)],
        h2027_pratiquesConfigurables: [clone(PRATIQUE)],
        a2026_evaluationsSauvegardees: [],
        h2027_evaluationsSauvegardees: [],
        infoCours: { id: 'COURS_A' }
    }, clone(depart));
    const ecrites = [];
    const db = dbDepuisStore(store, ecrites);
    const espion = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const win = chargerScript('js/trimestres.js', { db });
    const globaux = {
        db, cle: win.cle, obtenirTrimestreId: win.obtenirTrimestreId,
        obtenirIdPratiqueActive: () => 'PR',
        alert: () => {}, notifications: { erreur() {}, succes() {}, info() {} }
    };
    chargerScript('js/evaluation-jetons.js', globaux, win);
    chargerScript('js/pratiques/denotation-jugements.js', globaux, win);
    espion.mockRestore();
    const aller = (trimestreId, coursId) => {
        store.trimestres.forEach((t) => { t.actif = t.id === trimestreId; });
        store.infoCours = coursId ? { id: coursId } : null;
    };
    return { store, ecrites, win, aller, DEN: win.denotationJugements };
}

const evalAvecDelai = (id, coursId, da = DA) => ({ id, etudiantDA: da, coursId, productionId: 'P_' + id, jetonDelaiApplique: true });
const evalAvecReprise = (id, coursId, da = DA) => ({ id, etudiantDA: da, coursId, productionId: 'P_' + id, jetonRepriseApplique: true, repriseDeId: 'O_' + id });

/* ============================================================== A. LE DÉMARRAGE N'EFFACE PAS L'ANCIENNE CLÉ */
describe('#1043 · A — les deux clés sont au registre, et le démarrage laisse l\'ancienne clé intacte', () => {
    const JETONS = { [DA]: { J1: 1, _historique: [{ jetonId: 'J1', action: 'attribue' }] }, [AUTRE]: {} };
    const JUGEMENTS = { PR_DEN: { [DA]: clone(SAISIE) } };

    it('`cle()` rend les deux clés dans le trimestre actif, sans avertissement', () => {
        const m = monter();
        const espion = vi.spyOn(console, 'warn').mockImplementation(() => {});
        try {
            expect(m.win.cle('jetonsEtudiants')).toBe('a2026_jetonsEtudiants');
            expect(m.win.cle('jugementsDenotation')).toBe('a2026_jugementsDenotation');
            expect(espion.mock.calls.filter((c) => /jetonsEtudiants|jugementsDenotation/.test(String(c[0])))).toEqual([]);
        } finally { espion.mockRestore(); }
    });

    const cas = [
        ['migrerResidusClesNues (drapeau absent)', (m) => { delete m.store.migration_residus_cles_nues_done; m.win.migrerResidusClesNues(); }],
        ['forcerMigration', (m) => { m.win.forcerMigration('a2026'); }],
        ['migrerVersMultiTrimestres (un calendrier nu force la migration)', (m) => { m.store.calendrierComplet = { '2026-08-24': {} }; m.win.migrerVersMultiTrimestres(); }],
        ['migrerVersMultiTrimestres (aucun registre de trimestres)', (m) => {
            delete m.store.trimestres;
            m.store.cadreCalendrier = { session: 'A', annee: '2026', dateDebut: '2026-08-24' };
            m.win.migrerVersMultiTrimestres();
        }]
    ];
    cas.forEach(([nom, geste]) => {
        it(nom + ' : ni effacées, ni réécrites, ni copiées dans le trimestre', () => {
            const m = monter({ jetonsEtudiants: JETONS, jugementsDenotation: JUGEMENTS });
            const espion = vi.spyOn(console, 'warn').mockImplementation(() => {});
            try { geste(m); } finally { espion.mockRestore(); }
            expect(m.store.jetonsEtudiants, 'l\'ancienne clé des jetons').toEqual(JETONS);
            expect(m.store.jugementsDenotation, 'l\'ancienne clé des jugements').toEqual(JUGEMENTS);
            expect(m.ecrites.filter((k) => /jetonsEtudiants|jugementsDenotation/.test(k)), 'aucune écriture sur ces noms').toEqual([]);
        });
    });
});

/* ============================================================== B. DEUX TRIMESTRES */
describe('#1043 · B — deux trimestres ne partagent plus leurs jetons ni leurs jugements', () => {
    it('un jeton attribué en A2026 n\'existe pas en H2027', () => {
        const m = monter();
        expect(m.win.attribuerJetonPersonnalise(DA, 'delai', 'banc')).toBe(true);
        expect(m.win.lireJetonsEtudiant(DA).delai).toBe(1);
        m.aller('h2027', 'COURS_A');
        expect(m.win.lireJetonsEtudiant(DA).delai, 'H2027 ne voit pas le jeton d\'A2026').toBeUndefined();
        expect('jetonsEtudiants' in m.store, 'rien n\'est écrit dans l\'ancienne clé').toBe(false);
    });

    it('un jugement saisi en A2026 n\'existe pas en H2027 (même pratique, même DA, même cours)', () => {
        const m = monter();
        expect(m.DEN.ecrireJugementDenotation('PR_DEN', DA, SAISIE)).toBe(true);
        expect(m.DEN.lireJugementDenotation('PR_DEN', DA)).toMatchObject({ noteFinale: 78 });
        m.aller('h2027', 'COURS_A');
        expect(m.DEN.lireJugementDenotation('PR_DEN', DA), 'H2027 ne voit pas le jugement d\'A2026').toBeNull();
        expect('jugementsDenotation' in m.store, 'rien n\'est écrit dans l\'ancienne clé').toBe(false);
    });

    it('les délais et les reprises se comptent dans le trimestre actif (déjà vrai avant le lot : garde)', () => {
        const m = monter({ a2026_evaluationsSauvegardees: [evalAvecDelai('E1', 'COURS_A'), evalAvecDelai('E2', 'COURS_A')] });
        expect(m.win.compterJetonsUtilises(DA, 'delai')).toBe(2);
        m.aller('h2027', 'COURS_A');
        expect(m.win.compterJetonsUtilises(DA, 'delai')).toBe(0);
    });
});

/* ============================================================== C. DEUX COURS DU MÊME TRIMESTRE */
describe('#1043 · C — deux cours du même trimestre ne partagent plus leurs jetons ni leurs jugements', () => {
    it('les délais pris dans le cours A ne sont pas comptés dans le cours B', () => {
        const m = monter({ a2026_evaluationsSauvegardees: [evalAvecDelai('E1', 'COURS_A'), evalAvecDelai('E2', 'COURS_A')] });
        expect(m.win.compterJetonsUtilises(DA, 'delai'), 'cours A').toBe(2);
        expect(m.win.verifierDisponibiliteJeton(DA, 'delai'), 'cours A : épuisés').toBe(false);
        m.aller('a2026', 'COURS_B');
        expect(m.win.compterJetonsUtilises(DA, 'delai'), 'cours B').toBe(0);
        expect(m.win.verifierDisponibiliteJeton(DA, 'delai'), 'cours B : entiers').toBe(true);
        expect(m.win.obtenirStatutJetonsEtudiant(DA).delai).toMatchObject({ utilises: 0, total: 2, restants: 2 });
    });

    it('les reprises faites dans le cours A ne sont pas comptées dans le cours B', () => {
        const m = monter({ a2026_evaluationsSauvegardees: [evalAvecReprise('R1', 'COURS_A'), evalAvecReprise('R2', 'COURS_A')] });
        expect(m.win.verifierDisponibiliteJeton(DA, 'reprise')).toBe(false);
        m.aller('a2026', 'COURS_B');
        expect(m.win.compterJetonsUtilises(DA, 'reprise')).toBe(0);
        expect(m.win.verifierDisponibiliteJeton(DA, 'reprise')).toBe(true);
    });

    it('le compte se fait dans le cours DEMANDÉ, quel que soit le cours affiché (le geste sur une évaluation)', () => {
        const m = monter({ a2026_evaluationsSauvegardees: [evalAvecDelai('E1', 'COURS_A'), evalAvecDelai('E2', 'COURS_A')] });
        m.aller('a2026', 'COURS_B');
        expect(m.win.compterJetonsUtilises(DA, 'delai', 'COURS_A')).toBe(2);
        expect(m.win.verifierDisponibiliteJeton(DA, 'delai', 'COURS_A')).toBe(false);
    });

    it('une évaluation d\'avant, sans cours, compte dans chaque cours (comme le filtre de cours des lectures)', () => {
        const m = monter({ a2026_evaluationsSauvegardees: [{ id: 'E0', etudiantDA: DA, productionId: 'P0', jetonDelaiApplique: true }] });
        expect(m.win.compterJetonsUtilises(DA, 'delai')).toBe(1);
        m.aller('a2026', 'COURS_B');
        expect(m.win.compterJetonsUtilises(DA, 'delai')).toBe(1);
    });

    it('sans cours actif, tout le trimestre est compté (comme avant)', () => {
        const m = monter({ a2026_evaluationsSauvegardees: [evalAvecDelai('E1', 'COURS_A'), evalAvecDelai('E2', 'COURS_B')] });
        m.aller('a2026', null);
        expect(m.win.compterJetonsUtilises(DA, 'delai')).toBe(2);
    });

    it('un jeton attribué dans le cours A n\'existe pas dans le cours B', () => {
        const m = monter();
        m.win.attribuerJetonPersonnalise(DA, 'delai', 'banc');
        m.aller('a2026', 'COURS_B');
        expect(m.win.lireJetonsEtudiant(DA).delai).toBeUndefined();
        m.win.attribuerJetonPersonnalise(DA, 'delai', 'banc');
        m.win.attribuerJetonPersonnalise(DA, 'delai', 'banc');
        expect(m.win.lireJetonsEtudiant(DA).delai).toBe(2);
        m.aller('a2026', 'COURS_A');
        expect(m.win.lireJetonsEtudiant(DA).delai).toBe(1);
        expect(Object.keys(m.store).filter((k) => k.includes('jetonsEtudiants')).sort())
            .toEqual(['a2026_jetonsEtudiants_c_COURS_A', 'a2026_jetonsEtudiants_c_COURS_B']);
    });

    it('un jugement saisi dans le cours A n\'existe pas dans le cours B (même pratique, même DA)', () => {
        const m = monter();
        m.DEN.ecrireJugementDenotation('PR_DEN', DA, SAISIE);
        m.aller('a2026', 'COURS_B');
        expect(m.DEN.lireJugementDenotation('PR_DEN', DA)).toBeNull();
        m.DEN.ecrireJugementDenotation('PR_DEN', DA, Object.assign({}, SAISIE, { noteFinale: 62 }));
        expect(m.DEN.lireJugementDenotation('PR_DEN', DA).noteFinale).toBe(62);
        m.aller('a2026', 'COURS_A');
        expect(m.DEN.lireJugementDenotation('PR_DEN', DA).noteFinale).toBe(78);
        expect(Object.keys(m.store).filter((k) => k.includes('jugementsDenotation')).sort())
            .toEqual(['a2026_jugementsDenotation_c_COURS_A', 'a2026_jugementsDenotation_c_COURS_B']);
    });
});

/* ============================================================== D. L'ANCIENNE CLÉ : LISIBLE, INTACTE */
describe('#1043 · D — l\'ancienne clé reste lisible en repli et n\'est jamais réécrite', () => {
    const JETONS = { [DA]: { J1: 1, _historique: [{ jetonId: 'J1', action: 'attribue' }] }, [AUTRE]: { J1: 2 } };
    const JUGEMENTS = { PR_DEN: { [DA]: clone(SAISIE), [AUTRE]: Object.assign(clone(SAISIE), { noteFinale: 70 }) } };

    it('tant que rien n\'est écrit, le jugement d\'avant se lit tel quel (la note par dénotation ne bouge pas)', () => {
        const m = monter({ jugementsDenotation: JUGEMENTS });
        expect(m.DEN.lireJugementDenotation('PR_DEN', DA)).toEqual(SAISIE);
        expect(m.DEN.lireJugementDenotation('PR_DEN', AUTRE).noteFinale).toBe(70);
        expect(m.ecrites, 'lire n\'écrit rien').toEqual([]);
    });

    it('écrire un jugement n\'écrit que la clé du cours : l\'ancienne clé reste intacte, l\'autre élève garde le sien', () => {
        const m = monter({ jugementsDenotation: JUGEMENTS });
        m.DEN.ecrireJugementDenotation('PR_DEN', DA, Object.assign({}, SAISIE, { noteFinale: 85 }));
        expect(m.store.jugementsDenotation, 'l\'ancienne clé').toEqual(JUGEMENTS);
        expect(m.ecrites).toEqual(['a2026_jugementsDenotation_c_COURS_A']);
        expect(m.DEN.lireJugementDenotation('PR_DEN', DA).noteFinale).toBe(85);
        expect(m.DEN.lireJugementDenotation('PR_DEN', AUTRE).noteFinale, 'repli par élève : l\'autre lit encore l\'ancienne').toBe(70);
        // La clé du cours ne porte que ce qui y a été écrit : l'ancienne n'y est pas recopiée en bloc.
        expect(m.store.a2026_jugementsDenotation_c_COURS_A).toEqual({ PR_DEN: { [DA]: Object.assign({}, SAISIE, { noteFinale: 85 }) } });
    });

    it('les jetons d\'avant se lisent en repli ; attribuer recopie l\'entrée de l\'élève dans la clé du cours, sans toucher l\'ancienne', () => {
        const m = monter({ jetonsEtudiants: JETONS });
        expect(m.win.lireJetonsEtudiant(DA)).toEqual(JETONS[DA]);
        m.win.attribuerJetonPersonnalise(DA, 'delai', 'banc');
        expect(m.store.jetonsEtudiants, 'l\'ancienne clé').toEqual(JETONS);
        expect(m.win.lireJetonsEtudiant(DA)).toMatchObject({ J1: 1, delai: 1 });
        expect(m.win.lireJetonsEtudiant(AUTRE)).toEqual({ J1: 2 });
        expect(Object.keys(m.store.a2026_jetonsEtudiants_c_COURS_A)).toEqual([DA]);
    });

    it('sans cours actif, lecture et écriture se font dans la clé du trimestre', () => {
        const m = monter({ jugementsDenotation: JUGEMENTS });
        m.aller('a2026', null);
        m.DEN.ecrireJugementDenotation('PR_DEN', DA, Object.assign({}, SAISIE, { noteFinale: 90 }));
        expect(m.ecrites).toEqual(['a2026_jugementsDenotation']);
        expect(m.DEN.lireJugementDenotation('PR_DEN', DA).noteFinale).toBe(90);
        expect(m.store.jugementsDenotation).toEqual(JUGEMENTS);
    });

    it('les saisies d\'une pratique, tous cours du trimestre confondus (l\'éditeur des cibles) : une par élève et par cours', () => {
        const m = monter({ jugementsDenotation: JUGEMENTS });
        m.DEN.ecrireJugementDenotation('PR_DEN', DA, SAISIE);
        m.aller('a2026', 'COURS_B');
        m.DEN.ecrireJugementDenotation('PR_DEN', DA, SAISIE);
        const saisies = m.DEN.saisiesDeLaPratique('PR_DEN');
        // DA : cours A, cours B et l'ancienne clé ; AUTRE : l'ancienne clé. L'éditeur compte des élèves distincts.
        expect(saisies.length).toBe(4);
        expect(saisies.filter((s) => s.da === DA).map((s) => s.source).sort()).toEqual(['COURS_A', 'COURS_B', 'ancienne']);
        expect(saisies.filter((s) => s.da === AUTRE).map((s) => s.source)).toEqual(['ancienne']);
    });
});

/* ============================================================== E. SANS TRIMESTRE ACTIF */
describe('#1043 · E — un espace sans trimestre : tout se lit et s\'écrit comme avant le lot', () => {
    it('le jugement s\'écrit et se relit sous le nom nu, sans suffixe de cours ; un trimestre créé ensuite le lit en repli', () => {
        const m = monter();
        m.store.trimestres.forEach((t) => { t.actif = false; });
        expect(m.win.cle('jugementsDenotation')).toBe('jugementsDenotation');
        expect(m.DEN.ecrireJugementDenotation('PR_DEN', DA, SAISIE)).toBe(true);
        expect(m.ecrites).toEqual(['jugementsDenotation']);
        expect(m.DEN.lireJugementDenotation('PR_DEN', DA).noteFinale).toBe(78);
        expect(m.win.attribuerJetonPersonnalise(DA, 'delai', 'banc')).toBe(true);
        expect(m.store.jetonsEtudiants[DA].delai).toBe(1);
        m.aller('a2026', 'COURS_A');
        expect(m.DEN.lireJugementDenotation('PR_DEN', DA).noteFinale).toBe(78);
        expect(m.win.lireJetonsEtudiant(DA).delai).toBe(1);
    });
});
