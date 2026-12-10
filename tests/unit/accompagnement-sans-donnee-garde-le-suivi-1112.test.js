/**
 * #1112 (10 déc. 2026) — retour de l'orthopédagogue (CoP du 19 oct.) : « J'ai pas de profil élève. Où est-ce qu'on peut
 * voir le suivi ? » Sur un service, sans évaluation ni présence, `genererSectionAccompagnement` rendait tôt ses trois
 * cartes « En attente de données » et sautait le bouton « Confidentiel », l'historique des interventions et
 * « + Nouvelle intervention ». Ils paraissent maintenant aussi sans donnée ; les trois cartes ne changent pas.
 * Banc : les modules réels du profil (le patron de #1197), un élève sans aucune donnée, une intervention documentée.
 */
import { describe, it, expect } from 'vitest';
import { monter, storeBase, clone } from './_helpers/bac-suivi.js';

const DA = '2000001';
const MODULES = ['js/interpretation-config.js', 'js/contexte-qualification.js', 'js/pratiques/pratique-configurable.js',
    'js/pratiques/pratique-registre.js', 'js/pratiques/pratique-manager.js', 'js/pratiques/pratique-sommative.js',
    'js/pratiques/pratique-pan-standards.js', 'js/pratiques/pratique-pan-specifications.js', 'js/pratiques/denotation-jugements.js',
    'js/portfolio.js', 'js/indices.js', { chemin: 'js/saisie-presences.js', internes: [] }, 'js/profil-etudiant-actions.js',
    'js/profil-etudiant-calculs.js', 'js/profil-etudiant-helpers.js', 'js/profil-etudiant-rapport.js',
    { chemin: 'js/profil-etudiant-sections-affichage.js', internes: ['genererSectionAccompagnement'] }, 'js/snapshots.js'];
const OBJETS_EXPORTES = ['PratiqueManager', 'denotationJugements', 'modalitesEvaluation', 'profilActuelDA', 'etudiantsListeCache', 'PRATIQUE_DEFAUT', 'SEUILS_PAR_DEFAUT', '__audit'];
const INTERVENTION = { id: 'INT_BANC', date: '2026-10-15', type: 'individuel', titre: 'Rencontre de lecture', niveauRai: 3, etudiants: [DA], statut: 'completee' };

function banc(interventions) {
    const store = storeBase();
    store.test_groupeEtudiants = store.test_groupeEtudiants.filter((e) => e.da === DA);
    let win = null;
    const classe = (nom) => function (config) { return new win[nom](config); };
    const b = monter(store, {
        modules: MODULES, objetsExportes: OBJETS_EXPORTES, aujourdhui: '2026-10-20',
        globaux: {
            PratiqueConfigurable: classe('PratiqueConfigurable'), PratiqueSommative: classe('PratiqueSommative'), PratiquePANStandards: classe('PratiquePANStandards'),
            obtenirEcheanceEffective: (p) => ({ date: p.dateEcheance || null, assignee: true }),
            resoudreModeleParId: () => null,
            obtenirInterventionsEtudiant: () => clone(interventions), aDesInfosConfidentielles: () => false,
            obtenirTermeProduction: (c) => (c === 'pluriel' ? 'productions' : 'production'),
            accordTermeProduction: (m, n) => (m === 'evalue' ? (n > 1 ? 'évaluées' : 'évaluée') : m)
        }
    });
    win = b.win;
    const html = b.interne['profil-etudiant-sections-affichage.js'].genererSectionAccompagnement(DA);
    b.restaurerHorloge();
    return html;
}

describe('#1112 — sans aucune donnée, le profil montre encore le suivi de l’élève', () => {
    it('les trois cartes d’attente restent ; « Confidentiel », l’historique et « + Nouvelle intervention » paraissent', () => {
        const html = banc([INTERVENTION]);
        expect(html, 'garde : le banc doit être dans le cas « aucune donnée »').toContain('En attente de données');
        expect(html).toContain('data-action="ouvrirModalConfidentiel"');
        expect(html).toContain('HISTORIQUE (1 intervention)');
        expect(html).toContain('Rencontre de lecture');
        expect(html).toContain('data-action="naviguerVersNouvelleIntervention"');
    });
    it('sans intervention : la phrase « Aucune intervention documentée » et le bouton pour en créer une', () => {
        const html = banc([]);
        expect(html).toContain('Aucune intervention documentée.');
        expect(html).toContain('+ Nouvelle intervention');
    });
});
