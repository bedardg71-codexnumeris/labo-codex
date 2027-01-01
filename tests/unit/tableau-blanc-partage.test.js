// Tableau blanc, lot C2-b (28 déc. 2026) — un tableau modèle en fichier `.luciole`, sans navigateur.
//
// Jugé ici :
//   1. ce qui part (js/tableau-blanc-partage.js, `preparer`) : aucun id local, la borne dite avant d'exporter ;
//   2. ce qui entre : le contenu et les médias déclarés (js/partage-validation.js), puis les OCTETS (`lireMedias`) ;
//   3. le rangement d'un tableau reçu (`recevoir`, js/tableau-blanc-bibliotheque.js) : rien à moitié, l'attribution.
//
// Le geste entier (signature, fenêtres, deux profils) : tests/integration/tableau-blanc-partage.spec.js.
// BREAK-TESTS : dits au rapport du lot (plans de travail/RAPPORT-2026-12-28-tableau-blanc-lot-C2-b.md, § preuves).

import { describe, it, expect, beforeEach } from 'vitest';
import { createRequire } from 'node:module';
import { chargerScript } from './_helpers/charger-script.js';
import { chargerCodex } from './_helpers/charger-codex.js';

const JSZip = createRequire(import.meta.url)('../../libs/jszip.min.js');

const Codex = chargerCodex().Codex;
let win, cles, magasin, pannes, P, B, V;

function monter() {
    cles = new Map(); magasin = new Map(); pannes = {};
    const ecrire = (k, v) => {
        if (pannes.cle && pannes.cle.test(k)) throw Object.assign(new Error('plein'), { name: 'QuotaExceededError' });
        cles.set(k, JSON.parse(JSON.stringify(v)));
    };
    const db = {
        getSync: (k, d = null) => (cles.has(k) ? JSON.parse(JSON.stringify(cles.get(k))) : d),
        get: async (k, d = null) => (cles.has(k) ? cles.get(k) : d),
        setSync: ecrire, set: async (k, v) => ecrire(k, v),
        removeSync: (k) => cles.delete(k), keysSync: () => [...cles.keys()]
    };
    win = chargerScript('js/partage-schemas.js', { db });
    // Lot E2-d : le lecteur de signes et ses images, que le rangement d'un tableau reçu consulte.
    ['js/date-en-lettres.js', 'js/tableau-blanc-signes.js', 'js/tableau-blanc-pieces-images.js', 'js/tableau-blanc-rangement.js', 'js/tableau-blanc-contenu.js', 'js/tableau-blanc-tableaux.js',
        'js/tableau-blanc-bibliotheque.js', 'js/tableau-blanc-partage.js', 'js/partage-validation.js', 'js/partage-format.js']
        .forEach((f) => chargerScript(f, { db, atob, btoa, TextEncoder, TextDecoder }, win));
    win.db = db;
    win.crypto = globalThis.crypto;
    win.travauxStockage = {
        stockerBlob: async (id, b) => {
            if (pannes.fichierNo && magasin.size + 1 >= pannes.fichierNo) throw Object.assign(new Error('plein'), { name: 'QuotaExceededError' });
            magasin.set(id, b);
        },
        recupererBlob: async (id) => magasin.get(id) || null,
        supprimerBlob: async (id) => { magasin.delete(id); }
    };
    win.Codex = Codex;
    P = win.TableauBlancPartage; B = win.TableauBlancBibliotheque; V = win.partageValidation;
    B.dessinerVue = async () => null;
}
beforeEach(monter);

/** Un JPEG réduit à son en-tête (SOI, APP0, SOF0, fin) : assez pour lire ses dimensions. */
function jpeg(l, h, poids = 0) {
    const o = [0xFF, 0xD8, 0xFF, 0xE0, 0, 4, 0, 0, 0xFF, 0xC0, 0, 11, 8, h >> 8, h & 255, l >> 8, l & 255, 1, 1, 0x11, 0, 0xFF, 0xD9];
    return new Uint8Array([...o, ...new Array(Math.max(0, poids - o.length)).fill(0)]);
}
const refaire = async (b) => ({ blob: b, largeur: 800, hauteur: 600 });
const trait = { id: 't1', k: 'trait', o: 'stylo', c: '#112233', e: 3, p: [1, 2, 50, 3, 4, 50] };
const image = (id, img) => ({ id, k: 'image', img, x: 0, y: 0, l: 400, r: 0.75 });

function garderUnModele(objets, fiche = {}) {
    cles.set('bibliothequeTableaux', [{ id: 'TM_1', nom: 'La cellule', fond: 'quadrille', source: 'personnel', gardeDe: 'TB_9', vue: 'TV_1', ...fiche }]);
    cles.set('bibliothequeTableau_TM_1', { version: 1, objets });
}

async function paquet(objets, octets = {}) {
    const medias = [];
    for (const [id, o] of Object.entries(octets)) {
        const d = P.dimensionsJpeg(o) || { largeur: 10, hauteur: 10 };
        medias.push({ id, nom: 'medias/' + id + '.jpg', type: 'image/jpeg', taille: o.length, ...d, sha256: await P.empreinte(o) });
    }
    return {
        format: 'labo-codex-partage-v1',
        manifest: {
            licence: 'CC BY-NC-SA 4.0', dateExport: '2026-12-28T12:00:00Z', auteur: { nom: 'Marie Fictive' },
            item_principal: { type: 'tableau', id: 'TM_ORIGINE' }, chaineAttribution: [], signature: null, clePublique: null, algorithme: null
        },
        entites: { grilles: [], echelles: [], cartouches: [], productions: [], pratiques: [], tableaux: [{ id: 'TM_ORIGINE', nom: 'La cellule', fond: 'quadrille', contenu: { version: 1, objets } }] },
        references: [], medias
    };
}
function conteneur(octets) {
    const zip = new JSZip();
    Object.entries(octets).forEach(([id, o]) => zip.file('medias/' + id + '.jpg', o));
    return zip.generateAsync({ type: 'uint8array' }).then((b) => JSZip.loadAsync(b));
}
const codes = (v) => v.erreurs.map((e) => e.code);

describe('partage d\'un tableau · ce qui part', () => {
    it('⭐ les ids locaux des fichiers ne partent pas : images renommées, ni petite vue, ni tableau d\'origine', async () => {
        magasin.set('TI_LOCAL', new Blob([jpeg(800, 600)]));
        garderUnModele([image('i1', 'TI_LOCAL'), trait]);
        const p = await P.preparer('TM_1');
        const pkg = win.partageFormat.construirePackage(p.entite, { type: 'tableau', medias: p.medias, identiteAuteur: 'Marie Fictive' });
        const texte = JSON.stringify(pkg);
        ['TI_LOCAL', 'TV_1', 'TB_9', 'gardeDe'].forEach((x) => expect(texte).not.toContain(x));
        expect(pkg.medias[0]).toMatchObject({ id: 'img1', nom: 'medias/img1.jpg', largeur: 800, hauteur: 600 });
        expect(V.validerPackage(pkg).erreurs).toEqual([]);
        expect(cles.get('bibliothequeTableau_TM_1').objets[0].img).toBe('TI_LOCAL');   // le modèle n'a pas changé
    });

    it('⭐ au-delà de 10 Mo : refusé AVANT d\'exporter, avec la taille', async () => {
        const objets = [];
        for (let i = 0; i < 4; i++) { magasin.set('TI_' + i, new Blob([jpeg(800, 600, 3000000)])); objets.push(image('i' + i, 'TI_' + i)); }
        garderUnModele(objets);
        await expect(P.preparer('TM_1')).rejects.toThrow(/p\u00e8se .*Rien n\u2019a \u00e9t\u00e9 export\u00e9/);
    });

    it('une image absente du magasin, un modèle fourni par Luciole, un modèle disparu : refusés', async () => {
        garderUnModele([image('i1', 'TI_ABSENT')]);
        await expect(P.preparer('TM_1')).rejects.toThrow(P.MOTS.imageAbsente);
        garderUnModele([trait], { source: 'luciole' });
        await expect(P.preparer('TM_1')).rejects.toThrow(P.MOTS.fourni);
        await expect(P.preparer('TM_X')).rejects.toThrow(P.MOTS.modeleAbsent);
    });

    it('les tampons et symboles personnels sont comptés, pas ceux de Luciole ni les tampons de mots', () => {
        const t = (id, autocollantId, plus) => ({ id, k: 'tampon', autocollantId, x: 0, y: 0, width: 9, height: 9, ...plus });
        const outils = { getAutocollant: (id) => ({ fourni: { id }, moi: { id, custom: true } }[id] || null) };
        const objets = [t('a', 'fourni'), t('b', 'moi'), t('c', 'disparu'), t('d', 'disparu', { texteTampon: 'Repris' }),
            { id: 'e', k: 'forme', type: 'sym-17', x1: 0, y1: 0, x2: 1, y2: 1 }, { id: 'f', k: 'forme', type: 'croix', x1: 0, y1: 0, x2: 1, y2: 1 }];
        expect(P.objetsPersonnels({ objets }, outils)).toBe(3);
    });
});

describe('partage d\'un tableau · le paquet qui entre', () => {
    const verdict = async (objets, octets, changer) => { const p = await paquet(objets, octets); if (changer) changer(p); return V.validerPackage(p); };
    const OCTETS = { img1: jpeg(800, 600) };

    it('⭐ un paquet régulier est accepté', async () => {
        expect((await verdict([image('i1', 'img1'), trait], OCTETS)).erreurs).toEqual([]);
    });

    const polygone = { id: 'p', k: 'forme', type: 'polygone', color: '#111111', lineWidth: 2, x1: 0, y1: 0, x2: 90, y2: 60, sommets: [{ x: 0, y: 0 }, { x: 90, y: 0 }, { x: 40, y: 60 }] };

    it('⭐ un polygone arrive avec ses sommets', async () => {
        const v = await verdict([polygone], {});
        expect(v.erreurs).toEqual([]);
        expect(v.packageNettoye.entites.tableaux[0].contenu.objets[0]).toEqual(polygone);
    });

    it.each([
        ['une sorte d\'objet inconnue', { id: 'z', k: 'script', src: 'x' }],
        ['un nombre non fini', { ...trait, e: Infinity }],
        ['un nombre non fini parmi les points d\'un trait', { ...trait, p: [1, 2, 50, Infinity, 4, 50] }],
        ['une clé interne', { ...trait, _secret: 1 }],
        ['un objet sans id', { ...trait, id: '' }],
        ['une forme au nom irrégulier', { id: 'f', k: 'forme', type: '<b>', x1: 0, y1: 0, x2: 1, y2: 1 }],
        ['un polygone de deux sommets', { ...polygone, sommets: polygone.sommets.slice(1) }],
        ['un polygone au sommet sans nombre', { ...polygone, sommets: [...polygone.sommets.slice(1), { x: 5, y: null }] }],
        ['une chaîne trop longue', { id: 'x', k: 'texte', x: 0, y: 0, text: 'a'.repeat(5001) }],
        ['un nom d\'image qui sort du dossier', image('i2', '../../img1')],
        ['une balise script ailleurs que dans un texte', { ...trait, c: '<script>' }]
    ])('⭐ refusé : %s', async (nom, objet) => {
        expect((await verdict([objet], {})).valide).toBe(false);
    });

    it('⭐ listes bornées : trop d\'objets, un trait trop long, deux objets au même id', async () => {
        const L = win.partageSchemas.LIMITES;
        L.maxObjetsTableau = 3; L.maxNombresParTrait = 9;
        expect(P.verifierContenu({ version: 1, objets: [1, 2, 3, 4].map((i) => ({ ...trait, id: 'o' + i })) }).length).toBeGreaterThan(0);
        expect(P.verifierContenu({ version: 1, objets: [{ ...trait, p: new Array(12).fill(1) }] }).length).toBeGreaterThan(0);
        expect(P.verifierContenu({ version: 1, objets: [trait, trait] }).length).toBeGreaterThan(0);
        expect(P.verifierContenu({ version: 1, objets: [trait] })).toEqual([]);
    });

    it('⭐ le nom d\'une image est jugé dans le contenu, avant toute liste de médias', () => {
        expect(P.verifierContenu({ version: 1, objets: [image('i', '../../x')] }).map((p) => p.champ)).toEqual(['contenu.objets[0].img']);
    });

    it('⭐ un texte reste le texte écrit : ni refusé, ni défiguré', async () => {
        const mot = 'Écris <script> puis <b>gras</b> & "fin"';
        const v = await verdict([{ id: 'x', k: 'texte', x: 0, y: 0, text: mot }], {});
        expect(v.valide).toBe(true);
        expect(v.packageNettoye.entites.tableaux[0].contenu.objets[0].text).toBe(mot);
    });

    it('⭐ le NOM du tableau suit la règle commune (il est affiché dans une fenêtre)', async () => {
        const v = await verdict([trait], {}, (p) => { p.entites.tableaux[0].nom = '<b>gras</b>'; });
        expect(v.packageNettoye.entites.tableaux[0].nom).not.toContain('<b>');
        expect((await verdict([trait], {}, (p) => { p.entites.tableaux[0].nom = '<script>'; })).valide).toBe(false);
    });

    it.each([
        ['un SVG déclaré', (p) => { p.medias[0].type = 'image/svg+xml'; }],
        ['un nom de fichier hors du dossier', (p) => { p.medias[0].nom = 'package.json'; }],
        ['des dimensions au-delà de la borne', (p) => { p.medias[0].largeur = 20000; }],
        ['une image posée sans fichier', (p) => { p.medias = []; }],
        ['un fichier qu\'aucun objet ne pose', (p) => { p.entites.tableaux[0].contenu.objets = [trait]; }],
        ['un champ de trop', (p) => { p.medias[0].url = 'https://exemple.test'; }],
        ['une empreinte irrégulière', (p) => { p.medias[0].sha256 = 'abc'; }]
    ])('⭐ média refusé : %s', async (nom, changer) => {
        const v = await verdict([image('i1', 'img1')], OCTETS, changer);
        expect(codes(v).some((c) => /MEDIA|ENTITE/.test(c))).toBe(true);
    });

    it('⭐ paquet et images ensemble au-delà de 10 Mo : refusé', async () => {
        const v = await verdict([image('i1', 'img1')], OCTETS, (p) => { win.partageSchemas.LIMITES.tailleMaxPackageOctets = JSON.stringify(p).length + 5; });
        expect(codes(v)).toContain('FORMAT_INVALIDE');
    });

    it('⭐ un tableau voyage seul : ni glissé dans le paquet d\'une grille, ni accompagné', async () => {
        const v = await verdict([trait], {}, (p) => { p.entites.grilles = [{ id: 'G', nom: 'Grille', criteres: [] }]; p.manifest.item_principal = { type: 'grille', id: 'G' }; });
        expect(codes(v)).toContain('FORMAT_INVALIDE');
    });

    it('⭐ module du tableau absent : refusé, jamais accepté sans vérification', async () => {
        const p = await paquet([trait], {});
        delete win.TableauBlancPartage;
        expect(codes(V.validerPackage(p))).toContain('ENTITE_INVALIDE');   // le contenu lui-même, pas seulement les médias
    });
});

describe('partage d\'un tableau · les octets des images', () => {
    const lire = async (declares, reels = declares, changer, outils = { refaire }) => {
        const p = await paquet(Object.keys(declares).map((k) => image('i' + k, k)), declares);
        if (changer) await changer(p);
        return P.lireMedias(await conteneur(reels), p, outils);
    };

    it('les dimensions se lisent dans l\'en-tête, sans décoder ; un fichier tronqué ou autre rend null', () => {
        expect(P.dimensionsJpeg(jpeg(1600, 1200))).toEqual({ largeur: 1600, hauteur: 1200 });
        expect(P.dimensionsJpeg(jpeg(1600, 1200).slice(0, 12))).toBe(null);
        expect(P.dimensionsJpeg(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"/>'))).toBe(null);
    });

    it('⭐ ce qui sort est l\'image REFAITE ici, pas le fichier reçu', async () => {
        const neuve = new Blob(['refaite']);
        const images = await lire({ img1: jpeg(800, 600) }, undefined, null, { refaire: async () => ({ blob: neuve, largeur: 800, hauteur: 600 }) });
        expect(images).toEqual([{ cle: 'img1', blob: neuve, largeur: 800, hauteur: 600 }]);
    });

    it('⭐ une image changée après la signature (même poids) est refusée', async () => {
        const autre = jpeg(800, 600); autre[7] = 9;
        await expect(lire({ img1: jpeg(800, 600) }, { img1: autre })).rejects.toThrow(/chang\u00e9e/);
    });

    it('⭐ un poids qui ne correspond pas, une image absente du conteneur, aucun conteneur : refusés', async () => {
        await expect(lire({ img1: jpeg(800, 600) }, { img1: jpeg(800, 600, 5000) })).rejects.toThrow(/poids/);
        await expect(lire({ img1: jpeg(800, 600, 5000) }, { img1: jpeg(800, 600) })).rejects.toThrow(/poids/);
        await expect(lire({ img1: jpeg(800, 600) }, {})).rejects.toThrow(/manque/);
        await expect(P.lireMedias(null, await paquet([image('i', 'img1')], { img1: jpeg(8, 6) }))).rejects.toThrow(P.MOTS.sansConteneur);
    });

    it('⭐ la lecture s\'arrête au poids annoncé, même si le conteneur ment sur la taille', async () => {
        const p = await paquet([image('i', 'img1')], { img1: jpeg(800, 600) });
        const zip = await conteneur({ img1: jpeg(800, 600, 500000) });
        zip.file('medias/img1.jpg')._data.uncompressedSize = p.medias[0].taille;
        await expect(P.lireMedias(zip, p, { refaire })).rejects.toThrow(/poids/);
    });

    it('⭐ une image qui se décomprime sans fin est arrêtée au premier morceau de trop', async () => {
        const p = await paquet([image('i', 'img1')], { img1: jpeg(800, 600) });
        let lus = 0, arret = false;
        const flux = { on(nom, f) { this[nom] = f; return this; }, pause() { arret = true; }, resume() { while (!arret && lus < 1000) { lus++; this.data(new Uint8Array(20)); } this.end(); } };
        await expect(P.lireMedias({ file: () => ({ internalStream: () => flux }) }, p, { refaire })).rejects.toThrow(/poids/);
        expect(lus).toBe(2);
    });

    it('⭐ un SVG et une page HTML annoncés comme JPEG, empreinte juste : refusés par leurs octets', async () => {
        for (const t of ['<svg xmlns="http://www.w3.org/2000/svg" onload="x"/>', '<html></html>']) {
            await expect(lire({ img1: new TextEncoder().encode(t) })).rejects.toThrow(/n\u2019en est pas une/);
        }
    });

    it('⭐ des dimensions réelles au-delà de la borne sont refusées AVANT le décodage', async () => {
        let decode = 0;
        await expect(lire({ img1: jpeg(30000, 30000) }, undefined, null, { refaire: async (b) => { decode++; return refaire(b); } })).rejects.toThrow(/pixels/);
        expect(decode).toBe(0);
    });

    it('une image que le navigateur ne décode pas est refusée', async () => {
        await expect(lire({ img1: jpeg(80, 60) }, undefined, null, { refaire: async () => { throw new Error('x'); } })).rejects.toThrow(/ne s\u2019ouvre pas/);
    });
});

describe('partage d\'un tableau · le rangement', () => {
    const IMAGES = [{ cle: 'img1', blob: new Blob(['a']), largeur: 8, hauteur: 6 }, { cle: 'img2', blob: new Blob(['b']), largeur: 8, hauteur: 6 }];
    const recu = () => paquet([image('i1', 'img1'), image('i2', 'img2'), trait], { img1: jpeg(8, 6), img2: jpeg(8, 6) });

    it('⭐ un modèle « reçu », avec le nom de qui l\'a partagé et ses images sous des ids neufs', async () => {
        const f = await P.ranger(await recu(), IMAGES);
        expect(f).toMatchObject({ nom: 'La cellule', fond: 'quadrille', source: 'collegue', inspireDe: { auteur: 'Marie Fictive', idOriginal: 'TM_ORIGINE' } });
        expect(f.id).not.toBe('TM_ORIGINE');
        const contenu = await B.lireContenu(f.id);
        expect(contenu.objets.slice(0, 2).map((o) => o.img)).toEqual(f.images);
        f.images.forEach((id) => { expect(magasin.has(id)).toBe(true); expect(B.lireImages().some((x) => x.id === id)).toBe(true); });
    });

    it('⭐⛔ lot E2-d : un signe dont l\'image dit « PNG » sans en être un refuse le tableau, et rien n\'est rangé', async () => {
        const signe = (src) => ({ id: 's', k: 'signe', nom: 'Emoji', x: 0, y: 0, a: 0, s: 1, m: 1, pieces: [{ id: 's.1', t: 'image', w: 72, h: 72, src }] });
        const faux = 'data:image/png;base64,' + Buffer.from('pas une image').toString('base64');
        await expect(P.ranger(await paquet([signe(faux), trait]), new Map())).rejects.toThrow(P.MOTS.imageDeSigne);
        expect(B.lireFiches()).toEqual([]);
        const vrai = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
        const f = await P.ranger(await paquet([signe(vrai), trait]), new Map());
        expect((await B.lireContenu(f.id)).objets[0].pieces[0].src).toBe(vrai);
    });

    it('⭐ la marge ouverte d\'une vidéo et ce qui y est écrit voyagent', async () => {
        const objets = [
            { id: 'v', k: 'video', nom: 'film.mp4', taille: 100, duree: 12, x: 0, y: 0, l: 400, r: 0.5625, marge: true },
            { ...trait, sur: 'v', sl: 400, t: 5, enMarge: true }
        ];
        const f = await P.ranger(await paquet(objets), new Map());
        expect((await B.lireContenu(f.id)).objets).toEqual(objets);
    });

    it.each([['le deuxième fichier', { fichierNo: 2 }], ['le contenu', { cle: /^bibliothequeTableau_/ }]])('⭐ plus de place pendant %s : rien ne reste', async (nom, panne) => {
        const p = await recu();
        Object.assign(pannes, panne);
        await expect(P.ranger(p, IMAGES)).rejects.toThrow(P.MOTS.espace);
        expect(B.lireFiches()).toEqual([]);
        expect(B.lireImages()).toEqual([]);
        expect([...magasin.keys()]).toEqual([]);
    });

    it('⭐ reçu de nouveau : remplacé sous le même id, ses anciens fichiers partent', async () => {
        const p = await recu();
        const un = await P.ranger(p, IMAGES);
        const deja = P.dejaRecu(p);
        expect(deja.id).toBe(un.id);
        const deux = await P.ranger(p, IMAGES, { remplacer: deja.id });
        expect(deux.id).toBe(un.id);
        expect(B.lireFiches().length).toBe(1);
        expect([...magasin.keys()].sort()).toEqual(deux.images.slice().sort());
    });

    it('⭐ un modèle reçu que la personne a remplacé par son travail n\'est plus écrasé par un nouvel envoi, et dit encore de qui il vient', async () => {
        const p = await recu();
        const f = await P.ranger(p, IMAGES);
        cles.set('h2031_tableauxBlancs', [{ id: 'TB_1', nom: 'Le mien', fond: 'ligne', modele: f.id }]);
        cles.set('h2031_tableauBlanc_TB_1', { version: 1, objets: [trait] });
        const mien = await B.garder({ trimestreId: 'h2031', id: 'TB_1' }, { remplacer: f.id });
        expect(mien.source).toBe('personnel');
        expect(mien.inspireDe.auteur).toBe('Marie Fictive');
        expect(P.dejaRecu(p)).toBe(null);
        const neuf = await B.garder({ trimestreId: 'h2031', id: 'TB_1' }, { nom: 'Autre' });
        expect(neuf.inspireDe.auteur).toBe('Marie Fictive');
    });

    it('⭐ en démo : refusé, rien n\'est écrit', async () => {
        win.obtenirTrimestreId = () => 'demo';
        await expect(P.ranger(await recu(), IMAGES)).rejects.toThrow(P.MOTS.enDemo);
        expect(cles.size + magasin.size).toBe(0);
    });

    it('la chaîne d\'attribution nomme qui a partagé, une seule fois, jamais la personne qui exporte', () => {
        const f = { nom: 'X', inspireDe: { auteur: 'Marie Fictive', nom: 'La cellule' } };
        expect(P.chaineDe(f, 'Paul Fictif')).toEqual([{ niveau: 0, auteur: 'Marie Fictive', nomItem: 'La cellule' }]);
        expect(P.chaineDe(f, 'marie fictive')).toEqual([]);
        expect(P.chaineDe({ ...f, attribution: [{ niveau: 0, auteur: 'Marie Fictive' }] }, 'Paul Fictif').length).toBe(1);
        expect(P.chaineDe({ nom: 'à moi' }, 'Paul Fictif')).toEqual([]);
    });
});
