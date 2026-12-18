import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import { monterFichierSortant } from './_helpers/monter-fichier-sortant.js';

// =====================================================================
// SENTINELLE — OUVRIR UN CODEX SANS LE LIRE EN ENTIER (essai du 18 déc. 2026)
// =====================================================================
//
// Mesuré par Grégoire sur iPad le 18 déc. 2026 : ouvrir un codex de 896 Mo coûte environ deux
// fois sa taille au navigateur (Safari et Chrome), et la moitié de trop ne se libère pas.
// L'essai : `chargerCodex` ne lit plus le fichier en entier (FileReader, puis
// `JSZip.loadAsync`) quand ses copies sont rangées sans compression (lot J0) ; il lit le
// répertoire central, les deux textes, et remet chaque copie au stockage comme une TRANCHE du
// fichier choisi (`ReserveVerifier.lireRepertoireZip` et `blobDeLEntree`).
//
// CE QUE CE BANC JUGE, par les vrais `genererCodex` / `chargerCodex` et le vrai lecteur :
//   (a) un codex écrit par l'application s'ouvre sans `JSZip.loadAsync` ni FileReader, et
//       chaque copie revient octet pour octet ;
//   (b) un vieux codex aux copies compressées (DEFLATE) s'ouvre comme avant, par JSZip ;
//   (c) la fusion et la comparaison (`lireCodexExterne`) gardent JSZip ;
//   (d) les gardes tiennent par tranches : chemin suspect, magic bytes, copie tronquée
//       (comptée, pas avalée), manifeste absent ;
//   (e) « mettre à jour » après une ouverture par tranches réécrit un codex qui se rouvre
//       avec les mêmes octets (au bac à sable : ce que WebKit fait d'une tranche rangée en
//       IndexedDB se juge sur l'appareil).
// TÉMOIN : la lecture par tranches débranchée, (a) doit rougir.
// Noms fictifs.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const consoleSandbox = { log() {}, warn() {}, info() {}, debug() {}, error() {} };

/** Le vrai lecteur de répertoire, dans un bac à sable. */
function chargerLecteur() {
    const win = {};
    const code = readFileSync(path.join(racine, 'js/reserve-verifier.js'), 'utf8');
    new Function('window', 'document', '"use strict";\n' + code)(win, { readyState: 'loading', getElementById: () => null });
    return win.ReserveVerifier;
}

/** Le vrai `validerZipSecurite` (import-export.js), extrait de sa source. */
function chargerValiderZipSecurite(win) {
    const source = readFileSync(path.join(racine, 'js/import-export.js'), 'utf8');
    const debut = source.indexOf('function validerZipSecurite(zip) {');
    const fin = source.indexOf('window.validerZipSecurite = validerZipSecurite;');
    if (debut < 0 || fin < debut) throw new Error('validerZipSecurite introuvable dans js/import-export.js');
    return new Function('window', '"use strict";\n' + source.slice(debut, fin) + '\nreturn validerZipSecurite;')(win);
}

function creerDb(initial = {}) {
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

function creerMagasin(initial = {}) {
    const blobs = new Map(Object.entries(initial));
    return {
        _blobs: blobs,
        recupererBlob: async (id) => (blobs.has(id) ? blobs.get(id) : null),
        stockerBlob: async (id, blob) => { blobs.set(id, blob); }
    };
}

async function validerMagicBytes(fichier) {
    const o = new Uint8Array(await fichier.slice(0, 16).arrayBuffer());
    return o.length >= 4 && o[0] === 0x25 && o[1] === 0x50 && o[2] === 0x44 && o[3] === 0x46;
}

/**
 * Monte le vrai js/codex.js. Le banc compte les lectures entières : `JSZip.loadAsync` et
 * FileReader. `sansLecteur` retire `ReserveVerifier` (un banc d'avant l'essai).
 */
function monterCodex(db, magasin, options = {}) {
    const compte = { loadAsync: 0, fileReader: 0 };
    const win = {
        addEventListener() {}, removeEventListener() {},
        afficherProgression() {}, majProgression() {}, masquerProgression() {},
        trimestreActif: 'h2026',
        travauxImport: { validerMagicBytes }
    };
    if (!options.sansLecteur) win.ReserveVerifier = chargerLecteur();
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
        'uiDialogues', 'validerZipSecurite', 'setTimeout', 'navigator',
        '"use strict";\n' + code
    );
    fn(win, doc, consoleSandbox, stockage(), stockage(), db,
        magasin, JSZipCompte, FauxFileReader, (cb) => setTimeout(cb, 0),
        { confirmerAction: async () => true, demanderSaisie: async () => null, informer: async () => {} },
        chargerValiderZipSecurite(win), (cb) => setTimeout(cb, 0), { userAgent: 'BacASable/tranches (Node; test)' });
    return { codex: win.Codex, compte };
}

/** Une copie fictive : l'en-tête d'un PDF, puis des octets propres à `n`. */
function copie(n, longueur = 4096) {
    const o = new Uint8Array(longueur);
    o.set([0x25, 0x50, 0x44, 0x46, 0x2d]);
    for (let i = 5; i < longueur; i++) o[i] = (i * 31 + n * 7) % 251;
    return new Blob([o]);
}
const octets = async (blob) => Array.from(new Uint8Array(await blob.arrayBuffer()));

const ESPACE = {
    h2026_productions: [{ id: 'P1', titre: 'Production fictive' }],
    h2026_fichiersTravaux: [
        { id: 'FT_banc_1', nomFichier: 'copie-un.pdf', etudiantDA: '0000001', productionId: 'P1' },
        { id: 'FT_banc_2', nomFichier: 'copie-deux.pdf', etudiantDA: '0000002', productionId: 'P1' },
        { id: 'FT_banc_3', nomFichier: 'copie-trois.pdf', etudiantDA: '0000003', productionId: 'P1' }
    ],
    preferencesAffichage: { theme: 'clair' }
};
const COPIES = () => ({ FT_banc_1: copie(1), FT_banc_2: copie(2, 9000), FT_banc_3: copie(3, 17) });

/** Le codex que l'application écrit aujourd'hui (copies rangées sans compression). */
async function codexDAujourdhui() {
    const { codex } = monterCodex(creerDb(ESPACE), creerMagasin(COPIES()));
    const resultat = await codex.generer({});
    const blob = resultat.blob;
    blob.name = 'codex-fictif.zip';
    return blob;
}

/** Un codex fabriqué par JSZip, pour choisir la compression et le contenu. */
async function codexFabrique({ compression = 'STORE', copies = COPIES(), manifeste = true, enPlus = {} } = {}) {
    const zip = new JSZip();
    zip.file('donnees.json', JSON.stringify(ESPACE), { compression: 'DEFLATE' });
    for (const [id, blob] of Object.entries(copies)) {
        zip.file('travaux/' + id + '.pdf', new Uint8Array(await blob.arrayBuffer()), { compression });
    }
    for (const [nom, contenu] of Object.entries(enPlus)) zip.file(nom, contenu, { compression: 'STORE' });
    if (manifeste) {
        zip.file('codex-manifeste.json', JSON.stringify({
            formatVersion: '1.0', appVersion: '1.280.0', nom: 'Codex fictif', dateCreation: '2026-12-01T00:00:00.000Z',
            contenu: { cles: Object.keys(ESPACE), nombreFichiersTravaux: Object.keys(copies).length }
        }), { compression: 'DEFLATE' });
    }
    const blob = new Blob([await zip.generateAsync({ type: 'uint8array' })], { type: 'application/zip' });
    blob.name = 'codex-fabrique.zip';
    return blob;
}

async function ouvrir(fichier, options) {
    const base = creerDb({});
    const magasin = creerMagasin();
    const { codex, compte } = monterCodex(base, magasin, options);
    const { stats } = await codex.charger(fichier);
    return { base, magasin, stats, compte };
}

async function attendreLesMemesCopies(magasin) {
    const attendues = COPIES();
    expect([...magasin._blobs.keys()].sort()).toEqual(Object.keys(attendues).sort());
    for (const id of Object.keys(attendues)) {
        expect(await octets(magasin._blobs.get(id)), id).toEqual(await octets(attendues[id]));
    }
}

describe('ouverture par tranches · le harnais', () => {
    it('une mutation qui ne mord pas est refusée', () => {
        expect(() => monterCodex(creerDb({}), creerMagasin(), { muter: (s) => s.replace('CHAINE_ABSENTE_TRANCHES', 'x') })).toThrow(/Témoin inerte/);
    });

    it('le codex écrit par l\'application range ses copies sans compression, ses textes compressés ou non (garde de non-vide)', async () => {
        const entrees = await chargerLecteur().lireRepertoireZip(await codexDAujourdhui());
        const desCopies = entrees.filter((e) => e.nom.indexOf('travaux/') === 0 && !e.dir);
        expect(desCopies.map((e) => e.nom).sort()).toEqual(['travaux/FT_banc_1.pdf', 'travaux/FT_banc_2.pdf', 'travaux/FT_banc_3.pdf']);
        expect(desCopies.every((e) => e.methode === 0)).toBe(true);
    });
});

describe('ouverture par tranches · (a) le codex d\'aujourd\'hui s\'ouvre sans lecture entière', () => {
    it('ni JSZip.loadAsync, ni FileReader ; chaque copie revient octet pour octet', async () => {
        const { base, magasin, stats, compte } = await ouvrir(await codexDAujourdhui());
        expect(compte).toEqual({ loadAsync: 0, fileReader: 0 });
        expect(stats.lectureParTranches).toBe(true);
        expect(stats.incomplet).toBe(false);
        expect(stats.nbBlobs).toBe(3);
        await attendreLesMemesCopies(magasin);
        expect(base._map.get('h2026_productions')).toEqual(ESPACE.h2026_productions);
        expect(base._map.get('preferencesAffichage')).toEqual(ESPACE.preferencesAffichage);
    });

    it('la copie rangée est une tranche du fichier choisi, de la taille exacte de la copie', async () => {
        const { magasin } = await ouvrir(await codexFabrique());
        expect(magasin._blobs.get('FT_banc_2').size).toBe(9000);
        expect(magasin._blobs.get('FT_banc_3').size).toBe(17);
    });

    it('break-test : la lecture par tranches débranchée, le fichier est relu en entier (rouge attendu)', async () => {
        const { stats, compte, magasin } = await ouvrir(await codexDAujourdhui(), {
            muter: (s) => s.replace('validerCodex(fichierZip, { parTranches: true })', 'validerCodex(fichierZip)')
        });
        expect(compte.loadAsync).toBe(1);
        expect(compte.fileReader).toBe(1);
        expect(stats.lectureParTranches).toBe(false);
        await attendreLesMemesCopies(magasin);   // l'ancien chemin ouvre toujours
    });
});

describe('ouverture par tranches · la tranche n\'est jamais rangée telle quelle', () => {
    // Mesuré le 18 déc. 2026 dans Safari (Mac) : une tranche adossée au fichier choisi, rangée
    // en IndexedDB, fait écrire le fichier ENTIER pour chaque copie (242 Go pour un codex de
    // 896 Mo). Node ne sait pas voir à quoi un Blob est adossé : le banc verrouille la source.
    const source = readFileSync(path.join(racine, 'js/codex.js'), 'utf8');
    const debut = source.indexOf('async function _zipParTranches(');
    const corps = source.slice(debut, source.indexOf('\n}\n', debut));

    it('la copie est recopiée en mémoire avant d\'être rendue', () => {
        expect(debut).toBeGreaterThan(-1);
        expect(corps).toContain('return new Blob([await tranche.arrayBuffer()]');
        expect(corps).not.toMatch(/return tranche;/);
    });

    it('le Blob rendu ne partage pas l\'identité de la tranche du fichier', async () => {
        const lecteur = chargerLecteur();
        const tranches = [];
        const brut = lecteur.blobDeLEntree;
        const fichier = await codexFabrique();
        const base = creerDb({});
        const magasin = creerMagasin();
        const { codex } = monterCodex(base, magasin);
        // Le lecteur monté par le banc est une autre instance : on compare par la taille et
        // par l'absence de `slice` partagé, en relisant les tranches du même fichier.
        for (const e of await lecteur.lireRepertoireZip(fichier)) {
            if (e.nom.indexOf('travaux/') === 0 && !e.dir) tranches.push(await brut(fichier, e));
        }
        await codex.charger(fichier);
        expect(tranches.length).toBe(3);
        for (const rangee of magasin._blobs.values()) {
            expect(tranches.includes(rangee)).toBe(false);
            expect(rangee).toBeInstanceOf(Blob);
        }
    });
});

describe('ouverture par tranches · (b) ce qui garde la lecture entière', () => {
    it('un vieux codex aux copies compressées s\'ouvre comme avant, par JSZip', async () => {
        const { magasin, stats, compte } = await ouvrir(await codexFabrique({ compression: 'DEFLATE' }));
        expect(compte.loadAsync).toBe(1);
        expect(stats.lectureParTranches).toBe(false);
        expect(stats.incomplet).toBe(false);
        await attendreLesMemesCopies(magasin);
    });

    it('sans le lecteur de répertoire, l\'ouverture retombe sur JSZip', async () => {
        const { magasin, stats, compte } = await ouvrir(await codexDAujourdhui(), { sansLecteur: true });
        expect(compte.loadAsync).toBe(1);
        expect(stats.lectureParTranches).toBe(false);
        await attendreLesMemesCopies(magasin);
    });
});

describe('ouverture par tranches · (c) la fusion et la comparaison gardent JSZip', () => {
    it('lireCodexExterne lit le fichier par JSZip, et rend une instance qui sait lister', async () => {
        const { codex, compte } = monterCodex(creerDb({}), creerMagasin());
        const externe = await codex.lireExterne(await codexDAujourdhui());
        expect(compte.loadAsync).toBe(1);
        expect(typeof externe._zip.forEach).toBe('function');
        expect(externe.travauxListe.sort()).toEqual(['travaux/FT_banc_1.pdf', 'travaux/FT_banc_2.pdf', 'travaux/FT_banc_3.pdf']);
    });
});

describe('ouverture par tranches · (d) les gardes tiennent', () => {
    it('un chemin suspect refuse le codex, rien n\'est écrit', async () => {
        const base = creerDb({});
        const magasin = creerMagasin();
        const { codex } = monterCodex(base, magasin);
        await expect(codex.charger(await codexFabrique({ enPlus: { 'travaux/../ailleurs.pdf': 'x' } }))).rejects.toThrow(/Codex invalide/);
        expect(base._map.size).toBe(0);
        expect(magasin._blobs.size).toBe(0);
    });

    it('sans manifeste, le codex est refusé avec les mots d\'avant', async () => {
        const { codex, compte } = monterCodex(creerDb({}), creerMagasin());
        await expect(codex.charger(await codexFabrique({ manifeste: false }))).rejects.toThrow(/Manifeste manquant/);
        expect(compte.loadAsync).toBe(0);
    });

    it('une copie qui n\'est ni image ni PDF est refusée et comptée', async () => {
        const copies = COPIES();
        copies.FT_banc_2 = new Blob([new Uint8Array([0x3c, 0x68, 0x74, 0x6d, 0x6c, 0x3e, 1, 2, 3])]);
        const { magasin, stats, compte } = await ouvrir(await codexFabrique({ copies }));
        expect(compte.loadAsync).toBe(0);
        expect(stats.blobsRefusesMagic).toEqual(['FT_banc_2']);
        expect(stats.incomplet).toBe(true);
        expect(magasin._blobs.has('FT_banc_2')).toBe(false);
        expect(magasin._blobs.has('FT_banc_1')).toBe(true);
    });

    it('la taille décompressée déclarée est sommée comme avant (pré-vol et limite de 2 Go)', async () => {
        const fichier = await codexFabrique();
        const { codex } = monterCodex(creerDb({}), creerMagasin());
        const parJSZip = await codex.valider(fichier);
        const parTranches = await codex.valider(fichier, { parTranches: true });
        expect(parTranches._parTranches).toBe(true);
        expect(parJSZip._parTranches).toBe(false);
        expect(parTranches._tailleDecompressee).toBeGreaterThan(0);
        expect(parTranches._tailleDecompressee).toBe(parJSZip._tailleDecompressee);
    });

    it('une copie dont l\'en-tête local est abîmé est comptée en erreur, les autres reviennent', async () => {
        const entier = new Uint8Array(await (await codexFabrique()).arrayBuffer());
        const entrees = await chargerLecteur().lireRepertoireZip(new Blob([entier]));
        const visee = entrees.find((e) => e.nom === 'travaux/FT_banc_2.pdf');
        entier[visee.offset] = 0;   // la signature de l'en-tête local
        const { magasin, stats } = await ouvrir(new Blob([entier]));
        expect(stats.lectureParTranches).toBe(true);
        expect(stats.blobsEchecs).toEqual([{ id: 'FT_banc_2', raison: 'erreur' }]);
        expect(stats.incomplet).toBe(true);
        expect([...magasin._blobs.keys()].sort()).toEqual(['FT_banc_1', 'FT_banc_3']);
    });
});

describe('ouverture par tranches · (e) « mettre à jour » après une ouverture', () => {
    it('le codex réécrit depuis les tranches rangées se rouvre avec les mêmes octets', async () => {
        const base = creerDb({});
        const magasin = creerMagasin();
        const { codex, compte } = monterCodex(base, magasin);
        await codex.charger(await codexDAujourdhui());
        expect(compte.loadAsync).toBe(0);
        const reecrit = (await codex.generer({})).blob;
        const { magasin: second, stats } = await ouvrir(reecrit);
        expect(stats.lectureParTranches).toBe(true);
        expect(stats.incomplet).toBe(false);
        await attendreLesMemesCopies(second);
    });
});
