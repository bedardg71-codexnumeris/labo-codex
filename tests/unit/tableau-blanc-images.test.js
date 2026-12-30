// Tableau blanc, lot C-a (28 déc. 2026) — les images posées sur un tableau (photos, pages de documents).
//
// Trois choses sont jugées ici, sans navigateur :
//   1. le contenu (js/tableau-blanc-contenu.js) : l'image, ce qui est écrit DESSUS (attaché : `sur`, `sl`), l'ordre ;
//   2. le rangement des fichiers (js/tableau-blanc-tableaux.js) : le fichier AVANT sa fiche, la fiche du tableau qui
//      nomme ses images, et le retrait d'un fichier seulement quand plus rien ne le désigne ;
//   3. les règles du codex (js/codex.js) : la liste `<trimestre>_imagesTableauBlanc` est une liste de fichiers comme
//      les autres. C'est LE risque du lot : un fichier qu'aucune liste ne désigne est retiré à l'ouverture d'un codex.
//
// Le geste entier, sur la vraie page et la vraie base : tests/integration/tableau-blanc-images.spec.js.
// BREAK-TESTS joués le 28 déc. 2026 : dits à la fin du fichier.

import { describe, it, expect, beforeEach } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';
import { chargerCodex } from './_helpers/charger-codex.js';

const Codex = chargerCodex().Codex;

let cles, win, C, T, magasin, journal, pannes;

function monter(donnees = {}) {
    pannes = {};
    journal = [];
    magasin = new Map();
    cles = new Map(Object.entries(JSON.parse(JSON.stringify(donnees))));
    const aLaDemande = (k) => /(^|_)tableauBlanc_./.test(k);
    const db = {
        getSync: (k, def = null) => (cles.has(k) && !aLaDemande(k) ? cles.get(k) : def),
        get: async (k, def = null) => (cles.has(k) ? cles.get(k) : def),
        setSync: (k, v) => { journal.push('cle:' + k); cles.set(k, JSON.parse(JSON.stringify(v))); },
        removeSync: (k) => { cles.delete(k); },
        set: async (k, v) => { journal.push('cle:' + k); cles.set(k, JSON.parse(JSON.stringify(v))); },
        keysSync: () => Array.from(cles.keys())
    };
    const travauxStockage = {
        stockerBlob: async (id, blob) => {
            if (pannes.magasin) { const e = new Error('plus de place (banc)'); e.name = 'QuotaExceededError'; throw e; }
            journal.push('fichier:' + id);
            magasin.set(id, blob);
        },
        supprimerBlob: async (id) => {
            if (pannes.retrait) throw new Error('retrait refusé (banc)');
            magasin.delete(id);
        }
    };
    win = chargerScript('js/date-en-lettres.js', { db });
    chargerScript('js/tableau-blanc-rangement.js', { db }, win);
    chargerScript('js/tableau-blanc-contenu.js', { db }, win);
    chargerScript('js/tableau-blanc-tableaux.js', { db }, win);
    win.db = db;
    win.travauxStockage = travauxStockage;
    win.Codex = Codex;
    C = win.TableauBlancContenu;
    T = win.TableauBlancTableaux;
}

beforeEach(() => monter());

const TRIM = 'h2031';
const GROUPE = { id: 'GC_A', coursId: 'C1', groupeNum: '00001' };
const image = (id, plus = {}) => Object.assign({ id, k: 'image', img: 'TI_' + id, x: 100, y: 200, l: 400, r: 0.5 }, plus);
const trait = (id, p = [0, 0, 0, 100, 0, 0], plus = {}) => Object.assign({ id, k: 'trait', o: 'stylo', c: '#111111', e: 2, p }, plus);
const forme = (id, plus = {}) => Object.assign({ id, k: 'forme', type: 'rectangle', color: '#111111', lineWidth: 2, x1: 10, y1: 10, x2: 60, y2: 40 }, plus);
const blob = (taille = 10) => ({ size: taille, type: 'image/jpeg' });

describe('images · le contenu connaît l\'image', () => {
    it('une image est connue, n\'est pas « écrite », et a pour boîte sa place ; une image abîmée n\'est pas connue et reste', () => {
        const i = image('a');
        expect(C.estConnu(i)).toBe(true);
        expect(C.estImage(i)).toBe(true);
        expect(C.estEcrit(i)).toBe(false);
        expect(C.estEcrit(trait('t'))).toBe(true);
        expect(C.boiteDe(i)).toEqual([100, 200, 500, 400]);
        for (const abimee of [image('b', { l: 0 }), image('c', { r: -1 }), image('d', { img: '' }), image('e', { x: 'dix' })]) {
            expect(C.estConnu(abimee), JSON.stringify(abimee)).toBe(false);
        }
        expect(C.normaliser({ version: 1, objets: [image('b', { l: 0 })] }).objets.length, 'gardée dans le contenu').toBe(1);
    });

    it('les fichiers que désigne un contenu : une fois chacun, dans l\'ordre, sans les objets abîmés', () => {
        const objets = [image('a'), trait('t'), image('b', { img: 'TI_a' }), image('c'), image('d', { l: 0 })];
        expect(C.fichiersDesImages(objets)).toEqual(['TI_a', 'TI_c']);
        expect(C.fichiersDesImages(null)).toEqual([]);
    });

    it('déplacer une image change sa place ; l\'agrandir garde ses proportions (`r` ne bouge pas)', () => {
        const i = image('a');
        const d = C.decale(i, 30, -20);
        expect([d.x, d.y, d.l, d.r]).toEqual([130, 180, 400, 0.5]);
        expect(i.x, 'une copie : l\'image reçue ne change pas').toBe(100);
        const g = C.agrandi(i, C.boiteDe(i), [100, 200, 900, 600]);
        expect([g.x, g.y, g.l, g.r]).toEqual([100, 200, 800, 0.5]);
    });
});

describe('images · ce qui est écrit sur une image lui est attaché', () => {
    it('⭐ attacher range l\'objet dans le repère de l\'image ; à la largeur d\'écriture, il se lit à la même place', () => {
        const i = image('a');
        const t = C.attache(trait('t', [150, 250, 0, 300, 300, 0]), i);
        expect(t.sur).toBe('a');
        expect(t.sl).toBe(400);
        expect(t.p).toEqual([50, 50, 0, 200, 100, 0]);
        const liste = [i, t];
        expect(C.boiteAuTableau(t, liste)).toEqual([150, 250, 300, 300]);
        expect(C.repereDe(t, liste)).toMatchObject({ x: 100, y: 200, k: 1 });
        expect(C.repereDe(trait('libre'), liste)).toBe(C.REPERE_DU_TABLEAU);
    });

    it('⭐ l\'image déplacée ou agrandie emporte ce qui est écrit dessus SANS le réécrire ; l\'épaisseur suit', () => {
        const i = image('a');
        const t = C.attache(trait('t', [150, 250, 0, 300, 300, 0]), i);
        const avant = JSON.stringify(t);
        const grande = Object.assign({}, i, { x: 0, y: 0, l: 800 });
        const liste = [grande, t];
        expect(C.boiteAuTableau(t, liste)).toEqual([100, 100, 400, 200]);
        expect(C.repereDe(t, liste).k).toBe(2);
        expect(C.margeAuTableau(t, liste)).toBe(C.margeDe(t) * 2);
        expect(JSON.stringify(t), 'l\'objet attaché n\'a pas été réécrit').toBe(avant);
    });

    it('toucher un objet attaché se juge à sa place affichée, tolérance comprise', () => {
        const i = image('a', { x: 0, y: 0, l: 800 });
        const t = Object.assign(trait('t', [50, 50, 0, 200, 50, 0]), { sur: 'a', sl: 400 });   // affiché de (100,100) à (400,100)
        const liste = [i, t];
        expect(C.toucheAuTableau(t, liste, 250, 104, 6)).toBe(true);
        expect(C.toucheAuTableau(t, liste, 125, 52, 6), 'sa place d\'origine n\'est plus la sienne').toBe(false);
        expect(C.objetAuPoint(liste, 250, 104, 6).id).toBe('t');
        expect(C.objetAuPoint(liste, 600, 300, 6).id, 'ailleurs sur l\'image : l\'image').toBe('a');
        expect(C.objetAuPoint(liste, 250, 104, 6, null, { imagesSeules: true }).id, 'écrit caché : l\'image seule').toBe('a');
    });

    it('⭐ un objet dont l\'image n\'est plus dans le contenu n\'a pas de repère : gardé, ni peint ni touché', () => {
        const orphelin = Object.assign(trait('t'), { sur: 'partie', sl: 400 });
        const liste = [orphelin];
        expect(C.repereDe(orphelin, liste)).toBeNull();
        expect(C.boiteAuTableau(orphelin, liste)).toBeNull();
        expect(C.toucheAuTableau(orphelin, liste, 50, 0, 10)).toBe(false);
        expect(C.objetsDansLeRectangle(liste, [-10, -10, 200, 10])).toEqual([]);
        expect(C.etendue(liste), 'il ne compte pas dans « Tout voir »').toBeNull();
    });

    it('les objets attachés à des images ; l\'image la plus haute sous un point', () => {
        const a = image('a'), b = image('b', { x: 300 });
        const liste = [a, C.attache(trait('t1'), a), b, C.attache(forme('f1'), b), trait('libre')];
        expect(C.attachesA(liste, [a]).map((o) => o.id)).toEqual(['t1']);
        expect(C.attachesA(liste, [a, b]).map((o) => o.id)).toEqual(['t1', 'f1']);
        expect(C.attachesA(liste, [])).toEqual([]);
        expect(C.supportAuPoint(liste, 350, 250).id, 'là où deux images se couvrent : celle de devant').toBe('b');
        expect(C.supportAuPoint(liste, 150, 250).id).toBe('a');
        expect(C.supportAuPoint(liste, 0, 0)).toBeNull();
    });
});

describe('images · devant, derrière', () => {
    it('⭐ « Mettre devant » passe l\'image après les autres, « Mettre derrière » avant ; un seul geste, qui se défait', () => {
        const a = image('a'), b = image('b'), c = image('c'), t = trait('t');
        const liste = [a, t, b, c];
        const h = C.creerHistorique();
        h.noter(C.reordonner(liste, [a], true));
        expect(liste.map((o) => o.id)).toEqual(['t', 'b', 'c', 'a']);
        h.noter(C.reordonner(liste, [c], false));
        expect(liste.map((o) => o.id)).toEqual(['c', 't', 'b', 'a']);
        h.annuler(liste);
        expect(liste.map((o) => o.id)).toEqual(['t', 'b', 'c', 'a']);
        h.annuler(liste);
        expect(liste.map((o) => o.id)).toEqual(['a', 't', 'b', 'c']);
        h.retablir(liste);
        expect(liste.map((o) => o.id)).toEqual(['t', 'b', 'c', 'a']);
    });

    it('déjà devant : rien à faire, aucun geste noté', () => {
        const a = image('a'), b = image('b');
        expect(C.reordonner([a, b], [b], true)).toBeNull();
        expect(C.reordonner([a, b], [a], false)).toBeNull();
        expect(C.reordonner([a, b], [image('ailleurs')], true)).toBeNull();
    });
});

describe('images · ranger un fichier', () => {
    it('⭐ le fichier d\'abord, sa fiche ensuite : une panne entre les deux ne laisse jamais une fiche sans fichier', async () => {
        const fiche = await T.inscrireImage(TRIM, blob(1234), { largeur: 1600, hauteur: 900 });
        expect(journal).toEqual(['fichier:' + fiche.id, 'cle:' + TRIM + '_imagesTableauBlanc']);
        expect(fiche.id.indexOf('TI_')).toBe(0);
        expect(cles.get(TRIM + '_imagesTableauBlanc')).toEqual([fiche]);
        expect(fiche).toMatchObject({ nomFichier: fiche.id + '.jpg', typeMIME: 'image/jpeg', tailleFichier: 1234, largeur: 1600, hauteur: 900 });
    });

    it('⭐ le magasin refuse (plus de place) : l\'erreur remonte, AUCUNE fiche n\'est écrite', async () => {
        pannes.magasin = true;
        await expect(T.inscrireImage(TRIM, blob(), { largeur: 10, hauteur: 10 })).rejects.toThrow(/plus de place/);
        expect(cles.has(TRIM + '_imagesTableauBlanc')).toBe(false);
    });

    it('deux images rangées coup sur coup ont deux ids ; sans trimestre, rien n\'est rangé', async () => {
        const a = await T.inscrireImage(TRIM, blob(), { largeur: 10, hauteur: 10 });
        const b = await T.inscrireImage(TRIM, blob(), { largeur: 10, hauteur: 10 });
        expect(a.id).not.toBe(b.id);
        expect(T.lireImages(TRIM).map((f) => f.id)).toEqual([a.id, b.id]);
        await expect(T.inscrireImage('', blob(), { largeur: 10, hauteur: 10 })).rejects.toThrow();
        expect(magasin.size).toBe(2);
    });
});

describe('images · la fiche d\'un tableau nomme ses images', () => {
    it('⭐ à chaque écriture du contenu, la fiche suit ; sans image, elle ne porte pas le champ', async () => {
        const f = T.creer(TRIM, { groupeActif: GROUPE });
        expect('images' in T.lireListe(TRIM)[0]).toBe(false);
        await T.enregistrerContenu(TRIM, f.id, { version: 1, objets: [image('a'), trait('t'), image('b')] });
        expect(T.lireListe(TRIM)[0].images).toEqual(['TI_a', 'TI_b']);
        expect(T.imagesDesTableaux(TRIM)).toEqual({ TI_a: true, TI_b: true });
        await T.enregistrerContenu(TRIM, f.id, { version: 1, objets: [trait('t')] });
        expect('images' in T.lireListe(TRIM)[0]).toBe(false);
    });

    it('⭐ la copie d\'un tableau désigne les mêmes fichiers (aucun fichier n\'est copié)', async () => {
        const f = T.creer(TRIM, { groupeActif: GROUPE });
        await T.enregistrerContenu(TRIM, f.id, { version: 1, objets: [image('a')] });
        const copie = await T.dupliquer(TRIM, f.id, { groupeActif: GROUPE });
        expect(copie.images).toEqual(['TI_a']);
        expect(T.lireListe(TRIM).map((x) => x.images)).toEqual([['TI_a'], ['TI_a']]);
        expect(magasin.size).toBe(0);
    });

    it('supprimer un tableau rend les fichiers que sa fiche désignait', async () => {
        const f = T.creer(TRIM, { groupeActif: GROUPE });
        await T.enregistrerContenu(TRIM, f.id, { version: 1, objets: [image('a'), image('b')] });
        expect(T.supprimer(TRIM, f.id)).toEqual(['TI_a', 'TI_b']);
        expect(T.supprimer(TRIM, 'inconnu')).toEqual([]);
    });
});

describe('images · retirer un fichier seulement quand plus rien ne le désigne', () => {
    async function deuxTableaux() {
        magasin.set('TI_a', blob());
        magasin.set('TI_b', blob());
        cles.set(TRIM + '_imagesTableauBlanc', [{ id: 'TI_a', nomFichier: 'TI_a.jpg' }, { id: 'TI_b', nomFichier: 'TI_b.jpg' }]);
        const f1 = T.creer(TRIM, { groupeActif: GROUPE });
        await T.enregistrerContenu(TRIM, f1.id, { version: 1, objets: [image('a'), image('b')] });
        const f2 = await T.dupliquer(TRIM, f1.id, { groupeActif: GROUPE });
        return [f1, f2];
    }

    it('⭐ la copie supprimée, puis l\'original : les fichiers restent tant qu\'un tableau les désigne, et partent après', async () => {
        const [f1, f2] = await deuxTableaux();
        let r = await T.libererImages(TRIM, T.supprimer(TRIM, f1.id));
        expect(r).toEqual({ sorties: [], retires: [] });
        expect(magasin.size, 'la copie les désigne encore').toBe(2);
        expect(T.lireImages(TRIM).length).toBe(2);
        r = await T.libererImages(TRIM, T.supprimer(TRIM, f2.id));
        expect(r.sorties.sort()).toEqual(['TI_a', 'TI_b']);
        expect(r.retires.sort()).toEqual(['TI_a', 'TI_b']);
        expect(magasin.size).toBe(0);
        expect(T.lireImages(TRIM)).toEqual([]);
    });

    it('⭐ une image retirée d\'un tableau et encore posée sur un autre : son fichier reste', async () => {
        const [f1] = await deuxTableaux();
        await T.enregistrerContenu(TRIM, f1.id, { version: 1, objets: [image('a')] });
        const r = await T.libererImages(TRIM, ['TI_b']);
        expect(r).toEqual({ sorties: [], retires: [] });
        expect(magasin.has('TI_b')).toBe(true);
    });

    it('⭐ le fichier qu\'un AUTRE trimestre désigne (même id venu d\'un codex) sort de la liste d\'ici, pas du magasin', async () => {
        magasin.set('TI_a', blob());
        cles.set(TRIM + '_imagesTableauBlanc', [{ id: 'TI_a' }]);
        cles.set('a2030_imagesTableauBlanc', [{ id: 'TI_a' }]);
        const r = await T.libererImages(TRIM, ['TI_a']);
        expect(r).toEqual({ sorties: ['TI_a'], retires: [] });
        expect(magasin.has('TI_a')).toBe(true);
        expect(cles.get(TRIM + '_imagesTableauBlanc')).toEqual([]);
        expect(cles.get('a2030_imagesTableauBlanc')).toEqual([{ id: 'TI_a' }]);
    });

    it('⭐ dans le doute, le fichier RESTE : sans la règle du codex, ou quand le retrait échoue', async () => {
        magasin.set('TI_a', blob());
        cles.set(TRIM + '_imagesTableauBlanc', [{ id: 'TI_a' }]);
        win.Codex = null;
        expect((await T.libererImages(TRIM, ['TI_a'])).retires).toEqual([]);
        expect(magasin.has('TI_a')).toBe(true);
        win.Codex = Codex;
        cles.set(TRIM + '_imagesTableauBlanc', [{ id: 'TI_a' }]);
        pannes.retrait = true;
        expect((await T.libererImages(TRIM, ['TI_a'])).retires).toEqual([]);
        expect(magasin.has('TI_a')).toBe(true);
    });

    it('ne touche jamais qu\'aux ids reçus : une fiche que personne ne désigne et qu\'on n\'a pas nommée reste', async () => {
        magasin.set('TI_a', blob());
        magasin.set('TI_autre', blob());
        cles.set(TRIM + '_imagesTableauBlanc', [{ id: 'TI_a' }, { id: 'TI_autre' }]);
        await T.libererImages(TRIM, ['TI_a']);
        expect(cles.get(TRIM + '_imagesTableauBlanc')).toEqual([{ id: 'TI_autre' }]);
        expect(magasin.has('TI_autre')).toBe(true);
        expect(await T.libererImages(TRIM, [])).toEqual({ sorties: [], retires: [] });
    });
});

describe('images · le codex traite leur liste comme une liste de fichiers', () => {
    it('⭐ la liste est nommée par la règle du codex, pour chaque trimestre et pour la démo', () => {
        expect(Codex.LISTES_DE_FICHIERS).toContain('imagesTableauBlanc');
        expect(Codex.LISTES_DU_DEMO).toContain('demo_imagesTableauBlanc');
        for (const k of ['h2031_imagesTableauBlanc', 'a2030_imagesTableauBlanc', 'demo_imagesTableauBlanc']) {
            expect(Codex.cleReferenceDesFichiers(k), k).toBeTruthy();
        }
        expect(Codex.cleReferenceDesFichiers('h2031_tableauxBlancs')).toBeFalsy();
    });

    it('⭐ LE RISQUE DU LOT : le fichier d\'une image est DÉSIGNÉ ; l\'ouverture d\'un codex ne le retire donc pas', () => {
        const ids = Codex.idsReferencesParLesListes({
            h2031_imagesTableauBlanc: [{ id: 'TI_1', nomFichier: 'TI_1.jpg' }],
            h2031_tableauxBlancs: [{ id: 'TB_1', images: ['TI_1', 'TI_SANS_FICHE'] }]
        });
        expect(ids.TI_1).toBe(true);
        // La fiche du tableau n'est PAS ce qui protège un fichier : seule la liste des images le fait.
        expect(ids.TI_SANS_FICHE).toBeUndefined();
    });

    it('une image posée pendant la démo est du démo : le codex ne l\'emporte pas', () => {
        const part = Codex.partDuDemo({ demo_imagesTableauBlanc: [{ id: 'TI_DEMO' }], h2031_imagesTableauBlanc: [{ id: 'TI_REEL' }] });
        expect(Object.keys(part.ids)).toEqual(['TI_DEMO']);
    });

    it('⭐ la réunion de deux codex : l\'image que l\'autre a posée arrive avec son fichier', () => {
        const ici = { trimestres: [{ id: 'h2031', actif: true }], h2031_imagesTableauBlanc: [{ id: 'TI_ICI', nomFichier: 'TI_ICI.jpg' }] };
        const autre = { trimestres: [{ id: 'h2031', actif: true }], h2031_imagesTableauBlanc: [{ id: 'TI_ICI', nomFichier: 'TI_ICI.jpg' }, { id: 'TI_AUTRE', nomFichier: 'TI_AUTRE.jpg' }] };
        const analyse = Codex._analyserFusion(ici, autre);
        expect((analyse.ajouts.h2031_imagesTableauBlanc || []).map((e) => e.id)).toEqual(['TI_AUTRE']);
        expect(Codex._copiesPrisesDeLAutre(analyse, {})).toEqual({ TI_AUTRE: true });
        const apres = Codex._valeurApresFusion('h2031_imagesTableauBlanc', ici.h2031_imagesTableauBlanc, autre, analyse, {}, {});
        expect(apres.map((e) => e.id)).toEqual(['TI_ICI', 'TI_AUTRE']);
        // Le fichier n'a pas pu venir : la fiche le dit (« manquant »), et le tableau montrera « Image absente de cet appareil ».
        const sans = Codex._valeurApresFusion('h2031_imagesTableauBlanc', ici.h2031_imagesTableauBlanc, autre, analyse, {}, { TI_AUTRE: true });
        expect(sans[1].blobStatut).toBe('manquant');
    });
});

describe('lot C-b · « Reprendre… » un tableau d\'un autre groupe ou d\'un autre trimestre', () => {
    const AUTRE = 'a2030';
    const GROUPE_B = { id: 'GC_B', coursId: 'C1', groupeNum: '00002' };
    const ECRIT_ET_IMAGES = () => ({ version: 1, objets: [image('a'), C.attache(trait('dessus', [150, 250, 0, 300, 300, 0]), image('a')), trait('libre'), image('b')] });

    async function tableauAilleurs(trimestre = AUTRE) {
        magasin.set('TI_a', blob());
        magasin.set('TI_b', blob());
        cles.set(trimestre + '_imagesTableauBlanc', [{ id: 'TI_a', nomFichier: 'TI_a.jpg', largeur: 800 }, { id: 'TI_b', nomFichier: 'TI_b.jpg' }]);
        const f = T.creer(trimestre, { groupeActif: GROUPE_B, nom: 'Analyse du plan', fond: 'quadrille' });
        await T.enregistrerContenu(trimestre, f.id, ECRIT_ET_IMAGES());
        journal.length = 0;
        return T.lireListe(trimestre)[0];
    }

    it('⭐ la règle des documents range aussi les tableaux : les autres groupes, puis les autres trimestres, jamais la démo ni ce qui est affiché', () => {
        const R = win.TableauBlancRangement;
        const t = (id, groupe) => Object.assign({ id, nom: id }, groupe ? { groupeCoursId: groupe } : {});
        const donnees = {
            trimestres: [{ id: 'a2030' }, { id: 'h2031', actif: true }, { id: 'demo', isDemo: true }],
            a2030_groupesCours: [{ id: 'GC_AUT', coursId: 'C1' }],
            a2030_tableauxBlancs: [t('TB_AUT', 'GC_AUT')],
            h2031_groupesCours: [{ id: 'GC_A', coursId: 'C1' }, { id: 'GC_B', coursId: 'C1' }],
            h2031_tableauxBlancs: [t('TB_A', 'GC_A'), t('TB_B', 'GC_B'), t('TB_COMMUN')],
            h2031_fichiersModelisation: [{ id: 'FM_B', nomFichier: 'b.pdf', groupeCoursId: 'GC_B' }],
            demo_groupesCours: [{ id: 'GC_D', coursId: 'C9' }],
            demo_tableauxBlancs: [t('TB_DEMO', 'GC_D')]
        };
        const affiches = [donnees.h2031_tableauxBlancs[0], donnees.h2031_tableauxBlancs[2]];
        const r = R.autresDocuments(donnees, { trimestreId: 'h2031', affiches, nom: T.NOM_LISTE });
        expect(r.map((b) => [b.trimestre.id, b.groupes.map((g) => [g.groupe ? g.groupe.id : null, g.documents.map((d) => d.id)])])).toEqual([
            ['h2031', [['GC_B', ['TB_B']]]],
            ['a2030', [['GC_AUT', ['TB_AUT']]]]
        ]);
        expect(JSON.stringify(r), 'les documents restent à part').not.toContain('FM_B');
        // Sans `nom`, la règle rend les documents, comme au lot A.
        expect(JSON.stringify(R.autresDocuments(donnees, { trimestreId: 'h2031', affiches: [] }))).toContain('FM_B');
    });

    it('⭐ « Avec ce qui est écrit » décochée : seules les images viennent ; cochée, tout vient ; le contenu reçu ne change pas', () => {
        const contenu = ECRIT_ET_IMAGES();
        expect(T.contenuAReprendre(contenu, true).objets.map((o) => o.id)).toEqual(['a', 'dessus', 'libre', 'b']);
        expect(T.contenuAReprendre(contenu, false).objets.map((o) => o.id)).toEqual(['a', 'b']);
        expect(contenu.objets.length).toBe(4);
    });

    it('⭐ d\'un autre trimestre : une copie sous un id neuf, dans le groupe affiché, avec son fond et `repriseDe` ; l\'original ne change pas', async () => {
        const source = await tableauAilleurs();
        const avant = JSON.stringify([T.lireListe(AUTRE), cles.get(T.cleContenu(AUTRE, source.id))]);
        const copie = await T.reprendre({ deTrimestre: AUTRE, versTrimestre: TRIM, id: source.id }, { groupeActif: GROUPE, avecEcrit: true });
        expect(copie.id).not.toBe(source.id);
        expect(copie).toMatchObject({ nom: 'Analyse du plan', fond: 'quadrille', repriseDe: source.id, groupeCoursId: 'GC_A', images: ['TI_a', 'TI_b'] });
        expect(cles.get(T.cleContenu(TRIM, copie.id)).objets.map((o) => o.id)).toEqual(['a', 'dessus', 'libre', 'b']);
        expect(JSON.stringify([T.lireListe(AUTRE), cles.get(T.cleContenu(AUTRE, source.id))]), 'l\'original').toBe(avant);
    });

    it('⭐ les images sont PARTAGÉES : leurs fiches sont inscrites ici AVANT le contenu et la fiche, aucun fichier n\'est copié', async () => {
        const source = await tableauAilleurs();
        const copie = await T.reprendre({ deTrimestre: AUTRE, versTrimestre: TRIM, id: source.id }, { groupeActif: GROUPE, avecEcrit: false });
        expect(journal).toEqual(['cle:' + T.cleImages(TRIM), 'cle:' + T.cleContenu(TRIM, copie.id), 'cle:' + T.cleListe(TRIM)]);
        expect(T.lireImages(TRIM)).toEqual(T.lireImages(AUTRE));
        expect(magasin.size).toBe(2);
        // Une seconde reprise n'inscrit pas deux fois la même fiche.
        await T.reprendre({ deTrimestre: AUTRE, versTrimestre: TRIM, id: source.id }, { groupeActif: GROUPE });
        expect(T.lireImages(TRIM).map((f) => f.id)).toEqual(['TI_a', 'TI_b']);
    });

    it('⭐ l\'original supprimé, la copie garde ses fichiers ; la copie supprimée à son tour, ils partent', async () => {
        const source = await tableauAilleurs();
        const copie = await T.reprendre({ deTrimestre: AUTRE, versTrimestre: TRIM, id: source.id }, { groupeActif: GROUPE });
        let r = await T.libererImages(AUTRE, T.supprimer(AUTRE, source.id));
        expect(r.sorties.sort(), 'sorties de la liste de l\'automne').toEqual(['TI_a', 'TI_b']);
        expect(r.retires, 'la liste d\'ici les désigne encore').toEqual([]);
        expect(magasin.size).toBe(2);
        r = await T.libererImages(TRIM, T.supprimer(TRIM, copie.id));
        expect(r.retires.sort()).toEqual(['TI_a', 'TI_b']);
        expect(magasin.size).toBe(0);
    });

    it('dans le même trimestre, d\'un autre groupe : la liste des images n\'est pas réécrite ; un nom déjà pris reçoit « (copie) »', async () => {
        const source = await tableauAilleurs(TRIM);
        const copie = await T.reprendre({ deTrimestre: TRIM, versTrimestre: TRIM, id: source.id }, { groupeActif: GROUPE });
        expect(journal).toEqual(['cle:' + T.cleContenu(TRIM, copie.id), 'cle:' + T.cleListe(TRIM)]);
        expect(copie.nom).toBe('Analyse du plan (copie)');
        expect(T.nomDeLaReprise([], 'Analyse du plan')).toBe('Analyse du plan');
    });

    it('l\'original n\'est plus là : rien n\'est repris, rien n\'est écrit', async () => {
        await tableauAilleurs();
        expect(await T.reprendre({ deTrimestre: AUTRE, versTrimestre: TRIM, id: 'TB_parti' }, { groupeActif: GROUPE })).toBeNull();
        expect(journal).toEqual([]);
        expect(T.lireListe(TRIM)).toEqual([]);
    });
});

describe('images · réduire et tenir en mémoire (calculs)', () => {
    const I = chargerScript('js/tableau-blanc-images.js', {}).TableauBlancImages;

    it('une photo est ramenée à 1 600 px de grand côté, une page à 2 000 ; une image plus petite n\'est pas agrandie', () => {
        expect(I.tailleReduite(4000, 3000, I.COTE_PHOTO)).toEqual({ largeur: 1600, hauteur: 1200 });
        expect(I.tailleReduite(3000, 4000, I.COTE_PHOTO)).toEqual({ largeur: 1200, hauteur: 1600 });
        expect(I.tailleReduite(612, 792, I.COTE_PAGE)).toEqual({ largeur: 612, hauteur: 792 });
        expect(I.tailleReduite(800, 600, I.COTE_PHOTO)).toEqual({ largeur: 800, hauteur: 600 });
        expect(I.COTE_PAGE).toBe(2000);
    });

    it('le palier de décodage suit la largeur utile à l\'écran ; au-delà du dernier, la taille du fichier', () => {
        expect(I.palierPour(120)).toBe(I.PALIERS[0]);
        expect(I.palierPour(I.PALIERS[0])).toBe(I.PALIERS[0]);
        expect(I.palierPour(I.PALIERS[0] + 1)).toBe(I.PALIERS[1]);
        expect(I.palierPour(I.PALIERS[I.PALIERS.length - 1] + 1)).toBe(Infinity);
    });
});

// BREAK-TESTS (28 déc. 2026), chacun rejoué puis remis :
//   - `inscrireImage` qui écrit la fiche AVANT le fichier → « le fichier d'abord, sa fiche ensuite » et « le magasin refuse » ;
//   - `libererImages` sans la lecture de `imagesDesTableaux` → « la copie supprimée, puis l'original » et « encore posée sur un autre » ;
//   - `libererImages` sans `_plusAucuneListeNeDesigne` → « le fichier qu'un AUTRE trimestre désigne » et « dans le doute » ;
//   - `'imagesTableauBlanc'` retiré de `LISTES_DE_FICHIERS` (js/codex.js) → les quatre essais du codex ;
//   - `enregistrerContenu` qui n'écrit plus `images` sur la fiche → « à chaque écriture du contenu, la fiche suit » ;
//   - `repereDe` qui rend le repère du tableau pour un objet attaché → « attacher range l'objet », « l'image déplacée ou agrandie » ;
//   - `reordonner` qui ne rend pas de geste → « Mettre devant ».
//
// BREAK-TESTS du lot C-b (28 déc. 2026), chacun rejoué puis remis, de 1 à 2 essais rouges chacun :
//   - `contenuAReprendre` qui rend tout même case décochée ; `reprendre` sans `_partagerLesImages` ;
//   - `creer` qui n'écrit plus `repriseDe` ; le fond non transmis ; `nomDeLaReprise` qui laisse deux noms pareils ;
//   - `autresDocuments` qui ignore `contexte.nom` ; `_partagerLesImages` qui inscrit deux fois la même fiche.
