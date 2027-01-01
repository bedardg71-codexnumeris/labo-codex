/**
 * #465 (lot A de la 1.300, 24 déc. 2026) — LA PRATIQUE CONFIGURÉE EST CELLE QUI CALCULE.
 *
 * La fiche date du 12 août 2026 (audit Conception, constats CO-06, CO-07, CO-08, CO-13, CO-22, CO-23, résiduel #326),
 * d'avant le moteur « Par standards », le contrat des pratiques et l'assistant refait. Ses sept sous-points sont relevés
 * ici contre le code, sur des pratiques FICTIVES (aucune donnée de personne) montées sur les modules réels.
 *
 * Chaque bloc dit son état au 24 déc. :
 *   · « déjà vrai »  : le banc reste comme garde ;
 *   · « corrigé »    : rouge avant ce lot, vert après (la valeur d'avant est écrite en commentaire) ;
 *   · « tenu, reste » : une seule lecture tient l'écran et le calcul ensemble, sans que le stock soit unifié.
 *
 * Les nombres attendus sont calculés à la main : A1 60, A2 70, A3 80, A4 90.
 *   2 meilleures : (90 + 80) / 2 = 85 ; 4 meilleures : (60 + 70 + 80 + 90) / 4 = 75.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { monter, storeBase, clone, RACINE } from './_helpers/bac-suivi.js';
import { MODULES } from './_helpers/banc-equivalence-cumulative-2026-12-04.js';
import { chargerScript } from './_helpers/charger-script.js';
import { tranche } from './_helpers/tranche.js';

const OBJETS = ['PratiqueManager', 'denotationJugements', 'modalitesEvaluation', 'profilActuelDA', 'etudiantsListeCache', 'PRATIQUE_DEFAUT',
    'SEUILS_PAR_DEFAUT', '__audit', 'ProductionDiagnostique', '_exportResultats'];
const IDME = { id: 'E0', nom: 'IDME banc', seuilMaitrise: 'M', seuilSuffisance: 'D', niveaux: [
    { code: 'I', nom: 'Incomplet', min: 0, max: 64, valeurCalcul: 50 }, { code: 'D', nom: 'Développement', min: 65, max: 74, valeurCalcul: 70 },
    { code: 'M', nom: 'Maîtrise', min: 75, max: 84, valeurCalcul: 80 }, { code: 'E', nom: 'Étendu', min: 85, max: 100, valeurCalcul: 92 }] };
const A = '2000001';
let n = 0;
const ev = (productionId, note, jour) => ({ id: 'EV' + (++n), etudiantDA: A, productionId, noteFinale: note,
    niveauFinal: note >= 85 ? 'E' : note >= 75 ? 'M' : note >= 65 ? 'D' : 'I', echelleId: 'E0', ponderationCouverte: 100, verrouillee: true,
    statutIntegrite: 'recevable', remplaceeParId: null, dateEvaluation: '2026-10-' + jour + 'T12:00:00.000Z', coursId: 'GC1', groupe: '01' });

function monterBanc({ pratique, productions, evaluations, jugements }) {
    const store = storeBase();
    store.test_groupeEtudiants = [{ da: A, nom: 'Nom', prenom: 'Prenom', groupe: '01', coursId: 'GC1', statut: 'actif' }];
    store.test_groupesCours[0].pratiqueId = pratique.id;
    store.test_pratiquesConfigurables = [clone(pratique)];
    store.test_echellesTemplates = [clone(IDME)];
    store.test_grillesTemplates = [];
    store.test_productions = clone(productions.map(p => Object.assign({ coursId: 'GC1' }, p)));
    store.test_evaluationsSauvegardees = clone(evaluations);
    store.test_jugementsDenotation = jugements ? { [pratique.id]: { [A]: Object.assign({ date: '2026-11-01T12:00:00.000Z' }, jugements) } } : {};
    let win = null;
    const classe = (nom) => function (config) { return new win[nom](config); };
    const b = monter(store, { modules: MODULES, objetsExportes: OBJETS, aujourdhui: '2026-12-04',
        globaux: {
            PratiqueConfigurable: classe('PratiqueConfigurable'), PratiqueSommative: classe('PratiqueSommative'),
            PratiquePANStandards: classe('PratiquePANStandards'), PratiquePanSpecifications: classe('PratiquePanSpecifications'),
            obtenirEcheanceEffective: (production) => ({ date: production.dateEcheance || null, assignee: true }),
            resoudreModeleParId: (type, id) => { const l = store['test_' + (type === 'echelle' ? 'echellesTemplates' : 'grillesTemplates')] || []; return clone(l.find(m => m && m.id === id) || null); },
            obtenirInterventionsEtudiant: () => [], aDesInfosConfidentielles: () => false } });
    win = b.win;
    b.store = store;
    return b;
}
/** Ce que le moteur rend pour l'élève : la performance de l'instance, la note du profil, l'état de la résolution. */
function lire(pratique, donnees) {
    const b = monterBanc(Object.assign({ pratique }, donnees));
    try {
        const resolution = b.win.resoudrePratiqueActive();
        const instance = resolution.pratique;
        const perf = instance ? instance.calculerPerformance(A) : null;
        const details = b.win.calculerDetailsNoteFinale(A);
        return { etat: resolution.etat, type: instance && instance.config.type, methode: instance && instance.config.calcul_note.methode,
            P: perf === null || perf === undefined ? null : Math.round(perf * 1000) / 10, note: details ? details.noteFinale : null,
            erreur: details ? details.erreur : null, echelle: instance && instance.config.echelle };
    } finally { b.restaurerHorloge(); }
}
/** La copie telle que « Dériver une variante » l'écrit (`dupliquerPratique`, js/pratiques.js) ; une maquette adoptée la garde. */
function copier(original, id) {
    const b = monterBanc({ pratique: original, productions: [], evaluations: [] });
    let r; try { r = b.win.construireConfigComplete(b.win.formeCanoniqueDeLaPratique(original)); } finally { b.restaurerHorloge(); }   // 28 déc. 2026 : comme `dupliquerPratique`
    const copie = { id, nom: 'Copie', dansBibliotheque: true, type: r.type, variante: r.variante || null,
        calcul_note: r.calcul_note === undefined ? undefined : clone(r.calcul_note), configuration: clone(r.configuration || {}), config: clone(r) };
    if (r.seuils) copie.seuils = clone(r.seuils);
    copie.config.id = id; copie.config.nom = 'Copie';
    if (copie.config.echelle && copie.config.echelle.echelle_id && !copie.config.echelle.introuvable) copie.config.echelle.suitSonEchelle = true;
    return JSON.parse(JSON.stringify(copie));
}
const sansInstantane = (p) => { const q = clone(p); delete q.config; return q; };

const art = (i) => ({ id: 'A' + i, titre: 'A' + i, type: 'artefact-portfolio', numero: i });
const PORTFOLIO = { productions: [{ id: 'PF', titre: 'PF', type: 'portfolio', ponderation: 100 }, art(1), art(2), art(3), art(4)],
    evaluations: [ev('A1', 60, 11), ev('A2', 70, 12), ev('A3', 80, 13), ev('A4', 90, 14)] };
const DEUX_TRAVAUX = { productions: [{ id: 'P1', titre: 'P1', type: 'travail', ponderation: 50 }, { id: 'P2', titre: 'P2', type: 'travail', ponderation: 50 }],
    evaluations: [ev('P1', 60, 11), ev('P2', 90, 12)] };
const SANS_COPIE = { productions: DEUX_TRAVAUX.productions, evaluations: [] };

const SEL = (N = 2, extra) => ({ id: 'sel', nom: 'Sélection', type: 'standards', dansBibliotheque: true,
    configuration: Object.assign({ type: 'standards', echelleId: 'E0', portfolio: { methodeSelection: 'meilleurs', nombreARetenir: N, minimumCompletion: 4, reglesConformite: { actif: false } } }, extra || {}) });
const DEN = (cibles = ['c1', 'c2']) => ({ id: 'den', nom: 'Dénotation', type: 'denotation', dansBibliotheque: true, calcul_note: { methode: 'jugement_global' },
    configuration: { type: 'denotation', modeDEN: 'eliminee', objectifs: cibles.map(id => ({ id, nom: id })), suggestion: { methode: 'mode' } } });
/** La forme d'import, `.config` seul (#712) : ni `type` ni `configuration` à la racine. */
const ANCIENNE = () => ({ id: 'anc', nom: 'Ancienne', dansBibliotheque: true, config: { id: 'anc', nom: 'Ancienne', type: 'standards', echelleId: 'E0',
    calcul_note: { methode: 'conversion_niveaux' }, portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 4, minimumCompletion: 4, reglesConformite: { actif: false } } } });

/* ====================================================================================================================
   1. DÉNOTATION : une note absente rend null, jamais 0 ; les cibles gardent leur identité (CO-06)        — déjà vrai
   ==================================================================================================================== */
describe('#465 · 1 — dénotation : note absente, jamais zéro (déjà vrai : E14 du 28 oct., #717 du 23 sept.)', () => {
    it('sans jugement : aucune note', () => {
        expect(lire(DEN(), SANS_COPIE).P).toBe(null);
    });
    it('un jugement enregistré SANS note (les cibles se cochent peu à peu) : aucune note, pas 0', () => {
        expect(lire(DEN(), Object.assign({ jugements: { noteFinale: null, ciblesAtteintes: { c1: true, c2: true } } }, SANS_COPIE)).P).toBe(null);
    });
    it('une note saisie de 0 reste 0 ; toutes les cibles cochées : la note saisie ; une cible manquante : 59 au plus', () => {
        expect(lire(DEN(), Object.assign({ jugements: { noteFinale: 0, ciblesAtteintes: { c1: true, c2: true } } }, SANS_COPIE)).P).toBe(0);
        expect(lire(DEN(), Object.assign({ jugements: { noteFinale: 80, ciblesAtteintes: { c1: true, c2: true } } }, SANS_COPIE)).P).toBe(80);
        expect(lire(DEN(), Object.assign({ jugements: { noteFinale: 80, ciblesAtteintes: { c1: true } } }, SANS_COPIE)).P).toBe(59);
    });
    it('les identifiants de cibles ne sont plus des positions : la garde de #717 est en place', () => {
        expect(existsSync(path.join(RACINE, 'tests/unit/sentinelle-717-cibles-gardent-leur-identite.test.js'))).toBe(true);
        const editeur = readFileSync(path.join(RACINE, 'js/pratiques/editeur-cibles.js'), 'utf8');
        expect(editeur).toMatch(/cible_/);
    });
});

/* ====================================================================================================================
   2. CE QUI EST RÉGLÉ EST CE QUI CALCULE (CO-07)
      a. spécifications : une seule forme lue (#708, #935)                                                — déjà vrai
      b. `configuration.*` prime sur l'instantané `.config` des copies                                    — CORRIGÉ
      c. jetons : un seul lecteur, un seul ordre ; trois emplacements restent en base                     — tenu, reste
   ==================================================================================================================== */
describe('#465 · 2a — spécifications : les forfaits écrits par l\'application calculent (déjà vrai : #708, #935)', () => {
    it('les gardes de #708 et de #935 sont en place', () => {
        expect(existsSync(path.join(RACINE, 'tests/unit/sentinelle-708-spe-forfaits-calculent.test.js'))).toBe(true);
        const gestion = readFileSync(path.join(RACINE, 'js/pratiques-gestion.js'), 'utf8');
        const assistant = readFileSync(path.join(RACINE, 'js/wizard-pratique-v2.js'), 'utf8');
        // Un seul nom ÉCRIT pour le seuil : `seuilAcceptable`. L'ancien nom n'est plus que lu.
        expect(gestion).toMatch(/configuration\.seuilAcceptable = /);
        expect(assistant).toMatch(/seuilAcceptable: _nombreRepondu\(/);   // ↻ 1.320 : la réponse, sans nombre de repli
        expect(gestion + assistant).not.toMatch(/seuilAcceptabilite\s*[:=]\s*(Number|parseInt)/);
    });
});

describe('#465 · 2b — une copie retouchée calcule comme elle est réglée (CORRIGÉ le 24 déc.)', () => {
    it('à sa naissance, la copie calcule comme sa source', () => {
        expect(lire(SEL(2), PORTFOLIO).note).toBe(85);
        expect(lire(copier(SEL(2), 'copie'), PORTFOLIO).note).toBe(85);
    });
    it('dénotation : une cible RETIRÉE de la copie n\'est plus exigée (avant : 80 plafonné à 59)', () => {
        const copie = copier(DEN(), 'copie');
        copie.configuration.objectifs = [{ id: 'c1', nom: 'c1' }];            // ce qu'écrivent la fiche et l'assistant
        const jugements = { noteFinale: 80, ciblesAtteintes: { c1: true } };
        expect(lire(copie, Object.assign({ jugements }, SANS_COPIE)).P).toBe(80);
        expect(lire(sansInstantane(copie), Object.assign({ jugements }, SANS_COPIE)).P).toBe(80);
    });
    it('dénotation : une cible AJOUTÉE à la copie est exigée (avant : 80 certifié sans elle)', () => {
        const copie = copier(DEN(), 'copie');
        copie.configuration.objectifs.push({ id: 'c3', nom: 'c3' });
        const jugements = { noteFinale: 80, ciblesAtteintes: { c1: true, c2: true } };
        expect(lire(copie, Object.assign({ jugements }, SANS_COPIE)).P).toBe(59);
        expect(lire(sansInstantane(copie), Object.assign({ jugements }, SANS_COPIE)).P).toBe(59);
    });
    it('un type changé dans la fiche d\'une copie : la famille et la méthode suivent (avant : celles de l\'instantané)', () => {
        const copie = copier(SEL(2), 'copie');
        copie.type = 'sommative'; copie.configuration.type = 'sommative'; copie.calcul_note = { methode: 'moyenne_ponderee' };
        const lu = lire(copie, DEUX_TRAVAUX);
        expect([lu.type, lu.methode, lu.P]).toEqual(['sommative', 'moyenne_ponderee', 75]);   // (60 + 90) / 2
    });
    it('une dénotation copiée puis rendue à un autre type ne garde pas la méthode du jugement de l\'instantané', () => {
        const copie = copier(DEN(), 'copie');
        copie.type = 'sommative'; copie.configuration.type = 'sommative'; delete copie.calcul_note;   // `rendreLaMethodeALaFamilleMat`
        const lu = lire(copie, DEUX_TRAVAUX);
        expect([lu.type, lu.methode, lu.P]).toEqual(['sommative', 'moyenne_ponderee', 75]);
    });
    it('le nombre de productions retenues d\'une copie suit sa fiche, à l\'instance comme au profil', () => {
        const copie = copier(SEL(2), 'copie');
        copie.configuration.portfolio.nombreARetenir = 4;
        const b = monterBanc(Object.assign({ pratique: copie }, PORTFOLIO));
        try {
            expect(b.win.resoudrePratiqueActive().pratique.config.portfolio.nombreARetenir).toBe(4);   // avant : 2
            expect(b.win.calculerDetailsNoteFinale(A).noteFinale).toBe(75);
        } finally { b.restaurerHorloge(); }
    });
    it('la méthode annoncée (chaîne des étapes) est celle que le moteur applique', () => {
        const copie = copier(DEN(), 'copie');
        copie.type = 'sommative'; copie.configuration.type = 'sommative'; delete copie.calcul_note;
        const b = monterBanc({ pratique: copie, productions: [], evaluations: [] });
        try { expect(b.win.methodeDeCalculDeLaPratique(copie)).toBe('moyenne_ponderee'); } finally { b.restaurerHorloge(); }
    });
    it('SANS `.config`, rien ne change : la racine passe avant `configuration`, comme avant', () => {
        const b = monterBanc({ pratique: SEL(2), productions: [], evaluations: [] });
        try {
            const r = b.win.construireConfigComplete({ id: 'x', nom: 'x', type: 'sommative', configuration: { type: 'standards', objectifs: [{ id: 'b' }] }, objectifs: [{ id: 'a' }] });
            expect(r.type).toBe('sommative');
            expect(r.objectifs).toEqual([{ id: 'a' }]);
        } finally { b.restaurerHorloge(); }
    });
});

describe('#465 · 2c — jetons : un seul lecteur et un seul ordre (tenu ; les trois emplacements restent en base)', () => {
    it('`configuration.jetons`, puis `config.jetons`, puis le bloc plat de la fiche', () => {
        const b = monterBanc({ pratique: SEL(2), productions: [], evaluations: [] });
        try {
            const lit = (p) => b.win.configJetonsDeclareeDeLaPratique(p);
            const plat = { actif: true, nombreDelai: 1, nombreReprise: 1, delaiDuree: 2 };
            const imbrique = (k) => ({ actif: true, delai: { nombre: k, dureeJours: 2 }, reprise: { nombre: k, maxParProduction: 1, archiverOriginale: true }, nombreParEleve: k });
            expect(lit({ jetons: plat })).not.toBe(null);
            expect(lit({})).toBe(null);
            const deux = lit({ configuration: { jetons: imbrique(3) }, config: { jetons: imbrique(5) }, jetons: plat });
            const seulConfiguration = lit({ configuration: { jetons: imbrique(3) } });
            expect(deux).toEqual(seulConfiguration);
        } finally { b.restaurerHorloge(); }
    });
    it('la fiche se dit inerte quand les jetons sont réglés ailleurs : elle n\'écrit pas un bloc que le moteur ignorerait', () => {
        const gestion = readFileSync(path.join(RACINE, 'js/pratiques-gestion.js'), 'utf8');
        expect(gestion).toMatch(/const blocJetons = jetonsReglesAilleurs\(configurations\[index\]\) \? undefined/);
    });
});

/* ====================================================================================================================
   3. LE GESTIONNAIRE PASSE PAR LA RÉSOLUTION UNIQUE (CO-08)                                               — déjà vrai
   ==================================================================================================================== */
describe('#465 · 3 — le gestionnaire charge une pratique de l\'assistant sans lever (déjà vrai : lot N1a, 21 sept.)', () => {
    it('forme de l\'assistant (sans `.config`) : une instance, pas de TypeError', async () => {
        const b = monterBanc(Object.assign({ pratique: SEL(2) }, PORTFOLIO));
        try {
            const instance = await b.win.PratiqueManager.chargerPratiqueActive();
            expect(instance && instance.config.id).toBe('sel');
        } finally { b.restaurerHorloge(); }
    });
    it('forme d\'import (`.config` seul) : elle résout et calcule (#712)', () => {
        expect(lire(ANCIENNE(), PORTFOLIO).note).toBe(75);
    });
    it('le gestionnaire ne construit plus d\'instance par `.config` pour la pratique active', () => {
        const source = readFileSync(path.join(RACINE, 'js/pratiques/pratique-manager.js'), 'utf8');
        const charger = tranche(source, 'async chargerPratiqueActive', 'async changerPratiqueActive');
        expect(charger).toMatch(/resoudrePratiqueActive/);
        expect(charger).not.toMatch(/new PratiqueConfigurable/);
    });
});

/* ====================================================================================================================
   4. ÉCHELLE INTROUVABLE : aucune autre échelle ne la remplace (CO-13)                                    — déjà vrai
   ==================================================================================================================== */
describe('#465 · 4 — échelle introuvable : rien n\'est inventé à sa place (déjà vrai : #590, 28 août)', () => {
    it('une échelle qui n\'existe plus reste vide et marquée ; la note, qui ne passe pas par ses niveaux, ne bouge pas', () => {
        const lu = lire(SEL(2, { echelleId: 'DISPARUE' }), PORTFOLIO);
        expect(lu.echelle).toEqual({ type: 'niveaux', echelle_id: 'DISPARUE', introuvable: true, niveaux: [] });
        expect(lu.note).toBe(85);
    });
    it('aucune échelle désignée : la pratique est dite illisible, elle ne reçoit pas une échelle par défaut', () => {
        const lu = lire(SEL(2, { echelleId: undefined }), PORTFOLIO);
        expect(lu.etat).toBe('illisible');
    });
    it('le registre ne porte plus aucune table de niveaux de remplacement', () => {
        const registre = readFileSync(path.join(RACINE, 'js/pratiques/pratique-registre.js'), 'utf8');
        const corps = tranche(registre, 'function construireConfigComplete', '// DÉTECTION DE LA PRATIQUE ACTIVE');
        expect(corps).not.toMatch(/valeurCalcul\s*:\s*\d/);
    });
});

/* ====================================================================================================================
   5. LE CACHE DE LA PRATIQUE ACTIVE NE SERT PAS UNE PRATIQUE PÉRIMÉE (CO-22)                              — CORRIGÉ
   ==================================================================================================================== */
describe('#465 · 5 — la pratique active relue après un enregistrement est la pratique enregistrée (CORRIGÉ le 24 déc.)', () => {
    it('des cibles changées par un enregistrement qui n\'invalide rien (l\'assistant) se lisent aussitôt', () => {
        const b = monterBanc(Object.assign({ pratique: DEN(['c1', 'c2']) }, SANS_COPIE));
        try {
            expect(b.win.obtenirPratiqueActive().config.objectifs.map(c => c.id)).toEqual(['c1', 'c2']);
            b.store.test_pratiquesConfigurables = [DEN(['c1', 'c2', 'c3'])];          // même id, réglage changé
            expect(b.win.obtenirPratiqueActive().config.objectifs.map(c => c.id)).toEqual(['c1', 'c2', 'c3']);   // avant : c1, c2
        } finally { b.restaurerHorloge(); }
    });
    it('un autre trimestre qui porte une pratique du même identifiant ne reçoit pas celle du précédent', () => {
        const b = monterBanc(Object.assign({ pratique: DEN(['c1', 'c2']) }, SANS_COPIE));
        try {
            b.win.obtenirPratiqueActive();
            b.store.test_pratiquesConfigurables = [DEN(['autre'])];                    // la bibliothèque du trimestre où l'on arrive
            expect(b.win.obtenirPratiqueActive().config.objectifs.map(c => c.id)).toEqual(['autre']);
        } finally { b.restaurerHorloge(); }
    });
});

/* ====================================================================================================================
   6. DIAGNOSTICS DES PRATIQUES CUMULATIVE ET PAR SPÉCIFICATIONS (CO-23)            — déjà vrai (cumulative) ; sans lecteur
   ==================================================================================================================== */
describe('#465 · 6 — diagnostics : la clé morte n\'est plus lue ; aucun écran ne lit ceux des pratiques (#551)', () => {
    const JS = path.join(RACINE, 'js');
    const fichiers = (dossier) => readdirSync(dossier, { withFileTypes: true }).flatMap(f =>
        f.isDirectory() ? (f.name === 'libs' ? [] : fichiers(path.join(dossier, f.name))) : (f.name.endsWith('.js') ? [path.join(dossier, f.name)] : []));
    // ↻ #1368 (1.305, 27 déc. 2026) : la cumulative ne classe plus du tout (son `identifierPattern` est retirée) ; le
    // classement vivant est `identifierPatternActuel`, dans les calculs du profil.
    it('la pratique cumulative ne lit plus `indicesAssiduiteDetailles` et ne classe plus elle-même', () => {
        const som = readFileSync(path.join(JS, 'pratiques/pratique-sommative.js'), 'utf8');
        expect(som).not.toMatch(/indicesAssiduiteDetailles/);
        expect(som).not.toMatch(/identifierPattern\s*\(/);
        expect(readFileSync(path.join(JS, 'profil-etudiant-calculs.js'), 'utf8')).toMatch(/^function identifierPatternActuel\(/m);
    });
    it('hors du dossier des pratiques, personne n\'appelle `identifierPattern` ni `genererCibleIntervention` d\'une pratique', () => {
        // Tant que c'est vrai, l'écart de forme de « Par spécifications » (un mot là où les autres rendent un objet, une
        // cible toujours « Aucun ») n'a aucun effet à l'écran : il est laissé tel quel. Si cet essai rougit, un écran s'est
        // mis à les lire : aligner d'abord « Par spécifications » sur le contrat.
        const lecteurs = fichiers(JS).filter(f => !f.includes(path.join('js', 'pratiques') + path.sep))
            .filter(f => /\.(identifierPattern|genererCibleIntervention)\(/.test(readFileSync(f, 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')));
        expect(lecteurs.map(f => path.relative(RACINE, f))).toEqual([]);
    });
});

/* ====================================================================================================================
   7. UNE PRATIQUE DE FORME ANCIENNE (`.config` seul) S'OUVRE REMPLIE DANS L'ASSISTANT (résiduel #326)     — CORRIGÉ
   ==================================================================================================================== */
describe('#465 · 7 — l\'assistant relit une pratique de forme ancienne (CORRIGÉ le 24 déc.)', () => {
    const normMap = { 'pan-standards': 'standards', 'pan-maitrise': 'standards', 'pan-specifications': 'specifications', 'pan-denotation': 'denotation' };
    const globaux = { db: { getSync: (k, def) => (def !== undefined ? def : null), setSync: () => {} }, cle: (k) => k,
        notifications: { erreur: () => {}, succes: () => {} }, normaliserIdPratique: (t) => normMap[t] || t, genererIdUnique: () => 'id',
        echapperHtml: (s) => String(s == null ? '' : s) };
    const win = chargerScript('js/pratiques/modalites-evaluation.js', globaux);
    const registre = chargerScript('js/pratiques/pratique-registre.js', { normaliserIdPratique: undefined }, {});
    for (const nom of ['lireModeleDeuxBlocs', 'rangementPropreDeLaPratique', 'SORTS_NON_REMIS', 'sortNonRemisDeLaPratique',
        'SORTS_COPIE_NON_RECEVABLE', 'sortCopieNonRecevableDeLaPratique', 'formeCanoniqueDeLaPratique']) win[nom] = registre[nom];
    chargerScript('js/wizard-pratique-v2.js', globaux, win);

    it('le type, la méthode de sélection et le nombre retenu se relisent (avant : aucun type, « moyenne », rien du portfolio)', () => {
        const r = win.reponsesDepuisPratique(ANCIENNE());
        expect(r.typePratique).toBe('standards');
        expect(r.calcNoteFinale).toBe('niveaux');
        expect(r.modeSelectionPortfolio).toBe('n_meilleurs');
        expect(r.nbArtefactsRetenus).toBe(4);
        expect(r.echelleId).toBe('E0');
    });
    it('une pratique de l\'assistant se relit comme avant, sans passer par la forme ancienne', () => {
        const p = SEL(3);
        expect(registre.formeCanoniqueDeLaPratique(p)).toBe(p);
        expect(win.reponsesDepuisPratique(p).nbArtefactsRetenus).toBe(3);
    });
    it('une variante dérivée d\'une forme ancienne calcule comme elle (28 déc. 2026 : 75, les 4 meilleures de 4)', () => {
        const source = lire(ANCIENNE(), PORTFOLIO);
        expect(source.note).toBe(75);
        const variante = lire(copier(ANCIENNE(), 'var'), PORTFOLIO);
        expect([variante.etat, variante.type, variante.methode, variante.P, variante.note])
            .toEqual([source.etat, source.type, source.methode, source.P, source.note]);
    });
    it('`dupliquerPratique` résout sa source par la forme canonique (ce que `copier` rejoue ici)', () => {
        const corps = tranche(readFileSync(path.join(RACINE, 'js/pratiques.js'), 'utf8'), 'async function dupliquerPratique(', 'await PratiqueManager.sauvegarderPratique(copie);');
        expect(corps).toMatch(/const originalRelu = [^\n]*formeCanoniqueDeLaPratique\(original\)/);
        expect(corps).toMatch(/construireConfigComplete\(originalRelu\)/);
    });
    it('la lecture ne réécrit rien : l\'entrée reçue reste telle quelle', () => {
        const p = ANCIENNE(); const avant = JSON.stringify(p);
        registre.formeCanoniqueDeLaPratique(p); win.reponsesDepuisPratique(p);
        expect(JSON.stringify(p)).toBe(avant);
    });
});

// Assemblage de la 1.300.0 : ce prédicat décide pour QUI la liste des notes changées s'ouvre (js/notes-changees.js).
describe('retoucheeDepuisSonInstantane : seulement une copie à instantané dont un réglage a changé', () => {
    const { retoucheeDepuisSonInstantane: retouchee } = chargerScript('js/pratiques/pratique-registre.js', { normaliserIdPratique: undefined }, {});
    const cibles = [{ id: 'c1' }, { id: 'c2' }];
    const naissante = () => clone({ id: 'V', type: 'denotation', calcul_note: { methode: 'jugement_global' }, configuration: { type: 'denotation', objectifs: cibles },
        config: { type: 'denotation', calcul_note: { methode: 'jugement_global' }, objectifs: cibles } });

    it('sans instantané, ou copie jamais retouchée, ou forme ancienne qui n\'a que lui : non', () => {
        const sans = naissante(); delete sans.config;
        expect([null, sans, naissante(), { id: 'F', config: naissante().config }].map(retouchee)).toEqual([false, false, false, false]);
    });

    it('cible retirée, type changé ou portfolio changé : oui', () => {
        const cible = naissante(); cible.configuration.objectifs.pop();
        const type = naissante(); type.type = 'sommative'; type.calcul_note = { methode: 'moyenne' };
        const portfolio = naissante(); portfolio.config.portfolio = { nombreARetenir: 2 }; portfolio.configuration.portfolio = { nombreARetenir: 4 };
        expect([cible, type, portfolio].map(retouchee)).toEqual([true, true, true]);
    });
});
