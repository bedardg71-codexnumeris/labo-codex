/**
 * #1211 (décision de Grégoire du 8 déc. 2026, 11 h 51) — une production copiée pendant la démo, puis gardée dans la
 * bibliothèque, emporte une copie de sa grille (et la grille, l'échelle de ses descripteurs, comme #1090). Avant,
 * l'exemplaire nommait une grille du pack (`GRILLE_DEMO_…`), « introuvable » dans les vrais trimestres.
 *
 * Modules RÉELS : partage-format, bibliotheque-ui, grilles-bibliotheque, echelles-bibliotheque,
 * productions-bibliotheque, productions-bibliotheque-ui. Doublures : `db` (un magasin en mémoire), `cle`.
 *
 *   cd tests && npx vitest run unit/production-demo-emporte-sa-grille-1211.test.js
 *
 * Break-test (8 déc. 2026) : `garderProductionDansBibliotheque` qui verse `prod` tel quel (sans
 * `productionAvecSaGrilleDeDemo`) rend (a), (b) et (c) rouges ; retirer le `delete copie.estDemo` rend (b) rouge.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));

function monter({ demo = true, store: init = {} } = {}) {
    const store = Object.assign({ 'demo-actif': demo ? 'true' : 'false' }, clone(init));
    const db = {
        getSync: (k, d) => (k in store ? clone(store[k]) : (d !== undefined ? d : null)),
        get: async (k) => (k in store ? clone(store[k]) : null),
        setSync: (k, v) => { store[k] = clone(v); }, keysSync: () => Object.keys(store),
        set: async (k, v) => { store[k] = clone(v); },
        modifier: async (k, f, d) => { const r = await f(k in store ? clone(store[k]) : clone(d)); if (r !== undefined) store[k] = clone(r); return r; }
    };
    const globaux = {
        db, cle: (k) => 'demo_' + k, getCleProductions: () => 'demo_productions',
        notifications: { succes() {}, info() {}, erreur() {} },
        genererIdUnique: (() => { let n = 0; return (p) => (p || 'ID_') + 'N' + (++n); })(),
        obtenirIdentiteCCUtilisateur: () => 'Une Enseignante Fictive',
        echapperHtml: (t) => String(t == null ? '' : t), echapperAttribut: (t) => String(t == null ? '' : t),
        fermerModalBibliothequeProductions() {}, afficherBibliothequeProductions: async () => {}
    };
    globaux.uiDialogues = { confirmerAction: async () => true };
    // Chaque module lit ceux d'avant par leur nom nu, comme dans index.html : on les lui passe en globaux.
    let win = null;
    for (const f of ['js/identite-item.js', 'js/partage-format.js', 'js/bibliotheque-ui.js', 'js/grilles-bibliotheque.js', 'js/echelles-bibliotheque.js',
        'js/productions-bibliotheque.js', 'js/productions-bibliotheque-ui.js']) {
        win = chargerScript(f, Object.assign({}, win || {}, globaux), win);
    }
    return { win, store };
}

const GRILLE_PACK = { id: 'GRILLE_DEMO_1', nom: 'Grille-4', criteres: [
    { id: 'C1', nom: 'Structure', ponderation: 50, descripteurs: { echelleId: 'ECH_DEMO_1', textes: {} } },
    { id: 'C2', nom: 'Langue', ponderation: 50 }
] };
const ECHELLE_PACK = { id: 'ECH_DEMO_1', nom: 'IDME (démo)', estDemo: true, niveaux: [{ code: 'I' }, { code: 'M' }] };
const PROD = { id: 'PROD_COPIE', titre: 'Artefact 1 (copie)', grilleId: 'GRILLE_DEMO_1', inspireDe: { sourceId: 'PROD_PACK' } };
const enDemo = () => ({ demo_grillesTemplates: [GRILLE_PACK], demo_echellesTemplates: [ECHELLE_PACK], demo_productions: [PROD] });

describe('#1211 · la production gardée en démo emporte sa grille', () => {
    // La fenêtre de la bibliothèque se redessine APRÈS l'écriture, et le banc n'a pas de vrai DOM : son échec
    // part dans le `catch` du geste. Seules les écritures sont mesurées ici.
    beforeEach(() => { vi.spyOn(console, 'error').mockImplementation(() => {}); });
    it('(a) l’exemplaire nomme une grille de la bibliothèque, copie de celle du pack, sous son nom', async () => {
        const { win, store } = monter({ store: enDemo() });
        await win.garderProductionDansBibliotheque('PROD_COPIE');
        const exemplaire = store.bibliothequeProductions.find((p) => p.id === 'PROD_COPIE');
        const grille = (store.bibliothequeGrilles || []).find((g) => g.id === exemplaire.grilleId);
        expect(exemplaire.grilleId).not.toBe('GRILLE_DEMO_1');
        expect(grille).toBeTruthy();
        expect([grille.nom, grille.inspireDe && grille.inspireDe.sourceId, grille.isDemo, grille.estDemo]).toEqual(['Grille-4', 'GRILLE_DEMO_1', false, undefined]);
        expect(grille.criteres.map((c) => c.nom)).toEqual(['Structure', 'Langue']);
        // Rien n'est réécrit dans la démo : la production et la grille du trimestre restent telles quelles.
        expect(store.demo_productions[0].grilleId).toBe('GRILLE_DEMO_1');
        expect(store.demo_grillesTemplates).toEqual([GRILLE_PACK]);
    });

    it('(b) la grille emportée emporte l’échelle de ses descripteurs, sans sa marque de démo', async () => {
        const { win, store } = monter({ store: enDemo() });
        await win.garderProductionDansBibliotheque('PROD_COPIE');
        const grille = store.bibliothequeGrilles[0];
        const echelle = (store.bibliothequeEchelles || []).find((e) => e.id === grille.criteres[0].descripteurs.echelleId);
        expect(echelle).toBeTruthy();
        expect([echelle.nom, echelle.estDemo, echelle.inspireDe && echelle.inspireDe.sourceId]).toEqual(['IDME (démo)', undefined, 'ECH_DEMO_1']);
    });

    it('(c) deux productions sur la même grille, par « Tout garder » : une seule copie de la grille', async () => {
        const s = enDemo(); s.demo_productions = [PROD, Object.assign({}, PROD, { id: 'PROD_COPIE_2', titre: 'Artefact 3 (copie)' })];
        const { win, store } = monter({ store: s });
        await win.ajouterMesProductionsALaBibliotheque();
        expect(store.bibliothequeGrilles.length).toBe(1);
        expect(store.bibliothequeProductions.map((p) => p.grilleId)).toEqual([store.bibliothequeGrilles[0].id, store.bibliothequeGrilles[0].id]);
    });

    it('(d) hors démo, rien ne change : la référence part telle quelle, aucune grille emportée', async () => {
        const s = enDemo();
        const { win, store } = monter({ demo: false, store: s });
        await win.garderProductionDansBibliotheque('PROD_COPIE');
        expect(store.bibliothequeProductions[0].grilleId).toBe('GRILLE_DEMO_1');
        expect(store.bibliothequeGrilles).toBeUndefined();
    });

    it('(e) grille déjà dans la bibliothèque (même id) : rien n’est emporté de plus', async () => {
        const s = enDemo(); s.bibliothequeGrilles = [clone(GRILLE_PACK)];
        const { win, store } = monter({ store: s });
        await win.garderProductionDansBibliotheque('PROD_COPIE');
        expect(store.bibliothequeGrilles.length).toBe(1);
        expect(store.bibliothequeProductions[0].grilleId).toBe('GRILLE_DEMO_1');
    });
});
