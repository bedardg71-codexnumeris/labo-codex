// Tableau blanc, lot C2-a (28 déc. 2026) — la bibliothèque de tableaux modèles, sans navigateur.
//
// Jugé ici :
//   1. le rangement (js/tableau-blanc-bibliotheque.js) : l'ordre des écritures de « Garder » et d'« Utiliser », aucun
//      fichier copié, la case « Avec ce qui est écrit », le remplacement, la suppression, l'échec qui n'écrit rien à moitié ;
//   2. les règles du codex (js/codex.js) : la liste des images de la bibliothèque est une liste de fichiers, un modèle
//      est UNE rangée à la réunion de deux codex (fiche, contenu et images ensemble) ;
//   3. ce qui ne part pas : le fichier anonymisé, la démo ;
//   4. les registres : clés globales, contenu lu à la demande.
//
// Le geste entier, sur la vraie page : tests/integration/tableau-blanc-bibliotheque.spec.js.
// BREAK-TESTS joués le 28 déc. 2026 : dits au rapport du lot (§ 5), nommés à la fin du fichier.

import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { chargerCodex } from './_helpers/charger-codex.js';
import { tranche } from './_helpers/tranche.js';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const source = (f) => readFileSync(path.join(racine, f), 'utf8');
const Codex = chargerCodex().Codex;

let cles, win, T, B, magasin, journal, pannes;

function monter(donnees = {}) {
    pannes = {};
    journal = [];
    magasin = new Map();
    cles = new Map(Object.entries(JSON.parse(JSON.stringify(donnees))));
    const aLaDemande = (k) => /(^|_)tableauBlanc_.|^bibliothequeTableau_./.test(k);
    const ecrire = (k, v) => {
        if (pannes.cle && pannes.cle.test(k)) { const e = new Error('plus de place (banc)'); e.name = 'QuotaExceededError'; throw e; }
        journal.push('cle:' + k);
        cles.set(k, JSON.parse(JSON.stringify(v)));
    };
    const db = {
        getSync: (k, def = null) => (cles.has(k) && !aLaDemande(k) ? cles.get(k) : def),
        get: async (k, def = null) => (cles.has(k) ? cles.get(k) : def),
        setSync: ecrire,
        removeSync: (k) => { journal.push('retrait:' + k); cles.delete(k); },
        set: async (k, v) => ecrire(k, v),
        keysSync: () => Array.from(cles.keys())
    };
    const travauxStockage = {
        stockerBlob: async (id, blob) => {
            if (pannes.magasin) { const e = new Error('plus de place (banc)'); e.name = 'QuotaExceededError'; throw e; }
            journal.push('fichier:' + id);
            magasin.set(id, blob);
        },
        supprimerBlob: async (id) => { magasin.delete(id); }
    };
    win = chargerScript('js/date-en-lettres.js', { db });
    chargerScript('js/tableau-blanc-rangement.js', { db }, win);
    chargerScript('js/tableau-blanc-contenu.js', { db }, win);
    chargerScript('js/tableau-blanc-tableaux.js', { db }, win);
    chargerScript('js/tableau-blanc-bibliotheque.js', { db }, win);
    win.db = db;
    win.travauxStockage = travauxStockage;
    win.Codex = Codex;
    T = win.TableauBlancTableaux;
    B = win.TableauBlancBibliotheque;
}

beforeEach(() => monter());

const TRIM = 'h2031';
const AUTRE = 'a2031';
const GROUPE = { id: 'GC_A', coursId: 'C1', groupeNum: '00001' };
const FICHES = 'bibliothequeTableaux';
const IMAGES = 'imagesTableauxBibliotheque';
const contenuDe = (id) => 'bibliothequeTableau_' + id;
const image = (id, fichier) => ({ id, k: 'image', img: fichier, x: 100, y: 200, l: 400, r: 0.5 });
const trait = (id) => ({ id, k: 'trait', o: 'stylo', c: '#111111', e: 2, p: [0, 0, 0, 100, 0, 0] });
const INCONNU = { id: 'x1', k: 'objet-d-une-version-future', z: 4 };
const blob = (taille = 10) => ({ size: taille, type: 'image/jpeg' });
const ficheImage = (id) => ({ id, nomFichier: id + '.jpg', typeMIME: 'image/jpeg', largeur: 1200, hauteur: 800, tailleFichier: 10, source: 'tableau-blanc' });

/** Un tableau du trimestre, à deux photos, un trait et un objet inconnu, avec ses fichiers au magasin. */
function semer(trimestre = TRIM, id = 'TB_1') {
    const objets = [image('i1', 'TI_A'), image('i2', 'TI_B'), trait('t1'), INCONNU];
    cles.set(trimestre + '_tableauxBlancs', [{ id, nom: 'Schéma narratif', fond: 'quadrille', groupeCoursId: 'GC_A', images: ['TI_A', 'TI_B'], dateCreation: '2031-01-10T10:00:00Z', dateModification: '2031-01-10T10:00:00Z' }]);
    cles.set(trimestre + '_tableauBlanc_' + id, { version: 1, objets });
    cles.set(trimestre + '_imagesTableauBlanc', [ficheImage('TI_A'), ficheImage('TI_B')]);
    magasin.set('TI_A', blob());
    magasin.set('TI_B', blob());
    journal.length = 0;
    return { trimestreId: trimestre, id };
}
const instantane = () => JSON.stringify(Array.from(cles.entries()).sort());
const duTrimestre = (t = TRIM) => JSON.stringify(Array.from(cles.entries()).filter(([k]) => k.indexOf(t + '_') === 0).sort());

describe('bibliothèque · « Garder en bibliothèque »', () => {
    it('⭐ l\'ordre : les fiches des images, la petite vue (fichier puis fiche), le contenu, et la fiche du modèle EN DERNIER ; aucune photo n\'est copiée', async () => {
        const quoi = semer();
        const avant = duTrimestre();
        const m = await B.garder(quoi, { nom: 'Modèle', vue: blob(4000), jour: new Date('2031-02-01T12:00:00Z') });
        expect(m.id).toMatch(/^TM_/);
        expect(journal).toEqual(['cle:' + IMAGES, 'fichier:' + m.vue, 'cle:' + IMAGES, 'cle:' + contenuDe(m.id), 'cle:' + FICHES]);
        expect(m).toEqual({ id: m.id, nom: 'Modèle', fond: 'quadrille', source: 'personnel', gardeDe: 'TB_1', images: ['TI_A', 'TI_B'], vue: m.vue, dateCreation: '2031-02-01T12:00:00.000Z', dateModification: '2031-02-01T12:00:00.000Z' });
        expect(cles.get(IMAGES).map((f) => f.id)).toEqual(['TI_A', 'TI_B', m.vue]);
        expect(cles.get(IMAGES)[0], 'la fiche de l\'image garde ses mesures').toMatchObject({ largeur: 1200, hauteur: 800 });
        expect(Array.from(magasin.keys()).sort()).toEqual(['TI_A', 'TI_B', m.vue].sort());
        expect(duTrimestre(), 'le tableau du groupe ne change pas').toBe(avant);
    });

    it('⭐ « Avec ce qui est écrit » cochée : tout vient, l\'objet d\'un type inconnu compris ; décochée : seules les images', async () => {
        const quoi = semer();
        const tout = await B.garder(quoi, {});
        expect((await B.lireContenu(tout.id)).objets).toEqual([image('i1', 'TI_A'), image('i2', 'TI_B'), trait('t1'), INCONNU]);
        expect(tout.nom, 'sans nom donné, celui du tableau').toBe('Schéma narratif');
        const images = await B.garder(quoi, { avecEcrit: false });
        expect((await B.lireContenu(images.id)).objets.map((o) => o.k)).toEqual(['image', 'image']);
        expect(images.id).not.toBe(tout.id);
    });

    it('⭐ le contenu d\'un modèle ne se lit jamais de façon synchrone (clé à la demande), et sa clé n\'est pas celle d\'un trimestre', async () => {
        const m = await B.garder(semer(), {});
        expect(win.db.getSync(contenuDe(m.id), 'INVISIBLE')).toBe('INVISIBLE');
        const regle = /const CLE_A_LA_DEMANDE = (\/.*\/);/.exec(source('js/db.js'));
        const re = new RegExp(regle[1].slice(1, -1));
        expect(re.test(contenuDe(m.id))).toBe(true);
        expect(re.test(FICHES), 'la liste des fiches se lit au démarrage').toBe(false);
        expect(re.test(IMAGES)).toBe(false);
        expect(re.test('h2031_tableauBlanc_TB_1')).toBe(true);
    });

    it('⭐ en démo, rien n\'entre dans la bibliothèque : null, aucune écriture', async () => {
        const quoi = semer('demo');
        const avant = instantane();
        expect(await B.garder(quoi, { nom: 'De la démo', vue: blob() })).toBeNull();
        expect(instantane()).toBe(avant);
        expect(journal).toEqual([]);
        expect(magasin.size).toBe(2);
    });

    it('le tableau n\'est plus là, ou le modèle à remplacer n\'est plus là : null, aucune écriture', async () => {
        const quoi = semer();
        const avant = instantane();
        expect(await B.garder({ trimestreId: TRIM, id: 'TB_PARTI' }, {})).toBeNull();
        expect(await B.garder(quoi, { remplacer: 'TM_PARTI' })).toBeNull();
        expect(await B.garder(null, {})).toBeNull();
        expect(instantane()).toBe(avant);
    });

    it('⭐ plus de place pour le contenu : l\'échec est rejeté, et RIEN n\'est écrit à moitié (ni fiche, ni liste, ni vue)', async () => {
        const quoi = semer();
        const avant = instantane();
        pannes.cle = /^bibliothequeTableau_/;
        await expect(B.garder(quoi, { vue: blob(4000) })).rejects.toThrow('plus de place');
        pannes = {};
        expect(cles.get(FICHES) || []).toEqual([]);
        expect(cles.get(IMAGES)).toEqual([]);
        expect(Array.from(magasin.keys()).sort(), 'la vue est retirée, les photos du trimestre restent').toEqual(['TI_A', 'TI_B']);
        cles.delete(IMAGES);
        expect(instantane()).toBe(avant);
    });

    it('⭐ plus de place pour la petite vue : rejeté de même, les fiches d\'images inscrites sont défaites', async () => {
        const quoi = semer();
        pannes.magasin = true;
        await expect(B.garder(quoi, { vue: blob(4000) })).rejects.toThrow('plus de place');
        expect(cles.get(IMAGES)).toEqual([]);
        expect(cles.has(FICHES)).toBe(false);
        expect(Array.from(cles.keys()).filter((k) => k.indexOf('bibliothequeTableau_') === 0)).toEqual([]);
    });
});

describe('bibliothèque · remplacer un modèle', () => {
    it('⭐ le même modèle (même id, même date de création) reçoit le contenu neuf ; ses anciens fichiers partent, sauf ceux qu\'il reprend', async () => {
        const quoi = semer();
        const m = await B.garder(quoi, { nom: 'Modèle', vue: blob(4000), jour: new Date('2031-02-01T12:00:00Z') });
        // Le tableau perd sa seconde photo.
        cles.set(TRIM + '_tableauBlanc_TB_1', { version: 1, objets: [image('i1', 'TI_A'), trait('t9')] });
        cles.set(TRIM + '_tableauxBlancs', cles.get(TRIM + '_tableauxBlancs').map((f) => Object.assign({}, f, { images: ['TI_A'] })));
        cles.set(TRIM + '_imagesTableauBlanc', [ficheImage('TI_A')]);
        const r = await B.garder(quoi, { nom: 'Modèle', remplacer: m.id, vue: blob(5000), jour: new Date('2031-03-01T12:00:00Z') });
        expect(r.id).toBe(m.id);
        expect([r.dateCreation, r.dateModification]).toEqual(['2031-02-01T12:00:00.000Z', '2031-03-01T12:00:00.000Z']);
        expect(r.images).toEqual(['TI_A']);
        expect(r.vue).not.toBe(m.vue);
        expect(cles.get(FICHES).length).toBe(1);
        expect(cles.get(IMAGES).map((f) => f.id).sort()).toEqual(['TI_A', r.vue].sort());
        expect(magasin.has(m.vue), 'l\'ancienne vue').toBe(false);
        expect(magasin.has('TI_B'), 'plus aucune liste ne désigne TI_B').toBe(false);
        expect((await B.lireContenu(m.id)).objets.map((o) => o.id)).toEqual(['i1', 't9']);
    });

    it('⭐ remplacer un modèle ne change pas un tableau déjà tiré de lui, et lui laisse ses fichiers', async () => {
        const quoi = semer();
        const m = await B.garder(quoi, {});
        const tire = await B.utiliser(m.id, AUTRE, { groupeActif: GROUPE });
        const avant = duTrimestre(AUTRE);
        cles.set(TRIM + '_tableauBlanc_TB_1', { version: 1, objets: [trait('t9')] });
        cles.set(TRIM + '_tableauxBlancs', cles.get(TRIM + '_tableauxBlancs').map((f) => { const g = Object.assign({}, f); delete g.images; return g; }));
        cles.set(TRIM + '_imagesTableauBlanc', []);
        await B.garder(quoi, { remplacer: m.id });
        expect(duTrimestre(AUTRE)).toBe(avant);
        expect(tire.images).toEqual(['TI_A', 'TI_B']);
        expect(cles.get(IMAGES)).toEqual([]);
        expect(magasin.has('TI_A') && magasin.has('TI_B'), 'le tableau tiré les désigne encore').toBe(true);
    });

    it('« déjà gardé » se reconnaît sans rien écrire au trimestre : par `gardeDe` du modèle ou `modele` du tableau', async () => {
        const quoi = semer();
        const m = await B.garder(quoi, {});
        const fiches = B.lireFiches();
        expect(B.modelesDuTableau(fiches, { id: 'TB_1' }).map((f) => f.id)).toEqual([m.id]);
        expect(B.modelesDuTableau(fiches, { id: 'TB_TIRE', modele: m.id }).map((f) => f.id)).toEqual([m.id]);
        expect(B.modelesDuTableau(fiches, { id: 'TB_AUTRE' })).toEqual([]);
    });
});

describe('bibliothèque · « Utiliser dans ce trimestre »', () => {
    it('⭐ l\'ordre : les fiches des images à la liste d\'arrivée, le contenu, puis la fiche du tableau ; aucun fichier copié ; la petite vue ne suit pas', async () => {
        const m = await B.garder(semer(), { vue: blob(4000) });
        journal.length = 0;
        const t = await B.utiliser(m.id, AUTRE, { groupeActif: GROUPE });
        expect(journal).toEqual(['cle:' + AUTRE + '_imagesTableauBlanc', 'cle:' + AUTRE + '_tableauBlanc_' + t.id, 'cle:' + AUTRE + '_tableauxBlancs']);
        expect(t).toMatchObject({ nom: 'Schéma narratif', fond: 'quadrille', modele: m.id, groupeCoursId: 'GC_A', images: ['TI_A', 'TI_B'] });
        expect(cles.get(AUTRE + '_imagesTableauBlanc').map((f) => f.id)).toEqual(['TI_A', 'TI_B']);
        expect(cles.get(AUTRE + '_tableauBlanc_' + t.id).objets).toEqual((await B.lireContenu(m.id)).objets);
        expect(magasin.size).toBe(3);
    });

    it('un nom déjà pris dans le groupe reçoit « (2) », puis « (3) »', async () => {
        const m = await B.garder(semer(), {});
        expect((await B.utiliser(m.id, TRIM, { groupeActif: GROUPE })).nom).toBe('Schéma narratif (2)');
        expect((await B.utiliser(m.id, TRIM, { groupeActif: GROUPE })).nom).toBe('Schéma narratif (3)');
        expect(T.nomDuTirage([{ nom: 'A' }, { nom: 'A (2)' }], 'B')).toBe('B');
    });

    it('⭐ le modèle n\'est plus là, ou son contenu n\'est plus là : null, RIEN n\'est écrit au trimestre', async () => {
        const m = await B.garder(semer(), {});
        journal.length = 0;
        expect(await B.utiliser('TM_PARTI', AUTRE, { groupeActif: GROUPE })).toBeNull();
        cles.delete(contenuDe(m.id));
        expect(await B.utiliser(m.id, AUTRE, { groupeActif: GROUPE })).toBeNull();
        expect(journal).toEqual([]);
        expect(duTrimestre(AUTRE)).toBe('[]');
    });
});

describe('bibliothèque · les fichiers d\'un modèle', () => {
    it('⭐ LE CAS DU LOT : le trimestre d\'origine supprimé, la bibliothèque désigne encore les photos ; le modèle utilisé les rend', async () => {
        const m = await B.garder(semer(), { vue: blob(4000) });
        Array.from(cles.keys()).filter((k) => k.indexOf(TRIM + '_') === 0).forEach((k) => cles.delete(k));
        const designes = Codex.idsReferencesParLesListes(Object.fromEntries(cles));
        expect(Object.keys(designes).sort()).toEqual(['TI_A', 'TI_B', m.vue].sort());
        const t = await B.utiliser(m.id, AUTRE, { groupeActif: GROUPE });
        expect(t.images).toEqual(['TI_A', 'TI_B']);
        expect(magasin.has('TI_A') && magasin.has('TI_B')).toBe(true);
    });

    it('⭐ le tableau d\'origine supprimé : les photos restent (le modèle les désigne) ; le modèle supprimé à son tour, elles partent avec sa vue', async () => {
        const m = await B.garder(semer(), { vue: blob(4000) });
        await T.libererImages(TRIM, T.supprimer(TRIM, 'TB_1'));
        expect(cles.get(TRIM + '_imagesTableauBlanc')).toEqual([]);
        expect(magasin.has('TI_A') && magasin.has('TI_B')).toBe(true);
        expect(await B.supprimer(m.id)).toBe(true);
        expect(cles.get(FICHES)).toEqual([]);
        expect(cles.has(contenuDe(m.id))).toBe(false);
        expect(cles.get(IMAGES)).toEqual([]);
        expect(magasin.size).toBe(0);
    });

    it('⭐ le modèle supprimé d\'abord : les photos restent au tableau du trimestre ; deux modèles qui partagent une photo se la gardent', async () => {
        const quoi = semer();
        const un = await B.garder(quoi, { vue: blob(4000) });
        const deux = await B.garder(quoi, {});
        await B.supprimer(un.id);
        expect(cles.get(IMAGES).map((f) => f.id), 'le second modèle les désigne encore').toEqual(['TI_A', 'TI_B']);
        expect(magasin.has(un.vue)).toBe(false);
        await B.supprimer(deux.id);
        expect(cles.get(IMAGES)).toEqual([]);
        expect(magasin.has('TI_A') && magasin.has('TI_B'), 'le tableau du trimestre les désigne').toBe(true);
        expect(await B.supprimer('TM_PARTI')).toBe(false);
    });

    it('`libererImages` ne retire jamais un fichier qu\'une fiche de modèle nomme encore', async () => {
        const m = await B.garder(semer(), {});
        const r = await B.libererImages(['TI_A', 'TI_INCONNU']);
        expect(r.sorties).not.toContain('TI_A');
        expect(r.retires).not.toContain('TI_A');
        expect(cles.get(IMAGES).map((f) => f.id)).toEqual(['TI_A', 'TI_B']);
        expect(B.fichiersDesModeles()).toMatchObject({ TI_A: true, TI_B: true });
        expect(m.images).toEqual(['TI_A', 'TI_B']);
    });

    it('renommer change le nom et la date ; un nom vide est refusé ; un modèle fourni par Luciole ne se renomme pas', async () => {
        const m = await B.garder(semer(), { jour: new Date('2031-02-01T12:00:00Z') });
        expect(B.renommer(m.id, '  Nouveau nom ').nom).toBe('Nouveau nom');
        expect(B.renommer(m.id, '   ')).toBeNull();
        expect(B.ficheDe(m.id).nom).toBe('Nouveau nom');
        cles.set(FICHES, cles.get(FICHES).concat([{ id: 'TM_L', nom: 'Fourni', source: 'luciole' }]));
        expect(B.renommer('TM_L', 'Autre')).toBeNull();
    });
});

describe('bibliothèque · les règles du codex', () => {
    const ficheModele = (id, plus = {}) => Object.assign({ id, nom: 'Modèle ' + id, fond: 'uni', source: 'personnel', dateCreation: '2031-01-10T10:00:00Z', dateModification: '2031-01-10T10:00:00Z' }, plus);
    const contenu = (...ids) => ({ version: 1, objets: ids.map((id) => trait(id)) });

    function reunir(local, externe, choix = {}) {
        const analyse = Codex._analyserFusion(local, externe, {});
        const apres = JSON.parse(JSON.stringify(local));
        const ecrites = Codex._clesAEcrire(analyse, choix);
        ecrites.forEach((k) => {
            const v = Codex._valeurApresFusion(k, local[k] === undefined ? null : local[k], externe, analyse, choix, {});
            if (v !== undefined) apres[k] = v;
        });
        return { analyse, apres, ecrites };
    }
    function coherent(donnees) {
        const ids = (donnees[FICHES] || []).map((f) => f.id).sort();
        const contenus = Object.keys(donnees).filter((k) => k.indexOf('bibliothequeTableau_') === 0).map((k) => k.slice('bibliothequeTableau_'.length)).sort();
        return JSON.stringify(ids) === JSON.stringify(contenus);
    }

    it('⭐ la liste des images de la bibliothèque est une liste de fichiers : ses fichiers sont DÉSIGNÉS, et ne sont pas du démo', () => {
        expect(Codex.LISTES_DE_FICHIERS).toContain(IMAGES);
        expect(Codex.cleReferenceDesFichiers(IMAGES)).toBeTruthy();
        expect(Codex.cleReferenceDesFichiers(FICHES)).toBeFalsy();
        const donnees = { [IMAGES]: [{ id: 'TI_M' }, { id: 'TV_M' }], [FICHES]: [ficheModele('TM_1', { images: ['TI_M', 'TI_SANS_FICHE'] })], demo_imagesTableauBlanc: [{ id: 'TI_DEMO' }] };
        const ids = Codex.idsReferencesParLesListes(donnees);
        expect([ids.TI_M, ids.TV_M]).toEqual([true, true]);
        expect(ids.TI_SANS_FICHE, 'la fiche du modèle ne protège pas un fichier : seule la liste le fait').toBeUndefined();
        expect(Object.keys(Codex.partDuDemo(donnees).ids)).toEqual(['TI_DEMO']);
        expect(Codex.LISTES_DU_DEMO).not.toContain(IMAGES);
    });

    it('⭐ un modèle seulement dans l\'autre codex vient ENTIER : le contenu avant la fiche, ses images avec leurs fichiers', () => {
        const local = { [FICHES]: [ficheModele('ICI')], [contenuDe('ICI')]: contenu('a') };
        const externe = { [FICHES]: [ficheModele('LABAS', { images: ['TI_L'], vue: 'TV_L' })], [contenuDe('LABAS')]: contenu('b', 'c'), [IMAGES]: [{ id: 'TI_L', nomFichier: 'TI_L.jpg' }, { id: 'TV_L', nomFichier: 'TV_L.jpg' }] };
        const { analyse, apres, ecrites } = reunir(local, externe);
        expect(analyse.conflits).toEqual([]);
        expect(apres[FICHES].map((f) => f.id)).toEqual(['ICI', 'LABAS']);
        expect(apres[contenuDe('LABAS')]).toEqual(contenu('b', 'c'));
        expect(apres[IMAGES].map((f) => f.id)).toEqual(['TI_L', 'TV_L']);
        expect(Codex._copiesPrisesDeLAutre(analyse, {})).toEqual({ TI_L: true, TV_L: true });
        expect(coherent(apres)).toBe(true);
        expect(ecrites.indexOf(contenuDe('LABAS'))).toBeLessThan(ecrites.indexOf(FICHES));
    });

    it('⭐ le même modèle changé des deux côtés : UNE rangée ; « garder ici » ne change rien, « prendre l\'autre » prend la fiche ET le contenu', () => {
        const local = { [FICHES]: [ficheModele('M1', { dateModification: '2031-01-11T10:00:00Z' })], [contenuDe('M1')]: contenu('ici') };
        const externe = { [FICHES]: [ficheModele('M1', { dateModification: '2031-01-12T10:00:00Z', nom: 'Remplacé là-bas' })], [contenuDe('M1')]: contenu('labas1', 'labas2') };
        const garde = reunir(local, externe, {});
        expect(garde.analyse.conflits).toEqual([{ cle: FICHES, id: 'M1' }]);
        expect(garde.apres).toEqual(local);
        const pris = reunir(local, externe, { [FICHES + '\nM1']: 'externe' });
        expect(pris.apres[FICHES][0].nom).toBe('Remplacé là-bas');
        expect(pris.apres[contenuDe('M1')]).toEqual(contenu('labas1', 'labas2'));
        expect(coherent(pris.apres)).toBe(true);
    });

    it('⭐ deux fiches identiques, deux contenus différents : la différence est montrée ; une fiche sans contenu ne vient pas ; un contenu sans fiche non plus', () => {
        const local = { [FICHES]: [ficheModele('M1')], [contenuDe('M1')]: contenu('ici') };
        expect(reunir(local, { [FICHES]: [ficheModele('M1')], [contenuDe('M1')]: contenu('labas') }).analyse.conflits).toEqual([{ cle: FICHES, id: 'M1' }]);
        const orpheline = reunir(local, { [FICHES]: [ficheModele('M1'), ficheModele('ORPHELINE')], [contenuDe('M1')]: contenu('ici'), [contenuDe('FANTOME')]: contenu('z') });
        expect(orpheline.apres[FICHES].map((f) => f.id)).toEqual(['M1']);
        expect(Object.prototype.hasOwnProperty.call(orpheline.apres, contenuDe('FANTOME'))).toBe(false);
    });

    it('les tableaux d\'un trimestre se réunissent comme avant, à côté des modèles', () => {
        const local = { h2031_tableauxBlancs: [{ id: 'T1', nom: 'a' }], h2031_tableauBlanc_T1: contenu('a') };
        const externe = { h2031_tableauxBlancs: [{ id: 'T2', nom: 'b' }], h2031_tableauBlanc_T2: contenu('b'), [FICHES]: [ficheModele('M2')], [contenuDe('M2')]: contenu('m') };
        const { apres } = reunir(local, externe);
        expect(apres.h2031_tableauxBlancs.map((f) => f.id)).toEqual(['T1', 'T2']);
        expect(apres.h2031_tableauBlanc_T2).toEqual(contenu('b'));
        expect(apres[contenuDe('M2')]).toEqual(contenu('m'));
    });
});

describe('bibliothèque · la suppression d\'un trimestre et les « fichiers restés »', () => {
    const F = chargerScript('js/fichiers-restes.js', { db: {} }).FichiersRestes;
    const DONNEES = {
        a2030_imagesTableauBlanc: [{ id: 'TI_PARTAGE' }, { id: 'TI_DU_TRIMESTRE' }],
        a2030_tableauxBlancs: [{ id: 'TB_1', images: ['TI_PARTAGE', 'TI_DU_TRIMESTRE'] }],
        bibliothequeTableaux: [{ id: 'TM_1', images: ['TI_PARTAGE'], vue: 'TV_1' }],
        imagesTableauxBibliotheque: [{ id: 'TI_PARTAGE' }, { id: 'TV_1' }]
    };

    it('⭐ supprimer le trimestre retire ses fichiers, SAUF ceux que la bibliothèque désigne', () => {
        const plan = F.planifierSuppression(Codex, DONNEES, ['a2030_imagesTableauBlanc', 'a2030_tableauxBlancs']);
        expect(plan.aRetirer).toEqual(['TI_DU_TRIMESTRE']);
        expect(plan.gardes).toContain('TI_PARTAGE');
    });

    it('⭐ la recherche des « fichiers restés » ne montre ni l\'image ni la petite vue d\'un modèle, même sans aucun trimestre', () => {
        const vieux = '2031-01-01T00:00:00Z';
        const fichiers = ['TI_PARTAGE', 'TV_1', 'TI_ORPHELIN'].map((id) => ({ id, dateStored: vieux, taille: 10 }));
        const seule = { bibliothequeTableaux: DONNEES.bibliothequeTableaux, imagesTableauxBibliotheque: DONNEES.imagesTableauxBibliotheque };
        const plan = F.planifierRecherche(Codex, seule, fichiers, Date.parse('2031-06-01T00:00:00Z'));
        expect(JSON.stringify(plan)).not.toContain('TI_PARTAGE');
        expect(JSON.stringify(plan)).not.toContain('TV_1');
        expect(JSON.stringify(plan)).toContain('TI_ORPHELIN');
    });
});

describe('bibliothèque · les registres', () => {
    it('⭐ les deux clés lues au démarrage sont GLOBALES : les boucles du démarrage ne les versent dans aucun trimestre', () => {
        const s = source('js/trimestres.js');
        const globales = tranche(s, 'const CLES_GLOBALES = [', '];');
        expect(globales).toContain("'bibliothequeTableaux'");
        expect(globales).toContain("'imagesTableauxBibliotheque'");
    });

    it('⛔ la bibliothèque ne reprend pas `imagesTableauBlanc` : sa liste a son propre nom, que la règle des trimestres ne confond pas', () => {
        expect(B.CLE_IMAGES).toBe('imagesTableauxBibliotheque');
        expect(B.CLE_IMAGES.indexOf('imagesTableauBlanc')).toBe(-1);
        expect(T.cleImages('h2031')).toBe('h2031_imagesTableauBlanc');
    });

    it('⭐ le retrait des copies du démo relève la liste de la bibliothèque parmi les listes de fichiers (ses fichiers ne sont pas pris pour des copies du démo)', () => {
        const s = source('js/demo-activation.js');
        const corps = tranche(s, 'function _estListeDeFichiers(c)', '\n}') + '\n}';
        const estListe = new Function(corps + '; return _estListeDeFichiers;')();
        expect(estListe('imagesTableauxBibliotheque')).toBe(true);
        expect(estListe('h2031_imagesTableauBlanc')).toBe(true);
        expect(estListe('bibliothequeTableaux')).toBe(false);
    });

    it('le registre des données nomme les trois clés et leur propriétaire', () => {
        const doc = source('docs/DATA-OWNERSHIP.md');
        ['bibliothequeTableaux', 'bibliothequeTableau_<id>', 'imagesTableauxBibliotheque'].forEach((k) => expect(doc, k).toContain('`' + k + '`'));
        expect(doc).toContain('tableau-blanc-bibliotheque.js');
    });
});

// BREAK-TESTS : dits dans le rapport du lot (plans de travail/RAPPORT-2026-12-28-tableau-blanc-lot-C2-a.md, § preuves).
