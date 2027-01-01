/**
 * Sentinelle — LES JETONS DE DÉLAI SÉPARÉS DES JETONS DE REPRISE (décision de Grégoire, 4 déc. 2026, 19 h 05 ; lot du
 * 7 déc. 2026, `plans de travail/RAPPORT-2026-12-07-jetons-separes.md`).
 *
 *   1. La reprise déclarée en vue simple n'offre QUE des reprises : aucun jeton de délai.
 *   2. Le bloc plat porte deux nombres (`nombreDelai`, `nombreReprise`) ; 0 vaut 0.
 *   3. LE STOCK : un bloc d'avant (un seul `nombre`) le lit pour les deux, comme avant (`|| 2` compris). Rien n'est réécrit.
 *   4. Une reprise offerte sans compter (`nombreReprise: null`) n'a pas de maximum : jamais refusée faute de jetons, et le
 *      PDF (et le bilan de l'écran) disent le nombre de reprises faites, sans « / N ». Plus jamais « 2 / 1 ».
 *   5. L'assistant écrit le nombre de REPRISES (`nombreReprise`) ; une reprise sans maximum traversée sans geste le reste.
 *
 * Aucune note ne bouge : les jetons ne sont pas lus par le calcul (bancs d'équivalence inchangés).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { chargerAvecInterne } from './_helpers/bac-suivi.js';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const clone = (o) => JSON.parse(JSON.stringify(o));
const DA = '9990001';

/** Le VRAI module des jetons, sur une pratique active et des évaluations données. */
function moteur(pratique, evaluations = []) {
    const store = { test_pratiquesConfigurables: [Object.assign({ id: 'PR', type: 'sommative' }, clone(pratique))], test_evaluationsSauvegardees: clone(evaluations) };
    return chargerScript('js/evaluation-jetons.js', {
        db: { getSync: (k, d) => (k in store ? clone(store[k]) : (d !== undefined ? d : null)), setSync() {}, get: async () => null, set: async () => {} },
        cle: (k) => 'test_' + k, obtenirIdPratiqueActive: () => 'PR', obtenirDonneesSelonMode: (k) => store['test_' + k] || []
    });
}
/** Le VRAI registre, branché sur le VRAI lecteur des jetons déclarés : la famille déduite. */
function famille(pratique) {
    const jetons = moteur({});
    const reg = chargerScript('js/pratiques/pratique-registre.js', { db: { getSync: (k, d) => (d !== undefined ? d : null) }, cle: (k) => k },
        { configJetonsDeclareeDeLaPratique: jetons.configJetonsDeclareeDeLaPratique });
    return reg.familleDeduiteDeLaPratique(pratique);
}
const reprises = (n) => Array.from({ length: n }, (_, i) => ({ id: 'R' + i, etudiantDA: DA, productionId: 'P' + i, repriseDeId: 'O' + i, jetonRepriseApplique: true }));

/* ============================================================== 1. LA VUE SIMPLE */
describe('1 · la reprise déclarée en vue simple n\'offre que des reprises', () => {
    const VSD = chargerScript('js/vue-simple-donnees.js', {}).VueSimpleDonnees;

    it('le bloc : aucun jeton de délai, des reprises sans maximum', () => {
        const bloc = VSD.blocRepriseDeclaree();
        expect(bloc).toMatchObject({ actif: true, nombreDelai: 0, nombreReprise: null });
        expect('nombre' in bloc).toBe(false);
        // BREAK-TEST : rouge si le bloc redonne un nombre unique (le délai de deux jours offert sans être demandé).
        const lu = moteur({ jetons: bloc }).obtenirConfigJetons();
        expect(lu.delai.nombre).toBe(0);
        expect(lu.reprise).toMatchObject({ nombre: Infinity, sansMaximum: true });
    });

    it('le moteur : aucun délai ne s\'applique, les reprises ne manquent jamais', () => {
        const w = moteur({ jetons: VSD.blocRepriseDeclaree() }, reprises(5));
        expect(w.verifierDisponibiliteJeton(DA, 'delai')).toBe(false);
        expect(w.verifierDisponibiliteJeton(DA, 'reprise')).toBe(true);   // 5 reprises faites, et encore
        const types = w.obtenirTousTypesJetons();
        expect(types.find(t => t.id === 'delai').nombreTotal).toBe(0);   // avant : `|| 2` lisait 0 comme 2
    });

    it('la pratique reste hybride par ses reprises, même sans la reprise ciblée (le registre lit `reprise.nombre > 0`)', () => {
        const bloc = Object.assign(VSD.blocRepriseDeclaree(), { cibleeActif: false });
        expect(famille({ type: 'sommative', jetons: bloc })).toMatchObject({ cle: 'standards', hybrideParReprises: true });
        expect(famille({ type: 'sommative', jetons: Object.assign({}, bloc, { actif: false }) }).cle).toBe('sommative');
    });

    it('« Offrir » sur un bloc déjà réglé (ancien ou neuf) le rallume tel quel ; sinon le bloc neuf', () => {
        const ancien = { actif: false, nombre: 3, delaiDuree: 4 };
        expect(VSD.poserReprise({ jetons: ancien }, true).jetons).toEqual(Object.assign({}, ancien, { actif: true }));
        const neuf = { actif: false, nombreDelai: 1, nombreReprise: 2, delaiDuree: 2 };
        expect(VSD.poserReprise({ jetons: neuf }, true).jetons).toEqual(Object.assign({}, neuf, { actif: true }));
        expect(VSD.poserReprise({ jetons: { actif: false } }, true).jetons).toEqual(VSD.blocRepriseDeclaree());
    });
});

/* ============================================================== 2 et 3. LES DEUX NOMBRES, LE STOCK */
describe('2 · 3 · deux nombres, et le stock qui garde son nombre unique', () => {
    const cfg = (jetons) => moteur({ jetons }).obtenirConfigJetons();

    it('le stock : un bloc d\'avant rend EXACTEMENT ce qu\'il rendait (même nombre pour les deux, aucune clé neuve)', () => {
        expect(cfg({ actif: true, nombre: 3, delaiDuree: 4, repriseOriginale: 'archiver', cibleeActif: true })).toEqual({
            actif: true, delai: { nombre: 3, dureeJours: 4 }, reprise: { nombre: 3, maxParProduction: 1, archiverOriginale: true },
            repriseCiblee: { actif: true, plafondNote: null }
        });
        // L'ancienne lecture du zéro est gardée pour le stock : `nombre: 0` valait 2 (rien ne change chez les gens).
        expect(cfg({ actif: true, nombre: 0 })).toMatchObject({ delai: { nombre: 2 }, reprise: { nombre: 2 } });
    });

    it('deux nombres neufs : chacun le sien ; 0 vaut 0', () => {
        expect(cfg({ actif: true, nombreDelai: 0, nombreReprise: 4 })).toMatchObject({ delai: { nombre: 0 }, reprise: { nombre: 4 } });
        expect(cfg({ actif: true, nombreDelai: 3, nombreReprise: 0 })).toMatchObject({ delai: { nombre: 3 }, reprise: { nombre: 0 } });
        expect('sansMaximum' in cfg({ actif: true, nombreDelai: 3, nombreReprise: 0 }).reprise).toBe(false);
    });

    it('un bloc d\'avant qui reçoit un seul nombre neuf : l\'autre garde l\'ancien `nombre`', () => {
        expect(cfg({ actif: true, nombre: 3, nombreReprise: 1 })).toMatchObject({ delai: { nombre: 3 }, reprise: { nombre: 1 } });
    });

    it('une pratique ancienne garde son comportement : 2 délais et 2 reprises, le troisième refusé', () => {
        const delais = [{ id: 'D1', etudiantDA: DA, jetonDelaiApplique: true }, { id: 'D2', etudiantDA: DA, jetonDelaiApplique: true }];
        const w = moteur({ jetons: { actif: true, nombre: 2, delaiDuree: 2 } }, delais.concat(reprises(2)));
        expect(w.verifierDisponibiliteJeton(DA, 'delai')).toBe(false);
        expect(w.verifierDisponibiliteJeton(DA, 'reprise')).toBe(false);
        const w1 = moteur({ jetons: { actif: true, nombre: 2, delaiDuree: 2 } }, reprises(1));
        expect(w1.verifierDisponibiliteJeton(DA, 'reprise')).toBe(true);
        expect(w1.verifierDisponibiliteJeton(DA, 'delai')).toBe(true);
    });

    it('la fiche porte deux champs, l\'ancien champ unique est retiré', () => {
        const html = readFileSync(path.join(racine, 'index.html'), 'utf8');
        expect(html).toMatch(/id="mat-jetons-nombre-delai"/);
        expect(html).toMatch(/id="mat-jetons-nombre-reprise"/);
        expect(html).not.toMatch(/id="mat-jetons-nombre"/);
        // Chaque champ sous son titre : le délai avant « Jetons de reprise », la reprise après.
        const iReprise = html.indexOf('<strong>Jetons de reprise</strong>');
        expect(html.indexOf('id="mat-jetons-nombre-delai"')).toBeLessThan(iReprise);
        expect(html.indexOf('id="mat-jetons-nombre-reprise"')).toBeGreaterThan(iReprise);
    });
});

/* ============================================================== 4. LE PDF ET LE BILAN */
describe('4 · le PDF dit le nombre de reprises faites, sans « sur N », quand on ne compte pas', () => {
    function jetonsDuPdf(declares, evaluations) {
        const win = {};
        chargerAvecInterne('js/synthese-retroaction-data.js', {
            db: { getSync: (k, d) => (d !== undefined ? d : null) }, cle: (k) => k, echapperHtml: (s) => String(s),
            jetonsDeclares: () => declares,
            obtenirDonneesSelonMode: (k) => (k === 'evaluationsSauvegardees' ? evaluations : k === 'productions' ? [{ id: 'P0', titre: 'Dissertation' }, { id: 'P1', titre: 'Analyse' }] : [])
        }, win, ['construireJetons']);
        const donnees = win.__audit['synthese-retroaction-data.js'].construireJetons(DA);
        const rendu = {};
        chargerAvecInterne('js/synthese-retroaction-rendu.js', { echapperHtml: (s) => String(s) }, rendu, ['renderRangeeJetons']);
        return { donnees, html: rendu.__audit['synthese-retroaction-rendu.js'].renderRangeeJetons(donnees) };
    }
    const VSD = chargerScript('js/vue-simple-donnees.js', {}).VueSimpleDonnees;

    it('une reprise sans maximum : « Reprise : 2 », aucun « / », et aucune ligne de délai', () => {
        const declares = moteur({ jetons: VSD.blocRepriseDeclaree() }).jetonsDeclares();
        const { donnees, html } = jetonsDuPdf(declares, reprises(2));
        const reprise = donnees.types.find(t => t.nom === 'Reprise');
        expect(reprise).toMatchObject({ utilises: 2, max: null });
        expect(donnees.types.find(t => t.nom === 'Délai')).toBeUndefined();
        // BREAK-TEST : rouge si le PDF écrit encore « / N » (« 2 / Infinity », ou « 2 / 1 » avant le lot).
        expect(html).toContain('<div>Reprise : 2</div>');
        expect(html).not.toMatch(/Reprise : 2 \//);
        expect(html).not.toContain('Infinity');
    });

    it('un nombre compté garde son « / N » (le texte de toujours)', () => {
        const declares = moteur({ jetons: { actif: true, nombreDelai: 1, nombreReprise: 3, delaiDuree: 2 } }).jetonsDeclares();
        const { html } = jetonsDuPdf(declares, reprises(2));
        expect(html).toContain('<div>Reprise : 2 / 3</div>');
        expect(html).toContain('<div>Délai : 0 / 1</div>');
    });

    it('le bilan de l\'écran (copié dans la rétroaction) : sans maximum, « Jetons utilisés : N », sans « / »', () => {
        const source = readFileSync(path.join(racine, 'js', 'evaluation-retroaction.js'), 'utf8');
        const i = source.indexOf('function _rendreJetonsBilan');
        const corps = source.slice(i, source.indexOf('\n}\n', i) + 3);
        const rendre = (declares) => new Function('jetonsDeclares', 'obtenirDonneesSelonMode', 'echapperHtml', corps + '\nreturn _rendreJetonsBilan;')(
            () => declares, (k) => (k === 'evaluationsSauvegardees' ? reprises(2) : []), (s) => String(s))(DA);
        const sansMax = rendre(moteur({ jetons: VSD.blocRepriseDeclaree() }).jetonsDeclares());
        expect(sansMax).toContain('<h5>Jetons utilisés : 2</h5>');
        expect(sansMax).not.toContain('Infinity');
        expect(rendre(moteur({ jetons: { actif: true, nombre: 3, delaiDuree: 2 } }).jetonsDeclares())).toContain('<h5>Jetons utilisés : 2 / 3</h5>');
    });
});

/* ============================================================== 5. L'ASSISTANT (relu dans le code) */
describe('5 · l\'assistant écrit le nombre de reprises', () => {
    const source = readFileSync(path.join(racine, 'js', 'wizard-pratique-v2.js'), 'utf8');
    it('il écrit `nombreReprise`, plus jamais le `nombre` unique', () => {
        expect(source).toContain('pratique.jetons.nombreReprise = nombre;');
        expect(source).toContain('Object.assign({}, existante.jetons, { nombreReprise: nombre })');
        expect(source).not.toMatch(/pratique\.jetons\.nombre = /);
        expect(source).not.toMatch(/\{ nombre \}\)/);
    });
    // ↻ 1.320 : mêmes mots que la démarche « Construire une note » (`VueSimple.MOTS.reprise`), et plus ceux de la fiche.
    it('son champ porte les mots de la démarche « Construire une note »', () => {
        expect(source).toContain("{ id: 'nombreJetons', label: echapperHtml(J.parEtudiant), help: echapperHtml(J.repriseVide)");
        expect(source).not.toContain('_motDeLaFiche(\'label[for="mat-jetons-nombre-reprise"]\')');
    });
});

/* ============================================================== #721 — LIRE N'ÉCRIT PLUS (tari sans condition) */
describe('#721 · lire le statut des jetons d\'un·e étudiant·e n\'écrit plus `jetonsEtudiants`', () => {
    function monte(jetonsEtudiants) {
        const store = { test_pratiquesConfigurables: [{ id: 'PR', type: 'sommative', jetons: { actif: true, nombre: 2, delaiDuree: 2 } }], test_evaluationsSauvegardees: [] };
        if (jetonsEtudiants !== undefined) store.jetonsEtudiants = clone(jetonsEtudiants);
        const ecrites = [];
        const w = chargerScript('js/evaluation-jetons.js', {
            db: { getSync: (k, d) => (k in store ? clone(store[k]) : (d !== undefined ? d : null)), setSync: (k, v) => { ecrites.push(k); store[k] = v; }, get: async () => null, set: async () => {} },
            cle: (k) => 'test_' + k, obtenirIdPratiqueActive: () => 'PR'
        });
        return { w, store, ecrites };
    }
    it('sans clé : rien n\'est créé (BREAK-TEST : rouge si `initialiserJetonsEtudiant` revient)', () => {
        const m = monte(undefined);
        const statut = m.w.obtenirStatutJetonsEtudiant(DA);
        expect(statut.delai).toMatchObject({ utilises: 0, total: 2, restants: 2 });
        expect(m.ecrites).toEqual([]);
        expect('jetonsEtudiants' in m.store).toBe(false);
    });
    it('le stock (des entrées vides posées avant) reste tel quel', () => {
        const stock = { '9990002': {}, [DA]: {} };
        const m = monte(stock);
        m.w.obtenirStatutJetonsEtudiant('9990003');
        expect(m.store.jetonsEtudiants).toEqual(stock);
        expect(m.ecrites).toEqual([]);
    });
});
