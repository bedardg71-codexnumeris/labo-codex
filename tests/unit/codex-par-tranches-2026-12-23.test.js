import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import { monterFichierSortant } from './_helpers/monter-fichier-sortant.js';

// =====================================================================
// UN CODEX QUI SE ROUVRE — LIRE MORCEAU PAR MORCEAU (1.295, lot A : #992, #1236)
// =====================================================================
//
// Avant : tout lecteur d'un codex chargeait le fichier ENTIER en mémoire (FileReader, puis
// `JSZip.loadAsync`), et `validerZipSecurite` refusait plus de 2 Go, alors que
// `FichierSortant.assemblerZip` en écrit jusqu'à 4. Un codex qui s'écrit mais ne se rouvre pas
// ne sauve rien.
//
// CE QUE CE BANC JUGE, par les vrais `genererCodex` / `chargerCodex` / `lireCodexExterne` /
// `lireManifeste` et le vrai lecteur de répertoire :
//   (a) un codex écrit par l'application s'ouvre sans `JSZip.loadAsync` ni FileReader, chaque
//       production revient octet pour octet (aller-retour), avec le type de ses OCTETS (#1236) ;
//   (b) ⛔ la tranche du fichier choisi n'est JAMAIS rangée telle quelle (242 Go mesurés dans
//       Safari le 18 déc. 2026) : elle est recopiée en mémoire d'abord ;
//   (c) un vieux codex (productions compressées), un ZIP64, un navigateur sans
//       `DecompressionStream`, un bac sans lecteur gardent la lecture entière ET la borne de 2 Go ;
//   (d) les gardes : chemin suspect, contenu déguisé, fichier tronqué, tailles mensongères,
//       manifeste absent ;
//   (e) la borne : un codex de 2,4 Go s'ouvre en entier, un de 3,9 Go est accepté ; par la
//       lecture entière, plus de 2 Go reste refusé SANS être lu ;
//   (f) la comparaison, la fusion et `lireManifeste` lisent aussi par tranches ;
//   (g) « mettre à jour » après une ouverture réécrit un codex qui se rouvre à l'identique.
// TÉMOINS : la lecture par tranches débranchée ; la tranche rendue telle quelle ; la garde des
// tailles retirée ; le type des octets retiré.
// Au bac à sable : ce que WebKit fait d'un Blob rangé en IndexedDB se mesure sur l'appareil
// (plans de travail/MESURE-2026-12-23-codex-par-tranches-safari.md).
// Noms fictifs.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const consoleSandbox = { log() {}, warn() {}, info() {}, debug() {}, error() {} };
const GO = 1024 * 1024 * 1024;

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

/** Un magasin qui ne garde que la taille, le type et les 8 premiers octets : pour les gros codex. */
function creerMagasinLeger() {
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
function production(n, taille = 4096) {
    const o = new Uint8Array(taille);
    o.set([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);
    for (let i = 8; i < taille; i++) o[i] = (i * 31 + n * 7) & 0xff;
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
const PRODUCTIONS = () => ({ FT_banc_1: production(1), FT_banc_2: production(2, 9000), FT_banc_3: production(3, 17) });
const MANIFESTE = (cles, nombre) => JSON.stringify({
    formatVersion: '1.0', appVersion: '1.295.0', nom: 'Codex fictif', dateCreation: '2026-12-01T00:00:00.000Z',
    contenu: { cles: cles, nombreFichiersTravaux: nombre }
});

/** Le codex que l'application écrit aujourd'hui (productions rangées sans compression). */
async function codexDAujourdhui() {
    const { codex } = monterCodex(creerDb(ESPACE), creerMagasin(PRODUCTIONS()));
    const blob = (await codex.generer({})).blob;
    blob.name = 'codex-fictif.zip';
    return blob;
}

/** Un codex fabriqué par JSZip, pour choisir la compression et le contenu. */
async function codexFabrique({ compression = 'STORE', productions = PRODUCTIONS(), manifeste = true, enPlus = {}, extension = '.pdf' } = {}) {
    const zip = new JSZip();
    zip.file('donnees.json', JSON.stringify(ESPACE), { compression: 'DEFLATE' });
    for (const [id, blob] of Object.entries(productions)) {
        zip.file('travaux/' + id + extension, new Uint8Array(await blob.arrayBuffer()), { compression });
    }
    for (const [nom, contenu] of Object.entries(enPlus)) zip.file(nom, contenu, { compression: 'STORE' });
    if (manifeste) zip.file('codex-manifeste.json', MANIFESTE(Object.keys(ESPACE), Object.keys(productions).length), { compression: 'DEFLATE' });
    const blob = new Blob([await zip.generateAsync({ type: 'uint8array' })], { type: 'application/zip' });
    blob.name = 'codex-fabrique.zip';
    return blob;
}

/**
 * Un ZIP sans ses octets : les en-têtes, les textes et le répertoire sont vrais, le contenu des
 * productions est fabriqué à la lecture (l'en-tête d'un PDF, puis des zéros). `slice` ne
 * matérialise que la plage demandée : un codex de 3,9 Go se déclare sans prendre 3,9 Go.
 * `lectures` note la plus grande plage lue d'un coup.
 */
function codexSansSesOctets({ nombre, tailleDeChacune, tailles = null, mentir = null }) {
    const enc = new TextEncoder();
    const morceaux = [];   // { debut, octets } (vrai) ou { debut, taille, production: true }
    const fiches = [];
    let pos = 0;
    const lectures = { plusGrande: 0, enEntier: 0 };
    function entree(nom, methode, contenu, tailleReelle, virtuelle) {
        const n = enc.encode(nom);
        const tailleComp = virtuelle ? tailleReelle : contenu.length;
        const local = new Uint8Array(30 + n.length);
        const v = new DataView(local.buffer);
        v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x0800, true);
        v.setUint16(8, methode, true); v.setUint32(18, tailleComp, true); v.setUint32(22, tailleReelle, true);
        v.setUint16(26, n.length, true); local.set(n, 30);
        const offset = pos;
        morceaux.push({ debut: pos, octets: local }); pos += local.length;
        if (virtuelle) morceaux.push({ debut: pos, taille: tailleComp, production: true });
        else morceaux.push({ debut: pos, octets: contenu });
        pos += tailleComp;
        fiches.push({ n, methode, tailleComp, tailleReelle, offset });
    }
    const liste = [];
    for (let i = 0; i < nombre; i++) liste.push({ id: 'FT_gros_' + i, nomFichier: 'production-' + i + '.pdf', etudiantDA: String(1000000 + i), productionId: 'P1' });
    const donnees = { h2026_productions: [{ id: 'P1', titre: 'Production fictive' }], h2026_fichiersTravaux: liste };
    const texteDonnees = enc.encode(JSON.stringify(donnees));
    entree('donnees.json', 8, new Uint8Array(deflateRawSync(texteDonnees)), texteDonnees.length, false);
    const texteManifeste = enc.encode(MANIFESTE(Object.keys(donnees), nombre));
    entree('codex-manifeste.json', 8, new Uint8Array(deflateRawSync(texteManifeste)), texteManifeste.length, false);
    for (let i = 0; i < nombre; i++) entree('travaux/FT_gros_' + i + '.pdf', 0, null, tailles ? tailles[i] : tailleDeChacune, true);
    if (mentir) mentir(fiches);

    const debutRep = pos;
    const parties = fiches.map((f) => {
        const c = new Uint8Array(46 + f.n.length);
        const v = new DataView(c.buffer);
        v.setUint32(0, 0x02014b50, true); v.setUint16(4, 20, true); v.setUint16(6, 20, true); v.setUint16(8, 0x0800, true);
        v.setUint16(10, f.methode, true); v.setUint32(20, f.tailleComp, true); v.setUint32(24, f.tailleReelle, true);
        v.setUint16(28, f.n.length, true); v.setUint32(42, f.offset, true); c.set(f.n, 46);
        return c;
    });
    const tailleRep = parties.reduce((s, c) => s + c.length, 0);
    const rep = new Uint8Array(tailleRep + 22);
    let p = 0;
    parties.forEach((c) => { rep.set(c, p); p += c.length; });
    const w = new DataView(rep.buffer);
    w.setUint32(p, 0x06054b50, true); w.setUint16(p + 8, fiches.length, true); w.setUint16(p + 10, fiches.length, true);
    w.setUint32(p + 12, tailleRep, true); w.setUint32(p + 16, debutRep, true);
    morceaux.push({ debut: pos, octets: rep }); pos += rep.length;
    const taille = pos;

    function plage(a, b) {
        const sortie = new Uint8Array(b - a);
        for (const m of morceaux) {
            const fin = m.debut + (m.production ? m.taille : m.octets.length);
            const de = Math.max(a, m.debut);
            const jusqua = Math.min(b, fin);
            if (de >= jusqua) continue;
            if (m.production) {
                if (de === m.debut) sortie.set([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37].slice(0, jusqua - de), de - a);
            } else {
                sortie.set(m.octets.subarray(de - m.debut, jusqua - m.debut), de - a);
            }
        }
        return sortie;
    }
    return {
        name: 'codex-sans-ses-octets.zip',
        size: taille,
        lectures,
        slice(a = 0, b = taille) {
            a = Math.max(0, Math.min(a, taille)); b = Math.max(a, Math.min(b, taille));
            lectures.plusGrande = Math.max(lectures.plusGrande, b - a);
            return new Blob([plage(a, b)]);
        },
        arrayBuffer() { lectures.enEntier++; return Promise.reject(new Error('le fichier entier ne doit pas être lu')); }
    };
}

async function ouvrir(fichier, options) {
    const base = creerDb({});
    const magasin = creerMagasin();
    const { codex, compte } = monterCodex(base, magasin, options);
    const { stats } = await codex.charger(fichier);
    return { base, magasin, stats, compte };
}

async function attendreLesMemesProductions(magasin) {
    const attendues = PRODUCTIONS();
    expect([...magasin._blobs.keys()].sort()).toEqual(Object.keys(attendues).sort());
    for (const id of Object.keys(attendues)) {
        expect(await octets(magasin._blobs.get(id)), id).toEqual(await octets(attendues[id]));
    }
}

const SANS_TRANCHES = (s) => s.replace('var tranches = await _zipParTranches(fichierZip);', 'var tranches = null;');

describe('codex par tranches · le harnais', () => {
    it('une mutation qui ne mord pas est refusée', () => {
        expect(() => monterCodex(creerDb({}), creerMagasin(), { muter: (s) => s.replace('CHAINE_ABSENTE_TRANCHES', 'x') })).toThrow(/Témoin inerte/);
    });

    it('le codex écrit par l\'application range ses productions sans compression (garde de non-vide)', async () => {
        const entrees = await chargerLecteur().lireRepertoireZip(await codexDAujourdhui());
        const rangees = entrees.filter((e) => e.nom.indexOf('travaux/') === 0 && !e.dir);
        expect(rangees.map((e) => e.nom).sort()).toEqual(['travaux/FT_banc_1.pdf', 'travaux/FT_banc_2.pdf', 'travaux/FT_banc_3.pdf']);
        expect(rangees.every((e) => e.methode === 0)).toBe(true);
    });
});

describe('codex par tranches · (a) le codex d\'aujourd\'hui s\'ouvre sans lecture entière', () => {
    it('ni JSZip.loadAsync, ni FileReader ; chaque production revient octet pour octet', async () => {
        const { base, magasin, stats, compte } = await ouvrir(await codexDAujourdhui());
        expect(compte).toEqual({ loadAsync: 0, fileReader: 0 });
        expect(stats.lectureParTranches).toBe(true);
        expect(stats.incomplet).toBe(false);
        expect(stats.nbBlobs).toBe(3);
        await attendreLesMemesProductions(magasin);
        expect(base._map.get('h2026_productions')).toEqual(ESPACE.h2026_productions);
        expect(base._map.get('preferencesAffichage')).toEqual(ESPACE.preferencesAffichage);
    });

    it('témoin : la lecture par tranches débranchée, le fichier est relu en entier', async () => {
        const { stats, compte, magasin } = await ouvrir(await codexDAujourdhui(), { muter: SANS_TRANCHES });
        expect(compte).toEqual({ loadAsync: 1, fileReader: 1 });
        expect(stats.lectureParTranches).toBe(false);
        await attendreLesMemesProductions(magasin);   // l'ancien chemin ouvre toujours
    });
});

describe('codex par tranches · #1236 le type vient des octets, jamais du nom', () => {
    const PNG = new Blob([new Uint8Array([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 1, 2, 3, 4, 5, 6, 7, 8])]);
    const JPEG = new Blob([new Uint8Array([0xFF, 0xD8, 0xFF, 0xE0, 0, 0x10, 0x4A, 0x46, 0x49, 0x46, 0, 1, 2, 3, 4, 5])]);
    const melange = () => ({ FT_banc_1: production(1), FT_banc_2: PNG, FT_banc_3: JPEG });
    const TYPES = { FT_banc_1: 'application/pdf', FT_banc_2: 'image/png', FT_banc_3: 'image/jpeg' };

    it('par tranches : un PNG et un JPEG rangés sous un nom en .pdf gardent le type de leurs octets', async () => {
        const { magasin, stats } = await ouvrir(await codexFabrique({ productions: melange() }));
        expect(stats.lectureParTranches).toBe(true);
        for (const id of Object.keys(TYPES)) expect(magasin._blobs.get(id).type, id).toBe(TYPES[id]);
    });

    it('par la lecture entière (vieux codex compressé) : le même type, et les mêmes octets', async () => {
        const { magasin, stats } = await ouvrir(await codexFabrique({ productions: melange(), compression: 'DEFLATE' }));
        expect(stats.lectureParTranches).toBe(false);
        for (const id of Object.keys(TYPES)) expect(magasin._blobs.get(id).type, id).toBe(TYPES[id]);
        expect(await octets(magasin._blobs.get('FT_banc_2'))).toEqual(await octets(PNG));
    });

    it('à la fusion : la production prise de l\'autre codex est rangée avec son type', async () => {
        const magasin = creerMagasin();
        const { codex } = monterCodex(creerDb({}), magasin);
        const externe = await codex.lireExterne(await codexFabrique({ productions: melange() }));
        const bilan = await codex._fusionnerTravaux(externe._zip, externe.donnees, externe.travauxListe);
        expect(bilan.importes).toBe(3);
        for (const id of Object.keys(TYPES)) expect(magasin._blobs.get(id).type, id).toBe(TYPES[id]);
    });

    it('témoin : le type retiré de la lecture entière, le Blob de JSZip revient sans type', async () => {
        const { magasin } = await ouvrir(await codexFabrique({ productions: melange(), compression: 'DEFLATE' }), {
            muter: (s) => s.replace('var blobData = await _avecLeTypeDeSesOctets(await entries[0].async(\'blob\'));', 'var blobData = await entries[0].async(\'blob\');')
        });
        expect(magasin._blobs.get('FT_banc_2').type).toBe('');
    });
});

describe('codex par tranches · (b) ⛔ la tranche du fichier choisi n\'est jamais rangée telle quelle', () => {
    // Mesuré le 18 déc. 2026 dans Safari (Mac) : une tranche adossée au fichier choisi, rangée en
    // IndexedDB, fait écrire le fichier ENTIER pour chaque production (242 Go pour 896 Mo). Node
    // ne voit pas à quoi un Blob est adossé : le banc suit les tranches que le fichier rend.

    /** Le fichier choisi : chaque tranche rendue est notée, et dit si elle a été lue en mémoire. */
    function fichierSuivi(blob) {
        const tranches = [];
        return {
            name: 'codex-suivi.zip', size: blob.size, tranches,
            slice(a, b) {
                const t = blob.slice(a, b);
                const fiche = { blob: t, taille: t.size, luesEnMemoire: 0 };
                const lire = t.arrayBuffer.bind(t);
                t.arrayBuffer = () => { fiche.luesEnMemoire++; return lire(); };
                tranches.push(fiche);
                return t;
            }
        };
    }

    async function ouvrirSuivi(options) {
        const fichier = fichierSuivi(await codexFabrique());
        const magasin = creerMagasin();
        const { codex } = monterCodex(creerDb({}), magasin, options);
        await codex.charger(fichier);
        return { fichier, magasin };
    }

    it('aucun Blob rangé n\'est une tranche du fichier ; chaque production a été lue en mémoire une fois', async () => {
        const { fichier, magasin } = await ouvrirSuivi();
        const rendues = fichier.tranches.map((t) => t.blob);
        expect(magasin._blobs.size).toBe(3);
        for (const range of magasin._blobs.values()) expect(rendues.includes(range)).toBe(false);
        for (const taille of [4096, 9000, 17]) {
            const t = fichier.tranches.filter((x) => x.taille === taille);
            expect(t.length, 'tranche de ' + taille).toBe(1);
            expect(t[0].luesEnMemoire, 'tranche de ' + taille).toBe(1);
        }
    });

    it('témoin : la tranche rendue telle quelle, aucune production n\'est lue en mémoire', async () => {
        const { fichier } = await ouvrirSuivi({
            muter: (s) => s.replace('var tampon = await tranche.arrayBuffer();\n        return new Blob([tampon], { type: _typeDesOctets(new Uint8Array(tampon, 0, Math.min(16, tampon.byteLength))) });', 'return tranche;')
        });
        expect(fichier.tranches.filter((x) => x.taille === 9000)[0].luesEnMemoire).toBe(0);
    });

    it('la source : recopie en mémoire, et aucun `return tranche`', () => {
        const source = readFileSync(path.join(racine, 'js/codex.js'), 'utf8');
        const debut = source.indexOf('function _entreeParTranches(');
        const corps = source.slice(debut, source.indexOf('\n}\n', debut));
        expect(debut).toBeGreaterThan(-1);
        expect(corps).toContain('var tampon = await tranche.arrayBuffer();');
        expect(corps).toContain('return new Blob([tampon]');
        expect(corps).not.toMatch(/return\s+tranche\s*;/);
        expect(corps).not.toMatch(/tranche\.slice\(/);
    });
});

describe('codex par tranches · (c) ce qui garde la lecture entière et la borne de 2 Go', () => {
    it('un vieux codex aux productions compressées s\'ouvre comme avant, par JSZip', async () => {
        const { magasin, stats, compte } = await ouvrir(await codexFabrique({ compression: 'DEFLATE' }));
        expect(compte.loadAsync).toBe(1);
        expect(stats.lectureParTranches).toBe(false);
        expect(stats.incomplet).toBe(false);
        await attendreLesMemesProductions(magasin);
    });

    it('sans le lecteur de répertoire, l\'ouverture retombe sur JSZip', async () => {
        const { magasin, stats, compte } = await ouvrir(await codexDAujourdhui(), { sansLecteur: true });
        expect(compte.loadAsync).toBe(1);
        expect(stats.lectureParTranches).toBe(false);
        await attendreLesMemesProductions(magasin);
    });

    it('sans DecompressionStream, un codex aux textes compressés retombe sur JSZip', async () => {
        const { magasin, stats, compte } = await ouvrir(await codexFabrique(), { sansGonflage: true });
        expect(compte.loadAsync).toBe(1);
        expect(stats.lectureParTranches).toBe(false);
        await attendreLesMemesProductions(magasin);
    });

    it('plus de 2 Go par la lecture entière : refusé avec les mots d\'avant, SANS lire le fichier', async () => {
        const gros = codexSansSesOctets({ nombre: 3, tailleDeChacune: 800 * 1024 * 1024 });
        expect(gros.size).toBeGreaterThan(2 * GO);
        for (const options of [{ sansLecteur: true }, { sansGonflage: true }, { muter: SANS_TRANCHES }]) {
            const { codex, compte } = monterCodex(creerDb({}), creerMagasin(), options);
            const verdict = await codex.valider(gros);
            expect(verdict.valide).toBe(false);
            expect(verdict.erreurs[0]).toMatch(/^ZIP trop volumineux une fois décompressé \(.+\)\. Limite : 2 Go\.$/);
            expect(compte).toEqual({ loadAsync: 0, fileReader: 0 });
        }
        expect(gros.lectures.enEntier).toBe(0);
    });

    it('un ZIP64 garde la lecture entière (ici : refusé par JSZip, avec ses mots)', async () => {
        const o = new Uint8Array(await (await codexFabrique()).arrayBuffer());
        const v = new DataView(o.buffer);
        v.setUint32(o.length - 22 + 16, 0xFFFFFFFF, true);   // début du répertoire : « voir ZIP64 »
        const { codex, compte } = monterCodex(creerDb({}), creerMagasin());
        const verdict = await codex.valider(new Blob([o]));
        expect(compte.loadAsync).toBe(1);
        expect(verdict.valide).toBe(false);
        expect(verdict.erreurs[0]).toMatch(/^Fichier ZIP invalide : /);
    });
});

describe('codex par tranches · (d) les gardes tiennent', () => {
    it('un chemin suspect refuse le codex, rien n\'est écrit', async () => {
        const base = creerDb({});
        const magasin = creerMagasin();
        const { codex } = monterCodex(base, magasin);
        await expect(codex.charger(await codexFabrique({ enPlus: { 'travaux/../ailleurs.pdf': 'x' } }))).rejects.toThrow(/Codex invalide : Entrée ZIP suspecte/);
        expect(base._map.size).toBe(0);
        expect(magasin._blobs.size).toBe(0);
    });

    it('sans manifeste, le codex est refusé avec les mots d\'avant', async () => {
        const { codex, compte } = monterCodex(creerDb({}), creerMagasin());
        await expect(codex.charger(await codexFabrique({ manifeste: false }))).rejects.toThrow(/Manifeste manquant/);
        expect(compte.loadAsync).toBe(0);
    });

    it('un contenu déguisé (ni image ni PDF sous un nom en .pdf) est refusé et compté', async () => {
        const productions = PRODUCTIONS();
        productions.FT_banc_2 = new Blob([new Uint8Array([0x3c, 0x68, 0x74, 0x6d, 0x6c, 0x3e, 1, 2, 3])]);
        const { magasin, stats, compte } = await ouvrir(await codexFabrique({ productions }));
        expect(compte.loadAsync).toBe(0);
        expect(stats.blobsRefusesMagic).toEqual(['FT_banc_2']);
        expect(stats.incomplet).toBe(true);
        expect(magasin._blobs.has('FT_banc_2')).toBe(false);
        expect(magasin._blobs.has('FT_banc_1')).toBe(true);
    });

    it('un fichier tronqué (la fin manque) est refusé, rien n\'est écrit', async () => {
        const entier = await codexFabrique();
        const base = creerDb({});
        const magasin = creerMagasin();
        const { codex } = monterCodex(base, magasin);
        await expect(codex.charger(entier.slice(0, entier.size - 200))).rejects.toThrow(/Codex invalide : Fichier ZIP invalide/);
        expect(base._map.size).toBe(0);
        expect(magasin._blobs.size).toBe(0);
    });

    it('une production dont l\'en-tête local est abîmé est comptée en erreur, les autres reviennent', async () => {
        const entier = new Uint8Array(await (await codexFabrique()).arrayBuffer());
        const entrees = await chargerLecteur().lireRepertoireZip(new Blob([entier]));
        entier[entrees.find((e) => e.nom === 'travaux/FT_banc_2.pdf').offset] = 0;   // la signature de l'en-tête local
        const { magasin, stats } = await ouvrir(new Blob([entier]));
        expect(stats.lectureParTranches).toBe(true);
        expect(stats.blobsEchecs).toEqual([{ id: 'FT_banc_2', raison: 'erreur' }]);
        expect(stats.incomplet).toBe(true);
        expect([...magasin._blobs.keys()].sort()).toEqual(['FT_banc_1', 'FT_banc_3']);
    });

    describe('tailles mensongères : le codex est refusé avant toute écriture', () => {
        const cas = [
            ['une production déclare deux tailles différentes', (f) => { f[3].tailleReelle = f[3].tailleComp * 1000; }, /tailles incohérentes \(travaux\/FT_gros_1\.pdf\)/],
            ['une production déborde du fichier', (f) => { f[4].tailleComp = f[4].tailleReelle = 0xFFFFFF00; }, /entrée hors du fichier \(travaux\/FT_gros_2\.pdf\)/],
            ['une entrée pointe hors du fichier', (f) => { f[2].offset = 0xFFFFFF00; }, /entrée hors du fichier \(travaux\/FT_gros_0\.pdf\)/],
            ['les entrées se chevauchent : le total déclaré dépasse le fichier', (f) => { f[2].offset = f[3].offset = f[4].offset = 0; f[2].tailleComp = f[2].tailleReelle = f[3].tailleComp = f[3].tailleReelle = f[4].tailleComp = f[4].tailleReelle = 2800; }, /le contenu déclaré dépasse la taille du fichier/]
        ];
        for (const [titre, mentir, motif] of cas) {
            it(titre, async () => {
                const base = creerDb({});
                const magasin = creerMagasin();
                const { codex, compte } = monterCodex(base, magasin);
                const fichier = codexSansSesOctets({ nombre: 3, tailleDeChacune: 1024, mentir });
                await expect(codex.charger(fichier)).rejects.toThrow(motif);
                expect(compte).toEqual({ loadAsync: 0, fileReader: 0 });
                expect(base._map.size).toBe(0);
                expect(magasin._blobs.size).toBe(0);
            });
        }

        it('un texte compressé qui déclare gonfler au-delà de 2 Go est refusé (le plafond d\'avant)', async () => {
            const { codex } = monterCodex(creerDb({}), creerMagasin());
            const fichier = codexSansSesOctets({ nombre: 1, tailleDeChacune: 1024, mentir: (f) => { f[0].tailleReelle = 0xF0000000; } });
            const verdict = await codex.valider(fichier);
            expect(verdict.valide).toBe(false);
            expect(verdict.erreurs[0]).toMatch(/^ZIP trop volumineux une fois décompressé/);
        });

        it('témoin : la garde des tailles retirée, le codex menteur passe la validation', async () => {
            const { codex } = monterCodex(creerDb({}), creerMagasin(), {
                muter: (s) => s.replace('var refus = _refusDesTailles(entrees, fichier.size);', 'var refus = null;')
            });
            const fichier = codexSansSesOctets({ nombre: 3, tailleDeChacune: 1024, mentir: cas[3][1] });
            expect((await codex.valider(fichier)).valide).toBe(true);
        });
    });
});

describe('codex par tranches · (e) la borne devient celle du format', () => {
    it('un codex de 2,4 Go s\'ouvre en entier, une production en mémoire à la fois', async () => {
        const nombre = 300;
        const chacune = 8 * 1024 * 1024;
        const fichier = codexSansSesOctets({ nombre, tailleDeChacune: chacune });
        expect(fichier.size).toBeGreaterThan(2.3 * GO);
        const magasin = creerMagasinLeger();
        const { codex, compte } = monterCodex(creerDb({}), magasin);
        const { stats } = await codex.charger(fichier);
        expect(compte).toEqual({ loadAsync: 0, fileReader: 0 });
        expect(fichier.lectures.enEntier).toBe(0);
        expect(fichier.lectures.plusGrande).toBe(chacune);   // jamais plus d'une production lue d'un coup
        expect(stats.lectureParTranches).toBe(true);
        expect(stats.incomplet).toBe(false);
        expect(stats.nbBlobs).toBe(nombre);
        expect(magasin._fiches.size).toBe(nombre);
        for (const f of magasin._fiches.values()) {
            expect(f.taille).toBe(chacune);
            expect(f.type).toBe('application/pdf');
            expect(f.tete.slice(0, 4)).toEqual([0x25, 0x50, 0x44, 0x46]);
        }
    }, 120000);

    it('un codex de 3,9 Go est accepté, et la taille dite au pré-vol est la sienne', async () => {
        const fichier = codexSansSesOctets({ nombre: 39, tailleDeChacune: 100 * 1024 * 1024 });
        expect(fichier.size).toBeGreaterThan(3.8 * GO);
        expect(fichier.size).toBeLessThan(0xFFFFFFFF);
        const { codex, compte } = monterCodex(creerDb({}), creerMagasin());
        const verdict = await codex.valider(fichier);
        expect(verdict.erreurs).toEqual([]);
        expect(verdict.valide).toBe(true);
        expect(verdict._parTranches).toBe(true);
        expect(verdict._tailleDecompressee).toBeGreaterThan(39 * 100 * 1024 * 1024);
        expect(compte).toEqual({ loadAsync: 0, fileReader: 0 });
    });

    it('la taille décompressée est sommée comme par la lecture entière (pré-vol)', async () => {
        const fichier = await codexFabrique();
        const parTranches = await monterCodex(creerDb({}), creerMagasin()).codex.valider(fichier);
        const parJSZip = await monterCodex(creerDb({}), creerMagasin(), { muter: SANS_TRANCHES }).codex.valider(fichier);
        expect(parTranches._parTranches).toBe(true);
        expect(parJSZip._parTranches).toBe(false);
        expect(parTranches._tailleDecompressee).toBeGreaterThan(0);
        expect(parTranches._tailleDecompressee).toBe(parJSZip._tailleDecompressee);
    });

    it('`validerZipSecurite` garde sa borne de 2 Go pour ses autres appelants', () => {
        const source = readFileSync(path.join(racine, 'js/import-export.js'), 'utf8');
        expect(source).toContain('var TAILLE_MAX_DECOMPRESSEE = 2 * 1024 * 1024 * 1024; // 2 Go');
        const valider = chargerValiderZipSecurite({ TailleFichier: { dire: (n) => String(n) } });
        expect(valider({ files: { 'a.pdf': { dir: false, _data: { uncompressedSize: 2 * GO + 1 } } } }).valide).toBe(false);
    });
});

describe('codex par tranches · (f) les autres lecteurs', () => {
    it('la comparaison et la fusion : `lireCodexExterne` lit par tranches et sait lister', async () => {
        const { codex, compte } = monterCodex(creerDb({}), creerMagasin());
        const externe = await codex.lireExterne(await codexDAujourdhui());
        expect(compte).toEqual({ loadAsync: 0, fileReader: 0 });
        expect(externe.travauxListe.sort()).toEqual(['travaux/FT_banc_1.pdf', 'travaux/FT_banc_2.pdf', 'travaux/FT_banc_3.pdf']);
        expect(externe.donnees.h2026_productions).toEqual(ESPACE.h2026_productions);
    });

    it('la fusion range les productions prises de l\'autre codex, octet pour octet', async () => {
        const magasin = creerMagasin();
        const { codex, compte } = monterCodex(creerDb({}), magasin);
        const externe = await codex.lireExterne(await codexDAujourdhui());
        const bilan = await codex._fusionnerTravaux(externe._zip, externe.donnees, externe.travauxListe);
        expect(bilan).toMatchObject({ importes: 3, ignores: 0, erreurs: [], manquants: {} });
        expect(compte).toEqual({ loadAsync: 0, fileReader: 0 });
        await attendreLesMemesProductions(magasin);
    });

    it('un codex de 2,4 Go se lit pour la comparaison sans être chargé en mémoire', async () => {
        const fichier = codexSansSesOctets({ nombre: 300, tailleDeChacune: 8 * 1024 * 1024 });
        const { codex, compte } = monterCodex(creerDb({}), creerMagasin());
        const externe = await codex.lireExterne(fichier);
        expect(externe.travauxListe.length).toBe(300);
        expect(compte).toEqual({ loadAsync: 0, fileReader: 0 });
        expect(fichier.lectures.plusGrande).toBeLessThan(1024 * 1024);
    });

    it('`lireManifeste` ne lit que le répertoire et le manifeste', async () => {
        const fichier = codexSansSesOctets({ nombre: 300, tailleDeChacune: 8 * 1024 * 1024 });
        const { codex, compte } = monterCodex(creerDb({}), creerMagasin());
        const manifeste = await codex.lireManifeste(fichier);
        expect(manifeste.nom).toBe('Codex fictif');
        expect(compte).toEqual({ loadAsync: 0, fileReader: 0 });
        expect(fichier.lectures.plusGrande).toBeLessThan(1024 * 1024);
    });

    it('`lireManifeste` refuse un chemin suspect avec les mots d\'avant', async () => {
        const { codex } = monterCodex(creerDb({}), creerMagasin());
        await expect(codex.lireManifeste(await codexFabrique({ enPlus: { '../ailleurs.pdf': 'x' } }))).rejects.toThrow(/^ZIP refuse : Entrée ZIP suspecte/);
    });
});

describe('codex par tranches · (g) « mettre à jour » après une ouverture', () => {
    it('le codex réécrit depuis les productions rangées se rouvre avec les mêmes octets', async () => {
        const base = creerDb({});
        const magasin = creerMagasin();
        const { codex, compte } = monterCodex(base, magasin);
        await codex.charger(await codexDAujourdhui());
        expect(compte.loadAsync).toBe(0);
        const reecrit = (await codex.generer({})).blob;
        const { magasin: second, stats } = await ouvrir(reecrit);
        expect(stats.lectureParTranches).toBe(true);
        expect(stats.incomplet).toBe(false);
        await attendreLesMemesProductions(second);
    });
});
