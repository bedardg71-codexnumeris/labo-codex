/**
 * SENTINELLE #602 — LES FICHIERS SERVIS HORS D'INDEX.HTML NE PASSENT PLUS EN SILENCE.
 *
 * La moitié qui restait de #602 (8 déc. 2026). La sentinelle `anticache-fichiers-modifies`
 * ne lit que les balises d'index.html, bornées à `js/`, `styles.css` et `css/`. Un fichier
 * tiré par `importScripts`, `new Worker`, `workerSrc` ou un `.src` posé en script, sous un
 * jeton ÉCRIT EN DUR dans le code appelant, lui échappait : modifié sans que son jeton bouge,
 * il était servi périmé et tous les filets rendaient un vert (le garde pre-commit le refusait
 * au commit, mais rien ne le voyait après coup, ni à la release).
 *
 * Ce banc lit les mêmes chargements que le garde (`chargementsDynamiques`), à la release
 * précédente et maintenant, et refuse un fichier modifié depuis cette release qui garde son
 * jeton en dur, ou qui se charge sans jeton. Il ne pose aucun jeton.
 *
 * BREAK-TESTS (faits le 8 déc. 2026) :
 *   · dans `trouverChargementsPerimes`, comparer `avant.jeton !== s.jeton` → B rouge ;
 *   · y sauter le cas « sans jeton » → C rouge ;
 *   · modifier `libs/libheif-bundle.js` sans toucher `heic-worker.js` → D rouge en le nommant ;
 *   · `CHEMIN_WORKER_PDF` à `?v=3.11.175`, l'affectation littérale laissée → E rouge.
 *
 * E (relecture croisée du 8 déc.) : le worker PDF se charge VRAIMENT par `fetch(CHEMIN_WORKER_PDF)`
 * (travaux-visionneuse.js), une constante que `chargementsDynamiques` ne lit pas ; seule l'affectation
 * littérale de `workerSrc` est lue. E exige que les deux portent le même jeton : avancer l'un sans
 * l'autre rougit, et D juge le littéral.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargementsDynamiques, trouverChargementsPerimes } from '../../scripts/verifier-anticache-stage.mjs';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const git = (args) => execFileSync('git', args, {
    cwd: racine, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024,
});

function sourcesJs(dossier = 'js') {
    const out = [];
    for (const nom of readdirSync(path.join(racine, dossier))) {
        const rel = dossier + '/' + nom;
        if (nom === '_archives') continue;
        if (statSync(path.join(racine, rel)).isDirectory()) out.push(...sourcesJs(rel));
        else if (nom.endsWith('.js')) out.push(rel);
    }
    return out;
}

const site = (chemin, jeton, calcule = false) => ({ site: chemin, chemin, avecJeton: jeton !== null || calcule, jeton, calcule });

describe('#602 · trouverChargementsPerimes, sur des cas fabriqués', () => {
    it('A — un fichier intouché, ou un jeton calculé, ne sont jamais périmés', () => {
        const avant = new Map([['js/w.js', [site('libs/a.js', '1'), site('js/b.js', null, true)]]]);
        const apres = new Map([['js/w.js', [site('libs/a.js', '1'), site('js/b.js', null, true)]]]);
        expect(trouverChargementsPerimes(['js/b.js'], avant, apres)).toEqual([]);
        expect(trouverChargementsPerimes([], avant, apres)).toEqual([]);
    });
    it('B — modifié sous le même jeton en dur : périmé ; jeton neuf : bon', () => {
        const avant = new Map([['js/w.js', [site('libs/a.js', '1')]]]);
        expect(trouverChargementsPerimes(['libs/a.js'], avant, new Map([['js/w.js', [site('libs/a.js', '1')]]])))
            .toEqual([{ source: 'js/w.js', chemin: 'libs/a.js', site: 'libs/a.js', raison: 'jeton inchangé (1)' }]);
        expect(trouverChargementsPerimes(['libs/a.js'], avant, new Map([['js/w.js', [site('libs/a.js', '2')]]]))).toEqual([]);
    });
    it('C — modifié et chargé sans jeton : périmé', () => {
        const apres = new Map([['js/w.js', [site('libs/c.js', null)]]]);
        expect(trouverChargementsPerimes(['libs/c.js'], new Map(), apres).map((p) => p.raison)).toEqual(['sans jeton']);
    });
});

describe('#602 · le dépôt : rien de modifié depuis la release précédente n\'est servi hors d\'index.html sous son ancienne URL', () => {
    it('D — aucun chargement périmé', () => {
        const commits = git(['log', '-3', '--format=%H', '--', 'version.json']).split('\n').filter(Boolean);
        if (commits.length < 2) return;   // dépôt sans deux releases : rien à comparer
        const repere = commits[1];
        const modifies = git(['diff', '--name-only', repere, '--']).split('\n').filter(Boolean)
            .concat(git(['diff', '--name-only']).split('\n').filter(Boolean));

        const apres = new Map();
        const avant = new Map();
        let sitesEnDur = 0;
        for (const source of sourcesJs()) {
            const sites = chargementsDynamiques(readFileSync(path.join(racine, source), 'utf8'), source);
            if (!sites.length) continue;
            apres.set(source, sites);
            sitesEnDur += sites.filter((s) => s.jeton).length;
            let ancien = null;
            try { ancien = git(['show', repere + ':' + source]); } catch { /* source neuf */ }
            if (ancien !== null) avant.set(source, chargementsDynamiques(ancien, source));
        }
        // Garde anti-silence : le dépôt a au moins un jeton en dur hors d'index.html
        // (`importScripts` de js/heic-worker.js). Sans lui, ce banc n'aurait rien lu.
        expect(sitesEnDur, 'aucun chargement à jeton en dur trouvé : la lecture est cassée').toBeGreaterThan(0);

        const perimes = trouverChargementsPerimes(modifies, avant, apres)
            .map((p) => `${p.chemin} (chargé par ${p.source}, ${p.raison})`);
        expect(perimes, 'Modifiés depuis la release précédente, servis hors d\'index.html sous leur ancienne URL :\n  '
            + perimes.join('\n  ') + '\nPoser un jeton neuf, à la main, dans le code appelant.').toEqual([]);
    });
});

describe('#602 · le worker PDF : la constante du fetch et l\'affectation littérale portent le même jeton', () => {
    it('E — CHEMIN_WORKER_PDF et workerSrc = \'…\' disent la même URL', () => {
        const src = readFileSync(path.join(racine, 'js', 'travaux-visionneuse.js'), 'utf8');
        const constante = /const CHEMIN_WORKER_PDF\s*=\s*'([^']+)'/.exec(src);
        const litteral = /workerSrc\s*=\s*'([^']+)'/.exec(src);
        expect(constante, 'CHEMIN_WORKER_PDF introuvable').not.toBeNull();
        expect(litteral, 'affectation littérale de workerSrc introuvable').not.toBeNull();
        expect(constante[1]).toMatch(/\?v=./);
        expect(constante[1]).toBe(litteral[1]);
    });
});
