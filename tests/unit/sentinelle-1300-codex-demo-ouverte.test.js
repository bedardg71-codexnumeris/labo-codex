import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import { monterFichierSortant } from './_helpers/monter-fichier-sortant.js';

// =====================================================================
// SENTINELLE #1300 — LA DÉMO OUVERTE, LE CODEX PORTE LE RÉEL
// =====================================================================
//
// Mesuré le 20 nov. 2026 (banc temporaire, Chromium) : un trimestre réel, la démo ouverte,
// « Mettre à jour le codex » : `donnees.json` portait `trimestres`, `trimestreActif`,
// `infoCours`, `groupeCoursActif`, `cours`, `listeCours`, `enseignants`, `demo-actif`,
// `demo-etat-precedent` et `seancesCompletes_gc_GC_DEMO` avec les valeurs de la démo.
// Rouvrir ce codex mêlait la démo au réel. Correctif (`_commeHorsDeLaDemo`, js/codex.js) :
// le codex prend ces clés telles que la sortie de la démo les rendrait.
//
// CE QUE CE BANC JUGE, par le vrai `genererCodex` et `chargerCodex` de js/codex.js :
//   (a) écrire la démo ouverte : aucune valeur de la démo dans `donnees.json` ni dans le
//       manifeste ; le réel (pointeurs, cours, enseignant, trimestre actif) est celui d'avant
//       l'entrée ; un cours réel qui porte un id du pack sans la marque de la démo reste ;
//   (b) écrire hors de la démo : rien ne change (les mêmes clés globales restent) ;
//   (c) ouvrir un codex écrit avant le correctif (stock) : la base reçoit le réel, pas la démo.
// TÉMOIN : une mutation qui retire le correctif fait rougir (a) et (c).
// Le harnais est celui de sentinelle-t2-codex-sans-le-demo.test.js. Noms fictifs.
//
// (Ce qui suit est le harnais T2, repris tel quel.)
//
// Décision G1 de Grégoire (6 oct. 2026) : le codex n'emporte ni les clés `demo_*`, ni les
// fichiers que portent `demo_fichiersTravaux`, `demo_corbeilleFichiers` et
// `demo_annotationsTravaux`, ni leurs vignettes `thumbnail_<id>` (constat C4 de
// Rapports/AUDIT-2026-10-05-chantier-demo.md). Le démo se réinstalle depuis l'application.
// Corollaire : ouvrir un codex (ou en fusionner un) ne touche plus le démo installé.
//
// CE QUE CE BANC JUGE, par le vrai `genererCodex` / `chargerCodex` de js/codex.js :
//   (a) écrire : une copie réelle et des copies du démo côte à côte ; le codex porte la
//       réelle, pas celles du démo, ni leurs vignettes ; le manifeste ne les cite pas ;
//   (b) un id commun à une liste réelle et à une liste du démo reste à la copie réelle ;
//   (c) ouvrir un codex d'avant G1 qui porte le démo : rien du démo n'est écrit, le démo
//       installé reste tel quel, ses fichiers ne sont pas comptés perdus, et le plan de
//       purge ne range pas les fichiers du démo installé parmi les résidus ;
//   (d) fusionner : le démo n'est ni écrit, ni supprimé, ni compté ; ses fichiers ne sont
//       pas proposés à l'import.
// TÉMOINS : une mutation par filtre, en mémoire ; une mutation inerte est refusée.
// Noms fictifs.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const consoleSandbox = { log() {}, warn() {}, info() {}, debug() {}, error() {} };

class FauxFileReader {
    readAsArrayBuffer(blob) {
        blob.arrayBuffer().then(
            (buf) => { this.result = buf; if (this.onload) this.onload(); },
            () => { if (this.onerror) this.onerror(); }
        );
    }
}

function creerDb(initial = {}, blobIds = []) {
    const map = new Map(Object.entries(structuredClone(initial)));
    return {
        _map: map,
        ready: true,
        init: async () => {},
        get: async (k, def = null) => (map.has(k) ? map.get(k) : def),
        set: async (k, v) => { map.set(k, v); },
        remove: async (k) => { map.delete(k); },
        keys: async () => [...map.keys()],
        listBlobIds: async () => blobIds.slice(),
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

function monterCodex(db, magasin, muter) {
    const win = {
        addEventListener() {}, removeEventListener() {},
        afficherProgression() {}, majProgression() {}, masquerProgression() {},
        trimestreActif: 'h2026'
    };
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
    monterFichierSortant(win, { document: doc });
    const brut = readFileSync(path.join(racine, 'js/codex.js'), 'utf8');
    const code = muter ? muter(brut) : brut;
    if (muter && code === brut) throw new Error('Témoin inerte : la mutation n\'a rien remplacé dans js/codex.js.');
    const fn = new Function(
        'window', 'document', 'console', 'localStorage', 'sessionStorage', 'db',
        'travauxStockage', 'JSZip', 'FileReader', 'requestAnimationFrame',
        'uiDialogues', 'validerZipSecurite', 'setTimeout', 'navigator',
        '"use strict";\n' + code
    );
    fn(win, doc, consoleSandbox, stockage(), stockage(), db,
        magasin, JSZip, FauxFileReader, (cb) => setTimeout(cb, 0),
        { confirmerAction: async () => true, demanderSaisie: async () => null, informer: async () => {} },
        undefined, (cb) => setTimeout(cb, 0), { userAgent: 'BacASable/T2 (Node; test)' });
    return win.Codex;
}


const GC_REEL = { id: 'GC_REEL_1', nom: 'Groupe fictif 01' };
const INFO_REELLE = { id: 'COURS_REEL', code: '601-101-MQ', _groupeCoursId: 'GC_REEL_1' };
const COURS_REEL = { id: 'COURS_REEL', code: '601-101-MQ' };

// L'espace réel avant l'entrée dans la démo, et l'instantané que l'entrée a écrit.
function espaceDemoOuverte() {
    return {
        h2026_groupesCours: [GC_REEL],
        h2026_productions: [{ id: 'P1', titre: 'Production fictive' }],
        demo_groupesCours: [{ id: 'GC_DEMO' }],
        demo_listeCours: [{ id: 'demo-cours', isDemo: true }],
        trimestres: [
            { id: 'h2026', nom: 'Hiver 2026', actif: false },
            { id: 'demo', nom: 'Démonstration', actif: true, isDemo: true }
        ],
        trimestreActif: 'demo',
        infoCours: { id: 'demo-cours', _groupeCoursId: 'GC_DEMO' },
        groupeCoursActif: { id: 'GC_DEMO', horaireId: 'HOR_DEMO' },
        cours: [COURS_REEL, { id: 'demo-cours', isDemo: true }, { id: 'CREE_DANS_DEMO', isDemo: true, creeEnDemonstration: true }],
        listeCours: [{ id: 'demo-cours', isDemo: true }],
        enseignants: [{ id: 'ENS_REEL', nom: 'Personne fictive' }, { id: 'ENS_DEMO', nom: 'Enseignant de la démo' }],
        modeApplication: 'normal',
        etatTirage: { groupe: 'GC_DEMO' },
        seancesCompletes_gc_GC_DEMO: [{ date: '2025-09-02' }],
        seancesCompletes_gc_GC_REEL_1: [{ date: '2026-01-20' }],
        'demo-actif': 'true',
        'demo-etat-precedent': {
            trimestreActifId: 'h2026',
            infoCours: INFO_REELLE,
            groupeCoursActif: GC_REEL,
            modeApplication: 'normal',
            trimestres: [{ id: 'h2026', nom: 'Hiver 2026', actif: true }],
            listeCours: [],
            cours: [COURS_REEL],
            enseignants: [{ id: 'ENS_REEL', nom: 'Personne fictive' }],
            etatTirage: null,
            absentes: ['listeCours']
        }
    };
}

const SANS_CORRECTIF = (s) => s.replace("if (!reste || reste['demo-actif'] !== 'true') return reste;", 'return reste;');

function attendreLeReel(donnees) {
    // `_codex_etat` garde le manifeste du FICHIER ouvert (ce qu'il disait de lui-même) : hors des données.
    const texte = JSON.stringify(Object.fromEntries(Object.entries(donnees).filter(([c]) => !c.startsWith('_codex_'))));
    expect(texte).not.toMatch(/GC_DEMO|HOR_DEMO|ENS_DEMO|demo-cours|CREE_DANS_DEMO/);
    expect(donnees['demo-actif']).toBeUndefined();
    expect(donnees['demo-etat-precedent']).toBeUndefined();
    expect(donnees.trimestreActif).toBe('h2026');
    expect(donnees.trimestres).toEqual([{ id: 'h2026', nom: 'Hiver 2026', actif: true }]);
    expect(donnees.infoCours).toEqual(INFO_REELLE);
    expect(donnees.groupeCoursActif).toEqual(GC_REEL);
    expect(donnees.cours).toEqual([COURS_REEL]);
    expect(donnees.enseignants).toEqual([{ id: 'ENS_REEL', nom: 'Personne fictive' }]);
    expect(donnees.etatTirage).toBeUndefined();
    expect(donnees.listeCours).toBeUndefined();   // absente avant l'entrée, vide sans la démo
    expect(donnees.seancesCompletes_gc_GC_REEL_1).toEqual([{ date: '2026-01-20' }]);
}

async function ecrireDepuis(espace, muter) {
    const db = creerDb(espace);
    const codex = monterCodex(db, creerMagasin(), muter);
    const resultat = await codex.generer({});
    const zip = await JSZip.loadAsync(await resultat.blob.arrayBuffer());
    return {
        donnees: JSON.parse(await zip.file('donnees.json').async('string')),
        manifeste: JSON.parse(await zip.file('codex-manifeste.json').async('string')),
        zip
    };
}

describe('#1300 · (a) la démo ouverte, le codex porte le réel', () => {
    it('ni pointeur, ni cours, ni enseignant, ni séance de la démo ; le réel d\'avant l\'entrée', async () => {
        const { donnees, manifeste } = await ecrireDepuis(espaceDemoOuverte());
        attendreLeReel(donnees);
        expect(manifeste.contenu.cles.filter((c) => /demo/i.test(c))).toEqual([]);
        expect(manifeste.trimestre).toBe('h2026');
    });

    it('un cours réel qui porte un id du pack, sans la marque de la démo, reste', async () => {
        const espace = espaceDemoOuverte();
        espace.cours.push({ id: 'demo-cours-homonyme' });
        espace.demo_listeCours.push({ id: 'demo-cours-homonyme', isDemo: true });
        const { donnees } = await ecrireDepuis(espace);
        expect(donnees.cours).toEqual([COURS_REEL, { id: 'demo-cours-homonyme' }]);
    });

    it('break-test : sans le correctif, les valeurs de la démo partent (rouge attendu)', async () => {
        const { donnees } = await ecrireDepuis(espaceDemoOuverte(), SANS_CORRECTIF);
        expect(donnees['demo-actif']).toBe('true');
        expect(donnees.groupeCoursActif.id).toBe('GC_DEMO');
        expect(donnees.seancesCompletes_gc_GC_DEMO).toBeDefined();
    });
});

describe('#1300 · (b) hors de la démo, rien ne change', () => {
    it('les clés globales restent telles quelles', async () => {
        const espace = {
            trimestres: [{ id: 'h2026', actif: true }], trimestreActif: 'h2026',
            infoCours: INFO_REELLE, groupeCoursActif: GC_REEL, cours: [COURS_REEL],
            listeCours: [], enseignants: [{ id: 'ENS_REEL' }], modeApplication: 'normal',
            seancesCompletes_gc_GC_REEL_1: [{ date: '2026-01-20' }]
        };
        const { donnees } = await ecrireDepuis(espace);
        for (const c of Object.keys(espace)) expect(donnees[c]).toEqual(espace[c]);
    });
});

describe('#1300 · (c) ouvrir un codex écrit la démo ouverte, avant le correctif', () => {
    // Un codex d'avant le correctif n'a plus ses clés `demo_*` (T2) : les cours de la démo se
    // reconnaissent par le pack que l'application charge (`PACK_DEMARRAGE`, js/pack-demo-10.js).
    beforeAll(() => { globalThis.PACK_DEMARRAGE = { listeCours: [{ id: 'demo-cours' }] }; });
    afterAll(() => { delete globalThis.PACK_DEMARRAGE; });

    async function ouvrir(muter) {
        const ancien = await ecrireDepuis(espaceDemoOuverte(), SANS_CORRECTIF);
        const fichier = new Blob([await ancien.zip.generateAsync({ type: 'uint8array' })]);
        fichier.name = 'ancien.codex';
        const db = creerDb({});
        const codex = monterCodex(db, creerMagasin(), muter);
        await codex.charger(fichier);
        return Object.fromEntries(db._map);
    }

    it('la base reçoit le réel, pas la démo', async () => {
        attendreLeReel(await ouvrir());
    });

    it('break-test : sans le correctif, la démo entre dans la base (rouge attendu)', async () => {
        const base = await ouvrir(SANS_CORRECTIF);
        expect(base['demo-actif']).toBe('true');
        expect(base.infoCours.id).toBe('demo-cours');
    });
});
