import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import { monterFichierSortant } from './monter-fichier-sortant.js';

// Le bac à sable des bancs de l'ouverture d'un codex (1.295) : le vrai js/codex.js, le vrai
// lecteur de répertoire (js/reserve-verifier.js), le vrai `validerZipSecurite`, une base et un
// magasin en mémoire. Partagé par codex-par-tranches-2026-12-23.test.js (lot A) et
// codex-production-retrouvee-997-2026-12-23.test.js (lot B).

export const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const consoleSandbox = { log() {}, warn() {}, info() {}, debug() {}, error() {} };
export const GO = 1024 * 1024 * 1024;

/** Le vrai lecteur de répertoire, dans un bac à sable. */
export function chargerLecteur() {
    const win = {};
    const code = readFileSync(path.join(racine, 'js/reserve-verifier.js'), 'utf8');
    new Function('window', 'document', '"use strict";\n' + code)(win, { readyState: 'loading', getElementById: () => null });
    return win.ReserveVerifier;
}

/** Le vrai `validerZipSecurite` (import-export.js), extrait de sa source. */
export function chargerValiderZipSecurite(win) {
    const source = readFileSync(path.join(racine, 'js/import-export.js'), 'utf8');
    const debut = source.indexOf('function validerZipSecurite(zip) {');
    const fin = source.indexOf('window.validerZipSecurite = validerZipSecurite;');
    if (debut < 0 || fin < debut) throw new Error('validerZipSecurite introuvable dans js/import-export.js');
    return new Function('window', '"use strict";\n' + source.slice(debut, fin) + '\nreturn validerZipSecurite;')(win);
}

export function creerDb(initial = {}) {
    const map = new Map(Object.entries(structuredClone(initial)));
    return {
        _map: map,
        ready: true,
        init: async () => {},
        get: async (k, def = null) => (map.has(k) ? map.get(k) : def),
        set: async (k, v) => { map.set(k, v); },
        remove: async (k) => { map.delete(k); },
        keys: async () => [...map.keys()],
        listBlobIds: async () => [],
        getSync: (k, def = null) => (map.has(k) ? map.get(k) : def),
        setSync: (k, v) => { map.set(k, v); },
        syncToLocalStorageCache: async () => {},
        flush: async () => {}
    };
}

export function creerMagasin(initial = {}) {
    const blobs = new Map(Object.entries(initial));
    return {
        _blobs: blobs,
        recupererBlob: async (id) => (blobs.has(id) ? blobs.get(id) : null),
        stockerBlob: async (id, blob) => { blobs.set(id, blob); }
    };
}

/** Un magasin qui ne garde que la taille, le type et les 8 premiers octets : pour les gros codex. */
export function creerMagasinLeger() {
    const fiches = new Map();
    return {
        _fiches: fiches,
        recupererBlob: async () => null,
        stockerBlob: async (id, blob) => {
            fiches.set(id, { taille: blob.size, type: blob.type, tete: Array.from(new Uint8Array(await blob.slice(0, 8).arrayBuffer())) });
        }
    };
}

async function validerMagicBytes(fichier) {
    const o = new Uint8Array(await fichier.slice(0, 16).arrayBuffer());
    if (o.length < 4) return false;
    return (o[0] === 0x25 && o[1] === 0x50 && o[2] === 0x44 && o[3] === 0x46) ||
        (o[0] === 0x89 && o[1] === 0x50 && o[2] === 0x4E && o[3] === 0x47) ||
        (o[0] === 0xFF && o[1] === 0xD8 && o[2] === 0xFF);
}

/**
 * Monte le vrai js/codex.js. Le banc compte les lectures entières : `JSZip.loadAsync` et
 * FileReader. `sansLecteur` retire `ReserveVerifier` ; `sansGonflage` retire `DecompressionStream`.
 */
export function monterCodex(db, magasin, options = {}) {
    const compte = { loadAsync: 0, fileReader: 0 };
    const win = {
        addEventListener() {}, removeEventListener() {},
        afficherProgression() {}, majProgression() {}, masquerProgression() {},
        trimestreActif: 'h2026',
        travauxImport: { validerMagicBytes }
    };
    if (!options.sansLecteur) win.ReserveVerifier = chargerLecteur();
    if (options.surWin) options.surWin(win);   // de quoi poser un module de plus (ReserveCopies…)
    const doc = {
        readyState: 'loading',
        addEventListener() {}, removeEventListener() {},
        querySelector: () => null, querySelectorAll: () => [], getElementById: () => null,
        createElement: () => ({
            setAttribute() {}, appendChild() {}, addEventListener() {}, style: {},
            classList: { add() {}, remove() {}, contains() { return false; } }
        }),
        body: { addEventListener() {}, appendChild() {} },
        documentElement: { addEventListener() {} }
    };
    const stockage = () => ({
        _d: {},
        getItem(k) { return this._d[k] ?? null; },
        setItem(k, v) { this._d[k] = String(v); },
        removeItem(k) { delete this._d[k]; },
        clear() { this._d = {}; }
    });
    class FauxFileReader {
        readAsArrayBuffer(blob) {
            compte.fileReader++;
            blob.arrayBuffer().then(
                (buf) => { this.result = buf; if (this.onload) this.onload(); },
                () => { if (this.onerror) this.onerror(); }
            );
        }
    }
    const JSZipCompte = function() { return new JSZip(); };
    JSZipCompte.loadAsync = function(...args) { compte.loadAsync++; return JSZip.loadAsync(...args); };

    monterFichierSortant(win, { document: doc });
    const brut = readFileSync(path.join(racine, 'js/codex.js'), 'utf8');
    const code = options.muter ? options.muter(brut) : brut;
    if (options.muter && code === brut) throw new Error('Témoin inerte : la mutation n\'a rien remplacé dans js/codex.js.');
    const fn = new Function(
        'window', 'document', 'console', 'localStorage', 'sessionStorage', 'db',
        'travauxStockage', 'JSZip', 'FileReader', 'requestAnimationFrame',
        'uiDialogues', 'validerZipSecurite', 'setTimeout', 'navigator', 'DecompressionStream',
        '"use strict";\n' + code
    );
    fn(win, doc, consoleSandbox, stockage(), stockage(), db,
        magasin, JSZipCompte, FauxFileReader, (cb) => setTimeout(cb, 0),
        { confirmerAction: async () => true, demanderSaisie: async () => null, informer: async () => {} },
        chargerValiderZipSecurite(win), (cb) => setTimeout(cb, 0), { userAgent: 'BacASable/tranches (Node; test)' },
        options.sansGonflage ? undefined : DecompressionStream);
    return { codex: win.Codex, compte };
}

/** Une production fictive : l'en-tête d'un PDF, puis des octets propres à `n`. */
export function production(n, taille = 4096) {
    const o = new Uint8Array(taille);
    o.set([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);
    for (let i = 8; i < taille; i++) o[i] = (i * 31 + n * 7) & 0xff;
    return new Blob([o]);
}
export const octets = async (blob) => Array.from(new Uint8Array(await blob.arrayBuffer()));
