/**
 * SENTINELLE — LES TRACES D'APPRENTISSAGE, LOT A DE LA 1.275 (14 déc. 2026)
 *
 * Cadrage : /mnt/project-files/plan-1.275/CADRAGE-profil-categorie-suivie.md (décisions de Grégoire du 14 déc., Q1 à Q5).
 *   A  le compte (fonction pure) : les copies, par production et sur le trimestre ; les inscriptions d'observation et de
 *      conversation ; rien en double, rien d'annulé, rien d'un autre élève ;
 *   B  un tampon supprimé reste compté sous son dernier nom (Q3) : le registre `tamponsRetires`, écrit par l'import ;
 *   C  l'export recherche, format 1.5 (Q4) : une colonne par tampon, la copie non recevable sans ses comptes ;
 *   D  la section du profil : visible dès qu'une catégorie est d'observation, tout texte échappé ;
 *   E  le retrait (Q1, Q5, #1316) : plus d'interrupteur, plus de relevé écrit, « Opérations » pour tous.
 * Tous les noms sont fictifs.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { chargerScript } from './_helpers/charger-script.js';
import { RACINE, monter, storeBase, echapperHtml } from './_helpers/bac-suivi.js';

const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');

/* Trois tampons d'une catégorie d'observation fictive ; un tampon hors observation ; un tampon retiré. */
const TAMPONS = {
    'T_SOURCE': { id: 'T_SOURCE', nom: 'Cite sa source', categorieId: 'cat_obs', categorieNom: 'Mes gestes', critere: 'Rigueur', emoji: '' },
    'T_LIEN': { id: 'T_LIEN', nom: 'Relie deux idées', categorieId: 'cat_obs', categorieNom: 'Mes gestes', critere: 'rigueur', emoji: '' },
    'T_NUANCE': { id: 'T_NUANCE', nom: 'Nuance', categorieId: 'cat_obs', categorieNom: 'Mes gestes', critere: '', emoji: '' },
    'T_VIEUX': { id: 'T_VIEUX', nom: 'Ancien geste', categorieId: 'cat_obs', categorieNom: 'Mes gestes', critere: '', emoji: '', retire: true }
};
const lireTampon = (id) => TAMPONS[id] || null;   // « T_HORS » : un tampon hors observation, jamais compté

const poses = (...ids) => ({ 0: { stickers: ids.map((id, i) => ({ id: 'S' + i, autocollantId: id })) } });

function chargerModule() {
    const win = chargerScript('js/pratiques/inscriptions-cibles.js', {});
    chargerScript('js/traces-apprentissage.js', { echapperHtml }, win);
    return win;
}

const DA = { ZOE: '3000001', YAN: '3000002' };
const FICHIERS = [
    { id: 'F1', etudiantDA: DA.ZOE, productionId: 'P1', statut: 'actif' },
    { id: 'F2', etudiantDA: DA.ZOE, productionId: 'P2', statut: 'actif' },
    { id: 'F2b', etudiantDA: DA.ZOE, productionId: 'P2', statut: 'actif' },   // une reprise de P2 : même production
    { id: 'F3', etudiantDA: DA.ZOE, productionId: 'P1', statut: 'corbeille' },
    { id: 'F4', etudiantDA: DA.YAN, productionId: 'P1', statut: 'actif' },
    { id: 'F5', etudiantDA: DA.ZOE, productionId: '', statut: 'orphelin' }
];
const ANNOTATIONS = [
    { fichierId: 'F1', pages: poses('T_SOURCE', 'T_SOURCE', 'T_HORS', 'T_NUANCE') },
    { fichierId: 'F2', pages: poses('T_LIEN', 'T_VIEUX') },
    { fichierId: 'F2b', pages: poses('T_LIEN') },
    { fichierId: 'F3', pages: poses('T_SOURCE', 'T_SOURCE', 'T_SOURCE') },
    { fichierId: 'F4', pages: poses('T_NUANCE') },
    { fichierId: 'F5', pages: poses('T_NUANCE') }
];
const PRODUCTIONS = [{ id: 'P2', titre: 'Analyse 2' }, { id: 'P1', titre: 'Analyse 1' }];
const inscription = (id, plus) => Object.assign({ id, type: 'inscription', da: DA.ZOE, ensembleId: 'E1', cibleId: 'C1', niveau: null,
    date: '2026-12-01', productionId: null, origine: 'observation', noteBreve: '', criteres: [], tampons: [] }, plus);
const INSCRIPTIONS = [
    inscription('I1', { tampons: [TAMPONS.T_SOURCE, TAMPONS.T_NUANCE] }),
    inscription('I2', { origine: 'conversation', tampons: [TAMPONS.T_SOURCE] }),
    inscription('I3', { origine: 'production', productionId: 'P1', tampons: [TAMPONS.T_SOURCE] }),   // déjà compté sur la copie
    inscription('I4', { tampons: [TAMPONS.T_NUANCE] }),
    { id: 'A4', type: 'annulation', inscriptionId: 'I4', da: DA.ZOE, ensembleId: 'E1', cibleId: 'C1', date: '2026-12-02' },
    inscription('I5', { da: DA.YAN, tampons: [TAMPONS.T_SOURCE] }),
    // Un tampon inconnu de ce poste, d'une catégorie qui n'est pas d'observation : ne compte pas.
    inscription('I6', { tampons: [{ id: 'T_AILLEURS', nom: 'Ailleurs', categorieId: 'cat_autre', categorieNom: 'Autre' }] }),
    // Un tampon inconnu de ce poste, d'une catégorie d'observation : compte sous le nom copié.
    inscription('I7', { origine: 'conversation', tampons: [{ id: 'T_COPIE', nom: 'Nom copié', categorieId: 'cat_obs', categorieNom: 'Mes gestes' }] })
];

describe('A — le compte des traces (fonction pure)', () => {
    const win = chargerModule();
    const T = win.TracesApprentissage;
    const calcul = () => T.calculer({ da: DA.ZOE, fichiers: FICHIERS, annotations: ANNOTATIONS, inscriptions: INSCRIPTIONS,
        inscrits: win.InscriptionsCibles, productions: PRODUCTIONS, lireTampon, categories: ['cat_obs'] });

    it('les copies : chaque pose d\'un tampon suivi compte ; corbeille, copie sans production, autre élève et tampon hors observation, non', () => {
        const t = calcul();
        const par = Object.fromEntries(t.tampons.map(x => [x.id, x]));
        expect(par.T_SOURCE.copies).toBe(2);   // F1 seule : F3 est à la corbeille
        expect(par.T_LIEN.copies).toBe(2);     // F2 et sa reprise F2b
        expect(par.T_NUANCE.copies).toBe(1);   // F1 ; F4 est à Yan, F5 sans production
        expect(par.T_VIEUX).toMatchObject({ copies: 1, retire: true, nom: 'Ancien geste' });
        expect(par.T_HORS).toBeUndefined();
    });

    it('par production : dans l\'ordre des productions, les reprises additionnées', () => {
        const t = calcul();
        expect(t.productions.map(p => [p.productionId, p.titre, p.comptes])).toEqual([
            ['P2', 'Analyse 2', { T_LIEN: 2, T_VIEUX: 1 }],
            ['P1', 'Analyse 1', { T_SOURCE: 2, T_NUANCE: 1 }]
        ]);
    });

    it('les inscriptions : observation et conversation comptent ; production (déjà sur la copie), annulée et autre élève, non', () => {
        const par = Object.fromEntries(calcul().tampons.map(x => [x.id, x]));
        expect(par.T_SOURCE).toMatchObject({ copies: 2, observation: 1, conversation: 1, total: 4 });
        expect(par.T_NUANCE).toMatchObject({ copies: 1, observation: 1, conversation: 0, total: 2 });   // I4 annulée
        expect(par.T_AILLEURS).toBeUndefined();
        expect(par.T_COPIE).toMatchObject({ nom: 'Nom copié', conversation: 1, retire: true });
    });

    it('rangés par critère : le texte sans égard à la casse, « sans critère » à la fin', () => {
        // ↻ 15 déc. 2026 (lot B, 1.277) : `rangerParCritere` est remplacée par `calculer().groupes` (le rangement se fait
        // dans le compte, pour qu'une observation se range sous le critère choisi). Mêmes attentes qu'au lot A.
        const groupes = calcul().groupes;
        expect(groupes.map(g => [g.critere, g.tampons.map(t => t.id)])).toEqual([
            ['Rigueur', ['T_SOURCE', 'T_LIEN']],
            ['', ['T_VIEUX', 'T_COPIE', 'T_NUANCE']]
        ]);
    });

    it('sans tampon suivi, rien : total 0, aucune production', () => {
        const t = T.calculer({ da: DA.ZOE, fichiers: FICHIERS, annotations: ANNOTATIONS, lireTampon: () => null, categories: [] });
        // ↻ 15 déc. 2026 (lot B, 1.277) : le compte rend aussi ses rangements par critère et ses notes écrites, vides ici.
        expect(t).toEqual({ tampons: [], productions: [], total: 0, groupes: [], notes: [], totalNotes: 0, observations: [] });
    });

    it('rien en dur : le module ne nomme aucun tampon ni aucune catégorie fournie', () => {
        const source = lire('js/traces-apprentissage.js');
        for (const nom of ['action', 'comprehension', 'observations', 'action-reperage', 'action-liaison', 'action-ouverture']) {
            expect(source, nom).not.toMatch(new RegExp('[\'"`]' + nom + '[\'"`]'));
        }
    });
});

/* ------------------------------------------------------------------ B */

function fauxDocument() {
    return {
        getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
        body: { insertAdjacentHTML() {}, appendChild() {} },
        createElement: () => ({ setAttribute() {}, appendChild() {}, style: {}, classList: { add() {}, remove() {} } }),
        addEventListener() {}, removeEventListener() {}
    };
}

function monterOutils(stockInitial) {
    const stock = new Map(Object.entries(structuredClone(stockInitial || {})));
    const db = {
        ready: false,
        getSync: (k, d) => (stock.has(k) && stock.get(k) !== null ? JSON.parse(JSON.stringify(stock.get(k))) : d),
        setSync: (k, v) => { stock.set(k, v); },
        removeSync: (k) => { stock.delete(k); }
    };
    class ImageStub { constructor() { this.src = ''; } addEventListener() {} removeEventListener() {} }
    const win = chargerScript('js/import-export.js', {});   // `retirerBalisesProfond`, que l'import de tampons appelle
    win.addEventListener = () => {};
    win.removeEventListener = () => {};
    chargerScript('js/travaux-outils.js', { db, Image: ImageStub, document: fauxDocument(),
        notifications: { succes() {}, erreur() {}, info() {}, avertissement() {} }, alert() {} }, win);
    win.travauxOutils.rechargerTamponsPersonnalises();
    return { o: win.travauxOutils, stock };
}

describe('B — un tampon supprimé reste compté sous son dernier nom (Q3)', () => {
    const DEPART = {
        categoriesPerso: [{ id: 'cat_obs', nom: 'Mes gestes' }],
        nomsCategoriesTampons: { cat_obs: 'Mes gestes' },
        categoriesObservation: ['cat_obs'],
        tamponsPersonnalises: [{ id: 'T_OLD', nom: 'Geste ancien', categorie: 'cat_obs' }, { id: 'T_GARDE', nom: 'Geste gardé', categorie: 'cat_obs' }],
        personnalisationObservations: { T_OLD: { critere: 'Analyse' } }
    };
    const fichierSans = (observation) => ({ contenu: {
        tampons: [{ id: 'T_GARDE', nom: 'Geste gardé', categorie: 'cat_obs' }],
        categories: [{ id: 'cat_obs', nom: 'Mes gestes', observation }],
        symbolesBuiltin: [], symbolesPerso: []
    } });

    it('avant : les deux tampons sont lus au présent ; le registre est vide', () => {
        const { o, stock } = monterOutils(DEPART);
        expect(o.tamponSuivi('T_OLD')).toMatchObject({ nom: 'Geste ancien', critere: 'Analyse' });
        expect(o.tamponSuivi('T_OLD').retire).toBeUndefined();
        expect(stock.has('tamponsRetires')).toBe(false);
    });

    it('un import qui ne le porte plus : il entre au registre sous son dernier nom, avec sa catégorie et son critère', () => {
        const { o, stock } = monterOutils(DEPART);
        o.confirmerImportTampons(fichierSans(true));
        expect(Object.keys(stock.get('tamponsRetires'))).toEqual(['T_OLD']);
        expect(stock.get('tamponsRetires').T_OLD).toMatchObject({ nom: 'Geste ancien', categorie: 'cat_obs', categorieNom: 'Mes gestes', critere: 'Analyse' });
        expect(o.tamponSuivi('T_OLD')).toMatchObject({ id: 'T_OLD', nom: 'Geste ancien', categorieId: 'cat_obs', critere: 'Analyse', retire: true });
        expect(o.tamponSuivi('T_GARDE')).toMatchObject({ nom: 'Geste gardé' });
    });

    it('sa catégorie n\'est plus d\'observation : il ne compte plus (et le registre le garde)', () => {
        const { o, stock } = monterOutils(DEPART);
        o.confirmerImportTampons(fichierSans(false));
        expect(stock.get('tamponsRetires').T_OLD.nom).toBe('Geste ancien');
        expect(o.tamponSuivi('T_OLD')).toBeNull();
    });

    it('un tampon fourni hors observation, ou inconnu, ne compte pas', () => {
        const { o } = monterOutils(DEPART);
        expect(o.tamponSuivi('action-reperage')).toBeNull();   // « Opérations » n'est pas cochée ici
        expect(o.tamponSuivi('T_INCONNU')).toBeNull();
    });

    it('les trois gestes qui retirent un tampon à soi tiennent le registre ; il n\'a qu\'un écrivain', () => {
        const source = lire('js/travaux-outils.js');
        // ↻ 17 déc. 2026 (lot T, 1.279) : le tampon retiré garde sa définition, masquée ; le registre reçoit en plus les
        // tampons déjà retirés avant le geste (pour ne pas les redater). Mêmes trois gestes.
        expect(source.match(/_retenirTamponsRetires\(photoAvant, /g)).toHaveLength(3);
        expect(source.match(/db\.setSync\(CLE_TAMPONS_RETIRES/g)).toHaveLength(1);
        const js = readdirSync(path.join(RACINE, 'js'), { recursive: true }).filter(f => String(f).endsWith('.js'));
        const ecrivains = js.filter(f => /setSync\(\s*['"]tamponsRetires['"]|CLE_TAMPONS_RETIRES/.test(lire(path.join('js', String(f)))));
        expect(ecrivains).toEqual(['travaux-outils.js']);
        expect(lire('docs/DATA-OWNERSHIP.md')).toMatch(/\| `tamponsRetires` \| G \| `travaux-outils\.js` \|/);
    });
});

/* ------------------------------------------------------------------ C */

describe('C — l\'export recherche, format 1.5 : une colonne par tampon (Q4)', () => {
    const DA_E = { ALICE: '2000001', BOREAL: '2000002' };
    const copie = (da, productionId, plus) => Object.assign({ id: 'EV_' + da + '_' + productionId, etudiantDA: da, productionId, coursId: 'GC1',
        echelleId: 'E1', statutRemise: 'evalue', statutIntegrite: 'recevable', noteFinale: 82, niveauFinal: 'M', criteres: [] }, plus || {});

    function storeDuBanc() {
        const store = storeBase();
        store.trimestres = [{ id: 'test', nom: 'Automne banc', session: 'A', annee: 2026, actif: true }];
        store.cours = [{ id: 'GC1', sigle: '601-101', titre: 'Cours banc', groupe: '01', actif: true }];
        store.test_groupeEtudiants = [
            { da: DA_E.ALICE, nom: 'Tremblay-Banc', prenom: 'Alice', groupe: '01', coursId: 'GC1', statut: 'actif' },
            { da: DA_E.BOREAL, nom: 'Gagnon-Banc', prenom: 'Boréal', groupe: '01', coursId: 'GC1', statut: 'actif' }
        ];
        store.test_productions = [{ id: 'P1', titre: 'Analyse 1', type: 'artefact-portfolio' }, { id: 'P2', titre: 'Analyse 2', type: 'artefact-portfolio' }];
        store.test_grillesTemplates = [];
        store.test_echellesTemplates = [];
        store.test_evaluationsSauvegardees = [
            copie(DA_E.ALICE, 'P1', { actionsRLO: { reperage: 9 } }),   // un ancien relevé (Q5) : ni lu, ni exporté
            copie(DA_E.ALICE, 'P2', { statutIntegrite: 'plagiat' }),
            copie(DA_E.BOREAL, 'P1'),
            copie(DA_E.BOREAL, 'P2')   // aucune annotation : observe à false
        ];
        store.test_snapshots = { hebdomadaires: [], interventions: [] };
        return store;
    }
    const ANNOT = {
        ['EV_' + DA_E.ALICE + '_P1']: poses('T_SOURCE', 'T_SOURCE', 'T_HORS'),
        ['EV_' + DA_E.ALICE + '_P2']: poses('T_LIEN'),
        ['EV_' + DA_E.BOREAL + '_P1']: poses('T_VIEUX')
    };

    async function exporter(categories, inscriptions) {
        const blobs = [];
        function Blob(parts) { blobs.push(parts.join('')); }
        const travauxOutils = {
            nomsCategoriesObservation: () => categories,
            tamponsDObservation: () => (categories.length ? [TAMPONS.T_SOURCE, TAMPONS.T_LIEN, TAMPONS.T_NUANCE] : []),
            tamponSuivi: categories.length ? lireTampon : () => null
        };
        const store = storeDuBanc();
        if (inscriptions) store.test_inscriptionsCibles = inscriptions;   // lot B (1.277) : les observations sur un critère
        const banc = monter(store, {
            modules: ['js/indices.js', 'js/pratiques/inscriptions-cibles.js', 'js/traces-apprentissage.js', 'js/trimestres.js'],
            globaux: { Blob, URL: { createObjectURL: () => 'blob:banc', revokeObjectURL() {} }, crypto: globalThis.crypto, TextEncoder, travauxOutils,
                travauxResolution: { trouverFichierPourEvaluation: (e) => (ANNOT[e.id] ? { id: e.id } : null) },
                travauxStockage: { obtenirAnnotationFichier: (id) => (ANNOT[id] ? { fichierId: id, pages: ANNOT[id] } : null) } }
        });
        try {
            const issue = await banc.win.exporterFormatRecherche({ cleSecrete: 'CLE-DE-BANC-0123456789abcdefghij' });
            expect(issue, JSON.stringify(issue)).toMatchObject({ success: true });
            return { texte: blobs[0], fichier: JSON.parse(blobs[0]), table: banc.store.tableCorrespondance_test.correspondances };
        } finally { banc.restaurerHorloge(); }
    }

    it('le format 1.5 : `tracesApprentissage` ajouté, `profilsRLO` retiré, les deux dits dans `meta`', async () => {
        const { fichier } = await exporter([{ id: 'cat_obs', nom: 'Mes gestes' }]);
        expect(fichier.meta.version_format).toBe('1.7');   // ↻ 1.7 = #1074, 1.286 (22 déc. 2026) : evaluations[].diagnostique, ajout additif · ↻ 1.6 = lot B des traces, 1.277 (15 déc. 2026) : hors_copie[].par_critere, ajout additif
        expect(fichier.meta.champs_ajoutes).toContain('tracesApprentissage');
        expect(fichier.meta.champs_retires).toContain('profilsRLO');
        expect(fichier.meta.notes_format.join('\n')).toContain('tracesApprentissage le remplace');
        expect('profilsRLO' in fichier).toBe(false);
    });

    it('le catalogue : les tampons offerts, plus ceux qu\'une copie porte (retiré compris) ; jamais un tampon hors observation', async () => {
        const { fichier } = await exporter([{ id: 'cat_obs', nom: 'Mes gestes' }]);
        const t = fichier.tracesApprentissage;
        expect(t.categories_suivies).toEqual([{ id: 'cat_obs', nom: 'Mes gestes' }]);
        expect(t.tampons.map(x => [x.id, x.nom, x.categorie_id, x.critere, x.retire])).toEqual([
            ['T_SOURCE', 'Cite sa source', 'cat_obs', 'Rigueur', false],
            ['T_LIEN', 'Relie deux idées', 'cat_obs', 'rigueur', false],
            ['T_NUANCE', 'Nuance', 'cat_obs', '', false],
            ['T_VIEUX', 'Ancien geste', 'cat_obs', '', true]
        ]);
    });

    it('une entrée par évaluation, une colonne par tampon (0 compris) ; non recevable : observe sans les comptes ; sans annotation : observe à false', async () => {
        const { fichier, table } = await exporter([{ id: 'cat_obs', nom: 'Mes gestes' }]);
        const par = Object.fromEntries(fichier.tracesApprentissage.copies.map(c => [table[c.id_etudiant] + '/' + c.id_artefact, c]));
        expect(par[DA_E.ALICE + '/P1']).toMatchObject({ observe: true, non_recevable: null, niveau_final: 'M', numero_artefact: 1,
            comptes: { T_SOURCE: 2, T_LIEN: 0, T_NUANCE: 0, T_VIEUX: 0 } });
        expect(par[DA_E.ALICE + '/P2']).toMatchObject({ observe: true, non_recevable: 'plagiat', niveau_final: null, comptes: null });
        expect(par[DA_E.BOREAL + '/P1'].comptes).toEqual({ T_SOURCE: 0, T_LIEN: 0, T_NUANCE: 0, T_VIEUX: 1 });
        expect(par[DA_E.BOREAL + '/P2']).toMatchObject({ observe: false, comptes: null });
    });

    /* ---- B-EX : le format 1.6 (lot B des traces, 1.277, 15 déc. 2026) ---- */
    const obs = (id, plus) => Object.assign({ id, type: 'inscription', da: DA_E.ALICE, ensembleId: 'criteres:GC1', cibleId: 'structure', cibleNom: 'Structure',
        niveau: null, echelleId: null, date: '2026-12-01', horodatage: '2026-12-01T12:00:00.000Z', productionId: null, origine: 'observation', noteBreve: '',
        criteres: [], tampons: [] }, plus);
    const SECRET = 'Hésite, me dit que sa sœur l\'aide.';
    const OBSERVATIONS = [
        obs('O1', { tampons: [TAMPONS.T_SOURCE] }),
        obs('O2', { origine: 'conversation', noteBreve: SECRET }),
        obs('O3', { cibleId: 'rigueur', cibleNom: 'Rigueur', noteBreve: SECRET, tampons: [TAMPONS.T_NUANCE] }),
        obs('O4', { noteBreve: 'Annulée.' }),
        { id: 'X4', type: 'annulation', inscriptionId: 'O4', da: DA_E.ALICE, ensembleId: 'criteres:GC1', cibleId: 'structure', date: '2026-12-02' },
        obs('S1', { ensembleId: 'ENS1', cibleId: 'cib-1', cibleNom: undefined, tampons: [TAMPONS.T_SOURCE] })   // « Par standards » : hors de par_critere
    ];

    it('B-EX · format 1.6 : `hors_copie[].par_critere` porte la clé et le nom du critère, les tampons par origine et le NOMBRE de notes', async () => {
        const { fichier, texte, table } = await exporter([{ id: 'cat_obs', nom: 'Mes gestes' }], OBSERVATIONS);
        expect(fichier.meta.version_format).toBe('1.7');   // ↻ 1.7 = #1074, 1.286 (22 déc. 2026) : evaluations[].diagnostique, ajout additif
        expect(fichier.meta.champs_ajoutes).toContain('tracesApprentissage.hors_copie[].par_critere');
        expect(fichier.meta.notes_format.join('\n')).toContain('Le texte des notes ne part jamais');
        const hors = fichier.tracesApprentissage.hors_copie;
        expect(hors).toHaveLength(1);
        expect(table[hors[0].id_etudiant], 'l\'identifiant anonyme d\'Alice').toBe(DA_E.ALICE);
        // Les comptes du format 1.5 comprennent « Par standards » ET les critères ; par_critere n'en est que le détail.
        expect(hors[0].observation).toEqual({ T_SOURCE: 2, T_NUANCE: 1 });
        expect(hors[0].conversation).toEqual({});
        expect(hors[0].par_critere).toEqual([
            { critere_cle: 'structure', critere_nom: 'Structure', observation: { T_SOURCE: 1 }, conversation: {}, notes_ecrites: { observation: 0, conversation: 1 } },
            { critere_cle: 'rigueur', critere_nom: 'Rigueur', observation: { T_NUANCE: 1 }, conversation: {}, notes_ecrites: { observation: 1, conversation: 0 } }]);
        expect(texte, 'aucun texte libre de l\'enseignant·e ne part').not.toContain('sœur');
        expect(texte).not.toContain('Annulée');
        for (const da of Object.values(DA_E)) expect(texte).not.toContain(da);
    });

    it('B-EX · sans catégorie d\'observation, une note écrite sur un critère part quand même (son nombre) ; le reste reste vide', async () => {
        const { fichier, texte } = await exporter([], OBSERVATIONS);
        const t = fichier.tracesApprentissage;
        expect([t.categories_suivies, t.tampons, t.copies]).toEqual([[], [], []]);
        expect(t.hors_copie).toHaveLength(1);
        expect(t.hors_copie[0].observation).toEqual({});
        expect(t.hors_copie[0].par_critere.map(c => [c.critere_cle, c.observation, c.notes_ecrites])).toEqual([
            ['structure', {}, { observation: 0, conversation: 1 }], ['rigueur', {}, { observation: 1, conversation: 0 }]]);
        expect(texte).not.toContain('sœur');
    });

    it('sans catégorie d\'observation : la section part, vide ; aucun ancien relevé ne part ; aucun DA', async () => {
        const { fichier, texte } = await exporter([]);
        expect(fichier.tracesApprentissage).toEqual({ categories_suivies: [], tampons: [], copies: [], hors_copie: [] });
        expect(texte).not.toContain('reperage');
        for (const da of Object.values(DA_E)) expect(texte).not.toContain(da);
    });
});

/* ------------------------------------------------------------------ D */

describe('D — la section « Traces d\'apprentissage » du profil', () => {
    function monterSection(categories, stockage) {
        const win = chargerModule();
        win.travauxOutils = {
            nomsCategoriesObservation: () => categories,
            tamponSuivi: lireTampon,
            imageDuTampon: () => null
        };
        win.travauxStockage = stockage || { obtenirFichiersGroupeActif: () => FICHIERS, obtenirAnnotations: () => ANNOTATIONS };
        win.obtenirDonneesSelonMode = (k) => (k === 'productions' ? PRODUCTIONS : []);
        return win;
    }

    it('cachée sans catégorie d\'observation ; montrée dès qu\'il y en a une', () => {
        expect(monterSection([]).TracesApprentissage.estActive()).toBe(false);
        expect(monterSection([]).TracesApprentissage.panneau(DA.ZOE)).toBe('');
        expect(monterSection([{ id: 'cat_obs', nom: 'Mes gestes' }]).TracesApprentissage.estActive()).toBe(true);
    });

    it('le panneau : les catégories nommées, le trimestre par critère, les productions, le tampon retiré marqué', () => {
        const html = monterSection([{ id: 'cat_obs', nom: 'Mes gestes' }]).TracesApprentissage.panneau(DA.ZOE);
        expect(html).toContain('Traces d’apprentissage');
        expect(html).toContain('ta catégorie « Mes gestes »');
        expect(html).toContain('Critère : Rigueur');
        expect(html).toContain('Sans critère');
        expect(html).toContain('Analyse 2');
        expect(html).toContain('(supprimé)');
        // En « Par standards », les colonnes d'observation et de conversation n'apparaissent que s'il y a des inscriptions.
        expect(html).not.toContain('En observation');
    });

    it('tout texte de l\'enseignant·e est échappé', () => {
        const piege = '<img src=x onerror=alert(1)>';
        const win = monterSection([{ id: 'cat_obs', nom: piege }]);
        win.travauxOutils.tamponSuivi = (id) => (id === 'T_SOURCE' ? Object.assign({}, TAMPONS.T_SOURCE, { nom: piege, critere: piege }) : null);
        const html = win.TracesApprentissage.panneau(DA.ZOE);
        expect(html).not.toContain('<img src=x');
        expect(html).toContain('&lt;img src=x');
    });

    it('sans aucune trace : une phrase, pas de tableau', () => {
        const html = monterSection([{ id: 'cat_obs', nom: 'Mes gestes' }], { obtenirFichiersGroupeActif: () => [], obtenirAnnotations: () => [] })
            .TracesApprentissage.panneau(DA.ZOE);
        expect(html).toContain('Aucun tampon d’observation pour l’instant');
        expect(html).not.toContain('<table');
    });

    it('la section est inscrite au profil, après « Développement des habiletés », sous sa préférence calculée', () => {
        const affichage = lire('js/profil-etudiant-sections-affichage.js');
        expect(affichage).toMatch(/\{ id: 'traces',\s+libelle: 'Traces d’apprentissage'[^\n]*pref: 'tracesActif'/);
        expect(affichage.indexOf("id: 'traces'")).toBeGreaterThan(affichage.indexOf("id: 'performance'"));
        expect(affichage).toContain('window.TracesApprentissage.estActive()');
    });
});

/* ------------------------------------------------------------------ E */

describe('E — le retrait de « Gestes cognitifs » (Q1, Q5, #1316)', () => {
    const fichiersJs = readdirSync(path.join(RACINE, 'js'), { recursive: true }).filter(f => String(f).endsWith('.js')).map(f => 'js/' + String(f).split(path.sep).join('/'));
    const code = (src) => src.split('\n').filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');

    it('actions-rlo.js est retiré ; plus personne ne lit l\'interrupteur `activerActionsRLO`, et la case est partie', () => {
        expect(existsSync(path.join(RACINE, 'js', 'actions-rlo.js'))).toBe(false);
        const lecteurs = fichiersJs.filter(f => /activerActionsRLO/.test(code(lire(f))));
        expect(lecteurs).toEqual([]);
        const index = lire('index.html');
        expect(index).not.toContain('v2-pref-actions-rlo');
        expect(index).not.toContain('js/actions-rlo.js');
        expect(index).toContain('js/traces-apprentissage.js');
    });

    it('plus aucun relevé `actionsRLO` n\'est écrit ; les anciens restent en place (aucun code ne les efface)', () => {
        for (const f of fichiersJs) expect(code(lire(f)), f).not.toMatch(/\.actionsRLO\s*=/);
        for (const f of fichiersJs) expect(code(lire(f)), f).not.toMatch(/delete\s+[\w.]*\.actionsRLO/);
    });

    it('#1316 : la palette d\'Annoter ne cache plus « Opérations » derrière une préférence', () => {
        const outils = lire('js/travaux-outils.js');
        expect(outils).not.toMatch(/catId === 'action' && !/);
        expect(outils).not.toContain('actionsRloActif');
    });

    it('l\'onglet « Gestes cognitifs » est parti du profil ; un onglet persisté retombe sur « Critères »', () => {
        const diag = lire('js/profil-etudiant-diagnostics.js');
        expect(code(diag)).not.toContain('gestes-cognitifs');
        expect(diag).toContain("let idActif = onglets.find(o => o.id === actifPersiste) ? actifPersiste : 'criteres';");
    });
});
