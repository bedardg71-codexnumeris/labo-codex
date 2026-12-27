import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

// SENTINELLE — 1.305, LOT C DU MÉNAGE : L'HORAIRE NE PASSE PLUS PAR LA CLÉ NUE `seancesHoraire` (#393).
// Consigne : CONSIGNE-2026-12-27-menage-du-code.md, lot C. Rapport : plans de travail/RAPPORT-2026-12-27-menage-du-code.md.
//
// Depuis #464 (21 août 2026), `obtenirSeancesHoraire` ne lit plus la clé nue : elle servait à un trimestre neuf les
// séances du précédent. Il restait (1) sept lectures de secours de cette clé, écrites « si `obtenirSeancesHoraire`
// n'existe pas », dans trois modules ; (2) `migrerDonneesSeances`, qui convertissait un très ancien format de séance
// ET RÉÉCRIVAIT LA CLÉ NUE, à chaque génération des séances. Plus aucun lecteur vivant ne lit ce qu'elle écrivait.
//
// Les deux lectures de `migrations.js` restent, exprès : ce sont les deux migrations qui vident ce résidu.
//
// BREAK-TEST (27 déc. 2026) : jouée sur la 1.304.0 (9edeb4e), les essais 1 et 2 rougissent ; l'essai 3 y est vert,
// c'est ce qui permet de retirer la conversion (les lecteurs lisent déjà l'ancien format sans elle).

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const sansCommentaires = (code) => code.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((l) => !/^\s*\/\//.test(l)).map((l) => l.replace(/\s\/\/ .*$/, '')).join('\n');
function listerJs(dossier) {
    return readdirSync(dossier, { withFileTypes: true }).flatMap((e) => e.isDirectory()
        ? (e.name === 'libs' ? [] : listerJs(path.join(dossier, e.name)))
        : (e.name.endsWith('.js') ? [path.join(dossier, e.name)] : []));
}

let store, ecritures;
const db = {
    getSync: (k, def) => (k in store ? JSON.parse(JSON.stringify(store[k])) : (def !== undefined ? def : null)),
    setSync: (k, v) => { ecritures.push(k); store[k] = JSON.parse(JSON.stringify(v)); },
    setSyncSiChange: (k, v) => { ecritures.push(k); store[k] = JSON.parse(JSON.stringify(v)); }
};
const win = chargerScript('js/horaire.js', {
    db, cle: (k) => 'a2026_' + k,
    document: { getElementById: () => null, querySelectorAll: () => [], addEventListener: () => {} }
});
const ANCIEN_FORMAT = [{ id: 1, nom: 'A', jour: 'Lundi', debut: '13:00', fin: '14:50' }];

beforeEach(() => { store = {}; ecritures = []; });

describe('1.305, lot C — l\'horaire sans la clé nue (#393)', () => {
    it('aucun module ne lit ni n\'écrit la clé nue `seancesHoraire`, hors les deux migrations qui la vident', () => {
        const trouves = [];
        for (const f of listerJs(path.join(racine, 'js'))) {
            const code = sansCommentaires(readFileSync(f, 'utf8'));
            const n = (code.match(/db\.(getSync|setSync|setSyncSiChange|removeSync|get|set)\(\s*'seancesHoraire'/g) || []).length;
            if (n) trouves.push(path.relative(racine, f) + ' × ' + n);
            expect(code, f).not.toContain('migrerDonneesSeances');
        }
        expect(trouves).toEqual(['js/migrations.js × 2']);
    });

    it('générer les séances ne touche plus la clé nue : un résidu d\'ancien format y reste tel quel', () => {
        store = { seancesHoraire: ANCIEN_FORMAT, a2026_calendrierComplet: {} };
        const avant = JSON.stringify(store.seancesHoraire);
        win.genererSeancesCompletes('COURS_1');
        expect(ecritures).not.toContain('seancesHoraire');
        expect(JSON.stringify(store.seancesHoraire)).toBe(avant);
    });

    it('une séance d\'ancien format rangée au bon endroit se lit sans conversion : début, fin et nom d\'origine', () => {
        store = {
            seancesHoraire_COURS_1: ANCIEN_FORMAT,
            a2026_calendrierComplet: { '2026-08-31': { statut: 'cours', jourSemaine: 'Lundi', numeroSemaine: 1 } }
        };
        const completes = win.genererSeancesCompletes('COURS_1');
        const jour = completes['2026-08-31'];
        expect(jour).toHaveLength(1);
        expect(jour[0].debut).toBe('13:00');
        expect(jour[0].fin).toBe('14:50');
        expect(jour[0].nomOriginal).toBe('A');
    });
});
