/**
 * #579 (décisions de Grégoire du 8 déc. 2026 : 11 h 49, « la pratique lit l'échelle elle-même » ; 12 h 01, option
 * « Suivre si rien ne change ») — `echelleLueDeLaPratique` (pratique-registre.js) et ses lecteurs.
 *
 *   · une copie NOUVELLE (`config.echelle.suitSonEchelle`, posé par « Dupliquer ») lit toujours l'échelle qu'elle nomme ;
 *   · une copie figée DÉJÀ PRÉSENTE la lit seulement si les niveaux sont identiques (code, min, max, valeurCalcul) :
 *     aucune note ne change, les repères arrivent ; sinon elle garde sa copie figée — la note d'une évaluation non
 *     verrouillée ne bouge pas sans geste (garde d'ARRÊT de la consigne) ;
 *   · rien n'est écrit dans les données.
 *
 *   cd tests && npx vitest run unit/pratique-lit-son-echelle-579.test.js
 *
 * Break-tests (8 déc. 2026) : `suivre = true` sans condition rend (c) rouge (la note bougerait) ; `return figee` en tête
 * rend (a), (b) et (d) rouges ; le profil qui relit `pratique.config.echelle` rend (d) rouge.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
let store;
function monter() {
    const db = {
        get: async (k) => (k in store ? clone(store[k]) : null),
        getSync: (k, d) => (k in store ? clone(store[k]) : (d !== undefined ? d : null)),
        set: async (k, v) => { store[k] = clone(v); }, setSync: (k, v) => { store[k] = clone(v); }
    };
    const globaux = { db, cle: (k) => 'test_' + k };
    const win = chargerScript('js/pratiques/pratique-configurable.js', globaux);
    chargerScript('js/pratiques/pratique-registre.js', Object.assign({ PratiqueConfigurable: win.PratiqueConfigurable }, globaux), win);
    chargerScript('js/profil-etudiant-calculs.js', Object.assign({
        obtenirDonneesSelonMode: () => [], obtenirPreference: () => null, obtenirSeuil: () => 0.7, echapperHtml: (s) => String(s)
    }, globaux), win);
    return win;
}

const NIVEAUX = [
    { code: 'I', nom: 'Insuffisant', min: 0, max: 59, valeurCalcul: 50 },
    { code: 'D', nom: 'En développement', min: 60, max: 74, valeurCalcul: 67 },
    { code: 'M', nom: 'Maîtrisé', min: 75, max: 100, valeurCalcul: 85 }
];
const ECHELLE = (niveaux) => ({ id: 'ECH_A', nom: 'Mon échelle', niveaux: clone(niveaux || NIVEAUX), seuilSuffisance: 'D', seuilMaitrise: 'M' });
const COPIE = (extra) => ({ id: 'prat_copie', nom: 'Ma pratique (copie)', type: 'standards',
    config: { id: 'prat_copie', nom: 'Ma pratique (copie)', type: 'standards',
        echelle: Object.assign({ type: 'niveaux', echelle_id: 'ECH_A', echelle_nom: 'Mon échelle', niveaux: clone(NIVEAUX) }, extra || {}) } });

beforeEach(() => { store = {}; });

describe('#579 · la pratique lit l’échelle elle-même', () => {
    it('(a) copie figée existante, niveaux identiques : elle suit l’échelle et reçoit ses repères', () => {
        store.test_echellesTemplates = [ECHELLE()];
        store.test_pratiquesConfigurables = [COPIE()];
        const win = monter();
        const lue = win.echelleLueDeLaPratique(store.test_pratiquesConfigurables[0]);
        expect([lue.seuilSuffisance, lue.seuilMaitrise, lue.echelle_nom]).toEqual(['D', 'M', 'Mon échelle']);
        expect(lue.niveaux.map((n) => n.valeurCalcul)).toEqual([50, 67, 85]);
    });

    it('(b) les noms des niveaux seuls diffèrent : elle suit (aucune note n’en dépend)', () => {
        const niveaux = clone(NIVEAUX); niveaux[1].nom = 'Presque';
        store.test_echellesTemplates = [ECHELLE(niveaux)];
        const win = monter();
        expect(win.echelleLueDeLaPratique(COPIE()).niveaux[1].nom).toBe('Presque');
    });

    it('(c) GARDE D’ARRÊT : l’échelle a changé de valeurs depuis la copie → la copie figée reste, la conversion ne bouge pas', () => {
        const niveaux = clone(NIVEAUX); niveaux[1].valeurCalcul = 70;
        store.test_echellesTemplates = [ECHELLE(niveaux)];
        store.test_pratiquesConfigurables = [COPIE()];
        const win = monter();
        const lue = win.echelleLueDeLaPratique(store.test_pratiquesConfigurables[0]);
        expect(lue.niveaux[1].valeurCalcul).toBe(67);
        expect(lue.seuilMaitrise).toBeUndefined();
        expect(win.obtenirTableConversionNiveaux('pratique-prat_copie')).toMatchObject({ I: 0.5, D: 0.67, M: 0.85 });
    });

    it('(d) copie NOUVELLE (`suitSonEchelle`) : elle suit même quand les valeurs ont changé ; le profil lit la même échelle, repères compris', () => {
        const niveaux = clone(NIVEAUX); niveaux[1].valeurCalcul = 70;
        store.test_echellesTemplates = [ECHELLE(niveaux)];
        store.test_pratiquesConfigurables = [COPIE({ suitSonEchelle: true })];
        const win = monter();
        const e = win.obtenirEchelleResolue('pratique-prat_copie');
        expect([e.seuilSuffisance, e.seuilMaitrise, e.niveaux[1].valeurCalcul]).toEqual(['D', 'M', 70]);
    });

    it('(e) sans référence ou référence introuvable : la copie figée, comme hier ; rien n’est écrit', () => {
        store.test_echellesTemplates = [];
        store.test_pratiquesConfigurables = [COPIE()];
        const avant = clone(store);
        const win = monter();
        expect(win.echelleLueDeLaPratique(store.test_pratiquesConfigurables[0]).niveaux.length).toBe(3);
        const sansRef = COPIE(); delete sansRef.config.echelle.echelle_id;
        expect(win.echelleLueDeLaPratique(sansRef)).toEqual(sansRef.config.echelle);
        expect(store).toEqual(avant);
    });

    it('(f) le moteur (`construireConfigComplete`) lit la même échelle que les lecteurs', () => {
        store.test_echellesTemplates = [ECHELLE()];
        const win = monter();
        expect(win.construireConfigComplete(COPIE()).echelle.seuilMaitrise).toBe('M');
    });
});

describe('#579 · la source : « Dupliquer » marque la copie qui suit son échelle', () => {
    it('pratiques.js pose `suitSonEchelle` sur une échelle venue par référence, jamais sur une marque introuvable', async () => {
        const { readFileSync } = await import('node:fs');
        const path = await import('node:path');
        const { RACINE } = await import('./_helpers/bac-suivi.js');
        const src = readFileSync(path.join(RACINE, 'js/pratiques.js'), 'utf8');
        expect(src).toMatch(/copie\.config\.echelle && copie\.config\.echelle\.echelle_id && !copie\.config\.echelle\.introuvable\)\s*\{\s*copie\.config\.echelle\.suitSonEchelle = true;/);
    });
});
