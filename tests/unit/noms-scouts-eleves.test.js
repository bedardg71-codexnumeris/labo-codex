/**
 * NOMS SCOUTS (Grégoire, 8 déc. 2026, 17 h 43-17 h 44) — EN MODE ANONYMISÉ, CHAQUE ÉLÈVE PORTE UN NOM SCOUT :
 * le prénom devient un animal qui commence par l'initiale du prénom, le nom de famille une qualité de cet animal
 * qui commence par l'initiale du nom (Mia Testeuse → « Marmotte Tenace »). Initiales devinables : accepté
 * (« un secret de prof »). Les groupes restent des insectes : aucun insecte parmi les animaux.
 *
 * Mesure : modes.js RÉEL, en 'use strict'. Noms fictifs (règle du 22 sept.).
 *
 *   cd tests && npx vitest run unit/noms-scouts-eleves.test.js
 *
 * Break-tests (8 déc. 2026) :
 *   - `nomScout` qui ignore l'initiale du prénom (départ toujours à A) → (a) rouge ;
 *   - `nomScout` qui n'ajoute pas l'animal à `animauxPris` (deux Marmotte) → (a) rouge ;
 *   - `_desanonymiserTexte` sans la branche des scouts → (c) rouge (« Bonjour Marmotte ! » écrit en base) ;
 *   - `_estPseudonyme` sans les scouts → (c) rouge (le nom complet scout écrit en base) ;
 *   - la détection d'ancien format qui garde un mapping « Élève N » → (b) rouge.
 *
 * ↻ Qualités variées (Grégoire, 20 déc. 2026) : jusqu'à quatre qualités par initiale, à tour de rôle.
 * Break-tests (20 déc. 2026) :
 *   - `_qualiteScoute` qui rend toujours `choix[0]` → (d) rouge (quatre « Tenace ») et (e) rouge ;
 *   - `_qualiteScoute` qui ne compte pas la qualité rendue → (d) rouge ;
 *   - l'extension du mapping sans le compte des qualités déjà portées → (e) rouge (deux « Tenace ») ;
 *   - la détection d'ancien format qui garde un mapping « scout » d'avant → (f) rouge ;
 *   - ANIMAUX_SCOUTS.M ramené à ses quatre premiers → (a) rouge (le cinquième M prend un animal en N).
 */
import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

const ELEVES = [
    { da: '4000001', prenom: 'Mia', nom: 'Testeuse', groupe: '00001' },
    { da: '4000002', prenom: 'Maëlle', nom: 'Fictive', groupe: '00001' },
    { da: '4000003', prenom: 'Éloi', nom: 'Wouterfictif', groupe: '00001' }
];
const cloner = (v) => JSON.parse(JSON.stringify(v));

function monter(mode, extra = {}) {
    const store = Object.assign({ modeApplication: mode, test_groupeEtudiants: cloner(ELEVES) }, extra);
    const db = {
        getSync: (k, d) => (k in store ? cloner(store[k]) : (d !== undefined ? d : null)),
        setSync: (k, v) => { store[k] = cloner(v); },
        removeSync: (k) => { delete store[k]; },
        get: async () => null, set: async () => {}
    };
    const win = { addEventListener() {}, removeEventListener() {}, dispatchEvent() {}, obtenirTrimestreId: () => 'test', cle: (k) => (k.startsWith('test_') ? k : 'test_' + k) };
    chargerScript('js/modes.js', { db, cle: win.cle, echapperHtml: (s) => String(s), toggleDisplay() {}, obtenirPreference: () => null, notifications: { erreur() {}, succes() {} },
        sousSectionActive: null, CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } } }, win);
    return { win, store };
}

describe('noms scouts · la règle', () => {
    it('(a) animal à l\'initiale du prénom, qualité à l\'initiale du nom ; deux M distinct·es ; accents ; repli', () => {
        const { win } = monter('normal');
        const pris = new Set();
        expect(win.nomScout('Mia', 'Testeuse', pris)).toEqual({ prenom: 'Marmotte', nom: 'Tenace' });
        expect(win.nomScout('Maëlle', 'Fictive', pris)).toEqual({ prenom: 'Mésange', nom: 'Fidèle' });
        expect(win.nomScout('éloi', 'Ouellet', pris)).toEqual({ prenom: 'Écureuil', nom: 'Optimiste' });
        expect(win.nomScout('Zoé', 'Wouterfictif', pris).nom).toBe('Sage');          // W : aucune qualité, le repli
        // Les trois animaux en Q pris : le premier animal libre de la suite de l'alphabet.
        const q = new Set();
        ['Quetzal', 'Quokka', 'Quiscale'].forEach(a => q.add(a));
        expect(win.nomScout('Quentin', 'Roy', q).prenom).toBe('Roitelet');
        // ↻ Animaux plus nombreux (20 déc. 2026) : huit prénoms en M gardent tous l'initiale M.
        const m = new Set();
        const huit = Array.from({ length: 8 }, () => win.nomScout('Mia', 'Testeuse', m).prenom);
        expect(new Set(huit).size).toBe(8);
        expect(huit.every(a => a.charAt(0) === 'M')).toBe(true);
    });

    it('aucun insecte parmi les animaux (les groupes en portent), aucun animal en double', () => {
        const { win } = monter('normal');
        const pris = new Set();
        const tous = [];
        let s;
        while ((s = win.nomScout('A', 'A', pris))) tous.push(s.prenom);
        expect(tous.length).toBeGreaterThan(160);   // ↻ 20 déc. 2026 : 173 animaux, 93 avant
        expect(new Set(tous).size).toBe(tous.length);
        const insectes = ['Abeille', 'Libellule', 'Coccinelle', 'Grillon', 'Fourmi', 'Papillon', 'Luciole', 'Cigale', 'Bourdon',
            'Sauterelle', 'Mante', 'Scarabée', 'Criquet', 'Guêpe', 'Phasme', 'Puceron'];
        expect(tous.filter(a => insectes.includes(a))).toEqual([]);
    });
});

describe('noms scouts · qualités variées (20 déc. 2026)', () => {
    it('(d) quatre noms de même initiale : quatre qualités distinctes, dans l\'ordre ; la cinquième revient à la première', () => {
        const { win } = monter('normal');
        const pris = new Set(), portees = new Map();
        const qualites = ['Testeuse', 'Tremblant', 'Truchon', 'Tessiette', 'Talbotte'].map(n => win.nomScout('Alix', n, pris, portees).nom);
        expect(qualites).toEqual(['Tenace', 'Tranquille', 'Téméraire', 'Tendre', 'Tenace']);
        expect(win.nomScout('Alix', 'Rivard', pris, portees).nom).toBe('Robuste');   // une autre initiale n'est pas décalée
        expect(win.nomScout('Alix', 'Wouterfictif', pris, portees).nom).toBe('Sage'); // le repli, inchangé
    });

    it('toutes les qualités : à la bonne initiale, sans doublon dans la liste entière', () => {
        const { win } = monter('normal');
        const sansAccent = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').charAt(0).toUpperCase();
        const toutes = [];
        'ABCDEFGHIJKLMNOPQRSTUVXYZ'.split('').forEach(lettre => {
            const pris = new Set(), portees = new Map(), vues = [];
            for (let i = 0; i < 6; i++) vues.push(win.nomScout('Alix', lettre + 'fictif', pris, portees).nom);
            const distinctes = [...new Set(vues)];
            distinctes.forEach(q => expect(sansAccent(q)).toBe(lettre));
            toutes.push(...distinctes);
        });
        expect(new Set(toutes).size).toBe(toutes.length);
        expect(toutes.length).toBeGreaterThan(75);
    });

    it('(e) un·e élève ajouté·e après coup reçoit une qualité que le mapping ne porte pas encore à cette initiale', () => {
        const { win, store } = monter('anonymisation');
        win.obtenirDonneesSelonMode('groupeEtudiants');
        const avant = cloner(store.test_mapping_anonymisation);
        store.test_groupeEtudiants = cloner(ELEVES).concat([{ da: '4000004', prenom: 'Théo', nom: 'Tremblant', groupe: '00001' }]);
        win.obtenirDonneesSelonMode('groupeEtudiants');
        const apres = store.test_mapping_anonymisation;
        expect(apres['4000001']).toEqual(avant['4000001']);                 // les noms déjà donnés ne bougent pas
        expect(apres['4000001'].nom).toBe('Tenace');
        expect(apres['4000004'].nom).toBe('Tranquille');
    });

    it('(f) un mapping « scout » d\'avant (une qualité par initiale) est refait une fois', () => {
        const ancien = { 4000001: { nom: 'Tenace', prenom: 'Zèbre', nomComplet: 'Zèbre Tenace', numero: 1, ordreAffichage: 0, format: 'scout' },
            4000002: { nom: 'Fidèle', prenom: 'Zébu', nomComplet: 'Zébu Fidèle', numero: 2, ordreAffichage: 1, format: 'scout' },
            4000003: { nom: 'Sage', prenom: 'Zorille', nomComplet: 'Zorille Sage', numero: 3, ordreAffichage: 2, format: 'scout' } };
        const { win, store } = monter('anonymisation', { test_mapping_anonymisation: ancien });
        win.obtenirDonneesSelonMode('groupeEtudiants');
        expect(store.test_mapping_anonymisation['4000001'].format).toBe('scout2');
        expect(store.test_mapping_anonymisation['4000001'].prenom).toBe('Marmotte');
    });
});

describe('noms scouts · à l\'écran', () => {
    it('(b) la liste lue en anonymisation porte les noms scouts ; un mapping « Élève N » d\'avant est refait', () => {
        const ancien = { 4000001: { nom: '', prenom: 'Élève 1', nomComplet: 'Élève 1', numero: 1, ordreAffichage: 0 },
            4000002: { nom: '', prenom: 'Élève 2', nomComplet: 'Élève 2', numero: 2, ordreAffichage: 1 },
            4000003: { nom: '', prenom: 'Élève 3', nomComplet: 'Élève 3', numero: 3, ordreAffichage: 2 } };
        const { win, store } = monter('anonymisation', { test_mapping_anonymisation: ancien });
        const lus = win.obtenirDonneesSelonMode('groupeEtudiants');
        expect(lus.map(e => `${e.prenom} ${e.nom}`).sort()).toEqual(['Marmotte Tenace', 'Mésange Fidèle', 'Écureuil Sage'].sort());
        expect(win.anonymiserNom('4000001')).toBe('Marmotte Tenace');
        expect(store.test_groupeEtudiants).toEqual(ELEVES);                  // rien d'écrit dans la liste
        expect(win.estPrenomAnonyme('Marmotte')).toBe(true);
        expect(win.estPrenomAnonyme('Mia')).toBe(false);
        expect(win.anonymiserTexteRetroaction('Bonjour Mia, Maëlle t\'a lue.', '4000001')).toBe('Bonjour Marmotte, Mésange t\'a lue.');
    });
});

describe('noms scouts · à l\'enregistrement, rien de scout n\'arrive dans les vraies données', () => {
    it('(c) « Bonjour Marmotte ! », le nom complet scout et la liste relue : rendus aux vrais noms ; un animal hors du mapping reste', () => {
        const { win, store } = monter('anonymisation', { test_evaluationsSauvegardees: [] });
        const eleves = win.obtenirDonneesSelonMode('groupeEtudiants');
        const mia = eleves.find(e => e.prenom === 'Marmotte');
        win.sauvegarderDonneesSelonMode('evaluationsSauvegardees', [{ id: 'E1', etudiantDA: '4000001',
            etudiantNom: `${mia.prenom} ${mia.nom}`,
            retroactionFinale: `Bonjour ${mia.prenom} ! Comme le Toucan du conte, et Marmottes au pluriel.`,
            criteres: [{ critereId: 'C1', retroaction: 'Mésange Fidèle t\'a aidée, Marmotte.' }] }]);
        const [e] = store.test_evaluationsSauvegardees;
        expect(e.etudiantNom).toBe('Mia Testeuse');
        expect(e.retroactionFinale).toBe('Bonjour Mia ! Comme le Toucan du conte, et Marmottes au pluriel.');
        expect(e.criteres[0].retroaction).toBe('Maëlle Fictive t\'a aidée, Mia.');
        win.sauvegarderDonneesSelonMode('groupeEtudiants', eleves);
        const parDA = (l) => cloner(l).sort((a, b) => a.da.localeCompare(b.da));
        expect(parDA(store.test_groupeEtudiants)).toEqual(parDA(ELEVES));
    });
});
