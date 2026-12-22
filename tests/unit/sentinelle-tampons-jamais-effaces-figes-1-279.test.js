/**
 * SENTINELLE — LOT T DE LA 1.279 (17 déc. 2026) : UN TAMPON N'EST PLUS EFFACÉ, ET IL EST FIGÉ À L'EXPORT DU PDF
 *
 * Consigne : plans de travail/CONSIGNE-2026-12-17-lots-1.279.md (lot T). Décisions de Grégoire du 17 déc. 2026 :
 *   T1  supprimer un tampon à soi, supprimer sa catégorie, « Réinitialiser », importer un jeu : sa définition (nom,
 *       catégorie, dessin, phrase) reste en base ; il sort de la palette (masqué) ;
 *   T2  « à l'export du PDF, la copie fige le nom, le dessin et la phrase de chacun de ses tampons » ; une copie non
 *       exportée suit les réglages du moment ; ré-export (S4) : un tampon déjà figé garde son figé, un tampon neuf
 *       est figé avec les valeurs du moment.
 * Les modules sont les VRAIS `travaux-outils.js` et `travaux-stockage.js`, sur un `db` en mémoire. Les gestes de la
 * fenêtre (« Supprimer », catégorie supprimée), l'écran et le PDF sont jugés au navigateur :
 * tests/integration/tampons-jamais-effaces-figes-1-279.spec.js. Tous les noms sont fictifs.
 *
 * CONTRE-ÉPREUVE (17 déc. 2026) : chaque bloc rougit sur main a1e4b9de (le rapport du lot donne le compte).
 */
import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

const IMAGE_A = 'data:image/png;base64,AAAA';
const IMAGE_B = 'data:image/png;base64,BBBB';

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

/** Un poste : son stock, et un chargement du module sur ce stock (un « rechargement de la page » = un nouvel appel). */
function poste(stockInitial) {
    const stock = new Map(Object.entries(structuredClone(stockInitial || {})));
    const db = {
        ready: false,
        getSync: (k, d) => (stock.has(k) && stock.get(k) !== null ? JSON.parse(JSON.stringify(stock.get(k))) : d),
        setSync: (k, v) => { stock.set(k, v === null ? null : JSON.parse(JSON.stringify(v))); },
        removeSync: (k) => { stock.delete(k); },
        get: async () => null, set: async () => {}, remove: async () => {}
    };
    const charger = () => {
        const win = chargerScript('js/import-export.js', {});   // `retirerBalisesProfond`, que l'import de tampons appelle
        win.addEventListener = () => {};
        win.removeEventListener = () => {};
        chargerScript('js/travaux-outils.js', { db, Image: ImageStub, document: fauxDocument(), confirm: () => true, echapperHtml: (t) => String(t),
            BibliothequeUI: { renderMenuActions: () => '' },
            notifications: { succes() {}, erreur() {}, info() {}, avertissement() {} }, alert() {} }, win);
        chargerScript('js/travaux-stockage.js', { db, cle: (k) => 'test_' + k, Image: function () {},
            document: { createElement: () => ({ getContext: () => null }) }, navigator: { storage: null } }, win);
        win.travauxOutils.rechargerTamponsPersonnalises();
        return { o: win.travauxOutils, s: win.travauxStockage };
    };
    return { stock, charger };
}

const DEPART = {
    categoriesPerso: [{ id: 'cat_moi', nom: 'Mes gestes' }],
    nomsCategoriesTampons: { cat_moi: 'Mes gestes' },
    ordreCategories: ['observations', 'cat_moi'],
    tamponsPersonnalises: [{ id: 'T_PART', nom: 'Geste qui part', categorie: 'cat_moi' }, { id: 'T_RESTE', nom: 'Geste qui reste', categorie: 'cat_moi' }],
    personnalisationObservations: { T_PART: { nom: 'Geste qui part', imageBase64: IMAGE_A }, T_RESTE: { nom: 'Geste qui reste', imageBase64: IMAGE_B } },
    retroactionsObservations: { T_PART: 'La phrase du geste qui part.', T_RESTE: 'La phrase du geste qui reste.' }
};
const fichierSansLePartant = () => ({ contenu: {
    tampons: [{ id: 'T_RESTE', nom: 'Geste qui reste', categorie: 'cat_moi', imageBase64: IMAGE_B, retroaction: 'La phrase du geste qui reste.' }],
    categories: [{ id: 'cat_moi', nom: 'Mes gestes' }], symbolesBuiltin: [], symbolesPerso: []
} });

/** Ce que l'élève lit du tampon `id` posé une fois : { nom, texte, categorie } ou null. */
function lu(o, id, fige) {
    const cats = o.observationsDesTampons({ [id]: 1 }, fige);
    for (const c of cats) { const t = c.tampons.find(x => x.id === id); if (t) return { nom: t.nom, texte: t.texte, categorie: c.nom }; }
    return null;
}

/* ------------------------------------------------------------------ T1 */

describe('T1 — un tampon à soi qui sort de la palette n\'est plus effacé', () => {
    // Le retrait est noté SUR la définition (`retire`), pas dans `elementsMasques` (réglage de l'appareil, qui ne voyage pas).
    const retires = (p) => (p.stock.get('tamponsPersonnalises') || []).filter(c => c.retire === true).map(c => c.id).sort();
    const attendreGarde = (p) => {
        const { stock } = p;
        expect(stock.get('tamponsPersonnalises').find(c => c.id === 'T_PART'), 'la définition reste')
            .toMatchObject({ id: 'T_PART', nom: 'Geste qui part', categorie: 'cat_moi', nomCategorie: 'Mes gestes' });
        expect(stock.get('personnalisationObservations').T_PART, 'le nom repris et le dessin restent').toMatchObject({ nom: 'Geste qui part', imageBase64: IMAGE_A });
        expect(stock.get('retroactionsObservations').T_PART, 'la phrase reste').toBe('La phrase du geste qui part.');
        expect(retires(p), 'il sort de la palette').toContain('T_PART');
        expect(stock.get('elementsMasques') || [], 'rien dans le réglage de l\'appareil').not.toContain('T_PART');
        // Après un rechargement de la page : il a encore un dessin (peint sur la copie, à l'écran et au PDF), son nom,
        // sa phrase, et le nom de sa catégorie.
        const { o } = p.charger();
        expect(o.getImageAutocollant('T_PART'), 'son dessin est chargé au démarrage').toBeTruthy();
        expect(o.getImageAutocollant('T_PART').src).toBe(IMAGE_A);
        expect(lu(o, 'T_PART')).toEqual({ nom: 'Geste qui part', texte: 'La phrase du geste qui part.', categorie: 'Mes gestes' });
        return o;
    };

    it('importer un jeu qui ne le porte pas : définition, dessin et phrase gardés ; il est masqué ; l\'autre reste dans la palette', () => {
        const p = poste(DEPART);
        p.charger().o.confirmerImportTampons(fichierSansLePartant());
        attendreGarde(p);
        expect(retires(p)).toEqual(['T_PART']);
        expect(p.stock.get('tamponsPersonnalises').map(c => c.id).sort()).toEqual(['T_PART', 'T_RESTE']);
    });

    it('« Réinitialiser » : les deux tampons à soi sont gardés et masqués ; les fournis reprennent leurs phrases fournies', () => {
        const p = poste(Object.assign({}, DEPART, { retroactionsObservations: Object.assign({ 'obs-hoc': 'Ma phrase pour HOC.' }, DEPART.retroactionsObservations) }));
        // Le geste finit en rouvrant la fenêtre, que ce bac sans page ne sait pas dessiner : les écritures sont faites avant.
        try { p.charger().o.reinitialiserRetroObservations(); } catch (e) { expect(String(e)).toMatch(/is not defined|is not a function|Cannot read/); }
        const o = attendreGarde(p);
        expect(retires(p)).toEqual(['T_PART', 'T_RESTE']);
        expect(p.stock.get('categoriesPerso'), 'les catégories à soi partent, comme avant').toBeNull();
        expect(lu(o, 'obs-hoc').texte, 'un fourni reprend la phrase fournie').not.toBe('Ma phrase pour HOC.');
        expect(lu(o, 'obs-hoc').texte.length).toBeGreaterThan(10);
    });

    it('un tampon déjà retiré le reste après un deuxième geste, et le registre des retirés ne le redate pas', () => {
        const p = poste(DEPART);
        p.charger().o.confirmerImportTampons(fichierSansLePartant());
        const retireLe = p.stock.get('tamponsRetires').T_PART.retireLe;
        expect(retireLe).toBeTruthy();
        p.charger().o.confirmerImportTampons(fichierSansLePartant());
        expect(retires(p)).toEqual(['T_PART']);
        expect(p.stock.get('tamponsRetires').T_PART.retireLe, 'la date du premier retrait').toBe(retireLe);
        expect(Object.keys(p.stock.get('tamponsRetires'))).toEqual(['T_PART']);
    });

    it('un import qui le rapporte (même identifiant) le remet dans la palette', () => {
        const p = poste(DEPART);
        p.charger().o.confirmerImportTampons(fichierSansLePartant());
        const fichier = fichierSansLePartant();
        fichier.contenu.tampons.push({ id: 'T_PART', nom: 'Geste revenu', categorie: 'cat_moi', imageBase64: IMAGE_A, retroaction: 'Phrase revenue.' });
        p.charger().o.confirmerImportTampons(fichier);
        expect(retires(p)).toEqual([]);
        expect(p.stock.get('tamponsPersonnalises').filter(c => c.id === 'T_PART')).toHaveLength(1);
    });

    it('les traces (S5) : un tampon retiré se lit toujours au registre, sous son dernier nom, marqué retiré', () => {
        const p = poste(Object.assign({}, DEPART, { categoriesObservation: ['cat_moi'] }));
        const fichier = fichierSansLePartant();
        fichier.contenu.categories[0].observation = true;
        const { o } = p.charger();
        expect(o.tamponSuivi('T_PART').retire).toBeUndefined();
        o.confirmerImportTampons(fichier);
        expect(p.charger().o.tamponSuivi('T_PART')).toMatchObject({ id: 'T_PART', nom: 'Geste qui part', categorieId: 'cat_moi', retire: true });
    });

    it('« Exporter mes tampons » ne porte pas un tampon retiré ; la phrase d\'un fourni jamais réglée est la phrase fournie', () => {
        const source = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', '..', 'js', 'travaux-outils.js'), 'utf8');
        expect(source, 'l\'export lit la phrase par le lecteur commun').toMatch(/retroaction: _phraseDuMoment\(a\.id\)/);
        expect(source).toMatch(/if \(elemMasques\.indexOf\(a\.id\) !== -1\) return;\s+var base64 = null;/);
    });
});

/* ------------------------------------------------------------------ T2 */

const ANNOTATION = (...ids) => ({ id: 'ANN1', fichierId: 'F1', pages: { 0: { stickers: ids.map((id, i) => ({ id: 'STK_' + i, autocollantId: id })) } } });
const COPIE = { id: 'F1', etudiantDA: '3000001', productionId: 'P1', blobStatut: 'present' };
const AVEC_COPIE = (...ids) => Object.assign({}, DEPART, {
    couleursCategories: { cat_moi: '#112233' },
    test_fichiersTravaux: [COPIE], test_annotationsTravaux: [ANNOTATION(...ids)]
});

describe('T2 — le figé d\'une copie (fonction de lecture)', () => {
    it('un fourni non repris porte le nom de son fichier ; un fourni repris et un tampon à soi, la donnée de leur dessin', () => {
        const p = poste(Object.assign({}, DEPART, { personnalisationObservations: Object.assign({ 'obs-procede': { nom: 'Outil', imageBase64: IMAGE_B } }, DEPART.personnalisationObservations) }));
        const { o } = p.charger();
        const fige = o.figerTamponsDeLaCopie(ANNOTATION('obs-hoc', 'obs-procede', 'T_PART', 'obs-hoc'), null, '2026-12-17T10:00:00.000Z');
        expect(fige.date).toBe('2026-12-17T10:00:00.000Z');
        expect(Object.keys(fige.tampons).sort()).toEqual(['T_PART', 'obs-hoc', 'obs-procede']);
        expect(fige.tampons['obs-hoc']).toMatchObject({ nom: 'HOC', categorie: 'observations', nomCategorie: 'Analyse', image: 'analyse/hoc.svg', figeLe: '2026-12-17T10:00:00.000Z' });
        expect(fige.tampons['obs-hoc'].phrase.length).toBeGreaterThan(10);
        expect(fige.tampons['obs-procede']).toMatchObject({ nom: 'Outil', image: IMAGE_B });
        expect(fige.tampons.T_PART).toMatchObject({ nom: 'Geste qui part', phrase: 'La phrase du geste qui part.', categorie: 'cat_moi', nomCategorie: 'Mes gestes', image: IMAGE_A });
    });

    it('un jeton (écrit en lettres) et un tampon dont il ne reste rien ne sont pas figés ; sans tampon, pas de figé', () => {
        const { o } = poste(DEPART).charger();
        const annotation = ANNOTATION('T_INCONNU');
        annotation.pages[0].stickers.push({ id: 'STK_J', autocollantId: 'jeton-delai', texteTampon: 'JETON DE DÉLAI' });
        expect(o.figerTamponsDeLaCopie(annotation, null)).toBeNull();
        expect(o.figerTamponsDeLaCopie({ pages: {} }, null)).toBeNull();
        expect(o.figerTamponsDeLaCopie(null, null)).toBeNull();
    });

    it('un tampon fait d\'un emoji garde ses couleurs dans le figé ; les autres figent la couleur de leur catégorie', () => {
        const p = poste(Object.assign({}, DEPART, { couleursCategories: { cat_moi: '#112233' },
            personnalisationObservations: { T_PART: { nom: 'Geste qui part', imageBase64: IMAGE_A, emoji: '*' }, T_RESTE: { nom: 'Geste qui reste', imageBase64: IMAGE_B } } }));
        const { o } = p.charger();
        const fige = o.figerTamponsDeLaCopie(ANNOTATION('T_PART', 'T_RESTE'), null);
        expect(fige.tampons.T_PART.emoji).toBe(true);
        expect(fige.tampons.T_PART.teinte).toBeUndefined();
        expect(fige.tampons.T_RESTE).toMatchObject({ teinte: '#112233' });
        expect(fige.tampons.T_RESTE.emoji).toBeUndefined();
    });
});

describe('T2 — à l\'export du PDF (`marquerExporte`), la copie fige ses tampons ; un seul résolveur', () => {
    /** Après l'export : le nom, le dessin, la phrase, la catégorie et sa couleur changent dans les réglages. */
    function changerLesReglages(stock) {
        stock.set('personnalisationObservations', { T_PART: { nom: 'Nom changé', imageBase64: IMAGE_B }, T_RESTE: { nom: 'Reste changé', imageBase64: IMAGE_A, emoji: '*' } });
        stock.set('retroactionsObservations', { T_PART: 'Phrase changée.', T_RESTE: 'Reste, phrase changée.' });
        stock.set('nomsCategoriesTampons', { cat_moi: 'Catégorie renommée' });
        stock.set('couleursCategories', { cat_moi: '#abcdef' });
    }
    const AVANT = { nom: 'Geste qui part', texte: 'La phrase du geste qui part.', categorie: 'Mes gestes' };
    const APRES = { nom: 'Nom changé', texte: 'Phrase changée.', categorie: 'Catégorie renommée' };

    it('copie exportée : renommer, changer le dessin, la phrase, la catégorie et sa couleur → rien ne bouge sur elle', () => {
        const p = poste(AVEC_COPIE('T_PART'));
        const m = p.charger();
        m.s.marquerExporte('F1');
        const copie = p.stock.get('test_fichiersTravaux')[0];
        expect(copie.blobStatut).toBe('exporte');
        expect(copie.tamponsFiges.date).toBe(copie.dateExport);
        expect(copie.tamponsFiges.tampons.T_PART).toMatchObject({ nom: 'Geste qui part', image: IMAGE_A, phrase: 'La phrase du geste qui part.', teinte: '#112233' });

        changerLesReglages(p.stock);
        const { o, s } = p.charger();   // la page est rechargée
        const fige = s.obtenirTamponsFiges('F1');
        expect(lu(o, 'T_PART', fige), 'synthèse et rétroaction : la version figée').toEqual(AVANT);
        expect(o.getImageAutocollant('T_PART', fige).src, 'écran et PDF : le dessin figé').toBe(IMAGE_A);
        expect(o.teinteDuTampon('T_PART', undefined, fige), 'la couleur de sa catégorie d\'alors').toBe('#112233');
        expect(o.teinteDuTampon('T_PART', '#ff0000', fige), 'la teinte enregistrée à la pose prime, comme avant').toBe('#ff0000');
        expect(o.tamponGardeSesCouleurs('T_PART', fige)).toBe(false);
        // Témoin : sans figé, les mêmes lecteurs suivent les réglages (le banc lit bien deux choses différentes).
        expect(lu(o, 'T_PART')).toEqual(APRES);
        expect(o.getImageAutocollant('T_PART').src).toBe(IMAGE_B);
        expect(o.teinteDuTampon('T_PART')).toBe('#abcdef');
    });

    it('copie non exportée (verrouillée ou non) : pas de figé, tout suit les réglages du moment', () => {
        const p = poste(AVEC_COPIE('T_PART'));
        p.charger();
        changerLesReglages(p.stock);
        const { o, s } = p.charger();
        expect(s.obtenirTamponsFiges('F1')).toBeNull();
        expect(lu(o, 'T_PART', s.obtenirTamponsFiges('F1'))).toEqual(APRES);
        expect(o.getImageAutocollant('T_PART', s.obtenirTamponsFiges('F1')).src).toBe(IMAGE_B);
    });

    it('un tampon supprimé après l\'export reste entier sur la copie exportée', () => {
        const p = poste(AVEC_COPIE('T_PART'));
        const m = p.charger();
        m.s.marquerExporte('F1');
        // Le stock d'avant ce lot, au pire : plus rien de lui dans les réglages.
        p.stock.set('tamponsPersonnalises', [{ id: 'T_RESTE', nom: 'Geste qui reste', categorie: 'cat_moi' }]);
        p.stock.set('personnalisationObservations', {});
        p.stock.set('retroactionsObservations', {});
        p.stock.set('categoriesPerso', null);
        p.stock.set('nomsCategoriesTampons', null);
        const { o, s } = p.charger();
        const fige = s.obtenirTamponsFiges('F1');
        expect(lu(o, 'T_PART', fige)).toEqual(AVANT);
        expect(o.getImageAutocollant('T_PART', fige).src).toBe(IMAGE_A);
        expect(o.getImageAutocollant('T_PART'), 'témoin : sans figé, il n\'a plus de dessin').toBeNull();
    });

    it('ré-export (S4) : le tampon déjà figé garde son figé ; le tampon neuf est figé avec les valeurs du moment', () => {
        const p = poste(AVEC_COPIE('T_PART'));
        p.charger().s.marquerExporte('F1');
        const premier = p.stock.get('test_fichiersTravaux')[0].tamponsFiges.tampons.T_PART;

        // La copie est déverrouillée et retouchée : un tampon neuf y est posé ; les réglages ont changé entre-temps.
        changerLesReglages(p.stock);
        p.stock.set('test_annotationsTravaux', [ANNOTATION('T_PART', 'T_RESTE')]);
        const m = p.charger();
        expect(lu(m.o, 'T_RESTE', m.s.obtenirTamponsFiges('F1')).nom, 'avant le ré-export, le tampon neuf suit les réglages').toBe('Reste changé');
        m.s.marquerExporte('F1');

        const fige = p.stock.get('test_fichiersTravaux')[0].tamponsFiges;
        expect(fige.tampons.T_PART, 'ce que l\'élève a reçu ne change pas').toEqual(premier);
        expect(fige.tampons.T_RESTE).toMatchObject({ nom: 'Reste changé', phrase: 'Reste, phrase changée.', image: IMAGE_A, nomCategorie: 'Catégorie renommée', emoji: true });
        expect(fige.tampons.T_RESTE.figeLe > premier.figeLe || fige.tampons.T_RESTE.figeLe === fige.date).toBe(true);

        // Un tampon retiré de la copie sort du figé au ré-export suivant ; une copie sans tampon n'a plus de figé.
        p.stock.set('test_annotationsTravaux', [ANNOTATION('T_RESTE')]);
        p.charger().s.marquerExporte('F1');
        expect(Object.keys(p.stock.get('test_fichiersTravaux')[0].tamponsFiges.tampons)).toEqual(['T_RESTE']);
        p.stock.set('test_annotationsTravaux', [ANNOTATION()]);
        p.charger().s.marquerExporte('F1');
        expect(p.stock.get('test_fichiersTravaux')[0].tamponsFiges).toBeUndefined();
    });

    it('une copie exportée avant la 1.279 n\'a pas de figé : rien n\'est écrit pour elle au chargement', () => {
        const p = poste(Object.assign(AVEC_COPIE('T_PART'), { test_fichiersTravaux: [Object.assign({}, COPIE, { blobStatut: 'exporte', dateExport: '2026-10-01T12:00:00.000Z' })] }));
        const avant = JSON.stringify(p.stock.get('test_fichiersTravaux'));
        const { s } = p.charger();
        expect(s.obtenirTamponsFiges('F1')).toBeNull();
        expect(JSON.stringify(p.stock.get('test_fichiersTravaux'))).toBe(avant);
    });

    it('le dessin d\'un figé ne se lit que dans une donnée d\'image ou dans le dossier du jeu fourni', () => {
        const { o } = poste(DEPART).charger();
        const fige = (image) => ({ tampons: { X: { nom: 'X', image } } });
        expect(o.getImageAutocollant('X', fige('analyse/hoc.svg')).src).toBe('autocollants/analyse/hoc.svg');
        expect(o.getImageAutocollant('X', fige(IMAGE_A)).src).toBe(IMAGE_A);
        for (const refuse of ['https://exemple.test/x.png', '../index.html', '/etc/x.svg', 'javascript:alert(1)', '']) {
            expect(o.getImageAutocollant('X', fige(refuse)), refuse).toBeNull();
        }
    });
});

// Textes validés par Grégoire le 17 déc. 2026 (T-1 à T-4) : les mots disent ce que le geste fait depuis le lot T.
describe('Lot T (1.279) · les mots des réglages disent « retirer », plus « effacer »', () => {
    const source = require('fs').readFileSync(require('path').resolve(__dirname, '../../js/travaux-outils.js'), 'utf8');
    it('T-1 : le menu d’un tampon à soi dit « Retirer de ma palette »', () => {
        expect(source.match(/label: 'Retirer de ma palette', action: 'travauxOutils\.supprimerTamponRetroObs'/g)).toHaveLength(2);
        expect(source).not.toContain("title: 'Supprimer ce tampon'");
    });
    it('T-2 : le geste dit que le tampon reste sur les copies', () => {
        expect(source).toContain("notifications.info('Un tampon retir\\u00e9 reste sur les productions o\\u00f9 tu l\\u2019as pos\\u00e9.')");
    });
    it('T-3 : la confirmation de Réinitialiser ne dit plus que les tampons sont perdus', () => {
        expect(source).toContain('Tes tampons sortent de ta palette ; ils restent sur les productions o\\u00f9 tu les as pos\\u00e9s.\\n\\nTes cat\\u00e9gories');
        expect(source).not.toContain('Cette action est irr\\u00e9versible. Pense \\u00e0 exporter tes tampons');
    });
    it('T-4 : l’import ne dit plus « remplacés »', () => {
        expect(source).not.toContain('Les tampons actuels seront remplac');
    });
});

// Décision de Grégoire, 17 déc. 2026 (« réglons ça pour tout le monde ») : le retrait d'un tampon à soi voyage d'un
// appareil à l'autre. Il est noté sur la définition (`tamponsPersonnalises`, liste à `id` que le codex fusionne
// élément par élément), plus dans `elementsMasques` (réglage de l'appareil, jamais importé).
describe('Lot T (1.279) · le retrait d’un tampon à soi voyage avec le codex', async () => {
    const { chargerCodex } = await import('./_helpers/charger-codex.js');
    const Codex = chargerCodex().Codex;
    const CLE = 'tamponsPersonnalises';
    const dansLaPalette = { id: 'T_VOYAGE', nom: 'Geste inventé', categorie: 'observations' };
    const retire = Object.assign({}, dansLaPalette, { retire: true, nomCategorie: 'Observations' });
    const apresFusion = (local, externe, choix = {}) => {
        const analyse = Codex._analyserFusion(local, externe);
        const v = Codex._valeurApresFusion(CLE, local[CLE], externe, analyse, choix, {});
        return v === undefined ? local[CLE] : v;
    };

    it('retiré là-bas, encore dans la palette ici : le conflit de CE tampon est montré, jamais tranché en silence', () => {
        const analyse = Codex._analyserFusion({ [CLE]: [dansLaPalette] }, { [CLE]: [retire] });
        expect(analyse.conflits).toEqual([{ cle: CLE, id: 'T_VOYAGE' }]);
    });

    it('tranché pour l’autre appareil : le tampon est retiré ici aussi, sa définition gardée', () => {
        const pris = apresFusion({ [CLE]: [dansLaPalette] }, { [CLE]: [retire] }, { [CLE + '\nT_VOYAGE']: 'externe' });
        expect(pris).toEqual([retire]);
    });

    it('retiré là-bas, inconnu ici : il arrive retiré (pas dans la palette), sans conflit', () => {
        const analyse = Codex._analyserFusion({ [CLE]: [] }, { [CLE]: [retire] });
        expect(analyse.conflits).toEqual([]);
        expect(apresFusion({ [CLE]: [] }, { [CLE]: [retire] })).toEqual([retire]);
    });

    it('un tampon arrivé marqué `retire` reste peint sur les copies ; rien n’est écrit dans le réglage de l’appareil (la palette est jugée au navigateur)', () => {
        const p = poste(Object.assign({}, DEPART, { tamponsPersonnalises: DEPART.tamponsPersonnalises.map(c => c.id === 'T_PART' ? Object.assign({}, c, { retire: true }) : c) }));
        const { o } = p.charger();
        expect(o.getImageAutocollant('T_PART'), 'il reste peint sur les copies').toBeTruthy();
        expect(p.stock.get('elementsMasques') || []).not.toContain('T_PART');
    });
});
