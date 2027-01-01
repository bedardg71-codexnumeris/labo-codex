// Tableau blanc, lot E2-d (31 déc. 2026) — PARTAGER DES SIGNES (js/tableau-blanc-signes-partage.js, `aPartager` et
// `recevoir` de js/tableau-blanc-collections.js) et LA PIÈCE D'IMAGE (js/tableau-blanc-signes.js,
// js/tableau-blanc-pieces-images.js pour ce qui se juge sans navigateur).
//
// Jugé ici :
//   1. une pièce d'image : sa boîte, son adresse (des données PNG ou SVG, rien d'autre), ses bornes ;
//   2. ce qui part : un signe, une catégorie, une collection ou tout ; licence et auteur·e ; jamais un signe fourni ;
//   3. ⛔ ce qui arrive, vérifié pièce par pièce : un fichier abîmé ou hostile est refusé et RIEN n'est écrit ;
//   4. le rangement : la catégorie du même nom, créée au besoin ; sans doublon ; l'auteur·e gardé·e ; en démo, rien.
// Le nettoyage d'une image SVG demande un vrai navigateur : tests/integration/tableau-blanc-pieces.spec.js.
import { describe, it, expect, beforeEach } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

let win, cles, K, S, P, I, trimestreActif;
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const enB64 = (t) => Buffer.from(t, 'utf8').toString('base64');
const SVG = 'data:image/svg+xml;base64,' + enB64('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10"/></svg>');

beforeEach(() => {
    cles = new Map();
    trimestreActif = 'h2031';
    const ecrire = (k, v) => { cles.set(k, JSON.parse(JSON.stringify(v))); };
    const db = {
        getSync: (k, d = null) => (k === 'trimestreActif' ? trimestreActif : (cles.has(k) ? JSON.parse(JSON.stringify(cles.get(k))) : d)),
        get: async (k, d = null) => (cles.has(k) ? cles.get(k) : d),
        setSync: ecrire, set: async (k, v) => ecrire(k, v), removeSync: (k) => cles.delete(k), keysSync: () => [...cles.keys()]
    };
    const globaux = { db, atob, btoa, TextEncoder, TextDecoder };
    win = chargerScript('js/partage-schemas.js', globaux);
    ['js/tableau-blanc-signes.js', 'js/tableau-blanc-pieces-images.js', 'js/date-en-lettres.js', 'js/tableau-blanc-rangement.js', 'js/tableau-blanc-contenu.js',
        'js/tableau-blanc-tableaux.js', 'js/tableau-blanc-exemples.js', 'js/tableau-blanc-bibliotheque.js', 'js/tableau-blanc-collections.js',
        'js/tableau-blanc-signes-partage.js'].forEach((f) => chargerScript(f, globaux, win));
    win.db = db;
    K = win.TableauBlancCollections; S = win.TableauBlancSignes; P = win.TableauBlancSignesPartage; I = win.TableauBlancPiecesImages;
});

const signe = (nom, pieces, plus) => Object.assign({ id: 'x', k: 'signe', nom, x: 0, y: 0, a: 0, s: 1, m: 1, pieces }, plus);
const carre = (nom = 'Carré', c = '#cfe0f5') => signe(nom, [{ id: 'x.1', t: 'rect', w: 40, h: 40, c }]);
const image = (src = PNG) => signe('Emoji', [{ id: 'x.1', t: 'image', w: 72, h: 72, src }]);
const fichier = (signes, plus) => JSON.stringify(Object.assign({ type: 'luciole-signes', version: 1, signes }, plus));
const etat = () => JSON.stringify([...cles.entries()]);

describe('pièce d\'image', () => {
    it('⭐ une image est une pièce comme une autre : sa boîte est son cadre, un signe reçu peut la porter', () => {
        expect(S.SORTES).toContain('image');
        expect(S.boite(image())).toEqual([-36, -36, 36, 36]);
        expect(S.refus(image())).toBeNull();
        expect(S.refus(image(SVG))).toBeNull();
    });
    it('⭐⛔ l\'adresse d\'une image : des données PNG ou SVG en base64, rien d\'autre', () => {
        ['https://exemple.test/a.png', '//exemple.test/a.svg', 'javascript:alert(1)', 'data:text/html;base64,PGI+', 'data:image/svg+xml,<svg onload=alert(1)>',
            'data:image/svg+xml;utf8,<svg/>', 'data:image/jpeg;base64,AAAA', 'data:image/png;base64,AA AA', 'data:image/png;base64,AAAA" onerror="x', '', 12, null].forEach((src) => {
            expect(S.sourceRefusee(src), String(src)).toBe(true);
            expect(S.refus(image(src)), String(src)).toMatch(/image/);
        });
        expect(S.sourceRefusee(PNG)).toBe(false);
        expect(S.sourceRefusee('data:image/png;base64,' + 'A'.repeat(S.LIMITES.source))).toBe(true);
    });
    it('⛔ une image sans adresse, une adresse sur une autre pièce ou sur le signe : refusé', () => {
        expect(S.refus(signe('s', [{ id: 'a', t: 'image', w: 10, h: 10 }]))).toBe('image sans source');
        expect(S.refus(signe('s', [{ id: 'a', t: 'rect', w: 10, h: 10, src: PNG }]))).toBe('image refus\u00e9e');
        expect(S.refus(Object.assign(carre(), { src: PNG }))).toBe('image refus\u00e9e');
        expect(S.refus(signe('s', [{ id: 'g', t: 'groupe', pieces: [{ id: 'a', t: 'image', w: 10, h: 10, src: 'http://x' }] }]))).toMatch(/image/);
    });
    it('⭐ un vrai PNG se reconnaît à ses octets de tête ; le texte d\'une adresse SVG se relit', () => {
        expect(I.estPng(PNG)).toBe(true);
        expect(I.estPng('data:image/png;base64,' + enB64('<svg xmlns="http://www.w3.org/2000/svg"/>'))).toBe(false);
        expect(I.estPng(SVG)).toBe(false);
        expect(I.texteDuSvg(SVG)).toContain('<rect');
        expect(I.texteDuSvg(PNG)).toBeNull();
        expect(I.texteDuSvg('data:image/svg+xml;base64,' + Buffer.from([0xff, 0xfe, 0xfd]).toString('base64'))).toBeNull();
    });
    it('⛔ un signe reçu dont l\'image dit « PNG » sans en être un est refusé, où qu\'elle soit', () => {
        const faux = 'data:image/png;base64,' + enB64('pas une image du tout');
        expect(I.revoir(image(faux))).toBeNull();
        expect(I.revoir(signe('s', [{ id: 'g', t: 'groupe', pieces: [{ id: 'a', t: 'image', w: 10, h: 10, src: faux }] }]))).toBeNull();
        const bon = image(), revu = I.revoir(bon);
        expect(revu).toEqual(bon);
        expect(revu).not.toBe(bon);
        expect(I.revoirLesObjets([{ id: 't', k: 'trait' }, bon])).toHaveLength(2);
        expect(I.revoirLesObjets([bon, image(faux)])).toBeNull();
        // Un vrai début de PNG suivi d'autre chose que du base64 : l'adresse elle-même est refusée à la revue.
        expect(I.revoir(image(PNG + '" onerror="x'))).toBeNull();
    });
});

describe('ce qui part', () => {
    beforeEach(() => {
        const col = K.creerCollection('Musique');
        const cat = K.creerCategorie('Cellules', col.id), partout = K.creerCategorie('Flèches');
        K.garder(carre('Noyau'), { categorie: cat.id });
        K.garder(carre('Membrane', '#ffeeaa'), { categorie: cat.id });
        K.garder(carre('Flèche', '#000000'), { categorie: partout.id });
        K.garder(carre('Libre', '#00ff00'));
        K.garder(signe('Montage', [{ id: 'm.1', t: 'groupe', pieces: [{ id: 'm.2', t: 'rect', w: 5, h: 5 }] }]), { schema: true });
    });
    const noms = (quoi) => K.aPartager(quoi).map((e) => e.nom);
    it('⭐ un signe, une catégorie, une collection ou tout ; chacun dit sa catégorie et sa collection par leur NOM', () => {
        const fiches = K.lireSignes(), R = K.lireReglages();
        expect(noms({ signe: fiches[1].id })).toEqual(['Membrane']);
        expect(noms({ categorie: R.categories[0].id })).toEqual(['Noyau', 'Membrane']);
        expect(noms({ categorie: K.MES_SIGNES })).toEqual(['Libre']);
        expect(noms({ categorie: K.SCHEMAS })).toEqual(['Montage']);
        expect(noms({ collection: R.collections[0].id })).toEqual(['Noyau', 'Membrane']);
        expect(noms()).toEqual(['Noyau', 'Membrane', 'Flèche', 'Libre', 'Montage']);
        const tout = K.aPartager();
        expect(tout[0]).toMatchObject({ categorie: 'Cellules', collection: 'Musique' });
        expect(tout[2].categorie).toBe('Flèches');
        expect(tout[2].collection).toBeUndefined();
        expect(tout[3].categorie).toBeUndefined();
        expect(tout[4].schema).toBe(true);
        expect(JSON.stringify(tout)).not.toMatch(/CT_|CO_/);
    });
    it('⛔ les signes fournis par Luciole ne partent pas : une collection fournie sans signe créé ne donne rien', () => {
        const fournie = K.collections().filter((c) => c.fournie)[0];
        expect(fournie).toBeTruthy();
        expect(K.aPartager({ collection: fournie.id })).toEqual([]);
        expect(K.aPartager({ signe: 'inconnu' })).toEqual([]);
    });
    it('⭐ le fichier : son type, la licence CC BY-NC-SA 4.0, l\'auteur·e sur chaque signe ; un signe reçu garde le sien', () => {
        const entrees = K.aPartager();
        entrees[1].auteur = 'Camille Tremblay-Fictif';
        const f = P.paquet(entrees, '  Dominique   Exemple ', '2026-12-31T12:00:00.000Z');
        expect(f.type).toBe('luciole-signes');
        expect(f.metadata_cc).toEqual({ licence: 'CC BY-NC-SA 4.0', auteur_original: 'Dominique Exemple' });
        expect(f.signes.map((s) => s.auteur)).toEqual(['Dominique Exemple', 'Camille Tremblay-Fictif', 'Dominique Exemple', 'Dominique Exemple', 'Dominique Exemple']);
        expect(Object.keys(f).sort()).toEqual(['dateExport', 'metadata_cc', 'signes', 'type', 'version']);
        expect(P.paquet(entrees.slice(0, 1), '').signes[0].auteur).toBeUndefined();
        // Ce qui part est une copie, sans l'id de la fiche : changer le paquet ne change pas la palette.
        expect(f.signes[0].id).toBeUndefined();
        expect(f.signes[0].signe).not.toBe(entrees[0].signe);
        expect(P.nomDeFichier('Cellules d\'été / 2', '2026-12-31T12:00:00.000Z')).toBe('signes-cellules-d-ete-2-2026-12-31.json');
        expect(P.nomDeFichier('', '2026-12-31')).toBe('signes-luciole-2026-12-31.json');
    });
    it('⭐ aller-retour : ce qui part se relit tel quel', () => {
        const lu = P.lire(JSON.stringify(P.paquet(K.aPartager(), 'Dominique Exemple')));
        expect(lu.refus).toBeUndefined();
        expect(lu.signes.map((s) => [s.nom, s.categorie, s.collection, !!s.schema, s.auteur])).toEqual([
            ['Noyau', 'Cellules', 'Musique', false, 'Dominique Exemple'], ['Membrane', 'Cellules', 'Musique', false, 'Dominique Exemple'],
            ['Flèche', 'Flèches', undefined, false, 'Dominique Exemple'], ['Libre', undefined, undefined, false, 'Dominique Exemple'],
            ['Montage', undefined, undefined, true, 'Dominique Exemple']]);
    });
});

describe('⛔ ce qui arrive : vérifié pièce par pièce', () => {
    it('⭐ un fichier qui n\'est pas du JSON, d\'un autre type, sans liste, trop lourd ou trop long : refusé', () => {
        expect(P.lire('pas du json').refus).toBe(P.MOTS.illisible);
        expect(P.lire('null').refus).toBe(P.MOTS.autre);
        expect(P.lire('[]').refus).toBe(P.MOTS.autre);
        expect(P.lire(JSON.stringify({ type: 'monitorage-tampons', tampons: [] })).refus).toBe(P.MOTS.autre);
        expect(P.lire(JSON.stringify({ type: 'monitorage-tampons', signes: [{ nom: 'a', signe: carre() }] })).refus).toBe(P.MOTS.autre);
        expect(P.lire(JSON.stringify({ type: 'luciole-signes', signes: {} })).refus).toBe(P.MOTS.autre);
        expect(P.lire(' '.repeat(P.POIDS_MAX + 1)).refus).toBe(P.MOTS.trop);
        expect(P.lire(12).refus).toBe(P.MOTS.trop);
        const beaucoup = new Array(P.SIGNES_MAX + 1).fill({ nom: 'a', signe: carre() });
        expect(P.lire(fichier(beaucoup)).refus).toBe(P.MOTS.tropDeSignes);
        expect(P.lire(fichier(beaucoup.slice(1))).signes).toHaveLength(P.SIGNES_MAX);
    });
    it('⭐ un seul signe refusé refuse tout le fichier, et le dit par son rang', () => {
        const hostiles = [
            null, 'texte', { nom: 'sans signe' }, { signe: [] }, { signe: { k: 'forme', pieces: [] } },
            { signe: signe('s', [{ id: 'a', t: 'script', code: 'alert(1)' }]) },
            { signe: signe('s', [{ id: 'a', t: 'dessin', d: 'M0 0<script>' }]) },
            { signe: signe('s', [{ id: 'a', t: 'rect', w: 1e9, h: 1 }]) },
            { signe: signe('s', [{ id: 'a', t: 'rect', w: 1, h: 1, c: 'url(http://x)' }]) },
            { signe: signe('s', [{ id: 'a', t: 'rect', w: 1, h: 1, _proto: 1 }]) },
            { signe: signe('s', [{ id: 'a', t: 'rect', w: 1, h: 1, extra: { a: 1 } }]) },
            { signe: signe('s', [{ id: 'a', t: 'image', w: 1, h: 1, src: 'https://exemple.test/x.png' }]) },
            { signe: signe('s', [{ id: 'a', t: 'image', w: 1, h: 1, src: 'data:image/png;base64,' + enB64('faux') }]) },
            { signe: signe('s', [{ id: 'a', t: 'texte', txt: 'x'.repeat(301) }]) },
            { signe: signe('s', [{ id: 'a', t: 'rect', w: 1, h: 1 }, { id: 'a', t: 'rect', w: 1, h: 1 }]) }
        ];
        hostiles.forEach((h, i) => {
            const lu = P.lire(fichier([{ nom: 'bon', signe: carre() }, h]));
            expect(lu.signes, 'cas ' + i).toBeUndefined();
            expect(lu.refus, 'cas ' + i).toEqual(P.MOTS.refuse(2));
        });
    });
    it('⭐ seules les propriétés connues d\'une entrée sont reprises ; les noms sont bornés', () => {
        const lu = P.lire(fichier([{ nom: '  Un   nom ' + 'x'.repeat(200), signe: carre(), schema: 'oui', categorie: 12, collection: { a: 1 }, auteur: ' A  B ',
            script: '<script>', __proto__: { pollue: 1 }, dateCreation: 'hier', id: 'SG_impose' }], { metadata_cc: { licence: 'autre' }, inconnu: 1 }));
        expect(lu.signes).toHaveLength(1);
        const e = lu.signes[0];
        expect(Object.keys(e).sort()).toEqual(['auteur', 'nom', 'signe']);
        expect(e.nom.length).toBe(80);
        expect(e.auteur).toBe('A B');
        expect({}.pollue).toBeUndefined();
    });
    it('⭐⛔ refusé : RIEN n\'est écrit, ni signe ni catégorie', () => {
        K.garder(carre('Déjà là'));
        const avant = etat();
        const lu = P.lire(fichier([{ nom: 'bon', signe: carre('bon', '#111111'), categorie: 'Neuve' }, { nom: 'mauvais', signe: signe('s', [{ id: 'a', t: 'inconnue' }]) }]));
        expect(lu.refus).toBeTruthy();
        expect(etat()).toBe(avant);
        // Même remis directement au rangement, un lot qui porte un signe refusé n'écrit rien.
        expect(K.recevoir([{ nom: 'bon', signe: carre('bon', '#111111'), categorie: 'Neuve' }, { nom: 'mauvais', signe: signe('s', [{ id: 'a', t: 'inconnue' }]) }])).toBeNull();
        expect(K.recevoir([null])).toBeNull();
        expect(K.recevoir('x')).toBeNull();
        expect(etat()).toBe(avant);
    });
});

describe('le rangement de ce qui est reçu', () => {
    const recu = (plus) => Object.assign({ nom: 'Noyau', signe: carre('Noyau') }, plus);
    it('⭐ un signe va dans la catégorie du même nom, créée au besoin, dans la collection du même nom', () => {
        expect(K.recevoir([recu({ categorie: 'Cellules', collection: 'Musique' }), recu({ nom: 'Mitochondrie', signe: carre('Mitochondrie', '#aa0000'), categorie: 'Cellules', collection: 'Musique' })]))
            .toEqual({ ajoutes: 2, doubles: 0 });
        const R = K.lireReglages();
        expect(R.collections.map((c) => c.nom)).toEqual(['Musique']);
        expect(R.categories.map((c) => [c.nom, c.collection])).toEqual([['Cellules', R.collections[0].id]]);
        expect(K.lireSignes().map((f) => f.categorie)).toEqual([R.categories[0].id, R.categories[0].id]);
        // Une deuxième fois, vers la même catégorie : rien n'est créé en double.
        K.recevoir([recu({ nom: 'Vacuole', signe: carre('Vacuole', '#0000aa'), categorie: 'Cellules', collection: 'Musique' })]);
        expect(K.lireReglages().categories).toHaveLength(1);
        expect(K.lireReglages().collections).toHaveLength(1);
        expect(K.palette(R.collections[0].id).filter((c) => c.nom === 'Cellules')[0].signes.map((l) => l.nom)).toEqual(['Noyau', 'Mitochondrie', 'Vacuole']);
    });
    it('deux catégories déjà là : le signe va dans celle qui porte le nom, pas dans la première', () => {
        K.recevoir([recu({ categorie: 'Flèches' }), recu({ nom: 'B', signe: carre('B', '#bbbbbb'), categorie: 'Cellules' })]);
        K.recevoir([recu({ nom: 'C', signe: carre('C', '#cccccc'), categorie: 'Cellules' })]);
        const R = K.lireReglages();
        expect(R.categories.map((c) => c.nom)).toEqual(['Flèches', 'Cellules']);
        expect(K.lireSignes().map((f) => f.categorie)).toEqual([R.categories[0].id, R.categories[1].id, R.categories[1].id]);
    });
    it('une catégorie sans collection paraît partout ; sans catégorie : « Mes signes » ; un schéma : « Schémas »', () => {
        K.recevoir([recu({ categorie: 'Flèches' }), recu({ nom: 'Libre', signe: carre('Libre', '#00ff00') }),
            { nom: 'Montage', schema: true, signe: signe('Montage', [{ id: 'm.1', t: 'rect', w: 5, h: 5 }]), categorie: 'Ignorée' }]);
        const R = K.lireReglages();
        expect(R.categories.map((c) => [c.nom, c.collection])).toEqual([['Flèches', null]]);
        const F = K.lireSignes();
        expect(F.map((f) => f.categorie)).toEqual([R.categories[0].id, K.MES_SIGNES, K.SCHEMAS]);
        expect(F[2].schema).toBe(true);
        expect(F[2].signe.bloc).toBe(1);
        expect(F[0].signe.bloc).toBeUndefined();
    });
    it('une collection fournie du même nom reçoit la catégorie, sans collection en double', () => {
        const fournie = K.collections().filter((c) => c.fournie)[0];
        K.recevoir([recu({ categorie: 'Ajouts', collection: fournie.nom })]);
        const R = K.lireReglages();
        expect(R.collections).toEqual([]);
        expect(R.categories[0].collection).toBe(fournie.id);
    });
    it('⭐ sans doublon : le même dessin n\'entre pas deux fois, même sous un autre nom ou reçu deux fois dans le fichier', () => {
        expect(K.recevoir([recu(), recu({ nom: 'Le même, renommé', signe: carre('Le même, renommé') })])).toEqual({ ajoutes: 1, doubles: 1 });
        const avant = etat();
        expect(K.recevoir([recu()])).toEqual({ ajoutes: 0, doubles: 1 });
        expect(etat()).toBe(avant);
        expect(K.recevoir([recu({ signe: carre('Noyau', '#123456') })])).toEqual({ ajoutes: 1, doubles: 0 });
        expect(K.lireSignes()).toHaveLength(2);
        // Un signe gardé puis exporté et réimporté est reconnu.
        expect(K.recevoir(P.lire(JSON.stringify(P.paquet(K.aPartager(), 'A'))).signes)).toEqual({ ajoutes: 0, doubles: 2 });
    });
    it('⭐ un signe reçu garde le nom de son auteur·e, et le rend à l\'export suivant', () => {
        K.recevoir([recu({ auteur: 'Camille Tremblay-Fictif' })]);
        expect(K.lireSignes()[0].auteur).toBe('Camille Tremblay-Fictif');
        expect(K.palette('x', { toutes: true }).filter((c) => c.id === K.MES_SIGNES)[0].signes[0].auteur).toBe('Camille Tremblay-Fictif');
        expect(P.paquet(K.aPartager(), 'Dominique Exemple').signes[0].auteur).toBe('Camille Tremblay-Fictif');
    });
    it('chaque signe reçu a un id neuf, à lui, et son nom ; il est ramené à l\'origine', () => {
        K.recevoir([recu({ signe: Object.assign(carre('Noyau'), { id: 'SG_impose', x: 500, y: 900 }) }), recu({ nom: 'B', signe: carre('B', '#bbbbbb') })]);
        const F = K.lireSignes();
        expect(F[0].id).not.toBe('SG_impose');
        expect(F[0].id).not.toBe(F[1].id);
        expect(F[0].signe.id).toBe(F[0].id);
        expect([F[0].signe.x, F[0].signe.y]).toEqual([0, 0]);
        expect(F[1].signe.nom).toBe('B');
    });
    it('⛔ une palette trop pleine : rien n\'est écrit', () => {
        const lot = [];
        for (let i = 0; i < 200; i++) lot.push({ nom: 'n' + i, signe: carre('n' + i, '#' + (0x100000 + i).toString(16)) });
        cles.set(K.CLE_SIGNES, new Array(K.SIGNES_MAX - 100).fill(0).map((x, i) => ({ id: 'SG_' + i, nom: 'p' + i, signe: carre('p' + i, '#' + (0x200000 + i).toString(16)) })));
        const avant = etat();
        expect(K.recevoir(lot)).toEqual({ plein: true });
        expect(etat()).toBe(avant);
        expect(K.recevoir(lot.slice(0, 100))).toEqual({ ajoutes: 100, doubles: 0 });
    });
    it('⛔ en démonstration, rien n\'entre', () => {
        const demo = win.TableauBlancBibliotheque;
        const vrai = demo.estDeLaDemo;
        demo.estDeLaDemo = () => true;
        const avant = etat();
        expect(K.recevoir([recu()])).toBeNull();
        expect(etat()).toBe(avant);
        demo.estDeLaDemo = vrai;
        // Même un fichier qui n'ajouterait rien (tout y est déjà) ne rend pas de bilan en démonstration.
        K.recevoir([recu()]);
        demo.estDeLaDemo = () => true;
        expect(K.recevoir([recu()])).toBeNull();
        demo.estDeLaDemo = vrai;
    });
});
