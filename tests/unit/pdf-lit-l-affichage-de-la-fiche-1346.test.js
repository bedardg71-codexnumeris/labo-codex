/**
 * #1346 (Grégoire, 8 déc. 2026, 12 h 00, « Ok ») — « Affichage de la note » : la fiche de la pratique écrit
 * `pratique.affichageNote` (racine) ; le PDF de rétroaction lisait `obtenirConfigPratiqueActive()`, qui rend
 * `configuration`, donc `configuration.affichageNote` (personne ne l'écrit) : sans choix enregistré dans
 * l'évaluation, l'élève recevait la note chiffrée même quand la fiche disait « Niveau de performance ».
 *
 * Décision : le choix de la fiche s'applique, par UNE lecture (`affichageNoteDeLaPratique`, registre) que lisent
 * la fiche, le formulaire d'évaluation, l'aperçu et le PDF. La racine l'emporte ; `configuration` puis `config`
 * servent de repli. Le choix enregistré dans l'évaluation garde la priorité (#882), inchangé.
 *
 *   cd tests && npx vitest run unit/pdf-lit-l-affichage-de-la-fiche-1346.test.js
 *
 * Break-test (8 déc. 2026) : remettre l'ancienne lecture (`obtenirConfigPratiqueActive()` puis `cfg.affichageNote`)
 * rend (b) rouge ; une lecture qui ne regarde que la racine rend (a) rouge au repli.
 */
import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

const g = { db: { getSync: (k, d) => (d !== undefined ? d : null), setSync: () => {}, get: async () => null, set: async () => {} }, cle: (k) => 'test_' + k };
const REG = chargerScript('js/pratiques/pratique-configurable.js', g);
chargerScript('js/pratiques/pratique-registre.js', Object.assign({ PratiqueConfigurable: REG.PratiqueConfigurable }, g), REG);

const PRODUCTIONS = [{ id: 'A1', titre: 'Artefact 1', type: 'artefact-portfolio', categorie: 'selection' }];

// La pratique telle que la fiche l'enregistre : le choix à la racine, la configuration à part.
function pratique(racine, sousConfiguration) {
    const p = { id: 'p1', type: 'sommative', configuration: { categories: {} } };
    if (racine) p.affichageNote = racine;
    if (sousConfiguration) p.configuration.affichageNote = sousConfiguration;
    return p;
}

function niveauxSeulement(prat, choixEvaluation) {
    const w = chargerScript('js/synthese-retroaction-data.js', Object.assign({}, g, {
        designerPratiqueActive: () => ({ donnees: prat }),
        obtenirConfigPratiqueActive: () => prat.configuration,   // la vraie forme : `configuration`, pas la pratique
        affichageNoteDeLaPratique: REG.affichageNoteDeLaPratique,
        obtenirDonneesSelonMode: (k) => (k === 'productions' ? PRODUCTIONS : k === 'evaluationsSauvegardees' ? [{ id: 'E1', etudiantDA: '111', productionId: 'A1', niveauFinal: 'D', noteFinale: 70 }] : []),
        obtenirTrimestreActif: () => ({ id: 'T1', nom: 'A2026' }), obtenirPreference: () => null,
        obtenirEchelleResolue: () => null, evaluationNonRemise: () => false, evaluationTravailEnCours: () => false,
        obtenirEtudiantsCoursActif: () => [], obtenirGroupesCours: () => [],
        travauxStockage: { obtenirAnnotationFichier: () => null }, travauxOutils: { AUTOCOLLANTS: [] },
        calculerDetailsNoteFinale: () => ({ portfolio: { methodeSelection: 'hybride', moyenne: 70, nombreEvalues: 1,
            artefactsRetenus: [{ productionId: 'A1', niveau: 'D', note: 70, bloc: 'selection' }],
            blocs: { selection: { poids: 100, moyenne: 70, repartition: 'egales', termes: [{ note: 70, poids: 1 }], diviseur: 1, contribution: 70 } } } })
    }));
    const ev = { id: 'E1', etudiantDA: '111', productionId: 'A1', grilleId: 'G1', echelleId: 'ECH', niveauFinal: 'D', noteFinale: 70,
        criteres: [{ critereId: 'c1', critereNom: 'Structure', niveauSelectionne: 'D', ponderation: 100 }],
        optionsAffichage: choixEvaluation ? { affichageNote: choixEvaluation } : undefined };
    const note = w.syntheseRetroactionData.construireFeedback(ev, { id: 'F1' }, null).bilan.note;
    expect(note, 'le bloc de la note doit exister pour juger').toBeTruthy();
    return note.niveauxSeulement === true;
}

describe('#1346 — la lecture unique du choix « Affichage de la note »', () => {
    it('(a) la racine l\'emporte, `configuration` puis `config` en repli, « complet » sans rien', () => {
        const lire = REG.affichageNoteDeLaPratique;
        expect(lire(pratique('lettre', 'complet'))).toBe('lettre');
        expect(lire(pratique('complet', 'lettre'))).toBe('complet');
        expect(lire(pratique(null, 'lettre'))).toBe('lettre');
        expect(lire({ config: { affichageNote: 'lettre' } })).toBe('lettre');
        expect(lire(pratique(null, null))).toBe('complet');
        expect(lire(null)).toBe('complet');
        expect(lire({ affichageNote: 'n-importe-quoi' })).toBe('complet');
    });

    it('(b) le PDF, sans choix dans l\'évaluation, suit la fiche (« lettre » à la racine)', () => {
        expect(niveauxSeulement(pratique('lettre'), null)).toBe(true);
        expect(niveauxSeulement(pratique('complet'), null)).toBe(false);
    });

    it('(c) qui n\'a jamais touché le choix garde la note chiffrée (garde d\'arrêt)', () => {
        expect(niveauxSeulement(pratique(null, null), null)).toBe(false);
    });

    it('(d) le choix enregistré dans l\'évaluation garde la priorité (#882)', () => {
        expect(niveauxSeulement(pratique('lettre'), 'complet')).toBe(false);
        expect(niveauxSeulement(pratique('complet'), 'lettre')).toBe(true);
    });
});
