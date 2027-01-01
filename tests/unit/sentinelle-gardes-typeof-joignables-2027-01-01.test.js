/**
 * UNE GARDE `typeof nom === 'function'` DOIT POUVOIR ÊTRE VRAIE (audit du 1er janv. 2027).
 *
 * Presque chaque fichier de js/ est enfermé dans sa propre fonction : un nom déclaré dans l'un n'existe dans un autre
 * que s'il est posé sur `window`. Une garde `typeof` sur un nom enfermé, ou qui n'existe plus, est toujours fausse, sans
 * erreur ni trace : la protection qu'elle porte ne s'exécute jamais. C'est ainsi qu'un vrai prénom restait lisible dans
 * Suivi › Cheminement en mode anonymisé, et les bancs, qui fournissaient eux-mêmes la fonction, restaient verts.
 *
 * Ici, les fichiers que charge index.html sont LUS (acorn), pas exécutés. Un nom passe s'il est déclaré quelque part dans
 * le même fichier, posé sur `window` par un autre, déclaré au premier niveau d'un fichier non enfermé, ou s'il vient du
 * navigateur ou d'une bibliothèque (listes ci-dessous).
 * LIMITE : ni l'ordre de chargement ni les membres d'un objet (`travauxUI.x`) ne sont vérifiés.
 *
 * ROUGE ICI ? Exposer la fonction (`window.nom = nom`) dans le fichier qui la déclare, ou retirer l'appel si elle
 * n'existe plus. N'ajouter un nom aux listes que s'il vient du navigateur ou d'une bibliothèque.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'acorn';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const NAVIGATEUR = ['window', 'self', 'globalThis', 'document', 'navigator', 'localStorage', 'sessionStorage', 'indexedDB',
    'matchMedia', 'requestAnimationFrame', 'requestIdleCallback', 'queueMicrotask', 'structuredClone', 'fetch', 'crypto',
    'performance', 'caches', 'CSS', 'URL', 'Blob', 'File', 'FileReader', 'Image', 'Event', 'CustomEvent', 'KeyboardEvent',
    'MouseEvent', 'PointerEvent', 'GestureEvent', 'TextDecoder', 'TextEncoder', 'DOMParser', 'DataTransfer', 'AbortController',
    'AbortSignal', 'BroadcastChannel', 'Worker', 'OffscreenCanvas', 'createImageBitmap', 'DecompressionStream',
    'CompressionStream', 'IntersectionObserver', 'ResizeObserver', 'MutationObserver', 'PerformanceObserver', 'Intl',
    'showDirectoryPicker', 'showSaveFilePicker', 'showOpenFilePicker', 'setTimeout', 'getComputedStyle', 'location', 'history',
    'HTMLElement', 'Element', 'Node', 'DOMException', 'confirm', 'alert', 'getSelection', 'innerWidth', 'innerHeight', 'screen',
    'console', 'scrollBy', 'addEventListener', 'dispatchEvent', 'setInterval', 'WeakMap', 'HTMLCanvasElement'];
const BIBLIOTHEQUES = ['Chart', 'JSZip', 'jspdf', 'jsPDF', 'pdfjsLib', 'html2canvas',
    'PACK_DEMARRAGE',   // js/pack-demo-10.js, chargé à la demande (sentinelle-602-chargements-hors-index)
    'module', 'require', 'exports', 'process'];   // Node : les modules que les bancs importent
const CONNUS = new Set([...NAVIGATEUR, ...BIBLIOTHEQUES]);

function fichiersCharges() {
    const html = readFileSync(path.join(RACINE, 'index.html'), 'utf8');
    return [...html.matchAll(/<script[^>]*\ssrc="([^"?]+)/g)].map((m) => m[1]).filter((f) => /^js\/(?!vendor\/|lib\/)/.test(f));
}

function parcourir(noeud, visite) {
    visite(noeud);
    for (const cle of Object.keys(noeud)) {
        const v = noeud[cle];
        if (Array.isArray(v)) v.forEach((x) => { if (x && typeof x.type === 'string') parcourir(x, visite); });
        else if (v && typeof v.type === 'string') parcourir(v, visite);
    }
}

/** Les noms que lie un motif : `a`, `{ a, b: c }`, `[a]`, `a = 1`, `...a`. */
function nomsLies(p) {
    if (!p) return [];
    if (p.type === 'Identifier') return [p.name];
    if (p.type === 'ObjectPattern') return p.properties.flatMap((q) => nomsLies(q.value || q.argument));
    if (p.type === 'ArrayPattern') return p.elements.flatMap(nomsLies);
    if (p.type === 'AssignmentPattern') return nomsLies(p.left);
    if (p.type === 'RestElement') return nomsLies(p.argument);
    return [];
}

const nomDeCle = (c) => (c.type === 'Identifier' ? c.name : String(c.value));
const clesDe = (objet) => objet.properties.filter((p) => p.key && !p.computed).map((p) => nomDeCle(p.key));
const RACINES = new Set(['window', 'self', 'globalThis', 'root', 'global', 'racine']);

/** @param {{nom:string, source:string}[]} fichiers @returns {string[]} « nom (fichier:ligne) », une entrée par garde impossible */
export function gardesImpossibles(fichiers) {
    const globaux = new Set();
    const gardes = [];
    for (const { nom: fichier, source } of fichiers) {
        const arbre = parse(source, { ecmaVersion: 'latest', locations: true });
        arbre.body.forEach((n) => {
            if (n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration') globaux.add(n.id.name);
            if (n.type === 'VariableDeclaration') n.declarations.forEach((d) => nomsLies(d.id).forEach((x) => globaux.add(x)));
        });
        const declares = new Set();
        const objets = new Map();        // nom de variable → clés de son littéral
        let poseParBoucle = false;       // `Object.keys(api).forEach(k => window[k] = api[k])`
        parcourir(arbre, (n) => {
            if (n.type === 'VariableDeclarator') {
                nomsLies(n.id).forEach((x) => declares.add(x));
                if (n.init && n.init.type === 'ObjectExpression' && n.id.type === 'Identifier') objets.set(n.id.name, clesDe(n.init));
            }
            if (/Function|^Class/.test(n.type)) {
                if (n.id) declares.add(n.id.name);
                (n.params || []).flatMap(nomsLies).forEach((x) => declares.add(x));
            }
            if (n.type === 'CatchClause') nomsLies(n.param).forEach((x) => declares.add(x));
            if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && RACINES.has(n.left.object.name)) {
                if (!n.left.computed || n.left.property.type === 'Literal') globaux.add(nomDeCle(n.left.property));
                else poseParBoucle = true;
            }
            if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.object.name === 'Object'
                && n.arguments[0] && n.arguments[0].name === 'window' && n.arguments[1]) {
                if (n.arguments[1].type === 'ObjectExpression') clesDe(n.arguments[1]).forEach((x) => globaux.add(x));
                if (n.arguments[1].type === 'Literal') globaux.add(n.arguments[1].value);
            }
            if (n.type === 'UnaryExpression' && n.operator === 'typeof') {
                const a = n.argument;
                if (a.type === 'Identifier') gardes.push({ nom: a.name, nu: true, fichier, ligne: n.loc.start.line, declares });
                if (a.type === 'MemberExpression' && a.object.name === 'window' && !a.computed) {
                    gardes.push({ nom: a.property.name, nu: false, fichier, ligne: n.loc.start.line, declares });
                }
            }
        });
        if (poseParBoucle && objets.has('api')) objets.get('api').forEach((x) => globaux.add(x));
    }
    return gardes
        .filter((g) => !globaux.has(g.nom) && !CONNUS.has(g.nom) && !(g.nu && g.declares.has(g.nom)))
        .map((g) => `${g.nom} (${g.fichier}:${g.ligne})`);
}

describe('Gardes `typeof` : chaque nom gardé est joignable', () => {
    it('aucun fichier chargé ne garde un nom enfermé ailleurs ou inexistant', () => {
        const fichiers = fichiersCharges().map((nom) => ({ nom, source: readFileSync(path.join(RACINE, nom), 'utf8') }));
        expect(fichiers.length).toBeGreaterThan(300);   // le relevé n'est pas vide
        expect(gardesImpossibles(fichiers)).toEqual([]);
    }, 30000);

    it('mord : nom enfermé dans un autre fichier, nom inexistant, et lecture par `window`', () => {
        const a = { nom: 'a.js', source: '(function () { function masquer() {} function poser() {} window.poser = poser; })();' };
        const b = { nom: 'b.js', source: "(function () {\nif (typeof masquer === 'function') masquer();\nif (typeof window.masquer === 'function') {}\n"
            + "if (typeof poser === 'function') poser();\nif (typeof disparu === 'function') disparu();\n})();" };
        expect(gardesImpossibles([a, b])).toEqual(['masquer (b.js:2)', 'masquer (b.js:3)', 'disparu (b.js:5)']);
    });
});
