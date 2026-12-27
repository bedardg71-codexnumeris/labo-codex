import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

// Sentinelle #522 lot 3a (30 août 2026) — LA COLLECTION DES PRODUCTIONS.
//
// Dix-huit sites, cinq fichiers, lisaient `cle('productions')`, y changeaient une
// entrée, puis réécrivaient la collection ENTIÈRE.
//
// ⚠⚠ ET LA CLÉ S'ÉCRIT DE DEUX FAÇONS. `getCleProductions()` REND
// `cle('productions')`, et `cleProductions` est une locale qui vaut la même
// chose. Une lecture par l'une et une écriture par l'autre, dans la même
// fonction, passent pour deux clés différentes à l'œil comme au grep — et la
// course devient invisible. C'est ce qui a failli faire sous-compter ce lot.
//
// ⮕ TROIS SITES PORTAIENT UNE FENÊTRE D'ATTENTE HUMAINE : `sauvegarderProduction`
// (la question du doublon), `supprimerProductionActive` et
// `supprimerProductionDefinitivement` (une confirmation). La collection lue AVANT
// la question écrasait tout ce qui s'était enregistré pendant.
//
// ↻ 1.306 (27 déc. 2026, #628, seconde moitié) : les deux chevrons de l'ancien tableau
// des productions (monter, descendre) sont retirés avec lui ; ils n'étaient dessinés que
// dans le bloc caché d'`index.html`. Leurs cas (A.b, A.c, B.a à B.c, C.d) partent avec
// eux, dont le défaut destructeur que ce lot avait fermé dans la descente (un id
// introuvable écrivait `evaluations[0] = undefined`). A.d garde sa course, avec la
// suppression en face du typage.
//
// ⚠⚠ LE BANC : chemin IndexedDB rétabli ET clone structuré. Sans le clone, deux
// lecteurs partagent le même tableau et le break-test refuse de rougir.

/* ------------------------------------------------------------------ harnais */

function fauxLocalStorage() {
    const ls = {};
    return {
        get length() { return Object.keys(ls).length; },
        key: (i) => Object.keys(ls)[i] ?? null,
        getItem: (k) => (k in ls ? JSON.stringify(ls[k]) : null),
        setItem: (k, v) => { ls[k] = JSON.parse(v); },
        removeItem: (k) => { delete ls[k]; }
    };
}

function fausseConnexionIDB() {
    const disque = new Map();
    const cloner = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
    return {
        transaction() {
            const store = {
                get(key) {
                    const req = {};
                    Promise.resolve().then(() => {
                        req.result = disque.has(key) ? { key, value: cloner(disque.get(key)) } : undefined;
                        if (req.onsuccess) req.onsuccess();
                    });
                    return req;
                },
                put(record) {
                    const req = {};
                    const fige = cloner(record.value);
                    Promise.resolve().then(() => {
                        if (req.onsuccess) req.onsuccess();
                        setTimeout(() => {
                            disque.set(record.key, fige);
                            if (tx.oncomplete) tx.oncomplete();
                        }, 0);
                    });
                    return req;
                },
                getAll() {
                    const req = {};
                    Promise.resolve().then(() => {
                        req.result = [...disque].map(([key, value]) => ({ key, value: cloner(value) }));
                        if (req.onsuccess) req.onsuccess();
                    });
                    return req;
                }
            };
            const tx = { objectStore: () => store };
            return tx;
        }
    };
}

async function monterDb() {
    const fenetre = { addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true };
    chargerScript('js/db.js', { localStorage: fauxLocalStorage() }, fenetre);
    await new Promise((res) => setTimeout(res, 25));
    if (!fenetre.db || fenetre.db.ready !== true) throw new Error('db non prête');
    const db = fenetre.db;
    db.db = fausseConnexionIDB();
    db.useIndexedDB = true;
    db.memoryCache.clear();
    return db;
}

// ⚠ Ici le document doit rendre des ÉLÉMENTS, pas `null` : les rafraîchissements
// d'affichage de productions.js écrivent dans `innerHTML` sans garde. Un
// document qui rend `null` ferait un rouge de BANC, pas un défaut — et ce
// fichier mesure des ÉCRITURES EN BASE, pas du rendu.
function elementInerte() {
    const el = {
        innerHTML: '', textContent: '', value: '', style: {},
        classList: { add() {}, remove() {}, contains: () => false, toggle: () => false },
        dataset: {},
        setAttribute() {}, getAttribute: () => null, removeAttribute() {},
        appendChild() {}, insertAdjacentHTML() {}, remove() {},
        addEventListener() {}, removeEventListener() {},
        querySelector: () => elementInerte(), querySelectorAll: () => [],
        closest: () => null, focus() {}, click() {}
    };
    return el;
}

function fauxDocument() {
    return {
        getElementById: () => elementInerte(),
        querySelector: () => elementInerte(),
        querySelectorAll: () => [],
        body: elementInerte(),
        createElement: () => elementInerte(),
        addEventListener() {}, removeEventListener() {}
    };
}

async function monterProductions({ productionEnEdition = null } = {}) {
    const db = await monterDb();
    const win = chargerScript('js/pratiques/pratique-registre.js', { db, cle: (k) => 'a2026_' + k });
    const globaux = {
        db,
        cle: (k) => 'a2026_' + k,
        echapperHtml: (t) => String(t == null ? '' : t),
        genererIdUnique: (p) => (p || 'PROD_') + Math.random().toString(36).slice(2, 8),
        alert: () => {}, confirm: () => true,
        notifications: { succes() {}, erreur() {}, info() {}, avertissement() {} },
        document: fauxDocument(),
        obtenirDonneesSelonMode: () => null,
        obtenirIdentiteCCUtilisateur: () => 'banc',
        // ⚠ Appelées en identifiant NU (pas `window.x`), donc à injecter dans les
        // globaux : les poser sur le sandbox rendu ne suffit pas. Elles vivent
        // dans productions-liste.js, hors de ce banc.
        // Déclarée dans js/config.js, chargé avant productions.js en production.
        productionEnEdition: null,
        afficherListeProductions: async () => {},
        chargerProductionPourModif: async () => {},
        annulerFormProduction: () => {}
    };
    chargerScript('js/productions.js', globaux, win);
    // La suppression de l'écran vit dans productions-liste.js : chargée quand un cas ouvre une fiche.
    if (productionEnEdition) {
        chargerScript('js/productions-liste.js', { ...globaux, productionEnEdition,
            productionSupprimable: win.productionSupprimable, getCleProductions: win.getCleProductions }, win);
    }

    // Aides d'affichage appelées par les rafraîchissements : hors sujet ici,
    // mais leur absence ferait un rouge de BANC, pas un défaut.
    win.boutonsReordonnerBloc = () => '';
    win.calculerEtStockerIndicesCP = () => {};
    win.afficherListeProductions = async () => {};

    for (const f of ['typerProductionCommeTerminale']) {
        if (typeof win[f] !== 'function') throw new Error(f + ' absent du sandbox');
    }
    return { db, win };
}

const CLE = 'a2026_productions';

const PRODUCTIONS = () => ([
    { id: 'P1', titre: 'Analyse', type: 'examen', ponderation: 25 },
    { id: 'P2', titre: 'Dissertation', type: 'examen', ponderation: 25 },
    { id: 'P3', titre: 'Portfolio', type: 'portfolio', ponderation: 50 }
]);

const idsDe = (liste) => liste.map((p) => p.id).join(',');

/* --------------------------------------- A — la course, sur le chemin réel */

describe('#522 lot 3a · A — deux gestes en rafale gardent LEURS DEUX effets', () => {

    // #489 (15 oct. 2026) : le verrou d'une production entière (`verrouillerEvaluation`) est
    // retiré. A.a (deux verrouillages) et B.d (verrou sur un id absent) partent avec lui ;
    // A.b et A.d gardent leur course, avec un autre geste en face.

    it('A.d un typage et une suppression concurrents s\'appliquent tous les deux', async () => {
        // ↻ 1.306 (#628) : la suppression en face est celle de l'écran (`supprimerProductionActive`,
        // productions-liste.js) ; `supprimerProduction`, sans bouton, est retirée.
        const { db, win } = await monterProductions({ productionEnEdition: 'P3' });
        await db.set(CLE, PRODUCTIONS());   // security-ok: littéral de banc, aucune source externe

        await Promise.all([
            win.typerProductionCommeTerminale('P1').catch(() => {}),
            win.supprimerProductionActive()
        ]);

        const liste = await db.get(CLE);
        expect(liste.find((p) => p.id === 'P1').type, 'le typage tient').toBe('terminale');
        expect(idsDe(liste), 'la suppression tient').toBe('P1,P2');
    });
});

/* ------------------------------------------------------------ B — les refus */

describe('#522 lot 3a · B — le geste impossible REFUSE, et ne détruit RIEN', () => {

    it('B.e deux typages concurrents ne créent QU\'UNE terminale', async () => {
        // ⚠ CE CAS NE MESURE PAS LA COURSE, et c'est assumé : privée de sa file,
        // `db.modifier` perd la première écriture, si bien qu'une seule terminale
        // survit AUSSI sur le code cassé — le témoin ne le fait pas rougir. Ce
        // qu'il verrouille, c'est le GARDE « une seule terminale » rejoué DANS le
        // mutateur : la mutation qui le retire, elle, le fait rougir.
        // ↻ 1.306 (#628) : la suppression en face est celle de l'écran (`supprimerProductionActive`,
        // productions-liste.js) ; `supprimerProduction`, sans bouton, est retirée.
        const { db, win } = await monterProductions({ productionEnEdition: 'P3' });
        await db.set(CLE, PRODUCTIONS());   // security-ok: littéral de banc, aucune source externe

        await Promise.all([
            win.typerProductionCommeTerminale('P1').catch(() => {}),
            win.typerProductionCommeTerminale('P2').catch(() => {})
        ]);

        const terminales = (await db.get(CLE)).filter((p) => p.type === 'terminale');
        expect(terminales, 'une seule terminale').toHaveLength(1);
    });

});

/* ------------------------------------------------- C — le cliquet du lot 3a */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');

// Les DEUX écritures de la même clé. Toute assertion qui n'en verrait qu'une
// laisserait la moitié du lot se rouvrir en silence.
const CLES = [
    /db\.set\(\s*getCleProductions\(\)/g,
    /db\.set\(\s*cleProductions\b/g,
    /db\.set\(\s*cle\('productions'\)/g
];

const FICHIERS = [
    'js/productions.js',
    'js/productions-liste.js',
    'js/productions-bibliotheque-ui.js',
    'js/productions-import-export.js'
    // ↻ 29 nov. 2026 (soir) : `js/pratiques-gestion.js` n'écrit plus les productions du tout. Le rangement d'une production
    // appartient à la pratique (`configuration.categories.rangement`) ; le banc `rangement-par-pratique-2026-11-29` le garde.
];

describe('#522 lot 3a · C — la course ne peut pas se rouvrir en silence', () => {

    it('C.a plus AUCUN db.set sur la collection des productions, sous AUCUNE de ses écritures', () => {
        for (const f of FICHIERS) {
            const src = lire(f);
            for (const motif of CLES) {
                expect((src.match(motif) || []).length, `${f} : ${motif}`).toBe(0);
            }
        }
    });

    it('C.b chaque fichier écrit par la file', () => {
        for (const f of FICHIERS) {
            expect(lire(f), `${f} : aucune écriture par la file`)
                .toMatch(/(?:db\.modifier|modifierEtAnnoncer)\(\s*(getCleProductions\(\)|cleProductions\b|cle\('productions'\))/);
        }
    });

    it('C.c la seule écriture directe restante est NOMMÉE, et sa raison tient', () => {
        // `importerProductionsExternes` est SYNCHRONE et rend un compteur : la
        // rendre asynchrone changerait son contrat, donc ses appelants. Même
        // motif que `importerPratiquesExternes` (lot 1) et
        // `importerEchellesExternes` (lot 2b).
        const src = lire('js/productions-liste.js');
        const directes = (src.match(/db\.setSync\(\s*(getCleProductions\(\)|cleProductions\b|cle\('productions'\))/g) || []).length;
        expect(directes, 'une seule, dans importerProductionsExternes').toBe(1);
        // ⚠ Elle est ASSIGNÉE à `window`, pas déclarée : chercher
        // « function importerProductionsExternes » rendait -1, donc un faux rouge.
        const debut = src.indexOf('window.importerProductionsExternes');
        expect(debut, 'importerProductionsExternes introuvable').toBeGreaterThan(-1);
        expect(src.slice(debut, debut + 3000)).toMatch(/db\.setSync\(/);
    });

    it('C.e les trois fenêtres d\'attente humaine écrivent DANS la file', () => {
        const cas = {
            'js/productions.js': 'sauvegarderProduction',
            'js/productions-liste.js': 'supprimerProductionActive',
            'js/productions-bibliotheque-ui.js': 'supprimerProductionDefinitivement'
        };
        for (const [f, nom] of Object.entries(cas)) {
            const src = lire(f);
            const debut = src.indexOf('function ' + nom + '(');
            expect(debut, `${nom} : introuvable`).toBeGreaterThan(-1);
            const corps = src.slice(debut, debut + 5000);
            // ↻ 1.306 : `sauvegarderProduction` écrit par `modifierEtAnnoncer` (la file, avec le témoin).
            // Le motif `db.modifier(` seul ne tenait, pour elle, que par le corps d'une voisine pris dans la tranche.
            expect(corps, `${nom} : n'écrit pas par la file`)
                .toMatch(/(?:db\.modifier|modifierEtAnnoncer)\(/);
        }
    });
});
