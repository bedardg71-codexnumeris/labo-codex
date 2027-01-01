import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { tranche } from './_helpers/tranche.js';
import { monterLeCas, ELEVES } from './_helpers/banc-equivalence-hybride-2026-11-28.js';

// SENTINELLE — l'assistant de pratique de la vue étendue, repensé le 4 déc. 2026 (décisions de Grégoire du 29 nov.).
//
// Remplace `sentinelle-wizard-inference-comportementale` : l'inférence par deux signaux et son départage sont retirés,
// une seule question (« Quand tu évalues une production, que cherches-tu à établir ? ») lève le « je ne suis pas certain ».
//
// Ce que la sentinelle tient :
//   A. les routes des trois portes et des deux branches ;
//   B. la déduction de la famille (aucune reprise + tous les résultats = cumulative, tout le reste = hybride), lue par
//      la règle du registre, et les verdicts mot pour mot — sans « 60 % » dans aucun ;
//   C. l'écriture : chaque réponse écrit un champ que la fiche lit déjà (inscription, jetons, règle, niveau retenu) ;
//   D. la règle 0 en modification : une pratique rouverte et réenregistrée sans réponse changée garde son calcul ;
//   E. créer ou modifier une pratique ne touche à aucune autre pratique enregistrée ;
//   G. (retouche du 4 déc. au soir) la règle 0 étendue à tout l'enregistrement : en modification, aucun champ que
//      l'assistant ne montre pas, ou dont la réponse n'a pas changé, n'est réécrit — les poids des deux blocs d'abord.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');

let store = [];
let _ids = 0;
const refus = [];   // ce que la création a refusé, pour qu'un essai rouge dise pourquoi
// Les pratiques vivent dans `store` (un tableau, lu et réécrit tel quel) ; les autres clés (ensembles de cibles,
// échelles) dans `autres`.
const autres = {};
let modalites = {};   // les modalités d'évaluation du banc : vides, sauf dans la section G
const db = {
    getSync: (k, def) => {
        if (k === 'pratiquesConfigurables') return store;
        if (k === 'modalitesEvaluation') return modalites;
        return k in autres ? autres[k] : (def !== undefined ? def : null);
    },
    setSync: (k, v) => { if (k === 'pratiquesConfigurables') store = v; else autres[k] = v; },
    get: async (k, def) => db.getSync(k, def),
    set: async (k, v) => db.setSync(k, v),
    async modifier(k, mutateur, defaut = null) { const r = await mutateur(db.getSync(k, defaut)); if (r === undefined) return undefined; db.setSync(k, r); return r; }
};
const base = { db, cle: (k) => k };
const REG = chargerScript('js/pratiques/pratique-registre.js', base);
const globaux = {
    ...base,
    notifications: { erreur: (m) => { refus.push(m); }, succes: () => {} },
    normaliserIdPratique: REG.normaliserIdPratique,
    familleDeduiteDeLaPratique: REG.familleDeduiteDeLaPratique,
    genererIdUnique: (prefixe) => (prefixe || '') + 'neuf-' + (++_ids),
    echapperHtml: (s) => String(s == null ? '' : s)
};
const win = chargerScript('js/pratiques/modalites-evaluation.js', globaux);
win.lireModeleDeuxBlocs = REG.lireModeleDeuxBlocs;
win.rangementPropreDeLaPratique = REG.rangementPropreDeLaPratique;
chargerScript('js/pratiques/note-cibles.js', globaux, win);
chargerScript('js/pratiques/ensembles-cibles.js', globaux, win);
chargerScript('js/vue-simple-donnees.js', globaux, win);
win.EditeurCibles = { confirmerRetraits: async () => true };   // aucune cible retirée dans ce banc
chargerScript('js/wizard-pratique-v2.js', globaux, win);

const suivante = (etape, r) => win.obtenirEtapeSuivante(etape, r);
const famille = (p) => REG.familleDeduiteDeLaPratique(p);

function verdict(reponses) {
    win.wizardState.modeEdition = false;
    win.wizardState.pratiqueId = null;
    win.wizardState.historique = ['entree-pratique'];
    win.wizardState.reponses = reponses;
    const etape = win.ETAPES_WIZARD.verdict;
    return { titre: etape.titre, html: win.genererContenuEtape(etape) };
}

let _n = 0;
async function creer(reponses) {
    win.wizardState.reponses = { nom: 'Pratique fictive ' + (++_n), ...reponses };
    win.wizardState.pratiqueId = null;
    win.wizardState.modeEdition = false;
    win.wizardState.historique = [];
    const avant = store.length;
    refus.length = 0;
    await win.creerPratiqueV2();
    if (store.length <= avant) throw new Error('création refusée : ' + (refus.join(' | ') || 'sans message'));
    return store[store.length - 1];
}

async function reenregistrer(id, changer) {
    win.wizardState.reponses = {};
    win.wizardState.pratiqueId = id;
    win.wizardState.modeEdition = true;
    win.wizardState.historique = [];
    win.chargerPratiqueExistante(id);
    if (changer) changer(win.wizardState.reponses);
    await win.creerPratiqueV2();
    return store.find(p => p.id === id);
}

/** Ce dont le calcul d'une pratique dépend : tout sauf l'identité et les dates. */
const calcul = (p) => JSON.parse(JSON.stringify({ type: p.type, variante: p.variante, configuration: p.configuration,
    calcul_note: p.calcul_note, reglesSpeciales: p.reglesSpeciales, jetons: p.jetons }));

const CUMUL = { porteEntree: 'decrire', constructionNote: 'cumul' };
const OBJECTIFS = { porteEntree: 'decrire', constructionNote: 'objectifs' };

beforeEach(() => { store = []; });

describe('A · les routes : trois portes, deux branches', () => {
    it('l\'entrée offre trois portes, dans l\'ordre validé', () => {
        const champ = win.ETAPES_WIZARD['entree-pratique'].champs.find(c => c.id === 'porteEntree');
        expect(champ.options.map(o => o.value)).toEqual(['modele', 'famille', 'decrire']);
        expect(suivante('entree-pratique', { porteEntree: 'modele' })).toBe('choix-modele');
        expect(suivante('entree-pratique', { porteEntree: 'famille' })).toBe('choix-famille');
        expect(suivante('entree-pratique', { porteEntree: 'decrire' })).toBe('construction-note');
    });

    it('la question 1 ouvre la branche du cumul, celle des objectifs, ou la question unique', () => {
        expect(suivante('construction-note', { constructionNote: 'cumul' })).toBe('reprise-production');
        expect(suivante('construction-note', { constructionNote: 'objectifs' })).toBe('decision-objectif');
        expect(suivante('construction-note', { constructionNote: 'pas-certain' })).toBe('geste-evaluation');
    });

    it('« je ne suis pas certain » : UNE question, qui rejoint l\'une des deux branches (jamais d\'impasse)', () => {
        expect(suivante('geste-evaluation', { constructionNote: 'pas-certain', gesteEvaluation: 'points' })).toBe('reprise-production');
        expect(suivante('geste-evaluation', { constructionNote: 'pas-certain', gesteEvaluation: 'seuil' })).toBe('decision-objectif');
        for (const morte of ['sous-questions-guidees', 'departage-pratique', 'calcul-note-finale', 'voie-rapide']) {
            expect(win.ETAPES_WIZARD[morte]).toBeUndefined();
        }
        expect(win._infererFamilleComportementale).toBeUndefined();
        expect(win._etapeApresInference).toBeUndefined();
    });

    it('la branche du cumul : reprise, résultats, verdict, réglages', () => {
        const r = { ...CUMUL, repriseOfferte: 'oui', resultatsQuiComptent: 'meilleurs' };
        expect(suivante('reprise-production', r)).toBe('resultats-comptes');
        expect(suivante('resultats-comptes', r)).toBe('verdict');
        expect(suivante('verdict', r)).toBe('reglages-cumul');
        expect(suivante('reglages-cumul', r)).toBe('echelle-performance');
        expect(suivante('reglages-cumul', { ...r, resultatsQuiComptent: 'tous' })).toBe('regles-sommative');
    });

    it('la branche des objectifs : la décision, le verdict, puis la configuration de la pratique nommée', () => {
        expect(suivante('decision-objectif', OBJECTIFS)).toBe('verdict');
        expect(suivante('verdict', { ...OBJECTIFS, decisionObjectif: 'specifications' })).toBe('config-specifications');
        expect(suivante('verdict', { ...OBJECTIFS, decisionObjectif: 'denotation' })).toBe('config-denotation');
        // « Par standards » : la question 3 du cumul, avec ses seules réponses « meilleurs » et « récents ».
        expect(suivante('verdict', { ...OBJECTIFS, decisionObjectif: 'cibles' })).toBe('niveau-retenu-cibles');
        const champ = win.ETAPES_WIZARD['niveau-retenu-cibles'].getChampsDynamiques({}).find(c => c.id === 'niveauRetenuCibles');   // ↻ 1.320 : l'étape porte aussi les jetons de délai
        expect(champ.options.map(o => o.value).sort()).toEqual(['meilleurs', 'recents']);
        expect(win.ETAPES_WIZARD['niveau-retenu-cibles'].titre).toBe(win.ETAPES_WIZARD['resultats-comptes'].titre);
        expect(suivante('niveau-retenu-cibles', {})).toBe('config-cibles');
    });

    it('« Je sais ce que je veux » : chaque carte mène aux réglages sans passer par le verdict', () => {
        const porte = { porteEntree: 'famille' };
        expect(suivante('choix-famille', { ...porte, familleChoisie: 'cumulative' })).toBe('reglages-cumul');
        expect(suivante('choix-famille', { ...porte, familleChoisie: 'hybride' })).toBe('reprise-production');
        expect(suivante('resultats-comptes', { ...porte, familleChoisie: 'hybride' })).toBe('reglages-cumul');
        expect(suivante('choix-famille', { ...porte, familleChoisie: 'alternative' })).toBe('choix-alternative');
        expect(suivante('choix-alternative', { ...porte, familleChoisie: 'alternative', decisionObjectif: 'denotation' })).toBe('config-denotation');
    });
});

describe('B · la déduction et les verdicts', () => {
    const TITRE = { sommative: 'Ta pratique est cumulative', standards: 'Ta pratique est hybride' };
    const CAS = [
        ['non', 'tous', 'sommative', null],
        ['non', 'recents', 'standards', 'Ta règle ne retient que certains résultats.'],
        ['non', 'meilleurs', 'standards', 'Ta règle ne retient que certains résultats.'],
        ['oui', 'tous', 'standards', 'Tu offres une possibilité de reprise.'],
        ['oui', 'recents', 'standards', 'Tu offres une possibilité de reprise, et ta règle ne retient que certains résultats.'],
        ['oui', 'meilleurs', 'standards', 'Tu offres une possibilité de reprise, et ta règle ne retient que certains résultats.']
    ];
    for (const [reprise, regle, cle, motif] of CAS) {
        it(`reprise « ${reprise} » + résultats « ${regle} » → ${cle === 'sommative' ? 'cumulative' : 'hybride'}`, () => {
            const v = verdict({ ...CUMUL, repriseOfferte: reprise, resultatsQuiComptent: regle });
            expect(v.titre).toBe(TITRE[cle]);
            if (cle === 'sommative') {
                expect(v.html).toContain('Tous les résultats comptent et aucun résultat n\'est repris. C\'est la notation habituelle : la note s\'obtient par cumul.');
            } else {
                expect(v.html).toContain('La note s\'obtient encore par cumul, mais le résultat d\'une production n\'est pas définitif.');
                expect(v.html).toContain('>' + motif + '<');
            }
        });
    }

    it('la famille du verdict est celle que la règle du registre lit sur la pratique CRÉÉE', async () => {
        for (const [reprise, regle, cle] of CAS) {
            const p = await creer({ ...CUMUL, repriseOfferte: reprise, resultatsQuiComptent: regle, inscription: 'points', echelleId: 'ech1' });
            expect(famille(p).cle, `${reprise}/${regle}`).toBe(cle);
        }
    });

    it('les trois verdicts de la branche des objectifs : la phrase commune, puis la raison de la pratique', () => {
        const commune = 'Ta pratique est une pratique alternative de notation (PAN) : la note ne s\'obtient pas par cumul de points.';
        const attendus = {
            specifications: 'Chaque tâche est acceptable ou pas encore acceptable, et la note dépend du nombre de tâches acceptables.',
            cibles: 'Tu situes l\'étudiant·e sur une échelle de niveaux pour chaque cible, et la note se construit d\'après les niveaux que l\'étudiant·e a démontrés pour chaque cible.',
            denotation: 'Tu donnes une rétroaction sans chiffre pendant le trimestre, et tu poses toi-même la note du cours à la fin.'
        };
        for (const [type, raison] of Object.entries(attendus)) {
            const v = verdict({ ...OBJECTIFS, decisionObjectif: type });
            expect(v.html).toContain(commune);
            expect(v.html).toContain(raison);
            // Le titre nomme la pratique par son nom de la liste unique (registre), jamais par un nom réécrit.
            expect(v.titre.toLowerCase()).toContain(REG.nomDeLaFamille(type).toLowerCase());
        }
    });

    it('chaque verdict porte la phrase de retour aux questions, et aucun ne dit « 60 % »', () => {
        const tous = CAS.map(([reprise, regle]) => ({ ...CUMUL, repriseOfferte: reprise, resultatsQuiComptent: regle }))
            .concat(['specifications', 'cibles', 'denotation'].map(t => ({ ...OBJECTIFS, decisionObjectif: t })));
        expect(tous).toHaveLength(9);
        for (const r of tous) {
            const v = verdict(r);
            expect(v.html).toContain('Si ce nom ne décrit pas ce que tu veux faire, tu peux revenir aux questions et changer une réponse.');
            expect(v.titre + v.html).not.toMatch(/60\s*%|\bseuil de réussite\b/);
        }
    });

    it('en création, le verdict n\'a pas de bouton : « Précédent » ramène aux questions', () => {
        expect(verdict({ ...CUMUL, repriseOfferte: 'non', resultatsQuiComptent: 'tous' }).html).not.toContain('wizardV2RevenirAuxQuestions');
    });
});

describe('C · l\'écriture : chaque réponse écrit un champ que la fiche lit déjà', () => {
    it('cumulative en points : le type cumulatif, `configuration.inscription`, aucune reprise', async () => {
        const p = await creer({ ...CUMUL, repriseOfferte: 'non', resultatsQuiComptent: 'tous', inscription: 'points', reglesSommatives: ['aucune'] });
        expect(p.type).toBe('sommative');
        expect(p.configuration.inscription).toBe('points');
        expect(win.VueSimpleDonnees.enPoints(p)).toBe(true);
        expect(p.jetons).toEqual({ actif: false });
    });

    it('« En niveaux » n\'écrit pas le champ : c\'est la case « En points » décochée de la fiche', async () => {
        const p = await creer({ ...CUMUL, repriseOfferte: 'non', resultatsQuiComptent: 'tous', inscription: 'niveaux' });
        expect('inscription' in p.configuration).toBe(false);
        expect(win.VueSimpleDonnees.enPoints(p)).toBe(false);
    });

    it('la reprise écrit le bloc de jetons de la fiche (écrivain de la vue simple) et le nombre répondu', async () => {
        const p = await creer({ ...CUMUL, repriseOfferte: 'oui', resultatsQuiComptent: 'tous', inscription: 'points', nombreJetons: 4 });
        expect(p.type).toBe('sommative');
        expect(p.jetons).toEqual({ ...win.VueSimpleDonnees.blocRepriseDeclaree(), nombreReprise: 4 });   // jetons séparés (7 déc. 2026) : le nombre de reprises, aucun délai
        expect(famille(p).hybrideParReprises).toBe(true);
    });

    it('la règle écrit `portfolio.methodeSelection` et le nombre à retenir, sous le type qui sélectionne', async () => {
        const recents = await creer({ ...CUMUL, repriseOfferte: 'non', resultatsQuiComptent: 'recents', nbArtefactsRetenus: 4, echelleId: 'ech1' });
        expect(recents.type).toBe('standards');
        expect(recents.configuration.portfolio.methodeSelection).toBe('derniers');
        expect(recents.configuration.portfolio.nombreARetenir).toBe(4);
        const meilleurs = await creer({ ...CUMUL, repriseOfferte: 'non', resultatsQuiComptent: 'meilleurs', echelleId: 'ech1' });
        expect(meilleurs.configuration.portfolio.methodeSelection).toBe('meilleurs');
    });

    it('« Par standards » : « récents » écrit `niveauRetenu`, « meilleurs » n\'écrit rien (c\'est la lecture par défaut)', async () => {
        const NC = win.NoteCibles;
        const CIBLES = [{ id: 'cib-a', etiquette: 'Analyser un texte', enonce: 'Analyser un texte fictif.', poids: '1', terminale: false, criteres: [] }];
        const cible = () => {
            win.wizardState.echelleDeDepart = win.EnsemblesCibles.echelleDeDepart('ECH-depart');
            return { ...OBJECTIFS, decisionObjectif: 'cibles', ciblesStandards: JSON.parse(JSON.stringify(CIBLES)), echelleId: 'ECH-depart', niveauSansDonnee: '0' };
        };
        const recents = await creer({ ...cible(), niveauRetenuCibles: 'recents' });
        expect(recents.type).toBe('cibles');
        expect(recents.configuration.niveauRetenu).toBe(NC.REGLES_RETENU.RECENT);
        const meilleurs = await creer({ ...cible(), niveauRetenuCibles: 'meilleurs' });
        expect('niveauRetenu' in meilleurs.configuration).toBe(false);
        expect(NC.lireRegleRetenu(meilleurs.configuration)).toBe(NC.REGLES_RETENU.MEILLEUR);
    });

    it('les deux autres pratiques alternatives gardent leur type', async () => {
        expect((await creer({ ...OBJECTIFS, decisionObjectif: 'specifications' })).type).toBe('specifications');
        expect((await creer({ ...OBJECTIFS, decisionObjectif: 'denotation' })).type).toBe('denotation');
    });

    it('aucun champ neuf : une pratique créée n\'a que des clés que la fiche ou le moteur lisaient déjà', async () => {
        const p = await creer({ ...CUMUL, repriseOfferte: 'oui', resultatsQuiComptent: 'meilleurs', inscription: 'points', nombreJetons: 2, echelleId: 'ech1' });
        const cles = Object.keys(p).concat(Object.keys(p.configuration)).join(' ');
        for (const reponse of ['porteEntree', 'constructionNote', 'gesteEvaluation', 'repriseOfferte', 'resultatsQuiComptent',
            'decisionObjectif', 'familleChoisie', 'niveauRetenuCibles', 'nombreJetons', '_aOuverture', '_regleDuBlocSelection']) {
            expect(cles).not.toContain(reponse);
        }
    });
});

const ENREGISTREES = () => [
    { id: 'p-cum', nom: 'Cumulative fictive', type: 'sommative', variante: 'classique', pratiques: ['SOM'], dansBibliotheque: true,
        configuration: { inscription: 'points' }, calcul_note: { methode: 'moyenne_ponderee' }, reglesSpeciales: ['aucune'], jetons: { actif: false } },
    { id: 'p-hyb', nom: 'Hybride fictive', type: 'standards', variante: 'n-meilleurs', pratiques: ['STD'], dansBibliotheque: true,
        configuration: { approcheEvaluation: 'par-artefacts', echelleId: 'ech1', grilleId: null,
            portfolio: { nombreARetenir: 5, methodeSelection: 'meilleurs', minimumCompletion: 4 } },
        calcul_note: { methode: 'conversion_niveaux' },
        jetons: { actif: true, nombre: 3, delaiDuree: 5, delaiSurReprise: true, repriseOriginale: 'archiver', cibleeActif: true, cibleePlafond: '' } },
    { id: 'p-rep', nom: 'Cumulative à reprises', type: 'sommative', variante: 'classique', pratiques: ['SOM'], dansBibliotheque: true,
        configuration: {}, calcul_note: { methode: 'moyenne_ponderee' }, reglesSpeciales: ['aucune'],
        jetons: { actif: true, nombre: 2, delaiDuree: 2, delaiSurReprise: false, repriseOriginale: 'archiver', cibleeActif: true, cibleePlafond: '' } },
    { id: 'p-tous', nom: 'Sélection éteinte', type: 'standards', variante: 'n-meilleurs', pratiques: ['STD'], dansBibliotheque: true,
        configuration: { approcheEvaluation: 'par-artefacts', echelleId: 'ech1', grilleId: null,
            portfolio: { nombreARetenir: 7, methodeSelection: 'tous', minimumCompletion: 3 } },
        calcul_note: { methode: 'conversion_niveaux' }, jetons: { actif: false } },
    // Une règle que le moteur connaît et que les trois réponses ne nomment pas : elle ne doit pas être réécrite.
    { id: 'p-rm', nom: 'Récents puis meilleurs', type: 'standards', variante: 'n-meilleurs', pratiques: ['STD'], dansBibliotheque: true,
        configuration: { approcheEvaluation: 'par-artefacts', echelleId: 'ech1', grilleId: null,
            portfolio: { nombreARetenir: 4, methodeSelection: 'recents-meilleurs', minimumCompletion: 3 } },
        calcul_note: { methode: 'conversion_niveaux' }, jetons: { actif: false } },
    // Des jetons actifs SANS nombre inscrit : une réponse inchangée ne doit pas en poser un.
    { id: 'p-jet', nom: 'Reprises sans nombre', type: 'sommative', variante: 'classique', pratiques: ['SOM'], dansBibliotheque: true,
        configuration: {}, calcul_note: { methode: 'moyenne_ponderee' }, reglesSpeciales: ['aucune'], jetons: { actif: true } },
    // Deux blocs réglés dans la fiche. Leurs poids sont ceux que l'assistant relit des modalités du banc (65 et 35) :
    // l'assistant reconstruit ce bloc depuis les modalités, avant ce lot déjà (trouvaille du rapport du 4 déc.).
    { id: 'p-deux', nom: 'Deux blocs fictifs', type: 'standards', variante: 'n-meilleurs', pratiques: ['STD'], dansBibliotheque: true,
        configuration: { approcheEvaluation: 'par-artefacts', echelleId: 'ech1', grilleId: null,
            portfolio: { nombreARetenir: 3, methodeSelection: 'meilleurs', minimumCompletion: 3 },
            categories: { actif: true, selection: { nombreARetenir: 3, ponderation: 65, regle: 'recents' },
                obligatoires: { nombre: 2, ponderation: 35, repartition: 'egales', nonRemise: 'ignoree' } } },
        calcul_note: { methode: 'conversion_niveaux' }, jetons: { actif: false } },
    { id: 'p-spe', nom: 'Spécifications fictives', type: 'specifications', variante: 'bundles', pratiques: ['SPE'], dansBibliotheque: true,
        configuration: { seuilAcceptable: 80, jetons: { activer: true, delai: { nombre: 3, dureeJours: 3 }, reprise: { nombre: 2 } }, modeleBundle: 'sciences' },
        calcul_note: { methode: 'specifications' } }
];

describe('D · la modification : le verdict d\'abord, et la règle 0', () => {
    it('une pratique rouverte se lit par la règle en place : la famille, la reprise, la règle, l\'inscription', () => {
        store = ENREGISTREES();
        const lues = {};
        for (const p of store) {
            win.wizardState.reponses = {}; win.wizardState.pratiqueId = p.id; win.wizardState.modeEdition = true; win.wizardState.historique = [];
            win.chargerPratiqueExistante(p.id);
            lues[p.id] = { ...win.wizardState.reponses, titre: win.ETAPES_WIZARD.verdict.titre, html: win.genererContenuEtape(win.ETAPES_WIZARD.verdict) };
        }
        expect(lues['p-cum']).toMatchObject({ constructionNote: 'cumul', repriseOfferte: 'non', resultatsQuiComptent: 'tous', inscription: 'points', titre: 'Ta pratique est cumulative' });
        expect(lues['p-hyb']).toMatchObject({ repriseOfferte: 'oui', resultatsQuiComptent: 'meilleurs', inscription: 'niveaux', nombreJetons: 3, titre: 'Ta pratique est hybride' });
        expect(lues['p-rep']).toMatchObject({ repriseOfferte: 'oui', resultatsQuiComptent: 'tous', titre: 'Ta pratique est hybride' });
        expect(lues['p-tous']).toMatchObject({ repriseOfferte: 'non', resultatsQuiComptent: 'tous', titre: 'Ta pratique est cumulative' });
        expect(lues['p-spe']).toMatchObject({ constructionNote: 'objectifs', decisionObjectif: 'specifications' });
        // Ouverte sur son verdict (aucun écran traversé) : le bouton du retour aux questions est là.
        expect(lues['p-hyb'].html).toContain('data-action="wizardV2RevenirAuxQuestions"');
    });

    for (const id of ['p-cum', 'p-hyb', 'p-rep', 'p-tous', 'p-rm', 'p-jet', 'p-deux', 'p-spe']) {
        it(`${id} : réenregistrée sans réponse changée, elle garde son calcul`, async () => {
            store = ENREGISTREES();
            const avant = calcul(store.find(p => p.id === id));
            const apres = calcul(await reenregistrer(id));
            // (Retouche du 4 déc. au soir : le bloc `categories` éteint que l'assistant ajoutait à « p-tous » ne s'écrit plus.)
            expect(apres).toEqual(avant);
        });
    }

    it('une réponse changée change SON champ, et rien d\'autre du calcul', async () => {
        store = ENREGISTREES();
        const avant = calcul(store.find(p => p.id === 'p-hyb'));
        const apres = calcul(await reenregistrer('p-hyb', (r) => { r.resultatsQuiComptent = 'recents'; win.obtenirEtapeSuivante('resultats-comptes', r); }));
        expect(apres.configuration.portfolio.methodeSelection).toBe('derniers');
        apres.configuration.portfolio.methodeSelection = avant.configuration.portfolio.methodeSelection;
        expect(apres).toEqual(avant);
    });

    it('deux blocs : changer la règle ne change que la règle du bloc « Sélection », les deux blocs restent', async () => {
        store = ENREGISTREES();
        const avant = calcul(store.find(p => p.id === 'p-deux'));
        const apres = calcul(await reenregistrer('p-deux', (r) => { expect(r.resultatsQuiComptent).toBe('recents'); r.resultatsQuiComptent = 'meilleurs'; }));
        expect(apres.configuration.categories.selection.regle).toBe('meilleurs');
        apres.configuration.categories.selection.regle = 'recents';
        expect(apres).toEqual(avant);
    });

    it('retirer la reprise éteint les jetons par l\'écrivain de la fiche ; la pratique redevient cumulative', async () => {
        store = ENREGISTREES();
        const apres = await reenregistrer('p-rep', (r) => { r.repriseOfferte = 'non'; });
        expect(apres.type).toBe('sommative');
        expect(apres.jetons.actif).toBe(false);
        expect(famille(apres).cle).toBe('sommative');
    });
});

describe('D bis · jetons séparés (7 déc. 2026) : l\'assistant règle le nombre de REPRISES', () => {
    const SANS_MAX = () => ({ id: 'p-vs', nom: 'Hybride de la vue simple', type: 'sommative', variante: 'classique', pratiques: ['SOM'], dansBibliotheque: true,
        configuration: { inscription: 'points' }, calcul_note: { methode: 'moyenne_ponderee' }, reglesSpeciales: ['aucune'],
        jetons: { actif: true, nombreDelai: 0, nombreReprise: null, delaiDuree: 2, delaiSurReprise: false, repriseOriginale: 'archiver', cibleeActif: true, cibleePlafond: '' } });

    // ↻ 1.320 : le champ ne montre plus 1 d'avance, il est vide (« sans les compter »). Le traverser ne change rien ; y
    // écrire 1 est une réponse, qui s'écrit.
    it('une reprise sans maximum, traversée sans toucher au champ (il est vide) : elle reste sans maximum', async () => {
        store = ENREGISTREES().concat([SANS_MAX()]);
        const apres = await reenregistrer('p-vs', (r) => { expect(r.nombreJetons).toBeUndefined(); });
        expect(apres.jetons).toEqual(SANS_MAX().jetons);
    });

    it('une reprise sans maximum où l\'on écrit 1 : un jeton de reprise, et rien d\'autre ne bouge', async () => {
        store = ENREGISTREES().concat([SANS_MAX()]);
        const apres = await reenregistrer('p-vs', (r) => { r.nombreJetons = 1; });
        expect(apres.jetons).toEqual(Object.assign(SANS_MAX().jetons, { nombreReprise: 1 }));
    });

    it('un nombre répondu s\'écrit dans `nombreReprise` ; le délai ne bouge pas', async () => {
        store = ENREGISTREES().concat([SANS_MAX()]);
        const apres = await reenregistrer('p-vs', (r) => { r.nombreJetons = 4; });
        expect(apres.jetons).toEqual(Object.assign(SANS_MAX().jetons, { nombreReprise: 4 }));
    });

    it('le stock : un bloc d\'avant (`nombre: 3`) relu 3 ; changé à 5, la reprise vaut 5 et le délai garde 3', async () => {
        store = ENREGISTREES();
        const apres = await reenregistrer('p-hyb', (r) => { expect(r.nombreJetons).toBe(3); r.nombreJetons = 5; });
        expect(apres.jetons).toMatchObject({ nombre: 3, nombreReprise: 5 });
        expect(apres.jetons.nombreDelai).toBeUndefined();
    });
});

describe('E · aucune autre pratique n\'est touchée', () => {
    it('créer une pratique laisse les pratiques enregistrées octet pour octet', async () => {
        store = ENREGISTREES();
        const avant = JSON.stringify(store);
        const neuve = await creer({ ...CUMUL, repriseOfferte: 'oui', resultatsQuiComptent: 'recents', inscription: 'points', echelleId: 'ech1' });
        expect(neuve).not.toBeNull();
        expect(store).toHaveLength(9);
        expect(JSON.stringify(store.slice(0, 8))).toBe(avant);
    });

    it('modifier une pratique laisse les sept autres octet pour octet', async () => {
        store = ENREGISTREES();
        const restantes = () => JSON.stringify(store.filter(p => p.id !== 'p-hyb'));
        const avant = restantes();
        await reenregistrer('p-hyb', (r) => { r.repriseOfferte = 'non'; r.resultatsQuiComptent = 'tous'; r.inscription = 'points'; });
        expect(restantes()).toBe(avant);
        expect(store).toHaveLength(8);
    });
});

describe('F · les mots : lus à leur source, pas recopiés', () => {
    const src = readFileSync(path.join(racineProjet, 'js/wizard-pratique-v2.js'), 'utf8');
    it('les trois cartes de famille et l\'écran de l\'alternative lisent les mots de la vue simple', () => {
        expect(src.length).toBeGreaterThan(50000);
        expect(tranche(src, 'function _motsVueSimple() {', '\n}')).toContain('window.VueSimple');
        // Aucune des phrases des cartes n'est réécrite dans l'assistant.
        const vueSimple = readFileSync(path.join(racineProjet, 'js/vue-simple.js'), 'utf8');
        expect(vueSimple).toContain('Tu cumules tous les résultats');
        expect(src).not.toContain('Tu cumules tous les résultats');
        expect(src).not.toContain('Tu fixes des objectifs et des seuils');
    });

    it('le vocabulaire : « évaluer », « étudiant·e », « ensemble » dans les textes du parcours', () => {
        const parcours = tranche(src, 'const REPONSES_RESULTATS_QUI_COMPTENT', "id: 'config-denotation'", { longueurMin: 5000 })
            .split('\n').filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
        expect(parcours).not.toMatch(/corrig|forfait|élève|étudiants\b/i);
    });
});

/* ------------------------------------------------------------------------------------------------------------------
   G · RETOUCHE DU 4 DÉC. AU SOIR — LA RÈGLE 0 ÉTENDUE À TOUT L'ENREGISTREMENT
   L'assistant reconstruit l'objet à neuf depuis ses réponses ; relire une pratique en réponses perd ce que la fiche a
   réglé. Mesuré avant la retouche sur ce banc : les poids des deux blocs (70 et 30 → 65 et 35, relus des modalités), le
   nombre et la répartition des obligatoires, les règles de conformité, deux blocs AJOUTÉS à une pratique simple quand
   les modalités les activent, la variante, la date de création, l'auteur et la description vides.
   ------------------------------------------------------------------------------------------------------------------ */
// Le banc riche : des pratiques réglées dans la fiche, avec des valeurs que l'assistant ne montre pas. Noms fictifs.
const MODALITES_RICHES = { utiliserCategories: 'oui', categories: { actif: true, selection: { nombreARetenir: 4, ponderation: 65 }, obligatoires: { nombre: 2, ponderation: 35 } } };
const RICHES = () => [
    { id: 'r-7030', nom: 'Deux blocs 70 et 30', type: 'standards', variante: 'n-meilleurs', pratiques: ['STD'], dansBibliotheque: true,
        auteur: 'Prénom Fictif', etablissement: 'Collège fictif', discipline: '101 Biologie', description: 'Une description fictive.', dateCreation: '2026-10-01T12:00:00.000Z',
        configuration: { approcheEvaluation: 'par-artefacts', echelleId: 'ech1', grilleId: 'gr1', notesFinales: true, productionsExclues: ['A9'],
            portfolio: { nombreARetenir: 6, methodeSelection: 'meilleurs', minimumCompletion: 5, reglesConformite: { actif: true, minimum: 5 } },
            categories: { actif: true, selection: { nombreARetenir: 2, ponderation: 70, regle: 'meilleurs' },
                obligatoires: { nombre: 3, ponderation: 30, repartition: 'ponderation', nonRemise: 'zero' } } },
        calcul_note: { methode: 'conversion_niveaux' }, jetons: { actif: false } },
    { id: 'r-std', nom: 'Sélection réglée dans la fiche', type: 'standards', variante: 'n-meilleurs', pratiques: ['STD'], dansBibliotheque: true,
        auteur: 'Fictif', description: '',
        configuration: { approcheEvaluation: 'par-artefacts', echelleId: 'ech1', grilleId: null, inscription: 'points',
            portfolio: { nombreARetenir: 4, methodeSelection: 'recents', minimumCompletion: 2 } },
        calcul_note: { methode: 'conversion_niveaux' },
        jetons: { actif: true, nombre: 4, delaiDuree: 7, delaiSurReprise: false, repriseOriginale: 'supprimer', cibleeActif: false, cibleePlafond: 'M' } },
    { id: 'r-verrou', nom: 'Cumulative à verrou', type: 'sommative', variante: 'classique', pratiques: ['SOM'], dansBibliotheque: false,
        auteur: 'Prénom Fictif', etablissement: 'Collège fictif', discipline: '201 Mathématique',
        configuration: { conditions_speciales: [{ type: 'double_verrou', condition: { evaluation: 'Examen fictif', comparateur: '<', seuil: 50 }, consequence: { action: 'echec', note_max: 45 } }] },
        calcul_note: { methode: 'moyenne_ponderee' }, reglesSpeciales: ['double_verrou'], jetons: { actif: false } },
    { id: 'r-som-nue', nom: 'Cumulative sans réglage', type: 'sommative', pratiques: ['SOM'], dansBibliotheque: true,
        configuration: {}, calcul_note: { methode: 'moyenne_ponderee' } },
    { id: 'r-spe', nom: 'Spécifications réglées', type: 'specifications', variante: 'bundles', pratiques: ['SPE'], dansBibliotheque: true,
        configuration: { seuilAcceptable: 0, jetons: { activer: true, delai: { nombre: 1, dureeJours: 9, surReprise: true }, reprise: { nombre: 5 } }, modeleBundle: 'sciences',
            typesTravaux: [{ id: 't1', nom: 'Tâche fictive' }], ensembles: [{ note: 80, exigences: { t1: 3 } }] },
        calcul_note: { methode: 'specifications' } },
    { id: 'r-den', nom: 'Dénotation réglée', type: 'denotation', pratiques: ['DEN'], dansBibliotheque: true,
        configuration: { type: 'denotation', modeDEN: 'eliminee', objectifs: [{ id: 'c1', nom: 'Cible fictive 1' }, { id: 'c2', nom: 'Cible fictive 2' }],
            suggestion: { methode: 'mediane' }, echelleId: 'ech1', grilleId: 'gr1' },
        calcul_note: { methode: 'jugement_global' }, jetons: { actif: false } }
];

describe('G · la règle 0 étendue : rouvrir et réenregistrer sans réponse changée ne réécrit AUCUN champ', () => {
    beforeEach(() => { modalites = {}; });
    const copie = (v) => JSON.parse(JSON.stringify(v));

    for (const [nom, mod] of [['modalités vides', {}], ['modalités qui activent deux blocs à 65 et 35', MODALITES_RICHES]]) {
        for (const id of RICHES().map(p => p.id)) {
            it(`${id}, ${nom} : l'objet enregistré est identique, champ pour champ`, async () => {
                modalites = mod;
                store = RICHES();
                const avant = copie(store.find(p => p.id === id));
                const apres = await reenregistrer(id);
                expect(refus).toEqual([]);
                expect(apres).toEqual(avant);
                expect(Object.keys(apres).sort()).toEqual(Object.keys(avant).sort());   // ni champ ajouté, ni champ vidé
            });
        }
    }

    it('deux blocs à 70 et 30 : les poids, la configuration ET LA NOTE restent ; à 65 et 35 la note aurait changé', async () => {
        // Le vrai calcul (banc d'équivalence du 28 nov.), sur la configuration d'avant puis sur celle d'après.
        const notes = (configuration) => {
            const calcul = monterLeCas({ corpus: 'ART', configuration });
            return Object.keys(ELEVES).map(da => { const d = calcul.calculerDetailsNoteFinale(da); return d ? d.noteFinale : null; });
        };
        const configuration = { type: 'standards', approcheEvaluation: 'par-artefacts', echelleId: 'ech1', grilleId: null, notesFinales: true,
            portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 3, minimumCompletion: 6, reglesConformite: { actif: false } },
            categories: { actif: true, selection: { nombreARetenir: 2, ponderation: 70 }, obligatoires: { ponderation: 30 } } };
        modalites = MODALITES_RICHES;
        store = [{ id: 'r-banc', nom: 'Deux blocs du banc', type: 'standards', pratiques: ['STD'], dansBibliotheque: true,
            configuration: copie(configuration), calcul_note: { methode: 'conversion_niveaux' }, jetons: { actif: false } }];
        const apres = await reenregistrer('r-banc');
        expect(refus).toEqual([]);
        expect(apres.configuration.categories.selection.ponderation).toBe(70);
        expect(apres.configuration.categories.obligatoires.ponderation).toBe(30);
        expect(apres.configuration).toEqual(configuration);
        const avant = notes(configuration);
        expect(avant.some(n => typeof n === 'number')).toBe(true);
        expect(notes(apres.configuration)).toEqual(avant);
        // Le témoin de sensibilité : la reconstruction d'avant la retouche (65 et 35) change la note d'au moins un·e étudiant·e.
        const reconstruite = copie(configuration);
        reconstruite.categories.selection.ponderation = 65; reconstruite.categories.obligatoires.ponderation = 35;
        expect(notes(reconstruite)).not.toEqual(avant);
    });

    it('une réponse changée sur la pratique à 70 et 30 change SON champ ; les poids et le reste ne bougent pas', async () => {
        modalites = MODALITES_RICHES;
        store = RICHES();
        const avant = copie(store.find(p => p.id === 'r-7030'));
        const apres = copie(await reenregistrer('r-7030', (r) => { r.resultatsQuiComptent = 'recents'; }));
        expect(apres.configuration.categories.selection.regle).toBe('recents');
        apres.configuration.categories.selection.regle = 'meilleurs';
        expect(apres).toEqual(avant);
    });

    it('le verrou garde ses valeurs quand on change autre chose (le nom), et le nom changé s\'écrit', async () => {
        store = RICHES();
        const avant = copie(store.find(p => p.id === 'r-verrou'));
        const apres = copie(await reenregistrer('r-verrou', (r) => { r.nom = 'Cumulative renommée'; }));
        expect(apres.nom).toBe('Cumulative renommée');
        apres.nom = avant.nom;
        expect(apres).toEqual(avant);
    });

    it('une pratique NEUVE n\'a pas de témoin : elle s\'écrit comme avant la retouche', async () => {
        const neuve = await creer({ ...CUMUL, repriseOfferte: 'non', resultatsQuiComptent: 'tous', inscription: 'points' });
        expect(neuve.type).toBe('sommative');
        expect(neuve.configuration.inscription).toBe('points');
    });
});
