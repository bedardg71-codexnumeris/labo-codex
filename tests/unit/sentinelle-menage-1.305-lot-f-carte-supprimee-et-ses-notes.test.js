import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

// SENTINELLE — 1.305, LOT F : SUPPRIMER UNE CARTE SUPPRIME SES NOTES DE SÉANCE.
// Décision de Grégoire, 27 déc. 2026 (« oui, on supprime »). Rapport : plans de travail/RAPPORT-2026-12-27-menage-du-code.md.
//
// LE DÉFAUT. Les notes d'une leçon vivent hors de la carte, dans `planification_seances`, sous `<carte>::<leçon>`.
// Supprimer la carte les laissait en base : plus aucun écran ne pouvait les montrer ni les retirer.
//
// Sentinelle COMPORTEMENTALE : le vrai module, un faux stockage. Données fictives.
//
// BREAK-TEST (27 déc. 2026) : jouée sur le lot E (83e64f9eb), les essais 1, 2 et 4 rougissent (les notes restent).

const CARTES = 'a2026_planification_mindmap', SEANCES = 'a2026_planification_seances';
const carte = () => ({ compteur: 1, compteurLiens: 0, liens: [], noeuds: [{ id: 'planif-noeud_1', type: 'lecon', titre: 'Leçon', enfants: [], metadata: {} }] });

function monter(options) {
    options = options || {};
    const store = {
        [CARTES]: {
            index: { active: 'carte_1', compteurCartes: 10, cartes: ['carte_1', 'carte_2', 'carte_10'].map((id) => ({ id, nom: 'Carte ' + id })) },
            cartes: { carte_1: carte(), carte_2: carte(), carte_10: carte() }
        },
        [SEANCES]: {
            'carte_1::planif-noeud_1': { notes: 'Lire le chapitre 2.' },
            'carte_1::planif-noeud_3': { notes: 'Retour sur la rédaction.' },
            'carte_2::planif-noeud_1': { notes: 'Une autre carte.' },
            'carte_10::planif-noeud_1': { notes: 'Une carte dont l\'identifiant commence pareil.' }
        },
        h2026_planification_seances: { 'carte_1::planif-noeud_1': { notes: 'Un autre trimestre.' } }
    };
    if (options.sansNotes) delete store[SEANCES];
    const ecritures = [];
    const db = {
        getSync: (k, d) => (k in store ? JSON.parse(JSON.stringify(store[k])) : (d !== undefined ? d : null)),
        setSync: (k, v) => { ecritures.push(k); store[k] = JSON.parse(JSON.stringify(v)); }
    };
    const win = {};
    if (options.clos) win.refuserSiTrimestreClos = () => true;
    chargerScript('js/planification-donnees.js', { db, cle: (k) => 'a2026_' + k, cleSource: (k, t) => t + '_' + k, echapperHtml: (t) => String(t ?? '') }, win);
    return { donnees: win.planificationDonnees, store, ecritures };
}

describe('1.305, lot F · supprimer une carte supprime ses notes de séance', () => {

    it('1. la carte part, et toutes ses notes avec elle', () => {
        const { donnees, store } = monter();
        donnees.supprimerCarte('carte_1');
        expect(Object.keys(store[CARTES].cartes)).toEqual(['carte_2', 'carte_10']);
        expect(Object.keys(store[SEANCES]).filter((k) => k.startsWith('carte_1::'))).toEqual([]);
    });

    it('2. les notes des autres cartes ne bougent pas : ni une voisine, ni `carte_10` dont l\'identifiant commence pareil, ni un autre trimestre', () => {
        const { donnees, store } = monter();
        donnees.supprimerCarte('carte_1');
        expect(store[SEANCES]).toEqual({
            'carte_2::planif-noeud_1': { notes: 'Une autre carte.' },
            'carte_10::planif-noeud_1': { notes: 'Une carte dont l\'identifiant commence pareil.' }
        });
        expect(store.h2026_planification_seances).toEqual({ 'carte_1::planif-noeud_1': { notes: 'Un autre trimestre.' } });
    });

    it('3. trimestre clos : la suppression est refusée, la carte ET ses notes restent', () => {
        const { donnees, store, ecritures } = monter({ clos: true });
        donnees.supprimerCarte('carte_1');
        expect(Object.keys(store[CARTES].cartes)).toContain('carte_1');
        expect(Object.keys(store[SEANCES])).toHaveLength(4);
        expect(ecritures).toEqual([]);
    });

    it('4. une carte sans note, ou aucune note du tout : la carte part, rien d\'autre n\'est écrit', () => {
        const sans = monter({ sansNotes: true });
        sans.donnees.supprimerCarte('carte_1');
        expect(sans.ecritures).toEqual([CARTES]);
        expect(SEANCES in sans.store).toBe(false);

        const avec = monter();
        avec.donnees.supprimerCarte('carte_1');
        expect(avec.ecritures).toEqual([CARTES, SEANCES]);
        avec.ecritures.length = 0;
        avec.donnees.supprimerCarte('carte_2');
        avec.donnees.supprimerCarte('carte_10');
        expect(avec.store[SEANCES]).toEqual({});
    });
});
