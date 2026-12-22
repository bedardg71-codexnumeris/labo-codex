import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// SENTINELLE — 22 DÉC. 2026 · TOUS LES SCRIPTS D'INDEX.HTML PORTENT `defer` (machines modestes, piste A).
//
// Mesuré le 20 déc. (Chromium, processeur ×4) : 280 <script> synchrones en fin de page font recalculer les styles
// entre deux fichiers (520 passes, ~6 s). Avec `defer`, le navigateur lit la page d'un trait et exécute les scripts
// dans l'ordre : le temps « prêt » est à peu près divisé par deux (tests/mesures/demarrage-machine-lente.mjs).
//
// Un seul <script> sans `defer` suffit à ramener une partie du coût, et il s'exécuterait AVANT tous les autres
// (un script synchrone passe devant les différés) : l'ordre de chargement serait rompu sans bruit.
//
// Le témoin `window.scriptsEnChargement` (js/chargement-differe.js, chargé le premier) garde l'ordre de démarrage :
// sous `defer`, `document.readyState` vaut « interactive » pendant l'exécution des scripts, et le motif
// « si loading, attendre DOMContentLoaded, sinon lancer » lancerait tout de suite, avant les modules suivants.
//
// BREAK-TESTS (22 déc. 2026) : `defer` retiré de js/db.js → « chaque <script> porte defer » ROUGE ;
// `|| window.scriptsEnChargement` retiré de js/codex.js → « aucun module ne juge par readyState seul » ROUGE ;
// js/chargement-differe.js placé après version.js → « le témoin est chargé le premier » ROUGE. Remis.

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const html = readFileSync(path.join(RACINE, 'index.html'), 'utf8');
const balises = [...html.matchAll(/<script\b([^>]*)>/g)].map((m) => m[1]);
const sources = balises.map((b) => (/\bsrc="([^"?]+)/.exec(b) || [])[1]);

describe('Scripts différés (machines modestes, piste A)', () => {
    it('index.html charge bien ses scripts par <script src>', () => {
        expect(balises.length).toBeGreaterThan(250);
        expect(sources.every(Boolean), 'un <script> sans src : la CSP interdit le script en ligne').toBe(true);
    });

    it('chaque <script> porte defer, et aucun async ni type=module', () => {
        const sansDefer = balises.filter((b) => !/\sdefer\b/.test(b)).map((b) => b.trim());
        expect(sansDefer, 'scripts sans defer : ils passeraient DEVANT tous les autres').toEqual([]);
        const autres = balises.filter((b) => /\basync\b|\btype=/.test(b)).map((b) => b.trim());
        expect(autres, 'async ou module : l’ordre d’exécution ne serait plus celui de la page').toEqual([]);
    });

    it('le témoin du chargement est chargé le premier', () => {
        expect(sources[0]).toBe('js/chargement-differe.js');
    });

    it('aucun module chargé par index.html ne juge par readyState seul', () => {
        const fautifs = [];
        for (const src of sources) {
            if (!src.startsWith('js/') || src === 'js/chargement-differe.js') continue;
            const lignes = readFileSync(path.join(RACINE, src), 'utf8').split('\n');
            lignes.forEach((ligne, i) => {
                // `=== 'complete'` seul reste juste sous defer : il n'est vrai qu'après `load`.
                if (/document\.readyState\s*[!=]==\s*'(loading|interactive)'/.test(ligne) && !/scriptsEnChargement/.test(ligne)) {
                    fautifs.push(`${src}:${i + 1}`);
                }
            });
        }
        expect(fautifs, 'lire aussi window.scriptsEnChargement (voir js/chargement-differe.js)').toEqual([]);
    });

    it('aucun module n’écrit dans la page pendant son chargement (document.write)', () => {
        const fautifs = sources.filter((src) => src.startsWith('js/') && /document\.write(ln)?\(/.test(readFileSync(path.join(RACINE, src), 'utf8')));
        expect(fautifs).toEqual([]);
    });
});
