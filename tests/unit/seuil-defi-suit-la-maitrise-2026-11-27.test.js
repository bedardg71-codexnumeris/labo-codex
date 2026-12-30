/**
 * Fiche 2 du lot « Suivi » (décisions de Grégoire du 27 nov. 2026, sur la proposition du rapport du lot) — LE SEUIL DE
 * DÉFI D'UN CRITÈRE SUIT LE SEUIL DE MAÎTRISE DE L'ÉCHELLE.
 *   · Sans valeur choisie, le seuil de défi est le seuil de maîtrise de l'échelle, lu à la source de la famille P
 *     (`reperesPerformance`) ; une échelle sans seuil de maîtrise garde 70 %, comme avant.
 *   · Un 0,70 déjà enregistré compte pour laissé par défaut ; toute autre valeur enregistrée est un choix, gardé.
 *   · À l'avenir, seul le champ du seuil de défi l'enregistre (avec sa marque de choix, `defiSpecifiqueChoisi`) :
 *     toucher un autre champ de la page ne l'enregistre plus. Rien n'est réécrit dans les données.
 *
 *   cd tests && npx vitest run unit/seuil-defi-suit-la-maitrise-2026-11-27.test.js
 *
 * Break-test (27 nov. 2026) : sur le code d'avant, A1, A3, B1 à B5, C et D sont rouges.
 *
 * ↻ 1.278 (lot C des traces ; décision de Grégoire du 16 déc. 2026, 13 h 09, Toronto, « voie 2 ») — LE RÉGLAGE EST RETIRÉ.
 * Le seuil de défi, que seul l'indice de persistance (IPB) lit encore, EST le seuil de maîtrise de l'échelle : plus de
 * champ, plus de geste, plus de choix lu. Un choix enregistré avant ce jour reste dans `seuilsInterpretation`, non lu,
 * et rien n'est réécrit (A2, A5, A6, B1, B4). Les cas A2, A5 et B2 à B5 sont réécrits ; C tient le retrait.
 * Break-test (16 déc. 2026) : la branche « un choix compte d'abord » remise dans `seuilDeDefi` → A2 et A5 rouges.
 */
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { chargerScript } from './_helpers/charger-script.js';
import { chargerAvecInterne, monter, storeBase, echelleAReperes, globauxEchelle, copieSurEchelle, RACINE } from './_helpers/bac-suivi.js';
import { tranche } from './_helpers/tranche.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');

/** interpretation-config.js réel, sur un stock ; `maitrise` : ce que rend la source des seuils de P (null : l'échelle n'en porte pas). */
function config(stocke, maitrise) {
    const store = stocke === undefined ? {} : { seuilsInterpretation: clone(stocke) };
    const db = { getSync: (k, d) => (k in store ? clone(store[k]) : (d !== undefined ? d : null)), setSync: (k, v) => { store[k] = clone(v); } };
    const win = { reperesPerformance: () => ({ echelle: {}, suffisance: 65, maitrise, audela: null, passage: 60 }) };
    chargerScript('js/interpretation-config.js', { db }, win);
    return { win, store };
}

describe('fiche 2 · A — la valeur du seuil de défi', () => {
    it('A1 un 0,70 enregistré ne compte pas : le seuil de maîtrise (75)', () => {
        expect(config({ defiSpecifique: 0.70 }, 75).win.obtenirSeuil('defiSpecifique')).toBe(0.75);
    });
    it('A2 ↻ 1.278 : un 0,65 enregistré n\'est plus lu, le seuil de maîtrise (75)', () => {
        expect(config({ defiSpecifique: 0.65 }, 75).win.obtenirSeuil('defiSpecifique')).toBe(0.75);
    });
    it('A3 rien d\'enregistré : le seuil de maîtrise', () => {
        expect(config(undefined, 80).win.obtenirSeuil('defiSpecifique')).toBe(0.8);
    });
    it('A4 une échelle sans seuil de maîtrise : 70 %, comme avant, quoi qui soit enregistré', () => {
        expect(config({ defiSpecifique: 0.70 }, null).win.obtenirSeuil('defiSpecifique')).toBe(0.70);
        expect(config(undefined, null).win.obtenirSeuil('defiSpecifique')).toBe(0.70);
        expect(config({ defiSpecifique: 0.62, defiSpecifiqueChoisi: true }, null).win.obtenirSeuil('defiSpecifique')).toBe(0.70);
    });
    it('A5 ↻ 1.278 : un 70 choisi au champ (marque de choix) n\'est plus lu sous une maîtrise à 75', () => {
        expect(config({ defiSpecifique: 0.70, defiSpecifiqueChoisi: true }, 75).win.obtenirSeuil('defiSpecifique')).toBe(0.75);
    });
    it('A6 lire ne réécrit rien : le choix d\'avant reste dans le stock', () => {
        const { win, store } = config({ defiSpecifique: 0.62, defiSpecifiqueChoisi: true, progressionArtefacts: 0.1, directionRisque: 0.05, nombreProductionsAnalyse: 3,
            interpretation: { excellent: 0.95, bon: 0.9, acceptable: 0.85 } }, 75);
        const avant = clone(store);
        win.obtenirSeuil('defiSpecifique');
        expect(store).toEqual(avant);
    });
    it('A7 le lecteur du choix est parti du code', () => {
        const src = lire('js/interpretation-config.js');
        expect(src).not.toMatch(/function defiEstUnChoix|window\.defiEstUnChoix/);
        expect(tranche(src, 'function seuilDeDefi(', '\n}')).not.toMatch(/seuils|defiSpecifiqueChoisi/);
    });
});

/* ------------------------------------------------------------------ B — la page Suivi › Dépistage */

function fauxDocument(champs) {
    const elems = {};
    for (const [id, valeur] of Object.entries(champs)) {
        let v = String(valeur);
        elems[id] = { checked: false, get value() { return v; }, set value(x) { v = String(x); } };
    }
    return { readyState: 'complete', addEventListener() {}, removeEventListener() {}, getElementById: (id) => elems[id] || null,
        querySelector: () => null, querySelectorAll: () => [], body: { classList: { add() {}, remove() {}, contains() { return false; } } }, _elems: elems };
}

const CHAMPS = { 'v2-seuil-fragile': 85, 'v2-seuil-acceptable': 90, 'v2-seuil-bon': 95, 'v2-pref-fenetre-patterns': 3, 'v2-seuil-progression': 10, 'v2-seuil-risque': 5 };

function page(stocke, { maitrise = 75, champs = {} } = {}) {
    const store = stocke === undefined ? {} : { seuilsInterpretation: clone(stocke) };
    const db = { getSync: (k, d) => (k in store ? clone(store[k]) : (d !== undefined ? d : null)), setSync: (k, v) => { store[k] = clone(v); }, removeSync: (k) => { delete store[k]; } };
    const ecritures = [];
    const win = { addEventListener() {}, removeEventListener() {}, dbReady: false, obtenirTrimestreId: () => 'test', temoinEnregistrement: { nonEnregistre: vi.fn(), enregistre: vi.fn() },
        reperesPerformance: () => ({ echelle: {}, suffisance: 65, maitrise, audela: null, passage: 60 }) };
    const globaux = { db, cle: (k) => k, obtenirDonneesSelonMode: () => [], obtenirPreference: () => null, definirPreference: () => true,
        sauvegarderDonneesSelonMode: (k, v) => { ecritures.push(clone(v)); store[k] = clone(v); return true; },
        ecrireEtAnnoncer: async (k, ecrire) => ecrire(), notifications: { succes() {}, erreur() {}, info() {} }, alert() {} };
    chargerScript('js/interpretation-config.js', globaux, win);
    globaux.obtenirSeuil = win.obtenirSeuil;
    globaux.chargerSeuilsInterpretation = win.chargerSeuilsInterpretation;
    chargerScript('js/profil-etudiant-helpers.js', globaux, win);
    const doc = fauxDocument(Object.assign({}, CHAMPS, champs));
    chargerAvecInterne('js/preferences-v2.js', Object.assign({ document: doc }, globaux), win, ['chargerPreferencesDepuisStorage']);
    return { win, store, doc, ecritures, interne: win.__audit['preferences-v2.js'] };
}

describe('fiche 2 · B — ↻ 1.278 : plus rien n\'enregistre le seuil de défi', () => {
    it('B1 toucher un champ de la page n\'enregistre pas de seuil de défi', () => {
        const b = page(undefined);
        expect(b.win.sauvegarderSeuilsV2()).toBe(true);
        const ecrit = b.ecritures[b.ecritures.length - 1];
        expect(ecrit.defiSpecifiqueChoisi).toBeUndefined();
        expect(ecrit.defiSpecifique === undefined || ecrit.defiSpecifique === 0.70).toBe(true);
        expect(b.win.obtenirSeuil('defiSpecifique')).toBe(0.75);
    });

    it('B2 le geste du champ n\'existe plus', () => {
        const b = page(undefined);
        expect(b.win.sauvegarderSeuilDefiV2).toBeUndefined();
        expect(lire('js/preferences-v2.js')).not.toMatch(/sauvegarderSeuilDefiV2 =|_oublierLeChoixDuDefi|_montrerSeuilDeDefi|v2-seuil-defi|oublierLeDefi/);
    });

    it('B4 « Restaurer » les seuils de détection ne touche pas au choix d\'avant (le stock reste), et il n\'est pas lu', () => {
        const b = page({ defiSpecifique: 0.62, defiSpecifiqueChoisi: true });
        b.win.restaurerSensibiliteFlechesDefautV2();
        expect(b.store.seuilsInterpretation.defiSpecifique).toBe(0.62);
        expect(b.store.seuilsInterpretation.defiSpecifiqueChoisi).toBe(true);
        expect(b.win.obtenirSeuil('defiSpecifique')).toBe(0.75);
    });

    it('B5 l\'ouverture de la page ne réécrit rien', () => {
        const b = page({ defiSpecifique: 0.70 });
        b.interne.chargerPreferencesDepuisStorage();
        expect(b.store.seuilsInterpretation.defiSpecifique).toBe(0.70);
        expect(b.ecritures).toEqual([]);
    });
});

describe('fiche 2 · C — ↻ 1.278 : le champ, son aide et son infobulle sont retirés', () => {
    it('index.html : ni le bloc, ni le champ, ni son libellé', () => {
        const html = lire('index.html');
        expect(html).not.toContain('<!-- Défi spécifique -->');
        expect(html).not.toMatch(/v2-seuil-defi|sauvegarderSeuilDefiV2|depist-seuil-defi/);
        expect(html.replace(/&nbsp;/g, ' ')).not.toContain('Seuil de défi spécifique');
        expect(html).toContain('data-action="restaurerSensibiliteFlechesDefautV2"');
    });
    it('l\'infobulle est partie avec lui', () => {
        expect(lire('js/accompagnement-contenu-hover.js')).not.toContain('depist-seuil-defi');
    });
});

describe('fiche 2 · D — dans le banc du suivi, la vraie source des seuils de P', () => {
    it('une échelle à maîtrise 80 : le seuil de défi vaut 0,80 ; sans seuil de maîtrise, 0,70', () => {
        for (const [maitrise, attendu] of [['M', 0.8], [null, 0.7]]) {
            const echelle = echelleAReperes({ plages: [['I', 0, 64], ['D', 65, 79], ['M', 80, 89], ['E', 90, 100]], maitrise });
            if (!maitrise) delete echelle.seuilMaitrise;
            const store = storeBase();
            store.test_echellesTemplates = [echelle];
            store.test_evaluationsSauvegardees = [copieSurEchelle(echelle)];
            const b = monter(store, { modules: ['js/contexte-qualification.js'], globaux: globauxEchelle(echelle) });
            expect(b.win.obtenirSeuil('defiSpecifique')).toBe(attendu);
        }
    });
});
