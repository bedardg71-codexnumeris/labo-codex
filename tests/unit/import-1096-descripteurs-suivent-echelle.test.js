import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

// #1096 (1.289, lot C) — LES DESCRIPTEURS D'UNE GRILLE SUIVENT LEUR ÉCHELLE À L'IMPORT.
//
// Un critère garde ses textes de niveau sous `descripteurs.echelleId` + `parNiveau[code]`. Avant
// ce lot, seul le PARTAGE rebranchait cet id (`rebrancherReferences`, type grille). Dans l'import
// complet, l'import sélectif et la réouverture d'archive « en double », une échelle reçue qui
// changeait d'id (collision) laissait la grille reçue pointer l'ancien id, donc l'échelle LOCALE
// du même id : l'éditeur montrait les niveaux de l'échelle locale, et les textes passaient sous
// « Textes gardés d'une autre échelle ».
//
// CE QUE CE BANC JUGE, par les vrais chemins (seuls le DOM et la base sont simulés) :
//   A — import complet (ouvrirModalImport → previsualiserImport → executerImportConfigComplete) ;
//   B — import sélectif (… → executerImportSelectif) ;
//   C — réouverture d'archive « en double » (appliquerReimport, sélection posée) ;
//   D — l'écran : l'échelle que l'éditeur affiche (`descripteursGrille.echelleAffichee`) est
//       celle qui porte le niveau décrit.
// Partout : une grille déjà en place n'est pas touchée, et sans collision rien ne change.

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const ECHELLE_LOCALE = { id: 'E1', nom: 'Échelle locale', niveaux: [{ code: 'I', nom: 'Insuffisant' }] };
const ECHELLE_RECUE = { id: 'E1', nom: 'Échelle reçue', niveaux: [{ code: 'M', nom: 'Maîtrisé' }] };
const grille = (id, nom, echelleId = 'E1') => ({
    id, nom, criteres: [
        { id: 'CR_1', nom: 'Structure', type: 'holistique', ponderation: 60,
          descripteurs: { echelleId, parNiveau: { M: 'Le plan se suit sans effort.' }, pourVerifier: 'Mon plan se voit-il ?' } },
        { id: 'CR_2', nom: 'Langue', type: 'holistique', ponderation: 40 }
    ]
});
const echelleDes = (g) => g.criteres[0].descripteurs.echelleId;
const cloner = (v) => JSON.parse(JSON.stringify(v));

/* ------------------------------------------------------------ A — import complet */

class FauxFileReader { readAsText(f) { this.onload({ target: { result: f.texte } }); } }
const element = () => ({ innerHTML: '', textContent: '', value: '', style: {}, checked: false, dataset: {},
    classList: { add() {}, remove() {}, contains: () => false, toggle: () => false },
    appendChild() {}, insertAdjacentHTML() {}, remove() {}, addEventListener() {}, removeEventListener() {},
    setAttribute() {}, getAttribute: () => null, querySelector: () => null, querySelectorAll: () => [],
    focus() {}, click() {}, parentElement: { remove() {} } });

function monterComplet(magasin, compteur) {
    const db = {
        getSync: (k, d) => (magasin.has(k) ? cloner(magasin.get(k)) : d),
        setSync: (k, v) => { magasin.set(k, cloner(v)); },
        flush: async () => {}
    };
    const elements = {};
    const document = {
        getElementById: (id) => (elements[id] = elements[id] || element()),
        querySelector: () => null, querySelectorAll: () => [],
        createElement: element, body: { appendChild() {} }, addEventListener() {}
    };
    const succes = [];
    const w = chargerScript('js/import-export.js', {
        db, document, FileReader: FauxFileReader, cle: (k) => k,
        genererIdUnique: (p) => p + 'NEUF_' + (++compteur.n),
        echapperHtml: (t) => String(t),
        notifications: { succes(m) { succes.push(m); }, warning() {}, erreur() {} },
        confirm: () => false, alert() {}
    });
    return { w, elements, succes };
}

/** Importe `contenu` (une fois par élément de `passages`) dans `stock` ; rend le magasin. */
async function importerComplet(stock, contenu, passages = 1) {
    const magasin = new Map(Object.entries(cloner(stock)));
    const compteur = { n: 0 };
    for (let i = 0; i < passages; i++) {
        const { w, elements, succes } = monterComplet(magasin, compteur);
        const config = { metadata: { type: 'configuration-complete', nom: 'Essai fictif' }, contenu: cloner(contenu) };
        w.ouvrirModalImport();
        await elements.fichierImport.onchange({ target: { files: [
            { name: 'config-fictive.json', type: 'application/json', size: 10, texte: JSON.stringify(config) }] } });
        await w.executerImportConfigComplete();
        expect(succes, 'l\'import est allé au bout').toHaveLength(1);
    }
    return magasin;
}

describe('#1096 · A — import complet', () => {
    it('A.a échelle en collision : la grille reçue suit l\'échelle reçue', async () => {
        const m = await importerComplet(
            { echellesTemplates: [ECHELLE_LOCALE], grillesTemplates: [] },
            { echelles: [ECHELLE_RECUE], grilles: [grille('G2', 'Grille reçue')] });
        expect(m.get('echellesTemplates').map(e => e.id)).toEqual(['E1', 'ECH_NEUF_1']);
        const g = m.get('grillesTemplates');
        expect(g).toHaveLength(1);
        expect(g[0].id).toBe('G2');
        expect(echelleDes(g[0])).toBe('ECH_NEUF_1');
        // Le reste du critère n'a pas bougé.
        expect(g[0].criteres[0].descripteurs.parNiveau).toEqual({ M: 'Le plan se suit sans effort.' });
        expect(g[0].criteres[0].descripteurs.pourVerifier).toBe('Mon plan se voit-il ?');
        expect(g[0].criteres[1]).toEqual(grille('G2', 'x').criteres[1]);
    });

    it('A.b grille identique à celle en place : ni jumelle, ni grille en place touchée (#448)', async () => {
        const enPlace = grille('G1', 'Grille commune');
        const m = await importerComplet(
            { echellesTemplates: [ECHELLE_LOCALE], grillesTemplates: [enPlace] },
            { echelles: [ECHELLE_RECUE], grilles: [grille('G1', 'Grille commune')] });
        expect(m.get('grillesTemplates')).toEqual([enPlace]);
    });

    it('A.c grille en collision d\'id, contenu différent : renommée ET rebranchée ; celle en place intacte', async () => {
        const enPlace = grille('G1', 'Grille locale');
        const m = await importerComplet(
            { echellesTemplates: [ECHELLE_LOCALE], grillesTemplates: [enPlace] },
            { echelles: [ECHELLE_RECUE], grilles: [grille('G1', 'Grille reçue')] });
        const g = m.get('grillesTemplates');
        expect(g).toHaveLength(2);
        expect(g[0]).toEqual(enPlace);
        expect(g[1].id).toBe('GRILLE_NEUF_2');
        expect(echelleDes(g[1])).toBe('ECH_NEUF_1');
    });

    it('A.d témoin, sans collision d\'échelle : la grille entre telle quelle', async () => {
        const recue = grille('G2', 'Grille reçue', 'E9');
        const m = await importerComplet(
            { echellesTemplates: [ECHELLE_LOCALE], grillesTemplates: [] },
            { echelles: [{ ...ECHELLE_RECUE, id: 'E9' }], grilles: [recue] });
        expect(m.get('grillesTemplates')).toEqual([recue]);
        expect(m.get('echellesTemplates').map(e => e.id)).toEqual(['E1', 'E9']);
    });

    it('A.e témoin, échelle identique à celle en place : rien ne change d\'id', async () => {
        const recue = grille('G2', 'Grille reçue');
        const m = await importerComplet(
            { echellesTemplates: [ECHELLE_LOCALE], grillesTemplates: [] },
            { echelles: [ECHELLE_LOCALE], grilles: [recue] });
        expect(m.get('grillesTemplates')).toEqual([recue]);
        expect(m.get('echellesTemplates')).toHaveLength(1);
    });

    it('A.f une grille sans descripteurs entre telle quelle, même avec une échelle renommée', async () => {
        const sans = { id: 'G3', nom: 'Sans descripteurs', criteres: [{ id: 'CR_1', nom: 'Thèse', ponderation: 100 }] };
        const m = await importerComplet(
            { echellesTemplates: [ECHELLE_LOCALE], grillesTemplates: [] },
            { echelles: [ECHELLE_RECUE], grilles: [sans] });
        expect(m.get('grillesTemplates')).toEqual([sans]);
    });

    it('A.g SECOND PASSAGE du même fichier : ni échelle jumelle, ni grille jumelle', async () => {
        const stock = { echellesTemplates: [ECHELLE_LOCALE], grillesTemplates: [] };
        const contenu = { echelles: [ECHELLE_RECUE], grilles: [grille('G2', 'Grille reçue')],
            cartouches: { G2: [{ id: 'C1', nom: 'Cartouche reçue', grilleId: 'G2', echelleId: 'E1' }] },
            productions: [{ id: 'P1', titre: 'Dissertation', grilleId: 'G2', echelleId: 'E1', cartoucheId: 'C1' }] };
        const un = await importerComplet(stock, contenu, 1);
        const deux = await importerComplet(stock, contenu, 2);
        const trois = await importerComplet(stock, contenu, 3);
        expect(un.get('echellesTemplates').map(e => e.id)).toEqual(['E1', 'ECH_NEUF_1']);
        expect(un.get('productions')[0].echelleId).toBe('ECH_NEUF_1');
        for (const k of ['echellesTemplates', 'grillesTemplates', 'cartouches_G2']) {
            expect(deux.get(k), k + ' au second passage').toEqual(un.get(k));
            expect(trois.get(k), k + ' au troisième passage').toEqual(un.get(k));
        }
        // Hors du lot, mesuré et laissé : la PRODUCTION reçue, comparée avant son rebranchement
        // (étape 4), entre encore en jumelle au second passage, comme avant le lot. Signalé au
        // rapport ; le jour où c'est corrigé, ajouter 'productions' à la boucle ci-dessus.
        expect(deux.get('productions').map(p => p.echelleId)).toEqual(['ECH_NEUF_1', 'ECH_NEUF_1']);
    });

    it('A.h une échelle de même id au contenu ENCORE différent entre à côté (rien n\'est écarté à tort)', async () => {
        const autre = { id: 'E1', nom: 'Échelle reçue, retouchée', niveaux: [{ code: 'M', nom: 'Maîtrise' }] };
        const m = await importerComplet(
            { echellesTemplates: [ECHELLE_LOCALE, { ...ECHELLE_RECUE, id: 'ECH_DEJA' }], grillesTemplates: [] },
            { echelles: [autre], grilles: [grille('G2', 'Grille reçue')] });
        expect(m.get('echellesTemplates').map(e => e.id)).toEqual(['E1', 'ECH_DEJA', 'ECH_NEUF_1']);
        expect(echelleDes(m.get('grillesTemplates')[0])).toBe('ECH_NEUF_1');
    });
});

/* ------------------------------------------------------------ B — import sélectif */

const PREFIXE = 'a2031_';

async function importerSelectif(stock, fichier, coches) {
    const magasin = new Map(Object.entries(cloner(stock)).map(([k, v]) => [PREFIXE + k, v]));
    const db = {
        getSync: (k, d) => (magasin.has(k) ? cloner(magasin.get(k)) : d),
        setSync: (k, v) => { magasin.set(k, cloner(v)); return true; },
        get: async (k, d) => (magasin.has(k) ? cloner(magasin.get(k)) : d),
        set: async (k, v) => { magasin.set(k, cloner(v)); return true; },
        flush: async () => {}, keys: () => [...magasin.keys()]
    };
    const champFichier = element();
    const document = {
        getElementById: (id) => (id === 'fichierImport' ? champFichier : (id.startsWith('import-') ? null : element())),
        querySelector: () => null,
        querySelectorAll: (sel) => {
            const m = /^\.import-item-(\w+):checked$/.exec(sel);
            return m ? (coches[m[1]] || []).map((id) => ({ dataset: { itemId: id } })) : [];
        },
        body: element(), createElement: element, addEventListener() {}, removeEventListener() {}
    };
    let n = 0;
    const win = chargerScript('js/import-export.js', {
        db, document, cle: (k) => PREFIXE + k,
        echapperHtml: (t) => String(t == null ? '' : t),
        genererIdUnique: (p) => (p || 'ID_') + 'NEUF' + (++n),
        alert() {}, confirm: () => false,
        notifications: { succes() {}, erreur() {}, info() {}, avertissement() {} },
        FileReader: FauxFileReader
    });
    win.ouvrirModalImport();
    const texte = JSON.stringify(fichier);
    await champFichier.onchange({ target: { files: [{ name: 'sauvegarde-fictive.json', type: 'application/json', size: texte.length, texte }] } });
    await win.executerImportSelectif();
    return (k) => magasin.get(PREFIXE + k);
}

describe('#1096 · B — import sélectif', () => {
    it('B.a échelle en collision d\'id : la grille arrivée suit l\'échelle renommée', async () => {
        const lire = await importerSelectif(
            { echellesTemplates: [ECHELLE_LOCALE], grillesTemplates: [] },
            { grillesTemplates: [grille('G2', 'Grille reçue')], echellesTemplates: [ECHELLE_RECUE] },
            { grilles: ['G2'], echelles: ['E1'] });
        const echelles = lire('echellesTemplates');
        expect(echelles.map(e => e.nom)).toEqual(['Échelle locale', 'Échelle reçue']);
        expect(echelles[1].id).not.toBe('E1');
        const g = lire('grillesTemplates');
        expect(g).toHaveLength(1);
        expect(echelleDes(g[0])).toBe(echelles[1].id);
        expect(g[0].criteres[0].descripteurs.parNiveau).toEqual({ M: 'Le plan se suit sans effort.' });
    });

    it('B.b grille arrivée ET renommée (collision d\'id) : rebranchée sous son id neuf ; celle en place intacte', async () => {
        const enPlace = grille('G1', 'Grille locale');
        const lire = await importerSelectif(
            { echellesTemplates: [ECHELLE_LOCALE], grillesTemplates: [enPlace] },
            { grillesTemplates: [grille('G1', 'Grille reçue')], echellesTemplates: [ECHELLE_RECUE] },
            { grilles: ['G1'], echelles: ['E1'] });
        const g = lire('grillesTemplates');
        const idEchelleRecue = lire('echellesTemplates')[1].id;
        expect(g).toHaveLength(2);
        expect(g[0]).toEqual(enPlace);
        expect(g[1].id).not.toBe('G1');
        expect(echelleDes(g[1])).toBe(idEchelleRecue);
    });

    it('B.c une grille de même nom déjà en place est écartée et n\'est pas touchée', async () => {
        const enPlace = grille('G1', 'Grille commune');
        const lire = await importerSelectif(
            { echellesTemplates: [ECHELLE_LOCALE], grillesTemplates: [enPlace] },
            { grillesTemplates: [grille('G1', 'Grille commune')], echellesTemplates: [ECHELLE_RECUE] },
            { grilles: ['G1'], echelles: ['E1'] });
        expect(lire('grillesTemplates')).toEqual([enPlace]);
    });

    it('B.d échelle de même nom et mêmes codes déjà là sous un autre id : la grille arrivée la suit', async () => {
        const locale = { id: 'E_LOCAL', nom: 'Échelle reçue', niveaux: [{ code: 'M', nom: 'Maîtrisé' }] };
        const lire = await importerSelectif(
            { echellesTemplates: [locale], grillesTemplates: [] },
            { grillesTemplates: [grille('G2', 'Grille reçue')], echellesTemplates: [ECHELLE_RECUE] },
            { grilles: ['G2'], echelles: ['E1'] });
        expect(lire('echellesTemplates')).toHaveLength(1);
        expect(echelleDes(lire('grillesTemplates')[0])).toBe('E_LOCAL');
    });

    it('B.e témoin, sans collision : l\'id de l\'échelle des descripteurs ne bouge pas', async () => {
        const lire = await importerSelectif(
            { echellesTemplates: [ECHELLE_LOCALE], grillesTemplates: [] },
            { grillesTemplates: [grille('G2', 'Grille reçue', 'E9')], echellesTemplates: [{ ...ECHELLE_RECUE, id: 'E9' }] },
            { grilles: ['G2'], echelles: ['E9'] });
        expect(echelleDes(lire('grillesTemplates')[0])).toBe('E9');
        expect(lire('echellesTemplates').map(e => e.id)).toEqual(['E1', 'E9']);
    });

    it('B.f témoin, la grille seule est cochée : aucune table d\'échelles, rien ne bouge', async () => {
        const lire = await importerSelectif(
            { echellesTemplates: [ECHELLE_LOCALE], grillesTemplates: [] },
            { grillesTemplates: [grille('G2', 'Grille reçue')], echellesTemplates: [ECHELLE_RECUE] },
            { grilles: ['G2'] });
        expect(echelleDes(lire('grillesTemplates')[0])).toBe('E1');
        expect(lire('echellesTemplates')).toEqual([ECHELLE_LOCALE]);
    });
});

/* ------------------------------------------------------------ C — réouverture d'archive */

/**
 * `appliquerReimport` vit dans une IIFE et lit sa sélection dans la fenêtre (`_collecterSelection`).
 * Le banc joue la VRAIE tranche du fichier (de `_nettoyerMarqueurs` aux exports), la sélection
 * seule étant posée à la place de la fenêtre.
 */
async function rouvrir(selection, copieEnDouble) {
    const src = readFileSync(path.join(RACINE, 'js/reserve-ouvrir.js'), 'utf8');
    const debut = src.indexOf('function _nettoyerMarqueurs(item)');
    const fin = src.indexOf('   EXPORTS', debut);
    expect(debut).toBeGreaterThan(-1);
    expect(fin).toBeGreaterThan(debut);
    const tranche = src.slice(debut, src.lastIndexOf('/*', fin));
    const wie = chargerScript('js/import-export.js', {});
    const recu = {};
    let n = 0;
    const window = {
        rebrancherReferences: wie.rebrancherReferences,
        genererIdUnique: (p) => p + '_NEUF_' + (++n),
        importerGrillesExternes: (l) => { recu.grilles = cloner(l); return l.length; },
        importerEchellesExternes: (l) => { recu.echelles = cloner(l); return l.length; }
    };
    const document = { getElementById: (id) => (id === 'reserve-ouvrir-toggle-copie' ? { checked: copieEnDouble } : null) };
    const succes = [];
    const selectionComplete = Object.assign({ grilles: [], echelles: [], tampons: [], productions: [], cartouches: [], pratiques: [] }, cloner(selection));
    const appliquer = new Function('window', 'document', 'notifications', 'cle', 'fermerDialogue', '__selection',
        tranche + '\nfunction _collecterSelection() { return __selection; }\nreturn appliquerReimport;')(
        window, document, { succes: (t, d) => succes.push(d), erreur: (t, d) => { throw new Error(d); } },
        (k) => k, () => {}, selectionComplete);
    await appliquer();
    return { recu, succes, selection: selectionComplete };
}

describe('#1096 · C — réouverture d\'archive « en double »', () => {
    it('C.a échelle copiée en double : la grille rouverte avec elle suit la copie', async () => {
        const { recu, succes, selection } = await rouvrir({
            grilles: [grille('G2', 'Grille archivée')],
            echelles: [{ ...ECHELLE_RECUE, _doublon: true }]
        }, true);
        expect(recu.echelles[0].id).toBe('ECH_NEUF_1');
        expect(echelleDes(recu.grilles[0])).toBe('ECH_NEUF_1');
        expect(recu.grilles[0].id).toBe('G2');
        expect(succes[0]).toContain('1 référence(s) rebranchée(s) sur les copies');
        // L'archive lue n'est pas modifiée.
        expect(echelleDes(selection.grilles[0])).toBe('E1');
    });

    it('C.b grille ET échelle copiées en double : la copie de la grille suit la copie de l\'échelle', async () => {
        const { recu } = await rouvrir({
            grilles: [{ ...grille('G1', 'Grille archivée'), _doublon: true }],
            echelles: [{ ...ECHELLE_RECUE, _doublon: true }]
        }, true);
        expect(recu.grilles[0].id).toBe('GRILLE_NEUF_1');
        expect(echelleDes(recu.grilles[0])).toBe(recu.echelles[0].id);
        expect(recu.echelles[0].id).toBe('ECH_NEUF_2');
    });

    it('C.c témoin, sans « copie en double » : aucun id ne change', async () => {
        const { recu, succes } = await rouvrir({
            grilles: [grille('G2', 'Grille archivée')],
            echelles: [{ ...ECHELLE_RECUE, _doublon: true }]
        }, false);
        expect(recu.echelles[0].id).toBe('E1');
        expect(echelleDes(recu.grilles[0])).toBe('E1');
        expect(succes[0]).not.toContain('rebranchée');
    });

    it('C.d témoin, échelle sans doublon : rien à suivre', async () => {
        const { recu } = await rouvrir({ grilles: [grille('G2', 'Grille archivée')], echelles: [ECHELLE_RECUE] }, true);
        expect(echelleDes(recu.grilles[0])).toBe('E1');
    });
});

/* ------------------------------------------------------------ D — l'écran */

describe('#1096 · D — « Ce qui est attendu à chaque niveau » montre le niveau décrit', () => {
    it('D.a après l\'import complet, l\'échelle affichée pour le critère porte le niveau du texte', async () => {
        const m = await importerComplet(
            { echellesTemplates: [ECHELLE_LOCALE], grillesTemplates: [] },
            { echelles: [ECHELLE_RECUE], grilles: [grille('G2', 'Grille reçue')] });
        const src = readFileSync(path.join(RACINE, 'js/grilles.js'), 'utf8');
        const debut = src.indexOf('function echelleAfficheeDescripteurs(');
        const fin = src.indexOf('\n}\n', debut) + 3;
        const echelleAffichee = new Function(src.slice(debut, fin) + '\nreturn echelleAfficheeDescripteurs;')();
        const g = m.get('grillesTemplates')[0];
        const { echelle } = echelleAffichee(g.criteres[0], g.criteres, m.get('echellesTemplates'));
        expect(echelle.nom).toBe('Échelle reçue');
        const codesDecrits = Object.keys(g.criteres[0].descripteurs.parNiveau);
        const niveaux = echelle.niveaux.filter(nv => codesDecrits.includes(nv.code));
        expect(niveaux.map(nv => nv.nom), 'le texte « M » a son niveau, nommé').toEqual(['Maîtrisé']);
        // Avant le lot : `E1` désignait l'échelle LOCALE, qui n'a pas de niveau M.
        expect(ECHELLE_LOCALE.niveaux.some(nv => nv.code === 'M')).toBe(false);
    });
});
