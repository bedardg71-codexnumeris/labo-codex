import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

// « MONTRER MES RACCOURCIS RÉCENTS » (31 déc. 2026, Grégoire : « On pourrait retirer les cartes "récentes" si
// l'utilisateur le souhaite. »). Le choix est rangé avec les raccourcis (`outilsAccueil.sansRecents`), présent
// seulement quand les récents sont cachés : rien ne change pour qui n'y touche pas.
// Aucune donnée d'élève : des identifiants d'écrans seulement.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function configurationsReelles() {
    const source = readFileSync(path.join(racine, 'js/config.js'), 'utf8');
    const debut = source.indexOf('const configurationsOnglets = {');
    const fin = source.indexOf('\n};', debut);
    return new Function(source.slice(debut, fin + 3) + '\nreturn configurationsOnglets;')();
}

const CONFIG = configurationsReelles();
const window = { localStorage: { getItem: () => null, setItem: () => {} }, sauvegarderDonneesSelonMode: () => true };
chargerScript('js/accueil-outils.js', { db: { getSync: (k, d) => d }, configurationsOnglets: CONFIG, COMPARATEUR_VISIBLE: true }, window);
const P = window.AccueilOutils.pur;
const PAR_ID = P.index(P.banque(CONFIG, {}));
const [UN, DEUX] = [...PAR_ID.keys()];

describe('le choix de cacher les récents', () => {
    it('ne se lit que sur `sansRecents: true` : absent, faux ou abîmé, les récents paraissent', () => {
        expect(P.sansLesRecents({ version: 1, cartes: [], sansRecents: true })).toBe(true);
        [null, undefined, 'x', [], { version: 1, cartes: [] }, { sansRecents: false }, { sansRecents: 'oui' }, { sansRecents: 1 }]
            .forEach((v) => expect(P.sansLesRecents(v), JSON.stringify(v)).toBe(false));
    });

    it('survit à un rangement des raccourcis (retirer, déplacer, ajouter)', () => {
        expect(PAR_ID.size).toBeGreaterThan(1);
        const range = { version: 1, cartes: [UN, DEUX], sansRecents: true };
        expect(P.ranger([DEUX], range, PAR_ID)).toEqual({ version: 1, cartes: [DEUX], sansRecents: true });
    });

    it('n\'ajoute aucun champ à qui ne l\'a pas fait', () => {
        expect(Object.keys(P.ranger([UN, DEUX], { version: 1, cartes: [UN] }, PAR_ID))).toEqual(['version', 'cartes']);
        expect(Object.keys(P.ranger([UN], null, PAR_ID))).toEqual(['version', 'cartes']);
    });
});
