/**
 * SENTINELLE — UN TAMPON POSÉ SANS DÉFINITION SE LIT DANS CE QU'IL RESTE DE LUI (20 déc. 2026)
 *
 * Signalé par Grégoire (PDF de rétroaction, 1.281) : « Autres tampons · 5 · À réviser », sans dessin, et les cinq
 * tampons absents de la copie. Mesuré dans ses données : la définition du tampon n'est plus dans
 * `tamponsPersonnalises`, mais son nom et son dessin restent dans `personnalisationObservations` et sa catégorie au
 * registre `tamponsRetires`. Décision (20 déc. 2026) : l'application LIT ce qu'il reste, sans rien écrire.
 * Le module est le VRAI `travaux-outils.js`, sur un `db` en mémoire qui tient le journal de ses écritures.
 * Tous les noms sont fictifs.
 *
 * CONTRE-ÉPREUVE (20 déc. 2026) : sur main 67cbc6f, les blocs « sans définition », « retrouvé » et « déjà figé »
 * rougissent (catégorie « Autres tampons », aucun dessin).
 */
import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

const DESSIN = 'data:image/png;base64,AAAA';

class ImageStub {
    constructor() { this._src = ''; this.complete = true; }
    set src(v) { this._src = v; if (this.onload) this.onload(); }
    get src() { return this._src; }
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

function poste(stockInitial) {
    const stock = new Map(Object.entries(structuredClone(stockInitial || {})));
    const ecritures = [];
    const db = {
        ready: false,
        getSync: (k, d) => (stock.has(k) && stock.get(k) !== null ? JSON.parse(JSON.stringify(stock.get(k))) : d),
        setSync: (k, v) => { ecritures.push(k); stock.set(k, v === null ? null : JSON.parse(JSON.stringify(v))); },
        removeSync: (k) => { ecritures.push(k); stock.delete(k); },
        keysSync: () => Array.from(stock.keys()),
        get: async () => null, set: async () => {}, remove: async () => {}
    };
    const win = chargerScript('js/import-export.js', {});
    win.addEventListener = () => {};
    win.removeEventListener = () => {};
    chargerScript('js/travaux-outils.js', { db, Image: ImageStub, document: fauxDocument(), confirm: () => true, echapperHtml: (t) => String(t),
        BibliothequeUI: { renderMenuActions: () => '' },
        notifications: { succes() {}, erreur() {}, info() {}, avertissement() {} }, alert() {} }, win);
    win.travauxOutils.rechargerTamponsPersonnalises();
    return { o: win.travauxOutils, stock, ecritures };
}

/** Le stock mesuré : un tampon à soi posé, sans définition ; son nom, son dessin et sa catégorie restent. */
const STOCK = {
    _migration_tampons_stock_1280: true,   // la reprise de la 1.280 a déjà tourné sur ce poste
    tamponsPersonnalises: [],
    personnalisationObservations: { T_ORPHELIN: { nom: 'Geste orphelin', imageBase64: DESSIN } },
    retroactionsObservations: { T_ORPHELIN: 'La phrase du geste orphelin.' },
    tamponsRetires: { T_ORPHELIN: { nom: 'Geste orphelin', categorie: 'cat_partie', categorieNom: 'Mes signalements', retireLe: '2026-12-01T00:00:00.000Z' } },
    a2026_annotationsTravaux: [{ id: 'COPIE_1', pages: { 1: { stickers: [{ id: 'STK_1', autocollantId: 'T_ORPHELIN', x: 0.1, y: 0.1, width: 0.04, height: 0.04 }] } } }]
};

function lu(o, id, fige) {
    const cats = o.observationsDesTampons({ [id]: 1 }, fige);
    for (const c of cats) { const t = c.tampons.find(x => x.id === id); if (t) return { nom: t.nom, texte: t.texte, categorie: c.nom, idCategorie: c.id }; }
    return null;
}

describe('un tampon posé sans définition se lit dans ce qu\'il reste de lui', () => {
    it('la légende le range sous sa catégorie d\'origine, avec son nom et sa phrase', () => {
        const { o } = poste(STOCK);
        expect(lu(o, 'T_ORPHELIN')).toEqual({ nom: 'Geste orphelin', texte: 'La phrase du geste orphelin.', categorie: 'Mes signalements', idCategorie: 'cat_partie' });
    });

    it('son dessin se lit de nouveau (copie à l\'écran, PDF, légende), et l\'export l\'attend', async () => {
        const { o } = poste(STOCK);
        const img = o.getImageAutocollant('T_ORPHELIN');
        expect(img && img.src).toBe(DESSIN);
        await o.attendreChargementAutocollants({ stickers: [{ autocollantId: 'T_ORPHELIN' }] });
    });

    it('la catégorie existe encore : il en suit le nom et la couleur du moment', () => {
        const { o } = poste(Object.assign({}, STOCK, { categoriesPerso: [{ id: 'cat_partie', nom: 'Signalement' }], couleursCategories: { cat_partie: '#aa0000' } }));
        expect(lu(o, 'T_ORPHELIN').categorie).toBe('Signalement');
        expect(o.teinteDuTampon('T_ORPHELIN')).toBe('#aa0000');
    });

    it('le figé d\'un export porte sa catégorie d\'origine et son dessin', () => {
        const { o } = poste(STOCK);
        const fige = o.figerTamponsDeLaCopie(STOCK.a2026_annotationsTravaux[0], null, '2026-12-20T00:00:00.000Z');
        expect(fige.tampons.T_ORPHELIN).toMatchObject({ nom: 'Geste orphelin', categorie: 'cat_partie', nomCategorie: 'Mes signalements', image: DESSIN });
    });

    it('RIEN N\'EST ÉCRIT, et il ne revient ni dans la palette ni dans le catalogue', () => {
        const { o, ecritures, stock } = poste(STOCK);
        lu(o, 'T_ORPHELIN'); o.getImageAutocollant('T_ORPHELIN'); o.teinteDuTampon('T_ORPHELIN');
        o.figerTamponsDeLaCopie(STOCK.a2026_annotationsTravaux[0], null);
        expect(ecritures).toEqual([]);
        expect(stock.get('tamponsPersonnalises')).toEqual([]);
        expect(o.getAutocollant('T_ORPHELIN')).toBeFalsy();
    });

    it('sans registre : il garde son nom et son dessin, sous « Autres tampons »', () => {
        const stock = structuredClone(STOCK); delete stock.tamponsRetires;
        const { o } = poste(stock);
        const l = lu(o, 'T_ORPHELIN');
        expect(l.nom).toBe('Geste orphelin');
        expect(l.idCategorie).toBe('autres');
        expect(o.getImageAutocollant('T_ORPHELIN').src).toBe(DESSIN);
    });

    it('plus rien de lui (ni nom ni dessin) : rien ne change, il n\'est pas peint', () => {
        const { o } = poste({ _migration_tampons_stock_1280: true });
        expect(o.getImageAutocollant('T_INCONNU')).toBeNull();
        expect(lu(o, 'T_INCONNU')).toMatchObject({ nom: 'T_INCONNU', idCategorie: 'autres' });
    });
});

describe('les voisins du même défaut', () => {
    it('un tampon « retrouvé » par la reprise de la 1.280 se lit sous la catégorie gardée au registre', () => {
        const stock = structuredClone(STOCK);   // ce que la reprise laisse : une définition « retrouvée », retirée
        stock.tamponsPersonnalises = [{ id: 'T_ORPHELIN', nom: 'Geste orphelin', categorie: 'retrouves', nomCategorie: 'Retrouvés', retire: true }];
        const { o } = poste(stock);
        expect(lu(o, 'T_ORPHELIN')).toMatchObject({ nom: 'Geste orphelin', categorie: 'Mes signalements', idCategorie: 'cat_partie' });
    });

    it('une copie déjà figée sous « autres » relit sa catégorie ; nom et phrase restent ceux du figé', () => {
        const { o } = poste(STOCK);
        const fige = { date: '2026-12-19T00:00:00.000Z', tampons: { T_ORPHELIN: { nom: 'Nom figé', phrase: 'Phrase figée.', categorie: 'autres', nomCategorie: 'Autres tampons', image: DESSIN } } };
        expect(lu(o, 'T_ORPHELIN', fige)).toEqual({ nom: 'Nom figé', texte: 'Phrase figée.', categorie: 'Mes signalements', idCategorie: 'cat_partie' });
    });

    it('un figé sous une vraie catégorie n\'est pas relu', () => {
        const { o } = poste(STOCK);
        const fige = { date: '2026-12-19T00:00:00.000Z', tampons: { T_ORPHELIN: { nom: 'Nom figé', phrase: '', categorie: 'cat_autre', nomCategorie: 'Catégorie figée', image: DESSIN } } };
        expect(lu(o, 'T_ORPHELIN', fige)).toMatchObject({ categorie: 'Catégorie figée', idCategorie: 'cat_autre' });
    });
});

// 22 déc. 2026 — décision de Grégoire (« Oui ») : un ancien tampon sans phrase lit celle du tampon fourni qui porte le
// même nom. Capture du 22 déc. : « Signalement · 5 · À réviser », le dessin, aucune phrase.
// CONTRE-ÉPREUVE : sur main 7781fa7, les trois premiers essais rougissent (phrase vide).
describe('un ancien tampon sans phrase lit celle du fourni du même nom', () => {
    const PHRASE_FOURNIE = 'Erreur de français à réviser mais non comptabilisée.';
    const ancien = (plus) => {
        const stock = structuredClone(STOCK);
        stock.personnalisationObservations = { T_ORPHELIN: { nom: 'À réviser', imageBase64: DESSIN } };
        stock.tamponsRetires.T_ORPHELIN.nom = 'À réviser';
        delete stock.retroactionsObservations;
        return Object.assign(stock, plus || {});
    };

    it('sans définition et sans phrase : la phrase du fourni « À réviser »', () => {
        const { o, ecritures } = poste(ancien());
        expect(lu(o, 'T_ORPHELIN')).toMatchObject({ nom: 'À réviser', texte: PHRASE_FOURNIE, categorie: 'Mes signalements' });
        expect(ecritures).toEqual([]);
    });

    it('la phrase du fourni a été réglée par l\'enseignant·e : c\'est elle qui est lue', () => {
        const { o } = poste(ancien({ retroactionsObservations: { 'sig-a-reviser': 'Ma phrase à moi.' } }));
        expect(lu(o, 'T_ORPHELIN').texte).toBe('Ma phrase à moi.');
    });

    it('copie déjà figée avec une phrase vide : la phrase du fourni aussi', () => {
        const { o } = poste(ancien());
        const fige = { date: '2026-12-20T00:00:00.000Z', tampons: { T_ORPHELIN: { nom: 'À réviser', phrase: '', categorie: 'autres', image: DESSIN } } };
        expect(lu(o, 'T_ORPHELIN', fige).texte).toBe(PHRASE_FOURNIE);
    });

    it('il a sa phrase : elle reste (du moment, ou figée)', () => {
        const { o } = poste(ancien({ retroactionsObservations: { T_ORPHELIN: 'Sa phrase.' } }));
        expect(lu(o, 'T_ORPHELIN').texte).toBe('Sa phrase.');
        const fige = { date: '2026-12-20T00:00:00.000Z', tampons: { T_ORPHELIN: { nom: 'À réviser', phrase: 'Phrase figée.', categorie: 'autres', image: DESSIN } } };
        expect(lu(o, 'T_ORPHELIN', fige).texte).toBe('Phrase figée.');
    });

    it('aucun fourni de ce nom : la phrase reste vide', () => {
        const stock = ancien();
        stock.personnalisationObservations.T_ORPHELIN.nom = 'Geste sans jumeau';
        const { o } = poste(stock);
        expect(lu(o, 'T_ORPHELIN').texte).toBe('');
    });

    it('un tampon à soi DANS LA PALETTE, phrase vide : elle reste vide (c\'est un choix)', () => {
        const { o } = poste({ _migration_tampons_stock_1280: true, categoriesPerso: [{ id: 'cat_moi', nom: 'Mes gestes' }],
            tamponsPersonnalises: [{ id: 'T_PALETTE', nom: 'À réviser', categorie: 'cat_moi' }],
            personnalisationObservations: { T_PALETTE: { nom: 'À réviser', imageBase64: DESSIN } } });
        expect(lu(o, 'T_PALETTE').texte).toBe('');
    });

    it('un fourni dont la phrase a été vidée la garde vide', () => {
        const { o } = poste({ _migration_tampons_stock_1280: true, retroactionsObservations: { 'sig-a-reviser': '' } });
        expect(lu(o, 'sig-a-reviser').texte).toBe('');
    });
});
