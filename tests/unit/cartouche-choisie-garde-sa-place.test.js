/**
 * 31 déc. 2026 (vérification de la 1.318.1) — la fiche d'une production : le menu « Cartouche » se remplit quand la
 * grille change, et deux écouteurs le remplissent l'un après l'autre. Le second effaçait la cartouche choisie entre les
 * deux ; la production se créait alors sans cartouche, sans que rien ne le dise (vu deux fois au parcours « Évaluer »,
 * sur une machine lente). Le choix en cours est gardé tant que la grille l'offre.
 *
 *   cd tests && npx vitest run unit/cartouche-choisie-garde-sa-place.test.js
 *
 * Break-test : `peuplerCartouchesProduction` sans la reprise du choix → (a) ROUGE. Rétabli → vert.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { chargerScript } from './_helpers/charger-script.js';

const CARTOUCHES = {
    cartouches_G1: [{ id: 'C1', nom: 'Une' }, { id: 'C2', nom: 'Deux' }],
    cartouches_G2: [{ id: 'C3', nom: 'Trois' }]
};

describe('le menu « Cartouche » garde le choix en cours', () => {
    let win, menu, grille;
    beforeEach(() => {
        const document = new JSDOM('<select id="productionGrille"><option value="G1">1</option><option value="G2">2</option></select>'
            + '<select id="productionCartouche"><option value="">Aucune</option></select>').window.document;
        const db = { get: async (k) => CARTOUCHES[k] || null, getSync: (k, d) => d };
        win = chargerScript('js/productions.js', { document, db, cle: (k) => k, echapperHtml: String, echapperAttribut: String });
        menu = document.getElementById('productionCartouche');
        grille = document.getElementById('productionGrille');
    });
    // Le reste de l'écouteur (la relecture de la fiche) n'est pas l'objet du banc.
    const grilleChangee = (id) => { grille.value = id; return win.surChangementFormulaireProduction(grille).catch(() => {}); };

    it('(a) rempli une seconde fois pour la même grille, il garde la cartouche choisie', async () => {
        await grilleChangee('G1');
        menu.value = 'C2';
        await grilleChangee('G1');
        expect(menu.value).toBe('C2');
    });

    it('(b) pour une autre grille, la cartouche de l’ancienne part', async () => {
        await grilleChangee('G1');
        menu.value = 'C2';
        await grilleChangee('G2');
        expect(menu.value).toBe('');
        expect([...menu.options].map((o) => o.value)).toEqual(['', 'C3']);
    });
});
