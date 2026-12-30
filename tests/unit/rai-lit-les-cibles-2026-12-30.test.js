/**
 * LA RàI LIT LES CIBLES EN « PAR STANDARDS » (30 déc. 2026, dépistage lot 3, #1421).
 * Consigne : plans de travail/CONSIGNE-2026-12-29-lot-3-rai-lit-les-cibles.md. Données fictives.
 */
import { describe, it, expect } from 'vitest';
import { JSDOM } from 'jsdom';
import { chargerScript } from './_helpers/charger-script.js';
import { clone, CIBLES } from './_helpers/banc-profil-familles.js';

const echapperHtml = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

describe('1 · « Cible essentielle » : une case, gardée partout', () => {
    const monterEditeur = () => {
        const dom = new JSDOM('<!doctype html><div id="hote"></div>');
        const win = { echapperHtml };
        chargerScript('js/pratiques/ensembles-cibles.js', { echapperHtml }, win);
        chargerScript('js/pratiques/editeur-cibles.js', { document: dom.window.document, Event: dom.window.Event, echapperHtml }, win);
        chargerScript('js/vue-simple-donnees.js', { document: dom.window.document }, win);
        return { win, hote: dom.window.document.getElementById('hote') };
    };
    const essentielle = () => { const c = clone(CIBLES); c[0].essentielle = true; return c; };

    it('écrite seulement quand elle est vraie : la forme des cibles existantes ne change pas', () => {
        const { win } = monterEditeur();
        const lues = win.EnsemblesCibles.normaliserCibles(essentielle());
        expect(lues[0].essentielle).toBe(true);
        expect(Object.keys(lues[1])).toEqual(['id', 'etiquette', 'enonce', 'criteres', 'poids', 'terminale']);
        expect('essentielle' in win.EnsemblesCibles.normaliserCible(Object.assign(clone(CIBLES[0]), { essentielle: 'oui' }))).toBe(false);
    });

    it('l’éditeur la montre, la rend, et ne la confond pas avec « Cible terminale »', () => {
        const { win, hote } = monterEditeur();
        win.EditeurCibles.poserStandards(hote, essentielle());
        expect(hote.textContent).toContain('Sans cible cochée, toutes comptent.');
        const cases = Array.from(hote.querySelectorAll('.editeur-cibles-essentielle-case'));
        expect(cases.map((c) => c.checked)).toEqual([true, false]);
        cases[1].checked = true;
        const lues = win.EditeurCibles.lireStandards(hote);
        expect(lues.map((c) => [c.essentielle, c.terminale])).toEqual([[true, false], [true, false]]);
    });

    it('la vue simple la garde quand elle réécrit les cibles', () => {
        const { win } = monterEditeur();
        const VSD = win.VueSimpleDonnees;
        const brouillon = VSD.brouillonDesCibles(essentielle());
        brouillon.cibles[0].etiquette = 'Lire';
        const ecrites = win.EnsemblesCibles.normaliserCibles(VSD.ciblesReglees(essentielle(), brouillon));
        expect(ecrites.map((c) => [c.etiquette, c.essentielle])).toEqual([['Lire', true], ['La structure', undefined]]);
    });
});
