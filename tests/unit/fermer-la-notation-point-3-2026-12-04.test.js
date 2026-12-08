/**
 * BANC (4 déc. 2026) — FERMER LA NOTATION, POINT 3 : « UTILISER CE BLOC » RANGE TOUT LE TRIMESTRE, ET L'ANNONCE LE DIT.
 *
 * Mesure de l'inventaire : une pratique sert tous les groupes-cours du trimestre qui la désignent, donc parfois plusieurs
 * cours. Le rangement s'écrit dans la pratique seule (jamais sur une production). Ce banc prouve, sur le vrai calcul,
 * POURQUOI le rangement reste entier : limité au cours ouvert, il sortirait de la note les productions de l'autre cours.
 * Puis il juge la phrase proposée (MOT PROPOSÉ 2026-12-04), que lit l'enseignant·e dans l'annonce.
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

const prod = (id, coursId, numero) => ({ id, titre: 'Travail ' + id, type: 'travail', coursId, numero, ponderation: 10 });
const COURS_A = ['A1', 'A2', 'A3'].map((id, i) => prod(id, 'cours-A', i + 1));
const COURS_B = ['B1', 'B2'].map((id, i) => prod(id, 'cours-B', i + 1));
const TRIMESTRE = COURS_A.concat(COURS_B);
// Une pratique à un seul bloc (« les 2 meilleures »), désignée par un groupe du cours A et un groupe du cours B.
const UN_BLOC = { portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 2 } };
const aDeuxBlocs = (rangement) => ({ portfolio: { methodeSelection: 'hybride', nombreARetenir: 2 },
    categories: { actif: true, selection: { nombreARetenir: 2, ponderation: 65, regle: 'meilleurs' }, obligatoires: { ponderation: 35, repartition: 'egales', nonRemise: 'zero' }, rangement } });

/** La note du portfolio d'un·e étudiant·e d'un cours, sur le vrai calcul. */
function note(config, productions, notes) {
    const copies = productions.map(p => ({ id: 'E-' + p.id, productionId: p.id, noteFinale: notes[p.id], verrouillee: true }));
    const idsPool = win.obtenirArtefactsIdsPoolStd(productions, null, config);
    return win.calculerNoteDeuxBlocs(win.lireModeleDeuxBlocs(config), { copies, productions, idsPool, terminalId: null, estFinale: false }).moyennePortfolio;
}
const NOTES_B = { B1: 70, B2: 90 };

describe('Point 3 · le rangement écrit par « Utiliser ce bloc » couvre tout le trimestre, dans la pratique seule', () => {
    const plan = F.planActiverSecondBloc(UN_BLOC, TRIMESTRE);

    it('le plan range les productions des DEUX cours dans le bloc d\'origine', () => {
        expect(plan.blocOrigine).toBe('selection');
        expect(plan.rangement).toEqual({ A1: 'selection', A2: 'selection', A3: 'selection', B1: 'selection', B2: 'selection' });
    });

    it('le plan ne touche aucune production (pur : les objets reçus sont inchangés)', () => {
        const avant = JSON.stringify(TRIMESTRE);
        F.planActiverSecondBloc(UN_BLOC, TRIMESTRE);
        expect(JSON.stringify(TRIMESTRE)).toBe(avant);
    });

    it('la note du cours B ne bouge pas quand le second bloc est activé depuis le cours A : (70 + 90) ÷ 2 = 80', () => {
        expect(note(UN_BLOC, COURS_B, NOTES_B)).toBe(80);
        expect(note(aDeuxBlocs(plan.rangement), COURS_B, NOTES_B)).toBe(80);
    });

    it('LA RAISON DU RANGEMENT ENTIER : limité au cours ouvert, il laisserait le cours B sans note', () => {
        const partiel = Object.fromEntries(COURS_A.map(p => [p.id, 'selection']));
        expect(note(aDeuxBlocs(partiel), COURS_B, NOTES_B)).toBeNull();
    });
});

describe('Point 3 · l\'annonce dit ce que le geste a rangé (MOT PROPOSÉ 2026-12-04)', () => {
    const duCours = [{ id: 'A1', titre: 'Travail A1' }, { id: 'A2', titre: 'Travail A2' }];
    const dire = (plan) => { const a = F.annonceSecondBloc(plan); return a && sansInsecables(a.detail); };

    it('aucune production d\'un autre cours : les mots d\'avant, inchangés', () => {
        expect(dire({ rangees: duCours, blocOrigine: 'selection' })).toBe('2 productions rangées dans le bloc Sélection : « Travail A1 » et « Travail A2 ».');
        expect(dire({ rangees: duCours, blocOrigine: 'selection', ailleurs: 0 })).toBe('2 productions rangées dans le bloc Sélection : « Travail A1 » et « Travail A2 ».');
    });

    it('des productions d\'autres cours : une phrase de plus, qui nomme le bloc et la pratique', () => {
        expect(dire({ rangees: duCours, blocOrigine: 'selection', ailleurs: 2 })).toBe('2 productions rangées dans le bloc Sélection : « Travail A1 » et « Travail A2 ». '
            + 'Les 2 productions des autres cours du trimestre sont aussi rangées dans le bloc Sélection de cette pratique.');
        expect(dire({ rangees: duCours, blocOrigine: 'obligatoires', ailleurs: 1 })).toBe('2 productions rangées dans le bloc Obligatoires : « Travail A1 » et « Travail A2 ». '
            + 'La production d\'un autre cours du trimestre est aussi rangée dans le bloc Obligatoires de cette pratique.');
    });

    it('rien dans le cours ouvert, mais des productions ailleurs : l\'annonce existe (le geste a écrit)', () => {
        expect(F.annonceSecondBloc({ rangees: [], blocOrigine: 'selection', ailleurs: 3 })).toEqual({ titre: 'Les deux blocs sont utilisés',
            detail: 'Les 3 productions des autres cours du trimestre sont aussi rangées dans le bloc Sélection de cette pratique.' });
        expect(F.annonceSecondBloc({ rangees: [], blocOrigine: 'selection', ailleurs: 0 })).toBeNull();
    });

    it('le compte de l\'annonce est celui du rangement écrit : cours ouvert + autres cours = toutes les productions rangées', () => {
        const plan = F.planActiverSecondBloc(UN_BLOC, TRIMESTRE);
        const ouvert = plan.rangees.filter(r => COURS_A.some(p => p.id === r.id));
        expect([ouvert.length, plan.rangees.length - ouvert.length, Object.keys(plan.rangement).length]).toEqual([3, 2, 5]);
    });
});

/* BREAK-TEST (4 déc. 2026 ; source restaurée après chacun) :
 *   1. `rangementDeDepart` ne garde que le premier cours (`_productionsParCours(...).slice(0, 1)`), js/pratiques/fiche-deux-blocs.js
 *      → rouges : « le plan range les productions des DEUX cours », « la note du cours B ne bouge pas », « le compte de l'annonce ».
 *   2. `annonceSecondBloc` ignore `plan.ailleurs` (`const ailleurs = 0`)
 *      → rouges : « des productions d'autres cours », « rien dans le cours ouvert ».
 */
