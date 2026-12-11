import { describe, it, expect, beforeEach } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

// SENTINELLE #1065 (11 déc. 2026) — un horaire qu'un groupe-cours emploie ne se supprime pas.
//
// Avant : `supprimerHoraireV2` demandait « Supprimer l'horaire … ? » sans nommer les groupes-cours qui
// l'emploient, et leur laissait un `horaireId` sans horaire (la carte disait « — »).
// Décision de Grégoire (11 déc., 8 h 12) : REFUSER, en nommant le groupe-cours ; ses mots, au singulier :
// « Cet horaire sert au groupe-cours ‹nom›. Donne-lui d'abord un autre horaire, puis supprime celui-ci. »
//
// Ce banc joue le vrai geste (créer l'horaire par le formulaire, puis le supprimer).
// Break-test (11 déc. 2026) : la garde retirée de supprimerHoraireV2 → A et B rougissent (l'horaire part).
// Ce qu'il ne couvre pas : le stock (un `horaireId` déjà orphelin n'est ni lu ni réécrit), et Safari.

function el(valeur = '') {
    const set = new Set();
    return { value: valeur, textContent: '', innerHTML: '', style: {}, focus() {}, scrollIntoView() {},
        classList: { add: (c) => set.add(c), remove: (c) => set.delete(c), contains: (c) => set.has(c),
            toggle: (c, f) => { (f === undefined ? !set.has(c) : f) ? set.add(c) : set.delete(c); return set.has(c); } } };
}

describe('#1065 · supprimer un horaire employé par un groupe-cours est refusé', () => {
    let win, stores, erreurs, succes, questions;

    function charger(groupesCours) {
        const ids = {
            'v2-hor-groupeAssocie': el('00001'), 'v2-hor-nom': el('Mar-Jeu'), 'v2-hor-nbSeances': el('1'),
            'v2-hor-seance-0-jour': el('Mardi'), 'v2-hor-seance-0-debut': el('10:00'), 'v2-hor-seance-0-fin': el('12:00'),
            'v2-hor-seance-0-periodes': el('2'), 'v2-hor-seance-0-local': el('A-101'),
            'v2-btnSupprimerHoraire': el(), 'v2-selectHoraire': el(), 'v2-titreFormHoraire': el(), 'v2-btnCreerHoraire': el(),
            'v2-carteResumeHoraire': el(), 'v2-horaireEtatVide': el(), 'v2-formulaireHoraire': el(),
            'v2-seancesHoraireContainer': el(), 'v2-seancesContainer': el()
        };
        erreurs = []; succes = []; questions = [];
        stores = { a2026_horaires: [], a2026_horaireHebdo: [], a2026_groupeEtudiants: [], a2026_groupesCours: groupesCours };
        win = chargerScript('js/trimestre-v2-horaires.js', {
            document: { getElementById: (id) => ids[id] || null, addEventListener() {}, removeEventListener() {},
                querySelector: () => null, querySelectorAll: () => [], createElement: () => el(),
                body: { addEventListener() {}, classList: el().classList, style: {} }, documentElement: { addEventListener() {} } },
            db: { getSync: (k, d) => (k in stores ? stores[k] : d), setSync: (k, v) => { stores[k] = v; } },
            cle: (n) => 'a2026_' + n,
            echapperHtml: (s) => String(s == null ? '' : s), echapperAttribut: (s) => String(s == null ? '' : s),
            genererIdUnique: (p) => p + 'NEUF', calculerHeureFin: () => '12:00',
            fusionnerSeancesHoraires: (hs) => (hs || []).flatMap(h => (h && h.seances) || []),
            notifications: { succes: (...a) => succes.push(a), erreur: (...a) => erreurs.push(a) },
            confirm: (q) => { questions.push(q); return true; },
            estEnModeDemo: () => false
        });
        win.populerDropdownsAssemblageV2 = () => {};
        win.sauvegarderHoraireV2();   // crée HOR_NEUF et laisse le formulaire en mode édition
        expect(stores.a2026_horaires.map(h => h.id)).toEqual(['HOR_NEUF']);
        succes.length = 0;
    }

    it('A · un groupe-cours l\'emploie : refus, le groupe-cours est nommé, rien n\'est écrit, aucune question posée', async () => {
        charger([{ id: 'GC_1', nom: 'A2026 - 601-101 - 00001', horaireId: 'HOR_NEUF' }, { id: 'GC_2', nom: 'A2026 - 601-102 - 00002', horaireId: 'HOR_AUTRE' }]);
        await win.supprimerHoraireV2();
        expect(stores.a2026_horaires.map(h => h.id)).toEqual(['HOR_NEUF']);
        expect(stores.a2026_groupesCours[0].horaireId).toBe('HOR_NEUF');
        expect(questions).toEqual([]);
        expect(erreurs).toEqual([['Horaire non supprimé', 'Cet horaire sert au groupe-cours A2026 - 601-101 - 00001. Donne-lui d\'abord un autre horaire, puis supprime celui-ci.']]);
        expect(succes).toEqual([]);
    });

    it('B · deux groupes-cours l\'emploient : les deux sont nommés', async () => {
        charger([{ id: 'GC_1', nom: 'Groupe 1', horaireId: 'HOR_NEUF' }, { id: 'GC_2', nom: 'Groupe 2', horaireId: 'HOR_NEUF' }]);
        await win.supprimerHoraireV2();
        expect(stores.a2026_horaires).toHaveLength(1);
        expect(erreurs[0][1]).toBe('Cet horaire sert aux groupes-cours Groupe 1 et Groupe 2. Donne-leur d\'abord un autre horaire, puis supprime celui-ci.');
    });

    it('C · aucun groupe-cours ne l\'emploie : la question habituelle, puis l\'horaire part (pas de régression)', async () => {
        charger([{ id: 'GC_2', nom: 'Groupe 2', horaireId: 'HOR_AUTRE' }, { id: 'GC_3', nom: 'Service', horaireId: null }]);
        await win.supprimerHoraireV2();
        expect(questions).toHaveLength(1);
        expect(erreurs).toEqual([]);
        expect(stores.a2026_horaires).toEqual([]);
    });

    it('la fonction pure : ni horaire vide, ni liste absente ne nomment un groupe-cours', () => {
        charger([]);
        expect(win.groupesCoursEmployantHoraire('', [{ id: 'GC', horaireId: '' }])).toEqual([]);
        expect(win.groupesCoursEmployantHoraire('H', null)).toEqual([]);
        expect(win.groupesCoursEmployantHoraire('H', [null, { id: 'GC_9', horaireId: 'H' }])).toEqual(['GC_9']);
    });
});
