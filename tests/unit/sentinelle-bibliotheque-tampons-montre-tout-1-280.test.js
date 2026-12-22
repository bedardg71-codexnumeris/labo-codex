/**
 * SENTINELLE — LOT 2 DE LA 1.280 (17 déc. 2026) : LA BIBLIOTHÈQUE DE TAMPONS MONTRE TOUT
 *
 * Cadrage : plans de travail/CADRAGE-2026-12-17-lot-2-bibliotheque-tampons.md. Décisions de Grégoire du 17 déc. 2026
 * (15 h 27 à 15 h 29) : « Retrouvés » oui ; copies exportées avant la 1.279 figées au premier chargement ; #1183 hors du lot.
 *   2a  la colonne de droite lit le catalogue : fournis, tampons à soi (retirés compris), imports pas encore utilisés ;
 *   2b  #1166 : « Utiliser dans ma palette » range le dessin là où la palette le lit ; ceux restés dans `tamponsImages`
 *       sont lus en repli, sans réécriture ;
 *   2c  un tampon posé sans définition, dont il reste un nom ou un dessin, reçoit une définition « Retrouvés », retirée ;
 *   2d  une copie marquée exportée, sans figé, fige ses tampons ; un second chargement n'écrit rien.
 * Les modules sont les VRAIS `travaux-outils.js` et `tampons-bibliotheque.js`, sur un `db` en mémoire. La fenêtre et
 * les rechargements réels sont jugés au navigateur : tests/integration/bibliotheque-tampons-montre-tout-1-280.spec.js
 * et bibliotheque-deux-colonnes-1158.spec.js. Tous les noms sont fictifs.
 *
 * CONTRE-ÉPREUVE (17 déc. 2026) : sur main 51a4fe6 (1.279.0), les blocs 2a à 2d rougissent (le rapport du lot donne le compte).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const source = (f) => readFileSync(path.join(racine, f), 'utf8');

const IMAGE_A = 'data:image/png;base64,AAAA';
const IMAGE_B = 'data:image/png;base64,BBBB';

class ImageStub {
    constructor() { this._src = ''; this.complete = true; }
    set src(v) { this._src = v; if (this.onload) this.onload(); }
    get src() { return this._src; }
    getAttribute(n) { return n === 'src' ? this._src : null; }
    addEventListener() {} removeEventListener() {}
}

function fauxDocument() {
    return {
        getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
        body: { insertAdjacentHTML() {}, appendChild() {} },
        createElement: () => ({ setAttribute() {}, appendChild() {}, addEventListener() {}, querySelectorAll: () => [], querySelector: () => null,
            style: {}, dataset: {}, classList: { add() {}, remove() {} } }),
        addEventListener() {}, removeEventListener() {}
    };
}

/** Un poste : son stock, le journal de ses écritures, et un chargement des modules (un « rechargement de la page »). */
function poste(stockInitial, options = {}) {
    const stock = new Map(Object.entries(structuredClone(stockInitial || {})));
    const ecritures = [];
    const notifs = [];
    const db = {
        ready: false,
        getSync: (k, d) => (stock.has(k) && stock.get(k) !== null ? JSON.parse(JSON.stringify(stock.get(k))) : d),
        setSync: (k, v) => { ecritures.push(k); stock.set(k, v === null ? null : JSON.parse(JSON.stringify(v))); },
        removeSync: (k) => { stock.delete(k); },
        keysSync: () => Array.from(stock.keys()),
        get: async (k) => (stock.has(k) ? JSON.parse(JSON.stringify(stock.get(k))) : null),
        set: async (k, v) => { ecritures.push(k); stock.set(k, JSON.parse(JSON.stringify(v))); }, remove: async () => {}
    };
    const notifications = { succes: (...a) => notifs.push(['succes', ...a]), erreur: (...a) => notifs.push(['erreur', ...a]),
        info: (...a) => notifs.push(['info', ...a]), warning() {} };
    const charger = () => {
        const win = chargerScript('js/import-export.js', {});
        win.addEventListener = () => {};
        win.removeEventListener = () => {};
        win.notifications = notifications;
        const globaux = { db, Image: ImageStub, document: fauxDocument(), confirm: () => true, echapperHtml: (t) => String(t),
            BibliothequeUI: { renderMenuActions: () => '', obtenirAuteurActif: () => 'Moi fictive', auteurAffiche: (a) => a,
                sourceImageApercu: (s) => (typeof s === 'string' && /^(data:image\/|autocollants\/)/.test(s) ? s : ''), creerFenetreDeuxColonnes() {} },
            notifications, alert() {}, estEnModeDemo: () => !!options.demo, obtenirIdentiteCCUtilisateur: () => 'Moi fictive' };
        chargerScript('js/travaux-outils.js', globaux, win);
        const o = win.travauxOutils;
        o.imageVersBase64 = (img) => (img && img.src) || '';
        chargerScript('js/tampons-bibliotheque.js', Object.assign({}, globaux, { travauxOutils: o }), win);
        // Ce que fait la page à chaque `db-ready` : la reprise du stock (une fois), puis la palette relit la base.
        const repris = o.reprendreStockDesTampons();
        o.rechargerTamponsPersonnalises();
        return { o, b: win.tamponsBibliotheque, repris };
    };
    return { stock, ecritures, notifs, charger };
}

const annotation = (fichierId, ids) => ({ id: 'ANN_' + fichierId, fichierId, pages: { 0: { stickers: ids.map((id, i) => ({ id: 'S' + i, autocollantId: id })) } } });
const rangeeDe = (b, colonne, id) => b.preparerDonnees()[colonne].find((r) => r.id === id) || null;

/** Ce que l'élève lit du tampon `id` posé une fois. */
function lu(o, id, fige) {
    for (const c of o.observationsDesTampons({ [id]: 1 }, fige)) { const t = c.tampons.find((x) => x.id === id); if (t) return { nom: t.nom, texte: t.texte, categorie: c.nom }; }
    return null;
}

/* ------------------------------------------------------------------ 2a */

describe('2a — la colonne de droite lit le catalogue', () => {
    const DEPART = {
        _migration_tampons_stock_1280: true,
        categoriesPerso: [{ id: 'cat_moi', nom: 'Mes gestes' }],
        nomsCategoriesTampons: { cat_moi: 'Mes gestes' },
        tamponsPersonnalises: [
            { id: 'T_LA', nom: 'Geste présent', categorie: 'cat_moi' },
            { id: 'T_PARTI', nom: 'Geste retiré', categorie: 'cat_disparue', nomCategorie: 'Catégorie disparue', retire: true }
        ],
        personnalisationObservations: { T_PARTI: { imageBase64: IMAGE_A } },
        elementsMasques: ['obs-hoc'],
        bibliothequeTampons: [
            { id: 'T_LA', nom: 'Vieille entrée gardée', categorie: 'cat_moi', custom: true },
            { id: 'T_IMPORT', nom: 'Geste importé', categorie: 'cat_moi', custom: true, imageBase64: IMAGE_B }
        ]
    };

    it('sans rien de gardé : les fournis et les tampons à soi y sont ; rien n\'est écrit pour les montrer', () => {
        const p = poste({ _migration_tampons_stock_1280: true, tamponsPersonnalises: [{ id: 'T_LA', nom: 'Geste présent', categorie: 'observations' }] });
        const { b } = p.charger();
        p.ecritures.length = 0;
        const ids = b.preparerDonnees().rangeesBibliotheque.map((r) => r.id);
        expect(ids).toContain('obs-hoc');
        expect(ids).toContain('T_LA');
        expect(ids.some((id) => /^jeton-/.test(id) || id === 'bien' || id === 'comp-uni'), 'ni jetons ni anciens').toBe(false);
        expect(p.ecritures).toEqual([]);
    });

    it('un tampon à soi retiré y est, marqué « Retiré de ta palette », sous le nom gardé de sa catégorie, avec « Utiliser »', () => {
        const { b } = poste(DEPART).charger();
        const r = rangeeDe(b, 'rangeesBibliotheque', 'T_PARTI');
        expect(r).toMatchObject({ nom: 'Geste retiré', groupe: 'Catégorie disparue', ligne: 'Retiré de ta palette' });
        expect(r.passage).toMatchObject({ label: 'Utiliser dans ma palette', param: 'T_PARTI' });
        expect(r.etat).toBeUndefined();
        expect(r.menu.map((m) => m.label), 'un tampon du catalogue ne se supprime pas d\'ici').toEqual(['Exporter']);
        expect(rangeeDe(b, 'rangeesPalette', 'T_PARTI'), 'il n\'est pas dans la palette').toBeNull();
    });

    it('un fourni retiré y est, « Intégré · Retiré de ta palette » ; un fourni en palette, « Déjà dans ta palette »', () => {
        const { b } = poste(DEPART).charger();
        expect(rangeeDe(b, 'rangeesBibliotheque', 'obs-hoc')).toMatchObject({ ligne: 'Intégré · Retiré de ta palette' });
        expect(rangeeDe(b, 'rangeesBibliotheque', 'obs-hoc').passage.label).toBe('Utiliser dans ma palette');
        expect(rangeeDe(b, 'rangeesBibliotheque', 'obs-attention')).toMatchObject({ ligne: 'Intégré', etat: 'Déjà dans ta palette' });
    });

    it('une entrée gardée d\'avant n\'est plus lue (le catalogue prime), ni effacée ; un import pas encore utilisé est montré et se supprime', () => {
        const p = poste(DEPART);
        const { b } = p.charger();
        const rangees = b.preparerDonnees().rangeesBibliotheque;
        expect(rangees.filter((r) => r.id === 'T_LA')).toHaveLength(1);
        expect(rangeeDe(b, 'rangeesBibliotheque', 'T_LA').nom, 'le nom du catalogue, pas celui de la vieille entrée').toBe('Geste présent');
        expect(p.stock.get('bibliothequeTampons').map((t) => t.id), 'rien n\'est effacé').toEqual(['T_LA', 'T_IMPORT']);
        const imp = rangeeDe(b, 'rangeesBibliotheque', 'T_IMPORT');
        expect(imp.menu.map((m) => m.label)).toEqual(['Supprimer de ma bibliothèque']);
        expect(imp.passage.label).toBe('Utiliser dans ma palette');
    });

    it('à gauche : plus de « Garder », ni d\'« Aussi dans ta bibliothèque », ni de « Tout garder »', () => {
        const { b } = poste(DEPART).charger();
        const d = b.preparerDonnees();
        expect(d.rangeesPalette.length).toBeGreaterThan(10);
        expect(d.rangeesPalette.some((r) => r.passage || r.etat)).toBe(false);
        expect(Object.values(d.menusGroupe).every((m) => m.length === 1 && m[0].label === 'Exporter')).toBe(true);
        expect(b.partagerTampon, 'le geste est retiré').toBeUndefined();
        expect(b.partagerCategorie).toBeUndefined();
        expect(b.ajouterALaBibliotheque).toBeUndefined();
        expect(source('js/tampons-bibliotheque.js')).not.toMatch(/label: '(Tout garder|Garder) dans ma bibliothèque'/);
    });

    it('« Utiliser » remet un tampon à soi retiré SANS entrée gardée, et un fourni retiré', async () => {
        const p = poste(DEPART);
        const { b } = p.charger();
        await b.ajouterDepuisBibliotheque('T_PARTI');
        const def = p.stock.get('tamponsPersonnalises').filter((c) => c.id === 'T_PARTI');
        expect(def, 'une seule définition').toHaveLength(1);
        expect(def[0].retire).toBeUndefined();
        expect(def[0].categorie, 'sa catégorie n\'existe plus : « Analyse »').toBe('observations');
        expect(rangeeDe(b, 'rangeesPalette', 'T_PARTI')).not.toBeNull();
        await b.ajouterDepuisBibliotheque('obs-hoc');
        expect(p.stock.get('elementsMasques') || []).not.toContain('obs-hoc');
        expect(p.stock.get('tamponsPersonnalises').some((c) => c.id === 'obs-hoc'), 'un fourni n\'est jamais écrit dans les tampons à soi (#1167)').toBe(false);
    });

    it('retirer un fourni de la palette n\'écrit plus d\'entrée gardée', () => {
        const p = poste({ _migration_tampons_stock_1280: true });
        const { b } = p.charger();
        b.retirerDeLaPalette('obs-attention');
        expect(p.stock.get('elementsMasques')).toEqual(['obs-attention']);
        expect(p.stock.has('bibliothequeTampons')).toBe(false);
        expect(rangeeDe(b, 'rangeesBibliotheque', 'obs-attention').ligne).toBe('Intégré · Retiré de ta palette');
    });

    it('l\'import ne reprend pas un tampon que le catalogue connaît déjà', async () => {
        const p = poste(DEPART);
        const { b } = p.charger();
        const n = await b.importerDansBibliotheque([
            { id: 'obs-hoc', nom: 'Fourni', categorie: 'observations' }, { id: 'T_PARTI', nom: 'Déjà à moi', categorie: 'cat_moi', custom: true },
            { id: 'T_NEUF', nom: 'Vraiment neuf', categorie: 'cat_moi', custom: true }
        ]);
        expect(n).toBe(1);
        expect(p.stock.get('bibliothequeTampons').map((t) => t.id)).toEqual(['T_LA', 'T_IMPORT', 'T_NEUF']);
    });
});

/* ------------------------------------------------------------------ 2b */

describe('2b — #1166 : le dessin arrive là où la palette le lit', () => {
    it('« Utiliser » un import : son dessin entre dans `personnalisationObservations`, plus dans `tamponsImages`', async () => {
        const p = poste({ _migration_tampons_stock_1280: true,
            bibliothequeTampons: [{ id: 'T_IMPORT', nom: 'Geste importé', categorie: 'observations', custom: true, imageBase64: IMAGE_B }] });
        const { o, b } = p.charger();
        await b.ajouterDepuisBibliotheque('T_IMPORT');
        expect(p.stock.get('personnalisationObservations').T_IMPORT.imageBase64).toBe(IMAGE_B);
        expect(p.stock.has('tamponsImages')).toBe(false);
        expect(o.getImageAutocollant('T_IMPORT').src, 'la palette et la copie le peignent').toBe(IMAGE_B);
        // Après un rechargement aussi.
        expect(p.charger().o.getImageAutocollant('T_IMPORT').src).toBe(IMAGE_B);
    });

    it('seule une donnée d\'image est rangée ; un dessin déjà rangé n\'est pas remplacé', () => {
        const p = poste({ _migration_tampons_stock_1280: true, personnalisationObservations: { T_A: { imageBase64: IMAGE_A } } });
        const { o } = p.charger();
        expect(o.declarerDessinTampon('T_X', 'https://exemple.invalid/t.png')).toBe(false);
        expect(o.declarerDessinTampon('T_X', 'javascript:alert(1)')).toBe(false);
        expect(o.declarerDessinTampon('T_X', '')).toBe(false);
        expect(o.declarerDessinTampon('T_A', IMAGE_B)).toBe(false);
        expect(p.stock.get('personnalisationObservations')).toEqual({ T_A: { imageBase64: IMAGE_A } });
        expect(o.declarerDessinTampon('T_X', IMAGE_B)).toBe(true);
        expect(p.stock.get('personnalisationObservations').T_X).toEqual({ imageBase64: IMAGE_B });
    });

    it('le stock : un dessin resté dans `tamponsImages` est lu en repli (palette, figé), sans réécriture', () => {
        const p = poste({ _migration_tampons_stock_1280: true,
            tamponsPersonnalises: [{ id: 'T_VIEUX', nom: 'Arrivé avant la 1.280', categorie: 'observations' }],
            tamponsImages: { T_VIEUX: IMAGE_A, 'obs-hoc': IMAGE_B, T_ETRANGER: 'https://exemple.invalid/t.png' } });
        const { o } = p.charger();
        expect(o.getImageAutocollant('T_VIEUX').src).toBe(IMAGE_A);
        expect(o.getImageAutocollant('obs-hoc').src, 'un fourni garde son dessin fourni').not.toBe(IMAGE_B);
        expect(o.figerTamponsDeLaCopie(annotation('F1', ['T_VIEUX']), null, '2026-12-01T00:00:00.000Z').tampons.T_VIEUX.image).toBe(IMAGE_A);
        expect(p.ecritures, 'rien n\'est écrit').toEqual([]);
        expect(p.stock.has('personnalisationObservations')).toBe(false);
    });
});

/* ------------------------------------------------------------------ 2c et 2d */

const STOCK = () => ({
    tamponsPersonnalises: [{ id: 'T_CONNU', nom: 'Geste connu', categorie: 'observations' }],
    // T_NOM : il n'en reste que le nom ; T_DESSIN : que le dessin ; T_REGISTRE : son nom au registre des retirés (1.275) ;
    // T_RIEN : plus rien ; T_HORS_COPIE : un reste, posé nulle part.
    personnalisationObservations: { T_NOM: { nom: 'Geste au nom resté' }, T_DESSIN: { imageBase64: IMAGE_A }, T_HORS_COPIE: { nom: 'Jamais posé' } },
    tamponsRetires: { T_REGISTRE: { nom: 'Geste du registre', categorie: 'cat_x', categorieNom: 'Ancienne catégorie', retireLe: '2026-12-15T00:00:00.000Z' } },
    retroactionsObservations: { T_NOM: 'La phrase restée.' },
    a2026_annotationsTravaux: [annotation('F_EXP', ['T_NOM', 'T_CONNU', 'obs-hoc', 'jeton-delai']), annotation('F_BROUILLON', ['T_DESSIN', 'T_RIEN']),
        annotation('F_DEJA', ['T_CONNU']), annotation('F_SANS_TAMPON', [])],
    a2026_fichiersTravaux: [
        { id: 'F_EXP', blobStatut: 'exporte', dateExport: '2026-11-20T15:00:00.000Z' },
        { id: 'F_BROUILLON', blobStatut: 'present' },
        { id: 'F_DEJA', blobStatut: 'exporte', dateExport: '2026-12-17T10:00:00.000Z', tamponsFiges: { date: '2026-12-17T10:00:00.000Z', tampons: { T_CONNU: { nom: 'Figé en 1.279', phrase: '', categorie: 'observations', nomCategorie: 'Analyse', image: '', figeLe: '2026-12-17T10:00:00.000Z' } } } },
        { id: 'F_SANS_TAMPON', blobStatut: 'exporte', dateExport: '2026-11-21T15:00:00.000Z' }
    ],
    // Un trimestre passé (clos ou non : écriture de la machine), et la démo, jamais touchée.
    h2026_annotationsTravaux: [annotation('F_VIEILLE', ['T_REGISTRE'])],
    h2026_fichiersTravaux: [{ id: 'F_VIEILLE', blobStatut: 'exporte' }],
    demo_annotationsTravaux: [annotation('F_DEMO', ['T_DEMO'])],
    demo_fichiersTravaux: [{ id: 'F_DEMO', blobStatut: 'exporte', dateExport: '2026-11-20T15:00:00.000Z' }],
    a2026_fichiersTravaux_backup_v1: [{ id: 'F_EXP', blobStatut: 'exporte', dateExport: '2026-11-20T15:00:00.000Z' }]
});

describe('2c — « Retrouvés » : un tampon posé sans définition, dont il reste un nom ou un dessin', () => {
    it('reçoit une définition dans « Retrouvés », retirée de la palette ; sans nom ni dessin, ou posé nulle part : rien', () => {
        const p = poste(STOCK());
        const { repris } = p.charger();
        expect(repris.retrouves).toBe(3);
        const defs = p.stock.get('tamponsPersonnalises');
        expect(defs[0], 'les définitions d\'avant restent, inchangées').toEqual({ id: 'T_CONNU', nom: 'Geste connu', categorie: 'observations' });
        const forme = (id, nom) => ({ id, nom, categorie: 'retrouves', nomCategorie: 'Retrouvés', retire: true });
        expect(defs.slice(1)).toEqual([forme('T_DESSIN', 'Sans nom'), forme('T_NOM', 'Geste au nom resté'), forme('T_REGISTRE', 'Geste du registre')]);
        expect(defs.some((c) => ['T_RIEN', 'T_HORS_COPIE', 'T_DEMO', 'jeton-delai', 'obs-hoc'].includes(c.id))).toBe(false);
        expect(p.stock.get('personnalisationObservations'), 'ni nom ni dessin n\'est réécrit').toEqual(STOCK().personnalisationObservations);
    });

    it('la bibliothèque le montre sous « Retrouvés », « Retiré de ta palette » ; « Utiliser » le remet ; la palette ne l\'offre pas avant', async () => {
        const p = poste(STOCK());
        const { o, b } = p.charger();
        expect(rangeeDe(b, 'rangeesBibliotheque', 'T_NOM')).toMatchObject({ nom: 'Geste au nom resté', groupe: 'Retrouvés', ligne: 'Retiré de ta palette' });
        expect(rangeeDe(b, 'rangeesPalette', 'T_NOM')).toBeNull();
        expect(o.getImageAutocollant('T_DESSIN').src, 'son dessin est de nouveau peint sur la production').toBe(IMAGE_A);
        await b.ajouterDepuisBibliotheque('T_NOM');
        expect(p.stock.get('tamponsPersonnalises').find((c) => c.id === 'T_NOM')).toEqual({ id: 'T_NOM', nom: 'Geste au nom resté', categorie: 'observations' });
    });

    it('ce que l\'élève lit ne change pas de titre : « Autres tampons », avec le nom et la phrase restés', () => {
        const p = poste(STOCK());
        const avant = (() => { const q = poste(Object.assign(STOCK(), { _migration_tampons_stock_1280: true })); return lu(q.charger().o, 'T_NOM'); })();
        expect(avant).toEqual({ nom: 'Geste au nom resté', texte: 'La phrase restée.', categorie: 'Autres tampons' });
        expect(lu(p.charger().o, 'T_NOM')).toEqual(avant);
    });

    it('la notification le dit une fois, au singulier et au pluriel ; aucune sans tampon retrouvé', () => {
        const p = poste(STOCK());
        p.charger();
        expect(p.notifs).toEqual([['info', '3 tampons retrouvés', 'Ils étaient posés sur des productions, sans être dans tes tampons. Tu les trouves dans ta bibliothèque de tampons, sous «\u00a0Retrouvés\u00a0».']]);
        p.charger();
        expect(p.notifs).toHaveLength(1);
        const un = poste({ personnalisationObservations: { T_NOM: { nom: 'Seul' } }, a2026_annotationsTravaux: [annotation('F', ['T_NOM'])] });
        un.charger();
        expect(un.notifs).toEqual([['info', 'Un tampon retrouvé', 'Il était posé sur des productions, sans être dans tes tampons. Tu le trouves dans ta bibliothèque de tampons, sous «\u00a0Retrouvés\u00a0».']]);
        const aucun = poste({ a2026_annotationsTravaux: [annotation('F', ['obs-hoc'])] });
        aucun.charger();
        expect(aucun.notifs).toEqual([]);
    });
});

describe('2d — une copie exportée avant la 1.279 fige ses tampons au premier chargement', () => {
    it('la copie marquée exportée, sans figé, reçoit son figé, daté de son export ; les autres ne sont pas touchées', () => {
        const p = poste(STOCK());
        const { repris } = p.charger();
        expect(repris.copiesFigees).toBe(2);
        const f = Object.fromEntries(p.stock.get('a2026_fichiersTravaux').map((x) => [x.id, x]));
        expect(f.F_EXP.tamponsFiges.date).toBe('2026-11-20T15:00:00.000Z');
        expect(Object.keys(f.F_EXP.tamponsFiges.tampons).sort(), 'un jeton s\'écrit en lettres : absent').toEqual(['T_CONNU', 'T_NOM', 'obs-hoc']);
        expect(f.F_EXP.tamponsFiges.tampons.T_NOM).toEqual({ nom: 'Geste au nom resté', phrase: 'La phrase restée.', categorie: 'autres', nomCategorie: 'Autres tampons', image: '', figeLe: '2026-11-20T15:00:00.000Z' });
        expect(f.F_EXP.tamponsFiges.tampons.T_CONNU).toMatchObject({ nom: 'Geste connu', categorie: 'observations', nomCategorie: 'Analyse' });
        expect(f.F_BROUILLON.tamponsFiges, 'jamais exportée : elle suit les réglages').toBeUndefined();
        expect(f.F_DEJA.tamponsFiges, 'figée depuis la 1.279 : inchangée').toEqual(STOCK().a2026_fichiersTravaux[2].tamponsFiges);
        expect(f.F_SANS_TAMPON.tamponsFiges).toBeUndefined();
        expect(f.F_EXP.blobStatut + '|' + f.F_EXP.dateExport, 'le reste de la ligne ne bouge pas').toBe('exporte|2026-11-20T15:00:00.000Z');
    });

    it('tous les trimestres de la base ; une copie marquée exportée sans date ; ni la démo, ni une sauvegarde de liste', () => {
        const p = poste(STOCK());
        p.charger();
        const vieille = p.stock.get('h2026_fichiersTravaux')[0];
        expect(vieille.tamponsFiges.date).toBe('2026-12-17T00:00:00.000Z');
        expect(vieille.tamponsFiges.tampons.T_REGISTRE.nom).toBe('Geste du registre');
        expect(p.stock.get('demo_fichiersTravaux')).toEqual(STOCK().demo_fichiersTravaux);
        expect(p.stock.get('a2026_fichiersTravaux_backup_v1')).toEqual(STOCK().a2026_fichiersTravaux_backup_v1);
        expect(p.stock.get('a2026_annotationsTravaux'), 'les annotations ne sont pas écrites').toEqual(STOCK().a2026_annotationsTravaux);
    });

    it('la copie figée ne suit plus les réglages : renommer le tampon ne change pas ce qu\'elle montre', () => {
        const p = poste(STOCK());
        p.charger();
        const defs = p.stock.get('tamponsPersonnalises');
        defs.find((c) => c.id === 'T_CONNU').nom = 'Renommé après';
        p.stock.set('tamponsPersonnalises', defs);
        const { o } = p.charger();
        const fige = p.stock.get('a2026_fichiersTravaux')[0].tamponsFiges;
        expect(lu(o, 'T_CONNU', fige).nom).toBe('Geste connu');
        expect(lu(o, 'T_CONNU').nom).toBe('Renommé après');
    });

    it('UN SECOND CHARGEMENT N\'ÉCRIT RIEN ; le témoin est propre à l\'appareil (clé `_…`)', () => {
        const p = poste(STOCK());
        p.charger();
        expect(p.ecritures.sort()).toEqual(['_migration_tampons_stock_1280', 'a2026_fichiersTravaux', 'h2026_fichiersTravaux', 'tamponsPersonnalises']);
        const apres = JSON.stringify(Array.from(p.stock.entries()));
        p.ecritures.length = 0;
        const second = p.charger();
        expect(second.repris).toBeNull();
        expect(p.ecritures).toEqual([]);
        expect(JSON.stringify(Array.from(p.stock.entries()))).toBe(apres);
    });

    it('deux appareils au même stock écrivent la même chose, quel que soit le jour : la fusion du codex n\'y voit pas de conflit', async () => {
        const mac = poste(STOCK());
        mac.charger();
        await new Promise((r) => setTimeout(r, 15));
        const ipad = poste(STOCK());
        ipad.charger();
        for (const k of ['tamponsPersonnalises', 'a2026_fichiersTravaux', 'h2026_fichiersTravaux']) {
            expect(JSON.stringify(ipad.stock.get(k)), k).toBe(JSON.stringify(mac.stock.get(k)));
        }
    });

    it('jamais dans la démo : rien n\'est écrit, le témoin n\'est pas posé, la reprise passera au chargement suivant', () => {
        const p = poste(STOCK(), { demo: true });
        expect(p.charger().repris).toBeNull();
        expect(p.ecritures).toEqual([]);
    });

    it('un espace vide : seul le témoin est écrit', () => {
        const p = poste({});
        expect(p.charger().repris).toEqual({ retrouves: 0, copiesFigees: 0 });
        expect(p.ecritures).toEqual(['_migration_tampons_stock_1280']);
    });
});

/* ------------------------------------------------------------------ les mots */

describe('les mots à l\'écran du lot (proposés, à valider par Grégoire)', () => {
    const biblio = source('js/tampons-bibliotheque.js');
    it('la phrase de la colonne de droite, « Retiré de ta palette », « Retrouvés »', () => {
        expect(biblio).toContain("phrase: 'Tous tes tampons : ceux fournis, ceux que tu as créés, ceux que tu as importés.'");
        expect(biblio).toContain("'Retiré de ta palette'");
        expect(biblio).not.toContain('Les tampons que tu gardes pour les retrouver ou les partager.');
        expect(source('js/travaux-outils.js')).toContain("const NOM_CATEGORIE_RETROUVES = 'Retrouv\\u00e9s';");
    });
    it('l\'Aide ne parle plus de garder un tampon', () => {
        const aide = source('index.html');
        expect(aide).toContain('« Dans ta bibliothèque » : tous tes tampons, ceux fournis, ceux que tu as créés et ceux que tu as importés ; rien ne s\'y garde à la main.');
        expect(aide).toContain('Un tampon retiré de ta palette y reste, marqué « Retiré de ta palette », et « ← Utiliser dans ma palette » le ramène.');
    });
});
