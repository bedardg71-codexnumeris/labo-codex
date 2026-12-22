/**
 * #1163 et #1165 (décisions de Grégoire du 9 déc. 2026, 18 h 19 et 18 h 22) — les bibliothèques gardent leur source.
 *
 * #1163 — « Garder dans ma bibliothèque → » pour une cartouche du trimestre : elle emporte sa grille (et l'échelle
 * des descripteurs de celle-ci) et son échelle ; l'exemplaire nomme la grille et l'échelle DE LA BIBLIOTHÈQUE. À
 * l'arrivée dans un trimestre, la grille et l'échelle se déposent si le trimestre ne les a pas. Rien n'est réécrit
 * dans le trimestre de départ.
 * #1165 — une carte d'alignement gardée ou ramenée nomme son exemplaire (`idOriginal` de son entrée d'index) ; les
 * deux colonnes disent « Aussi dans ta bibliothèque » / « Déjà dans ce trimestre » et n'offrent plus le passage.
 *
 * Modules RÉELS : identite-item, partage-format, bibliotheque-ui, grilles-bibliotheque, echelles-bibliotheque,
 * cartouches-bibliotheque ; planification-donnees, planification-bibliotheque. Doublures : `db` (un magasin en
 * mémoire), `cle`. Noms fictifs.
 *
 *   cd tests && npx vitest run unit/bibliotheques-source-1163-1165.test.js
 *
 * Break-tests (10 déc. 2026, chacun rougit puis l'original est remis) : voir le rapport
 * `plans de travail/RAPPORT-2026-12-10-bibliotheques-source.md`.
 */
import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));

function magasin(init, demo) {
    const store = Object.assign({ 'demo-actif': demo ? 'true' : 'false' }, clone(init || {}));
    const db = {
        getSync: (k, d) => (k in store ? clone(store[k]) : (d !== undefined ? d : null)),
        get: async (k) => (k in store ? clone(store[k]) : null),
        setSync: (k, v) => { store[k] = clone(v); }, keysSync: () => Object.keys(store),
        set: async (k, v) => { store[k] = clone(v); },
        modifier: async (k, f, d) => { const r = await f(k in store ? clone(store[k]) : clone(d)); if (r !== undefined) store[k] = clone(r); return r; }
    };
    return { store, db };
}

function monterCartouches({ store: init = {}, demo = false } = {}) {
    const { store, db } = magasin(init, demo);
    const globaux = {
        db, cle: (k) => 'a2026_' + k,
        genererIdUnique: (() => { let n = 0; return (p) => (p || 'ID_') + 'N' + (++n); })(),
        obtenirIdentiteCCUtilisateur: () => 'Une Enseignante Fictive',
        echapperHtml: (t) => String(t == null ? '' : t), echapperAttribut: (t) => String(t == null ? '' : t)
    };
    let win = null;
    for (const f of ['js/identite-item.js', 'js/partage-format.js', 'js/bibliotheque-ui.js', 'js/grilles-bibliotheque.js',
        'js/echelles-bibliotheque.js', 'js/cartouches-bibliotheque.js']) {
        win = chargerScript(f, Object.assign({}, win || {}, globaux), win);
    }
    // index.html charge identite-item.js avant : ses fonctions sont des globaux nus pour les modules suivants.
    globaux.ajouterAvecGardeIdentite = win.ajouterAvecGardeIdentite;
    win = chargerScript('js/cartouches-bibliotheque.js', Object.assign({}, win, globaux), win);
    return { win, store };
}

const ECHELLE_DESC = { id: 'ECH_DESC', nom: 'Échelle fictive des descripteurs', niveaux: [{ code: 'I' }, { code: 'M' }] };
const ECHELLE_CART = { id: 'ECH_CART', nom: 'Échelle fictive de la cartouche', niveaux: [{ code: 'I' }, { code: 'M' }] };
const GRILLE = { id: 'GRILLE_T', nom: 'Grille fictive', criteres: [
    { id: 'C1', nom: 'Structure', ponderation: 50, descripteurs: { echelleId: 'ECH_DESC', parNiveau: {} } },
    { id: 'C2', nom: 'Langue', ponderation: 50 }
] };
const CARTOUCHE = { id: 'CART_T', nom: 'Cartouche fictive', grilleId: 'GRILLE_T', echelleId: 'ECH_CART',
    criteres: [{ id: 'C1', nom: 'Structure' }], niveaux: [{ code: 'I', nom: 'Insuffisant' }], commentaires: { C1_I: 'Commentaire fictif.' } };
const trimestre = () => ({
    a2026_grillesTemplates: [GRILLE], a2026_echellesTemplates: [ECHELLE_DESC, ECHELLE_CART], a2026_cartouches_GRILLE_T: [CARTOUCHE]
});

describe('#1163 · « Garder → » une cartouche emporte sa grille et ses échelles', () => {
    it('(a) l’exemplaire nomme la grille et l’échelle de la bibliothèque ; la grille emporte l’échelle de ses descripteurs', async () => {
        const { win, store } = monterCartouches({ store: trimestre() });
        const avant = clone(store);
        expect(await win.garderCartoucheMat(CARTOUCHE)).toEqual({ ajoutee: true });
        const ex = store.bibliothequeCartouches.find((c) => c.id === 'CART_T');
        expect(ex).toBeTruthy();
        expect(store.bibliothequeGrilles.map((g) => g.id)).toEqual(['GRILLE_T']);
        expect(ex.grilleId).toBe('GRILLE_T');
        expect(store.bibliothequeEchelles.map((e) => e.id).sort()).toEqual(['ECH_CART', 'ECH_DESC']);
        expect(ex.echelleId).toBe('ECH_CART');
        expect(store.bibliothequeGrilles[0].criteres[0].descripteurs.echelleId).toBe('ECH_DESC');
        // Rien n'est réécrit dans le trimestre.
        for (const k of Object.keys(avant)) expect(store[k], k).toEqual(avant[k]);
    });

    it('(b) une grille ramenée de la bibliothèque (`idOriginal`) : la cartouche nomme l’exemplaire, aucune grille de plus', async () => {
        const s = trimestre();
        s.a2026_grillesTemplates = [Object.assign(clone(GRILLE), { id: 'GRILLE_LOCALE', idOriginal: 'GRILLE_BIB' })];
        s.a2026_cartouches_GRILLE_LOCALE = [Object.assign(clone(CARTOUCHE), { grilleId: 'GRILLE_LOCALE' })];
        s.bibliothequeGrilles = [Object.assign(clone(GRILLE), { id: 'GRILLE_BIB' })];
        s.bibliothequeEchelles = [clone(ECHELLE_CART)];
        const { win, store } = monterCartouches({ store: s });
        await win.garderCartoucheMat(s.a2026_cartouches_GRILLE_LOCALE[0]);
        expect(store.bibliothequeGrilles.map((g) => g.id)).toEqual(['GRILLE_BIB']);
        expect(store.bibliothequeCartouches[0].grilleId).toBe('GRILLE_BIB');
        expect(store.bibliothequeEchelles.map((e) => e.id)).toEqual(['ECH_CART']);
    });

    it('(c) une cartouche déjà liée à un exemplaire : rien n’est écrit', async () => {
        const s = trimestre();
        s.a2026_cartouches_GRILLE_T = [Object.assign(clone(CARTOUCHE), { id: 'CART_LOCALE', idOriginal: 'CART_BIB' })];
        s.bibliothequeCartouches = [Object.assign(clone(CARTOUCHE), { id: 'CART_BIB' })];
        const { win, store } = monterCartouches({ store: s });
        expect(await win.garderCartoucheMat(s.a2026_cartouches_GRILLE_T[0])).toEqual({ ajoutee: false });
        expect(store.bibliothequeCartouches.length).toBe(1);
        expect(store.bibliothequeGrilles).toBeUndefined();
    });

    it('(d) en démonstration : la grille et les échelles gardées sous un id neuf, sans marque de démo, nommées par la production', async () => {
        const s = trimestre();
        s.a2026_grillesTemplates = [Object.assign(clone(GRILLE), { isDemo: true })];
        s.a2026_echellesTemplates = [Object.assign(clone(ECHELLE_DESC), { estDemo: true }), clone(ECHELLE_CART)];
        const { win, store } = monterCartouches({ store: s, demo: true });
        await win.garderCartoucheMat(CARTOUCHE);
        const grille = store.bibliothequeGrilles[0];
        expect(grille.id).not.toBe('GRILLE_T');
        expect([grille.nom, grille.isDemo, grille.inspireDe && grille.inspireDe.sourceId]).toEqual(['Grille fictive', false, 'GRILLE_T']);
        expect(store.bibliothequeCartouches[0].grilleId).toBe(grille.id);
        const echDesc = store.bibliothequeEchelles.find((e) => e.id === grille.criteres[0].descripteurs.echelleId);
        expect([echDesc && echDesc.nom, echDesc && echDesc.estDemo]).toEqual(['Échelle fictive des descripteurs', undefined]);
        expect(store.bibliothequeEchelles.some((e) => e.id === store.bibliothequeCartouches[0].echelleId)).toBe(true);
        // Deux cartouches de la même grille : une seule copie de la grille.
        await win.garderCartoucheMat(Object.assign(clone(CARTOUCHE), { id: 'CART_T2', nom: 'Seconde cartouche fictive' }));
        expect(store.bibliothequeGrilles.length).toBe(1);
        expect(store.bibliothequeCartouches.map((c) => c.grilleId)).toEqual([grille.id, grille.id]);
    });
});

describe('#1163 · à l’arrivée, la grille et l’échelle se déposent', () => {
    const bibliotheque = () => ({
        bibliothequeGrilles: [clone(GRILLE)], bibliothequeEchelles: [clone(ECHELLE_DESC), clone(ECHELLE_CART)]
    });

    it('(e) un trimestre vide reçoit la grille (qui nomme sa source) et l’échelle de ses descripteurs, copiées', async () => {
        const { win, store } = monterCartouches({ store: bibliotheque() });
        const grille = await win.deposerGrilleDeBibliotheque('GRILLE_T');
        expect(grille.id).not.toBe('GRILLE_T');
        expect(grille.idOriginal).toBe('GRILLE_T');
        expect(store.a2026_grillesTemplates.map((g) => g.id)).toEqual([grille.id]);
        const echelle = store.a2026_echellesTemplates.find((e) => e.id === grille.criteres[0].descripteurs.echelleId);
        expect(echelle && echelle.idOriginal).toBe('ECH_DESC');
        expect(store.a2026_grillesTemplates[0].criteres[0].descripteurs.echelleId).toBe(echelle.id);
        // La bibliothèque ne change pas ; la copie ne partage rien avec elle.
        expect(store.bibliothequeGrilles).toEqual([GRILLE]);
        const eCart = await win.deposerEchelleDeBibliotheque('ECH_CART');
        expect(store.a2026_echellesTemplates.find((e) => e.id === eCart).idOriginal).toBe('ECH_CART');
    });

    it('(f) déjà dans ce trimestre (par id ou idOriginal) : rien n’est écrit', async () => {
        const s = bibliotheque();
        s.a2026_grillesTemplates = [Object.assign(clone(GRILLE), { id: 'GRILLE_LOC', idOriginal: 'GRILLE_T' })];
        s.a2026_echellesTemplates = [clone(ECHELLE_CART)];
        const { win, store } = monterCartouches({ store: s });
        const avant = clone(store);
        expect((await win.deposerGrilleDeBibliotheque('GRILLE_T')).id).toBe('GRILLE_LOC');
        expect(await win.deposerEchelleDeBibliotheque('ECH_CART')).toBe('ECH_CART');
        expect(store).toEqual(avant);
    });

    it('(g) absente de la bibliothèque : null pour la grille, l’id d’avant pour l’échelle, rien n’est écrit', async () => {
        const { win, store } = monterCartouches({ store: {} });
        expect(await win.deposerGrilleDeBibliotheque('GRILLE_ABSENTE')).toBeNull();
        expect(await win.deposerEchelleDeBibliotheque('ECH_ABSENTE')).toBe('ECH_ABSENTE');
        expect(store.a2026_grillesTemplates).toBeUndefined();
        expect(store.a2026_echellesTemplates).toBeUndefined();
    });

    it('(k) l’arrivée d’une cartouche : grille déposée, échelle de la cartouche déposée et nommée ; sans exemplaire, rien', async () => {
        const s = bibliotheque(); s.bibliothequeCartouches = [clone(CARTOUCHE)];
        const { win, store } = monterCartouches({ store: s });
        const r = await win.preparerArriveeCartouche('CART_T', 'GRILLE_T', null);
        expect(r.grilleLocale && r.grilleLocale.idOriginal).toBe('GRILLE_T');
        expect(store.a2026_echellesTemplates.find((e) => e.id === r.echelle.echelleId).idOriginal).toBe('ECH_CART');
        const vide = monterCartouches({ store: bibliotheque() });
        expect(await vide.win.preparerArriveeCartouche('CART_ABSENTE', 'GRILLE_T', null)).toEqual({ grilleLocale: null, echelle: {} });
        expect(vide.store.a2026_grillesTemplates).toBeUndefined();
    });
});

// ─── #1165 ────────────────────────────────────────────────────────────────────────────────

function monterAlignements(biblio) {
    const { store, db } = magasin({
        a2026_planification_mindmap: {
            index: { active: 'carte_1', compteurCartes: 1, cartes: [{ id: 'carte_1', nom: 'Carte fictive', dateCreation: '2026-11-01T00:00:00.000Z' }] },
            cartes: { carte_1: { compteur: 0, compteurLiens: 0, noeuds: [], liens: [] } }
        },
        bibliothequeAlignements: biblio || []
    });
    const globaux = {
        db, cle: (k) => 'a2026_' + k, cleSource: (k, t) => t + '_' + k,
        genererIdUnique: (() => { let n = 0; return (p) => (p || 'ID_') + 'N' + (++n); })(),
        obtenirIdentiteCCUtilisateur: () => 'Une Enseignante Fictive',
        echapperHtml: (t) => String(t == null ? '' : t), echapperAttribut: (t) => String(t == null ? '' : t),
        notifications: { succes() {}, info() {}, erreur() {} },
        demanderMetadonneesEnrichies: async () => ({ nom: 'Autrice fictive' })
    };
    let win = chargerScript('js/bibliotheque-ui.js', globaux);
    win = chargerScript('js/planification-donnees.js', Object.assign({}, win, globaux), win);
    win = chargerScript('js/planification-bibliotheque.js', Object.assign({}, win, globaux, { BibliothequeUI: win.BibliothequeUI }), win);
    // La fenêtre n'existe pas dans le banc : on n'en garde que les rangées qu'elle reçoit.
    let recu = null;
    win.BibliothequeUI.creerFenetreDeuxColonnes = (config) => { recu = config; };
    win.BibliothequeUI.fermerModal = () => {};
    const rangees = async () => {
        await win.afficherBibliothequeAlignements();
        return { rangeesTrimestre: recu.trimestre.rangees, rangeesBibliotheque: recu.bibliotheque.rangees };
    };
    return { win, store, rangees, index: () => store.a2026_planification_mindmap.index.cartes };
}

const ITEM = { id: 'ALI_BIB', nom: 'Carte fictive de la bibliothèque', donnees: { compteur: 0, compteurLiens: 0, noeuds: [], liens: [] } };

describe('#1165 · une carte d’alignement nomme son exemplaire', () => {
    it('(h) « Garder → » : la carte nomme l’exemplaire neuf ; « Aussi » et « Déjà », sans passage ; un second geste n’écrit rien', async () => {
        const { win, store, index, rangees } = monterAlignements();
        await win.partagerAlignement('carte_1');
        expect(store.bibliothequeAlignements.length).toBe(1);
        const ex = store.bibliothequeAlignements[0];
        expect(index()[0].idOriginal).toBe(ex.id);
        const d = await rangees();
        expect([d.rangeesTrimestre[0].etat, d.rangeesTrimestre[0].passage]).toEqual(['Aussi dans ta bibliothèque', undefined]);
        expect([d.rangeesBibliotheque[0].etat, d.rangeesBibliotheque[0].passage, d.rangeesBibliotheque[0].dejaPresent]).toEqual(['Déjà dans ce trimestre', undefined, true]);
        await win.partagerAlignement('carte_1');
        expect(store.bibliothequeAlignements.length, 'pas de doublon').toBe(1);
    });

    it('(i) « ← Utiliser » : la carte ramenée nomme son exemplaire ; un second geste n’ajoute pas de carte', async () => {
        const { win, index, rangees } = monterAlignements([clone(ITEM)]);
        win.planificationCarte = { mettreAJourListeCartes() {}, chargerCarte() {} };
        await win.ajouterAlignementDepuisBibliotheque('ALI_BIB');
        expect(index().length).toBe(2);
        expect(index()[1].idOriginal).toBe('ALI_BIB');
        const d = await rangees();
        expect(d.rangeesBibliotheque[0].etat).toBe('Déjà dans ce trimestre');
        expect(d.rangeesTrimestre.map((r) => r.etat || r.passage.label)).toEqual(['Garder dans ma bibliothèque', 'Aussi dans ta bibliothèque']);
        await win.ajouterAlignementDepuisBibliotheque('ALI_BIB');
        expect(index().length, 'pas de doublon').toBe(2);
    });

    it('(j) une carte sans lien (stock d’avant) garde ses passages ; la reprise d’un autre trimestre ne pose pas de lien', async () => {
        const { win, index, rangees } = monterAlignements([clone(ITEM)]);
        const d = await rangees();
        expect(d.rangeesTrimestre[0].passage.label).toBe('Garder dans ma bibliothèque');
        expect(d.rangeesBibliotheque[0].passage.label).toBe('Utiliser dans ce trimestre');
        win.planificationDonnees.importerDepuisBibliotheque({ nom: 'Reprise fictive', donnees: ITEM.donnees });
        expect('idOriginal' in index()[1]).toBe(false);
    });
});
