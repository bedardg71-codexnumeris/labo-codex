/**
 * SENTINELLE — L'EXPORT ANONYMISÉ POUR LA RECHERCHE, FORMAT 1.4 (lot du 6 déc. 2026, quatre fiches tranchées par Grégoire).
 *
 *   #1249  une copie non recevable part avec son statut et SANS ses niveaux (décision du 8 nov. 2026) ;
 *   #1074  le programme, les services adaptés et les résultats ultérieurs ne partent plus (décision du 15 oct. 2026) ;
 *   #1061  les captures hebdomadaires se lisent là où elles sont écrites, `<trim>_snapshots_<groupe-cours>` ;
 *   #584   les deux repères de l'échelle partent (arbitré le 28 août 2026, option A).
 *
 * Tous les essais font tourner le VRAI `exporterFormatRecherche` et lisent le fichier qu'il fabrique.
 * Break-tests joués le 6 déc. 2026 (chaque fiche annulée seule dans `js/trimestres.js`) : voir le rapport du lot,
 * `plans de travail/RAPPORT-2026-12-06-export-recherche.md`.
 * Tous les noms sont fictifs.
 */
import { describe, it, expect } from 'vitest';
import { monter, storeBase } from './_helpers/bac-suivi.js';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DA = { ALICE: '2000001', BOREAL: '2000002', CHLOE: '2000003', AUTRE_GROUPE: '2000009' };
const SEMEURS = { PROGRAMME: 'PROGRAMME-SEME-300.A0', COURS_ULTERIEUR: 'COURS-ULTERIEUR-SEME-601-102', NOTE_ULTERIEURE: 77.31 };

const critere = (nom, niveau) => ({ critereNom: nom, niveauSelectionne: niveau });
const copie = (da, productionId, niveaux, plus) => Object.assign({
    id: 'EV_' + da + '_' + productionId, etudiantDA: da, productionId, coursId: 'GC1', echelleId: 'E_REPERES',
    statutRemise: 'evalue', statutIntegrite: 'recevable', noteFinale: 82, niveauFinal: 'M',
    criteres: [critere('Structure', niveaux[0]), critere('Rigueur', niveaux[1])]
}, plus || {});

function storeDuBanc() {
    const store = storeBase();
    store.trimestres = [{ id: 'test', nom: 'Automne banc', session: 'A', annee: 2026, actif: true }];
    store.cours = [{ id: 'GC1', sigle: '601-101', titre: 'Cours banc', groupe: '01', actif: true }];
    store.test_groupeEtudiants = [
        { da: DA.ALICE, nom: 'Tremblay-Banc', prenom: 'Alice', groupe: '01', coursId: 'GC1', statut: 'actif', programme: SEMEURS.PROGRAMME, sa: 'Oui' },
        { da: DA.BOREAL, nom: 'Gagnon-Banc', prenom: 'Boréal', groupe: '01', coursId: 'GC1', statut: 'actif', programme: SEMEURS.PROGRAMME, sa: true },
        { da: DA.CHLOE, nom: 'Roy-Banc', prenom: 'Chloé', groupe: '01', coursId: 'GC1', statut: 'actif', programme: '', sa: 'Non' }
    ];
    store.test_productions = [
        { id: 'P1', titre: 'Analyse 1', type: 'artefact-portfolio', coursId: 'GC1' },
        { id: 'P2', titre: 'Analyse 2', type: 'artefact-portfolio', coursId: 'GC1' }
    ];
    store.test_grillesTemplates = [{ id: 'G1', nom: 'Grille banc', criteres: [
        { id: 'C1', nom: 'Structure', ponderation: 50 }, { id: 'C2', nom: 'Rigueur', ponderation: 50 }] }];
    store.test_echellesTemplates = [
        { id: 'E_REPERES', nom: 'Avec repères', seuilSuffisance: 'D', seuilMaitrise: 'M', niveaux: [
            { code: 'I', nom: 'Insuffisant', min: 0, max: 64, valeurCalcul: 50 }, { code: 'D', nom: 'Développement', min: 65, max: 74, valeurCalcul: 70 },
            { code: 'M', nom: 'Maîtrisé', min: 75, max: 84, valeurCalcul: 80 }, { code: 'E', nom: 'Étendu', min: 85, max: 100, valeurCalcul: 92 }] },
        { id: 'E_NUE', nom: 'Sans repères', niveaux: [{ code: 'X', nom: 'Un', min: 0, max: 59, valeurCalcul: 40 }, { code: 'Y', nom: 'Deux', min: 60, max: 100, valeurCalcul: 80 }] },
        // L'échelle de départ restée sans seuils : les écrans de l'enseignant·e la lisent à D et M (prêtés) ; l'export, non.
        { id: 'ECHELLE_IDME_DEPART', nom: 'Échelle de départ', niveaux: [{ code: 'D', nom: 'D', min: 60, max: 74, valeurCalcul: 70 }, { code: 'M', nom: 'M', min: 75, max: 100, valeurCalcul: 85 }] }
    ];
    store.test_evaluationsSauvegardees = [
        copie(DA.ALICE, 'P1', ['M', 'E']),
        copie(DA.ALICE, 'P2', ['E', 'E'], { statutIntegrite: 'plagiat', noteFinale: 93.7, niveauFinal: 'E', actionsRLO: { reperage: 2, liaison: 1, ouverture: 0 } }),
        copie(DA.BOREAL, 'P1', ['E', 'M'], { statutIntegrite: 'ia', noteFinale: 88.8, niveauFinal: 'E' }),
        copie(DA.BOREAL, 'P2', ['D', 'I'], { statutIntegrite: 'soupcon', noteFinale: 61, niveauFinal: 'I' }),
        copie(DA.CHLOE, 'P1', ['I', 'D'], { noteFinale: 58, niveauFinal: 'I', actionsRLO: { reperage: 1, liaison: 0, ouverture: 0 } })
    ];
    // #1074 : les trois sources des résultats ultérieurs que lisait l'export (clé du trimestre, registre).
    store.test_resultatsUlterieurs = { [DA.CHLOE]: [{ cours: SEMEURS.COURS_ULTERIEUR, trimestre: 'H2027', note: SEMEURS.NOTE_ULTERIEURE }] };
    store.registreLongitudinal = { format: 'registre-longitudinal', version: 1, modeles: { grilles: {}, echelles: {} }, eleves: {
        [DA.ALICE]: { da: DA.ALICE, nom: 'Tremblay-Banc', prenom: 'Alice', inscritLe: '2026-09-18', dossiers: [],
            resultatsUlterieurs: [{ cours: SEMEURS.COURS_ULTERIEUR, trimestre: 'H2027', note: SEMEURS.NOTE_ULTERIEURE }] } } };
    // #1061 : les captures LÀ OÙ LES ÉCRIVAINS LES RANGENT (`cleSnapshots`, snapshots.js) ; la clé nue reste vide.
    store.test_snapshots = { hebdomadaires: [], interventions: [] };
    store.test_snapshots_GC1 = { interventions: [], hebdomadaires: [
        { numSemaine: 1, dateSeance: '2026-08-27', etudiants: [{ da: DA.ALICE, A: 100, C: 50, P: 71, pattern: 'stable', rai: 1 }, { da: DA.CHLOE, A: 80, C: 50, P: 58, pattern: 'defi', rai: 2 }] },
        { numSemaine: 2, dateSeance: '2026-09-03', etudiants: [{ da: DA.ALICE, A: 100, C: 100, P: 82, pattern: 'stable', rai: 1 }] }
    ] };
    // Un autre groupe-cours du MÊME cours, dont l'élève n'est pas exporté (le contexte n'est pas « tous groupes ») :
    // sa clé est lue, aucune de ses lignes n'est retenue, sa capture ne part pas.
    store.test_groupesCours = [{ id: 'GC1', coursId: 'GC1', groupeNum: '01', actif: true }, { id: 'GC9', coursId: 'GC1', groupeNum: '02' }];
    store.test_snapshots_GC9 = { interventions: [], hebdomadaires: [
        { numSemaine: 1, dateSeance: '2026-08-28', etudiants: [{ da: DA.AUTRE_GROUPE, A: 40, C: 10, P: 33 }] }] };
    return store;
}

async function exporter(store, preferences) {
    const blobs = [];
    function Blob(parts) { blobs.push(parts.join('')); }
    const donnees = store || storeDuBanc();
    const banc = monter(donnees, {
        modules: ['js/indices.js', 'js/trimestres.js'],
        globaux: Object.assign({ Blob, URL: { createObjectURL: () => 'blob:banc', revokeObjectURL() {} }, crypto: globalThis.crypto, TextEncoder },
            preferences ? { obtenirPreference: (nom) => preferences[nom] } : {})
    });
    try {
        const issue = await banc.win.exporterFormatRecherche({ cleSecrete: 'CLE-DE-BANC-0123456789abcdefghij' });
        expect(issue, JSON.stringify(issue)).toMatchObject({ success: true });
        // #1060 (8 déc. 2026) : un seul fichier part ; la table reste gardée dans l'application.
        expect(blobs.length, 'seul le fichier anonymisé se télécharge').toBe(1);
        const fichier = JSON.parse(blobs[0]);
        const table = donnees.tableCorrespondance_test;
        const versDA = table.correspondances;
        return { issue, texte: blobs[0], fichier, table, da: (id) => versDA[id] };
    } finally {
        banc.restaurerHorloge();
    }
}

/** Tous les noms de clés du fichier, à toute profondeur. */
function toutesLesCles(valeur, vues = new Set()) {
    if (Array.isArray(valeur)) valeur.forEach((v) => toutesLesCles(v, vues));
    else if (valeur && typeof valeur === 'object') Object.keys(valeur).forEach((k) => { vues.add(k); toutesLesCles(valeur[k], vues); });
    return vues;
}

describe('#1249 — une copie non recevable part avec son statut, sans ses niveaux', () => {
    const evaluationDe = (sortie, da, production) => sortie.fichier.observations.evaluations
        .find((e) => sortie.da(e.id_etudiant) === da && e.id_artefact === production);

    it('plagiat et « IA » : le statut part ; ni niveau par critère, ni niveau final, ni note', async () => {
        const sortie = await exporter();
        expect(evaluationDe(sortie, DA.ALICE, 'P2')).toMatchObject({ non_recevable: 'plagiat', criteres: {}, note_finale: null, niveau_final: null });
        expect(evaluationDe(sortie, DA.BOREAL, 'P1')).toMatchObject({ non_recevable: 'ia', criteres: {}, note_finale: null, niveau_final: null });
        // La copie PART : elle n'est pas retirée de la liste.
        expect(sortie.fichier.observations.evaluations).toHaveLength(5);
        // Les notes des deux copies non recevables ne sont nulle part dans le fichier.
        expect(sortie.texte).not.toContain('93.7');
        expect(sortie.texte).not.toContain('88.8');
    });

    it('une copie recevable et une copie « soupçon » gardent tout ; le soupçon ne part pas comme statut', async () => {
        const sortie = await exporter();
        expect(evaluationDe(sortie, DA.ALICE, 'P1')).toMatchObject({ non_recevable: null, criteres: { structure: 'M', rigueur: 'E' }, note_finale: 82, niveau_final: 'M' });
        expect(evaluationDe(sortie, DA.BOREAL, 'P2')).toMatchObject({ non_recevable: null, criteres: { structure: 'D', rigueur: 'I' }, note_finale: 61, niveau_final: 'I' });
        expect(sortie.texte).not.toContain('soupcon');
    });

    it('`performance_par_critere` ne compte plus la copie non recevable', async () => {
        const sortie = await exporter();
        const perf = Object.fromEntries(sortie.fichier.calculs.performance_par_critere.map((p) => [sortie.da(p.id_etudiant), p]));
        // Alice : P1 (M, E) compte ; P2 (plagiat : E, E) ne compte pas.
        expect(perf[DA.ALICE].structure).toMatchObject({ nb_evaluations: 1, nb_M: 1, nb_E: 0 });
        expect(perf[DA.ALICE].rigueur).toMatchObject({ nb_evaluations: 1, nb_E: 1 });
        // Boréal : P1 (« IA » : E, M) ne compte pas ; P2 (soupçon : D, I) compte.
        expect(perf[DA.BOREAL].structure).toMatchObject({ nb_evaluations: 1, nb_D: 1, nb_E: 0, taux_maitrise: 0 });
        expect(perf[DA.BOREAL].rigueur).toMatchObject({ nb_evaluations: 1, nb_I: 1, nb_M: 0 });
    });

    // ↻ Lot A de la 1.275 (14 déc. 2026, format 1.5) : `profilsRLO` est retiré ; `tracesApprentissage` le remplace, avec la
    // même règle pour une copie non recevable (le statut sans le niveau, `observe` sans les comptes). Ses essais :
    // sentinelle-traces-apprentissage-lot-a-1-275.test.js.
    it('`profilsRLO` ne part plus, même avec l\'ancienne préférence rangée ; le retrait est dit', async () => {
        const sortie = await exporter(storeDuBanc(), { activerActionsRLO: true });
        expect('profilsRLO' in sortie.fichier).toBe(false);
        expect(sortie.fichier.meta.champs_retires).toContain('profilsRLO');
        // Les relevés `actionsRLO` restent dans les évaluations rangées (Q5) : rien d'eux ne part.
        expect(sortie.texte).not.toContain('reperage');
    });
});

describe('#1074 — le programme, les services adaptés et les résultats ultérieurs ne partent plus', () => {
    it('aucune des trois clés, à aucune profondeur du fichier', async () => {
        const { fichier } = await exporter();
        const cles = toutesLesCles(fichier);
        for (const interdite of ['programme', 'services_adaptes', 'resultats_ulterieurs', 'sa', 'servicesAdaptes', 'resultatsUlterieurs']) {
            expect(cles.has(interdite), 'clé « ' + interdite + ' »').toBe(false);
        }
    });

    it('aucune des VALEURS semées (programme, cours et note ultérieurs) dans le texte du fichier', async () => {
        const { texte } = await exporter();
        expect(texte).not.toContain(SEMEURS.PROGRAMME);
        expect(texte).not.toContain(SEMEURS.COURS_ULTERIEUR);
        expect(texte).not.toContain(String(SEMEURS.NOTE_ULTERIEURE));
        expect(texte).not.toContain('H2027');
    });

    it('chaque élève sort avec `id_anonyme`, `statut` et un `profil` vide — rien d\'autre', async () => {
        const { fichier } = await exporter();
        expect(fichier.observations.etudiants).toHaveLength(3);
        for (const e of fichier.observations.etudiants) {
            expect(Object.keys(e).sort()).toEqual(['id_anonyme', 'profil', 'statut']);
            expect(e.profil).toEqual({});
        }
    });

    it('le retrait est DIT dans le fichier (`meta.champs_retires`)', async () => {
        const { fichier } = await exporter();
        expect(fichier.meta.champs_retires).toEqual([
            'observations.etudiants[].profil.programme',
            'observations.etudiants[].profil.services_adaptes',
            'observations.etudiants[].resultats_ulterieurs',
            'profilsRLO'   // ↻ format 1.5 (lot A de la 1.275) : les listes de `meta` sont cumulatives depuis 1.3
        ]);
    });

    it('VERROU STRUCTUREL : ni DA, ni nom, ni prénom dans le fichier ; le registre longitudinal n\'y laisse rien', async () => {
        const store = storeDuBanc();
        const { texte } = await exporter(store);
        for (const e of store.test_groupeEtudiants) {
            expect(texte, 'DA ' + e.da).not.toContain(e.da);
            expect(texte, 'nom ' + e.nom).not.toContain(e.nom);
            expect(texte, 'prénom ' + e.prenom).not.toContain(e.prenom);
        }
        expect(texte).not.toMatch(/"\d{7}"\s*:/);
        expect(texte).not.toMatch(/inscritLe|reprise913|registre-longitudinal/);
    });
});

describe('#1061 — les captures hebdomadaires se lisent là où elles sont écrites', () => {
    it('les captures du groupe-cours actif partent, avec leurs indices sous identifiant anonyme', async () => {
        const sortie = await exporter();
        const captures = sortie.fichier.calculs.snapshots_hebdomadaires;
        expect(captures.map((c) => [c.semaine, c.date, c.contexte_capture])).toEqual([[1, '2026-08-27', 'GC1'], [2, '2026-09-03', 'GC1']]);
        const semaine1 = Object.fromEntries(captures[0].indices_par_etudiant.map((l) => [sortie.da(l.id_etudiant), l]));
        expect(semaine1[DA.ALICE]).toMatchObject({ A: 100, C: 50, P: 71, pattern: 'stable', rai: 1 });
        expect(semaine1[DA.CHLOE]).toMatchObject({ A: 80, C: 50, P: 58 });
        expect(sortie.issue.nbSnapshots).toBe(2);
    });

    it('les captures d\'un groupe-cours dont aucun élève n\'est exporté ne partent pas, et son élève ne reçoit aucun code', async () => {
        const sortie = await exporter();
        expect(sortie.fichier.calculs.snapshots_hebdomadaires.some((c) => c.contexte_capture === 'GC9')).toBe(false);
        expect(Object.values(sortie.table.correspondances)).not.toContain(DA.AUTRE_GROUPE);
    });

    // La forme RÉELLE d'`infoCours` en « Cours (tous groupes) » (`trimestre-v2-orchestre.js`) : `id` = le cours,
    // `_modeCours: true`, PAS de `_groupeCoursId`. Le contexte actif est alors le cours lui-même.
    function storeTousGroupes() {
        const store = storeDuBanc();
        store.infoCours = { id: 'COURS1', nom: 'Cours banc', groupe: null, _modeCours: true };
        store.test_groupesCours = [
            { id: 'GCA', coursId: 'COURS1', groupeNum: '01', actif: true },
            { id: 'GCB', coursId: 'COURS1', groupeNum: '02' },
            { id: 'GC9', coursId: 'AUTRE_COURS', groupeNum: '01' }
        ];
        store.test_groupeEtudiants = [
            { da: DA.ALICE, nom: 'Tremblay-Banc', prenom: 'Alice', groupe: '01', coursId: 'COURS1', statut: 'actif' },
            { da: DA.BOREAL, nom: 'Gagnon-Banc', prenom: 'Boréal', groupe: '02', coursId: 'COURS1', statut: 'actif' },
            // Le MÊME DA qu'Alice, inscrit aussi à un autre cours : sa fiche de l'autre cours n'est pas exportée.
            { da: DA.ALICE, nom: 'Tremblay-Banc', prenom: 'Alice', groupe: '01', coursId: 'AUTRE_COURS', statut: 'actif' }
        ];
        store.test_evaluationsSauvegardees = [];
        store.test_productions = [];
        store.test_snapshots_GCA = { interventions: [], hebdomadaires: [{ numSemaine: 1, dateSeance: '2026-08-27', etudiants: [{ da: DA.ALICE, A: 100, C: 50, P: 71 }] }] };
        store.test_snapshots_GCB = { interventions: [], hebdomadaires: [{ numSemaine: 1, dateSeance: '2026-08-28', etudiants: [{ da: DA.BOREAL, A: 90, C: 40, P: 66 }] }] };
        // L'autre cours : une capture d'Alice, DA exporté, P reconnaissable. Seul `gc.coursId === idCours` l'écarte.
        store.test_snapshots_GC9 = { interventions: [], hebdomadaires: [{ numSemaine: 1, dateSeance: '2026-08-29', etudiants: [{ da: DA.ALICE, A: 12, C: 13, P: 14 }] }] };
        return store;
    }

    it('« Cours (tous groupes) », forme réelle : une clé lue par groupe-cours du cours', async () => {
        const sortie = await exporter(storeTousGroupes());
        const captures = sortie.fichier.calculs.snapshots_hebdomadaires;
        expect(captures.map((c) => c.contexte_capture)).toEqual(['GCA', 'GCB']);
        expect(sortie.da(captures[1].indices_par_etudiant[0].id_etudiant)).toBe(DA.BOREAL);
    });

    it('un même DA dans un autre cours : la capture de l\'autre cours ne part pas', async () => {
        const sortie = await exporter(storeTousGroupes());
        const captures = sortie.fichier.calculs.snapshots_hebdomadaires;
        expect(captures.some((c) => c.contexte_capture === 'GC9')).toBe(false);
        expect(captures.flatMap((c) => c.indices_par_etudiant).some((l) => l.P === 14)).toBe(false);
    });

    it('une capture prise sous le COURS et une sous le groupe-cours : les deux partent, `contexte_capture` les distingue', async () => {
        const store = storeTousGroupes();
        store.test_snapshots_COURS1 = { interventions: [], hebdomadaires: [{ numSemaine: 1, dateSeance: '2026-08-27', etudiants: [{ da: DA.ALICE, A: 100, C: 50, P: 70 }, { da: DA.BOREAL, A: 90, C: 40, P: 65 }] }] };
        const captures = (await exporter(store)).fichier.calculs.snapshots_hebdomadaires;
        expect(captures.map((c) => [c.contexte_capture, c.indices_par_etudiant.length])).toEqual([['COURS1', 2], ['GCA', 1], ['GCB', 1]]);
    });

    it('une ligne dont le DA n\'est plus dans la liste ne part pas, dans le contexte actif non plus, et ne reçoit aucun code', async () => {
        const store = storeDuBanc();
        store.test_snapshots_GC1.hebdomadaires[0].etudiants.push({ da: '2000077', A: 31, C: 32, P: 33 });
        store.test_snapshots_GC1.hebdomadaires.push({ numSemaine: 3, dateSeance: '2026-09-10', etudiants: [{ da: '2000077', A: 31, C: 32, P: 33 }] });
        const sortie = await exporter(store);
        const captures = sortie.fichier.calculs.snapshots_hebdomadaires;
        expect(captures.map((c) => c.semaine)).toEqual([1, 2]);
        expect(captures[0].indices_par_etudiant).toHaveLength(2);
        expect(Object.values(sortie.table.correspondances)).not.toContain('2000077');
    });

    it('la ligne d\'un·e élève supprimé·e ne part pas (#1013 tient toujours)', async () => {
        const store = storeDuBanc();
        const blobs = [];
        function Blob(parts) { blobs.push(parts.join('')); }
        const banc = monter(store, { modules: ['js/indices.js', 'js/trimestres.js'],
            globaux: { Blob, URL: { createObjectURL: () => 'blob:banc', revokeObjectURL() {} }, crypto: globalThis.crypto, TextEncoder,
                dasElevesSupprimes: () => new Set([DA.CHLOE]) } });
        try {
            await banc.win.exporterFormatRecherche({ cleSecrete: 'CLE-DE-BANC-0123456789abcdefghij' });
        } finally { banc.restaurerHorloge(); }
        const fichier = JSON.parse(blobs[0]);
        expect(fichier.calculs.snapshots_hebdomadaires[0].indices_par_etudiant).toHaveLength(1);
    });

    it('une clé de captures absente ou illisible : une liste vide, sans planter', async () => {
        const store = storeDuBanc();
        delete store.test_snapshots_GC1;
        expect((await exporter(store)).fichier.calculs.snapshots_hebdomadaires).toEqual([]);
        store.test_snapshots_GC1 = { hebdomadaires: 'illisible' };
        expect((await exporter(store)).fichier.calculs.snapshots_hebdomadaires).toEqual([]);
    });
});

describe('#584 — les deux repères partent avec chaque échelle', () => {
    it('une échelle qui porte ses repères : le code du niveau, sous les deux noms', async () => {
        const { fichier } = await exporter();
        const parId = Object.fromEntries(fichier.contexte.echelles.map((e) => [e.id, e]));
        expect(parId.E_REPERES).toMatchObject({ seuil_minimal_reussite: 'D', seuil_maitrise: 'M' });
    });

    it('un repère non posé sort `null` — et l\'échelle de départ sans seuils ne reçoit pas de seuils prêtés', async () => {
        const { fichier } = await exporter();
        const parId = Object.fromEntries(fichier.contexte.echelles.map((e) => [e.id, e]));
        expect(parId.E_NUE).toMatchObject({ seuil_minimal_reussite: null, seuil_maitrise: null });
        expect(parId.ECHELLE_IDME_DEPART).toMatchObject({ seuil_minimal_reussite: null, seuil_maitrise: null });
        for (const e of fichier.contexte.echelles) expect(Object.keys(e)).toEqual(expect.arrayContaining(['seuil_minimal_reussite', 'seuil_maitrise']));
    });

    it('rien n\'est retiré de ce que l\'échelle portait déjà', async () => {
        const { fichier } = await exporter();
        const e = fichier.contexte.echelles.find((x) => x.id === 'E_REPERES');
        expect(e).toMatchObject({ id: 'E_REPERES', nom: 'Avec repères' });
        expect(e.niveaux[1]).toEqual({ code: 'D', nom: 'Développement', min: 65, max: 74, valeur_calcul: 70, niveau_solo: null });
    });
});

describe('#1074 (1.7) — l\'export marque les travaux diagnostiques, sans rien retirer', () => {
    const evaluationDe17 = (sortie, da, production) => sortie.fichier.observations.evaluations
        .find((e) => sortie.da(e.id_etudiant) === da && e.id_artefact === production);

    function storeAvecDiagnostique() {
        const store = storeDuBanc();
        store.test_productions.push({ id: 'P_DIAG', titre: 'Portrait de départ', type: 'artefact-portfolio', coursId: 'GC1', diagnostique: true });
        store.test_evaluationsSauvegardees.push(
            copie(DA.CHLOE, 'P_DIAG', ['D', 'D'], { noteFinale: 70, niveauFinal: 'D' }),
            copie(DA.CHLOE, 'P_DISPARUE', ['M', 'M'], { noteFinale: 80, niveauFinal: 'M' }));
        return store;
    }

    it('true sur un travail diagnostique, false sur une production ordinaire, null quand la production n\'existe plus', async () => {
        const sortie = await exporter(storeAvecDiagnostique());
        expect(evaluationDe17(sortie, DA.CHLOE, 'P_DIAG').diagnostique).toBe(true);
        expect(evaluationDe17(sortie, DA.CHLOE, 'P1').diagnostique).toBe(false);
        expect(evaluationDe17(sortie, DA.ALICE, 'P2').diagnostique).toBe(false);   // non recevable : le champ est indépendant
        expect(evaluationDe17(sortie, DA.CHLOE, 'P_DISPARUE').diagnostique).toBeNull();
    });

    it('l\'évaluation diagnostique part entière : ses niveaux et sa note restent', async () => {
        const sortie = await exporter(storeAvecDiagnostique());
        expect(evaluationDe17(sortie, DA.CHLOE, 'P_DIAG')).toMatchObject({ non_recevable: null, criteres: { structure: 'D', rigueur: 'D' }, note_finale: 70, niveau_final: 'D' });
    });

    it('chaque évaluation porte le champ, et il ne vaut jamais autre chose que true, false ou null', async () => {
        const sortie = await exporter(storeAvecDiagnostique());
        for (const e of sortie.fichier.observations.evaluations) {
            expect(Object.prototype.hasOwnProperty.call(e, 'diagnostique')).toBe(true);
            expect([true, false, null]).toContain(e.diagnostique);
        }
    });

    it('le fichier le dit : `champs_ajoutes` et `notes_format` nomment le champ ; rien d\'autre ne change', async () => {
        const avec = await exporter(storeAvecDiagnostique());
        expect(avec.fichier.meta.version_format).toBe('1.7');
        expect(avec.fichier.meta.champs_ajoutes).toContain('observations.evaluations[].diagnostique');
        expect(avec.fichier.meta.notes_format.join('\n')).toContain('observations.evaluations[].diagnostique (1.7)');
        // Rien d'autre : hors `diagnostique`, une évaluation porte les clés d'avant.
        const cles = Object.keys(evaluationDe17(avec, DA.ALICE, 'P1')).filter((k) => k !== 'diagnostique');
        expect(cles).toEqual(['id_etudiant', 'id_artefact', 'date_echeance', 'statut_remise', 'echelle_id', 'non_recevable', 'criteres', 'note_finale', 'niveau_final', 'reprise_de', 'jeton_delai', 'jeton_reprise']);
    });

    it('la règle est lue chez `ProductionDiagnostique`, pas recopiée', () => {
        const source = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'js', 'trimestres.js'), 'utf8');
        const i = source.indexOf('function evaluationDiagnostique(');
        const corps = source.slice(i, source.indexOf('\n    }\n', i));
        expect(corps).toContain('window.ProductionDiagnostique.estDiagnostique(production)');
        expect(corps).not.toMatch(/\.diagnostique\b/);
    });
});

describe('le format : 1.4, et un lecteur du format 1.3 ne casse pas', () => {
    it('`version_format` vaut 1.6 (↻ lot A de la 1.275 : 1.5 ; lot B, 1.277 : 1.6) et le fichier nomme encore ce que 1.4 ajoute', async () => {
        const { fichier } = await exporter();
        expect(fichier.meta.version_format).toBe('1.7');   // ↻ 1.7 = #1074, 1.286 (22 déc. 2026) : evaluations[].diagnostique, ajout additif · ↻ 1.6 = lot B des traces, 1.277 (15 déc. 2026) : hors_copie[].par_critere, ajout additif
        expect(fichier.meta.champs_ajoutes).toEqual(expect.arrayContaining([
            'contexte.echelles[].seuil_minimal_reussite', 'contexte.echelles[].seuil_maitrise',
            'observations.evaluations[].non_recevable', 'calculs.snapshots_hebdomadaires[].contexte_capture']));
    });

    it('`meta.notes_format` dit ce qui change de valeur sans changer de nom', async () => {
        const { fichier } = await exporter();
        const notes = fichier.meta.notes_format.join('\n');
        for (const mot of ['non recevable', 'performance_par_critere', 'resultats_ulterieurs est absent', 'ENREGISTRÉS', 'snapshots_hebdomadaires était vide',
            '« Recalculer les captures »', 'avant d\'exporter', 'sans ses gestes d\'annotation']) {
            expect(notes, mot).toContain(mot);
        }
    });

    /** Ce que lisait un lecteur 1.3, champ par champ ; `garde` : il tolère, ou non, l'absence de `resultats_ulterieurs`. */
    const lecteur13 = (fichier, garde) => () => {
        const sortie = [];
        sortie.push(fichier.meta.version_format, fichier.meta.trimestre.id, fichier.meta.anonymisation.methode);
        sortie.push(fichier.contexte.cours.code, fichier.contexte.grille_evaluation.criteres.length, fichier.contexte.calendrier.date_debut);
        fichier.contexte.echelles.forEach((e) => e.niveaux.forEach((n) => sortie.push(n.code, n.min, n.max, n.valeur_calcul, n.niveau_solo)));
        fichier.contexte.artefacts.forEach((a) => sortie.push(a.id, a.semaine));
        fichier.observations.etudiants.forEach((e) => {
            sortie.push(e.id_anonyme, e.statut, e.profil.programme, e.profil.services_adaptes);
            (garde ? (e.resultats_ulterieurs || []) : e.resultats_ulterieurs).forEach((r) => sortie.push(r.cours, r.trimestre, r.note));
        });
        fichier.observations.presences.forEach((p) => sortie.push(p.id_etudiant, p.statut));
        fichier.observations.evaluations.forEach((e) => {
            sortie.push(e.id_etudiant, e.echelle_id, e.note_finale, e.niveau_final, e.reprise_de);
            Object.keys(e.criteres).forEach((c) => sortie.push(e.criteres[c]));
        });
        fichier.calculs.snapshots_hebdomadaires.forEach((s) => s.indices_par_etudiant.forEach((l) => sortie.push(s.semaine, s.date, l.A, l.C, l.P)));
        fichier.calculs.indices_finaux.forEach((l) => sortie.push(l.A_final, l.C_final, l.P_final, l.note_constructible));
        fichier.calculs.performance_par_critere.forEach((p) => Object.keys(p).forEach((c) => sortie.push(p[c] && p[c].nb_PS)));
        // `profilsRLO` n'a jamais été garanti (absent sans l'option « Observation des actions ») : un lecteur 1.3 le gardait.
        (fichier.profilsRLO || []).forEach((p) => sortie.push(p.niveau_final, p.observe));
        return sortie;
    };

    it('un lecteur écrit pour 1.3 parcourt le fichier 1.4 sans exception, `profil.programme` compris', async () => {
        const { fichier } = await exporter(storeDuBanc(), { activerActionsRLO: true });
        expect(lecteur13(fichier, true)).not.toThrow();
        // Les blocs que 1.3 portait sont toujours là, sous les mêmes noms.
        expect(Object.keys(fichier)).toEqual(expect.arrayContaining(['meta', 'contexte', 'observations', 'calculs']));
        expect(Object.keys(fichier.calculs)).toEqual(expect.arrayContaining(['description', 'formules', 'snapshots_hebdomadaires', 'unites', 'indices_finaux', 'performance_par_critere']));
    });

    it('LE SEUL POINT NON COMPATIBLE, dit : un lecteur 1.3 qui parcourt `resultats_ulterieurs` SANS garde casse', async () => {
        // Assumé et écrit (commentaire de version, `meta.champs_retires`, `meta.notes_format`, rapport du lot) : une liste
        // vide se lirait « aucun résultat ». Si Grégoire préfère la liste vide, cet essai s'inverse avec le code.
        const { fichier } = await exporter(storeDuBanc(), { activerActionsRLO: true });
        expect(lecteur13(fichier, false)).toThrow(TypeError);
        expect(fichier.meta.champs_retires).toContain('observations.etudiants[].resultats_ulterieurs');
    });
});

describe('#1060 — la table de correspondance ne part plus avec l\'export (décision de Grégoire, 8 déc. 2026)', () => {
    function bancTable(store, reponse) {
        const blobs = [];
        const dialogues = { confirmations: [], informations: [] };
        function Blob(parts) { blobs.push(parts.join('')); }
        const banc = monter(store, {
            modules: ['js/indices.js', 'js/trimestres.js'],
            globaux: { Blob, URL: { createObjectURL: () => 'blob:banc', revokeObjectURL() {} }, crypto: globalThis.crypto, TextEncoder,
                uiDialogues: {
                    confirmerAction: async (o) => { dialogues.confirmations.push(o); return reponse; },
                    informer: async (o) => { dialogues.informations.push(o); }
                } }
        });
        return { banc, blobs, dialogues };
    }

    it('l\'export ne télécharge qu\'un fichier, sans DA ; la table est gardée sous `tableCorrespondance_<trimestre>`', async () => {
        const store = storeDuBanc();
        const { banc, blobs } = bancTable(store, true);
        try {
            await banc.win.exporterFormatRecherche({ cleSecrete: 'CLE-DE-BANC-0123456789abcdefghij' });
            banc.avancer && banc.avancer(1000);
        } finally { banc.restaurerHorloge(); }
        expect(blobs).toHaveLength(1);
        expect(blobs[0]).not.toContain(DA.ALICE);
        expect(Object.values(store.tableCorrespondance_test.correspondances)).toContain(DA.ALICE);
    });

    it('« Télécharger la table de correspondance » : rien ne part sans confirmation après la mise en garde', async () => {
        const store = storeDuBanc();
        const { banc, blobs, dialogues } = bancTable(store, false);
        try {
            await banc.win.exporterFormatRecherche({ cleSecrete: 'CLE-DE-BANC-0123456789abcdefghij' });
            expect(await banc.win.telechargerTableCorrespondance()).toBe(false);
        } finally { banc.restaurerHorloge(); }
        expect(blobs).toHaveLength(1);
        expect(dialogues.confirmations).toHaveLength(1);
        expect(dialogues.confirmations[0].message).toContain('ne l\'envoie jamais avec l\'export');
    });

    it('confirmée, elle part seule, telle que gardée ; rien n\'est écrit', async () => {
        const store = storeDuBanc();
        const { banc, blobs } = bancTable(store, true);
        try {
            await banc.win.exporterFormatRecherche({ cleSecrete: 'CLE-DE-BANC-0123456789abcdefghij' });
            const avant = JSON.stringify(store);
            expect(await banc.win.telechargerTableCorrespondance()).toBe(true);
            expect(JSON.stringify(store)).toBe(avant);
        } finally { banc.restaurerHorloge(); }
        expect(blobs).toHaveLength(2);
        expect(JSON.parse(blobs[1])).toEqual(store.tableCorrespondance_test);
    });

    it('sans export préalable : un message, aucun fichier', async () => {
        const { banc, blobs, dialogues } = bancTable(storeDuBanc(), true);
        try {
            expect(await banc.win.telechargerTableCorrespondance()).toBe(false);
        } finally { banc.restaurerHorloge(); }
        expect(blobs).toHaveLength(0);
        expect(dialogues.confirmations).toHaveLength(0);
        expect(dialogues.informations).toHaveLength(1);
    });
});
