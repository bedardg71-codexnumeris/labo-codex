// Le motif du fond des canevas qui défilent (js/fond-canevas.js, 28 déc. 2026). Grégoire : le fond pointillé par défaut
// partout, et le motif réglable. Sur la vraie page : tests/integration/fond-canevas.spec.js.
import { describe, it, expect, beforeEach } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

let gardes, F;
beforeEach(() => {
    gardes = new Map();
    const db = { getSync: (k, d = null) => (gardes.has(k) ? gardes.get(k) : d), setSync: (k, v) => { gardes.set(k, v); } };
    const window = { db, TableauBlancContenu: { FONDS: ['vierge', 'ligne', 'quadrille', 'pointille'] } };
    chargerScript('js/fond-canevas.js', {}, window);
    F = window.FondCanevas;
});
const cadre = () => ({ classList: { add() {} }, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } });

describe('le motif du fond', () => {
    it('jamais choisi ou inconnu : pointillé ; choisi : le choix, même « vierge »', () => {
        expect(F.motifGarde(F.CLE_CARTE)).toBe('pointille');
        gardes.set(F.CLE_CARTE, 'rayures');
        expect(F.motifGarde(F.CLE_CARTE)).toBe('pointille');
        gardes.set(F.CLE_CARTE, 'vierge');
        expect(F.motifGarde(F.CLE_CARTE)).toBe('vierge');
    });

    it('la carte et les documents gardent chacun le leur', () => {
        const c = cadre();
        F.choisir(c, F.CLE_CARTE, 'ligne');
        expect(c.attrs['data-canevas-motif']).toBe('ligne');
        expect(F.motifGarde(F.CLE_TRAVAUX)).toBe('pointille');
    });

    it('un motif inconnu ne s’écrit pas', () => {
        F.choisir(cadre(), F.CLE_CARTE, 'rayures');
        expect(gardes.size).toBe(0);
    });

    it('l’écart suit le zoom, sans jamais se resserrer sous 20 px', () => {
        expect(F.pasPourZoom(1)).toBe(40);
        expect(F.pasPourZoom(2)).toBe(80);
        expect(F.pasPourZoom(0.25)).toBe(20);
        for (const z of [0.05, 0.1, 0.3, 0.49]) expect(F.pasPourZoom(z)).toBeGreaterThanOrEqual(20);
        expect(F.pasPourZoom(0)).toBe(40);
    });
});
