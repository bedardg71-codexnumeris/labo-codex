/**
 * TROIS GROUPES, UNE MÊME CLASSE (30 déc. 2026, dépistage lot 6, #1425).
 * Consigne : plans de travail/CONSIGNE-2026-12-30-lot-6-trois-groupes-de-demo.md. Modules réels : le pack, l'ensemble, demo-namespace,
 * demo-activation. Le calcul des notes et des constats se juge au navigateur (tests/integration/demo-trois-groupes-2026-12-30.spec.js).
 */
import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
const PACK = chargerScript('js/pack-demo-10.js').PACK_DEMARRAGE;
const TROIS = chargerScript('js/pack-demo-trois-groupes.js').PACK_TROIS_GROUPES;
const ajouts = TROIS.construire();

/** Une démo installée, ouverte ou non, les modules réels branchés dessus. */
async function demo({ ouverte = true, trois = TROIS } = {}) {
    const store = {};
    const db = {
        getSync: (k, d) => (k in store ? clone(store[k]) : (d !== undefined ? d : null)),
        setSync: (k, v) => { store[k] = clone(v); return true; },
        removeSync: (k) => { delete store[k]; },
        keys: async () => Object.keys(store), keysSync: () => Object.keys(store)
    };
    const boutons = { 'bandeau-demo-trois-groupes': { textContent: '' } };
    const avis = [], groupesOuverts = [], scripts = [];
    const document = { getElementById: (id) => boutons[id] || null, body: { classList: { add() {}, remove() {} } }, querySelectorAll: () => [],
        createElement: () => ({}), head: { appendChild: (s) => { scripts.push(s.src); if (trois) win.PACK_TROIS_GROUPES = trois; (trois ? s.onload : s.onerror)(); } } };
    const globaux = { db, document, PACK_DEMARRAGE: PACK, localStorage: { getItem: () => null, setItem: () => {} }, cle: (k) => 'demo_' + k,
        peuplerDropdownGroupeCoursActif: async () => {} };
    const win = chargerScript('js/demo-namespace.js', globaux);
    await win.reinstallerDemoDuPack();
    store.cours = [{ id: 'mon-cours', sigle: '601-ZZZ' }];
    if (ouverte) store['demo-actif'] = 'true';
    const activation = Object.assign(chargerScript('js/demo-activation.js', globaux), {
        COURS_DES_TROIS_GROUPES: win.COURS_DES_TROIS_GROUPES, lesTroisGroupesSontLa: win.lesTroisGroupesSontLa, ajouterLesTroisGroupes: win.ajouterLesTroisGroupes,
        retirerLesTroisGroupes: win.retirerLesTroisGroupes, estEnModeDemo: () => ouverte, notifications: { succes: (m) => avis.push(m) },
        peuplerDropdownGroupeCoursActif: async () => {}, changerGroupeCoursActifV2: async (id) => { groupesOuverts.push(id); } });
    return { store, db, win, activation, boutons, avis, groupesOuverts, scripts };
}

describe('1 · l’ensemble', () => {
    it('trois groupes, trois cours, six élèves chacun ; mêmes noms, DA distincts, aucun nom ni DA de la démo actuelle', () => {
        const noms = (cours) => ajouts.groupeEtudiants.filter((e) => e.coursId === cours).map((e) => `${e.prenom} ${e.nom}`);
        expect(ajouts.listeCours.map((c) => c.titre)).toEqual(Array(3).fill('Lecture et écriture'));
        for (const c of ajouts.listeCours) expect(noms(c.id)).toEqual(['Pinson Rêveur', 'Héron Tranquille', 'Blaireau Généreux', 'Lynx Attentif', 'Dauphin Rieur', 'Cerf Paisible']);
        const actuels = [...PACK.groupeEtudiants, ...PACK.groupeParStandards.groupeEtudiants, ...PACK.serviceOrthopedagogie.groupeEtudiants];
        const das = ajouts.groupeEtudiants.map((e) => e.da);
        expect(new Set([...das, ...actuels.map((e) => String(e.da))]).size).toBe(18 + actuels.length);
        const animaux = new Set(actuels.map((e) => e.prenom));
        expect(ajouts.groupeEtudiants.filter((e) => animaux.has(e.prenom))).toEqual([]);
    });
    it('chaque id commence par « TROIS_ » et ne sert qu’une fois ; les cours sont ceux que la sortie de la démo sait retirer', async () => {
        const ids = Object.entries(ajouts).filter(([nom]) => !['groupeEtudiants', 'presences'].includes(nom)).flatMap(([, l]) => l.map((x) => x.id));
        expect(ids.filter((i) => !i.startsWith('TROIS_'))).toEqual([]);
        expect(new Set(ids).size).toBe(ids.length);
        expect(ajouts.listeCours.map((c) => c.id)).toEqual([...(await demo()).win.COURS_DES_TROIS_GROUPES]);
    });
    it('un seul tableau : les points, les niveaux par critère et par cible viennent des mêmes résultats', () => {
        const [cum, hyb, std] = TROIS.GROUPES;
        TROIS.PORTRAITS.forEach((p, e) => p.resultats.forEach((resultats, i) => {
            const de = (g) => ajouts.evaluationsSauvegardees.find((x) => x.etudiantDA === String(g.da + e + 1) && x.productionId === `TROIS_PROD_${g.cle}_${i + 1}`);
            const inscrits = ajouts.inscriptionsCibles.filter((x) => x.da === String(std.da + e + 1) && x.productionId === `TROIS_PROD_STD_${i + 1}`).map((x) => x.niveau);
            if (!resultats) { expect([de(cum), de(hyb), inscrits]).toEqual([undefined, undefined, []]); return; }
            const niveaux = resultats.map((r) => TROIS.niveauDe(r).code);
            const moyenne = resultats.reduce((a, b) => a + b, 0) / 4;
            expect(Math.abs(de(cum).noteFinale - moyenne)).toBeLessThanOrEqual(0.4 + 1e-9);   // un dixième de point sur 12,5 vaut 0,8 %
            expect(de(hyb).criteres.map((c) => c.niveauSelectionne)).toEqual(niveaux);
            expect(inscrits).toEqual(niveaux);
        }));
    });
    it('huit travaux de même poids, aux mêmes dates ; une échelle à quatre niveaux et deux seuils ; « preuves » seule essentielle', () => {
        const dates = (g) => ajouts.productions.filter((p) => p.coursId === `TROIS_COURS_${g.cle}`).map((p) => [p.dateEcheance, p.ponderation]);
        expect(dates(TROIS.GROUPES[1])).toEqual(dates(TROIS.GROUPES[0]));
        expect(dates(TROIS.GROUPES[2])).toEqual(dates(TROIS.GROUPES[0]));
        expect(dates(TROIS.GROUPES[0])).toHaveLength(8);
        expect(dates(TROIS.GROUPES[0]).reduce((t, d) => t + d[1], 0)).toBe(100);
        expect(ajouts.echellesTemplates).toMatchObject([{ seuilSuffisance: 'D', seuilMaitrise: 'M', niveaux: [{ code: 'I' }, { code: 'D' }, { code: 'M' }, { code: 'E' }] }]);
        expect(ajouts.ensemblesCibles[0].cibles.filter((c) => c.essentielle).map((c) => c.etiquette)).toEqual(['Appuyer par des preuves']);
    });
});

describe('2 · ajouter, retirer', () => {
    it('l’ajout ne touche rien de ce qui était là, et marque tout `isDemo` ; le retrait rend la démo d’avant', async () => {
        const d = await demo();
        const avant = clone(d.store);
        expect(await d.win.ajouterLesTroisGroupes()).toBe(true);
        for (const [cle, valeur] of Object.entries(avant)) {
            if (Array.isArray(valeur)) expect(d.store[cle].slice(0, valeur.length), cle).toEqual(valeur);
            else expect(d.store[cle], cle).toEqual(valeur);
        }
        for (const nom of ['groupesCours', 'horaires', 'groupeEtudiants']) expect(d.store['demo_' + nom].filter((x) => !x.isDemo)).toEqual([]);
        expect(d.store.cours.map((c) => c.id)).toEqual(['mon-cours', ...d.win.COURS_DES_TROIS_GROUPES]);
        expect(await d.win.retirerLesTroisGroupes()).toBe(true);
        expect(d.store).toEqual(avant);
    });
    it('ajouté deux fois, rien ne se double ; retiré deux fois, rien ne se passe', async () => {
        const d = await demo();
        await d.win.ajouterLesTroisGroupes();
        const une = clone(d.store);
        expect(await d.win.ajouterLesTroisGroupes()).toBe(false);
        expect(d.store).toEqual(une);
        await d.win.retirerLesTroisGroupes();
        expect(await d.win.retirerLesTroisGroupes()).toBe(false);
    });
    it('le retrait emporte ce qu’on a fait dans ces groupes, pas le reste ni les productions importées', async () => {
        const d = await demo();
        await d.win.ajouterLesTroisGroupes();
        d.store.demo_interventions = [{ id: 'i1', etudiants: ['9820002'] }, { id: 'i2', etudiants: ['9700001'] }, { id: 'i3', groupeCoursId: 'TROIS_GC_STD' }];
        d.store.demo_evaluationsSauvegardees.push({ id: 'e1', etudiantDA: '9810003', productionId: 'x' });
        d.store.demo_fichiersTravaux = [{ id: 'f1', etudiantDA: '9810003' }];
        d.store.demo_snapshots_TROIS_GC_CUM = { x: 1 }; d.store.seancesCompletes_gc_TROIS_GC_CUM = {}; d.store.demo_snapshots_GC_DEMO = { x: 1 };
        d.store.demo_indicesCP = { 9810003: { actuel: 1 }, DEMO004: { actuel: 2 }, dateCalcul: 'd' };
        await d.win.retirerLesTroisGroupes();
        expect(d.store.demo_interventions.map((i) => i.id)).toEqual(['i2']);
        expect(d.store.demo_evaluationsSauvegardees.some((e) => e.id === 'e1')).toBe(false);
        expect(d.store.demo_fichiersTravaux).toHaveLength(1);
        expect(d.store.demo_indicesCP).toEqual({ DEMO004: { actuel: 2 }, dateCalcul: 'd' });
        expect(Object.keys(d.store).filter((c) => c.includes('TROIS_'))).toEqual([]);
        expect(d.store.demo_snapshots_GC_DEMO).toEqual({ x: 1 });
    });
    it('« Remettre la démo à neuf » : l’ensemble part avec le reste', async () => {
        const d = await demo({ ouverte: false });
        const neuve = clone(d.store);
        await d.win.ajouterLesTroisGroupes();
        expect(d.store.cours).toEqual(neuve.cours);       // la démo fermée : `cours` attend l'entrée
        await d.win.reinstallerDemoDuPack();
        expect(d.store).toEqual(neuve);
    });
    it('démo jamais installée, ou fichier absent : rien', async () => {
        const d = await demo();
        delete d.store.demo_groupesCours;
        expect(await d.win.ajouterLesTroisGroupes()).toBe(false);
        expect(d.store.demo_groupesCours).toBeUndefined();
        const sans = await demo({ trois: null });
        const avant = clone(sans.store);
        expect(await sans.win.ajouterLesTroisGroupes()).toBe(false);
        expect(sans.store).toEqual(avant);
    });
    it('le fichier ne se charge qu’au geste, une fois, avec un jeton', async () => {
        const d = await demo();
        expect(d.scripts).toEqual([]);
        await d.win.ajouterLesTroisGroupes();
        await d.win.retirerLesTroisGroupes();
        await d.win.ajouterLesTroisGroupes();
        expect(d.scripts).toHaveLength(1);
        expect(d.scripts[0]).toMatch(/^js\/pack-demo-trois-groupes\.js\?v=.+/);
    });
});

describe('3 · la démo ouverte', () => {
    it('la sortie retire les trois cours de `cours`, pas un cours à soi du même id', async () => {
        const d = await demo();
        await d.win.ajouterLesTroisGroupes();
        d.activation.retirerItemsDemoDesGlobaux();
        expect(d.store.cours.map((c) => c.id)).toEqual(['mon-cours']);
        d.store.cours = [{ id: 'TROIS_COURS_CUM' }];
        d.activation.retirerItemsDemoDesGlobaux();
        expect(d.store.cours).toEqual([{ id: 'TROIS_COURS_CUM' }]);
    });
    it('le bouton : ajoute et dit D2, puis retire ; le groupe ouvert redevient le premier s’il était des trois', async () => {
        const d = await demo();
        const bouton = d.boutons['bandeau-demo-trois-groupes'];
        d.activation.afficherBandeauDemo(true);
        expect(bouton.textContent).toBe('Ajouter les trois groupes à comparer');
        await d.activation.actionLesTroisGroupes();
        expect(bouton.textContent).toBe('Retirer les trois groupes');
        expect(d.avis).toEqual(['Trois groupes, les mêmes élèves, trois façons de noter.']);
        d.store.groupeCoursActif = { id: 'TROIS_GC_HYB', coursId: 'TROIS_COURS_HYB' };
        await d.activation.actionLesTroisGroupes();
        expect(d.groupesOuverts).toEqual(['GC_DEMO']);
        expect(d.win.lesTroisGroupesSontLa()).toBe(false);
        expect(d.avis).toHaveLength(1);
        await d.activation.actionLesTroisGroupes();
        d.store.groupeCoursActif = { id: 'GC_DEMO_STD', coursId: 'demo-cours-std' };
        await d.activation.actionLesTroisGroupes();
        expect(d.groupesOuverts).toEqual(['GC_DEMO']);
    });
    it('hors de la démo, le geste ne fait rien', async () => {
        const d = await demo({ ouverte: false });
        const avant = clone(d.store);
        await d.activation.actionLesTroisGroupes();
        expect(d.store).toEqual(avant);
    });
});
