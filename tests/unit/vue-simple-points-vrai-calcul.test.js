/**
 * LA VUE SIMPLE NOTE AUSSI EN POINTS — LE VRAI CALCUL (29 nov. 2026).
 *
 * Consigne de Cowork du 29 nov. 2026 (lot « points », à la suite de l'amendement 5 des trois familles). Rapport :
 * `plans de travail/RAPPORT-2026-11-29-vue-simple-trois-familles.md`, section « LOT POINTS ».
 *
 * CE BANC NE RECOPIE AUCUNE RÈGLE DE NOTE. Il bâtit les pratiques par les fonctions RÉELLES de la vue simple
 * (`pratiqueEnPoints`, `pratiqueHybride`, `poserInscription`…, sur les modèles RÉELS de js/pratiques-bibliotheque.js),
 * inscrit les résultats par les fonctions RÉELLES du tableau (`appliquerSaisie`, `inscrireReprise`,
 * `remarquerLesPaires`), puis lit la note par les moteurs RÉELS (`simulerIndices` : le cumulatif, le par niveaux).
 * Chaque note ATTENDUE est calculée À LA MAIN dans le commentaire qui précède la mesure.
 *
 * Deux moteurs existants, aucun modifié :
 *   · en points, tout compte : le moteur CUMULATIF (type `sommative`) — chaque production pèse ses points ;
 *   · en points, une sélection : le moteur PAR NIVEAUX (type `standards`) — les résultats retenus à PARTS ÉGALES.
 *     ↻ 7 déc. 2026 (décision de Grégoire du 4 déc., 19 h 01) : les résultats retenus comptent SELON LEURS POINTS (section 3).
 *
 * Deux personnes fictives : Alice Fictive (2000001), Boréal Fictif (2000002).
 * BREAK-TESTS : journal en fin de fichier.
 */
import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';
import { monter, storeBase, clone } from './_helpers/bac-suivi.js';

const DA = { ALICE: '2000001', BOREAL: '2000002' };
const E0 = { id: 'E0', nom: 'Échelle du banc', niveaux: [
    { code: 'I', nom: 'Insuffisant', min: 0, max: 64, valeurCalcul: 40 }, { code: 'D', nom: 'En développement', min: 65, max: 74, valeurCalcul: 65 },
    { code: 'M', nom: 'Maîtrisé', min: 75, max: 84, valeurCalcul: 75 }, { code: 'E', nom: 'Étendu', min: 85, max: 100, valeurCalcul: 100 }] };
const valeurNumeriqueDuNiveau = (n) => (n && n.valeurCalcul != null && !isNaN(Number(n.valeurCalcul)) ? Number(n.valeurCalcul) : null);

/* Les fonctions pures RÉELLES : le tableau, la vue simple, le formateur commun des nombres, les modèles fournis. */
const W = { addEventListener() {} };
chargerScript('js/note-pourcentage.js', {}, W);
const T = chargerScript('js/tableau-notation-donnees.js', {}, Object.assign(W, { valeurNumeriqueDuNiveau })).TableauNotationDonnees;
const V = chargerScript('js/vue-simple-donnees.js', {}, W).VueSimpleDonnees;
const MODELES = chargerScript('js/pratiques-bibliotheque.js', { db: { getSync: (k, d) => (d !== undefined ? d : null) }, cle: (k) => k }).MODELES_PRATIQUES_PREDEFINIS;
const MODELE_CUMULATIF = MODELES['SOM-litterature'];

/* ---------------------------------------------------------------- le vrai moteur (patron de tableau-notation-1.test.js, C) */
const MODULES = ['js/interpretation-config.js', 'js/contexte-qualification.js', 'js/entites/production-diagnostique.js', 'js/pratiques/pratique-configurable.js',
    'js/pratiques/pratique-registre.js', 'js/pratiques/pratique-manager.js', 'js/pratiques/pratique-sommative.js',
    'js/pratiques/pratique-pan-standards.js', 'js/pratiques/pratique-pan-specifications.js',
    'js/pratiques/denotation-jugements.js', 'js/portfolio.js', 'js/indices.js', { chemin: 'js/saisie-presences.js', internes: [] },
    'js/profil-etudiant-actions.js', 'js/profil-etudiant-calculs.js', 'js/profil-etudiant-helpers.js', 'js/snapshots.js', 'js/export-resultats-finaux.js'];
const OBJETS_EXPORTES = ['PratiqueManager', 'denotationJugements', 'modalitesEvaluation', 'profilActuelDA', 'etudiantsListeCache', 'PRATIQUE_DEFAUT', 'SEUILS_PAR_DEFAUT', '__audit', 'ProductionDiagnostique', '_exportResultats'];

function banc({ pratique, productions, evaluations }) {
    const store = storeBase();
    store.test_groupeEtudiants = store.test_groupeEtudiants.filter(e => e.da === DA.ALICE || e.da === DA.BOREAL);
    store.test_groupesCours[0].pratiqueId = pratique.id;
    store.test_pratiquesConfigurables = [clone(pratique)];
    store.test_echellesTemplates = [clone(E0)];
    store.test_productions = clone(productions);
    store.test_evaluationsSauvegardees = clone(evaluations);
    let win = null;
    const classe = (nom) => function (config) { return new win[nom](config); };
    const b = monter(store, {
        modules: MODULES, objetsExportes: OBJETS_EXPORTES, aujourdhui: '2026-11-29', journal: [],
        globaux: {
            PratiqueConfigurable: classe('PratiqueConfigurable'), PratiqueSommative: classe('PratiqueSommative'), PratiquePANStandards: classe('PratiquePANStandards'),
            PratiquePanSpecifications: classe('PratiquePanSpecifications'),
            obtenirEcheanceEffective: (production) => ({ date: production.dateEcheance || null, assignee: true }),
            resoudreModeleParId: (type, id) => { const l = store['test_' + (type === 'echelle' ? 'echellesTemplates' : 'grillesTemplates')] || []; return clone(l.find(m => m && m.id === id) || null); },
            obtenirInterventionsEtudiant: () => [], aDesInfosConfidentielles: () => false
        }
    });
    win = b.win;
    return Object.assign(b, { pratiqueId: pratique.id });
}

/** La note que le moteur rend, ou null si elle n'est pas constructible. `simulerIndices` la rend ARRONDIE À L'ENTIER (la
 *  note du tableau et de l'export) : chaque mesure calcule la note à la main, puis l'arrondit comme lui (`arrondi`). */
function note(b, da) {
    const sim = b.win.simulerIndices(da, b.pratiqueId);
    return (sim && sim.noteConstructible) ? sim.P : null;
}
const arrondi = (x) => Math.round(x * 10) / 10;   // ↻ #1076 : la note au dixième
const moteur = (b) => b.win.obtenirPratiqueParId(b.pratiqueId).obtenirCode();
const famille = (b, pratique) => b.win.familleDeduiteDeLaPratique(pratique);

/* ---------------------------------------------------------------- ce que la vue simple écrit */
const prod = (id, points, numero) => ({ id, titre: id, type: 'autre', description: '', dateEcheance: `2026-11-0${numero}`, coursId: 'GC1', dansBibliotheque: true, numero, ponderation: points });
const PRODUCTIONS = [prod('P1', 20, 1), prod('P2', 30, 2), prod('P3', 50, 3)];
const pratiqueCumulative = () => V.pratiqueEnPoints(MODELE_CUMULATIF, { id: 'PRAT_BANC', nom: 'Cumulative', maintenant: '2026-11-29T12:00:00.000Z' });
/** L'hybride de la vue simple ; une pratique par niveaux reçoit l'échelle du banc (comme l'écran lui en donne une). */
const pratiqueHybride = (choix) => { const p = V.pratiqueHybride(Object.assign(pratiqueCumulative(), { nom: 'Hybride' }), choix); if (p.type === 'standards') p.configuration.echelleId = 'E0'; return p; };

let n = 0;
const contexte = (da, production) => ({
    etudiant: { da, nom: 'Fictif', prenom: da === DA.ALICE ? 'Alice' : 'Boréal', groupe: '01' }, production,
    coursId: 'GC1', groupeCoursId: null, id: 'EVAL_' + (++n), maintenant: new Date('2026-11-20T12:00:00.000Z')
});
/** Un résultat en points, inscrit par le tableau : `points` sur les points de la production. */
function inscrire(evaluations, da, production, points, pour, compte) {
    const sur = T.pointsDeLaProduction(production);
    const lu = T.lireResultatEnPoints(String(points).replace('.', ','), sur);
    expect(lu.points, `${points} sur ${sur}`).toBe(points);
    const r = pour === 'reprise'
        ? T.inscrireReprise(evaluations, { contexte: contexte(da, production), champs: T.champsDesPoints(lu.points, sur), compte })
        : T.appliquerSaisie(evaluations, { famille: 'SOM', valeur: T.formaterPoints(points), contexte: contexte(da, production), points: { points: lu.points, sur } });
    expect(['cree', 'modifie', 'reprise']).toContain(r.action);
    return r.evaluations;
}
/** Un niveau, inscrit par le tableau dans une pratique en niveaux. */
function inscrireNiveau(evaluations, da, production, code, pour, compte) {
    const r = pour === 'reprise'
        ? T.inscrireReprise(evaluations, { contexte: contexte(da, production), champs: T.champsDuResultat('STD', code, E0), compte })
        : T.appliquerSaisie(evaluations, { famille: 'STD', valeur: code, echelle: E0, contexte: contexte(da, production) });
    expect(['cree', 'modifie', 'reprise']).toContain(r.action);
    return r.evaluations;
}
const [P1, P2, P3] = PRODUCTIONS;

/* ================================================================ 1. LA CUMULATIVE EN POINTS */
describe('1 · la cumulative en points : le moteur cumulatif, chaque production pèse ses points', () => {
    // Alice : 15 sur 20, 24 sur 30, 20 sur 50 → 59 points sur 100 → 59.
    // Boréal : 10 sur 20 seulement → 10 points sur les 20 points des productions déjà évaluées → 50 (note provisoire).
    let ev = [];
    ev = inscrire(ev, DA.ALICE, P1, 15); ev = inscrire(ev, DA.ALICE, P2, 24); ev = inscrire(ev, DA.ALICE, P3, 20);
    ev = inscrire(ev, DA.BOREAL, P1, 10);
    const pratique = pratiqueCumulative();
    const b = banc({ pratique, productions: PRODUCTIONS, evaluations: ev });

    it('la pratique : type cumulatif, en points, jetons refusés ; le moteur qui calcule est le cumulatif ; famille déduite « Cumulative »', () => {
        expect(pratique).toMatchObject({ type: 'sommative', pratiques: ['SOM'], jetons: { actif: false }, inspireDe: { sourceId: 'SOM-litterature' } });
        expect(pratique.configuration).toMatchObject({ type: 'sommative', inscription: 'points', notesFinales: false, portfolio: { methodeSelection: 'tous' } });
        expect(moteur(b)).toBe('SOM');
        expect(famille(b, pratique)).toMatchObject({ nom: 'Cumulative', sigle: 'CUM', motif: 'tout-compte' });
    });
    it('la copie porte le pourcentage que le moteur lit, et les points tels qu\'ils ont été écrits', () => {
        const copie = ev.find(e => e.etudiantDA === DA.ALICE && e.productionId === 'P1');
        expect(copie).toMatchObject({ noteFinale: 75, pointsInscrits: 15, pointsSur: 20, niveauFinal: '', echelleId: null, sansGrille: true, verrouillee: true, statutRemise: 'evalue' });
    });
    it('Alice : 15 + 24 + 20 = 59 points sur 100 → 59', () => { expect(note(b, DA.ALICE)).toBe(arrondi(59)); });
    it('Boréal, une seule production évaluée : 10 sur 20 → 50 (les points obtenus sur les points des productions déjà évaluées)', () => { expect(note(b, DA.BOREAL)).toBe(arrondi(50)); });
    it('une demi-décimale : 12,5 sur 20 et 24 sur 30 → 36,5 sur 50 → 73', () => {
        let e2 = inscrire([], DA.ALICE, P1, 12.5); e2 = inscrire(e2, DA.ALICE, P2, 24);
        expect(note(banc({ pratique, productions: PRODUCTIONS, evaluations: e2 }), DA.ALICE)).toBe(arrondi(73));
    });
    it('changer les points d\'une production garde la proportion de chaque résultat : 15 sur 20 devient 22,5 sur 30, la copie n\'est pas réécrite', () => {
        // P1 passe de 20 à 30 points : Alice 22,5 + 24 + 20 = 66,5 sur 110 → 60,45…, arrondi à 60 (avant : 59).
        const copie = ev.find(e => e.etudiantDA === DA.ALICE && e.productionId === 'P1');
        expect(T.pointsDeLaCopie(copie, 30)).toBe(22.5);
        expect(T.formaterPoints(T.pointsDeLaCopie(copie, 30))).toBe('22,5');
        const productions = [Object.assign({}, P1, { ponderation: 30 }), P2, P3];
        expect(note(banc({ pratique, productions, evaluations: ev }), DA.ALICE)).toBe(arrondi(66.5 / 110 * 100));
    });
    it('l\'export CSV de la synthèse porte la note du moteur, arrondie à l\'entier', () => {
        const x = b.win._exportResultats;
        const etudiants = b.store.test_groupeEtudiants;
        expect(x.ENTETES_SYNTHESE).toEqual(['DA', 'Nom', 'Prénom', 'Groupe', 'Cours', 'Trimestre', 'Pratique (code)', 'Pratique (nom)', 'Note finale (arrondie au dixième)', 'Statut', 'Non comptées', 'Note fixée par toi', 'Note calculée']);   // ↻ 8 déc. 2026 : la note retenue
        const lignes = x.construireLignesSynthese(etudiants, { pratiqueId: b.pratiqueId, pratiqueCode: 'SOM', pratiqueNom: 'Cumulative', notesFinales: false }, b.win.simulerIndices);
        const de = (da) => lignes.find(l => l[0] === da);
        expect([de(DA.ALICE)[6], de(DA.ALICE)[7], de(DA.ALICE)[8], de(DA.ALICE)[9]]).toEqual(['SOM', 'Cumulative', 59, 'provisoire']);
        expect([de(DA.BOREAL)[8], de(DA.BOREAL)[9]]).toEqual([50, 'provisoire']);
    });
});

/* ================================================================ 2. L'HYBRIDE EN POINTS, SANS SÉLECTION, AVEC REPRISE */
describe('2 · l\'hybride en points sans sélection : le moteur cumulatif encore ; la reprise garde les deux résultats', () => {
    const pratique = pratiqueHybride({ reprise: true, methode: 'tous' });
    // Alice : 15 sur 20, 24 sur 30, 20 sur 50. Reprise de P3 : 35 sur 50 (meilleure). Reprise de P2 : 12 sur 30 (moins bonne).
    let ev = [];
    ev = inscrire(ev, DA.ALICE, P1, 15); ev = inscrire(ev, DA.ALICE, P2, 24); ev = inscrire(ev, DA.ALICE, P3, 20);
    const avantReprises = clone(ev);
    ev = inscrire(ev, DA.ALICE, P3, 35, 'reprise', 'meilleur');
    ev = inscrire(ev, DA.ALICE, P2, 12, 'reprise', 'meilleur');

    it('la pratique : type cumulatif, en points, une reprise déclarée ; famille déduite « Hybride » par ses reprises', () => {
        const b = banc({ pratique, productions: PRODUCTIONS, evaluations: ev });
        expect(pratique).toMatchObject({ type: 'sommative', jetons: { actif: true, nombreDelai: 0, nombreReprise: null } });
        expect(moteur(b)).toBe('SOM');
        expect(famille(b, pratique)).toMatchObject({ nom: 'Hybride', motif: 'reprise', hybrideParReprises: true });
    });
    it('les deux résultats de chaque reprise sont gardés : cinq copies, dont deux reprises et deux copies qui ne comptent pas', () => {
        expect(ev).toHaveLength(5);
        expect(ev.filter(e => e.repriseDeId)).toHaveLength(2);
        expect(ev.filter(e => e.remplaceeParId)).toHaveLength(2);
        const p3 = T.paireDeLaCase(ev, DA.ALICE, 'P3');
        expect([p3.premiere.pointsInscrits, p3.reprise.pointsInscrits]).toEqual([20, 35]);
        expect(T.copieDeLaCase(ev, DA.ALICE, 'P3').pointsInscrits).toBe(35);   // la case montre le résultat qui compte
        expect(T.copieDeLaCase(ev, DA.ALICE, 'P2').pointsInscrits).toBe(24);   // la reprise moins bonne ne compte pas
        // Le premier résultat n'est pas réécrit : seule sa marque a bougé.
        const premier = (id) => { const c = clone(ev.find(e => e.productionId === id && !e.repriseDeId)); delete c.remplaceeParId; return c; };
        expect(premier('P3')).toEqual(avantReprises.find(e => e.productionId === 'P3'));
        expect(premier('P2')).toEqual(avantReprises.find(e => e.productionId === 'P2'));
    });
    it('avant toute reprise : 59', () => {
        expect(note(banc({ pratique, productions: PRODUCTIONS, evaluations: avantReprises }), DA.ALICE)).toBe(arrondi(59));
    });
    it('« Le meilleur des deux résultats » : 15 + 24 (le premier, meilleur que la reprise) + 35 (la reprise) = 74 sur 100 → 74', () => {
        expect(note(banc({ pratique, productions: PRODUCTIONS, evaluations: ev }), DA.ALICE)).toBe(arrondi(74));
    });
    it('« Le résultat de la reprise » : les paires sont marquées de nouveau, rien n\'est créé ni retiré ; 15 + 12 + 35 = 62 sur 100 → 62', () => {
        const r = T.remarquerLesPaires(ev, () => true, 'reprise');
        expect(r.paires).toBe(1);   // seule la paire de P2 change de résultat qui compte
        expect(r.evaluations).toHaveLength(5);
        expect(r.evaluations.map(e => e.id).sort()).toEqual(ev.map(e => e.id).sort());
        const reglee = V.poserRepriseCompte(pratique, 'reprise');
        expect(V.repriseCompte(reglee)).toBe('reprise');
        expect(note(banc({ pratique: reglee, productions: PRODUCTIONS, evaluations: r.evaluations }), DA.ALICE)).toBe(arrondi(62));
        // Et retour au meilleur des deux : 74, comme avant.
        const retour = T.remarquerLesPaires(r.evaluations, () => true, 'meilleur');
        expect(note(banc({ pratique, productions: PRODUCTIONS, evaluations: retour.evaluations }), DA.ALICE)).toBe(arrondi(74));
    });
    it('une reprise par production et par étudiant·e ; « Annuler » défait la reprise et rend la case à son premier résultat', () => {
        expect(T.inscrireReprise(ev, { contexte: contexte(DA.ALICE, P3), champs: T.champsDesPoints(40, 50), compte: 'meilleur' }).action).toBe('refuse');
        let e2 = inscrire([], DA.ALICE, P1, 15);
        const avant = clone(e2);
        const apres = inscrire(e2, DA.ALICE, P1, 18, 'reprise', 'meilleur');
        const defait = T.defairePaire(apres, { da: DA.ALICE, productionId: 'P1', avant: clone(avant), apresIds: apres.map(e => e.id) });
        expect(defait.action).toBe('defait');
        expect(defait.evaluations).toEqual(avant);
        // La case a changé depuis (la reprise modifiée) : « Annuler » refuse, rien n'est écrit.
        const modifiee = T.modifierReprise(apres, { da: DA.ALICE, productionId: 'P1', champs: T.champsDesPoints(19, 20), compte: 'meilleur', maintenant: new Date('2026-11-21T12:00:00.000Z') });
        expect(T.paireDeLaCase(modifiee.evaluations, DA.ALICE, 'P1').reprise.pointsInscrits).toBe(19);
        const retiree = T.modifierReprise(apres, { da: DA.ALICE, productionId: 'P1', champs: null });
        expect(retiree.evaluations).toEqual(avant);
    });
    // ↻ amendement 6 (29 nov. 2026) : une case à deux résultats dit lequel on modifie.
    it('« Modifier le premier résultat » et « Modifier la reprise » : chacun modifie le sien, l\'autre n\'est pas touché, la marque suit', () => {
        const quand = new Date('2026-11-22T12:00:00.000Z');
        // P2 : premier résultat 24 sur 30, reprise 12 sur 30 ; le meilleur des deux → 24 compte.
        const p2 = () => T.paireDeLaCase(ev, DA.ALICE, 'P2');
        // Le premier résultat passe de 24 à 9 : la reprise (12) devient la meilleure ; 15 + 12 + 35 = 62.
        const premier = T.modifierReprise(ev, { da: DA.ALICE, productionId: 'P2', lequel: 'premiere', champs: T.champsDesPoints(9, 30), compte: 'meilleur', maintenant: quand });
        expect(premier.action).toBe('modifie');
        const apres = T.paireDeLaCase(premier.evaluations, DA.ALICE, 'P2');
        expect([apres.premiere.pointsInscrits, apres.reprise.pointsInscrits]).toEqual([9, 12]);
        expect(Object.assign({}, apres.reprise, { remplaceeParId: p2().reprise.remplaceeParId })).toEqual(p2().reprise);   // la reprise : sa marque seule a bougé
        expect(T.copieDeLaCase(premier.evaluations, DA.ALICE, 'P2').pointsInscrits).toBe(12);
        expect(note(banc({ pratique, productions: PRODUCTIONS, evaluations: premier.evaluations }), DA.ALICE)).toBe(arrondi(62));
        // La reprise passe de 12 à 27 : elle devient la meilleure ; le premier résultat (24) n'est pas réécrit ; 15 + 27 + 35 = 77.
        const reprise = T.modifierReprise(ev, { da: DA.ALICE, productionId: 'P2', lequel: 'reprise', champs: T.champsDesPoints(27, 30), compte: 'meilleur', maintenant: quand });
        const apres2 = T.paireDeLaCase(reprise.evaluations, DA.ALICE, 'P2');
        expect([apres2.premiere.pointsInscrits, apres2.reprise.pointsInscrits]).toEqual([24, 27]);
        expect(note(banc({ pratique, productions: PRODUCTIONS, evaluations: reprise.evaluations }), DA.ALICE)).toBe(arrondi(77));
        // Sans dire lequel : la reprise (ce que le bouton unique d'avant modifiait). Le premier résultat ne se vide pas tant que sa reprise est là.
        expect(T.paireDeLaCase(T.modifierReprise(ev, { da: DA.ALICE, productionId: 'P2', champs: T.champsDesPoints(27, 30), compte: 'meilleur', maintenant: quand }).evaluations, DA.ALICE, 'P2').reprise.pointsInscrits).toBe(27);
        const vide = T.modifierReprise(ev, { da: DA.ALICE, productionId: 'P2', lequel: 'premiere', champs: null });
        expect(vide.action).toBe('refuse');
        expect(vide.evaluations).toBe(ev);
    });
});

/* ================================================================ 3. L'HYBRIDE EN POINTS, AVEC SÉLECTION */
describe('3 · l\'hybride en points avec sélection : le moteur par niveaux ; les résultats retenus comptent SELON LEURS POINTS', () => {
    // Alice : 20 sur 20 (100 %), 15 sur 30 (50 %), 10 sur 50 (20 %).
    // ↻ 7 déc. 2026 : avant, à parts égales (75, 35, 75) ; la décision de Grégoire du 4 déc. les fait compter selon leurs points.
    let ev = [];
    ev = inscrire(ev, DA.ALICE, P1, 20); ev = inscrire(ev, DA.ALICE, P2, 15); ev = inscrire(ev, DA.ALICE, P3, 10);

    it('« Je retiens les meilleurs résultats », 2 : 20 + 15 = 35 points sur 50 = 70 — et non (100 + 50) ÷ 2 = 75, les parts égales d\'avant', () => {
        const pratique = pratiqueHybride({ reprise: false, methode: 'meilleurs', nombre: '2' });
        const b = banc({ pratique, productions: PRODUCTIONS, evaluations: ev });
        expect(pratique).toMatchObject({ type: 'standards', pratiques: ['STD'], jetons: { actif: false } });
        expect(pratique.configuration).toMatchObject({ type: 'standards', inscription: 'points', portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 2 } });
        expect(moteur(b)).toBe('STD');
        expect(famille(b, pratique)).toMatchObject({ nom: 'Hybride', motif: 'retenu' });
        expect(note(b, DA.ALICE)).toBe(arrondi(70));
        expect(b.win.simulerIndices(DA.ALICE, b.pratiqueId).details.portfolio.artefactsRetenus.map(r => r.productionId).sort()).toEqual(['P1', 'P2']);
    });
    it('« Je retiens les résultats les plus récents », 2 : les deux dernières productions, 15 + 10 = 25 points sur 80 = 31,25 → 31', () => {
        const pratique = pratiqueHybride({ reprise: false, methode: 'recents', nombre: '2' });
        const b = banc({ pratique, productions: PRODUCTIONS, evaluations: ev });
        expect(moteur(b)).toBe('STD');
        expect(note(b, DA.ALICE)).toBe(arrondi(31.25));
    });
    it('la même pratique, réglée sur « Tous les résultats comptent » : le moteur cumulatif reprend, 45 points sur 100 → 45', () => {
        const retient = pratiqueHybride({ reprise: true, methode: 'meilleurs', nombre: '2' });
        const tout = V.poserRegleEnPoints(retient, { methode: 'tous' });
        expect(tout).toMatchObject({ type: 'sommative', pratiques: ['SOM'], id: retient.id, nom: retient.nom, jetons: retient.jetons });
        const b = banc({ pratique: tout, productions: PRODUCTIONS, evaluations: ev });
        expect(moteur(b)).toBe('SOM');
        expect(note(b, DA.ALICE)).toBe(arrondi(45));
        // Et dans l'autre sens : la règle « les meilleurs » ramène le moteur par niveaux, 70 (35 points sur 50).
        const retour = V.poserRegleEnPoints(tout, { methode: 'meilleurs', nombre: 2 });
        retour.configuration.echelleId = 'E0';
        expect(note(banc({ pratique: retour, productions: PRODUCTIONS, evaluations: ev }), DA.ALICE)).toBe(arrondi(70));
    });
});

/* ================================================================ 4. L'HYBRIDE EN NIVEAUX, AVEC REPRISE */
describe('4 · l\'hybride en niveaux : le tableau d\'avant ; la reprise garde les deux niveaux, le même réglage décide', () => {
    const N = [Object.assign(prod('N1', 0, 1), { ponderation: undefined }), Object.assign(prod('N2', 0, 2), { ponderation: undefined })];
    const pratique = (() => { const p = V.poserInscription(pratiqueHybride({ reprise: true, methode: 'tous' }), 'niveaux'); p.configuration.echelleId = 'E0'; return p; })();
    // Alice — N1 : Maîtrisé (75), repris à Étendu (100). N2 : Étendu (100), repris à En développement (65).
    let ev = [];
    ev = inscrireNiveau(ev, DA.ALICE, N[0], 'M'); ev = inscrireNiveau(ev, DA.ALICE, N[1], 'E');
    ev = inscrireNiveau(ev, DA.ALICE, N[0], 'E', 'reprise', 'meilleur');
    ev = inscrireNiveau(ev, DA.ALICE, N[1], 'D', 'reprise', 'meilleur');

    it('la pratique : type par niveaux, plus d\'inscription en points, la reprise gardée', () => {
        expect(pratique).toMatchObject({ type: 'standards', pratiques: ['STD'], jetons: { actif: true, nombreDelai: 0, nombreReprise: null } });
        expect(pratique.configuration.inscription).toBeUndefined();
        expect(V.enPoints(pratique)).toBe(false);
        const b = banc({ pratique, productions: N, evaluations: ev });
        expect(moteur(b)).toBe('STD');
        expect(famille(b, pratique)).toMatchObject({ nom: 'Hybride', motif: 'reprise' });
    });
    it('les deux niveaux de chaque reprise sont gardés', () => {
        const n1 = T.paireDeLaCase(ev, DA.ALICE, 'N1'), n2 = T.paireDeLaCase(ev, DA.ALICE, 'N2');
        expect([n1.premiere.niveauFinal, n1.reprise.niveauFinal, n2.premiere.niveauFinal, n2.reprise.niveauFinal]).toEqual(['M', 'E', 'E', 'D']);
    });
    it('« Le meilleur des deux résultats » : Étendu (la reprise) et Étendu (le premier) → (100 + 100) ÷ 2 = 100', () => {
        expect(note(banc({ pratique, productions: N, evaluations: ev }), DA.ALICE)).toBe(arrondi(100));
    });
    it('« Le résultat de la reprise » : Étendu et En développement → (100 + 65) ÷ 2 = 82,5, arrondi à 83', () => {
        const r = T.remarquerLesPaires(ev, () => true, 'reprise');
        expect(note(banc({ pratique: V.poserRepriseCompte(pratique, 'reprise'), productions: N, evaluations: r.evaluations }), DA.ALICE)).toBe(arrondi(82.5));
    });
});

/* ================================================================ 5. CE QUI NE CHANGE PAS */
describe('5 · ce qui ne change pas', () => {
    it('une pratique cumulative née en vue étendue (sans « inscription ») reste « autre » pour la vue simple ; une pratique par niveaux reste par niveaux', () => {
        expect(V.familleDeLaPratique({ type: 'sommative', configuration: { type: 'sommative', methodeCalcul: 'moyenne-ponderee' } })).toBe('autre');
        expect(V.familleDeLaPratique(clone(MODELE_CUMULATIF))).toBe('autre');
        expect(V.familleDeLaPratique(pratiqueCumulative())).toBe('standards');
        expect(V.enPoints({ type: 'standards', configuration: { type: 'standards', portfolio: { methodeSelection: 'meilleurs' } } })).toBe(false);
    });
    it('une case sans reprise s\'écrit comme avant : une seule copie, modifiée en place', () => {
        let ev = inscrire([], DA.ALICE, P1, 15);
        ev = inscrire(ev, DA.ALICE, P1, 17);
        expect(ev).toHaveLength(1);
        expect(ev[0]).toMatchObject({ pointsInscrits: 17, noteFinale: 85 });
        expect(T.paireDeLaCase(ev, DA.ALICE, 'P1')).toBeNull();
    });
    it('ce qui s\'écrit dans une case en points : la virgule, une décimale au plus, de 0 aux points de la production', () => {
        const lu = (t, sur) => T.lireResultatEnPoints(t, sur);
        expect(lu('15', 20)).toEqual({ points: 15 });
        expect(lu('12,5', 20)).toEqual({ points: 12.5 });
        expect(lu('12.5', 20)).toEqual({ points: 12.5 });
        expect(lu('0', 20)).toEqual({ points: 0 });
        expect(lu('20', 20)).toEqual({ points: 20 });
        expect(lu('', 20)).toEqual({ vide: true });
        expect(lu('  ', 20)).toEqual({ vide: true });
        for (const t of ['21', '20,1', '-1', '12,55', 'abc', '1e1', '12,']) expect(lu(t, 20), t).toEqual({ refus: true });
        for (const [t, ok] of [['20', 20], ['1', 1], ['100', 100], ['0', null], ['101', null], ['12,5', null], ['', null], ['abc', null]]) expect(T.lirePointsDeProduction(t), t).toBe(ok);
    });
});

/*
 * JOURNAL DES BREAK-TESTS (29 nov. 2026, session cloud, Vitest). Chaque sabotage est défait ensuite, le fichier comparé à
 * sa copie d'avant ; le tableau est au rapport, section « LOT POINTS ».
 *   V1. La copie ne porte plus le pourcentage (les points bruts dans `noteFinale`) : 13 rouges.
 *   V2. « Le meilleur des deux » fait toujours compter la reprise : 4 rouges.
 *   V3. Une sélection en points garde le moteur cumulatif (le poids des points au lieu des parts égales) : 3 rouges.
 *       ↻ 7 déc. 2026 : la section 3 attend maintenant le poids des points, DANS le moteur par niveaux ; V3 s'y lit encore
 *       par l'essai du moteur (`moteur(b)` vaut « STD ») et par la retenue des « meilleurs » (P1, P2).
 *   V4. La pratique née ne dit pas qu'elle est en points : 4 rouges.
 *   V5. Une case accepte un résultat au-dessus des points de la production : 1 rouge.
 *   V6. Toute pratique cumulative entre en vue simple : 1 rouge.
 *   V7. Changer « quel résultat compte » ne marque plus les paires : 2 rouges.
 *   V8. Inscrire une reprise écrase le premier résultat (une seule copie) : 6 rouges.
 */
