import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as acorn from 'acorn';
import { tranche } from './_helpers/tranche.js';

// #1054 (10 déc. 2026) — l'import CSV du bilan réflexif s'arrêtait sur
// « genId is not defined » et « CLE_RESULTATS is not defined » : chaque module
// bilan-reflexif*.js est une IIFE qui reprend de BilanReflexifCore les noms
// dont il a besoin (`var genId = BilanReflexifCore.genId;`). bilan-reflexif-csv.js
// appelait genId, CLE_RESULTATS et rendreInterface sans les reprendre ;
// bilan-reflexif-import-export-texte.js appelait rendreAideHTML de même.
//
// Règle éprouvée, sur les neuf fichiers : tout nom appelé « nu » qui est un
// export de BilanReflexifCore, ou une fonction interne de bilan-reflexif.js,
// doit être déclaré dans le fichier qui l'appelle. Sinon : ReferenceError au clic.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');
const dossierJs = path.join(racine, 'js');
const fichiers = readdirSync(dossierJs).filter(f => /^bilan-reflexif.*\.js$/.test(f));

function analyser(source) {
    const ast = acorn.parse(source, { ecmaVersion: 2022, sourceType: 'script' });
    const declares = new Set();
    const appeles = new Set();
    (function visiter(n) {
        if (!n || typeof n.type !== 'string') return;
        if (n.type === 'FunctionDeclaration' && n.id) declares.add(n.id.name);
        if (n.type === 'VariableDeclarator' && n.id && n.id.type === 'Identifier') declares.add(n.id.name);
        if ((n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression' || n.type === 'ArrowFunctionExpression')) {
            for (const p of n.params) if (p.type === 'Identifier') declares.add(p.name);
        }
        if (n.type === 'CallExpression' && n.callee.type === 'Identifier') appeles.add(n.callee.name);
        for (const k of Object.keys(n)) {
            const v = n[k];
            if (Array.isArray(v)) v.forEach(visiter);
            else if (v && typeof v === 'object' && typeof v.type === 'string') visiter(v);
        }
    })(ast);
    return { declares, appeles };
}

// Les exports de BilanReflexifCore, lus dans le fichier (clés de l'objet exposé).
const sourceCore = readFileSync(path.join(dossierJs, 'bilan-reflexif-core.js'), 'utf8');
const blocExport = tranche(sourceCore, 'window.BilanReflexifCore', '};', { longueurMin: 200 });
const exportsCore = new Set([...blocExport.matchAll(/^\s+([A-Za-z_$][\w$]*)\s*:/gm)].map(m => m[1]));
// Les fonctions internes de bilan-reflexif.js exposées par window.BilanReflexif.
const internesOrchestrateur = new Set(['rendreInterface']);

describe('#1054 — les noms repris de BilanReflexifCore sont déclarés là où on les appelle', () => {
    it('les exports du core sont bien lus (garde du banc)', () => {
        expect(exportsCore.has('genId')).toBe(true);
        expect(exportsCore.has('CLE_RESULTATS')).toBe(true);
        expect(exportsCore.has('rendreAideHTML')).toBe(true);
        expect(fichiers.length).toBeGreaterThanOrEqual(9);
    });

    for (const f of fichiers) {
        if (f === 'bilan-reflexif-core.js') continue;
        it(f + ' : aucun nom du core ni de l’orchestrateur appelé sans être déclaré', () => {
            const { declares, appeles } = analyser(readFileSync(path.join(dossierJs, f), 'utf8'));
            const manquants = [...appeles].filter(n =>
                (exportsCore.has(n) || (internesOrchestrateur.has(n) && f !== 'bilan-reflexif.js')) && !declares.has(n));
            expect(manquants).toEqual([]);
        });
    }
});
