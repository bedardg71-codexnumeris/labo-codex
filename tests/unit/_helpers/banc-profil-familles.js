/**
 * LE BANC DU PROFIL SELON LA FAMILLE (30 déc. 2026, #1419 et #1420) : un groupe fictif de trois, une pratique au choix
 * (« Par standards », hybride, cumulative), sur les modules RÉELS : le registre, les moteurs, les indices, le profil.
 */
import { monter, storeBase, clone } from './bac-suivi.js';
import { fonctionsDeLEchelle } from './moteur-cibles.js';

const ALICE = '2000001', BOREAL = '2000002', CHLOE = '2000003';
const ENS = 'ENS1';
const ECHELLE = { id: 'ECH', nom: 'Échelle du banc', seuilSuffisance: '2', seuilMaitrise: '3', niveaux: [
    { code: '0', nom: 'Sans donnée', min: 0, max: 12.49, valeurCalcul: 0 }, { code: '1', nom: 'En apprentissage', min: 12.5, max: 37.49, valeurCalcul: 25 },
    { code: '2', nom: 'Presque', min: 37.5, max: 62.49, valeurCalcul: 50 }, { code: '3', nom: 'Acquis', min: 62.5, max: 87.49, valeurCalcul: 75 },
    { code: '4', nom: 'Avancé', min: 87.5, max: 100, valeurCalcul: 100 }] };
const CIBLES = [
    { id: 'cib-a', etiquette: 'La lecture analytique', enonce: 'Analyser un texte.', poids: 1, terminale: false, criteres: [] },
    { id: 'cib-b', etiquette: 'La structure', enonce: 'Organiser un propos.', poids: 1, terminale: false, criteres: [] }];
const prod = (i, extra) => Object.assign({ id: 'P' + i, titre: 'Travail ' + i, description: 'Travail ' + i, type: 'travail', ponderation: 10,
    dateEcheance: '2026-02-' + String(i).padStart(2, '0'), coursId: 'GC1' }, extra || {});
const copie = (da, i, note = 80, extra) => Object.assign({ id: 'E-' + da + '-' + i, etudiantDA: da, productionId: 'P' + i, noteFinale: note, niveauFinal: '3',
    echelleId: 'ECH', ponderationCouverte: 100, verrouillee: true, coursId: 'GC1', groupe: '01', dateEvaluation: `2026-03-${String(i).padStart(2, '0')}T12:00:00.000Z`,
    statutIntegrite: 'recevable', statutRemise: 'evalue', criteres: [] }, extra || {});
let n = 0;
const I = (da, cibleId, niveau, extra) => Object.assign({ id: 'I' + (++n), type: 'inscription', da, ensembleId: ENS, cibleId, niveau,
    echelleId: niveau === null ? null : 'ECH', date: '2026-03-01', horodatage: '2026-03-01T12:00:00.000Z', productionId: 'P1',
    noteBreve: niveau === null ? 'une remarque' : '', criteres: [] }, extra || {});
const annuler = (i) => ({ id: 'A' + (++n), type: 'annulation', inscriptionId: i.id, da: i.da, ensembleId: i.ensembleId, cibleId: i.cibleId,
    date: '2026-03-02', horodatage: '2026-03-02T13:00:00.000Z', raison: '' });

const PRATIQUES = {
    cibles: { type: 'cibles', ensembleCiblesId: ENS, echelleId: 'ECH', niveauSansDonnee: '0' },
    standards: { type: 'standards', approcheEvaluation: 'par-artefacts', echelleId: 'ECH', grilleId: 'G1', notesFinales: false,
        portfolio: { utiliser: true, nombreARetenir: 6, minimumCompletion: 1, methodeSelection: 'meilleurs', reglesConformite: { actif: false } } },
    sommative: { type: 'sommative', echelleId: 'ECH' }
};
const METHODES = { cibles: 'niveaux_par_cible', standards: 'conversion_niveaux', sommative: 'moyenne_ponderee' };

const AFFICHAGE = 'profil-etudiant-sections-affichage.js';
const MODULES = ['js/etudiants.js', 'js/interpretation-config.js', 'js/contexte-qualification.js', 'js/pratiques/ensembles-cibles.js',
    'js/pratiques/inscriptions-cibles.js', 'js/pratiques/note-cibles.js', 'js/pratiques/pratique-configurable.js',
    'js/pratiques/pratique-registre.js', 'js/pratiques/pratique-manager.js', 'js/pratiques/pratique-sommative.js',
    'js/pratiques/pratique-pan-standards.js', 'js/pratiques/pratique-pan-specifications.js', 'js/pratiques/denotation-jugements.js',
    'js/date-en-lettres.js', 'js/pratiques/criteres-du-cours.js', 'js/pratiques/objectifs-des-criteres.js', 'js/pratiques/objet-suivi.js', 'js/profil-forces-defis.js',
    { chemin: 'js/graphiques-progression.js', internes: ['obtenirDonneesCriteres', 'creerGraphiqueCriteres'] },
    'js/portfolio.js', 'js/indices.js', 'js/snapshots.js', { chemin: 'js/saisie-presences.js', internes: [] }, 'js/profil-etudiant-actions.js',
    'js/profil-etudiant-calculs.js', 'js/profil-etudiant-helpers.js', 'js/profil-cibles.js', 'js/profil-etudiant-rapport.js', 'js/constats.js', 'js/constats-affichage.js', 'js/moyenne-du-groupe.js',
    { chemin: 'js/' + AFFICHAGE, internes: ['genererSectionMobilisationEngagement', 'genererSectionProductions', 'genererSectionAccompagnement',
        '_genererNoteSessionSommative', '_comptesDesJetons', '_genererBlocGestionJetons', '_sectionsProfilVisibles', '_resoudreSectionProfil',
        '_progressionParCritereHTML', '_genererGraphiqueCriteresHTML', '_ligneCeQuiManqueAuContexte', '_carteDesConstats', '_celluleNoteProfil', '_progressionRepliee', '_lirePrefsProfil'] },
    { chemin: 'js/tableau-bord-apercu.js', internes: ['afficherAlerteNonParticipation'] }];
const OBJETS = ['PratiqueManager', 'denotationJugements', 'modalitesEvaluation', 'profilActuelDA', 'etudiantsListeCache', 'PRATIQUE_DEFAUT',
    'SEUILS_PAR_DEFAUT', '__audit', 'EnsemblesCibles', 'InscriptionsCibles', 'NoteCibles', 'ProfilCibles', 'ProductionDiagnostique'];

/** Un groupe de trois ; Alice est évaluée sur P1, sauf avis contraire : c'est ce qui permet de juger la non-participation. */
function banc(type, { inscriptions = [], copies = [copie(ALICE, 1)], productions = [prod(1), prod(2)], globaux = {}, configuration = {}, cibles = CIBLES, echelle = ECHELLE } = {}) {
    const store = storeBase();
    store.test_groupesCours[0].pratiqueId = 'prat';
    store.test_pratiquesConfigurables = [{ id: 'prat', nom: 'Pratique du banc', type, calcul_note: { methode: METHODES[type] }, dansBibliotheque: true,
        configuration: Object.assign(clone(PRATIQUES[type]), configuration) }];
    store.test_echellesTemplates = [clone(echelle)];
    store.test_ensemblesCibles = [{ id: ENS, coursId: null, cibles: clone(cibles) }];
    store.test_inscriptionsCibles = clone(inscriptions);
    store.test_productions = clone(productions);
    store.test_evaluationsSauvegardees = clone(copies);
    const insertions = [];
    let win = null;
    const classe = (nom) => function (config) { return new win[nom](config); };
    const modele = (type_, id) => clone((store['test_' + (type_ === 'echelle' ? 'echellesTemplates' : 'grillesTemplates')] || []).find(m => m && m.id === id) || null);
    const b = monter(store, { modules: MODULES, objetsExportes: OBJETS, aujourdhui: '2026-05-15',
        elements: { 'carte-indicateurs-acpe': { querySelector: () => null, insertAdjacentHTML: (ou, html) => { insertions.push(html); } } },
        globaux: Object.assign({
            PratiqueConfigurable: classe('PratiqueConfigurable'), PratiqueSommative: classe('PratiqueSommative'), PratiquePANStandards: classe('PratiquePANStandards'),
            valeurNumeriqueDuNiveau: fonctionsDeLEchelle().valeurNumeriqueDuNiveau,
            obtenirEcheanceEffective: (p) => ({ date: p.dateEcheance || null, assignee: true }),
            resoudreModeleParId: modele, obtenirEchelleResolue: (id) => modele('echelle', id),
            obtenirInterventionsEtudiant: () => [], aDesInfosConfidentielles: () => false, obtenirStatutJetonsEtudiant: () => ({}),
            obtenirTermeProduction: (c, maj) => { const t = c === 'pluriel' ? 'artefacts' : 'artefact'; return maj ? t[0].toUpperCase() + t.slice(1) : t; },
            accordTermeProduction: (mot, nb) => ({ meilleur: nb > 1 ? 'meilleurs' : 'meilleur', recent: nb > 1 ? 'récents' : 'récent', tous: nb > 1 ? 'tous' : 'tout' }[mot] || mot)
        }, globaux) });
    win = b.win;
    win.calculerEtStockerIndicesCP();
    store.test_indicesAssiduite = { sommatif: { [ALICE]: 1, [BOREAL]: 1, [CHLOE]: 1 } };   // présent·es à tout : l'assiduité est connue
    return Object.assign(b, { store, insertions, indices: (da) => win.calculerTousLesIndices(da), interne: win.__audit[AFFICHAGE],
        alerte: (da) => { win.__audit['tableau-bord-apercu.js'].afficherAlerteNonParticipation([{ da, nom: 'Inventé', prenom: 'Prénom',
            sommatif: { assiduite: 1, completion: 0, performance: 0, nbEvaluations: 0 }, alternatif: { assiduite: 1, completion: 0, performance: 0 } }]); return insertions.length; } });
}
const texte = (html) => String(html).replace(/<[^>]+>/g, ' ').replace(/[\s\u00A0]+/g, ' ');

export { clone, ALICE, BOREAL, CHLOE, ENS, ECHELLE, CIBLES, PRATIQUES, prod, copie, I, annuler, banc, texte, AFFICHAGE };
