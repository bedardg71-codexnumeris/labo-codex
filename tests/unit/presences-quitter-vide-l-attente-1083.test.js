/**
 * #1083 (6.107, 1.300) — QUITTER LA SAISIE DES PRÉSENCES DANS L'APPLICATION VIDE L'ÉCRITURE EN ATTENTE.
 *
 * Avant : seuls le rechargement, la page cachée et un nouveau rendu du tableau vidaient l'attente ; un passage
 * à « Liste » ou à une autre section laissait la minuterie écrire 1,5 s plus tard, et l'écran d'arrivée se
 * dessinait sur l'assiduité d'avant. Ce banc tient, sur le module réel (`js/saisie-presences.js`) :
 *   1. une absence saisie puis un clic HORS de la saisie : l'absence est en base sans attendre la minuterie ;
 *   2. un clic DANS la saisie (la ligne suivante) ne vide rien : la minuterie garde son rôle ;
 *   3. `sectionAffichee` vers une autre sous-section vide ; vers `suivi-saisie`, non ;
 *   4. sans écriture en attente, quitter n'écrit rien ;
 *   5. les deux écouteurs sont posés (clic en capture, `sectionAffichee`).
 *
 * Break-tests (24 déc. 2026) : retirer `viderEnregistrementPresences()` de `_viderSiOnQuitteLaSaisie` → 1 et 3
 * rougissent ; retirer la garde `saisie.contains(cible)` → 2 rougit ; retirer `if (!_presencesEnAttente) return`
 * ne rougit rien (le vidage sans attente est déjà sans effet) : le cas 4 garde le résultat, pas la ligne.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { monter, storeBase, elementDom } from './_helpers/bac-suivi.js';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DATE = '2026-09-01';
const DAS = ['2000001', '2000002', '2000003'];

function storeSeance() {
    const store = storeBase();
    // Une séance DÉJÀ saisie : seule l'attente porte l'absence.
    store.test_presences = DAS.map((da) => ({ date: DATE, da, periodesPresentes: 2, notes: '', coursId: 'GC1' }));
    store.test_calendrierComplet = { [DATE]: { statut: 'cours', numeroSemaine: 2, jourSemaine: 'Mardi' } };
    store.test_seancesCompletes = { [DATE]: [{ id: 'S1', date: DATE, nombrePeriodes: 2, numeroSemaine: 2, jour: 'Mardi' }] };
    store.test_horaire = [{ jour: 'Mardi', nombrePeriodes: 2, heureDebut: '08:00', heureFin: '09:40' }];
    return store;
}

function monterSeance(store) {
    const ligne = elementDom({ id: 'ligne-dans-la-saisie' });
    const ailleurs = elementDom({ id: 'sous-onglet-liste' });
    const elements = {
        'date-cours': elementDom({ value: DATE }), selectGroupePresences: elementDom({ value: '' }), selectTriPresences: elementDom({ value: 'nom' }),
        'suivi-saisie': elementDom({ id: 'suivi-saisie', contains: (n) => n === ligne })
    };
    const periodes = [], notes = [];
    for (const da of DAS) {
        elements['periodes_' + da] = elementDom({ id: 'periodes_' + da, value: da === '2000002' ? '0' : '2', dataset: { da, dateStr: DATE, nbPeriodes: '2' } });
        elements['notes_' + da] = elementDom({ id: 'notes_' + da, value: '', dataset: { da, dateStr: DATE } });
        periodes.push(elements['periodes_' + da]); notes.push(elements['notes_' + da]);
    }
    const globaux = {
        obtenirInfosJour: (d) => (store.test_calendrierComplet[d] || null), obtenirSeancesJour: (d) => (store.test_seancesCompletes[d] || []),
        obtenirRangSeanceDansSemaine: () => 1, pluriel: (n, s) => s, genererCalendrierComplet() {}, cleSeancesCompletes: () => 'test_seancesCompletes', DUREE_PERIODE_DEFAUT: 50
    };
    const b = monter(store, { modules: ['js/indices.js', { chemin: 'js/saisie-presences.js', internes: ['_viderSiOnQuitteLaSaisie'] }], globaux, elements,
        selecteurs: { '.input-periodes': periodes, '.input-notes': notes } });
    b.quitter = (cible) => b.interne['saisie-presences.js']._viderSiOnQuitteLaSaisie(cible);
    b.ligne = ligne; b.ailleurs = ailleurs;
    return b;
}

const absence = (store) => (store.test_presences || []).find((p) => p.date === DATE && p.da === '2000002').periodesPresentes;
const ecritures = (b) => b.journal.filter((j) => j.k === 'test_presences').length;
const geste = (b) => b.win.notePresenceModifiee({ dataset: { da: '2000002', dateStr: DATE } });

describe('#1083 (6.107) · quitter la saisie vide l’écriture en attente', () => {
    it('1. une absence saisie, puis un clic hors de la saisie : en base sans attendre la minuterie', () => {
        const store = storeSeance();
        const b = monterSeance(store);
        geste(b);
        expect(absence(store), 'avant de quitter, rien n’est encore écrit').toBe(2);
        b.quitter(b.ailleurs);
        expect(absence(store)).toBe(0);
        const n = ecritures(b);
        b.avancer(5000);
        expect(ecritures(b), 'la minuterie n’écrit pas une seconde fois').toBe(n);
    });

    it('2. un clic dans la saisie ne vide rien ; la minuterie écrit ensuite', () => {
        const store = storeSeance();
        const b = monterSeance(store);
        geste(b);
        b.quitter(b.ligne);
        expect(absence(store)).toBe(2);
        b.avancer(2000);
        expect(absence(store)).toBe(0);
    });

    it('3. la navigation sans clic (cible absente) vide aussi', () => {
        const store = storeSeance();
        const b = monterSeance(store);
        geste(b);
        b.quitter(null);
        expect(absence(store)).toBe(0);
    });

    it('4. sans écriture en attente, quitter n’écrit rien', () => {
        const store = storeSeance();
        const b = monterSeance(store);
        b.quitter(b.ailleurs);
        b.quitter(null);
        expect(ecritures(b)).toBe(0);
    });

    it('5. les deux écouteurs sont posés : le clic en capture, et `sectionAffichee` hors de `suivi-saisie`', () => {
        const code = readFileSync(path.join(RACINE, 'js/saisie-presences.js'), 'utf8');
        expect(code).toContain("document.addEventListener('click', (e) => _viderSiOnQuitteLaSaisie(e.target), true);");
        expect(code).toMatch(/window\.addEventListener\('sectionAffichee', \(e\) => \{\s*if \(e && e\.detail && e\.detail\.idSousSection !== 'suivi-saisie'\) _viderSiOnQuitteLaSaisie\(null\);/);
    });
});
