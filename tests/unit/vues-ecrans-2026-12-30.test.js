import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// « Vue concise » / « Vue détaillée » (30 déc. 2026) : la mémoire de chaque écran. Les écrans : vues-concise-detaillee-2026-12-30.spec.js.
const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(resolve(RACINE, f), 'utf8');

function charger({ range = null, demo = false } = {}) {
    const store = range === null ? {} : { vuesDesEcrans: range };
    const ecrits = [];
    const db = { getSync: (k, d) => store[k] ?? d, remove: async (k) => { delete store[k]; } };
    const window = { sauvegarderDonneesSelonMode: (k, v) => { store[k] = JSON.parse(JSON.stringify(v)); ecrits.push(k); } };
    new Function('window', 'db', 'estEnModeDemo', 'echapperHtml', lire('js/vues-ecrans.js'))(window, db, () => demo, (t) => String(t).replace(/</g, '&lt;').replace(/"/g, '&quot;'));
    return { V: window.VuesEcrans, store, ecrits };
}

describe('la vue à ouvrir', () => {
    it('sans rien de rangé : la détaillée, et aucun choix ; après le départ d’une personne nouvelle : la concise', () => {
        const { V } = charger();
        expect([V.aOuvrir('a'), V.choisie('a')]).toEqual(['detaillee', null]);
        V.mettreEnPlace();
        expect([V.aOuvrir('a'), V.choisie('a')]).toEqual(['concise', null]);
    });
    it('un choix ne vaut que pour son écran, et l’emporte sur le départ', () => {
        const { V, store } = charger({ range: { version: 1, depart: 'concise', ecrans: {} } });
        V.choisir('a', 'detaillee');
        expect([V.aOuvrir('a'), V.aOuvrir('b')]).toEqual(['detaillee', 'concise']);
        expect(store.vuesDesEcrans).toEqual({ version: 1, depart: 'concise', ecrans: { a: 'detaillee' } });
    });
    it('la vue déjà choisie, touchée de nouveau, ne s’écrit pas', () => {
        const { V, ecrits } = charger({ range: { version: 1, ecrans: { a: 'concise' } } });
        V.choisir('a', 'concise');
        expect(ecrits).toEqual([]);
    });
    it('une valeur abîmée ne casse rien', () => {
        for (const range of ['x', [], 3, { ecrans: 'x' }, { ecrans: { a: 'autre' }, depart: 'autre' }]) expect(charger({ range }).V.aOuvrir('a'), JSON.stringify(range)).toBe('detaillee');
    });
});

describe('ce qui est rangé est respecté', () => {
    it('le départ ne se pose pas sur une valeur déjà là, ni dans la démonstration', () => {
        const la = charger({ range: { version: 1, ecrans: {} } }); la.V.mettreEnPlace();
        const demo = charger({ demo: true }); demo.V.mettreEnPlace(); demo.V.choisir('a', 'concise');
        expect([la.ecrits, demo.ecrits, demo.V.aOuvrir('a')]).toEqual([[], [], 'concise']);
    });
    it('un codex sans vues, ouvert : le départ posé d’office s’en va ; un choix fait à la main reste, et ce que le fichier porte aussi', async () => {
        const depart = { version: 1, depart: 'concise', ecrans: {} };
        const choisi = { version: 1, depart: 'concise', ecrans: { a: 'concise' } };
        const reste = async (range, fichier) => { const c = charger({ range }); await c.V.apresOuvertureDUnCodex(fichier); return c.store.vuesDesEcrans; };
        expect(await reste(depart, {})).toBeUndefined();
        expect(await reste(choisi, {})).toEqual(choisi);
        expect(await reste(depart, { vuesDesEcrans: depart })).toEqual(depart);
    });
});

describe('le sélecteur et la clé', () => {
    it('deux boutons, un seul enfoncé, sans gestionnaire en ligne', () => {
        const html = charger().V.selecteurHTML('detaillee', 'X.y');
        expect(html.match(/<button/g)).toHaveLength(2);
        expect(html).toMatch(/data-param="concise" aria-pressed="false">Vue concise</);
        expect(html).toMatch(/data-param="detaillee" aria-pressed="true">Vue détaillée</);
        expect(html).not.toMatch(/\son\w+=/);
    });
    it('globale, gardée à la fusion de deux codex, au registre ; un seul écrivain', () => {
        const liste = (f, nom) => { const s = lire(f); const i = s.indexOf(nom + ' = ['); return s.slice(i, s.indexOf('];', i)); };
        expect(liste('js/trimestres.js', 'const CLES_GLOBALES')).toContain("'vuesDesEcrans'");
        expect(liste('js/codex.js', 'var REGLAGES_DE_L_APPAREIL')).toContain("'vuesDesEcrans'");
        expect(lire('docs/DATA-OWNERSHIP.md')).toContain('| `vuesDesEcrans` | G | `vues-ecrans.js`');
        for (const f of ['js/vue-simple.js', 'js/accueil-demarches.js', 'js/accueil-outils.js']) expect(lire(f).includes('vuesDesEcrans'), f).toBe(false);
    });
});
